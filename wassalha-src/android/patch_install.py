import re

# ---------- manifest: provider ----------
p = 'AndroidManifest.xml'
s = open(p, encoding='utf-8').read()
if 'ApkProvider' not in s:
    anchor = '    <application\n'
    prov = '''    <application
'''
    s = s.replace(anchor, prov, 1)
    # insert provider right before the closing </application>
    idx = s.rindex('</application>')
    s = s[:idx] + '''        <provider
            android:name="eg.wassalha.ApkProvider"
            android:authorities="eg.wassalha.files"
            android:exported="false"
            android:grantUriPermissions="true" />
''' + s[idx:]
open(p, 'w', encoding='utf-8').write(s)

# ---------- MainActivity ----------
p2 = 'src/eg/wassalha/MainActivity.java'
t = open(p2, encoding='utf-8').read()

# 1) checkUpdate passes the md5 from version.json
t = t.replace('''                        String apk = o.optString("apk", "");
                        String name = o.optString("versionName", "");
                        js("window.onUpdate&&window.onUpdate('" + esc(name) + "','" + esc(apk) + "')");''',
'''                        String apk = o.optString("apk", "");
                        String name = o.optString("versionName", "");
                        String md5 = o.optString("md5", "");
                        js("window.onUpdate&&window.onUpdate('" + esc(name) + "','" + esc(apk) + "','" + esc(md5) + "')");''', 1)

# 2) replace installUpdate wholesale
start = t.index('    private void installUpdate(final String url) {')
end = t.index('    // ---------------- nearby discovery ----------------')
new_install = '''    private volatile File pendingInstall;
    private volatile boolean installing = false;

    private void jsUpdate(String state, int pct, String msg) {
        js("window.onUpdateState&&window.onUpdateState('" + state + "'," + pct + ",'" + esc(msg == null ? "" : msg) + "')");
    }

    private void installUpdate(final String url, final String md5) {
        jsUpdate("download", 0, "بننزّل التحديث…");
        new Thread(new Runnable() {
            public void run() {
                File out = new File(getCacheDir(), "update.apk");
                try {
                    if (out.exists()) out.delete();
                    HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
                    con.setConnectTimeout(15000);
                    con.setReadTimeout(60000);
                    con.setRequestProperty("Cache-Control", "no-cache");
                    int code = con.getResponseCode();
                    if (code != 200) throw new IOException("HTTP " + code);
                    long total = con.getContentLength();
                    InputStream in = con.getInputStream();
                    FileOutputStream fos = new FileOutputStream(out);
                    byte[] b = new byte[131072];
                    int n;
                    long got = 0, last = 0;
                    while ((n = in.read(b)) > 0) {
                        fos.write(b, 0, n);
                        got += n;
                        long now = System.currentTimeMillis();
                        if (now - last > 250) {
                            last = now;
                            int pct = total > 0 ? (int) (got * 100 / total) : -1;
                            jsUpdate("download", pct, "بننزّل التحديث… " + (got / 1048576) + " م.ب");
                        }
                    }
                    fos.close();
                    in.close();
                    if (total > 0 && got != total) throw new IOException("short");
                    String gotMd5 = Server.md5OfFile(out);
                    if (md5 != null && md5.length() > 0 && !md5.equalsIgnoreCase(gotMd5)) {
                        out.delete();
                        failUpdate("الملف اللي نزل مش مطابق للأصلي. جرّب تاني.");
                        return;
                    }
                    String bad = checkApk(out);
                    if (bad != null) { out.delete(); failUpdate(bad); return; }
                    pendingInstall = out;
                    startInstall(out);
                } catch (Throwable t) {
                    try { out.delete(); } catch (Throwable ignore) { }
                    failUpdate("التحديث مانزلش. اتأكد من النت وجرّب تاني.");
                }
            }
        }).start();
    }

    private void failUpdate(String msg) {
        jsUpdate("error", 0, msg);
        toast(msg);
    }

    /** Refuses a file that is not our app, not newer, or signed with another key. */
    private String checkApk(File f) {
        try {
            PackageManager pm = getPackageManager();
            int flags = Build.VERSION.SDK_INT >= 28
                    ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
            android.content.pm.PackageInfo arch = pm.getPackageArchiveInfo(f.getAbsolutePath(), flags);
            if (arch == null) return "الملف اللي نزل مش تطبيق سليم.";
            if (!getPackageName().equals(arch.packageName)) return "الملف اللي نزل مش ناولني.";
            android.content.pm.PackageInfo mine = pm.getPackageInfo(getPackageName(), flags);
            if (arch.versionCode <= mine.versionCode) return "النسخة اللي نزلت مش أحدث من اللي عندك.";
            byte[] a = sigOf(arch), b = sigOf(mine);
            if (a == null || b == null || !java.util.Arrays.equals(a, b)) {
                return "توقيع التحديث مش مطابق للتطبيق. مش هثبّته.";
            }
            return null;
        } catch (Throwable t) {
            return "مش قادر أتأكد من ملف التحديث.";
        }
    }

    private static byte[] sigOf(android.content.pm.PackageInfo pi) {
        try {
            if (Build.VERSION.SDK_INT >= 28) {
                if (pi.signingInfo == null) return null;
                android.content.pm.Signature[] ss = pi.signingInfo.getApkContentsSigners();
                return ss != null && ss.length > 0 ? ss[0].toByteArray() : null;
            }
            return pi.signatures != null && pi.signatures.length > 0 ? pi.signatures[0].toByteArray() : null;
        } catch (Throwable t) { return null; }
    }

    private void startInstall(final File f) {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            jsUpdate("perm", 0, "لازم تسمح لناولني إنه يثبّت التحديث. دوس «افتح الإعدادات» وسمّح، وبعدها ارجع للتطبيق.");
            return;
        }
        if (installing) return;
        installing = true;
        jsUpdate("install", 0, "بنجهّز التثبيت…");
        installApks("[\"" + f.getAbsolutePath().replace("\\\\", "/") + "\"]");
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pendingInstall != null && pendingInstall.exists() && !installing
                && (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls())) {
            startInstall(pendingInstall);
        }
    }

'''
t = t[:start] + new_install + t[end:]

# 3) installApks: clearer messages + content:// fallback
start2 = t.index('    private void installApks(String json) {')
end2 = t.index('    private class FileBlob implements Server.Blob {')
new_apks = '''    private void installApks(String json) {
        try {
            JSONArray arr = new JSONArray(json);
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            int id = pi.createSession(sp);
            PackageInstaller.Session ses = pi.openSession(id);
            int added = 0;
            File first = null;
            for (int i = 0; i < arr.length(); i++) {
                File f = new File(arr.getString(i));
                if (!f.exists()) continue;
                if (first == null) first = f;
                java.io.OutputStream os = ses.openWrite(f.getName(), 0, f.length());
                FileInputStream fis = new FileInputStream(f);
                byte[] buf = new byte[131072];
                int n;
                while ((n = fis.read(buf)) > 0) os.write(buf, 0, n);
                fis.close();
                ses.fsync(os);
                os.close();
                added++;
            }
            if (added == 0) { ses.abandon(); installing = false; toast("مفيش ملف للتثبيت"); return; }
            Intent r = new Intent(ACTION_INSTALL).setPackage(getPackageName());
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pend = PendingIntent.getBroadcast(this, id, r, flags);
            ses.commit(pend.getIntentSender());
            jsUpdate("install", 0, "لو ظهرتلك شاشة تثبيت، دوس «تثبيت».");
        } catch (Throwable t) {
            installing = false;
            // Fallback: hand the APK to the system installer as content://
            try {
                File f = new File(getCacheDir(), "update.apk");
                if (f.exists()) {
                    Uri u = ApkProvider.uriFor(f);
                    Intent i = new Intent(Intent.ACTION_VIEW);
                    i.setDataAndType(u, "application/vnd.android.package-archive");
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    grantUriPermission("com.android.packageinstaller", u, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    grantUriPermission("com.google.android.packageinstaller", u, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(i);
                    jsUpdate("install", 0, "فتحتلك شاشة التثبيت. دوس «تثبيت».");
                    return;
                }
            } catch (Throwable ignore) { }
            failUpdate("التثبيت مشتغلش. جرّب تحدّث من اللينك.");
        }
    }

'''
t = t[:start2] + new_apks + t[end2:]

# 4) install receiver: pending-user-action + real failure reasons
old_recv = '''        public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -1);
            if (st == PackageInstaller.STATUS_SUCCESS) {
                toast("اتثبتت ✓");
                js("window.onInstalled&&window.onInstalled(true,'')");
            } else {
                String msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                toast("التثبيت ما تمش");
                js("window.onInstalled&&window.onInstalled(false,'" + esc(msg == null ? "" : msg) + "')");
            }
        }'''
new_recv = '''        public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -1);
            installing = false;
            if (st == PackageInstaller.STATUS_SUCCESS) {
                toast("اتثبتت ✓");
                js("window.onInstalled&&window.onInstalled(true,'')");
                jsUpdate("done", 100, "التحديث اتثبت. افتح التطبيق من جديد.");
                return;
            }
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (ask != null) {
                    ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    try { startActivity(ask); } catch (Throwable ignore) { }
                    jsUpdate("install", 0, "دوس «تثبيت» في الشاشة اللي فتحت.");
                    return;
                }
            }
            String msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            String why;
            if (st == PackageInstaller.STATUS_FAILURE_ABORTED) why = "التثبيت اتلغى.";
            else if (st == PackageInstaller.STATUS_FAILURE_BLOCKED) why = "أندرويد رفض التثبيت. اتأكد إنك سمحت لناولني يثبّت.";
            else if (st == PackageInstaller.STATUS_FAILURE_CONFLICT) why = "في نسخة تانية بنفس الاسم. امسحها وجرّب.";
            else if (st == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE) why = "التحديث مش متوافق مع الجهاز.";
            else if (st == PackageInstaller.STATUS_FAILURE_STORAGE) why = "مفيش مساحة كفاية للتثبيت.";
            else why = "التثبيت ما تمش" + (msg != null && msg.length() > 0 ? " (" + msg + ")" : "");
            toast(why);
            js("window.onInstalled&&window.onInstalled(false,'" + esc(why) + "')");
            jsUpdate("error", 0, why);
        }'''
assert old_recv in t
t = t.replace(old_recv, new_recv, 1)

# 5) bridge: new signatures + settings opener
t = t.replace('''        public void installUpdate(String url) { MainActivity.this.installUpdate(url); }''',
'''        public void installUpdate(String url) { MainActivity.this.installUpdate(url, ""); }

        @JavascriptInterface
        public void installUpdate2(String url, String md5) { MainActivity.this.installUpdate(url, md5); }

        @JavascriptInterface
        public void openInstallSettings() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 26) {
                        Intent i = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                        i.setData(Uri.parse("package:" + getPackageName()));
                        startActivity(i);
                    }
                } catch (Throwable ignore) { }
            }});
        }''', 1)

open(p2, 'w', encoding='utf-8').write(t)
print('install path rewritten')
