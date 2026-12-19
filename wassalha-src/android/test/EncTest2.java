import java.io.*;
import java.net.*;
import java.security.*;
import javax.crypto.*;
import java.security.spec.*;

/** Mimics 3.0: per-device keys, signed requests, resume from the receiver's state. */
public class EncTest2 {
    static String md5(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("MD5");
        InputStream is = new FileInputStream(f);
        byte[] b = new byte[131072];
        int n;
        while ((n = is.read(b)) > 0) d.update(b, 0, n);
        is.close();
        return hex(d.digest());
    }

    static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }

    static String get(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        if (c.getResponseCode() != 200) return "";
        InputStream is = c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] b = new byte[4096];
        int n;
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

    static long num(String json, String k) {
        int i = json.indexOf("\"" + k + "\":");
        if (i < 0) return -1;
        int a = i + k.length() + 3;
        int b = a;
        while (b < json.length() && (Character.isDigit(json.charAt(b)) || json.charAt(b) == '-')) b++;
        try { return Long.parseLong(json.substring(a, b)); } catch (Exception e) { return -1; }
    }

    public static void main(String[] a) throws Exception {
        // base, token, pin(or -), path, name, [dev] [skipAsk] [badSig]
        String base = a[0], token = a[1], pin = a[2], path = a[3], name = a[4];
        String dev = a.length > 5 ? a[5] : "devtest";
        boolean skipAsk = a.length > 6 && "noask".equals(a[6]);
        boolean badSig = a.length > 7 && "badsig".equals(a[7]);

        String kf = a.length > 8 ? a[8] : "";
        KeyPair kp = loadOrMake(kf);
        String myPub = Server_b64(kp.getPublic().getEncoded());

        File f = new File(path);
        String m = md5(f);

        if (!skipAsk) {
            String ask = base + "/api/ask?t=" + token + (pin.equals("-") ? "" : "&pin=" + pin)
                    + "&from=TestPhone&dev=" + dev + "&name=" + URLEncoder.encode(name, "UTF-8")
                    + "&size=" + f.length() + "&pub=" + URLEncoder.encode(myPub, "UTF-8");
            System.out.println("ASK " + get(ask));
        }

        String keyJson = get(base + "/api/key?t=" + token);
        String rk = field(keyJson, "k");
        String nonce = field(keyJson, "n");
        long have = num(get(base + "/api/state?t=" + token + "&name=" + URLEncoder.encode(name, "UTF-8")
                + "&size=" + f.length()), "have");
        if (have < 0 || have >= f.length()) have = 0;

        long remain = f.length() - have;
        long encLen = ((remain / 16) + 1) * 16 + 16;
        byte[] sk = new byte[32];
        new SecureRandom().nextBytes(sk);

        Cipher rc = Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
        rc.init(Cipher.ENCRYPT_MODE, KeyFactory.getInstance("RSA")
                .generatePublic(new X509EncodedKeySpec(Server_unb64(rk))));
        String wrapped = Server_b64(rc.doFinal(sk));

        String signed = name + "|" + encLen + "|" + (badSig ? "deadbeef" : m) + "|" + have + "|" + nonce;
        Signature sg = Signature.getInstance("SHA256withRSA");
        sg.initSign(kp.getPrivate());
        sg.update(signed.getBytes("UTF-8"));
        String sig = Server_b64(sg.sign());

        String u = base + "/api/send?t=" + token + (pin.equals("-") ? "" : "&pin=" + pin)
                + "&name=" + URLEncoder.encode(name, "UTF-8") + "&from=TestPhone&dev=" + dev
                + "&off=" + have;
        HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
        con.setRequestMethod("POST");
        con.setDoOutput(true);
        con.setFixedLengthStreamingMode(encLen);
        con.setRequestProperty("X-Md5", m);
        con.setRequestProperty("X-Dev", dev);
        con.setRequestProperty("X-Key", wrapped);
        con.setRequestProperty("X-Pub", myPub);
        con.setRequestProperty("X-Nonce", nonce);
        con.setRequestProperty("X-Sig", sig);

        byte[] iv = new byte[16];
        new SecureRandom().nextBytes(iv);
        Cipher ci = Cipher.getInstance("AES/CBC/PKCS5Padding");
        ci.init(Cipher.ENCRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"),
                new javax.crypto.spec.IvParameterSpec(iv));
        OutputStream os0 = con.getOutputStream();
        os0.write(iv);
        OutputStream os = new javax.crypto.CipherOutputStream(os0, ci);
        InputStream is = new FileInputStream(f);
        long skipped = 0;
        while (skipped < have) { long n = is.skip(have - skipped); if (n <= 0) { if (is.read() < 0) break; skipped++; } else skipped += n; }
        byte[] buf = new byte[131072];
        int n;
        try {
            while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
            os.flush();
            os.close();
        } catch (IOException early) {
            System.out.println("EARLY-CLOSE " + early.getMessage());
        }
        is.close();
        int code = con.getResponseCode();
        InputStream rs = code == 200 ? con.getInputStream() : con.getErrorStream();
        byte[] rb = new byte[1024];
        int rn = rs == null ? -1 : rs.read(rb);
        System.out.println("HTTP " + code + " " + (rn > 0 ? new String(rb, 0, rn, "UTF-8") : ""));
        con.disconnect();
    }

    static KeyPair loadOrMake(String path) throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("RSA");
        g.initialize(2048);
        if (path == null || path.length() == 0) return g.generateKeyPair();
        File f = new File(path);
        KeyFactory kfx = KeyFactory.getInstance("RSA");
        if (f.exists()) {
            BufferedReader r = new BufferedReader(new FileReader(f));
            String pub = r.readLine(), priv = r.readLine();
            r.close();
            if (pub != null && priv != null) {
                return new KeyPair(kfx.generatePublic(new X509EncodedKeySpec(Server_unb64(pub))),
                        kfx.generatePrivate(new PKCS8EncodedKeySpec(Server_unb64(priv))));
            }
        }
        KeyPair kp = g.generateKeyPair();
        PrintWriter w = new PrintWriter(new FileWriter(f));
        w.println(Server_b64(kp.getPublic().getEncoded()));
        w.println(Server_b64(kp.getPrivate().getEncoded()));
        w.close();
        return kp;
    }

    static String Server_b64(byte[] b) {
        StringBuilder sb = new StringBuilder();
        String C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        int i = 0;
        while (i + 2 < b.length) {
            int v = ((b[i] & 0xff) << 16) | ((b[i + 1] & 0xff) << 8) | (b[i + 2] & 0xff);
            sb.append(C.charAt((v >> 18) & 63)).append(C.charAt((v >> 12) & 63)).append(C.charAt((v >> 6) & 63)).append(C.charAt(v & 63));
            i += 3;
        }
        if (b.length - i == 1) {
            int v = (b[i] & 0xff) << 16;
            sb.append(C.charAt((v >> 18) & 63)).append(C.charAt((v >> 12) & 63)).append("==");
        } else if (b.length - i == 2) {
            int v = ((b[i] & 0xff) << 16) | ((b[i + 1] & 0xff) << 8);
            sb.append(C.charAt((v >> 18) & 63)).append(C.charAt((v >> 12) & 63)).append(C.charAt((v >> 6) & 63)).append('=');
        }
        return sb.toString();
    }

    static byte[] Server_unb64(String s) {
        String C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        int buf = 0, bits = 0;
        for (int i = 0; i < s.length(); i++) {
            int v = C.indexOf(s.charAt(i));
            if (v < 0) continue;
            buf = (buf << 6) | v;
            bits += 6;
            if (bits >= 8) { bits -= 8; bo.write((buf >> bits) & 0xff); }
        }
        return bo.toByteArray();
    }
}
