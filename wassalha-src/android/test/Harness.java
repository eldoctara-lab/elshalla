import eg.wassalha.Server;
import java.io.*;

public class Harness {
    static void add(Server s, String id, String name, String mime, File f) {
        final File ff = f;
        s.addItem(id, name, mime, f.length(), new Server.Blob() {
            public long length() { return ff.length(); }
            public InputStream open() throws IOException { return new FileInputStream(ff); }
        });
    }
    static byte[] pub;

    static final java.util.Map<String, byte[]> trusted = new java.util.concurrent.ConcurrentHashMap<String, byte[]>();

    static Server.Keys keys() throws Exception {
        java.security.KeyPairGenerator g = java.security.KeyPairGenerator.getInstance("RSA");
        g.initialize(2048);
        final java.security.KeyPair kp = g.generateKeyPair();
        pub = kp.getPublic().getEncoded();
        return new Server.Keys() {
            public byte[] publicKey() { return kp.getPublic().getEncoded(); }
            public byte[] unwrap(byte[] w) {
                try {
                    javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
                    c.init(javax.crypto.Cipher.DECRYPT_MODE, kp.getPrivate());
                    return c.doFinal(w);
                } catch (Throwable t) { return new byte[0]; }
            }
            public byte[] trustedKey(String dev) { return trusted.get(dev); }
            public void remember(String dev, byte[] pub) { if (dev != null && pub != null) trusted.put(dev, pub); }
            public boolean verify(String dev, byte[] data, byte[] sig) {
                try {
                    byte[] pub = trusted.get(dev);
                    if (pub == null) return false;
                    java.security.PublicKey p = java.security.KeyFactory.getInstance("RSA")
                            .generatePublic(new java.security.spec.X509EncodedKeySpec(pub));
                    java.security.Signature s = java.security.Signature.getInstance("SHA256withRSA");
                    s.initVerify(p);
                    s.update(data);
                    return s.verify(sig);
                } catch (Throwable t) { return false; }
            }
        };
    }

    static byte[] png() {
        try {
            java.awt.image.BufferedImage img = new java.awt.image.BufferedImage(96, 96, java.awt.image.BufferedImage.TYPE_INT_RGB);
            java.awt.Graphics2D g = img.createGraphics();
            g.setPaint(new java.awt.GradientPaint(0, 0, new java.awt.Color(45, 212, 150), 96, 96, new java.awt.Color(40, 70, 160)));
            g.fillRect(0, 0, 96, 96);
            g.dispose();
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            javax.imageio.ImageIO.write(img, "jpg", bo);
            return bo.toByteArray();
        } catch (Throwable t) { return null; }
    }

    public static void main(String[] args) throws Exception {
        final File assets = new File("/tmp/proj/wassalha/assets");
        Server s = new Server(new Server.Assets() {
            public byte[] read(String p) throws IOException {
                File f = new File(assets, p);
                if (!f.exists()) throw new FileNotFoundException(p);
                byte[] b = new byte[(int) f.length()];
                DataInputStream in = new DataInputStream(new FileInputStream(f));
                in.readFully(b); in.close(); return b;
            }
        }, new File("/tmp/wtest/inbox"), "Redmi Note 12");
        add(s, "f1", "فيديو الفرح.mp4", "video/mp4", new File("/tmp/wtest/video.mp4"));
        add(s, "f2", "صورة الشخصية.jpg", "image/jpeg", new File("/tmp/wtest/photo.jpg"));
        add(s, "f3", "محاضرة الفسيولوجي.pdf", "application/pdf", new File("/tmp/wtest/lecture.pdf"));
        final java.io.File u = new java.io.File("/tmp/wtest/photo.jpg");
        s.addItem("f4", "ملف مجهول الحجم.bin", "application/octet-stream", 0, new Server.Blob() {
            public long length() { return 0; }
            public java.io.InputStream open() throws java.io.IOException { return new java.io.FileInputStream(u); }
        });
        final java.io.File big = new java.io.File("/tmp/wtest/big.bin");
        s.addItem("f5", "لعبة كبيرة.apk", "application/vnd.android.package-archive", big.length(), new Server.Blob() {
            public long length() { return big.length(); }
            public java.io.InputStream open() throws java.io.IOException { return new java.io.FileInputStream(big); }
        });
        s.setKeys(keys());
        s.setAsk(new Server.Ask() {
            public boolean onAsk(String from, String dev, String name, long size) {
                System.out.println("ASK from=" + from + " dev=" + dev + " name=" + name + " size=" + size);
                return !"1".equals(System.getenv("ASK_DENY"));
            }
        });
        File g1 = new File("/tmp/wtest/big1g.bin");
        if (g1.exists()) add(s, "f6", "ملف جيجا.bin", "application/octet-stream", g1);
        s.setMedia(new Server.Media() {
            public String list(String kind, int off, int lim) {
                StringBuilder sb = new StringBuilder("{\"items\":[");
                String[] names = {"IMG_2041.jpg","IMG_2039.jpg","فرح بنت خالتي.jpg","Screenshot_2026.png","VID_7712.mp4","أغنية الفرح.mp3","IMG_1988.jpg","IMG_1902.jpg","IMG_1888.jpg","IMG_1870.jpg"};
                for (int i = 0; i < names.length; i++) {
                    if (i > 0) sb.append(',');
                    sb.append("{\"id\":").append(1000 + i)
                      .append(",\"name\":\"").append(names[i]).append("\"")
                      .append(",\"size\":").append(1200000 + i * 400000)
                      .append(",\"kind\":\"").append(kind).append("\"}");
                }
                return sb.append("]}").toString();
            }
            public byte[] thumb(String id, String kind) { return png(); }
            public byte[] icon(String pkg) { return png(); }
        });
        s.start();
        System.out.println("URL=http://127.0.0.1:" + s.port() + "/?t=" + s.token());
        System.out.println("PIN=" + s.pin());
        System.out.println("FP=" + Server.fp(pub));
        s.setReceived(new Server.Received() {
            public void onFile(File f, String name, String from, boolean md5ok, boolean md5Checked, long ms, String md5) {
                System.out.println("RECEIPT name=" + name + " from=" + from + " ms=" + ms + " md5=" + md5 + " md5ok=" + md5ok);
            }
        });
        System.out.println("LAN=" + Server.localIp());
        System.out.flush();
        Thread.sleep(3600000);
    }
}
