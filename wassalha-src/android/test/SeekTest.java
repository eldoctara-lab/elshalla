import java.io.*;

/** How long does one 4 MB part take when the client re-reads the file from the start to skip?
 *  Old pattern: open + skip(offset) + read.  New pattern: seek(offset) + read. */
public class SeekTest {
    public static void main(String[] a) throws Exception {
        File f = new File("/tmp/wtest/src/onegb.bin");
        long size = f.length();
        int chunk = 4 * 1024 * 1024;
        int parts = (int) ((size + chunk - 1) / chunk);
        int[] idxs = {1, 32, 64, 128, 200, parts - 1};
        byte[] buf = new byte[131072];
        for (int idx : idxs) {
            long off = (long) idx * chunk;
            int len = (int) Math.min(chunk, size - off);

            long t0 = System.nanoTime();
            InputStream in = new FileInputStream(f);
            long left = off;
            while (left > 0) {
                long n = in.skip(left);
                if (n > 0) { left -= n; continue; }
                if (in.read() < 0) break;
                left--;
            }
            int got = 0;
            while (got < len) {
                int n = in.read(buf, 0, Math.min(buf.length, len - got));
                if (n <= 0) break;
                got += n;
            }
            in.close();
            long oldMs = (System.nanoTime() - t0) / 1000000;

            t0 = System.nanoTime();
            FileInputStream fin = new FileInputStream(f);
            fin.getChannel().position(off);
            got = 0;
            while (got < len) {
                int n = fin.read(buf, 0, Math.min(buf.length, len - got));
                if (n <= 0) break;
                got += n;
            }
            fin.close();
            long newMs = (System.nanoTime() - t0) / 1000000;

            System.out.printf("part %3d/%d off=%4d MB  old(skip)=%4d ms  new(seek)=%3d ms%n",
                    idx, parts, off / (1024 * 1024), oldMs, newMs);
        }
    }
}
