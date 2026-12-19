import eg.wassalha.Server;
import java.io.*;
import java.net.*;
import java.util.*;

/** Tests the confirm-before-receive gate: pending, accepted, rejected, no-ticket, gate off, old client. */
public class OfferTest {
    static int port;
    static String token;
    static String pin;
    static int pass = 0, fail = 0;

    static void ok(String name, boolean cond, String detail) {
        if (cond) { pass++; System.out.println("PASS  " + name); }
        else { fail++; System.out.println("FAIL  " + name + "   -> " + detail); }
    }

    static String[] req(String method, String path, byte[] body, String... hdrs) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + path).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(5000);
        c.setReadTimeout(30000);
        for (int i = 0; hdrs != null && i + 1 < hdrs.length; i += 2) c.setRequestProperty(hdrs[i], hdrs[i + 1]);
        if (body != null) {
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(body.length);
            c.getOutputStream().write(body);
        }
        int code = c.getResponseCode();
        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        if (in != null) {
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) bo.write(b, 0, n);
            in.close();
        }
        return new String[]{String.valueOf(code), new String(bo.toByteArray(), "UTF-8")};
    }

    static boolean inboxEmpty(File dir) {
        String[] l = dir.list();
        return l == null || l.length == 0;
    }

    static int countFiles(File dir) {
        int n = 0;
        File[] fs = dir.listFiles();
        if (fs == null) return 0;
        for (File f : fs) { if (f.isDirectory()) n += countFiles(f); else n++; }
        return n;
    }

    public static void main(String[] args) throws Exception {
        File inbox = new File("/tmp/offertest/inbox");
        deleteRec(inbox);
        inbox.mkdirs();
        final File assets = new File("/tmp/proj/wassalha/assets");
        Server s = new Server(new Server.Assets() {
            public byte[] read(String p) throws IOException {
                File f = new File(assets, p);
                if (!f.exists()) throw new FileNotFoundException(p);
                byte[] b = new byte[(int) f.length()];
                DataInputStream in = new DataInputStream(new FileInputStream(f));
                in.readFully(b); in.close(); return b;
            }
        }, inbox, "Test Phone");
        s.setConfirmRecv(true);
        final String[] lastOfferId = new String[]{null};
        s.setOffersUi(new Server.OffersUi() {
            public void onOffer(String json) { System.out.println("UI_OFFER " + json); }
        });
        s.setAsk(new Server.Ask() {
            public boolean onAsk(String from, String dev, String name, long size) { return true; }
        });
        s.start();
        port = s.port();
        token = s.token();
        pin = s.pin();
        System.out.println("URL=http://127.0.0.1:" + port + " pin=" + pin);

        final String q = "/api/offer?t=" + token + "&pin=" + pin + "&from=Redmi%20Note%2012&dev=devA&count=2&bytes=2048&names=a.txt,b.txt";

        // --- case 1: offer is pending, nothing on disk
        final String[][] res = new String[1][];
        Thread t1 = new Thread(new Runnable() {
            public void run() {
                try { res[0] = req("POST", q, new byte[0]); } catch (Exception e) { res[0] = new String[]{"ERR", e.toString()}; }
            }
        });
        t1.start();
        Thread.sleep(700);
        String offers = req("GET", "/api/offers?t=" + token, null)[1];
        ok("1a offer is pending", offers.contains("\"state\":\"pending\"") && offers.contains("Redmi Note 12"), offers);
        ok("1b nothing written to disk while pending", countFiles(inbox) == 0, "files=" + countFiles(inbox));
        String oid = offers.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
        ok("1c decide(accept) returns true", s.decideOffer(oid, true), "id=" + oid);
        t1.join(10000);
        ok("1d offer response accepted + oid", res[0][0].equals("200") && res[0][1].contains("\"ok\":true") && res[0][1].contains(oid), res[0][0] + " " + res[0][1]);

        // --- case 2: upload with the ticket works
        byte[] payload = "hello wassalha".getBytes("UTF-8");
        String[] up = req("POST", "/api/send?t=" + token + "&pin=" + pin + "&name=ticket.txt", payload,
                "x-oid", oid, "Content-Type", "application/octet-stream");
        ok("2a upload with ticket accepted", up[0].equals("200"), up[0] + " " + up[1]);
        File got = new File(inbox, "ticket.txt");
        ok("2b file written", got.exists() && got.length() == payload.length, "exists=" + got.exists());

        // --- case 3: no ticket -> refused
        String[] no = req("POST", "/api/send?t=" + token + "&pin=" + pin + "&name=noticket.txt", payload,
                "Content-Type", "application/octet-stream");
        ok("3a upload without ticket refused", no[0].equals("403") && no[1].contains("\"error\":\"offer\""), no[0] + " " + no[1]);
        ok("3b refused upload wrote nothing", !new File(inbox, "noticket.txt").exists(), "exists=" + new File(inbox, "noticket.txt").exists());

        // --- case 4: rejection
        final String[][] res2 = new String[1][];
        Thread t2 = new Thread(new Runnable() {
            public void run() {
                try { res2[0] = req("POST", q, new byte[0]); } catch (Exception e) { res2[0] = new String[]{"ERR", e.toString()}; }
            }
        });
        t2.start();
        Thread.sleep(700);
        String offers2 = req("GET", "/api/offers?t=" + token, null)[1];
        String oid2 = offers2.replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
        s.decideOffer(oid2, false);
        t2.join(10000);
        ok("4a rejection reaches the sender", res2[0][0].equals("200") && res2[0][1].contains("\"state\":\"rejected\"") && res2[0][1].contains("\"ok\":false"), res2[0][0] + " " + res2[0][1]);
        String[] up2 = req("POST", "/api/send?t=" + token + "&pin=" + pin + "&name=rejected.txt", payload,
                "x-oid", oid2, "Content-Type", "application/octet-stream");
        ok("4b rejected ticket cannot upload", up2[0].equals("403"), up2[0] + " " + up2[1]);

        // --- case 5: old client (/api/ask) still works
        String[] ask = req("GET", "/api/ask?t=" + token + "&pin=" + pin + "&from=Old&dev=devOld&name=x.txt&size=12", null);
        String[] up3 = req("POST", "/api/send?t=" + token + "&pin=" + pin + "&name=old.txt", payload,
                "x-dev", "devOld", "Content-Type", "application/octet-stream");
        ok("5a old client ask + upload allowed", ask[1].contains("\"ok\":true") && up3[0].equals("200"), ask[1] + " / " + up3[0] + " " + up3[1]);

        // --- case 6: gate off -> no ticket needed
        s.setConfirmRecv(false);
        String[] up4 = req("POST", "/api/send?t=" + token + "&pin=" + pin + "&name=gateoff.txt", payload,
                "Content-Type", "application/octet-stream");
        ok("6a gate off uploads without ticket", up4[0].equals("200"), up4[0] + " " + up4[1]);

        System.out.println("RESULT pass=" + pass + " fail=" + fail);
        s.stop();
        System.exit(fail == 0 ? 0 : 1);
    }

    static void deleteRec(File f) {
        if (f == null || !f.exists()) return;
        File[] fs = f.listFiles();
        if (fs != null) for (File c : fs) deleteRec(c);
        f.delete();
    }
}
