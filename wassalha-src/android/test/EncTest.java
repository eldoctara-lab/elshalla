import java.io.*;
import java.net.*;
import java.security.MessageDigest;

/** Mimics the app's encrypted upload so the receiver side can be tested without a phone. */
public class EncTest {
    static javax.crypto.spec.SecretKeySpec keyFromPin(String p) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        byte[] h = d.digest(("nawelni:" + p).getBytes("UTF-8"));
        byte[] k = new byte[16];
        System.arraycopy(h, 0, k, 0, 16);
        return new javax.crypto.spec.SecretKeySpec(k, "AES");
    }

    static String md5(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("MD5");
        InputStream is = new FileInputStream(f);
        byte[] b = new byte[131072];
        int n;
        while ((n = is.read(b)) > 0) d.update(b, 0, n);
        is.close();
        StringBuilder sb = new StringBuilder();
        for (byte x : d.digest()) sb.append(String.format("%02x", x));
        return sb.toString();
    }

    public static void main(String[] a) throws Exception {
        String url = a[0], pin = a[1], path = a[2], name = a[3];
        File f = new File(path);
        long size = f.length();
        long encLen = ((size / 16) + 1) * 16 + 16;
        HttpURLConnection con = (HttpURLConnection) new URL(url + "&enc=1&name=" + URLEncoder.encode(name, "UTF-8") + "&from=TestPhone").openConnection();
        con.setRequestMethod("POST");
        con.setDoOutput(true);
        con.setFixedLengthStreamingMode(encLen);
        con.setRequestProperty("X-Md5", md5(f));
        byte[] iv = new byte[16];
        new java.security.SecureRandom().nextBytes(iv);
        javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
        ci.init(javax.crypto.Cipher.ENCRYPT_MODE, keyFromPin(pin), new javax.crypto.spec.IvParameterSpec(iv));
        OutputStream os0 = con.getOutputStream();
        os0.write(iv);
        OutputStream os = new javax.crypto.CipherOutputStream(os0, ci);
        InputStream is = new FileInputStream(f);
        byte[] buf = new byte[131072];
        int n;
        while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
        os.flush();
        os.close();
        is.close();
        int code = con.getResponseCode();
        InputStream rs = con.getInputStream();
        byte[] rb = new byte[512];
        int rn = rs.read(rb);
        System.out.println("HTTP " + code + " " + (rn > 0 ? new String(rb, 0, rn, "UTF-8") : ""));
        con.disconnect();
    }
}
