import java.io.*;
import java.net.*;

/** Sends an empty-folder marker (name ends with '/') the same way the app does: POST with an empty body. */
public class DirTest {
    public static void main(String[] a) throws Exception {
        String base = a[0], token = a[1], pin = a[2], name = a[3];
        String u = base + "/api/send?t=" + token + "&pin=" + pin
                + "&name=" + URLEncoder.encode(name, "UTF-8") + "&from=TestPhone&dev=Dev1&off=0";
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setRequestMethod("POST");
        c.setDoOutput(true);
        c.setFixedLengthStreamingMode(0);
        c.getOutputStream().close();
        int code = c.getResponseCode();
        InputStream is = code == 200 ? c.getInputStream() : c.getErrorStream();
        byte[] b = new byte[256];
        int n = is == null ? -1 : is.read(b);
        System.out.println("DIR " + name + " -> HTTP " + code + " " + (n > 0 ? new String(b, 0, n, "UTF-8") : ""));
        c.disconnect();
    }
}
