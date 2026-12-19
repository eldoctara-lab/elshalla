import java.io.*;
import java.net.*;

/**
 * Emulates a shared link with a per-connection bandwidth cap and a little latency,
 * so a single stream cannot saturate it. Forwards everything to the real server.
 */
public class Throttle {
    static int rateBytesPerSec = 3 * 1024 * 1024;
    static int latencyMs = 20;

    public static void main(String[] a) throws Exception {
        final int listen = Integer.parseInt(a[0]);
        final String host = a[1];
        final int port = Integer.parseInt(a[2]);
        rateBytesPerSec = Integer.parseInt(a[3]) * 1024 * 1024;
        latencyMs = Integer.parseInt(a[4]);
        ServerSocket ss = new ServerSocket();
        ss.setReuseAddress(true);
        ss.bind(new InetSocketAddress(listen), 100);
        System.out.println("throttle on " + listen + " -> " + host + ":" + port + " rate=" + rateBytesPerSec + "B/s latency=" + latencyMs + "ms");
        while (true) {
            final Socket c = ss.accept();
            new Thread(new Runnable() {
                public void run() { handle(c, host, port); }
            }).start();
        }
    }

    static void handle(Socket c, String host, int port) {
        Socket s = null;
        try {
            c.setTcpNoDelay(true);
            s = new Socket(host, port);
            s.setTcpNoDelay(true);
            final Socket cs = c, ss = s;
            Thread up = new Thread(new Runnable() {
                public void run() { pump(cs, ss); }
            });
            up.start();
            pump(s, c);
            up.join(2000);
        } catch (Throwable ignore) {
        } finally {
            try { c.close(); } catch (Throwable ignore) { }
            try { if (s != null) s.close(); } catch (Throwable ignore) { }
        }
    }

    static void pump(Socket from, Socket to) {
        try {
            InputStream in = from.getInputStream();
            OutputStream out = to.getOutputStream();
            byte[] b = new byte[16384];
            int n;
            long windowStart = System.currentTimeMillis();
            long windowBytes = 0;
            while ((n = in.read(b)) > 0) {
                out.write(b, 0, n);
                out.flush();
                windowBytes += n;
                long now = System.currentTimeMillis();
                long elapsed = now - windowStart;
                long allowed = rateBytesPerSec * elapsed / 1000;
                if (windowBytes > allowed) {
                    long sleep = (windowBytes - allowed) * 1000 / rateBytesPerSec;
                    if (sleep > 0) { try { Thread.sleep(Math.min(sleep, 200)); } catch (InterruptedException ignore) { } }
                }
                if (elapsed > 1000) { windowStart = now; windowBytes = 0; }
                if (latencyMs > 0 && n < 4096) { try { Thread.sleep(latencyMs); } catch (InterruptedException ignore) { } }
            }
            out.flush();
        } catch (Throwable ignore) { }
    }
}
