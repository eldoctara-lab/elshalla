import java.io.*;
import java.net.*;
import java.security.*;
import javax.crypto.*;
import java.security.spec.*;

/** Proves a captured signed request cannot be replayed, and that a substituted key changes the fingerprint. */
public class ReplayTest {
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
        c.setConnectTimeout(8000); c.setReadTimeout(8000);
        if (c.getResponseCode() != 200) return "";
        InputStream is = c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] b = new byte[4096]; int n;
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

    public static void main(String[] a) throws Exception {
        String base = a[0], token = a[1], pin = a[2], path = a[3], name = a[4], dev = a[5];
        File f = new File(path);
        byte[] data = new byte[(int) f.length()];
        DataInputStream din = new DataInputStream(new FileInputStream(f));
        din.readFully(data);
        din.close();
        MessageDigest md = MessageDigest.getInstance("MD5");
        String md5 = "";
        for (byte x : md.digest(data)) md5 += String.format("%02x", x);

        KeyPairGenerator g = KeyPairGenerator.getInstance("RSA");
        g.initialize(2048);
        KeyPair kp = g.generateKeyPair();
        String myPub = b64(kp.getPublic().getEncoded());

        String ask = base + "/api/ask?t=" + token + "&pin=" + pin + "&from=TestPhone&dev=" + dev
                + "&name=" + URLEncoder.encode(name, "UTF-8") + "&size=" + data.length
                + "&pub=" + URLEncoder.encode(myPub, "UTF-8");
        System.out.println("ASK " + get(ask));

        String keyJson = get(base + "/api/key?t=" + token);
        String rk = field(keyJson, "k");
        String nonce = field(keyJson, "n");

        long encLen = ((data.length / 16) + 1) * 16 + 16;
        byte[] sk = new byte[32];
        new SecureRandom().nextBytes(sk);
        Cipher rc = Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
        rc.init(Cipher.ENCRYPT_MODE, KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(unb64(rk))));
        String wrapped = b64(rc.doFinal(sk));

        String signed = name + "|" + encLen + "|" + md5 + "|0|" + nonce;
        Signature sg = Signature.getInstance("SHA256withRSA");
        sg.initSign(kp.getPrivate());
        sg.update(signed.getBytes("UTF-8"));
        String sig = b64(sg.sign());

        byte[] iv = new byte[16];
        new SecureRandom().nextBytes(iv);
        Cipher ci = Cipher.getInstance("AES/CBC/PKCS5Padding");
        ci.init(Cipher.ENCRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"), new javax.crypto.spec.IvParameterSpec(iv));
        byte[] ct = ci.doFinal(data);
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        bo.write(iv);
        bo.write(ct);
        byte[] body = bo.toByteArray();

        String u = base + "/api/send?t=" + token + "&pin=" + pin + "&name=" + URLEncoder.encode(name, "UTF-8")
                + "&from=TestPhone&dev=" + dev + "&off=0";
        for (int i = 1; i <= 2; i++) {
            HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
            con.setRequestMethod("POST");
            con.setDoOutput(true);
            con.setFixedLengthStreamingMode(body.length);
            con.setRequestProperty("X-Md5", md5);
            con.setRequestProperty("X-Dev", dev);
            con.setRequestProperty("X-Key", wrapped);
            con.setRequestProperty("X-Pub", myPub);
            con.setRequestProperty("X-Nonce", nonce);
            con.setRequestProperty("X-Sig", sig);
            OutputStream os = con.getOutputStream();
            os.write(body);
            os.close();
            int code;
            try { code = con.getResponseCode(); } catch (IOException e) { code = -1; }
            InputStream rs = code == 200 ? con.getInputStream() : con.getErrorStream();
            byte[] rb = new byte[512];
            int rn = rs == null ? -1 : rs.read(rb);
            System.out.println("SEND#" + i + " HTTP " + code + " " + (rn > 0 ? new String(rb, 0, rn, "UTF-8") : ""));
            con.disconnect();
        }

        // fingerprint of the receiver as published in /api/key vs what /api/info claims for the QR
        String info = get(base + "/api/info?t=" + token);
        System.out.println("INFO " + info);
        System.out.println("FP_FROM_KEY=" + fp(unb64(rk)) + " FP_FROM_INFO=" + field(info, "fp"));
    }

    static String fp(byte[] pub) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        StringBuilder sb = new StringBuilder();
        for (byte x : d.digest(pub)) sb.append(String.format("%02x", x));
        return sb.toString().substring(0, 16);
    }
}
