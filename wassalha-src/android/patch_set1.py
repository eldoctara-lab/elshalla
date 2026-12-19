p = 'src/eg/wassalha/MainActivity.java'
s = open(p, encoding='utf-8').read()

# ---------- 1. save into the folder the user picked with SAF ----------
old = '''    private String saveToDownloads(File src, String name) throws IOException {
        String safe = name == null ? "file" : name.replace("/", "_");
        if (Build.VERSION.SDK_INT >= 29) {'''
new = '''    private String saveToDownloads(File src, String name) throws IOException {
        String safe = name == null ? "file" : name.replace("/", "_");
        String tree = getSharedPreferences("nawelni", MODE_PRIVATE).getString("saveTree", "");
        if (tree != null && tree.length() > 0) {
            try {
                Uri dir = Uri.parse(tree);
                Uri doc = android.provider.DocumentsContract.createDocument(getContentResolver(), dir,
                        mimeOf(safe), safe);
                if (doc != null) {
                    OutputStream os = getContentResolver().openOutputStream(doc);
                    copy(src, os);
                    String label = getSharedPreferences("nawelni", MODE_PRIVATE).getString("saveTreeName", "المجلد اللي اخترته");
                    return label + "/" + safe;
                }
            } catch (Throwable ignore) { }
        }
        if (Build.VERSION.SDK_INT >= 29) {'''
assert old in s, 'saveToDownloads'
s = s.replace(old, new, 1)

# ---------- 2. remember the picked tree as the save folder ----------
old2 = '''        if (req == REQ_TREE && res == RESULT_OK && data != null && data.getData() != null) {
            walkTree(data.getData());
            return;
        }'''
new2 = '''        if (req == REQ_TREE && res == RESULT_OK && data != null && data.getData() != null) {
            walkTree(data.getData());
            return;
        }
        if (req == REQ_SAVEDIR && res == RESULT_OK && data != null && data.getData() != null) {
            try {
                Uri u = data.getData();
                getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                String label = u.getLastPathSegment() == null ? "المجلد" : u.getLastPathSegment();
                int colon = label.indexOf(':');
                if (colon >= 0 && colon + 1 < label.length()) label = label.substring(colon + 1);
                getSharedPreferences("nawelni", MODE_PRIVATE).edit()
                        .putString("saveTree", u.toString()).putString("saveTreeName", label).apply();
                js("window.onSaveDir&&window.onSaveDir('" + esc(label) + "')");
                toast("هيتم الحفظ في: " + label);
            } catch (Throwable ignore) { }
            return;
        }'''
assert old2 in s, 'tree result'
s = s.replace(old2, new2, 1)

s = s.replace('''    private static final int REQ_TREE = 103;''', '''    private static final int REQ_TREE = 103;
    private static final int REQ_SAVEDIR = 104;
    private static final int REQ_BACKUP_OUT = 105;
    private static final int REQ_BACKUP_IN = 106;''', 1)

# ---------- 3. backup export / import ----------
old3 = '''        @JavascriptInterface
        public void removeApp(String pkg) {'''
new3 = '''        @JavascriptInterface
        public void pickSaveDir() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                            | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                    startActivityForResult(i, REQ_SAVEDIR);
                } catch (Throwable ignore) { }
            }});
        }

        @JavascriptInterface
        public void resetSaveDir() {
            try { getSharedPreferences("nawelni", MODE_PRIVATE).edit().remove("saveTree").remove("saveTreeName").apply(); } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public String exportBackup() {
            try {
                android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
                org.json.JSONObject o = new org.json.JSONObject();
                o.put("app", "nawelni");
                o.put("version", 1);
                org.json.JSONObject set = new org.json.JSONObject();
                set.put("uname", sp.getString("uname", ""));
                set.put("dname", sp.getString("dname", ""));
                set.put("workers", sp.getInt("workers", 6));
                set.put("limitMBps", sp.getInt("limitMBps", 0));
                set.put("notif", sp.getBoolean("notif", true));
                set.put("sound", sp.getBoolean("sound", true));
                set.put("theme", sp.getString("theme", "dark"));
                set.put("fontScale", sp.getString("fontScale", "1"));
                set.put("pinTtl", sp.getInt("pinTtl", 5));
                o.put("settings", set);
                org.json.JSONArray trusted = new org.json.JSONArray();
                java.util.Set<String> ts = sp.getStringSet("trusted", new java.util.HashSet<String>());
                for (String d : ts) {
                    org.json.JSONObject t = new org.json.JSONObject();
                    t.put("dev", d);
                    t.put("name", sp.getString("dname_" + d, ""));
                    t.put("key", sp.getString("k_" + d, ""));
                    trusted.put(t);
                }
                o.put("trusted", trusted);
                return o.toString();
            } catch (Throwable t) { return "{}"; }
        }

        @JavascriptInterface
        public String importBackup(String json) {
            int n = 0;
            try {
                org.json.JSONObject o = new org.json.JSONObject(json);
                if (!"nawelni".equals(o.optString("app"))) return "0";
                android.content.SharedPreferences.Editor e = getSharedPreferences("nawelni", MODE_PRIVATE).edit();
                org.json.JSONObject set = o.optJSONObject("settings");
                if (set != null) {
                    if (set.has("uname")) e.putString("uname", set.optString("uname"));
                    if (set.has("dname")) e.putString("dname", set.optString("dname"));
                    if (set.has("workers")) e.putInt("workers", set.optInt("workers", 6));
                    if (set.has("limitMBps")) e.putInt("limitMBps", set.optInt("limitMBps", 0));
                    if (set.has("notif")) e.putBoolean("notif", set.optBoolean("notif", true));
                    if (set.has("sound")) e.putBoolean("sound", set.optBoolean("sound", true));
                    if (set.has("theme")) e.putString("theme", set.optString("theme", "dark"));
                    if (set.has("fontScale")) e.putString("fontScale", set.optString("fontScale", "1"));
                    if (set.has("pinTtl")) e.putInt("pinTtl", set.optInt("pinTtl", 5));
                }
                org.json.JSONArray trusted = o.optJSONArray("trusted");
                if (trusted != null) {
                    java.util.Set<String> ts = new java.util.HashSet<String>();
                    for (int i = 0; i < trusted.length(); i++) {
                        org.json.JSONObject t = trusted.getJSONObject(i);
                        String dev = t.optString("dev", "");
                        if (dev.length() == 0) continue;
                        ts.add(dev);
                        e.putString("dname_" + dev, t.optString("name", ""));
                        if (t.has("key")) e.putString("k_" + dev, t.optString("key", ""));
                        n++;
                    }
                    e.putStringSet("trusted", ts);
                }
                e.apply();
            } catch (Throwable t) { return "0"; }
            return String.valueOf(n);
        }

        @JavascriptInterface
        public String permissionsState() {
            StringBuilder sb = new StringBuilder("[");
            String[][] items = new String[][]{
                    {"media_image", "صور", Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_IMAGES : Manifest.permission.READ_EXTERNAL_STORAGE},
                    {"media_video", "فيديو", Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_VIDEO : Manifest.permission.READ_EXTERNAL_STORAGE},
                    {"media_audio", "موسيقى", Build.VERSION.SDK_INT >= 33 ? Manifest.permission.READ_MEDIA_AUDIO : Manifest.permission.READ_EXTERNAL_STORAGE},
                    {"camera", "كاميرا", Manifest.permission.CAMERA},
                    {"location", "موقع", Manifest.permission.ACCESS_FINE_LOCATION},
                    {"notif", "إشعارات", Build.VERSION.SDK_INT >= 33 ? Manifest.permission.POST_NOTIFICATIONS : ""},
                    {"install", "تثبيت تحديثات", ""}
            };
            boolean first = true;
            for (String[] it : items) {
                boolean ok;
                try {
                    if ("install".equals(it[0])) {
                        ok = Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls();
                    } else if (it[2] == null || it[2].length() == 0) {
                        ok = true;
                    } else {
                        ok = checkSelfPermission(it[2]) == PackageManager.PERMISSION_GRANTED;
                    }
                } catch (Throwable t) { ok = false; }
                if (!first) sb.append(',');
                first = false;
                sb.append("{\"id\":\"").append(it[0]).append("\",\"label\":\"").append(it[1])
                  .append("\",\"ok\":").append(ok).append("}");
            }
            return sb.append("]").toString();
        }

        @JavascriptInterface
        public void askPermission(String id) {
            String perm;
            if ("media_image".equals(id)) perm = mediaPermission("image");
            else if ("media_video".equals(id)) perm = mediaPermission("video");
            else if ("media_audio".equals(id)) perm = mediaPermission("audio");
            else if ("camera".equals(id)) perm = Manifest.permission.CAMERA;
            else if ("location".equals(id)) perm = Manifest.permission.ACCESS_FINE_LOCATION;
            else if ("notif".equals(id)) perm = Build.VERSION.SDK_INT >= 33 ? Manifest.permission.POST_NOTIFICATIONS : "";
            else perm = "";
            if (perm.length() == 0) {
                js("window.onPermResult&&window.onPermResult('" + id + "',false)");
                return;
            }
            final String fp = perm;
            runOnUiThread(new Runnable() { public void run() {
                try { requestPermissions(new String[]{fp}, 9914); } catch (Throwable ignore) { }
            }});
        }

        @JavascriptInterface
        public String stats() {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            return "{\"files\":" + sp.getLong("stFiles", 0)
                 + ",\"bytes\":" + sp.getLong("stBytes", 0)
                 + ",\"ms\":" + sp.getLong("stMs", 0)
                 + ",\"sent\":" + sp.getLong("stSent", 0)
                 + ",\"recv\":" + sp.getLong("stRecv", 0) + "}";
        }

        @JavascriptInterface
        public void resetApp() {
            try {
                android.content.SharedPreferences.Editor e = getSharedPreferences("nawelni", MODE_PRIVATE).edit();
                java.util.Set<String> ts = getSharedPreferences("nawelni", MODE_PRIVATE).getStringSet("trusted", new java.util.HashSet<String>());
                for (String d : ts) e.remove("k_" + d).remove("dname_" + d);
                e.clear().apply();
                clearTemp();
                js("window.onReset&&window.onReset()");
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public void rotatePin() { if (server != null) server.rotateNow(); }

        @JavascriptInterface
        public void setPinTtl(String minutes) {
            try {
                int m = Integer.parseInt(minutes);
                getSharedPreferences("nawelni", MODE_PRIVATE).edit().putInt("pinTtl", m).apply();
                if (server != null) server.setPinTtlMinutes(m);
            } catch (Throwable ignore) { }
        }

''' + old3
assert old3 in s, 'removeApp anchor'
s = s.replace(old3, new3, 1)

open(p, 'w', encoding='utf-8').write(s)
print('native settings part 1')
