package eg.wassalha;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * يقرا اسم الحزمة والإصدار ونوع الجزء (base ولا split) من جوه ملف APK،
 * من غير أي مكتبة برّه. ده اللي بيخلّي شاشة الاستقبال تعرف:
 *  - الأجزاء كلها لنفس التطبيق؟
 *  - الجزء الأساسي وصل ولا لسه؟
 * من غير ده، التثبيت بيفشل برسالة أندرويد المبهمة.
 */
public final class ApkInfo {
    public String pkg = "";
    public String versionName = "";
    public String split = "";   // فاضي = الجزء الأساسي
    public int versionCode = 0;

    public boolean isBase() { return split == null || split.length() == 0; }

    public static ApkInfo read(File f) {
        ZipFile z = null;
        try {
            z = new ZipFile(f);
            ZipEntry e = z.getEntry("AndroidManifest.xml");
            if (e == null) return null;
            InputStream in = z.getInputStream(e);
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            return parse(bo.toByteArray());
        } catch (Throwable t) {
            return null;
        } finally {
            try { if (z != null) z.close(); } catch (Throwable ignore) { }
        }
    }

    private static int u16(ByteBuffer b, int o) { return b.getShort(o) & 0xffff; }
    private static long u32(ByteBuffer b, int o) { return b.getInt(o) & 0xffffffffL; }

    public static ApkInfo parse(byte[] data) {
        try {
            ByteBuffer b = ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN);
            if (data.length < 16 || u16(b, 0) != 0x0003) return null;
            int off = u16(b, 2);
            String[] pool = null;
            while (off + 8 <= data.length) {
                int type = u16(b, off);
                int size = (int) u32(b, off + 4);
                if (size < 8) break;
                if (type == 0x0001 && pool == null) pool = readPool(b, off, data.length);
                if (type == 0x0102 && pool != null) {
                    String name = str(pool, (int) u32(b, off + 20));
                    if ("manifest".equals(name)) {
                        int a0 = off + 16 + u16(b, off + 24);
                        int count = u16(b, off + 28);
                        ApkInfo out = new ApkInfo();
                        for (int i = 0; i < count; i++) {
                            int a = a0 + i * 20;
                            if (a + 20 > data.length) break;
                            String an = str(pool, (int) u32(b, a + 4));
                            int dtype = data[a + 15] & 0xff;
                            long dv = u32(b, a + 16);
                            String val = dtype == 0x03 ? str(pool, (int) dv) : String.valueOf(dv);
                            if ("package".equals(an)) out.pkg = val;
                            else if ("versionName".equals(an)) out.versionName = val;
                            else if ("versionCode".equals(an)) { try { out.versionCode = Integer.parseInt(val); } catch (Throwable ignore) { } }
                            else if ("split".equals(an)) out.split = val;
                        }
                        return out;
                    }
                }
                off += size;
            }
        } catch (Throwable t) { }
        return null;
    }

    private static String str(String[] pool, int i) {
        if (pool == null || i < 0 || i >= pool.length) return "";
        return pool[i] == null ? "" : pool[i];
    }

    private static String[] readPool(ByteBuffer b, int off, int len) {
        int headerSize = u16(b, off + 2);
        int count = (int) u32(b, off + 8);
        int flags = (int) u32(b, off + 16);
        int stringsStart = (int) u32(b, off + 20);
        boolean utf8 = (flags & 0x100) != 0;
        int base = off + stringsStart;
        String[] out = new String[count];
        for (int i = 0; i < count; i++) {
            int so = base + (int) u32(b, off + headerSize + i * 4);
            try {
                if (utf8) {
                    int p = so;
                    int n1 = b.get(p++) & 0xff;
                    if ((n1 & 0x80) != 0) p++;
                    int l = b.get(p++) & 0xff;
                    if ((l & 0x80) != 0) l = ((l & 0x7f) << 8) | (b.get(p++) & 0xff);
                    if (p + l > len) l = Math.max(0, len - p);
                    out[i] = new String(b.array(), p, l, "UTF-8");
                } else {
                    int p = so;
                    int l = u16(b, p);
                    p += 2;
                    if ((l & 0x8000) != 0) { l = ((l & 0x7fff) << 16) | u16(b, p); p += 2; }
                    if (p + l * 2 > len) l = Math.max(0, (len - p) / 2);
                    out[i] = new String(b.array(), p, l * 2, "UTF-16LE");
                }
            } catch (Throwable t) { out[i] = ""; }
        }
        return out;
    }
}
