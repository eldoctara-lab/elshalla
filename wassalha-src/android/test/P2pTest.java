import eg.wassalha.Server;
import java.io.*;
import java.net.*;

/** Wi-Fi Direct link approval: /api/p2p-hello must hand over a ticket only after the user accepts. */
public class P2pTest {
    static int port; static String token; static String pin;
    static int pass = 0, fail = 0;
    static void ok(String n, boolean c, String d) {
        if (c) { pass++; System.out.println("PASS  " + n); } else { fail++; System.out.println("FAIL  " + n + "   -> " + d); }
    }
    static String[] req(String method, String path, byte[] body, String... hdrs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + path).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(5000); c.setReadTimeout(30000);
        for (int i = 0; hdrs != null && i + 1 < hdrs.length; i += 2) c.setRequestProperty(hdrs[i], hdrs[i + 1]);
        if (body != null) { c.setDoOutput(true); c.setFixedLengthStreamingMode(body.length); c.getOutputStream().write(body); }
        int code = c.getResponseCode();
        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        if (in != null) { byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) bo.write(b, 0, n); in.close(); }
        return new String[]{String.valueOf(code), new String(bo.toByteArray(), "UTF-8")};
    }
    public static void main(String[] a) throws Exception {
        File inbox = new File("/tmp/p2ptest/inbox");
        if (inbox.exists()) { File[] fs = inbox.listFiles(); if (fs != null) for (File f : fs) f.delete(); }
        inbox.mkdirs();
        final File assets = new File("/tmp/proj/wassalha/assets");
        Server s = new Server(new Server.Assets() {
            public byte[] read(String p) throws IOException { File f = new File(assets, p); if (!f.exists()) throw new FileNotFoundException(p);
                byte[] b = new byte[(int) f.length()]; DataInputStream in = new DataInputStream(new FileInputStream(f)); in.readFully(b); in.close(); return b; }
        }, inbox, "Test Phone");
        s.setConfirmRecv(true);
        s.setOffersUi(new Server.OffersUi() { public void onOffer(String json) { System.out.println("UI_OFFER " + json); } });
        s.start();
        port = s.port(); token = s.token(); pin = s.pin();

        final String q = "/api/p2p-hello?t=" + token + "&from=Redmi&dev=devP&count=2&bytes=4096&names=a.txt,b.txt";
        final String[][] res = new String[1][];
        Thread t = new Thread(new Runnable() { public void run() {
            try { res[0] = req("POST", q, new byte[0]); } catch (Exception e) { res[0] = new String[]{"ERR", e.toString()}; } } });
        t.start();
        Thread.sleep(700);
        String offers = req("GET", "/api/offers?t=" + token, null)[1];
        ok("1a p2p link raises the same approval card", offers.contains("\"state\":\"pending\""), offers);
        String oid = offers.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
        s.decideOffer(oid, true);
        t.join(10000);
        ok("1b accepted link returns ticket + token + port",
                res[0][0].equals("200") && res[0][1].contains("\"ok\":true") && res[0][1].contains(oid)
                        && res[0][1].contains("\"t\":\"" + token + "\"") && res[0][1].contains("\"port\":"),
                res[0][0] + " " + res[0][1]);

        // the ticket works for an upload (no pin needed)
        byte[] payload = "p2p body".getBytes("UTF-8");
        String[] up = req("POST", "/api/send?t=" + token + "&name=p2p.txt", payload, "x-oid", oid, "Content-Type", "application/octet-stream");
        ok("1c upload with the p2p ticket accepted", up[0].equals("200"), up[0] + " " + up[1]);
        ok("1d file written", new File(inbox, "p2p.txt").exists(), "exists");

        // rejection
        final String[][] res2 = new String[1][];
        Thread t2 = new Thread(new Runnable() { public void run() {
            try { res2[0] = req("POST", q, new byte[0]); } catch (Exception e) { res2[0] = new String[]{"ERR", e.toString()}; } } });
        t2.start();
        Thread.sleep(700);
        String offers2 = req("GET", "/api/offers?t=" + token, null)[1];
        s.decideOffer(offers2.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1"), false);
        t2.join(10000);
        ok("1e rejection reaches the sender", res2[0][1].contains("\"state\":\"rejected\"") && !res2[0][1].contains("\"t\":\""), res2[0][1]);

        System.out.println("RESULT pass=" + pass + " fail=" + fail);
        s.stop();
        System.exit(fail == 0 ? 0 : 1);
    }
}
