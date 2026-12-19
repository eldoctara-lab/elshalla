import java.io.*;
import java.net.*;

/**
 * Network simulator for the transfer tests: ONE shared bandwidth budget for all
 * connections (like a single Wi-Fi link) plus a fixed added latency per request.
 * Usage: NetSim <listenPort> <host> <port> <totalMBps> <latencyMs>
 */
public class NetSim {
    static double rate;             // bytes per second, shared by every connection
    static long nextFreeNs = 0;     // when the link is next free, in nanoseconds
    static int latency;

    static void spend(int n) {
        long waitNs;
        synchronized (NetSim.class) {
            long now = System.nanoTime();
            long durNs = (long) (n * 1e9 / rate);
            if (nextFreeNs < now) nextFreeNs = now;
            nextFreeNs += durNs;
            waitNs = nextFreeNs - now;
        }
        if (waitNs > 0) {
            try { java.util.concurrent.TimeUnit.NANOSECONDS.sleep(waitNs); } catch (InterruptedException ignore) { }
        }
    }

    public static void main(String[] a) throws Exception {
        int listen = Integer.parseInt(a[0]);
        final String host = a[1];
        final int port = Integer.parseInt(a[2]);
        rate = Double.parseDouble(a[3]) * 1024 * 1024;
        latency = Integer.parseInt(a[4]);
        ServerSocket ss = new ServerSocket();
        ss.setReuseAddress(true);
        ss.bind(new InetSocketAddress(listen), 200);
        System.out.println("netsim " + listen + " -> " + host + ":" + port + " " + a[3] + "MB/s latency " + latency + "ms");
        while (true) {
            final Socket c = ss.accept();
            new Thread(new Runnable() { public void run() { h(c, host, port); } }).start();
        }
    }

    static void h(final Socket c, String host, int port) {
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
                        while ((n = in.read(b)) > 0) { spend(n); out.write(b, 0, n); out.flush(); }
                    } catch (Exception ignore) { }
                    try { s.shutdownOutput(); } catch (Exception ignore) { }
                }
            });
            up.start();
            byte[] b = new byte[16384];
            InputStream in = s.getInputStream();
            OutputStream out = c.getOutputStream();
            int n;
            while ((n = in.read(b)) > 0) { spend(n); out.write(b, 0, n); out.flush(); }
            c.close(); s.close();
        } catch (Exception e) { try { c.close(); } catch (Exception x) { } }
    }
}
