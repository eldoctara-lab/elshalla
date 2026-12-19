package eg.wassalha;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

/** Plain-Java HTTP server: serves the UI + the share session. No Android APIs here. */
public class Server {
    public interface Ask { boolean onAsk(String from, String dev, String name, long size); }

    private Ask ask;

    public void setAsk(Ask a) { this.ask = a; }

    public interface Received {
        void onFile(File f, String name, String from, boolean md5ok, boolean md5Checked, long ms, String md5);
        /** An empty folder arrived (name ends with '/'); nothing to save, just recreate it. */
        default void onDir(String name) { }
    }

    private Received received;

    public void setReceived(Received r) { this.received = r; }

    /** بيدي السيرفر ملف مستلم عشان يتشغّل جوّه التطبيق (فيديو/صوت) بالـRange. */
    public interface LocalOpener { Item open(String name); }

    private LocalOpener localOpener;

    public void setLocalOpener(LocalOpener o) { this.localOpener = o; }

    public java.util.List<Item> itemsCopy() {
        synchronized (items) { return new java.util.ArrayList<Item>(items); }
    }

    /** Device keypair + trusted device keys. Implemented by the app; Server never touches Android. */
    public interface Keys {
        byte[] publicKey();                  // own X.509 public key
        byte[] unwrap(byte[] wrapped);       // RSA-OAEP decrypt with own private key
        byte[] trustedKey(String dev);       // stored X.509 key for a device, or null
        void remember(String dev, byte[] pub);
        boolean verify(String dev, byte[] data, byte[] sig);
    }

    private Keys keys;

    public void setKeys(Keys k) { this.keys = k; }

    private final Map<String, Long> nonces = new ConcurrentHashMap<String, Long>();

    private String newNonce() {
        byte[] b = new byte[9];
        new java.security.SecureRandom().nextBytes(b);
        String n = hex(b);
        long now = System.currentTimeMillis();
        nonces.put(n, now + 120000);
        for (java.util.Iterator<Map.Entry<String, Long>> it = nonces.entrySet().iterator(); it.hasNext(); ) {
            if (it.next().getValue() < now) it.remove();
        }
        return n;
    }

    private boolean useNonce(String n) {
        if (n == null) return false;
        Long exp = nonces.remove(n);
        return exp != null && exp >= System.currentTimeMillis();
    }

    /** Short fingerprint of a public key, shown in the QR so a sender can check who it talks to. */
    public static String fp(byte[] pub) {
        try {
            java.security.MessageDigest d = java.security.MessageDigest.getInstance("SHA-256");
            return hex(d.digest(pub)).substring(0, 16);
        } catch (Throwable t) { return ""; }
    }

    /** Turns transport failures into something a person can read. */
    public static String plainError(String raw) {
        String m = raw == null ? "" : raw.toLowerCase(Locale.US);
        if (m.contains("403") || m.contains("pin")) return "الكود اتغير. امسح الكود الجديد من عند صاحبك.";
        if (m.contains("timed out") || m.contains("timeout")) return "الشبكة بطيئة أو قطعت في النص. جرّب تاني.";
        if (m.contains("reset") || m.contains("broken pipe") || m.contains("eof")
                || m.contains("insufficient data") || m.contains("error writing request body"))
            return "الشبكة قطعت في نص النقل. جرّب تاني.";
        if (m.contains("refused") || m.contains("unreachable") || m.contains("no route") || m.contains("unknownhost") || m.contains("failed to connect"))
            return "مش قادر أوصل لصاحبك. اتأكد إنكم على نفس الشبكة والكود صح.";
        if (m.contains("no space") || m.contains("enospc")) return "مفيش مساحة على التليفون التاني.";
        return "النقل وقف. جرّب تاني.";
    }

    public static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }

    public static String md5OfFile(File f) {
        try {
            java.security.MessageDigest d = java.security.MessageDigest.getInstance("MD5");
            InputStream is = new FileInputStream(f);
            byte[] b = new byte[131072];
            int n;
            while ((n = is.read(b)) > 0) d.update(b, 0, n);
            is.close();
            return hex(d.digest());
        } catch (Throwable t) { return null; }
    }

    private static final char[] B64C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".toCharArray();

    /** Small Base64 so the server stays plain Java on every Android version. */
    public static String b64(byte[] in) {
        if (in == null) return "";
        StringBuilder sb = new StringBuilder();
        int i = 0;
        while (i + 2 < in.length) {
            int n = ((in[i] & 0xff) << 16) | ((in[i + 1] & 0xff) << 8) | (in[i + 2] & 0xff);
            sb.append(B64C[(n >> 18) & 63]).append(B64C[(n >> 12) & 63]).append(B64C[(n >> 6) & 63]).append(B64C[n & 63]);
            i += 3;
        }
        if (in.length - i == 1) {
            int n = (in[i] & 0xff) << 16;
            sb.append(B64C[(n >> 18) & 63]).append(B64C[(n >> 12) & 63]).append("==");
        } else if (in.length - i == 2) {
            int n = ((in[i] & 0xff) << 16) | ((in[i + 1] & 0xff) << 8);
            sb.append(B64C[(n >> 18) & 63]).append(B64C[(n >> 12) & 63]).append(B64C[(n >> 6) & 63]).append('=');
        }
        return sb.toString();
    }

    public static byte[] unb64(String s) {
        if (s == null) return new byte[0];
        s = s.trim().replace(" ", "+").replace("-", "+").replace("_", "/");
        int pad = 0;
        while (s.endsWith("=")) { s = s.substring(0, s.length() - 1); pad++; }
        int[] rev = new int[128];
        for (int i = 0; i < rev.length; i++) rev[i] = -1;
        for (int i = 0; i < B64C.length; i++) rev[B64C[i]] = i;
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        int buf = 0, bits = 0;
        for (int i = 0; i < s.length(); i++) {
            int v = s.charAt(i) < 128 ? rev[s.charAt(i)] : -1;
            if (v < 0) continue;
            buf = (buf << 6) | v;
            bits += 6;
            if (bits >= 8) {
                bits -= 8;
                bo.write((buf >> bits) & 0xff);
            }
        }
        return bo.toByteArray();
    }

    /** Media library + icons, implemented by the app over MediaStore. */
    public interface Media {
        String list(String kind, int offset, int limit);   // JSON: {"items":[...]} or {"need":true}
        byte[] thumb(String id, String kind);              // small JPEG, or null
        byte[] icon(String pkg);                           // app icon PNG, or null
    }

    private Media media;

    public void setMedia(Media m) { this.media = m; }

    public interface Assets { byte[] read(String path) throws IOException; }
    public interface Blob {
        long length();
        InputStream open() throws IOException;
        /** Open the blob positioned at {@code off}. Implementations that can seek should do it
         *  directly instead of reading and throwing the bytes away. */
        default InputStream openAt(long off) throws IOException {
            InputStream in = open();
            long left = off;
            while (left > 0) {
                long n = in.skip(left);
                if (n > 0) { left -= n; continue; }
                if (in.read() < 0) break;
                left--;
            }
            return in;
        }
    }

    public static class Item {
        public final String id, name, mime;
        public final long size;
        public final Blob blob;
        public final String pkg;   // package name when this is an app/apk, else null
        public final int split;    // 0 = base apk, >0 = split apk
        public volatile long sent = 0;
        public Item(String id, String name, String mime, long size, Blob blob, String pkg, int split) {
            this.id = id; this.name = name; this.mime = mime; this.size = size; this.blob = blob;
            this.pkg = pkg; this.split = split;
        }
    }

    private final Assets assets;
    private final File inbox;
    private final String device;
    private final java.util.Map<String, long[]> ups = new java.util.concurrent.ConcurrentHashMap<String, long[]>();
    private final java.util.Map<String, String> upNames = new java.util.concurrent.ConcurrentHashMap<String, String>();
    private final java.util.Map<String, String> upFrom = new java.util.concurrent.ConcurrentHashMap<String, String>();
    private final Map<String, Long> partStarted = new java.util.concurrent.ConcurrentHashMap<String, Long>();
    private final Object partLock = new Object();

    // ===== confirm-before-receive: a pending offer, nothing written to disk before approval =====
    public interface OffersUi { void onOffer(String json); }
    private OffersUi offersUi;
    public void setOffersUi(OffersUi u) { this.offersUi = u; }

    private volatile boolean confirmRecv = true;
    public void setConfirmRecv(boolean b) { this.confirmRecv = b; }
    public boolean confirmRecv() { return confirmRecv; }

    public static class Offer {
        public final String id, from, dev, ip, names;
        public final int count;
        public final long bytes, ts = System.currentTimeMillis();
        public volatile String state = "pending";
        public Offer(String id, String from, String dev, String ip, int count, long bytes, String names) {
            this.id = id; this.from = from; this.dev = dev; this.ip = ip;
            this.count = count; this.bytes = bytes; this.names = names;
        }
        public String json() {
            return "{\"id\":\"" + id + "\",\"from\":\"" + esc(from) + "\",\"count\":" + count
                 + ",\"bytes\":" + bytes + ",\"names\":\"" + esc(names) + "\",\"state\":\"" + state
                 + "\",\"age\":" + (System.currentTimeMillis() - ts) + "}";
        }
    }

    private final Map<String, Offer> offers = new ConcurrentHashMap<String, Offer>();
    private static final long OFFER_TTL_MS = 120000L;
    private final Map<String, Long> askGrants = new ConcurrentHashMap<String, Long>();

    public String offersJson() {
        StringBuilder sb = new StringBuilder("[");
        boolean first = true;
        for (Offer o : offers.values()) {
            if (!"pending".equals(o.state)) continue;
            if (!first) sb.append(',');
            first = false;
            sb.append(o.json());
        }
        return sb.append(']').toString();
    }

    public boolean decideOffer(String id, boolean ok) {
        if (id == null) return false;
        Offer o = offers.get(id);
        if (o == null) return false;
        synchronized (o) {
            if (!"pending".equals(o.state)) return false;
            o.state = ok ? "accepted" : "rejected";
            o.notifyAll();
        }
        return true;
    }

    private void gcOffers() {
        long now = System.currentTimeMillis();
        for (java.util.Map.Entry<String, Offer> e : offers.entrySet()) {
            Offer o = e.getValue();
            if (now - o.ts > OFFER_TTL_MS * 3) offers.remove(e.getKey());
        }
        for (java.util.Map.Entry<String, Long> e : askGrants.entrySet()) if (e.getValue() < now) askGrants.remove(e.getKey());
    }

    private static String askKey(String ip, String dev) { return (ip == null ? "" : ip) + "|" + (dev == null ? "" : dev); }

    /** A valid ticket: an accepted offer from the same peer, or an /api/ask approval (older client). */
    private boolean ticketOk(String oid, String ip, String dev) {
        if (oid != null && oid.length() > 0) {
            Offer o = offers.get(oid);
            if (o != null && "accepted".equals(o.state) && System.currentTimeMillis() - o.ts < OFFER_TTL_MS
                    && (o.ip == null || o.ip.equals(ip))) return true;
        }
        Long g = askGrants.get(askKey(ip, dev));
        return g != null && g > System.currentTimeMillis();
    }

    /** Live uploads for the party screen. */
    public String incoming() {
        StringBuilder sb = new StringBuilder("[");
        boolean first = true;
        for (java.util.Map.Entry<String, long[]> e : ups.entrySet()) {
            long[] v = e.getValue();
            if (!first) sb.append(',');
            first = false;
            sb.append("{\"name\":\"").append(esc(upNames.get(e.getKey()) == null ? "" : upNames.get(e.getKey())))
              .append("\",\"from\":\"").append(esc(upFrom.get(e.getKey()) == null ? "" : upFrom.get(e.getKey())))
              .append("\",\"got\":").append(v[0]).append(",\"size\":").append(v[1]).append("}");
        }
        return sb.append("]").toString();
    }

    private final String token;
    private final List<Item> items = Collections.synchronizedList(new ArrayList<Item>());
    private final Map<String, Client> clients = new ConcurrentHashMap<String, Client>();

    public static class Client {
        public final String id;
        public volatile String ip;
        public volatile long lastSeen;
        public final Map<String, Long> files = new ConcurrentHashMap<String, Long>();
        public Client(String id, String ip) { this.id = id; this.ip = ip; this.lastSeen = System.currentTimeMillis(); }
    }

    private Client touch(String cid, String ip) {
        if (cid == null || cid.isEmpty()) return null;
        Client c = clients.get(cid);
        if (c == null) { c = new Client(cid, ip); clients.put(cid, c); }
        c.ip = ip;
        c.lastSeen = System.currentTimeMillis();
        return c;
    }
    private ServerSocket socket;
    private int port = 0;
    private ExecutorService pool;
    private volatile boolean running = false;
    private volatile boolean visible = false;
    private DatagramSocket udp;
    public static final int DISCOVERY_PORT = 8787;

    public Server(Assets assets, File inboxDir, String deviceName) {
        this.assets = assets;
        this.inbox = inboxDir;
        if (!inbox.exists()) inbox.mkdirs();
        this.device = deviceName == null || deviceName.isEmpty() ? "موبايل" : deviceName;
        this.token = randomToken();
    }

    private static String randomToken() {
        String chars = "abcdefghjkmnpqrstuvwxyz23456789";
        Random r = new Random();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 5; i++) sb.append(chars.charAt(r.nextInt(chars.length())));
        return sb.toString();
    }

    public void setVisible(boolean v) { visible = v; }
    public boolean isVisible() { return visible; }

    public String token() { return token; }

    private volatile String pin = newPin();
    private volatile long pinIssued = System.currentTimeMillis();
    private volatile int pinFails = 0;
    private volatile long pinTtlMs = 5L * 60 * 1000;

    // SecureRandom مش Random: الأولى مبتتوقعش من وقت التشغيل
    private static final java.security.SecureRandom RND = new java.security.SecureRandom();
    private static String newPin() { return String.valueOf(100000 + RND.nextInt(900000)); }

    /** 4-digit code the receiving phone shows; an upload must carry it. */
    public void setPinTtlMinutes(int minutes) {
        if (minutes >= 1 && minutes <= 60) pinTtlMs = minutes * 60L * 1000L;
    }

    /** New code on demand (from the settings screen). */
    public void rotateNow() { rotatePin("manual"); }

    public String pin() {
        if (System.currentTimeMillis() - pinIssued > pinTtlMs) rotatePin("expired");
        return pin;
    }

    private synchronized void rotatePin(String why) {
        pin = newPin();
        pinIssued = System.currentTimeMillis();
        pinFails = 0;
        System.out.println("pin rotated: " + why);
    }

    /**
     * القفل لكل IP لوحده: اللي بيغلط ٣ مرات بيتقفل هو بس، والباقي بيكمّل عادي،
     * والكود نفسه ما بيتغيّرش بسبب محاولات حد تاني.
     */
    private static class IpState { int fails; long lockUntil; int rounds; }
    private final java.util.concurrent.ConcurrentHashMap<String, IpState> ipStates =
            new java.util.concurrent.ConcurrentHashMap<String, IpState>();

    private IpState ipState(String ip) {
        String k = (ip == null || ip.length() == 0) ? "?" : ip;
        IpState st = ipStates.get(k);
        if (st == null) { st = new IpState(); IpState prev = ipStates.putIfAbsent(k, st); if (prev != null) st = prev; }
        return st;
    }

    private boolean checkPin(String got, String ip) {
        long now = System.currentTimeMillis();
        if (now - pinIssued > pinTtlMs) rotatePin("expired");
        IpState st = ipState(ip);
        synchronized (st) {
            if (now < st.lockUntil) return false;
            if (got != null && got.equals(pin)) { st.fails = 0; st.rounds = 0; return true; }
            st.fails++;
            if (st.fails >= 3) {
                st.rounds++;
                long lock = Math.min(10L * 60 * 1000, 30L * 1000 * (1L << Math.min(5, st.rounds - 1)));
                st.lockUntil = now + lock;
                st.fails = 0;
            }
            return false;
        }
    }

    /** الرسالة اللي بتتبعت للمرسل لو هو مقفول مؤقتًا. */
    public String pinLockedMessage(String ip) {
        IpState st = ipState(ip);
        long left = (st.lockUntil - System.currentTimeMillis()) / 1000;
        if (left <= 0) return null;
        return "الاستقبال مقفول لك " + left + " ثانية بعد محاولات كود غلط كتير";
    }

    private static String ipOf(Socket s) {
        try { return s.getInetAddress() == null ? "" : s.getInetAddress().getHostAddress(); }
        catch (Throwable t) { return ""; }
    }
    public String device() { return device; }

    /** AES key derived from the 4-digit code both phones share. */
    static javax.crypto.spec.SecretKeySpec keyFromPin(String p) throws Exception {
        java.security.MessageDigest d = java.security.MessageDigest.getInstance("SHA-256");
        byte[] h = d.digest(("nawelni:" + p).getBytes("UTF-8"));
        byte[] k = new byte[16];
        System.arraycopy(h, 0, k, 0, 16);
        return new javax.crypto.spec.SecretKeySpec(k, "AES");
    }
    public int port() { return port; }
    public List<Item> items() { return items; }

    public Item addItem(String id, String name, String mime, long size, Blob blob) {
        return addItem(id, name, mime, size, blob, null, 0);
    }

    public Item addItem(String id, String name, String mime, long size, Blob blob, String pkg, int split) {
        Item it = new Item(id, name, mime == null ? "application/octet-stream" : mime, size, blob, pkg, split);
        items.add(it);
        return it;
    }

    public void removeItem(String id) {
        synchronized (items) {
            for (int i = 0; i < items.size(); i++) if (items.get(i).id.equals(id)) items.remove(i);
        }
    }

    public void clearItems() { items.clear(); }

    public int start() throws IOException {
        IOException last = null;
        for (int p = 8080; p <= 8090; p++) {
            try {
                socket = new ServerSocket();
                socket.setReuseAddress(true);
                socket.bind(new InetSocketAddress(p), 50);
                port = p;
                break;
            } catch (IOException e) { last = e; }
        }
        if (socket == null) throw last == null ? new IOException("no port") : last;
        running = true;
        purgeOldPartials();
        pool = Executors.newFixedThreadPool(32);
        Thread t = new Thread(new Runnable() {
            public void run() {
                while (running) {
                    try {
                        final Socket s = socket.accept();
                        pool.submit(new Runnable() { public void run() { handle(s); } });
                    } catch (IOException e) { }
                }
            }
        });
        t.setDaemon(true);
        t.start();
        startDiscovery();
        return port;
    }

    /** سقف حجم مجلد الاستقبال المؤقت. */
    private static final long INBOX_MAX_BYTES = 2L * 1024 * 1024 * 1024;

    /**
     * تنظيف مجلد الاستقبال المؤقت:
     * - أي ملف أقدم من ٧ أيام يتمسح،
     * - ملفات .partstate و.npart أقدم من ٢٤ ساعة تتمسح (استكمال ميت)،
     * - ولو الحجم عدّى ٢ ج.ب يتمسح الأقدم لحد ما ينزل تحت السقف.
     */
    private void purgeOldPartials() {
        try {
            java.util.List<File> files = new java.util.ArrayList<File>();
            collectFiles(inbox, files, 0);
            long now = System.currentTimeMillis();
            long total = 0;
            for (File f : files) {
                long age = now - f.lastModified();
                boolean state = f.getName().endsWith(".partstate") || f.getName().endsWith(".npart")
                        || f.getName().endsWith(".npartmd5");
                if (age > 7L * 24 * 3600 * 1000 || (state && age > 24L * 3600 * 1000)) { f.delete(); continue; }
                total += f.length();
            }
            if (total <= INBOX_MAX_BYTES) return;
            java.util.Collections.sort(files, new java.util.Comparator<File>() {
                public int compare(File a, File b) { return Long.compare(a.lastModified(), b.lastModified()); }
            });
            for (File f : files) {
                if (total <= INBOX_MAX_BYTES) break;
                if (!f.exists()) continue;
                long len = f.length();
                if (f.delete()) total -= len;
            }
        } catch (Throwable ignore) { }
    }

    private void collectFiles(File dir, java.util.List<File> out, int depth) {
        if (dir == null || depth > 6) return;
        File[] fs = dir.listFiles();
        if (fs == null) return;
        for (File f : fs) {
            if (f.isDirectory()) collectFiles(f, out, depth + 1);
            else out.add(f);
        }
    }

    private void startDiscovery() {
        try {
            udp = new DatagramSocket(null);
            udp.setReuseAddress(true);
            udp.bind(new InetSocketAddress(DISCOVERY_PORT));
            Thread t = new Thread(new Runnable() {
                public void run() {
                    byte[] buf = new byte[256];
                    while (running) {
                        try {
                            DatagramPacket p = new DatagramPacket(buf, buf.length);
                            udp.receive(p);
                            String msg = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8).trim();
                            if (!"WASSALHA?".equals(msg) || !visible) continue;
                            String json = "{\"name\":\"" + esc(device) + "\",\"port\":" + port + ",\"t\":\"" + token + "\",\"pin\":\"" + pin() + "\"}";
                            byte[] out = json.getBytes(StandardCharsets.UTF_8);
                            udp.send(new DatagramPacket(out, out.length, p.getAddress(), p.getPort()));
                        } catch (IOException e) { if (!running) break; }
                    }
                }
            });
            t.setDaemon(true);
            t.start();
        } catch (IOException e) { udp = null; }
    }

    public void stop() {
        running = false;
        try { if (udp != null) udp.close(); } catch (Exception ignore) { }
        try { if (socket != null) socket.close(); } catch (IOException e) { }
        if (pool != null) pool.shutdownNow();
    }

    public static String localIp() {
        try {
            Enumeration<NetworkInterface> nifs = NetworkInterface.getNetworkInterfaces();
            String wifi = null, other = null;
            while (nifs.hasMoreElements()) {
                NetworkInterface nif = nifs.nextElement();
                if (!nif.isUp() || nif.isLoopback()) continue;
                String name = nif.getName() == null ? "" : nif.getName().toLowerCase(Locale.US);
                boolean mobile = name.startsWith("rmnet") || name.startsWith("ccmni")
                        || name.startsWith("pdp") || name.startsWith("clat") || name.startsWith("dummy");
                if (mobile) continue;
                String ip = null;
                Enumeration<InetAddress> addrs = nif.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (!(a instanceof Inet4Address)) continue;
                    String s = a.getHostAddress();
                    if (s.startsWith("127.") || s.startsWith("169.254.")) continue;
                    ip = s;
                    break;
                }
                if (ip == null) continue;
                boolean local = name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("swlan")
                        || name.startsWith("eth") || name.startsWith("rndis") || name.startsWith("wl");
                if (local) { if (wifi == null) wifi = ip; }
                else if (other == null) other = ip;
            }
            return wifi != null ? wifi : other;
        } catch (Exception e) { return null; }
    }

    private void handle(Socket s) {
        try {
            s.setSoTimeout(120000);
            try { s.setTcpNoDelay(true); s.setSendBufferSize(262144); } catch (Exception ignore) { }
            InputStream in = new BufferedInputStream(s.getInputStream(), 65536);
            OutputStream out = new BufferedOutputStream(s.getOutputStream(), 65536);
            String reqLine = readLine(in);
            if (reqLine == null || reqLine.isEmpty()) { s.close(); return; }
            String[] parts = reqLine.split(" ");
            if (parts.length < 2) { s.close(); return; }
            String method = parts[0];
            String target = parts[1];
            Map<String, String> headers = new HashMap<String, String>();
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int i = line.indexOf(':');
                if (i > 0) headers.put(line.substring(0, i).trim().toLowerCase(Locale.US), line.substring(i + 1).trim());
            }
            String path = target;
            String query = "";
            int qi = target.indexOf('?');
            if (qi >= 0) { path = target.substring(0, qi); query = target.substring(qi + 1); }
            Map<String, String> q = parseQuery(query);
            while (path.contains("//")) path = path.replace("//", "/");
            if (path.startsWith("/f/")) { q.put("id", path.substring(3)); path = "/f"; }

            boolean authed = token.equals(q.get("t"));
            final Client client = authed ? touch(q.get("c"), s.getInetAddress() == null ? "" : s.getInetAddress().getHostAddress()) : null;

            if ("OPTIONS".equals(method)) {
                out.write(("HTTP/1.1 204 No Content\r\n" + cors() + "Content-Length: 0\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8));
                out.flush(); s.close(); return;
            }

            if ("/w".equals(path) || "/w/".equals(path) || "/web".equals(path)) {
                if (!authed) { send(out, 403, "text/html; charset=utf-8", "<html dir=rtl><body style=\"background:#0b1026;color:#fff;font-family:sans-serif;padding:40px;text-align:center\"><h2>اللينك ناقص الكود</h2><p>خد اللينك كامل من صاحبك.</p></body></html>".getBytes(StandardCharsets.UTF_8), null); s.close(); return; }
                byte[] wbody = assets.read("web.html");
                send(out, 200, "text/html; charset=utf-8", wbody, null);
            } else if ("/".equals(path) || "/index.html".equals(path)) {
                byte[] body = assets.read("index.html");
                send(out, 200, "text/html; charset=utf-8", body, null);
            } else if ("/thumb".equals(path) || "/icon".equals(path)) {
                if (!authed) { send(out, 403, "image/png", new byte[0], null); s.close(); return; }
                byte[] img = null;
                if (media != null) {
                    try {
                        img = "/thumb".equals(path) ? media.thumb(q.get("id"), q.get("kind")) : media.icon(q.get("pkg"));
                    } catch (Throwable ignore) { }
                }
                if (img == null || img.length == 0) { send(out, 404, "image/png", new byte[0], null); }
                else { send(out, 200, "/icon".equals(path) ? "image/png" : "image/jpeg", img, "Cache-Control: private, max-age=86400\r\n"); }
            } else if (path.startsWith("/api/")) {
                if (!authed) { sendJson(out, 403, "{\"error\":\"token\"}"); s.close(); return; }
                if ("/api/info".equals(path)) {
                    StringBuilder sb = new StringBuilder();
                    sb.append("{\"device\":\"").append(esc(device)).append("\",\"token\":\"").append(token).append("\",\"port\":").append(port);
                    sb.append(",\"fp\":\"").append(keys == null ? "" : fp(keys.publicKey())).append("\"");
                    sb.append(",\"files\":[");
                    synchronized (items) {
                        for (int i = 0; i < items.size(); i++) {
                            Item it = items.get(i);
                            if (i > 0) sb.append(',');
                            sb.append("{\"id\":\"").append(esc(it.id)).append("\",\"name\":\"").append(esc(it.name))
                              .append("\",\"size\":").append(it.size).append(",\"type\":\"").append(esc(it.mime)).append("\"");
                            if (it.pkg != null) sb.append(",\"pkg\":\"").append(esc(it.pkg)).append("\",\"split\":").append(it.split);
                            sb.append("}");
                        }
                    }
                    sb.append("]}");
                    sendJson(out, 200, sb.toString());
                } else if ("/api/incoming".equals(path)) {
                    sendJson(out, 200, incoming());
                } else if ("/api/clients".equals(path)) {
                    StringBuilder sb = new StringBuilder("{\"clients\":[");
                    long now = System.currentTimeMillis();
                    boolean firstC = true;
                    for (Client c : clients.values()) {
                        if (now - c.lastSeen > 120000) continue;
                        if (!firstC) sb.append(',');
                        firstC = false;
                        sb.append("{\"id\":\"").append(esc(c.id)).append("\",\"ip\":\"").append(esc(c.ip)).append("\",\"files\":{");
                        boolean firstF = true;
                        for (Map.Entry<String, Long> e : c.files.entrySet()) {
                            if (!firstF) sb.append(',');
                            firstF = false;
                            sb.append('"').append(esc(e.getKey())).append("\":").append(e.getValue().longValue());
                        }
                        sb.append("}}");
                    }
                    sb.append("]}");
                    sendJson(out, 200, sb.toString());
                } else if ("/api/visible".equals(path)) {
                    visible = "1".equals(q.get("on"));
                    sendJson(out, 200, "{\"visible\":" + visible + "}");
                } else if ("/api/progress".equals(path)) {
                    StringBuilder sb = new StringBuilder("{\"sent\":{");
                    synchronized (items) {
                        for (int i = 0; i < items.size(); i++) {
                            Item it = items.get(i);
                            if (i > 0) sb.append(',');
                            sb.append('"').append(esc(it.id)).append("\":").append(it.sent);
                        }
                    }
                    sb.append("}}");
                    sendJson(out, 200, sb.toString());
                } else if ("/api/key".equals(path)) {
                    if (keys == null) { sendJson(out, 200, "{\"k\":\"\",\"n\":\"\"}"); }
                    else {
                        sendJson(out, 200, "{\"k\":\"" + b64(keys.publicKey()) + "\",\"n\":\"" + newNonce() + "\"}");
                    }
                } else if ("/api/media".equals(path)) {
                    String kind = q.get("kind") == null ? "image" : q.get("kind");
                    int off = 0, lim = 60;
                    try { off = Math.max(0, Integer.parseInt(q.get("off"))); } catch (Exception e) { }
                    try { lim = Math.max(1, Math.min(200, Integer.parseInt(q.get("n")))); } catch (Exception e) { }
                    String body = media == null ? "{\"items\":[]}" : media.list(kind, off, lim);
                    sendJson(out, 200, body == null ? "{\"items\":[]}" : body);
                } else if ("/api/keys".equals(path)) {
                    int n = 8;
                    try { n = Math.max(1, Math.min(64, Integer.parseInt(q.get("n")))); } catch (Exception e) { }
                    StringBuilder sb = new StringBuilder("{\"k\":\"");
                    sb.append(keys == null ? "" : b64(keys.publicKey())).append("\",\"ns\":[");
                    for (int i = 0; i < n; i++) {
                        if (i > 0) sb.append(',');
                        sb.append('"').append(newNonce()).append('"');
                    }
                    sb.append("]}");
                    sendJson(out, 200, sb.toString());
                } else if ("/api/state".equals(path)) {
                    String nm = safeName(q.get("name") == null ? "file" : q.get("name"));
                    long want = 0;
                    try { want = Long.parseLong(q.get("size")); } catch (Exception e) { }
                    File f = targetFor(nm);
                    File pf = partFor(f);
                    String askMd5 = q.get("md5");
                    if (askMd5 != null && askMd5.length() > 0) {
                        File mf = md5For(f);
                        String prev = "";
                        try {
                            if (mf.exists()) {
                                byte[] ob = new byte[(int) Math.min(64, mf.length())];
                                java.io.FileInputStream fin = new FileInputStream(mf);
                                int n = fin.read(ob);
                                fin.close();
                                prev = n > 0 ? new String(ob, 0, n, StandardCharsets.UTF_8).trim() : "";
                            }
                        } catch (Throwable ignore) { }
                        if (prev.length() > 0 && !prev.equalsIgnoreCase(askMd5)) {
                            pf.delete();
                            new File(f.getParentFile(), f.getName() + ".partstate").delete();
                            mf.delete();
                        }
                    }
                    long have = pf.exists() ? pf.length() : 0;
                    if (want > 0 && have >= want) have = 0;
                    StringBuilder done = new StringBuilder("[");
                    File st = new File(f.getParentFile(), f.getName() + ".partstate");
                    boolean first = true;
                    if (st.exists()) {
                        java.io.BufferedReader br = new java.io.BufferedReader(
                                new java.io.InputStreamReader(new FileInputStream(st), StandardCharsets.UTF_8));
                        String ln;
                        while ((ln = br.readLine()) != null) {
                            ln = ln.trim();
                            if (ln.isEmpty() || ln.startsWith("#")) continue;
                            if (!first) done.append(',');
                            first = false;
                            done.append(ln);
                        }
                        br.close();
                    }
                    done.append("]");
                    sendJson(out, 200, "{\"have\":" + have + ",\"done\":" + done + "}");
                } else if ("/api/part".equals(path) && "POST".equals(method)) {
                    String name = q.get("name") == null ? "file" : q.get("name");
                    String dev = headers.get("x-dev");
                    String xKey = headers.get("x-key");
                    String xPub = headers.get("x-pub");
                    String xSig = headers.get("x-sig");
                    String xNonce = headers.get("x-nonce");
                    String wantMd5 = headers.get("x-md5");
                    long len = 0;
                    try { len = Long.parseLong(headers.get("content-length")); } catch (Exception e) { }
                    long off = 0;
                    try { off = Long.parseLong(q.get("off")); } catch (Exception e) { }
                    long total = 0;
                    try { total = Long.parseLong(q.get("total")); } catch (Exception e) { }
                    int idx = 0;
                    try { idx = Integer.parseInt(q.get("i")); } catch (Exception e) { }
                    int partCount = 1;
                    try { partCount = Integer.parseInt(q.get("parts")); } catch (Exception e) { }
                    if (off < 0 || total <= 0 || idx < 0 || partCount < 1) {
                        sendJson(out, 400, "{\"error\":\"range\"}"); s.close(); return;
                    }
                    boolean signed = keys != null && dev != null && xSig != null && xNonce != null;
                    if (signed && !useNonce(xNonce)) {
                        sendJson(out, 403, "{\"error\":\"replay\"}"); s.close(); return;
                    }
                    boolean trusted = false;
                    if (signed) {
                        try {
                            byte[] stored = keys.trustedKey(dev);
                            if (stored != null && xPub != null && stored.length == unb64(xPub).length) {
                                String signedData = name + "|" + len + "|" + (wantMd5 == null ? "" : wantMd5) + "|" + off + "|" + xNonce;
                                trusted = keys.verify(dev, signedData.getBytes(StandardCharsets.UTF_8), unb64(xSig));
                            }
                        } catch (Throwable ignore) { }
                    }
                    boolean pinOk = false;
                    boolean ticketed = confirmRecv && ticketOk(headers.get("x-oid"), ipOf(s), dev);
                    if (!trusted && !ticketed && q.get("pin") != null) pinOk = checkPin(q.get("pin"), ipOf(s));
                    if (!trusted && !pinOk && !ticketed) { sendJson(out, 403, "{\"error\":\"pin\"}"); s.close(); return; }
                    if (confirmRecv && !ticketOk(headers.get("x-oid"), ipOf(s), dev)) {
                        sendJson(out, 403, "{\"error\":\"offer\"}"); s.close(); return;
                    }

                    if (name.endsWith("/")) {
                        // Empty folder: create it and stop — there is no file to write.
                        File d = new File(inbox, safeRel(name));
                        try { d.mkdirs(); } catch (Throwable ignore) { }
                        if (received != null) { try { received.onDir(name); } catch (Throwable ignore) { } }
                        sendJson(out, 200, "{\"ok\":true,\"dir\":true}");
                        s.close(); return;
                    }
                    File target1 = targetFor(name);
                    File work1 = partFor(target1);
                    stampMd5(target1, wantMd5);
                    java.io.InputStream src = len > 0 ? new Bounded(in, len) : in;
                    java.io.InputStream body = src;
                    String mode = "plain";
                    if (xKey != null && keys != null) {
                        byte[] iv = new byte[16];
                        int rd = 0;
                        while (rd < 16) { int n = src.read(iv, rd, 16 - rd); if (n <= 0) break; rd += n; }
                        byte[] sk = keys.unwrap(unb64(xKey));
                        javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                        ci.init(javax.crypto.Cipher.DECRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"),
                                new javax.crypto.spec.IvParameterSpec(iv));
                        body = new javax.crypto.CipherInputStream(src, ci);
                        mode = "key";
                    } else if ("1".equals(q.get("enc"))) {
                        byte[] iv = new byte[16];
                        int rd = 0;
                        while (rd < 16) { int n = src.read(iv, rd, 16 - rd); if (n <= 0) break; rd += n; }
                        javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                        ci.init(javax.crypto.Cipher.DECRYPT_MODE, keyFromPin(pin), new javax.crypto.spec.IvParameterSpec(iv));
                        body = new javax.crypto.CipherInputStream(src, ci);
                        mode = "pin";
                    }
                    RandomAccessFile raf = new RandomAccessFile(work1, "rw");
                    // ملف قديم بنفس الاسم وأطول من الجديد كان بيسيب ديل قديم في الآخر،
                    // فالملف المستلم يطلع تالف. نقصّه لمقاس الملف الجاي.
                    if (raf.length() > total) { try { raf.setLength(total); } catch (Throwable ignore) { } }
                    raf.seek(off);
                    byte[] buf = new byte[262144];
                    long got = 0;
                    final String upKey = (q.get("from") == null ? "" : q.get("from")) + "|" + name;
                    ups.putIfAbsent(upKey, new long[]{0, total});
                    upNames.put(upKey, name);
                    upFrom.put(upKey, q.get("from") == null ? "" : q.get("from"));
                    long partStart = System.currentTimeMillis();
                    if (!partStarted.containsKey(name)) partStarted.put(name, partStart);
                    while (true) {
                        int n = body.read(buf, 0, buf.length);
                        if (n <= 0) break;
                        raf.write(buf, 0, n);
                        got += n;
                        long[] v = ups.get(upKey);
                        if (v != null) v[0] = Math.min(total, v[0] + n);
                    }
                    raf.close();
                    File st = new File(target1.getParentFile(), target1.getName() + ".partstate");
                    int doneCount = 0;
                    synchronized (partLock) {
                        java.util.Set<String> have = new java.util.LinkedHashSet<String>();
                        String header = "#" + partCount;
                        boolean reset = true;
                        if (st.exists()) {
                            java.io.BufferedReader br0 = new java.io.BufferedReader(
                                    new java.io.InputStreamReader(new FileInputStream(st), StandardCharsets.UTF_8));
                            String l0;
                            while ((l0 = br0.readLine()) != null) {
                                l0 = l0.trim();
                                if (l0.isEmpty()) continue;
                                if (l0.startsWith("#")) { if (l0.equals(header)) reset = false; continue; }
                                have.add(l0);
                            }
                            br0.close();
                        }
                        if (reset) have.clear();
                        have.add(String.valueOf(idx));
                        FileOutputStream fo = new FileOutputStream(st, false);
                        fo.write((header + "\n").getBytes(StandardCharsets.UTF_8));
                        for (String h : have) fo.write((h + "\n").getBytes(StandardCharsets.UTF_8));
                        fo.close();
                        doneCount = have.size();
                    }
                    boolean complete = doneCount >= partCount;
                    String have = null;
                    boolean md5ok = false;
                    if (complete) {
                        ups.remove(upKey);
                        have = md5OfFile(work1);
                        md5ok = wantMd5 != null && have != null && wantMd5.equalsIgnoreCase(have);
                        Long t0 = partStarted.remove(name);
                        st.delete();
                        if (wantMd5 == null || md5ok) commitPart(target1);
                        else try { work1.delete(); } catch (Throwable ignore) { }
                        try { md5For(target1).delete(); } catch (Throwable ignore) { }
                        if (received != null) {
                            try {
                                received.onFile(target1, name, q.get("from"), md5ok, wantMd5 != null,
                                        System.currentTimeMillis() - (t0 == null ? partStart : t0), have);
                            } catch (Throwable ignore) { }
                        }
                    }
                    sendJson(out, 200, "{\"ok\":true,\"part\":" + idx + ",\"got\":" + got + ",\"done\":" + doneCount
                            + ",\"parts\":" + partCount + ",\"complete\":" + complete + ",\"md5ok\":" + md5ok
                            + ",\"md5\":\"" + (have == null ? "" : have) + "\",\"mode\":\"" + mode + "\"}");
                } else if ("/api/p2p-hello".equals(path)) {
                    // Wi-Fi Direct: the link itself is the credential, so no pin — but the same
                    // confirm-before-receive card decides whether the transfer starts.
                    String hfrom = q.get("from") == null ? "جهاز" : q.get("from");
                    int hcnt = 1;
                    try { hcnt = Integer.parseInt(q.get("count")); } catch (Exception e) { }
                    long hby = 0;
                    try { hby = Long.parseLong(q.get("bytes")); } catch (Exception e) { }
                    String hnames = q.get("names") == null ? "" : q.get("names");
                    gcOffers();
                    String extra = ",\"t\":\"" + token + "\",\"port\":" + port + ",\"name\":\"" + esc(device) + "\"";
                    if (!confirmRecv) {
                        sendJson(out, 200, "{\"ok\":true,\"state\":\"accepted\",\"oid\":\"\"" + extra + "}");
                        s.close(); return;
                    }
                    String hid = newNonce();
                    final Offer hof = new Offer(hid.length() > 12 ? hid.substring(0, 12) : hid, hfrom,
                            q.get("dev"), ipOf(s), hcnt, hby, hnames);
                    offers.put(hof.id, hof);
                    if (offersUi != null) { try { offersUi.onOffer(hof.json()); } catch (Throwable ignore) { } }
                    long hend = hof.ts + OFFER_TTL_MS;
                    synchronized (hof) {
                        while ("pending".equals(hof.state) && System.currentTimeMillis() < hend) {
                            try { hof.wait(400); } catch (Throwable ignore) { }
                        }
                        if ("pending".equals(hof.state)) hof.state = "expired";
                    }
                    boolean hok = "accepted".equals(hof.state);
                    sendJson(out, 200, "{\"ok\":" + hok + ",\"state\":\"" + hof.state + "\",\"oid\":\""
                            + (hok ? hof.id : "") + "\"" + (hok ? extra : "") + "}");
                    s.close(); return;
                } else if ("/api/offers".equals(path)) {
                    gcOffers();
                    sendJson(out, 200, "{\"offers\":" + offersJson() + "}");
                } else if ("/api/offer/decide".equals(path)) {
                    boolean okd = "1".equals(q.get("ok")) || "true".equals(q.get("ok"));
                    boolean done = decideOffer(q.get("id"), okd);
                    sendJson(out, done ? 200 : 404, "{\"ok\":" + done + "}");
                } else if ("/api/offer".equals(path) && "POST".equals(method)) {
                    if (!checkPin(q.get("pin"), ipOf(s))) { sendJson(out, 403, "{\"error\":\"pin\"}"); s.close(); return; }
                    String ofrom = q.get("from") == null ? "device" : q.get("from");
                    String odev = q.get("dev");
                    int ocnt = 1;
                    try { ocnt = Integer.parseInt(q.get("count")); } catch (Exception e) { }
                    long oby = 0;
                    try { oby = Long.parseLong(q.get("bytes")); } catch (Exception e) { }
                    String onames = q.get("names") == null ? "" : q.get("names");
                    String oip = ipOf(s);
                    gcOffers();
                    if (!confirmRecv) {
                        sendJson(out, 200, "{\"ok\":true,\"state\":\"accepted\",\"oid\":\"\",\"gate\":\"off\"}");
                        s.close(); return;
                    }
                    String oidv = newNonce();
                    final Offer of = new Offer(oidv.length() > 12 ? oidv.substring(0, 12) : oidv, ofrom, odev, oip, ocnt, oby, onames);
                    offers.put(of.id, of);
                    if (offersUi != null) { try { offersUi.onOffer(of.json()); } catch (Throwable ignore) { } }
                    long oend = of.ts + OFFER_TTL_MS;
                    synchronized (of) {
                        while ("pending".equals(of.state) && System.currentTimeMillis() < oend) {
                            try { of.wait(400); } catch (Throwable ignore) { }
                        }
                        if ("pending".equals(of.state)) of.state = "expired";
                    }
                    boolean ook = "accepted".equals(of.state);
                    sendJson(out, 200, "{\"ok\":" + ook + ",\"state\":\"" + of.state + "\",\"oid\":\""
                            + (ook ? of.id : "") + "\"}");
                    s.close(); return;
                } else if ("/api/ask".equals(path)) {
                    if (!checkPin(q.get("pin"), ipOf(s))) { sendJson(out, 403, "{\"error\":\"pin\"}"); s.close(); return; }
                    String from = q.get("from") == null ? "جهاز" : q.get("from");
                    String nm = q.get("name") == null ? "ملف" : q.get("name");
                    long sz = 0;
                    try { sz = Long.parseLong(q.get("size")); } catch (Exception e) { }
                    boolean ok = false;
                    if (ask != null) { try { ok = ask.onAsk(from, q.get("dev"), nm, sz); } catch (Throwable ignore) { } }
                    if (ok) askGrants.put(askKey(ipOf(s), q.get("dev")), System.currentTimeMillis() + 300000L);
                    if (ok && keys != null && q.get("dev") != null && q.get("pub") != null) {
                        try { keys.remember(q.get("dev"), unb64(q.get("pub"))); } catch (Throwable ignore) { }
                    }
                    sendJson(out, 200, "{\"ok\":" + ok + "}");
                } else if ("/api/send".equals(path) && "POST".equals(method)) {
                    String name = q.get("name") == null ? "file" : q.get("name");
                    String dev = headers.get("x-dev");
                    String xKey = headers.get("x-key");
                    String xPub = headers.get("x-pub");
                    String xSig = headers.get("x-sig");
                    String xNonce = headers.get("x-nonce");
                    String wantMd5 = headers.get("x-md5");
                    long len = 0;
                    try { len = Long.parseLong(headers.get("content-length")); } catch (Exception e) { }
                    long off = 0;
                    try { off = Long.parseLong(q.get("off")); } catch (Exception e) { }
                    if (off < 0) off = 0;

                    // A signed request is single use: a replay is refused even if its pin still works.
                    boolean signed = keys != null && dev != null && xSig != null && xNonce != null;
                    if (signed && !useNonce(xNonce)) {
                        sendJson(out, 403, "{\"error\":\"replay\"}"); s.close(); return;
                    }
                    boolean trusted = false;
                    if (signed) {
                        try {
                            byte[] stored = keys.trustedKey(dev);
                            if (stored != null && xPub != null && stored.length == unb64(xPub).length) {
                                String signedData = name + "|" + len + "|" + (wantMd5 == null ? "" : wantMd5) + "|" + off + "|" + xNonce;
                                trusted = keys.verify(dev, signedData.getBytes(StandardCharsets.UTF_8), unb64(xSig));
                            }
                        } catch (Throwable ignore) { }
                    }
                    boolean pinOk = false;
                    boolean ticketed = confirmRecv && ticketOk(headers.get("x-oid"), ipOf(s), dev);
                    if (!trusted && !ticketed && q.get("pin") != null) pinOk = checkPin(q.get("pin"), ipOf(s));
                    if (!trusted && !pinOk && !ticketed) {
                        sendJson(out, 403, "{\"error\":\"pin\"}"); s.close(); return;
                    }
                    if (confirmRecv && !ticketOk(headers.get("x-oid"), ipOf(s), dev)) {
                        sendJson(out, 403, "{\"error\":\"offer\"}"); s.close(); return;
                    }

                    if (name.endsWith("/")) {
                        // Empty folder: create it and stop — there is no file to write.
                        File d = new File(inbox, safeRel(name));
                        try { d.mkdirs(); } catch (Throwable ignore) { }
                        if (received != null) { try { received.onDir(name); } catch (Throwable ignore) { } }
                        sendJson(out, 200, "{\"ok\":true,\"dir\":true}");
                        s.close(); return;
                    }
                    File target1 = targetFor(name);
                    File work1 = partFor(target1);
                    stampMd5(target1, wantMd5);
                    RandomAccessFile raf = new RandomAccessFile(work1, "rw");
                    if (off == 0) raf.setLength(0);
                    raf.seek(off);
                    byte[] buf = new byte[131072];
                    long got = 0;
                    java.security.MessageDigest dig = null;
                    if (off == 0) {
                        try { dig = java.security.MessageDigest.getInstance("MD5"); } catch (Throwable ignore) { }
                    }
                    // The socket stays open for the reply, so an encrypted body must be
                    // bounded by Content-Length; otherwise the read waits for an EOF that
                    // never comes and both sides deadlock.
                    java.io.InputStream src = len > 0 ? new Bounded(in, len) : in;
                    java.io.InputStream body = src;
                    String mode = "plain";
                    if (xKey != null && keys != null) {
                        byte[] iv = new byte[16];
                        int rd = 0;
                        while (rd < 16) { int n = src.read(iv, rd, 16 - rd); if (n <= 0) break; rd += n; }
                        byte[] sk = keys.unwrap(unb64(xKey));
                        javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                        ci.init(javax.crypto.Cipher.DECRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"),
                                new javax.crypto.spec.IvParameterSpec(iv));
                        body = new javax.crypto.CipherInputStream(src, ci);
                        mode = "key";
                    } else if ("1".equals(q.get("enc"))) {
                        byte[] iv = new byte[16];
                        int rd = 0;
                        while (rd < 16) { int n = src.read(iv, rd, 16 - rd); if (n <= 0) break; rd += n; }
                        javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                        ci.init(javax.crypto.Cipher.DECRYPT_MODE, keyFromPin(pin),
                                new javax.crypto.spec.IvParameterSpec(iv));
                        body = new javax.crypto.CipherInputStream(src, ci);
                        mode = "pin";
                    }
                    final String upKey = (q.get("from") == null ? "" : q.get("from")) + "|" + name;
                    long shown = len > 0 && !"plain".equals(mode) ? Math.max(0, len - 16) : Math.max(0, len);
                    ups.put(upKey, new long[]{off, off + shown});
                    upNames.put(upKey, name);
                    upFrom.put(upKey, q.get("from") == null ? "" : q.get("from"));
                    final long t0 = System.currentTimeMillis();
                    while (true) {
                        int n = body.read(buf, 0, buf.length);
                        if (n <= 0) break;
                        raf.write(buf, 0, n);
                        if (dig != null) dig.update(buf, 0, n);
                        got += n;
                        long[] v = ups.get(upKey);
                        if (v != null) v[0] = off + got;
                    }
                    ups.remove(upKey);
                    raf.close();
                    String have = dig != null ? hex(dig.digest()) : md5OfFile(work1);
                    boolean md5ok = wantMd5 != null && have != null && wantMd5.equalsIgnoreCase(have);
                    // Single-shot upload: the whole body (or the rest of it) arrived in one request,
                    // so a matching fingerprint means the file is complete.
                    boolean finished = got > 0 && (wantMd5 == null || md5ok);
                    if (finished) { commitPart(target1); try { md5For(target1).delete(); } catch (Throwable ignore) { } }
                    else if (got > 0 && wantMd5 != null) try { work1.delete(); } catch (Throwable ignore) { }
                    if (finished && received != null) {
                        try { received.onFile(target1, name, q.get("from"), md5ok, wantMd5 != null, System.currentTimeMillis() - t0, have); } catch (Throwable ignore) { }
                    }
                    sendJson(out, 200, "{\"ok\":true,\"received\":" + got + ",\"off\":" + off + ",\"md5ok\":" + md5ok
                            + ",\"md5\":\"" + (have == null ? "" : have) + "\",\"mode\":\"" + mode + "\"}");
                } else {
                    sendJson(out, 404, "{\"error\":\"no\"}");
                }
            } else if (path.startsWith("/local/")) {
                if (!authed) { sendJson(out, 403, "{\"error\":\"token\"}"); s.close(); return; }
                String nm = java.net.URLDecoder.decode(path.substring(7), "UTF-8");
                Item loc = localOpener == null ? null : localOpener.open(nm);
                if (loc == null) { sendJson(out, 404, "{\"error\":\"missing\"}"); s.close(); return; }
                sendFile(out, loc, headers.get("range"), client);
            } else if ("/f".equals(path)) {
                if (!authed) { sendJson(out, 403, "{\"error\":\"token\"}"); s.close(); return; }
                Item it = null;
                synchronized (items) {
                    for (Item x : items) if (x.id.equals(q.get("id"))) { it = x; break; }
                }
                if (it == null) { sendJson(out, 404, "{\"error\":\"missing\"}"); s.close(); return; }
                sendFile(out, it, headers.get("range"), client);
            } else {
                String rel = path.startsWith("/") ? path.substring(1) : path;
                if (rel.contains("..")) { sendJson(out, 400, "{}"); s.close(); return; }
                try {
                    byte[] body = assets.read(rel);
                    send(out, 200, mimeOf(rel), body, null);
                } catch (IOException e) {
                    send(out, 404, "text/plain; charset=utf-8", "not found".getBytes(StandardCharsets.UTF_8), null);
                }
            }
            out.flush();
            s.close();
        } catch (Exception e) {
            try { s.close(); } catch (IOException ignore) { }
        }
    }

    /** Stops at Content-Length so a kept-alive socket never blocks a body read. */
    static final class Bounded extends java.io.InputStream {
        private final java.io.InputStream in;
        private long left;
        Bounded(java.io.InputStream in, long len) { this.in = in; this.left = len; }
        public int read() throws IOException {
            if (left <= 0) return -1;
            int b = in.read();
            if (b >= 0) left--;
            return b;
        }
        public int read(byte[] b, int off, int n) throws IOException {
            if (left <= 0) return -1;
            int want = (int) Math.min(n, left);
            int r = in.read(b, off, want);
            if (r > 0) left -= r;
            return r;
        }
        public int available() throws IOException { return (int) Math.min(in.available(), left); }
        public void close() throws IOException { in.close(); }
    }

    /** File with unknown length: send without Content-Length and close the connection at the end. */
    private void streamUnknown(OutputStream out, Item it, Client client) throws IOException {
        StringBuilder h = new StringBuilder();
        h.append("HTTP/1.1 200 OK\r\n");
        h.append(cors());
        h.append("Content-Type: ").append(it.mime).append("\r\n");
        h.append("Content-Disposition: attachment; filename*=UTF-8''").append(enc(it.name)).append("\r\n");
        h.append("Connection: close\r\n\r\n");
        out.write(h.toString().getBytes(StandardCharsets.UTF_8));
        InputStream is = it.blob.open();
        try {
            byte[] buf = new byte[131072];
            int n;
            while ((n = is.read(buf)) > 0) {
                out.write(buf, 0, n);
                it.sent += n;
                addClientBytes(client, it.id, n);
            }
            out.flush();
        } finally {
            try { is.close(); } catch (IOException ignore) { }
        }
    }

    private void sendFile(OutputStream out, Item it, String range, Client client) throws IOException {
        long total = it.size;
        if (total <= 0) { streamUnknown(out, it, client); return; }
        long start = 0, end = total - 1;
        boolean partial = false;
        if (range != null && range.startsWith("bytes=")) {
            String r = range.substring(6).trim();
            int dash = r.indexOf('-');
            try {
                if (dash > 0) {
                    start = Long.parseLong(r.substring(0, dash).trim());
                    String e = r.substring(dash + 1).trim();
                    if (!e.isEmpty()) end = Long.parseLong(e);
                } else if (dash == 0 && r.length() > 1) {
                    long tail = Long.parseLong(r.substring(1).trim());
                    start = Math.max(0, total - tail);
                }
            } catch (NumberFormatException e) { start = 0; end = total - 1; }
            if (start > total - 1) start = total - 1;
            if (start < 0) start = 0;
            if (end > total - 1) end = total - 1;
            partial = true;
        }
        long len = end - start + 1;
        StringBuilder h = new StringBuilder();
        h.append("HTTP/1.1 ").append(partial ? "206 Partial Content" : "200 OK").append("\r\n");
        h.append(cors());
        h.append("Content-Type: ").append(it.mime).append("\r\n");
        h.append("Accept-Ranges: bytes\r\n");
        if (partial) h.append("Content-Range: bytes ").append(start).append('-').append(end).append('/').append(total).append("\r\n");
        h.append("Content-Length: ").append(len).append("\r\n");
        h.append("Content-Disposition: attachment; filename*=UTF-8''").append(enc(it.name)).append("\r\n");
        h.append("Connection: close\r\n\r\n");
        out.write(h.toString().getBytes(StandardCharsets.UTF_8));

        InputStream is = it.blob.open();
        try {
            long skipped = 0;
            while (skipped < start) {
                long n = is.skip(start - skipped);
                if (n <= 0) break;
                skipped += n;
            }
            byte[] buf = new byte[131072];
            long remaining = len;
            while (remaining > 0) {
                int n = is.read(buf, 0, (int) Math.min(buf.length, remaining));
                if (n <= 0) break;
                out.write(buf, 0, n);
                remaining -= n;
                it.sent += n;
                addClientBytes(client, it.id, n);
            }
            out.flush();
        } finally {
            try { is.close(); } catch (IOException ignore) { }
        }
    }

    private void addClientBytes(Client c, String id, long n) {
        if (c == null) return;
        Long cur = c.files.get(id);
        c.files.put(id, (cur == null ? 0L : cur.longValue()) + n);
    }

    private void send(OutputStream out, int code, String type, byte[] body, String extra) throws IOException {
        StringBuilder h = new StringBuilder();
        h.append("HTTP/1.1 ").append(code).append(" OK\r\n");
        h.append(cors());
        h.append("Content-Type: ").append(type).append("\r\n");
        if (extra == null || !extra.contains("Cache-Control")) h.append("Cache-Control: no-store\r\n");
        h.append("Content-Length: ").append(body.length).append("\r\n");
        if (extra != null) h.append(extra);
        h.append("Connection: close\r\n\r\n");
        out.write(h.toString().getBytes(StandardCharsets.UTF_8));
        out.write(body);
        out.flush();
    }

    private void sendJson(OutputStream out, int code, String json) throws IOException {
        send(out, code, "application/json; charset=utf-8", json.getBytes(StandardCharsets.UTF_8), null);
    }

    private static String cors() {
        return "Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Headers: *\r\nAccess-Control-Allow-Methods: GET,POST,OPTIONS\r\n";
    }

    private static String mimeOf(String rel) {
        String r = rel.toLowerCase(Locale.US);
        if (r.endsWith(".html")) return "text/html; charset=utf-8";
        if (r.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (r.endsWith(".css")) return "text/css; charset=utf-8";
        if (r.endsWith(".json")) return "application/json; charset=utf-8";
        if (r.endsWith(".png")) return "image/png";
        if (r.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    private static String safeName(String n) {
        return n.replace('/', '_').replace('\\', '_').replace("..", "_");
    }

    /** بيسيب شكل المجلدات (a/b/c) لكن بينضّف كل جزء لوحده. */
    static String safeRel(String n) {
        if (n == null) return "file";
        String[] parts = n.replace('\\', '/').split("/");
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            p = p == null ? "" : p.trim();
            if (p.length() == 0 || p.equals(".") || p.equals("..")) continue;
            p = p.replaceAll("[\\p{Cntrl}\\:\\*\\?\"<>|]", "_");
            if (p.length() > 120) {
                int dot = p.lastIndexOf('.');
                String ext = (dot > 0 && p.length() - dot <= 12) ? p.substring(dot) : "";
                int keep = 120 - ext.length();
                p = p.substring(0, Math.max(1, keep)) + ext;
            }
            if (sb.length() > 0) sb.append('/');
            sb.append(p);
        }
        return sb.length() == 0 ? "file" : sb.toString();
    }

    /** ملف الهدف جوه مجلد الاستقبال، مع إنشاء المجلدات، ومن غير ما يخرج بره. */
    private File targetFor(String name) {
        String rel = safeRel(name);
        File f = new File(inbox, rel);
        try {
            String base = inbox.getCanonicalPath();
            String p = f.getCanonicalPath();
            if (!p.startsWith(base + File.separator)) return new File(inbox, safeName(name));
        } catch (Throwable ignore) {
            return new File(inbox, safeName(name));
        }
        File parent = f.getParentFile();
        if (parent != null && !parent.exists()) { try { parent.mkdirs(); } catch (Throwable ignore) { } }
        return f;
    }

    /** Temporary file next to the target: the real name only appears when the transfer completes,
     *  so an interrupted transfer can never destroy a file already sitting there. */
    private File partFor(File target) {
        return new File(target.getParentFile(), target.getName() + ".npart");
    }

    /** Fingerprint of the file currently being received into the temp file. */
    private File md5For(File target) {
        return new File(target.getParentFile(), target.getName() + ".npartmd5");
    }

    private void stampMd5(File target, String md5) {
        if (md5 == null || md5.length() == 0) return;
        File m = md5For(target);
        // الأجزاء بتوصل في نفس الوقت: القارّة والكتابة لازم يكونوا تحت قفل واحد،
        // وإلا جزء ممكن يقرا نص بصمة ويكتشف «ملف مختلف» فيمسح الشغل اللي ماشي.
        synchronized (partLock) {
        try {
            if (m.exists()) {
                byte[] old = new byte[(int) Math.min(64, m.length())];
                java.io.FileInputStream fin = new FileInputStream(m);
                int n = fin.read(old);
                fin.close();
                String prev = n > 0 ? new String(old, 0, n, StandardCharsets.UTF_8).trim() : "";
                if (!prev.equalsIgnoreCase(md5)) {
                    // ملف مختلف بنفس الاسم: الاستكمال القديم مالوش لازمة
                    partFor(target).delete();
                    new File(target.getParentFile(), target.getName() + ".partstate").delete();
                }
            }
            java.io.FileOutputStream out = new FileOutputStream(m, false);
            out.write(md5.getBytes(StandardCharsets.UTF_8));
            out.close();
        } catch (Throwable ignore) { }
        }
    }

    /** Promote the finished temp file to its real name. */
    private void commitPart(File target) {
        File p = partFor(target);
        try {
            if (!p.exists()) return;
            if (target.exists()) target.delete();
            if (!p.renameTo(target)) {
                java.io.InputStream in = new FileInputStream(p);
                java.io.OutputStream out = new FileOutputStream(target);
                byte[] b = new byte[65536];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
                in.close(); out.close();
                p.delete();
            }
        } catch (Throwable ignore) { }
    }

    private static String enc(String s) {
        try { return URLEncoder.encode(s, "UTF-8").replace("+", "%20"); } catch (Exception e) { return s; }
    }

    private static String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ");
    }

    private static Map<String, String> parseQuery(String q) {
        Map<String, String> m = new HashMap<String, String>();
        if (q == null || q.isEmpty()) return m;
        for (String pair : q.split("&")) {
            int i = pair.indexOf('=');
            try {
                if (i > 0) m.put(URLDecoder.decode(pair.substring(0, i), "UTF-8"), URLDecoder.decode(pair.substring(i + 1), "UTF-8"));
            } catch (Exception e) { }
        }
        return m;
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) != -1) {
            if (c == '\n') break;
            if (c != '\r') bo.write(c);
            if (bo.size() > 16384) break;
        }
        if (c == -1 && bo.size() == 0) return null;
        return new String(bo.toByteArray(), StandardCharsets.UTF_8);
    }
}
