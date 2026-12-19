import java.io.*;
import java.net.*;
import java.security.*;
import javax.crypto.*;
import java.security.spec.*;
import java.util.*;
import java.util.concurrent.atomic.*;

/** Parallel part upload: N connections, each sending one chunk, reassembled on the receiver. */
public class ParTest {
    static String b64(byte[] b) {
        StringBuilder sb = new StringBuilder();
        String C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        int i = 0;
        while (i + 2 < b.length) {
            int v = ((b[i] & 0xff) << 16) | ((b[i + 1] & 0xff) << 8) | (b[i + 2] & 0xff);
            sb.append(C.charAt((v >> 18) & 63)).append(C.charAt((v >> 12) & 63)).append(C.charAt((v >> 6) & 63)).append(C.charAt(v & 63));
            i += 3;
        }
        if (b.length - i == 1) { int v = (b[i] & 0xff) << 16; sb.append(C.charAt((v >> 18) & 63)).append(C.charAt((v >> 12) & 63)).append("=="); }
        else if (b.length - i == 2) { int v = ((b[i] & 0xff) << 16) | ((b[i + 1] & 0xff) << 8); sb.append(C.charAt((v >> 18) & 63)).append(C.charAt((v >> 12) & 63)).append(C.charAt((v >> 6) & 63)).append('='); }
        return sb.toString();
    }

    static byte[] unb64(String s) {
        String C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        int buf = 0, bits = 0;
        for (int i = 0; i < s.length(); i++) {
            int v = C.indexOf(s.charAt(i));
            if (v < 0) continue;
            buf = (buf << 6) | v; bits += 6;
            if (bits >= 8) { bits -= 8; bo.write((buf >> bits) & 0xff); }
        }
        return bo.toByteArray();
    }

    static String get(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(10000);
        if (c.getResponseCode() != 200) return "";
        InputStream is = c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] b = new byte[8192]; int n;
        while ((n = is.read(b)) > 0) bo.write(b, 0, n);
        is.close();
        return new String(bo.toByteArray(), "UTF-8");
    }

    static String field(String json, String k) {
        int i = json.indexOf("\"" + k + "\":");
        if (i < 0) return null;
        int a = json.indexOf('"', i + k.length() + 3);
        int b = json.indexOf('"', a + 1);
        return b > a ? json.substring(a + 1, b) : null;
    }

    static List<String> nonces(String json) {
        List<String> out = new ArrayList<String>();
        int i = json.indexOf("\"ns\":[");
        if (i < 0) return out;
        int j = json.indexOf(']', i);
        String body = json.substring(i + 6, j);
        for (String s : body.split(",")) {
            String t = s.trim();
            if (t.length() > 2) out.add(t.substring(1, t.length() - 1));
        }
        return out;
    }

    public static void main(String[] a) throws Exception {
        String base = a[0], token = a[1], pin = a[2], path = a[3], name = a[4], dev = a[5];
        int workers = a.length > 6 ? Integer.parseInt(a[6]) : 6;
        int chunkMB = a.length > 7 ? Integer.parseInt(a[7]) : 4;
        final boolean oldMode = a.length > 8 && "old".equals(a[8]);

        File f = new File(path);
        final long total = f.length();
        final int chunk = chunkMB * 1024 * 1024;
        final int parts = (int) ((total + chunk - 1) / chunk);

        MessageDigest md = MessageDigest.getInstance("MD5");
        InputStream ms = new FileInputStream(f);
        byte[] mb = new byte[1048576];
        int mn;
        while ((mn = ms.read(mb)) > 0) md.update(mb, 0, mn);
        ms.close();
        final String md5 = hex(md.digest());

        KeyPairGenerator g = KeyPairGenerator.getInstance("RSA");
        g.initialize(2048);
        KeyPair kp = g.generateKeyPair();
        final String myPub = b64(kp.getPublic().getEncoded());

        String ask = base + "/api/ask?t=" + token + "&pin=" + pin + "&from=TestPhone&dev=" + dev
                + "&name=" + URLEncoder.encode(name, "UTF-8") + "&size=" + total
                + "&pub=" + URLEncoder.encode(myPub, "UTF-8");
        System.out.println("ASK " + get(ask));

        String keysJson = get(base + "/api/keys?t=" + token + "&n=1");
        final String rk = field(keysJson, "k");
        if (rk == null) { System.out.println("no keys"); return; }
        final List<String> ns = java.util.Collections.synchronizedList(new ArrayList<String>());
        int need = parts;
        while (ns.size() < need) {
            String more = get(base + "/api/keys?t=" + token + "&n=60");
            List<String> got = nonces(more);
            if (got.isEmpty()) break;
            ns.addAll(got);
        }
        if (ns.isEmpty()) { System.out.println("no nonces"); return; }

        final byte[] sk = new byte[32];
        new SecureRandom().nextBytes(sk);
        Cipher rc = Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
        rc.init(Cipher.ENCRYPT_MODE, KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(unb64(rk))));
        final String wrapped = b64(rc.doFinal(sk));

        final AtomicInteger next = new AtomicInteger(0);
        final AtomicInteger doneParts = new AtomicInteger(0);
        final AtomicReference<String> last = new AtomicReference<String>("");
        final AtomicReference<String> err = new AtomicReference<String>("");
        final long t0 = System.currentTimeMillis();

        Thread[] ts = new Thread[workers];
        for (int w = 0; w < workers; w++) {
            ts[w] = new Thread(new Runnable() {
                public void run() {
                    RandomAccessFile raf = null;
                    try {
                        raf = new RandomAccessFile(f, "r");
                        while (true) {
                            int i = next.getAndIncrement();
                            if (i >= parts) break;
                            long off = (long) i * chunk;
                            int len = (int) Math.min(chunk, total - off);

                            byte[] iv = new byte[16];
                            new SecureRandom().nextBytes(iv);
                            Cipher ci = Cipher.getInstance("AES/CBC/PKCS5Padding");
                            ci.init(Cipher.ENCRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"),
                                    new javax.crypto.spec.IvParameterSpec(iv));
                            int ctLen = ((len / 16) + 1) * 16;
                            String nonce;
                            synchronized (ns) {
                                if (ns.isEmpty()) throw new java.io.IOException("no nonce left");
                                nonce = ns.remove(ns.size() - 1);
                            }
                            String signedData = name + "|" + (ctLen + 16) + "|" + md5 + "|" + off + "|" + nonce;
                            Signature sg = Signature.getInstance("SHA256withRSA");
                            sg.initSign(kp.getPrivate());
                            sg.update(signedData.getBytes("UTF-8"));
                            String sig = b64(sg.sign());

                            String u = base + "/api/part?t=" + token + "&pin=" + pin + "&name=" + URLEncoder.encode(name, "UTF-8")
                                    + "&from=TestPhone&dev=" + dev + "&off=" + off + "&total=" + total + "&i=" + i + "&parts=" + parts;
                            HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
                            con.setRequestMethod("POST");
                            con.setDoOutput(true);
                            con.setFixedLengthStreamingMode(ctLen + 16);
                            con.setRequestProperty("X-Md5", md5);
                            con.setRequestProperty("X-Dev", dev);
                            con.setRequestProperty("X-Key", wrapped);
                            con.setRequestProperty("X-Pub", myPub);
                            con.setRequestProperty("X-Nonce", nonce);
                            con.setRequestProperty("X-Sig", sig);
                            OutputStream os = con.getOutputStream();
                            if (oldMode) {
                                // المسار القديم: قراءة الملف من أوله + تشفير القطعة كلها في الرام
                                byte[] data = new byte[len];
                                java.io.InputStream is0 = new java.io.FileInputStream(f);
                                long sk = 0;
                                while (sk < off) { long n2 = is0.skip(off - sk); if (n2 > 0) { sk += n2; continue; } if (is0.read() < 0) break; sk++; }
                                int rd = 0;
                                while (rd < len) { int n2 = is0.read(data, rd, len - rd); if (n2 <= 0) break; rd += n2; }
                                is0.close();
                                os.write(iv);
                                os.write(ci.doFinal(data));
                                os.close();
                            } else {
                            os.write(iv);
                            javax.crypto.CipherOutputStream cos = new javax.crypto.CipherOutputStream(os, ci);
                            byte[] wbuf = new byte[131072];
                            long left = len;
                            raf.seek(off);
                            while (left > 0) {
                                int n = raf.read(wbuf, 0, (int) Math.min(wbuf.length, left));
                                if (n <= 0) break;
                                cos.write(wbuf, 0, n);
                                left -= n;
                            }
                            if (left != 0) throw new java.io.IOException("short read");
                            cos.flush();
                            cos.close();
                            }
                            int code = con.getResponseCode();
                            InputStream rs = code == 200 ? con.getInputStream() : con.getErrorStream();
                            byte[] rb = new byte[512];
                            int rn = rs == null ? -1 : rs.read(rb);
                            String resp = rn > 0 ? new String(rb, 0, rn, "UTF-8") : "";
                            if (code != 200) { err.set("part " + i + " HTTP " + code + " " + resp); }
                            else { last.set(resp); doneParts.incrementAndGet(); }
                            con.disconnect();
                        }
                    } catch (Throwable t) {
                        err.set(String.valueOf(t));
                    } finally {
                        try { if (raf != null) raf.close(); } catch (Exception ignore) { }
                    }
                }
            });
            ts[w].start();
        }
        for (Thread t : ts) t.join();
        long elapsedMs = System.currentTimeMillis() - t0;
        double mbs = (total / 1048576.0) / (elapsedMs / 1000.0);
        System.out.println("PARTS " + doneParts.get() + "/" + parts + " workers=" + workers + " chunkMB=" + chunkMB);
        System.out.println("LAST " + last.get());
        if (err.get() != null && err.get().length() > 0) System.out.println("ERR " + err.get());
        System.out.printf(Locale.US, "TOTAL_MS=%d SPEED_MBps=%.1f%n", elapsedMs, mbs);
    }

    static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
