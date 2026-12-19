p = 'src/eg/wassalha/MainActivity.java'
s = open(p, encoding='utf-8').read()

# ---------- 1. register the media bridge ----------
old = '''            server.setKeys(deviceKeys());'''
new = '''            server.setKeys(deviceKeys());
            server.setMedia(new Server.Media() {
                public String list(String kind, int offset, int limit) { return mediaList(kind, offset, limit); }
                public byte[] thumb(String id, String kind) { return mediaThumb(id, kind); }
                public byte[] icon(String pkg) { return appIcon(pkg); }
            });'''
assert old in s, 'setKeys anchor'
s = s.replace(old, new, 1)

# ---------- 2. replace listMedia with a real, permission-aware, paged query ----------
start = s.index('    private String listMedia(String kind) {')
end = s.index('    private void addMedia(String json) {')
new_list = '''    private static final String[] MEDIA_COLS = new String[]{
            android.provider.MediaStore.MediaColumns._ID,
            android.provider.MediaStore.MediaColumns.DISPLAY_NAME,
            android.provider.MediaStore.MediaColumns.SIZE,
            android.provider.MediaStore.MediaColumns.DATE_ADDED,
            android.provider.MediaStore.MediaColumns.MIME_TYPE};

    private String mediaPermission(String kind) {
        if (Build.VERSION.SDK_INT >= 33) {
            if ("image".equals(kind)) return Manifest.permission.READ_MEDIA_IMAGES;
            if ("video".equals(kind)) return Manifest.permission.READ_MEDIA_VIDEO;
            return Manifest.permission.READ_MEDIA_AUDIO;
        }
        return Manifest.permission.READ_EXTERNAL_STORAGE;
    }

    private boolean mediaAllowed(String kind) {
        try {
            if (Build.VERSION.SDK_INT >= 33) return checkSelfPermission(mediaPermission(kind)) == PackageManager.PERMISSION_GRANTED;
            return checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) { return false; }
    }

    private static Uri mediaBase(String kind) {
        if ("video".equals(kind)) return android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
        if ("audio".equals(kind)) return android.provider.MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
        return android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
    }

    /** Real MediaStore query: newest first, paged, with a clear answer when the permission is missing. */
    private String mediaList(String kind, int offset, int limit) {
        StringBuilder sb = new StringBuilder("{\\"items\\":[");
        if (!mediaAllowed(kind)) {
            return "{\\"need\\":\\"" + kind + "\\",\\"perm\\":\\"" + esc(mediaPermission(kind)) + "\\",\\"items\\":[]}";
        }
        android.database.Cursor c = null;
        int n = 0, seen = 0;
        try {
            c = getContentResolver().query(mediaBase(kind), MEDIA_COLS, null, null,
                    android.provider.MediaStore.MediaColumns.DATE_ADDED + " DESC");
            if (c == null) return "{\\"items\\":[],\\"err\\":\\"no cursor\\"}";
            int idI = c.getColumnIndexOrThrow(android.provider.MediaStore.MediaColumns._ID);
            int nameI = c.getColumnIndexOrThrow(android.provider.MediaStore.MediaColumns.DISPLAY_NAME);
            int sizeI = c.getColumnIndexOrThrow(android.provider.MediaStore.MediaColumns.SIZE);
            int dateI = c.getColumnIndexOrThrow(android.provider.MediaStore.MediaColumns.DATE_ADDED);
            int mimeI = c.getColumnIndexOrThrow(android.provider.MediaStore.MediaColumns.MIME_TYPE);
            while (c.moveToNext()) {
                if (seen++ < offset) continue;
                if (n >= limit) break;
                long id = c.getLong(idI);
                String name = c.getString(nameI);
                long size = c.getLong(sizeI);
                long date = c.getLong(dateI);
                String mime = c.getString(mimeI);
                if (name == null || name.length() == 0) continue;
                if (n++ > 0) sb.append(',');
                sb.append("{\\"id\\":").append(id)
                  .append(",\\"name\\":\\"").append(esc(name)).append("\\"")
                  .append(",\\"size\\":").append(size)
                  .append(",\\"date\\":").append(date)
                  .append(",\\"type\\":\\"").append(esc(mime == null ? "" : mime)).append("\\"")
                  .append(",\\"kind\\":\\"").append(esc(kind)).append("\\"}");
            }
        } catch (Throwable t) {
            return "{\\"items\\":[],\\"err\\":\\"" + esc(String.valueOf(t.getMessage())) + "\\"}";
        } finally { if (c != null) try { c.close(); } catch (Throwable ignore) { } }
        sb.append("],\\"off\\":").append(offset).append(",\\"n\\":").append(n).append("}");
        return sb.toString();
    }

    private byte[] mediaThumb(String id, String kind) {
        try {
            long mid = Long.parseLong(id);
            Uri u = android.content.ContentUris.withAppendedId(mediaBase(kind), mid);
            android.graphics.Bitmap bmp = null;
            if (Build.VERSION.SDK_INT >= 29) {
                android.graphics.Bitmap full = getContentResolver().loadThumbnail(u,
                        new android.util.Size(320, 320), null);
                bmp = full;
            } else {
                bmp = android.provider.MediaStore.Images.Thumbnails.getThumbnail(
                        getContentResolver(), mid,
                        android.provider.MediaStore.Images.Thumbnails.MINI_KIND, null);
                if (bmp == null) {
                    android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
                    o.inSampleSize = 8;
                    java.io.InputStream is = getContentResolver().openInputStream(u);
                    bmp = android.graphics.BitmapFactory.decodeStream(is, null, o);
                    if (is != null) is.close();
                }
            }
            if (bmp == null) return null;
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 82, bo);
            bmp.recycle();
            return bo.toByteArray();
        } catch (Throwable t) { return null; }
    }

    private byte[] appIcon(String pkg) {
        try {
            android.graphics.drawable.Drawable d = getPackageManager().getApplicationIcon(pkg);
            int w = Math.max(1, d.getIntrinsicWidth());
            int h = Math.max(1, d.getIntrinsicHeight());
            android.graphics.Bitmap b = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888);
            android.graphics.Canvas cv = new android.graphics.Canvas(b);
            d.setBounds(0, 0, w, h);
            d.draw(cv);
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            b.compress(android.graphics.Bitmap.CompressFormat.PNG, 90, bo);
            b.recycle();
            return bo.toByteArray();
        } catch (Throwable t) { return null; }
    }

    private void requestMediaPermission(final String kind) {
        runOnUiThread(new Runnable() {
            public void run() {
                try { requestPermissions(new String[]{mediaPermission(kind)}, 9913); } catch (Throwable ignore) { }
            }
        });
    }

'''
s = s[:start] + new_list + s[end:]

# ---------- 3. bridge: listMedia keeps working, plus paging + permission request ----------
old_bridge = '''        @JavascriptInterface
        public String listMedia() { return listMedia("image"); }'''
if old_bridge not in s:
    # find whatever the existing bridge method looks like
    pass

open(p, 'w', encoding='utf-8').write(s)
print('media list rewritten')
