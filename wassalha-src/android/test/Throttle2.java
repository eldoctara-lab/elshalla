import java.io.*;
import java.net.*;

/**
 * Shared-link throttle: ONE total bandwidth budget for all connections
 * (like a single Wi-Fi link shared by two phones), plus per-connection latency.
 * Usage: Throttle2 <listenPort> <host> <port> <totalMBps> <latencyMs>
 */
public class Throttle2 {
    static double rate;              // bytes per second, total
    static double tokens;
    static long last;
    static int latencyMs;

    static synchronized void take(int n) {
        long now = System.nanoTime();
        double dt = (now - last) / 1e9;
        last = now;
        tokens = Math.min(rate, tokens + dt * rate);
        tokens -= n;
        if (tokens < 0) {
            double wait = (-tokens) / rate;          // seconds
            long ns = (long) (wait * 1e9);
            try { Thread.sleep(ns / 1000000L, (int) (ns % 1000000L)); } catch (InterruptedException e) { }
            tokens = 0;
        }
    }

    public static void main(String[] a) throws Exception {
        final int listen = Integer.parseInt(a[0]);
        final String host = a[1];
        final int port = Integer.parseInt(a[2]);
        rate = Double.parseDouble(a[3]) * 1024 * 1024;
        latencyMs = Integer.parseInt(a[4]);
        tokens = rate; last = System.nanoTime();
        ServerSocket ss = new ServerSocket();
        ss.setReuseAddress(true);
        ss.bind(new InetSocketAddress(listen), 200);
        System.out.println("shared throttle " + listen + " -> " + host + ":" + port + " total=" + a[3] + "MB/s lat=" + latencyMs);
        while (true) {
            final Socket c = ss.accept();
            new Thread(new Runnable() { public void run() { handle(c, host, port); } }).start();
        }
    }

    static void handle(final Socket c, final String host, final int port) {
        try {
            final Socket s = new Socket(host, port);
            s.setTcpNoDelay(true);
            Thread up = new Thread(new Runnable() {
                public void run() {
                    byte[] b = new byte[16384];
                    try {
                        InputStream in = c.getInputStream();
                        OutputStream out = s.getOutputStream();
                        int n;
                        while ((n = in.read(b)) > 0) { take(n); out.write(b, 0, n); out.flush(); }
                    } catch (Exception e) { }
                    try { s.shutdownOutput(); } catch (Exception e) { }
                }
            });
            up.start();
            byte[] b = new byte[16384];
            InputStream in = s.getInputStream();
            OutputStream out = c.getOutputStream();
            int n;
            while ((n = in.read(b)) > 0) {
                if (latencyMs > 0) { try { Thread.sleep(0, latencyMs * 1000); } catch (Exception e) { } }
                out.write(b, 0, n); out.flush();
            }
            up.join(2000);
            c.close(); s.close();
        } catch (Exception e) {
            try { c.close(); } catch (Exception x) { }
        }
    }
}
