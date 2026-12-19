import eg.wassalha.ApkInfo;
import java.io.File;

public class ApkInfoTest {
    public static void main(String[] a) {
        for (String p : a) {
            ApkInfo i = ApkInfo.read(new File(p));
            if (i == null) { System.out.println(p + " -> غير مقروء"); continue; }
            System.out.println(p + " -> pkg=" + i.pkg + " version=" + i.versionName
                    + " code=" + i.versionCode + " split=" + (i.isBase() ? "base" : i.split));
        }
    }
}
