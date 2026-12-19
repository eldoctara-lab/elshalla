package eg.wassalha;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import java.io.File;
import java.io.FileNotFoundException;

/** Serves the downloaded update APK as content:// so the installer can read it. */
public class ApkProvider extends ContentProvider {
    public static final String AUTHORITY = "eg.wassalha.files";

    public static Uri uriFor(File f) {
        return Uri.parse("content://" + AUTHORITY + "/" + f.getName());
    }

    public boolean onCreate() { return true; }

    public Cursor query(Uri u, String[] p, String s, String[] a, String o) { return null; }

    public String getType(Uri u) { return "application/vnd.android.package-archive"; }

    public Uri insert(Uri u, ContentValues v) { return null; }

    public int delete(Uri u, String s, String[] a) { return 0; }

    public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }

    public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (getContext() == null) throw new FileNotFoundException("no context");
        String name = u.getLastPathSegment();
        if (name == null || name.contains("..") || name.contains("/")) throw new FileNotFoundException("bad name");
        File f = new File(getContext().getCacheDir(), name);
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }
}
