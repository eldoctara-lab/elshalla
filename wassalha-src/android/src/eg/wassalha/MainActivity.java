package eg.wassalha;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.text.TextUtils;
import android.util.Base64;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.*;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.URL;
import java.net.URLEncoder;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private P2p p2p;
    private Join join;
    private boolean p2pPendingDiscover = false;
    private static final int REQ_P2P = 107;
    private static final int REQ_PICK = 101;
    private static final int REQ_CAM = 102;
    private static final int REQ_TREE = 103;
    private static final int REQ_SAVEDIR = 104;
    private static final int REQ_BACKUP_OUT = 105;
    private static final int REQ_BACKUP_IN = 106;
    private WebView web;
    private android.widget.LinearLayout rootBox;
    private Ads ads;
    private Server server;
    private java.security.KeyPair ownKeys;
    private android.net.wifi.WifiManager.LocalOnlyHotspotReservation hotspot;
    private String hsSsid = "", hsPass = "";
    private PermissionRequest pendingCamRequest;
    private android.net.wifi.WifiManager.MulticastLock mcLock;
    private static final String ACTION_INSTALL = "eg.wassalha.INSTALL_RESULT";
    private final BroadcastReceiver installReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -1);
            installing = false;
            if (st == PackageInstaller.STATUS_SUCCESS) {
                if (installIsApp) {
                    toast("التطبيق اتثبت ✓");
                    js("window.onInstalled&&window.onInstalled(true,'')");
                    jsUpdate("done", 100, "التطبيق اتثبت ✓ — افتحه من قايمة تطبيقاتك.");
                } else {
                    toast("اتثبتت ✓");
                    js("window.onInstalled&&window.onInstalled(true,'')");
                    jsUpdate("done", 100, "التحديث اتثبت. افتح التطبيق من جديد.");
                }
                installIsApp = false;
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
            if (st == PackageInstaller.STATUS_FAILURE_ABORTED) why = "التثبيت اتلغى. جرّب تاني ودوس «تثبيت» في الشاشة اللي هتفتح.";
            else if (st == PackageInstaller.STATUS_FAILURE_BLOCKED) why = "أندرويد رفض التثبيت. افتح الإعدادات ← التطبيقات ← ناولني ← «تثبيت تطبيقات غير معروفة» وسمّح، وبعدين جرّب تاني.";
            else if (st == PackageInstaller.STATUS_FAILURE_CONFLICT) why = "في نسخة تانية بنفس الاسم على الجهاز. امسحها من الإعدادات وجرّب تاني.";
            else if (st == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE) why = "التطبيق مش متوافق مع الجهاز ده (غالبًا معمول لمعالج تاني). جرّب نسخة تانية منه.";
            else if (st == PackageInstaller.STATUS_FAILURE_STORAGE) why = "مفيش مساحة كفاية. فضّي شوية من تخزين الموبايل وجرّب تاني.";
            else why = "التثبيت ما تمش" + (msg != null && msg.length() > 0 ? " (" + msg + ")" : "") + " — جرّب تنزّل الأجزاء تاني";
            toast(why);
            js("window.onInstalled&&window.onInstalled(false,'" + esc(why) + "')");
            jsUpdate("error", 0, why);
        }
    };

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        String device = (Build.MANUFACTURER == null ? "" : Build.MANUFACTURER) + " " + (Build.MODEL == null ? "" : Build.MODEL);
        try {
            server = new Server(new Server.Assets() {
                public byte[] read(String p) throws IOException {
                    InputStream is = getAssets().open(p);
                    ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
                    is.close();
                    return bo.toByteArray();
                }
            }, new File(getFilesDir(), "inbox"), device.trim());
            server.setKeys(deviceKeys());
            try { server.setConfirmRecv(getSharedPreferences("nawelni", MODE_PRIVATE).getBoolean("confirmRecv", true)); } catch (Throwable ignore) { }
            server.setOffersUi(new Server.OffersUi() {
                public void onOffer(String json) { js("window.onOffer&&window.onOffer(" + json + ")"); }
            });
            try { server.setPinTtlMinutes(getSharedPreferences("nawelni", MODE_PRIVATE).getInt("pinTtl", 5)); } catch (Throwable ignore) { }
            server.setMedia(new Server.Media() {
                public String list(String kind, int offset, int limit) { return mediaList(kind, offset, limit); }
                public byte[] thumb(String id, String kind) { return mediaThumb(id, kind); }
                public byte[] icon(String pkg) { return appIcon(pkg); }
            });
            server.setAsk(new Server.Ask() {
                public boolean onAsk(final String from, final String dev, final String name, final long size) {
                    if (isTrusted(dev)) { js("window.onTrusted&&window.onTrusted('" + esc(from) + "')"); return true; }
                    final java.util.concurrent.CountDownLatch latch = new java.util.concurrent.CountDownLatch(1);
                    final boolean[] yes = new boolean[]{false};
                    runOnUiThread(new Runnable() {
                        public void run() {
                            try {
                                new android.app.AlertDialog.Builder(MainActivity.this)
                                        .setTitle("طلب إرسال")
                                        .setMessage(from + " عايز يبعتلك:\n" + name + "\n(" + (size / 1024) + " ك.ب)")
                                        .setPositiveButton("اقبل", new android.content.DialogInterface.OnClickListener() {
                                            public void onClick(android.content.DialogInterface d, int w) { yes[0] = true; trust(dev, from); latch.countDown(); }
                                        })
                                        .setNegativeButton("ارفض", new android.content.DialogInterface.OnClickListener() {
                                            public void onClick(android.content.DialogInterface d, int w) { yes[0] = false; latch.countDown(); }
                                        })
                                        .setCancelable(false)
                                        .show();
                            } catch (Throwable t) { latch.countDown(); }
                        }
                    });
                    try { latch.await(30, java.util.concurrent.TimeUnit.SECONDS); } catch (Throwable ignore) { }
                    return yes[0];
                }
            });
            server.setLocalOpener(new Server.LocalOpener() {
                public Server.Item open(String name) {
                    try {
                        File f = receivedFile(name);
                        if (f == null || !f.exists() || !f.canRead()) return null;
                        return new Server.Item("loc", name, mimeOf(name), f.length(), new FileBlob(f), null, 0);
                    } catch (Throwable t) { return null; }
                }
            });
            server.setReceived(new Server.Received() {
                public void onDir(String name) {
                    try {
                        String rel = safeRelPath(name);
                        String tree = getSharedPreferences("nawelni", MODE_PRIVATE).getString("saveTree", "");
                        if (tree != null && tree.length() > 0) {
                            Uri dir = Uri.parse(tree);
                            String[] segs = rel.split("/");
                            for (int i = 0; i < segs.length && dir != null; i++) dir = ensureSubdir(dir, segs[i]);
                            return;
                        }
                        if (Build.VERSION.SDK_INT < 29) {
                            new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                                    "Wassalha/" + rel).mkdirs();
                        }
                    } catch (Throwable ignore) { }
                }
                public void onFile(File f, String name, String from, boolean md5ok, boolean md5Checked, long ms, String md5) {
                    try {
                        String where = saveToDownloads(f, name);
                        try { f.delete(); } catch (Throwable ignore) { }
                        toast("وصل ملف: " + name);
                        js("window.onUpDone&&window.onUpDone('" + esc(name) + "','" + esc(where) + "','" + esc(from == null ? "" : from) + "'," + (md5Checked ? (md5ok ? "true" : "false") : "null") + ")");
                        long sz = f.length();
                        bumpStats(sz, ms, false);
                        double secs = Math.max(0.001, ms / 1000.0);
                        js("window.onReceipt&&window.onReceipt({name:'" + esc(name) + "',size:" + sz
                           + ",ms:" + ms + ",from:'" + esc(from == null ? "" : from) + "'"
                           + ",md5ok:" + (md5Checked ? (md5ok ? "true" : "false") : "null")
                           + ",md5:'" + esc(md5 == null ? "" : md5) + "'})");
                    } catch (Throwable t) {
                        js("window.onUpErr&&window.onUpErr('" + esc(name) + "','مش قادر أحفظ الملف')");
                    }
                }
            });
            server.start();
        } catch (Exception e) {
            toast("مش قادر أشغّل النقل (" + e.getMessage() + ") — اقفل التطبيق وافتحه تاني، واتأكد إن الواي فاي شغال");
        }

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url != null && (url.startsWith("http://127.0.0.1") || url.startsWith("file:"))) return false;
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    public void run() {
                        if (Build.VERSION.SDK_INT < 23) { request.grant(request.getResources()); return; }
                        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(request.getResources());
                        } else {
                            pendingCamRequest = request;
                            requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAM);
                        }
                    }
                });
            }
        });
        try {
            android.net.wifi.WifiManager wm = (android.net.wifi.WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wm != null) { mcLock = wm.createMulticastLock("wassalha"); mcLock.setReferenceCounted(false); mcLock.acquire(); }
        } catch (Throwable ignore) { }
        web.addJavascriptInterface(new Bridge(), "Android");
        try {
            p2p = new P2p(this, new P2p.Ui() {
                public void peers(String json) { js("window.onP2pPeers&&window.onP2pPeers(" + json + ")"); }
                public void connected(String json) { js("window.onP2pConnected&&window.onP2pConnected(" + json + ")"); }
                public void state(String text) { js("window.onP2pState&&window.onP2pState('" + esc(text) + "')"); }
                public void failed(String msg) { js("window.onP2pState&&window.onP2pState('" + esc(msg) + "')"); }
            });
        } catch (Throwable ignore) { }
        try {
            join = new Join(this, new Join.Ui() {
                public void done(boolean ok, String msg) { js("window.onJoin&&window.onJoin(" + ok + ",'" + esc(msg) + "')"); }
            });
        } catch (Throwable ignore) { }
        try {
            IntentFilter f = new IntentFilter(ACTION_INSTALL);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(installReceiver, f, Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(installReceiver, f);
        } catch (Throwable ignore) { }
        android.widget.LinearLayout root = new android.widget.LinearLayout(this);
        root.setOrientation(android.widget.LinearLayout.VERTICAL);
        root.setBackgroundColor(0xFFF4EDE4);
        rootBox = root;
        web.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, 0, 1f));
        root.addView(web);
        ads = new Ads(this);
        ads.attachBanner(root);
        setContentView(root);
        handleShareIntent(getIntent());
        if (server == null) {
            web.loadData("<html dir=rtl><body style=\"background:#0b1026;color:#fff;font-family:sans-serif;padding:40px;text-align:center\"><h2>مش قادر أشغّل التطبيق</h2><p>اقفل التطبيق وافتحه تاني.</p></body></html>", "text/html; charset=utf-8", "utf-8");
        } else {
            String url = "http://127.0.0.1:" + server.port() + "/?t=" + server.token() + "&host=1";
            web.loadUrl(url);
            new android.os.Handler(getMainLooper()).postDelayed(new Runnable() {
                public void run() { checkUpdate(); }
            }, 2500);
        }
    }

    private static final int REQ_PHOTO = 9921;

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_P2P && p2pPendingDiscover) {
            p2pPendingDiscover = false;
            boolean ok = true;
            for (int r : res) if (r != PackageManager.PERMISSION_GRANTED) ok = false;
            if (ok && p2p != null) p2p.discover();
            else js("window.onP2pState&&window.onP2pState('محتاجين إذن الأجهزة اللي جنبك عشان نلاقيهم')");
        }
        if (code == 9912) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            if (ok) {
                toast("تمام، دوس «شغّل الشبكة» تاني");
                js("window.onHotspot&&window.onHotspot(false,'','','الإذن اتقبل. دوس «شغّل الشبكة» تاني.')");
            } else {
                boolean hard = !shouldShowRequestPermissionRationale(perms.length > 0 ? perms[0] : Manifest.permission.ACCESS_FINE_LOCATION);
                js("window.onHotspot&&window.onHotspot(false,'','','" + (hard
                        ? "الإذن مرفوض نهائيًا. افتح إعدادات التطبيق واقبل إذن الموقع والشبكة، وبعدها شغّل الشبكة."
                        : "من غير إذن الموقع التطبيق مش قادر يشغّل الشبكة. اقبل الإذن أو استخدم واي فاي عادي.") + "')");
            }
            return;
        }
        if (code == 9913) {
            boolean ok = false;
            for (int r : res) if (r == PackageManager.PERMISSION_GRANTED) ok = true;
            js("window.onMediaPerm&&window.onMediaPerm(" + (ok ? "true" : "false") + ")");
        }
        if (code == REQ_CAM) {
            boolean camOk = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            if (pendingCamRequest != null) {
                if (camOk) pendingCamRequest.grant(pendingCamRequest.getResources());
                else pendingCamRequest.deny();
                pendingCamRequest = null;
            }
            // بلّغ الواجهة إن إذن الكاميرا اتحدد — عشان المسح يبدأ بعد الإذن مش قبله
            js("window.onCamReady&&window.onCamReady(" + (camOk ? "true" : "false") + ")");
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null && web.canGoBack()) { web.goBack(); return true; }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        try { if (mcLock != null) mcLock.release(); } catch (Throwable ignore) { }
        if (server != null) server.stop();
        super.onDestroy();
    }

    private void toast(String m) {
        try { Toast.makeText(this, m, Toast.LENGTH_SHORT).show(); } catch (Exception e) { }
    }

    private void js(String code) {
        runOnUiThread(new Runnable() {
            String c = code;
            public void run() { try { web.evaluateJavascript(c, null); } catch (Exception e) { } }
        });
    }

    // -------- file picking --------
    private void openPicker() { openPicker("*/*"); }

    private void openPicker(String mime) {
        try {
            if (mime == null || mime.trim().isEmpty()) mime = "*/*";
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(mime);
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            startActivityForResult(i, REQ_PICK);
        } catch (Exception e) {
            toast("مش عارف أفتح شاشة الملفات — جرّب تدوس زرار الاختيار تاني");
        }
    }

    @Override
    protected void onNewIntent(Intent it) {
        super.onNewIntent(it);
        setIntent(it);
        handleShareIntent(it);
        try { web.evaluateJavascript("window.onSharedGo&&window.onSharedGo()", null); } catch (Throwable ignore) { }
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        try {
            web.evaluateJavascript(
                "(function(){try{return window.appBack?String(window.appBack()):'false';}catch(e){return 'false';}})()",
                new android.webkit.ValueCallback<String>() {
                    public void onReceiveValue(String v) {
                        if (v == null || v.indexOf("true") < 0) {
                            try { MainActivity.super.onBackPressed(); } catch (Throwable ignore) { }
                        }
                    }
                });
        } catch (Throwable t) {
            super.onBackPressed();
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_LOCK) {
            js("window.onBio&&window.onBio(" + (res == RESULT_OK) + ")");
            return;
        }
        if (req == REQ_PHOTO && res == RESULT_OK && data != null && data.getData() != null) {
            try {
                java.io.InputStream is = getContentResolver().openInputStream(data.getData());
                android.graphics.Bitmap b = android.graphics.BitmapFactory.decodeStream(is);
                if (is != null) is.close();
                if (b != null) {
                    int side = Math.min(b.getWidth(), b.getHeight());
                    android.graphics.Bitmap sq = android.graphics.Bitmap.createBitmap(b,
                            (b.getWidth() - side) / 2, (b.getHeight() - side) / 2, side, side);
                    android.graphics.Bitmap small = android.graphics.Bitmap.createScaledBitmap(sq, 160, 160, true);
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                    small.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, bo);
                    String b64 = android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP);
                    getSharedPreferences("nawelni", MODE_PRIVATE).edit().putString("uphoto", b64).apply();
                    js("window.onProfilePhoto&&window.onProfilePhoto('" + b64 + "')");
                }
            } catch (Throwable ignore) { }
            return;
        }
        if (req == REQ_TREE && res == RESULT_OK && data != null && data.getData() != null) {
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
        }
        if (req != REQ_PICK || res != RESULT_OK || data == null) return;
        try {
            java.util.ArrayList<Uri> uris = new java.util.ArrayList<Uri>();
            if (data.getClipData() != null) {
                for (int i = 0; i < data.getClipData().getItemCount(); i++) uris.add(data.getClipData().getItemAt(i).getUri());
            } else if (data.getData() != null) {
                uris.add(data.getData());
            }
            StringBuilder json = new StringBuilder("[");
            for (int i = 0; i < uris.size(); i++) {
                Uri u = uris.get(i);
                try { getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception e) { }
                String name = null;
                long size = 0;
                String mime = getContentResolver().getType(u);
                Cursor c = null;
                try {
                    c = getContentResolver().query(u, null, null, null, null);
                    if (c != null && c.moveToFirst()) {
                        int ni = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                        int si = c.getColumnIndex(OpenableColumns.SIZE);
                        if (ni >= 0) name = c.getString(ni);
                        if (si >= 0 && !c.isNull(si)) size = c.getLong(si);
                    }
                } finally { if (c != null) c.close(); }
                if (name == null) name = u.getLastPathSegment();
                String id = UUID.randomUUID().toString().replace("-", "").substring(0, 10);
                server.addItem(id, name, mime, size, new ContentBlob(u, size));
                if (i > 0) json.append(',');
                json.append("{\"id\":\"").append(id).append("\",\"name\":\"").append(esc(name)).append("\",\"size\":").append(size).append("}");
            }
            json.append("]");
            js("window.onPicked && window.onPicked(" + json + ")");
        } catch (Exception e) {
            toast("حصلت مشكلة وإحنا بنختار الملفات — جرّب تاني، ولو فضلت، اختار ملف واحد");
        }
    }

    private static String esc(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ")
                .replace("\u2028", " ").replace("\u2029", " ");
    }

    private class ContentBlob implements Server.Blob {
        private final Uri uri;
        private final long size;
        ContentBlob(Uri u, long s) { uri = u; size = s; }
        public long length() { return size; }
        public InputStream open() throws IOException { return getContentResolver().openInputStream(uri); }
    }

    // -------- receiving --------
    private boolean askFirst(String baseUrl, Server.Item it, String myPub) {
        HttpURLConnection con = null;
        try {
            String u = baseUrl + "&name=" + URLEncoder.encode(it.name, "UTF-8")
                    + "&size=" + it.size
                    + "&from=" + URLEncoder.encode(deviceName(), "UTF-8")
                    + "&dev=" + URLEncoder.encode(deviceId(), "UTF-8")
                    + (myPub == null || myPub.length() == 0 ? "" : "&pub=" + URLEncoder.encode(myPub, "UTF-8"));
            con = (HttpURLConnection) new URL(u).openConnection();
            con.setConnectTimeout(20000);
            con.setReadTimeout(40000);
            int code = con.getResponseCode();
            if (code != 200) return true;   // older receiver: skip the handshake, keep the old path working
            java.io.InputStream is = con.getInputStream();
            byte[] b = new byte[512];
            int n = is.read(b);
            is.close();
            String body = n > 0 ? new String(b, 0, n, "UTF-8") : "";
            return body.indexOf("true") >= 0;
        } catch (Throwable t) {
            return true;
        } finally { if (con != null) con.disconnect(); }
    }

    /** New direction: the receiving phone hosts, the sender scans its code and posts files. */
    private void sendTo(final String url) {
        sendCancelled = false;
        if (server == null || url == null || url.length() == 0) { toast("الكود مش مقروء — قرّب الكاميرا من الكود، أو اكتبه بإيدك"); return; }
        final java.util.List<Server.Item> list = server.itemsCopy();
        if (list.isEmpty()) { toast("مفيش ملفات مضافة — ضيف ملف الأول وبعدين امسح/اكتب الكود"); return; }
        runQueue(url, list);
    }

    /** إرسال لنفس الملفات لأكتر من جهاز في نفس الوقت — كل جهاز في خيط لوحده. */
    private void sendToMany(String json) {
        if (server == null) { toast("التطبيق لسه بيجهّز نفسه — استنى لحظة"); return; }
        final java.util.List<Server.Item> list = server.itemsCopy();
        if (list.isEmpty()) { toast("مفيش ملفات مضافة — ضيف ملف الأول"); return; }
        sendCancelled = false;
        sendPaused = false;
        JSONArray arr;
        try { arr = new JSONArray(json); } catch (Throwable t) { toast("مش عارف أقرا قايمة الأجهزة"); return; }
        final int n = arr.length();
        if (n == 0) { toast("مفيش أجهزة مختارة"); return; }
        for (int k = 0; k < n; k++) {
            final String url;
            try { url = arr.getString(k); } catch (Throwable t) { continue; }
            new Thread(new Runnable() {
                public void run() {
                    oidSet(null);
                    try {
                        String gate = offerGate(url, list);
                        if (gate != null) {
                            js("window.onDevState&&window.onDevState('" + esc(url) + "','fail','" + esc(gate) + "')");
                            return;
                        }
                        int ok = 0, bad = 0;
                        for (int i = 0; i < list.size(); i++) {
                            if (sendCancelled) break;
                            waitIfPaused();
                            Server.Item it = list.get(i);
                            boolean good = false;
                            try { good = uploadOne(url, it); } catch (Throwable t) { good = false; }
                            if (good) ok++; else bad++;
                            js("window.onDevState&&window.onDevState('" + esc(url) + "','part','" + esc(it.name) + "')");
                        }
                        js("window.onDevState&&window.onDevState('" + esc(url) + "','done','" + ok + "/" + (ok + bad) + "')");
                    } catch (Throwable t) {
                        js("window.onDevState&&window.onDevState('" + esc(url) + "','fail','مش عارف أوصل للجهاز')");
                    } finally {
                        oidSet(null);
                    }
                }
            }).start();
        }
    }

    private Server.Item findQueueItem(String name) {
        if (server == null || name == null) return null;
        java.util.List<Server.Item> all = server.itemsCopy();
        for (int i = 0; i < all.size(); i++) {
            Server.Item it = all.get(i);
            if (it != null && name.equals(it.name)) return it;
        }
        return null;
    }

    /** Look for a file we already received or saved, so a resend still works after a restart. */
    private Server.Blob findDownloaded(String name, long[] sizeOut) {
        try {
            File f = new File(new File(getExternalFilesDir(null), "Wassalha"), name);
            if (f.isFile()) { sizeOut[0] = f.length(); return new FileBlob(f); }
        } catch (Throwable ignore) { }
        try {
            File g = new File(new File(Environment.getExternalStoragePublicDirectory(
                    Environment.DIRECTORY_DOWNLOADS), "Wassalha"), name);
            if (g.isFile() && g.canRead()) { sizeOut[0] = g.length(); return new FileBlob(g); }
        } catch (Throwable ignore) { }
        try {
            Uri base = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            android.database.Cursor c = getContentResolver().query(base,
                    new String[]{MediaStore.MediaColumns._ID, MediaStore.MediaColumns.SIZE},
                    MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?",
                    new String[]{name, "Download/Wassalha%"}, null);
            if (c != null) {
                try {
                    if (c.moveToFirst()) {
                        long id = c.getLong(0);
                        long sz = c.getLong(1);
                        sizeOut[0] = sz;
                        return new ContentBlob(android.content.ContentUris.withAppendedId(base, id), sz);
                    }
                } finally { c.close(); }
            }
        } catch (Throwable ignore) { }
        return null;
    }

    /** One-tap resend from the history list: the file if still queued, else re-added from disk.
     *  Returns sent / added-sent / ready / added / missing. */
    private String resend(String name, String peer) {
        if (server == null || name == null || name.length() == 0) return "missing";
        Server.Item it = findQueueItem(name);
        boolean added = false;
        if (it == null) {
            long[] sz = new long[]{0};
            Server.Blob b = findDownloaded(name, sz);
            if (b == null || sz[0] <= 0) return "missing";
            it = server.addItem("r" + System.currentTimeMillis(), name, mimeOf(name), sz[0], b);
            added = true;
            final String nm = name; final long s2 = sz[0];
            js("window.onPicked&&window.onPicked([{name:'" + esc(nm) + "',size:" + s2 + "}])");
        }
        if (peer != null && peer.length() > 0) {
            java.util.List<Server.Item> one = new java.util.ArrayList<Server.Item>();
            one.add(it);
            runQueue(peer, one);
            return added ? "added-sent" : "sent";
        }
        return added ? "added" : "ready";
    }

    /** One approval for the whole batch: offer -> wait -> ticket. null = ready to send. */
    private String offerGate(String url, java.util.List<Server.Item> list) {
        HttpURLConnection con = null;
        try {
            long bytes = 0;
            StringBuilder names = new StringBuilder();
            for (int i = 0; i < list.size(); i++) {
                Server.Item it = list.get(i);
                bytes += Math.max(0, it.size);
                if (i < 6) { if (names.length() > 0) names.append(','); names.append(it.name); }
            }
            String u = url.replace("/api/send", "/api/offer")
                    + "&from=" + URLEncoder.encode(deviceName(), "UTF-8")
                    + "&dev=" + URLEncoder.encode(deviceId(), "UTF-8")
                    + "&count=" + list.size()
                    + "&bytes=" + bytes
                    + "&names=" + URLEncoder.encode(names.toString(), "UTF-8");
            js("window.onOfferWait&&window.onOfferWait(" + list.size() + "," + bytes + ")");
            con = (HttpURLConnection) new URL(u).openConnection();
            con.setRequestMethod("POST");
            con.setDoOutput(true);
            con.setFixedLengthStreamingMode(0);
            con.setConnectTimeout(15000);
            con.setReadTimeout(150000);
            offerCon = con;
            con.getOutputStream().close();
            int code = con.getResponseCode();
            if (code == 404 || code == 405) { return null; }   // peer older than 5.4: keep the old per-file ask
            StringBuilder sb = new StringBuilder();
            if (code == 200) {
                java.io.InputStream in = con.getInputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) > 0) sb.append(new String(buf, 0, n, "UTF-8"));
                in.close();
            }
            if (code != 200) return "مش عارف أوصل لصاحبك — اتأكد إنكم على نفس الشبكة وجرب تاني";
            String body = sb.toString();
            String state = field(body, "state");
            String oid = field(body, "oid");
            if ("accepted".equals(state)) {
                oidSet((oid == null || oid.length() == 0) ? null : oid);
                return null;
            }
            if ("rejected".equals(state)) return "الطرف التاني رفض الاستقبال";
            return "الطرف التاني مردّش — ابعت تاني لما يكون جاهز";
        } catch (Throwable t) {
            if (sendCancelled) return "اتلغى الإرسال";
            return "مش عارف أوصل لصاحبك — اتأكد إنكم على نفس الشبكة وجرب تاني";
        } finally {
            offerCon = null;
            try { if (con != null) con.disconnect(); } catch (Throwable ignore) { }
        }
    }

    private void waitIfPaused() {
        while (sendPaused && !sendCancelled) {
            try { Thread.sleep(200); } catch (Throwable ignore) { break; }
        }
    }

    private void runQueue(final String url, final java.util.List<Server.Item> list) {
        TransferService.start(this, "بيبعت " + list.size() + " ملف");
        // طابور واحد بالترتيب: ملف ورا ملف. لو واحد فشل، اللي بعده بيكمّل.
        new Thread(new Runnable() {
            public void run() {
                long totalBytes = 0;
                for (int i = 0; i < list.size(); i++) { try { totalBytes += list.get(i).size; } catch (Throwable ignore) { } }
                long doneBytes = 0;
                int failed = 0;
                js("window.onQPlan&&window.onQPlan(" + list.size() + "," + totalBytes + ")");
                oidSet(presetOid);
                presetOid = null;
                sendPaused = false;
                String gateMsg = (oid() != null) ? null : offerGate(url, list);
                if (gateMsg != null) {
                    js("window.onUpErr&&window.onUpErr('', '" + esc(gateMsg) + "')");
                    js("window.onUpAll&&window.onUpAll()");
                    final String gm = gateMsg;
                    runOnUiThread(new Runnable() { public void run() { toast(gm); } });
                    TransferService.stop(MainActivity.this);
                    return;
                }
                for (int i = 0; i < list.size(); i++) {
                    if (sendCancelled) break;
                    waitIfPaused();
                    if (sendCancelled) break;
                    Server.Item it = list.get(i);
                    js("window.onQStart&&window.onQStart(" + i + "," + list.size() + ",'" + esc(it.name) + "'," + it.size + ")");
                    boolean ok = false;
                    try { ok = uploadOne(url, it); } catch (Throwable t) { ok = false; }
                    if (!ok) failed++;
                    doneBytes += Math.max(0, it.size);
                    js("window.onQEnd&&window.onQEnd(" + i + "," + list.size() + ",'" + esc(it.name) + "'," + it.size + "," + ok + ")");
                }
                final int f2 = failed;
                runOnUiThread(new Runnable() { public void run() {
                    toast(f2 == 0 ? "خلص الطابور" : ("خلص الطابور، " + f2 + " ملف مشي"));
                }});
                js("window.onUpAll&&window.onUpAll()");
                TransferService.stop(MainActivity.this);
            }
        }).start();
    }

    private static String pinFrom(String url) {
        try {
            int pi = url.indexOf("pin=");
            if (pi < 0) return "";
            String v = url.substring(pi + 4);
            int amp = v.indexOf('&');
            return amp > 0 ? v.substring(0, amp) : v;
        } catch (Throwable t) { return ""; }
    }

    /** Parts already uploaded for a file we resumed, keyed by "name|chunk". */
    private final java.util.Map<String, java.util.Set<Integer>> doneParts =
            new java.util.concurrent.ConcurrentHashMap<String, java.util.Set<Integer>>();

    /** Ticket from an accepted offer; sent as X-Oid on every upload of this batch. */
    private final ThreadLocal<String> oidTL = new ThreadLocal<String>();

    private String oid() { return oidTL.get(); }

    private void oidSet(String v) { if (v == null) oidTL.remove(); else oidTL.set(v); }
    /** Ticket handed over by /api/p2p-hello, so the P2P path skips the pin offer. */
    private volatile String presetOid = null;

    /** The user can walk away while we wait for the other side to answer. */
    private volatile boolean sendCancelled = false;
    /** User pressed «إيقاف مؤقت»: the queue waits here until they press «كمّل». */
    private volatile boolean sendPaused = false;
    private volatile HttpURLConnection offerCon = null;

    private int chunkMb() {
        return getSharedPreferences("nawelni", MODE_PRIVATE).getInt("chunkMB", 4);
    }

    private int workers() {
        int w = getSharedPreferences("nawelni", MODE_PRIVATE).getInt("workers", 0);
        if (w >= 4 && w <= 16) return w;
        int cores = Runtime.getRuntime().availableProcessors();
        if (cores >= 8) return 12;
        return cores >= 4 ? 8 : 4;
    }

    private int speedLimitMBps() {
        return getSharedPreferences("nawelni", MODE_PRIVATE).getInt("limitMBps", 0);
    }

    private java.util.List<String> fetchNonces(String base, int n) {
        java.util.List<String> out = new java.util.ArrayList<String>();
        String body = textOf(base + "/api/keys?n=" + Math.max(1, Math.min(60, n)));
        int i = body == null ? -1 : body.indexOf("\"ns\":[");
        if (i < 0) return out;
        int j = body.indexOf(']', i);
        if (j < 0) return out;
        for (String part : body.substring(i + 6, j).split(",")) {
            String t = part.trim();
            if (t.length() > 2) out.add(t.substring(1, t.length() - 1));
        }
        return out;
    }

    /** Several connections on one file, each sending its own slice, reassembled by the receiver. */
    private boolean parallelUpload(final String url, final Server.Item it, final String rkey, final String myPub) {
        final long size = it.size;
        final int chunk = Math.max(1, chunkMb()) * 1024 * 1024;
        final int parts = (int) ((size + chunk - 1) / chunk);
        final int nWorkers = Math.min(workers(), parts);
        final String partBase = url.replace("/api/send", "/api/part");
        final String md5 = md5Of(it.blob);
        if (md5 == null) return false;

        final byte[] sk = new byte[32];
        new java.security.SecureRandom().nextBytes(sk);
        final String wrapped;
        try {
            javax.crypto.Cipher rc = javax.crypto.Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
            rc.init(javax.crypto.Cipher.ENCRYPT_MODE, java.security.KeyFactory.getInstance("RSA")
                    .generatePublic(new java.security.spec.X509EncodedKeySpec(Server.unb64(rkey))));
            wrapped = Server.b64(rc.doFinal(sk));
        } catch (Throwable t) { return false; }

        final java.util.List<String> nonces = fetchNonces(url, parts + 4);
        if (nonces.size() < parts) return false;

        final java.util.Set<Integer> done = java.util.Collections.newSetFromMap(new java.util.concurrent.ConcurrentHashMap<Integer, Boolean>());
        doneParts.put(it.name + "|" + chunk, done);
        final java.util.concurrent.atomic.AtomicInteger idx = new java.util.concurrent.atomic.AtomicInteger(0);
        final java.util.concurrent.atomic.AtomicLong sent = new java.util.concurrent.atomic.AtomicLong(0);
        final java.util.concurrent.atomic.AtomicBoolean failed = new java.util.concurrent.atomic.AtomicBoolean(false);
        final java.util.concurrent.atomic.AtomicBoolean md5Bad = new java.util.concurrent.atomic.AtomicBoolean(false);
        final long started = System.currentTimeMillis();
        final String oidForThread = oid();

        Thread[] ts = new Thread[nWorkers];
        for (int w = 0; w < nWorkers; w++) {
            ts[w] = new Thread(new Runnable() {
                public void run() {
                    oidSet(oidForThread);
                    while (!failed.get()) {
                        int i = idx.getAndIncrement();
                        if (i >= parts) break;
                        try {
                            long off = (long) i * chunk;
                            int len = (int) Math.min(chunk, size - off);
                            // قفزة مباشرة على مكان الجزء بدل ما نقرا الملف من أوله ونرمي البايتات
                            java.io.InputStream is = it.blob.openAt(off);
                            byte[] iv = new byte[16];
                            new java.security.SecureRandom().nextBytes(iv);
                            javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                            ci.init(javax.crypto.Cipher.ENCRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"),
                                    new javax.crypto.spec.IvParameterSpec(iv));
                            int ctLen = ((len / 16) + 1) * 16;   // PKCS5 دايماً بيضيف بلوك
                            String nonce = nonces.get(i);
                            String signedData = it.name + "|" + (ctLen + 16) + "|" + md5 + "|" + off + "|" + nonce;
                            java.security.Signature sg = java.security.Signature.getInstance("SHA256withRSA");
                            sg.initSign(ownKeys().getPrivate());
                            sg.update(signedData.getBytes("UTF-8"));
                            String sig = Server.b64(sg.sign());

                            long partStart = System.currentTimeMillis();
                            String u = partBase + "&name=" + URLEncoder.encode(it.name, "UTF-8")
                                    + "&dev=" + URLEncoder.encode(deviceId(), "UTF-8")
                                    + "&off=" + off + "&total=" + size + "&i=" + i + "&parts=" + parts;
                            HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
                            con.setRequestMethod("POST");
                            con.setDoOutput(true);
                            con.setFixedLengthStreamingMode(ctLen + 16);
                            con.setConnectTimeout(15000);
                            con.setReadTimeout(120000);
                            con.setRequestProperty("X-Md5", md5);
                            con.setRequestProperty("X-Dev", deviceId());
                            if (oid() != null) con.setRequestProperty("X-Oid", oid());
                            con.setRequestProperty("X-Key", wrapped);
                            con.setRequestProperty("X-Pub", myPub);
                            con.setRequestProperty("X-Nonce", nonce);
                            con.setRequestProperty("X-Sig", sig);
                            java.io.OutputStream os = con.getOutputStream();
                            os.write(iv);
                            // التشفير بيتكتب على السلك وهو بيتقري: مفيش نسخة كاملة من القطعة في الرام
                            javax.crypto.CipherOutputStream cos = new javax.crypto.CipherOutputStream(os, ci);
                            byte[] buf = new byte[131072];
                            int left = len;
                            try {
                                while (left > 0) {
                                    int n = is.read(buf, 0, Math.min(buf.length, left));
                                    if (n <= 0) break;
                                    cos.write(buf, 0, n);
                                    left -= n;
                                }
                                if (left != 0) throw new java.io.IOException("short read");
                                cos.flush();
                                cos.close();
                            } finally {
                                try { is.close(); } catch (Throwable ignore) { }
                            }
                            int code = con.getResponseCode();
                            if (code != 200) throw new java.io.IOException("HTTP " + code);
                            try {
                                java.io.InputStream rs = con.getInputStream();
                                byte[] rb = new byte[512];
                                int rn = rs.read(rb);
                                rs.close();
                                String resp = rn > 0 ? new String(rb, 0, rn, "UTF-8") : "";
                                if (resp.contains("\"complete\":true")) {
                                    if (!resp.contains("\"md5ok\":true")) md5Bad.set(true);
                                }
                            } catch (Throwable ignore) { }
                            con.disconnect();
                            done.add(i);
                            long now = sent.addAndGet(len);
                            int lim = speedLimitMBps();
                            if (lim > 0) {
                                long should = (len * 1000L) / (lim * 1048576L);
                                long took = System.currentTimeMillis() - partStart;
                                if (should > took) { try { Thread.sleep(should - took); } catch (Throwable ignore) { } }
                            }
                            js("window.onUp&&window.onUp('" + esc(it.name) + "'," + now + "," + size + ")");
                        } catch (Throwable t) {
                            failed.set(true);
                            js("window.onUpErr&&window.onUpErr('" + esc(it.name) + "','" + esc(Server.plainError(String.valueOf(t.getMessage()))) + "')");
                        }
                    }
                }
            });
            ts[w].start();
        }
        for (Thread t : ts) {
            try { t.join(); } catch (Throwable ignore) { }
        }
        doneParts.remove(it.name + "|" + chunk);
        if (failed.get()) return true;
        if (md5Bad.get()) {
            js("window.onUpErr&&window.onUpErr('" + esc(it.name) + "','الملف وصل بس بصمته مش مطابقة. جرّب تبعته تاني.')");
            return true;
        }

        long ms = System.currentTimeMillis() - started;
        bumpStats(size, ms, true);
        double mbs = (size / 1048576.0) / Math.max(0.001, ms / 1000.0);
        getSharedPreferences("nawelni", MODE_PRIVATE).edit()
                .putInt("chunkMB", mbs < 3 ? 2 : 4)
                .putLong("lastMBps", (long) mbs).apply();
        js("window.onUp&&window.onUp('" + esc(it.name) + "'," + size + "," + size + ")");
        return true;
    }

    private static String fpFrom(String url) {
        try {
            int i = url.indexOf("fp=");
            if (i < 0) return "";
            String v = url.substring(i + 3);
            int amp = v.indexOf('&');
            return amp > 0 ? v.substring(0, amp) : v;
        } catch (Throwable t) { return ""; }
    }

    private static String textOf(String u) {
        HttpURLConnection con = null;
        try {
            con = (HttpURLConnection) new URL(u).openConnection();
            con.setConnectTimeout(8000);
            con.setReadTimeout(8000);
            if (con.getResponseCode() != 200) return "";
            java.io.InputStream is = con.getInputStream();
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[2048];
            int n;
            while ((n = is.read(b)) > 0) bo.write(b, 0, n);
            is.close();
            return new String(bo.toByteArray(), "UTF-8");
        } catch (Throwable t) { return ""; }
        finally { if (con != null) con.disconnect(); }
    }

    private static String field(String json, String key) {
        if (json == null) return null;
        int i = json.indexOf("\"" + key + "\":");
        if (i < 0) return null;
        int a = json.indexOf('"', i + key.length() + 3);
        if (a < 0) return null;
        int b = json.indexOf('"', a + 1);
        return b > a ? json.substring(a + 1, b) : null;
    }

    private static long longField(String json, String key) {
        if (json == null) return -1;
        int i = json.indexOf("\"" + key + "\":");
        if (i < 0) return -1;
        int a = i + key.length() + 3;
        int b = a;
        while (b < json.length() && (Character.isDigit(json.charAt(b)) || json.charAt(b) == '-')) b++;
        try { return Long.parseLong(json.substring(a, b)); } catch (Throwable t) { return -1; }
    }

    /** One file: ask -> resume point -> key exchange -> encrypted upload, with live progress. */
    private boolean uploadOne(String url, Server.Item it) {
        HttpURLConnection con = null;
        if (it.name != null && it.name.endsWith("/")) {
            try {
                String u = url + "&name=" + URLEncoder.encode(it.name, "UTF-8")
                        + "&from=" + URLEncoder.encode(deviceName(), "UTF-8")
                        + "&dev=" + URLEncoder.encode(deviceId(), "UTF-8") + "&off=0";
                con = (HttpURLConnection) new URL(u).openConnection();
                con.setRequestMethod("POST");
                con.setDoOutput(true);
                con.setFixedLengthStreamingMode(0);
                if (oid() != null) con.setRequestProperty("X-Oid", oid());
                con.getOutputStream().close();
                int code = con.getResponseCode();
                con.disconnect();
                return code == 200;
            } catch (Throwable t) {
                return false;
            } finally {
                try { if (con != null) con.disconnect(); } catch (Throwable ignore) { }
            }
        }
        try {
            String myPub = Server.b64(deviceKeys().publicKey());
            String askUrl = url.replace("/api/send", "/api/ask");
            if (oid() == null && !askFirst(askUrl, it, myPub)) {
                js("window.onUpErr&&window.onUpErr('" + esc(it.name) + "','صاحبك رفض الاستقبال')");
                return false;
            }
            // البصمة بتروح مع السؤال عن المكمّل: لو الملف اللي بنبعته اتغيّر، الاستكمال القديم يترمي
            String fileMd5 = it.size > 0 ? md5Of(it.blob) : "";
            long have = longField(textOf(url.replace("/api/send", "/api/state")
                    + "&name=" + URLEncoder.encode(it.name, "UTF-8") + "&size=" + it.size
                    + "&md5=" + fileMd5), "have");
            if (have < 0 || have >= it.size) have = 0;

            String keyJson = textOf(url.replace("/api/send", "/api/key"));
            String rkey = field(keyJson, "k");
            String rnonce = field(keyJson, "n");
            if (rkey != null && rkey.length() == 0) rkey = null;
            String wantFp = fpFrom(url);
            if (rkey != null && wantFp != null && wantFp.length() > 0) {
                String gotFp = Server.fp(Server.unb64(rkey));
                if (!wantFp.equalsIgnoreCase(gotFp)) {
                    js("window.onUpErr&&window.onUpErr('" + esc(it.name)
                       + "','الجهاز اللي بتراسله مش هو اللي في الكود. امسح الكود تاني من عنده.')");
                    return false;
                }
            }

            long remain = it.size - have;
            if (have == 0 && it.size >= 8L * 1024 * 1024 && rkey != null) {
                if (parallelUpload(url, it, rkey, myPub)) return false;
            }
            long encLen = ((remain / 16) + 1) * 16 + 16;
            String md5 = md5Of(it.blob);
            String u = url + "&name=" + URLEncoder.encode(it.name, "UTF-8")
                    + "&from=" + URLEncoder.encode(deviceName(), "UTF-8")
                    + "&dev=" + URLEncoder.encode(deviceId(), "UTF-8")
                    + "&off=" + have
                    + (rkey == null ? "&enc=1" : "");
            con = (HttpURLConnection) new URL(u).openConnection();
            con.setRequestMethod("POST");
            con.setDoOutput(true);
            con.setFixedLengthStreamingMode(encLen);
            con.setConnectTimeout(15000);
            con.setReadTimeout(120000);
            if (md5 != null) con.setRequestProperty("X-Md5", md5);
            con.setRequestProperty("X-Dev", deviceId());
            if (oid() != null) con.setRequestProperty("X-Oid", oid());

            byte[] sessionKey = null;
            if (rkey != null) {
                sessionKey = new byte[32];
                new java.security.SecureRandom().nextBytes(sessionKey);
                javax.crypto.Cipher rc = javax.crypto.Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
                rc.init(javax.crypto.Cipher.ENCRYPT_MODE, java.security.KeyFactory.getInstance("RSA")
                        .generatePublic(new java.security.spec.X509EncodedKeySpec(Server.unb64(rkey))));
                con.setRequestProperty("X-Key", Server.b64(rc.doFinal(sessionKey)));
                con.setRequestProperty("X-Pub", myPub);
                if (rnonce != null && rnonce.length() > 0) {
                    con.setRequestProperty("X-Nonce", rnonce);
                    String signed = it.name + "|" + encLen + "|" + (md5 == null ? "" : md5) + "|" + have + "|" + rnonce;
                    java.security.Signature sg = java.security.Signature.getInstance("SHA256withRSA");
                    sg.initSign(ownKeys().getPrivate());
                    sg.update(signed.getBytes("UTF-8"));
                    con.setRequestProperty("X-Sig", Server.b64(sg.sign()));
                }
            }
            byte[] iv = new byte[16];
            new java.security.SecureRandom().nextBytes(iv);
            javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
            javax.crypto.spec.SecretKeySpec sk = sessionKey != null
                    ? new javax.crypto.spec.SecretKeySpec(sessionKey, "AES")
                    : Server.keyFromPin(pinFrom(url));
            ci.init(javax.crypto.Cipher.ENCRYPT_MODE, sk, new javax.crypto.spec.IvParameterSpec(iv));
            java.io.OutputStream os0 = con.getOutputStream();
            os0.write(iv);
            java.io.OutputStream os = new javax.crypto.CipherOutputStream(os0, ci);
            java.io.InputStream is = it.blob.open();
            long skipped = 0;
            while (skipped < have) {
                long n = is.skip(have - skipped);
                if (n > 0) { skipped += n; continue; }
                if (is.read() < 0) break;
                skipped++;
            }
            byte[] buf = new byte[131072];
            long sentBytes = 0, last = 0;
            int lastPct = -1;
            int n;
            while ((n = is.read(buf)) > 0) {
                os.write(buf, 0, n);
                sentBytes += n;
                long now = System.currentTimeMillis();
                if (now - last > 200) {
                    last = now;
                    js("window.onUp&&window.onUp('" + esc(it.name) + "'," + (have + sentBytes) + "," + it.size + ")");
                    if (it.size > 0) {
                        int pct = (int) ((have + sentBytes) * 100 / it.size);
                        if (pct != lastPct) {
                            lastPct = pct;
                            TransferService.progress(MainActivity.this, pct,
                                    "بيبعت " + it.name + " · " + ((have + sentBytes) / 1048576) + " من " + (it.size / 1048576) + " م.ب");
                        }
                    }
                }
            }
            os.flush();
            os.close();
            is.close();
            int code = con.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code);
            js("window.onUp&&window.onUp('" + esc(it.name) + "'," + it.size + "," + it.size + ")");
            return true;
        } catch (Exception e) {
            js("window.onUpErr&&window.onUpErr('" + esc(it.name) + "','" + esc(Server.plainError(String.valueOf(e.getMessage()))) + "')");
            return false;
        } finally {
            if (con != null) con.disconnect();
        }
    }

    /** Items added from a share intent before the web UI finished loading. */
    private int sharedPending = 0;

    /** Files shared into the app from the gallery / WhatsApp / any picker.
     *  Runs off the UI thread: a 20-file share queries the content resolver 20 times. */
    private void handleShareIntent(final Intent it) {
        if (it == null || server == null) return;
        final String act = it.getAction();
        new Thread(new Runnable() {
            public void run() {
                int n = 0;
                try {
                    if (Intent.ACTION_SEND.equals(act)) {
                        Uri u = (Uri) it.getParcelableExtra(Intent.EXTRA_STREAM);
                        if (u != null && addSharedUri(u)) n++;
                        String txt = it.getStringExtra(Intent.EXTRA_TEXT);
                        if (txt != null && txt.length() > 0 && addSharedText(txt)) n++;
                    } else if (Intent.ACTION_SEND_MULTIPLE.equals(act)) {
                        java.util.ArrayList<Uri> list = it.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                        if (list != null) for (Uri u : list) { if (addSharedUri(u)) n++; }
                    }
                } catch (Throwable ignore) { }
                final int count = n;
                if (count > 0) js("window.onSharedMany&&window.onSharedMany(" + count + ")");
            }
        }).start();
    }

    private boolean addSharedUri(Uri u) {
        try {
            String name = "ملف";
            long size = 0;
            android.database.Cursor c = getContentResolver().query(u, null, null, null, null);
            if (c != null) {
                try {
                    if (c.moveToFirst()) {
                        int ni = c.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME);
                        int si = c.getColumnIndex(android.provider.OpenableColumns.SIZE);
                        if (ni >= 0) name = c.getString(ni);
                        if (si >= 0) size = c.getLong(si);
                    }
                } finally { c.close(); }
            }
            String mime = getContentResolver().getType(u);
            if (mime == null) mime = "application/octet-stream";
            if (size <= 0) {
                try { android.content.res.AssetFileDescriptor afd = getContentResolver().openAssetFileDescriptor(u, "r"); if (afd != null) { size = afd.getLength(); afd.close(); } } catch (Throwable ignore) { }
            }
            if (size <= 0) return false;
            server.addItem("s" + System.currentTimeMillis() + "_" + Math.abs(name.hashCode()), name, mime, size, new ContentBlob(u, size));
            sharedPending++;
            return true;
        } catch (Throwable ignore) { }
        return false;
    }

    private boolean addSharedText(String txt) {
        try {
            byte[] b = txt.getBytes("UTF-8");
            File f = new File(getFilesDir(), "shared-" + System.currentTimeMillis() + ".txt");
            FileOutputStream fos = new FileOutputStream(f);
            fos.write(b); fos.close();
            server.addItem("t" + System.currentTimeMillis(), "نص مشترك.txt", "text/plain", b.length, new FileBlob(f));
            sharedPending++;
            return true;
        } catch (Throwable ignore) { }
        return false;
    }

    private void openTree() {
        try {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(i, REQ_TREE);
        } catch (Throwable t) { toast("مش قادر أفتح المجلدات — سمّح للموبايل بالملفات من الإعدادات وجرّب تاني"); }
    }

    /** Adds every file inside a picked folder (a few levels deep), مع الحفاظ على شكل المجلدات. */
    private void walkTree(final Uri tree) {
        new Thread(new Runnable() {
            public void run() {
                int added = 0;
                String root = "مجلد";
                try {
                    android.database.Cursor rc = getContentResolver().query(tree,
                            new String[]{android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
                    if (rc != null) { if (rc.moveToFirst() && rc.getString(0) != null) root = rc.getString(0); rc.close(); }
                } catch (Throwable ignore) { }
                try { added = walkNode(tree, tree, 0, 0, root); } catch (Throwable ignore) { }
                final int n = added;
                runOnUiThread(new Runnable() {
                    public void run() { toast(n > 0 ? ("اتضاف " + n + " ملف من المجلد") : "المجلد فاضي"); }
                });
                js("window.onAppsAdded&&window.onAppsAdded()");
            }
        }).start();
    }

    private int walkNode(Uri tree, Uri node, int depth, int count, String prefix) {
        if (depth > 3 || count > 500) return count;
        Uri children = android.provider.DocumentsContract.buildChildDocumentsUriUsingTree(tree,
                android.provider.DocumentsContract.getDocumentId(node));
        android.database.Cursor c = null;
        try {
            c = getContentResolver().query(children, new String[]{
                    android.provider.DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                    android.provider.DocumentsContract.Document.COLUMN_MIME_TYPE,
                    android.provider.DocumentsContract.Document.COLUMN_SIZE}, null, null, null);
            while (c != null && c.moveToNext()) {
                String id = c.getString(0);
                String name = c.getString(1);
                String mime = c.getString(2);
                long size = c.isNull(3) ? 0 : c.getLong(3);
                Uri doc = android.provider.DocumentsContract.buildDocumentUriUsingTree(tree, id);
                if ("vnd.android.document/directory".equals(mime)) {
                    int before = count;
                    count = walkNode(tree, doc, depth + 1, count, prefix + "/" + name);
                    // فرع مفيش تحته أي ملف: بنبعت علامة مجلد فاضي عشان يتعمل عند اللي بيستقبل
                    if (count == before) {
                        String dn = prefix + "/" + name + "/";
                        server.addItem("x" + Math.abs(dn.hashCode()), dn, "inode/directory", 0, new FileBlob(new File("/dev/null")));
                    }
                } else if (size > 0 && count < 500) {
                    server.addItem("d" + Math.abs(id.hashCode()), prefix + "/" + name, mime == null ? "application/octet-stream" : mime,
                            size, new ContentBlob(doc, size));
                    count++;
                }
            }
        } catch (Throwable ignore) {
        } finally { if (c != null) try { c.close(); } catch (Throwable ignore) { } }
        return count;
    }

    private String md5Of(Server.Blob blob) {
        try {
            java.security.MessageDigest d = java.security.MessageDigest.getInstance("MD5");
            InputStream is = blob.open();
            byte[] b = new byte[131072];
            int n;
            while ((n = is.read(b)) > 0) d.update(b, 0, n);
            is.close();
            byte[] h = d.digest();
            StringBuilder sb = new StringBuilder();
            for (byte x : h) sb.append(String.format("%02x", x));
            return sb.toString();
        } catch (Throwable t) { return null; }
    }

    private String deviceId() {
        try {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            String v = sp.getString("devid", "");
            if (v == null || v.length() == 0) {
                v = java.util.UUID.randomUUID().toString().substring(0, 8);
                sp.edit().putString("devid", v).apply();
            }
            return v;
        } catch (Throwable t) { return "dev0"; }
    }

    private boolean isTrusted(String dev) {
        if (dev == null || dev.length() == 0) return false;
        try {
            return getSharedPreferences("nawelni", MODE_PRIVATE).getStringSet("trusted", new java.util.HashSet<String>()).contains(dev);
        } catch (Throwable t) { return false; }
    }

    private void trust(String dev, String name) {
        if (dev == null || dev.length() == 0) return;
        try {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            java.util.Set<String> set = new java.util.HashSet<String>(sp.getStringSet("trusted", new java.util.HashSet<String>()));
            set.add(dev);
            sp.edit().putStringSet("trusted", set)
              .putString("dname_" + dev, name == null ? "" : name).apply();
        } catch (Throwable ignore) { }
    }

    // -------- device keys --------
    private synchronized java.security.KeyPair ownKeys() {
        if (ownKeys != null) return ownKeys;
        try {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            String pub = sp.getString("kp_pub", "");
            String priv = sp.getString("kp_priv", "");
            java.security.KeyFactory kf = java.security.KeyFactory.getInstance("RSA");
            if (pub != null && pub.length() > 0 && priv != null && priv.length() > 0) {
                ownKeys = new java.security.KeyPair(
                        kf.generatePublic(new java.security.spec.X509EncodedKeySpec(Server.unb64(pub))),
                        kf.generatePrivate(new java.security.spec.PKCS8EncodedKeySpec(Server.unb64(priv))));
                return ownKeys;
            }
            java.security.KeyPairGenerator g = java.security.KeyPairGenerator.getInstance("RSA");
            g.initialize(2048);
            ownKeys = g.generateKeyPair();
            sp.edit().putString("kp_pub", Server.b64(ownKeys.getPublic().getEncoded()))
                    .putString("kp_priv", Server.b64(ownKeys.getPrivate().getEncoded())).apply();
        } catch (Throwable t) { }
        return ownKeys;
    }

    private Server.Keys deviceKeys() {
        return new Server.Keys() {
            public byte[] publicKey() {
                java.security.KeyPair kp = ownKeys();
                return kp == null ? new byte[0] : kp.getPublic().getEncoded();
            }
            public byte[] unwrap(byte[] wrapped) {
                try {
                    javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
                    c.init(javax.crypto.Cipher.DECRYPT_MODE, ownKeys().getPrivate());
                    return c.doFinal(wrapped);
                } catch (Throwable t) { return new byte[0]; }
            }
            public byte[] trustedKey(String dev) {
                try {
                    String v = getSharedPreferences("nawelni", MODE_PRIVATE).getString("k_" + dev, "");
                    return v == null || v.length() == 0 ? null : Server.unb64(v);
                } catch (Throwable t) { return null; }
            }
            public void remember(String dev, byte[] pub) {
                try {
                    if (dev == null || pub == null || pub.length == 0) return;
                    getSharedPreferences("nawelni", MODE_PRIVATE).edit().putString("k_" + dev, Server.b64(pub)).apply();
                } catch (Throwable ignore) { }
            }
            public boolean verify(String dev, byte[] data, byte[] sig) {
                try {
                    byte[] pub = trustedKey(dev);
                    if (pub == null) return false;
                    java.security.PublicKey p = java.security.KeyFactory.getInstance("RSA")
                            .generatePublic(new java.security.spec.X509EncodedKeySpec(pub));
                    java.security.Signature sg = java.security.Signature.getInstance("SHA256withRSA");
                    sg.initVerify(p);
                    sg.update(data);
                    return sg.verify(sig);
                } catch (Throwable t) { return false; }
            }
        };
    }

    // -------- network without a router --------
    private String apIp() {
        try {
            java.util.Enumeration<java.net.NetworkInterface> nifs = java.net.NetworkInterface.getNetworkInterfaces();
            while (nifs.hasMoreElements()) {
                java.net.NetworkInterface nif = nifs.nextElement();
                if (!nif.isUp()) continue;
                String nm = nif.getName() == null ? "" : nif.getName().toLowerCase(java.util.Locale.US);
                boolean ap = nm.startsWith("ap") || nm.startsWith("swlan") || nm.equals("wlan1") || nm.startsWith("softap");
                if (!ap) continue;
                java.util.Enumeration<java.net.InetAddress> addrs = nif.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    java.net.InetAddress a = addrs.nextElement();
                    if (a instanceof java.net.Inet4Address) return a.getHostAddress();
                }
            }
        } catch (Throwable ignore) { }
        return hotspot != null ? "192.168.43.1" : null;
    }

    private String bestIp() {
        String ap = hotspot != null ? apIp() : null;
        if (ap != null) return ap;
        String ip = Server.localIp();
        return ip != null ? ip : apIp();
    }

    private String deviceName() {
        try {
            String custom = getSharedPreferences("nawelni", MODE_PRIVATE).getString("dname", "");
            if (custom != null && custom.length() > 0) return custom;
            return ((Build.MANUFACTURER == null ? "" : Build.MANUFACTURER) + " " + (Build.MODEL == null ? "" : Build.MODEL)).trim();
        } catch (Throwable t) { return "موبايل"; }
    }

    private void bumpStats(long bytes, long ms, boolean sent) {
        try {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            android.content.SharedPreferences.Editor e = sp.edit();
            e.putLong("stFiles", sp.getLong("stFiles", 0) + 1);
            e.putLong("stBytes", sp.getLong("stBytes", 0) + Math.max(0, bytes));
            e.putLong("stMs", sp.getLong("stMs", 0) + Math.max(0, ms));
            if (sent) e.putLong("stSent", sp.getLong("stSent", 0) + Math.max(0, bytes));
            else e.putLong("stRecv", sp.getLong("stRecv", 0) + Math.max(0, bytes));
            e.apply();
        } catch (Throwable ignore) { }
    }

    private void cleanOldParts(File keep) {
        try {
            File[] fs = getFilesDir().listFiles();
            if (fs == null) return;
            long cut = System.currentTimeMillis() - 3L * 24 * 3600 * 1000;
            for (File f : fs) {
                if (f.getName().startsWith("dl_") && f.getName().endsWith(".part")
                        && !f.equals(keep) && f.lastModified() < cut) f.delete();
            }
        } catch (Throwable ignore) { }
    }

    private void startHotspot() {
        if (Build.VERSION.SDK_INT < 26) {
            js("window.onHotspot&&window.onHotspot(false,'','','الجهاز ده مش بيعرف يعمل شبكة من جوه التطبيق. استخدم واي فاي عادي أو هوت سبوت من الإعدادات.')");
            return;
        }
        String need = Build.VERSION.SDK_INT >= 33
                ? Manifest.permission.NEARBY_WIFI_DEVICES : Manifest.permission.ACCESS_FINE_LOCATION;
        if (Build.VERSION.SDK_INT >= 26 && checkSelfPermission(need) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{need}, 9912);
            js("window.onHotspot&&window.onHotspot(false,'','','محتاج إذن الشبكة. اقبل الإذن وادوس تاني.')");
            return;
        }
        runOnUiThread(new Runnable() {
            public void run() {
                try {
                    final android.net.wifi.WifiManager wm = (android.net.wifi.WifiManager)
                            getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                    if (wm == null) throw new Exception("no wifi service");
                    wm.startLocalOnlyHotspot(new android.net.wifi.WifiManager.LocalOnlyHotspotCallback() {
                        public void onStarted(android.net.wifi.WifiManager.LocalOnlyHotspotReservation r) {
                            hotspot = r;
                            try {
                                if (Build.VERSION.SDK_INT >= 30) {
                                    android.net.wifi.SoftApConfiguration c = r.getSoftApConfiguration();
                                    hsSsid = c.getSsid() == null ? "" : c.getSsid();
                                    hsPass = c.getPassphrase() == null ? "" : c.getPassphrase();
                                } else {
                                    android.net.wifi.WifiConfiguration c = r.getWifiConfiguration();
                                    hsSsid = c == null || c.SSID == null ? "" : c.SSID;
                                    hsPass = c == null || c.preSharedKey == null ? "" : c.preSharedKey;
                                }
                            } catch (Throwable ignore) { }
                            String ip = bestIp();
                            js("window.onHotspot&&window.onHotspot(true,'" + esc(hsSsid) + "','" + esc(hsPass)
                               + "','" + esc(ip == null ? "" : ip) + "')");
                        }
                        public void onStopped() {
                            hotspot = null; hsSsid = ""; hsPass = "";
                            js("window.onHotspot&&window.onHotspot(false,'','','اتقفلت الشبكة')");
                        }
                        public void onFailed(int reason) {
                            hotspot = null;
                            js("window.onHotspot&&window.onHotspot(false,'','','الشبكة ماقدرتش تشتغل (' + reason + ')')");
                        }
                    }, new android.os.Handler(android.os.Looper.getMainLooper()));
                } catch (Throwable t) {
                    js("window.onHotspot&&window.onHotspot(false,'','','مش قادر أشغّل الشبكة: " + esc(String.valueOf(t.getMessage())) + "')");
                }
            }
        });
    }

    private void stopHotspot() {
        try { if (hotspot != null) hotspot.close(); } catch (Throwable ignore) { }
        hotspot = null; hsSsid = ""; hsPass = "";
        js("window.onHotspot&&window.onHotspot(false,'','','اتقفلت الشبكة')");
    }

    private void download(final String base, final String token, final String id, final String name, final long size, final String cid) {
        new Thread(new Runnable() {
            public void run() {
                TransferService.start(MainActivity.this, "بينزل " + name);
                File part = new File(getFilesDir(), "dl_" + id + ".part");
                long have = part.exists() ? part.length() : 0;
                if (size > 0 && have > size) { part.delete(); have = 0; }
                cleanOldParts(part);
                HttpURLConnection con = null;
                try {
                    String qs = "/f?id=" + URLEncoder.encode(id, "UTF-8") + "&t=" + token
                            + (cid == null || cid.length() == 0 ? "" : "&c=" + URLEncoder.encode(cid, "UTF-8"));
                    URL u = new URL(base + qs);
                    con = (HttpURLConnection) u.openConnection();
                    con.setRequestProperty("Range", "bytes=" + have + "-");
                    con.setConnectTimeout(15000);
                    con.setReadTimeout(60000);
                    int code = con.getResponseCode();
                    if (code != 200 && code != 206) throw new IOException("HTTP " + code);
                    // server ignored Range and sent the whole file: start clean, never append twice
                    if (code == 200 && have > 0) { have = 0; }
                    InputStream in = con.getInputStream();
                    FileOutputStream fos = new FileOutputStream(part, have > 0);
                    byte[] buf = new byte[65536];
                    long got = have;
                    long last = 0;
                    int lastPct = -1;
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        fos.write(buf, 0, n);
                        got += n;
                        long now = System.currentTimeMillis();
                        if (now - last > 180) {
                            last = now;
                            js("window.onDl&&window.onDl('" + id + "'," + got + "," + size + ")");
                            if (size > 0) {
                                int pct = (int) (got * 100 / size);
                                if (pct != lastPct) {
                                    lastPct = pct;
                                    TransferService.progress(MainActivity.this, pct,
                                            "بيستقبل " + name + " · " + (got / 1048576) + " من " + (size / 1048576) + " م.ب");
                                }
                            }
                        }
                    }
                    fos.flush();
                    fos.close();
                    in.close();
                    String where = saveToDownloads(part, name);
                    String localPath = "";
                    if (name != null && name.toLowerCase().endsWith(".apk")) {
                        try {
                            File apkDir = new File(getFilesDir(), "apk");
                            apkDir.mkdirs();
                            File out = new File(apkDir, name.replace("/", "_"));
                            copy(part, new FileOutputStream(out));
                            localPath = out.getAbsolutePath();
                        } catch (Throwable ignore) { }
                    }
                    long got2 = part.length();
                    if (size > 0 && got2 != size) {
                        throw new IOException("النقل ناقص " + got2 + " من " + size);
                    }
                    part.delete();
                    js("window.onDl&&window.onDl('" + id + "'," + size + "," + size + ")");
                    js("window.onDlDone&&window.onDlDone('" + id + "','" + esc(where) + "','" + esc(localPath) + "')");
                } catch (Exception e) {
                    js("window.onDlErr&&window.onDlErr('" + id + "','" + esc(downloadWhy(e)) + "')");
                } finally { if (con != null) con.disconnect(); }
            }
        }).start();
    }

    /** بينضّف المسار النسبي ويحافظ على شكل المجلدات. */
    private static String safeRelPath(String n) {
        if (n == null) return "file";
        String[] parts = n.replace('\\', '/').split("/");
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            p = p == null ? "" : p.trim();
            if (p.length() == 0 || p.equals(".") || p.equals("..")) continue;
            p = p.replaceAll("[\\p{Cntrl}\\:\\*\\?\"<>|]", "_");
            if (p.length() > 120) {
                int dot = p.lastIndexOf('.');
                String ext = (dot > 0 && p.length() - dot <= 12) ? p.substring(dot) : "";
                int keep = 120 - ext.length();
                p = p.substring(0, Math.max(1, keep)) + ext;
            }
            if (sb.length() > 0) sb.append('/');
            sb.append(p);
        }
        return sb.length() == 0 ? "file" : sb.toString();
    }

    /** بيدوّر على مجلد جوه الـSAF أو بيعمله. */
    private Uri ensureSubdir(Uri parent, String name) {
        try {
            Uri children = android.provider.DocumentsContract.buildChildDocumentsUriUsingTree(parent,
                    android.provider.DocumentsContract.getTreeDocumentId(parent));
            android.database.Cursor c = getContentResolver().query(children, new String[]{
                    android.provider.DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    android.provider.DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                    android.provider.DocumentsContract.Document.COLUMN_MIME_TYPE}, null, null, null);
            try {
                while (c != null && c.moveToNext()) {
                    if (name.equals(c.getString(1)) && "vnd.android.document/directory".equals(c.getString(2))) {
                        return android.provider.DocumentsContract.buildDocumentUriUsingTree(parent, c.getString(0));
                    }
                }
            } finally { if (c != null) try { c.close(); } catch (Throwable ignore) { } }
            return android.provider.DocumentsContract.createDocument(getContentResolver(), parent,
                    "vnd.android.document/directory", name);
        } catch (Throwable t) { return null; }
    }

    private String saveToDownloads(File src, String name) throws IOException {
        String rel = safeRelPath(name);
        String base = rel.contains("/") ? rel.substring(rel.lastIndexOf('/') + 1) : rel;
        String tree = getSharedPreferences("nawelni", MODE_PRIVATE).getString("saveTree", "");
        if (tree != null && tree.length() > 0) {
            try {
                Uri dir = Uri.parse(tree);
                String[] segs = rel.split("/");
                for (int i = 0; i < segs.length - 1 && dir != null; i++) dir = ensureSubdir(dir, segs[i]);
                Uri doc = android.provider.DocumentsContract.createDocument(getContentResolver(), dir,
                        mimeOf(base), base);
                if (doc != null) {
                    OutputStream os = getContentResolver().openOutputStream(doc);
                    copy(src, os);
                    String label = getSharedPreferences("nawelni", MODE_PRIVATE).getString("saveTreeName", "المجلد اللي اخترته");
                    return label + "/" + rel;
                }
            } catch (Throwable ignore) { }
        }
        String sub = rel.contains("/") ? rel.substring(0, rel.lastIndexOf('/')) : "";
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.MediaColumns.DISPLAY_NAME, base);
            cv.put(MediaStore.MediaColumns.MIME_TYPE, mimeOf(base));
            String rp = Environment.DIRECTORY_DOWNLOADS + "/Wassalha" + (sub.length() > 0 ? "/" + sub : "");
            cv.put(MediaStore.MediaColumns.RELATIVE_PATH, rp);
            Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
            if (uri != null) {
                OutputStream os = getContentResolver().openOutputStream(uri);
                copy(src, os);
                return rp + "/" + base;
            }
        }
        File dir = new File(getExternalFilesDir(null), "Wassalha" + (sub.length() > 0 ? "/" + sub : ""));
        if (!dir.exists()) dir.mkdirs();
        File out = new File(dir, base);
        FileOutputStream fos = new FileOutputStream(out);
        copy(src, fos);
        return out.getAbsolutePath();
    }

    private static void copy(File src, OutputStream os) throws IOException {
        FileInputStream fis = new FileInputStream(src);
        byte[] buf = new byte[65536];
        int n;
        while ((n = fis.read(buf)) > 0) os.write(buf, 0, n);
        fis.close();
        os.flush();
        os.close();
    }

    private static String mimeOf(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".mp4")) return "video/mp4";
        if (n.endsWith(".mp3")) return "audio/mpeg";
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".apk")) return "application/vnd.android.package-archive";
        return "application/octet-stream";
    }


    // ---------------- self update ----------------
    /** ملف النسخة من أكتر من سيرفر، وبناخد الأعلى رقمًا — كده نسخة قديمة على سيرفر مش بتضلّلنا.
     *  jsDelivr الأول (مش بيتحجب زي GitHub Pages)، وبعده raw.githubusercontent (بيتحدّث فورًا)،
     *  وبعده GitHub Pages كخطة أخيرة. */
    private static final String[] VERSION_URLS = {
            "https://cdn.jsdelivr.net/gh/eldoctara-lab/elshalla@main/wassalha/version.json",
            "https://raw.githubusercontent.com/eldoctara-lab/elshalla/main/wassalha/version.json",
            "https://eldoctara-lab.github.io/elshalla/wassalha/version.json"
    };

    private void checkUpdate() { checkUpdate(false); }

    /** explicit=true يعني المستخدم دوس «اتأكد من التحديث» — ساعتها لازم يسمع نتيجة، حتى لو فشل. */
    private void checkUpdate(final boolean explicit) {
        new Thread(new Runnable() {
            public void run() {
                // بنقرا كل السيرفرات وناخد الأعلى versionCode، عشان سيرفر بيخزّن نسخة قديمة
                // (jsDelivr بيسيب @main حوالي 12 ساعة) ما يمنعش التحديث.
                JSONObject o = null;
                int best = 0;
                for (int i = 0; i < VERSION_URLS.length; i++) {
                    JSONObject t = fetchJson(VERSION_URLS[i]);
                    if (t == null) continue;
                    int c = t.optInt("versionCode", 0);
                    if (c > best) { best = c; o = t; }
                }
                if (o == null) {
                    if (explicit) {
                        toast(hasNetwork()
                                ? "سيرفر التحديث مش راد من الشبكة دي. جرّب شبكة تانية أو نزّل النسخة من لينك التحميل."
                                : "مفيش نت خالص. وصّل الواي فاي أو بيانات الموبايل وجرّب تاني.");
                    }
                    return;
                }
                try {
                    int code = o.optInt("versionCode", 0);
                    android.content.pm.PackageInfo me = getPackageManager().getPackageInfo(getPackageName(), 0);
                    if (code <= me.versionCode) {
                        if (explicit) toast("أنت على أحدث نسخة (" + (me.versionName == null ? "" : me.versionName) + ")");
                        return;
                    }
                    String apk = o.optString("apk", "");
                    String name = o.optString("versionName", "");
                    String md5 = o.optString("md5", "");
                    StringBuilder sb = new StringBuilder();
                    org.json.JSONArray arr = o.optJSONArray("mirrors");
                    if (arr != null) {
                        for (int i = 0; i < arr.length(); i++) {
                            String u = arr.optString(i, "");
                            if (u != null && u.length() > 0 && sb.indexOf(u) < 0) {
                                if (sb.length() > 0) sb.append('\n');
                                sb.append(u);
                            }
                        }
                    }
                    // apk دايمًا أول واحد، حتى لو mirrors مش مكتوبة أو ناسياه
                    if (apk.length() > 0 && sb.indexOf(apk) < 0) {
                        sb.insert(0, sb.length() > 0 ? apk + "\n" : apk);
                    }
                    String cur = me.versionName == null ? "" : me.versionName;
                    js("window.onUpdate&&window.onUpdate('" + esc(name) + "','" + esc(apk) + "','"
                            + esc(md5) + "','" + esc(cur) + "','" + esc(sb.toString()) + "')");
                } catch (Throwable ignore) { }
            }
        }).start();
    }

    /** بيقرا JSON من لينك، وبيرجّع null لو الشبكة رفضت أو الرد مش JSON. */
    private JSONObject fetchJson(String url) {
        try {
            HttpURLConnection con = (HttpURLConnection) new URL(url).openConnection();
            con.setConnectTimeout(6000);
            con.setReadTimeout(8000);
            con.setRequestProperty("Cache-Control", "no-cache");
            int code = con.getResponseCode();
            if (code != 200) return null;
            InputStream in = con.getInputStream();
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[4096];
            int n;
            while ((n = in.read(b)) > 0) bo.write(b, 0, n);
            in.close();
            return new JSONObject(new String(bo.toByteArray(), "UTF-8"));
        } catch (Throwable t) { return null; }
    }

    /** في نت خالص ولا لأ — بنفرّق عشان رسالة الخطأ تقول السبب الحقيقي. */
    private boolean hasNetwork() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager)
                    getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            if (Build.VERSION.SDK_INT >= 23) {
                android.net.Network an = cm.getActiveNetwork();
                if (an == null) return false;
                android.net.NetworkCapabilities c = cm.getNetworkCapabilities(an);
                return c != null && (c.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI)
                        || c.hasTransport(android.net.NetworkCapabilities.TRANSPORT_CELLULAR)
                        || c.hasTransport(android.net.NetworkCapabilities.TRANSPORT_ETHERNET)
                        || c.hasTransport(android.net.NetworkCapabilities.TRANSPORT_VPN));
            }
            android.net.NetworkInfo ni = cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Throwable t) { return true; }
    }

    private volatile File pendingInstall;
    /** المستخدم دوس «ثبّت» بنفسه — بعدها بس نعيد فتح شاشة التثبيت لو رجع للتطبيق. */
    private volatile boolean userAskedInstall = false;
    private volatile boolean installing = false;
    private volatile boolean installIsApp = false;

    private void jsUpdate(String state, int pct, String msg) { jsUpdate(state, pct, msg, -1, -1); }

    /** نفس النداء، ومعاه البايتات اللي نزلت والحجم الكلي عشان الشاشة تكتب «٣.٢ / ٩.٢ م.ب». */
    private void jsUpdate(String state, int pct, String msg, long got, long total) {
        js("window.onUpdateState&&window.onUpdateState('" + state + "'," + pct + ",'"
                + esc(msg == null ? "" : msg) + "'," + got + "," + total + ")");
    }

    private void installUpdate(final String urlsIn, final String md5) {
        jsUpdate("download", 0, "بننزّل التحديث…");
        new Thread(new Runnable() {
            public void run() {
                final File out = new File(getCacheDir(), "update.apk");
                String[] list = urlsIn == null ? new String[0] : urlsIn.split("\n");
                int tried = 0;
                boolean netErr = false, httpErr = false, shortRead = false, badMd5 = false;
                for (int m = 0; m < list.length; m++) {
                    String url = list[m] == null ? "" : list[m].trim();
                    if (url.length() == 0) continue;
                    tried++;
                    for (int attempt = 0; attempt < 2; attempt++) {
                        try {
                            if (out.exists()) out.delete();
                            // GitHub Pages وجsDelivr بيخزّنوا نسخة قديمة دقايق،
                            // فبنكسر الكاش برقم عشوائي كل محاولة.
                            String u = url + (url.indexOf('?') >= 0 ? "&" : "?")
                                    + "cb=" + System.currentTimeMillis() + "-" + attempt;
                            HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
                            con.setConnectTimeout(12000);
                            con.setReadTimeout(45000);
                            con.setInstanceFollowRedirects(true);
                            con.setRequestProperty("Cache-Control", "no-cache, no-store");
                            con.setRequestProperty("Pragma", "no-cache");
                            int code = con.getResponseCode();
                            if (code != 200) { httpErr = true; break; }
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
                                    jsUpdate("download", pct, "بنحمّل التحديث…", got, total);
                                }
                            }
                            fos.close();
                            in.close();
                            if (total > 0 && got != total) {
                                shortRead = true;
                                if (attempt == 0) { jsUpdate("download", 0, "التحميل قطع — بنعيده من الأول…"); continue; }
                                break;
                            }
                            String gotMd5 = Server.md5OfFile(out);
                            if (md5 != null && md5.length() > 0 && !md5.equalsIgnoreCase(gotMd5)) {
                                badMd5 = true;
                                if (attempt == 0) { jsUpdate("download", 0, "نزلت نسخة قديمة من الكاش — بننزّل تاني…"); continue; }
                                break;
                            }
                            String bad = checkApk(out);
                            if (bad != null) { out.delete(); failUpdate(bad); return; }
                            // بنقف هنا: الشاشة بتوريه زرار «ثبّت» وهو اللي يكمّل.
                            pendingInstall = out;
                            jsUpdate("ready", 100, "التحميل اكتمل، جاهز للتثبيت", out.length(), out.length());
                            return;
                        } catch (java.net.UnknownHostException e) {
                            netErr = true; break;
                        } catch (java.net.SocketTimeoutException e) {
                            netErr = true; break;
                        } catch (java.net.ConnectException e) {
                            netErr = true; break;
                        } catch (Throwable t) {
                            netErr = true; break;
                        }
                    }
                    if (m + 1 < list.length) jsUpdate("download", 0, "السيرفر ده مش راضي — بنجرّب سيرفر تاني…");
                }
                try { if (out.exists()) out.delete(); } catch (Throwable ignore) { }
                if (!hasNetwork()) {
                    failUpdate("مفيش نت خالص. وصّل الواي فاي أو بيانات الموبايل وجرّب تاني.");
                } else if (badMd5) {
                    failUpdate("الملف اللي نزل من السيرفرات مش مطابق للأصلي. مش هثبّته — جرّب تاني بعد شوية، ولو فضل كده نزّل النسخة من لينك التحميل.");
                } else if (netErr || httpErr || shortRead) {
                    failUpdate("السيرفر مش راد من الشبكة دي (جرّبنا " + tried + " سيرفر). جرّب شبكة تانية، أو افتح لينك التحميل في المتصفح.");
                } else {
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
        // installApks() is the one that owns the "installing" flag — setting it here made
        // installApks() think another install was running and bail out, so the screen
        // stayed on «بنجهّز التثبيت» forever with no dialog and no error.
        jsUpdate("install", 0, "بنجهّز التثبيت…");
        installApks("[\"" + f.getAbsolutePath().replace("\\", "/") + "\"]");
    }

    /** «ثبّت»: بنكمّل على الملف اللي نزل بعد ما اتأكدنا منه. */
    private void installReady() {
        File f = pendingInstall != null && pendingInstall.exists()
                ? pendingInstall : new File(getCacheDir(), "update.apk");
        if (f == null || !f.exists() || f.length() == 0) {
            failUpdate("ملف التحديث مش موجود. دوس «جرّب تاني» ونزّله من الأول.");
            return;
        }
        String bad = checkApk(f);
        if (bad != null) { failUpdate(bad); return; }
        pendingInstall = f;
        userAskedInstall = true;
        startInstall(f);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // مفيش تثبيت تلقائي: بعد ما ينزل الملف بنستنى المستخدم يدوس «ثبّت».
        // لو داسها وطلع من الإعدادات ورجع، بنكمّل التثبيت لوحده.
        if (userAskedInstall && pendingInstall != null && pendingInstall.exists() && !installing
                && (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls())) {
            startInstall(pendingInstall);
        }
    }

    // ---------------- nearby discovery ----------------
    private void discover() {
        new Thread(new Runnable() {
            public void run() {
                java.util.LinkedHashMap<String, String> found = new java.util.LinkedHashMap<String, String>();
                try {
                    DatagramSocket ds = new DatagramSocket();
                    ds.setBroadcast(true);
                    ds.setSoTimeout(300);
                    byte[] probe = "WASSALHA?".getBytes("UTF-8");
                    java.util.List<InetAddress> targets = new java.util.ArrayList<InetAddress>();
                    try { targets.add(InetAddress.getByName("255.255.255.255")); } catch (Throwable ignore) { }
                    try {
                        java.util.Enumeration<NetworkInterface> nifs = NetworkInterface.getNetworkInterfaces();
                        while (nifs.hasMoreElements()) {
                            NetworkInterface nif = nifs.nextElement();
                            if (!nif.isUp() || nif.isLoopback()) continue;
                            for (InterfaceAddress ia : nif.getInterfaceAddresses()) {
                                InetAddress b = ia.getBroadcast();
                                if (b != null) targets.add(b);
                            }
                        }
                    } catch (Throwable ignore) { }
                    for (int i = 0; i < targets.size(); i++) {
                        try { ds.send(new DatagramPacket(probe, probe.length, targets.get(i), Server.DISCOVERY_PORT)); } catch (Throwable ignore) { }
                    }
                    long end = System.currentTimeMillis() + 1800;
                    while (System.currentTimeMillis() < end) {
                        try {
                            byte[] b = new byte[512];
                            DatagramPacket p = new DatagramPacket(b, b.length);
                            ds.receive(p);
                            String ip = p.getAddress().getHostAddress();
                            if (ip.startsWith("127.")) continue;
                            found.put(ip, new String(p.getData(), 0, p.getLength(), "UTF-8"));
                        } catch (java.net.SocketTimeoutException e) { }
                    }
                    ds.close();
                } catch (Throwable ignore) { }
                StringBuilder sb = new StringBuilder("[");
                boolean first = true;
                for (java.util.Map.Entry<String, String> e : found.entrySet()) {
                    if (!first) sb.append(',');
                    first = false;
                    sb.append("{\"ip\":\"").append(e.getKey()).append("\",\"info\":").append(e.getValue()).append("}");
                }
                sb.append("]");
                js("window.onNearby&&window.onNearby(" + sb + ")");
            }
        }).start();
    }

    // ---------------- apps (APK) ----------------
    private String appsJsonCache = null;
    private long appsJsonAt = 0;

    private String appListJson() {
        long now = System.currentTimeMillis();
        if (appsJsonCache != null && (now - appsJsonAt) < 60 * 1000L) return appsJsonCache;
        String json = buildAppsJson();
        appsJsonCache = json;
        appsJsonAt = now;
        return json;
    }

    // من غير أيقونات base64: الأيقونات بتيجي من /icon، والقايمة لوحدها بتعدّي سريع.
    // أندرويد 11+ بيخفي التطبيقات لو المانيفست مش طالب رؤيتها، فبناخد طريقتين:
    // queryIntentActivities الأول، ولو رجعت فاضية بنلف على كل المثبَّت ونفلتر بنفسنا.
    private volatile String appsDiag = "";

    private String buildAppsJson() {
        try {
            PackageManager pm = getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN, null);
            main.addCategory(Intent.CATEGORY_LAUNCHER);
            java.util.List<ResolveInfo> ris = pm.queryIntentActivities(main, 0);
            java.util.HashSet<String> seen = new java.util.HashSet<String>();
            java.util.List<String> rows = new java.util.ArrayList<String>();
            for (int i = 0; i < ris.size(); i++) {
                ResolveInfo ri = ris.get(i);
                if (ri.activityInfo == null || ri.activityInfo.applicationInfo == null) continue;
                addAppRow(pm, ri.activityInfo.applicationInfo, seen, rows);
            }
            int viaLauncher = rows.size();
            int installed = 0;
            if (rows.isEmpty()) {
                java.util.List<ApplicationInfo> all;
                try {
                    all = pm.getInstalledApplications(PackageManager.GET_META_DATA);
                } catch (Throwable t) {
                    all = pm.getInstalledApplications(0);
                }
                installed = all == null ? 0 : all.size();
                if (all != null) {
                    for (int i = 0; i < all.size(); i++) {
                        ApplicationInfo ai = all.get(i);
                        if (ai == null || ai.packageName == null) continue;
                        // من غير شاشة تشغيل = مفيش حاجة نبعتها منه
                        boolean launchable = false;
                        try { launchable = pm.getLaunchIntentForPackage(ai.packageName) != null; } catch (Throwable t) { }
                        if (!launchable) continue;
                        addAppRow(pm, ai, seen, rows);
                    }
                }
            }
            appsDiag = "launcher=" + viaLauncher + " installed=" + installed + " shown=" + rows.size();
            return "[" + TextUtils.join(",", rows) + "]";
        } catch (Throwable t) {
            appsDiag = "error=" + t.getClass().getSimpleName();
            return "[]";
        }
    }

    private void addAppRow(PackageManager pm, ApplicationInfo ai,
                           java.util.HashSet<String> seen, java.util.List<String> rows) {
        try {
            if (ai.packageName == null || ai.packageName.equals(getPackageName())) return;
            if (!seen.add(ai.packageName)) return;
            String label;
            try { label = String.valueOf(pm.getApplicationLabel(ai)); } catch (Throwable t) { label = ai.packageName; }
            long size = 0;
            try { size = new File(ai.sourceDir).length(); } catch (Throwable t) { }
            int splits = ai.splitSourceDirs == null ? 0 : ai.splitSourceDirs.length;
            rows.add("{\"pkg\":\"" + esc(ai.packageName) + "\",\"label\":\"" + esc(label) + "\",\"size\":" + size
                    + ",\"splits\":" + splits + "}");
        } catch (Throwable ignore) { }
    }

    // القايمة على خيط خلفي، والنتيجة ترجع للواجهة، عشان دوسة واحدة تفتح الشاشة على طول.
    private void listAppsAsync() {
        new Thread(new Runnable() { public void run() {
            final String json = appListJson();
            runOnUiThread(new Runnable() { public void run() {
                try {
                    if (web != null) web.evaluateJavascript("window.onAppsLoaded&&window.onAppsLoaded(" + json + ")", null);
                } catch (Throwable ignore) { }
            }});
        }}, "apps-list").start();
    }

    // -------- media browsing (Photos / Video / Music) --------
    private void ensureMediaPermission() {
        try {
            if (Build.VERSION.SDK_INT < 23) return;
            String[] need;
            if (Build.VERSION.SDK_INT >= 34) {
                // اندرويد 14 بيسال «كل الصور» او «صور مختارة»، فلازم نطلب اذن الاختيار الجزئي معاهم
                need = new String[]{Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO,
                        Manifest.permission.READ_MEDIA_AUDIO, "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"};
            } else if (Build.VERSION.SDK_INT >= 33) {
                need = new String[]{Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO, Manifest.permission.READ_MEDIA_AUDIO};
            } else {
                need = new String[]{Manifest.permission.READ_EXTERNAL_STORAGE};
            }
            boolean missing = false;
            for (String p : need) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing = true;
            if (missing) requestPermissions(need, 9911);
        } catch (Throwable ignore) { }
    }

    private static final String[] MEDIA_COLS = new String[]{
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

    /** اندرويد 14+: المستخدم سمّح بصور مختارة بس، مش كل الصور. */
    private boolean mediaPartial(String kind) {
        try {
            if (Build.VERSION.SDK_INT < 34) return false;
            if (!("image".equals(kind) || "video".equals(kind))) return false;
            return checkSelfPermission(mediaPermission(kind)) != PackageManager.PERMISSION_GRANTED
                    && checkSelfPermission("android.permission.READ_MEDIA_VISUAL_USER_SELECTED")
                        == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) { return false; }
    }

    private boolean mediaAllowed(String kind) {
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                if (checkSelfPermission(mediaPermission(kind)) == PackageManager.PERMISSION_GRANTED) return true;
                // Android 14+: the user may allow only the picked photos/videos
                if (Build.VERSION.SDK_INT >= 34 && ("image".equals(kind) || "video".equals(kind))) {
                    return checkSelfPermission("android.permission.READ_MEDIA_VISUAL_USER_SELECTED")
                            == PackageManager.PERMISSION_GRANTED;
                }
                return false;
            }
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
        StringBuilder sb = new StringBuilder("{\"items\":[");
        final boolean partial = mediaPartial(kind);
        if (!mediaAllowed(kind)) {
            return "{\"need\":\"" + kind + "\",\"perm\":\"" + esc(mediaPermission(kind)) + "\",\"items\":[]}";
        }
        android.database.Cursor c = null;
        int n = 0, seen = 0;
        try {
            String sel = android.provider.MediaStore.MediaColumns.DISPLAY_NAME + " IS NOT NULL AND "
                    + android.provider.MediaStore.MediaColumns.DISPLAY_NAME + " != ''";
            String order = android.provider.MediaStore.MediaColumns.DATE_ADDED + " DESC, "
                    + android.provider.MediaStore.MediaColumns._ID + " DESC";
            c = getContentResolver().query(mediaBase(kind), MEDIA_COLS, sel, null, order);
            if (c == null) return "{\"items\":[],\"err\":\"no cursor\"}";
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
                sb.append("{\"id\":").append(id)
                  .append(",\"name\":\"").append(esc(name)).append("\"")
                  .append(",\"size\":").append(size)
                  .append(",\"date\":").append(date)
                  .append(",\"type\":\"").append(esc(mime == null ? "" : mime)).append("\"")
                  .append(",\"kind\":\"").append(esc(kind)).append("\"}");
            }
        } catch (Throwable t) {
            return "{\"items\":[],\"err\":\"" + esc(String.valueOf(t.getMessage())) + "\"}";
        } finally { if (c != null) try { c.close(); } catch (Throwable ignore) { } }
        sb.append("],\"off\":").append(offset).append(",\"n\":").append(n)
          .append(partial ? ",\"partial\":true" : "").append("}");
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
            int w = Math.max(96, Math.min(192, Math.max(1, d.getIntrinsicWidth())));
            int h = Math.max(96, Math.min(192, Math.max(1, d.getIntrinsicHeight())));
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
                try {
                    String[] ask = (Build.VERSION.SDK_INT >= 34 && ("image".equals(kind) || "video".equals(kind)))
                            ? new String[]{mediaPermission(kind), "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"}
                            : new String[]{mediaPermission(kind)};
                    requestPermissions(ask, 9913);
                } catch (Throwable ignore) { }
            }
        });
    }

    /** 0 = بلا ضغط، وإلا جودة الـJPEG المختارة من الإعدادات. */
    private int imageQuality() {
        try {
            String q = getSharedPreferences("nawelni", MODE_PRIVATE).getString("imgq", "75");
            int v = Integer.parseInt(q);
            if (v <= 0) return 0;
            if (v > 95) v = 95;
            return v;
        } catch (Throwable t) { return 75; }
    }

    /** Longest side per quality: عالي 2560، متوسط 1600، صغير 1080. */
    private static int maxSideFor(int q) { return q >= 90 ? 2560 : q >= 75 ? 1600 : 1080; }

    /** Re-encodes a picked photo smaller, in the cache. Returns null when the file is not a photo we can read. */
    private File compressImage(Uri u, String name, int quality) {
        File out = null;
        Bitmap bm = null;
        try {
            android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            InputStream is = getContentResolver().openInputStream(u);
            android.graphics.BitmapFactory.decodeStream(is, null, o);
            is.close();
            if (o.outWidth <= 0 || o.outHeight <= 0) return null;
            int maxSide = maxSideFor(quality);
            int scale = 1;
            while (Math.max(o.outWidth, o.outHeight) / scale > maxSide * 2) scale *= 2;
            android.graphics.BitmapFactory.Options o2 = new android.graphics.BitmapFactory.Options();
            o2.inSampleSize = scale;
            is = getContentResolver().openInputStream(u);
            bm = android.graphics.BitmapFactory.decodeStream(is, null, o2);
            is.close();
            if (bm == null) return null;
            int w = bm.getWidth(), h = bm.getHeight();
            int longSide = Math.max(w, h);
            if (longSide > maxSide) {
                float r = (float) maxSide / longSide;
                Bitmap b2 = Bitmap.createScaledBitmap(bm, Math.max(1, Math.round(w * r)), Math.max(1, Math.round(h * r)), true);
                if (b2 != bm) { bm.recycle(); bm = b2; }
            }
            String safe = String.valueOf(name).replaceAll("[^A-Za-z0-9._-]", "_");
            out = new File(getCacheDir(), "q_" + quality + "_" + safe);
            FileOutputStream fos = new FileOutputStream(out);
            bm.compress(Bitmap.CompressFormat.JPEG, quality, fos);
            fos.flush();
            fos.close();
            return out;
        } catch (Throwable t) {
            if (out != null) { try { out.delete(); } catch (Throwable ignore) { } }
            return null;
        } finally {
            if (bm != null) { try { bm.recycle(); } catch (Throwable ignore) { } }
        }
    }

    private void addMedia(String json) {
        try {
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                org.json.JSONObject o = arr.getJSONObject(i);
                long id = o.optLong("id");
                String kind = o.optString("kind", "image");
                String name = o.optString("name", "media");
                long size = o.optLong("size");
                String mime = o.optString("type", "application/octet-stream");
                Uri u;
                if ("video".equals(kind)) u = android.content.ContentUris.withAppendedId(android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id);
                else if ("audio".equals(kind)) u = android.content.ContentUris.withAppendedId(android.provider.MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
                else u = android.content.ContentUris.withAppendedId(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id);
                if ("image".equals(kind)) {
                    int q = imageQuality();
                    if (q > 0) {
                        File small = compressImage(u, name, q);
                        if (small != null && small.length() > 0 && small.length() < size) {
                            server.addItem("m" + kind.charAt(0) + id, name, "image/jpeg", small.length(), new FileBlob(small));
                            continue;
                        }
                    }
                }
                server.addItem("m" + kind.charAt(0) + id, name, mime, size, new ContentBlob(u, size));
            }
            js("window.onAppsAdded&&window.onAppsAdded()");
        } catch (Throwable t) {
            js("window.onMediaErr&&window.onMediaErr('" + esc(String.valueOf(t.getMessage())) + "')");
        }
    }

    private void addApps(String json) {
        try {
            JSONArray arr = new JSONArray(json);
            PackageManager pm = getPackageManager();
            for (int i = 0; i < arr.length(); i++) {
                String pkg = arr.getJSONObject(i).optString("pkg", "");
                if (pkg.isEmpty()) continue;
                ApplicationInfo ai;
                try { ai = pm.getApplicationInfo(pkg, 0); } catch (Throwable t) { continue; }
                String label;
                try { label = String.valueOf(pm.getApplicationLabel(ai)); } catch (Throwable t) { label = pkg; }
                addApkItem(pkg, label, ai.sourceDir, 0);
                if (ai.splitSourceDirs != null) {
                    for (int k = 0; k < ai.splitSourceDirs.length; k++) addApkItem(pkg, label, ai.splitSourceDirs[k], k + 1);
                }
            }
            js("window.onAppsAdded&&window.onAppsAdded()");
        } catch (Throwable t) { toast("مش عارف أضيف التطبيقات — جرّب تختارها تاني، ولو فضلت، اقفل التطبيق وافتحه"); }
    }

    private void addApkItem(String pkg, String label, String path, int split) {
        try {
            File f = new File(path);
            if (!f.exists() || !f.canRead()) return;
            String name = split == 0 ? label + ".apk" : label + "." + f.getName();
            String id = pkg + "#" + split + "#" + System.nanoTime();
            server.addItem(id, name, "application/vnd.android.package-archive", f.length(), new FileBlob(f), pkg, split);
        } catch (Throwable ignore) { }
    }

    // أي خطأ في التنزيل لازم يقول للمستخدم يعمل إيه، مش بس إنه فشل.
    private String downloadWhy(Exception e) {
        String m = String.valueOf(e.getMessage());
        if (m.contains("403")) return "الطرف التاني رفض النقل — يمكن الكود اتغير. امسح/اكتب الكود من جديد وجرّب.";
        if (m.contains("404")) return "الملف مش موجود عند الطرف التاني — جرّب يبعته تاني.";
        if (e instanceof java.net.SocketTimeoutException) return "الاتصال قطع. قرّب الجهازين من بعض وخلي الشاشة مفتوحة، ودوس «نزّل» تاني — هيكمّل من مكانه.";
        if (e instanceof java.net.UnknownHostException || e instanceof java.net.ConnectException)
            return "مش لاقي الجهاز التاني. اتأكد إنكم على نفس الواي فاي، وإن التطبيق مفتوح عنده، وجرّب تاني.";
        if (m.contains("النقل ناقص")) return "النقل وقف قبل ما يخلص. دوس «نزّل» تاني — هيكمّل من مكانه مش من الأول.";
        return "النقل وقف (" + m + "). دوس «نزّل» تاني — هيكمّل من مكانه.";
    }

    private void installApks(String json) {
        if (installing) { toast("في تثبيت شغال دلوقتي — استنى لما يخلص وبعدين دوس تاني"); return; }
        installing = true;
        installIsApp = true;
        try {
            JSONArray arr = new JSONArray(json);
            java.util.List<File> files = new java.util.ArrayList<File>();
            java.util.List<ApkInfo> infos = new java.util.ArrayList<ApkInfo>();
            String pkg = null;
            boolean hasBase = false;
            for (int i = 0; i < arr.length(); i++) {
                File f = new File(arr.getString(i));
                if (!f.exists() || !f.canRead()) continue;
                ApkInfo info = ApkInfo.read(f);
                if (info == null || info.pkg == null || info.pkg.length() == 0) {
                    toast("في ملف مش تطبيق سليم — اتشال من التثبيت");
                    continue;
                }
                if (pkg == null) pkg = info.pkg;
                else if (!pkg.equals(info.pkg)) {
                    installing = false; installIsApp = false;
                    toast("الملفات دي مش تطبيق واحد (" + pkg + " و" + info.pkg + ")");
                    js("window.onInstalled&&window.onInstalled(false,'الملفات مش تطبيق واحد')");
                    return;
                }
                if (info.isBase()) hasBase = true;
                files.add(f); infos.add(info);
            }
            if (files.isEmpty()) { installing = false; installIsApp = false; toast("مفيش ملف جاهز للتثبيت — نزّل التطبيق الأول وبعدين دوس ثبّت"); return; }
            if (!hasBase) {
                installing = false; installIsApp = false;
                toast("الجزء الأساسي من التطبيق مش موجود — نزّل باقي الأجزاء الأول");
                js("window.onInstalled&&window.onInstalled(false,'الجزء الأساسي مش موجود')");
                return;
            }
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            int id = pi.createSession(sp);
            PackageInstaller.Session ses = pi.openSession(id);
            int added = 0;
            for (int i = 0; i < files.size(); i++) {
                File f = files.get(i);
                ApkInfo info = infos.get(i);
                String entry = info.isBase() ? "base.apk" : ("split_" + (info.split.length() == 0 ? String.valueOf(i) : info.split) + ".apk");
                java.io.OutputStream os = ses.openWrite(entry, 0, f.length());
                FileInputStream fis = new FileInputStream(f);
                byte[] buf = new byte[131072];
                int n;
                while ((n = fis.read(buf)) > 0) os.write(buf, 0, n);
                fis.close();
                ses.fsync(os);
                os.close();
                added++;
            }
            if (added == 0) { ses.abandon(); installing = false; installIsApp = false; toast("مفيش ملف جاهز للتثبيت — نزّل التطبيق الأول وبعدين دوس ثبّت"); return; }
            Intent r = new Intent(ACTION_INSTALL).setPackage(getPackageName());
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pend = PendingIntent.getBroadcast(this, id, r, flags);
            ses.commit(pend.getIntentSender());
            jsUpdate("install", 0, "لو ظهرتلك شاشة تثبيت، دوس «تثبيت».");
        } catch (Throwable t) {
            installing = false;
            if (installIsApp) {
                installIsApp = false;
                // A self-update that the session route refused still gets a shot through the system installer.
                File up = new File(getCacheDir(), "update.apk");
                if (up.exists()) {
                    try {
                        Uri u2 = ApkProvider.uriFor(up);
                        Intent i2 = new Intent(Build.VERSION.SDK_INT < 29
                                ? Intent.ACTION_INSTALL_PACKAGE : Intent.ACTION_VIEW);
                        i2.setDataAndType(u2, "application/vnd.android.package-archive");
                        i2.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        grantUriPermission("com.android.packageinstaller", u2, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        grantUriPermission("com.google.android.packageinstaller", u2, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(i2);
                        jsUpdate("install", 0, "فتحتلك شاشة التثبيت. دوس «تثبيت».");
                        return;
                    } catch (Throwable ignore) { }
                }
                toast("التثبيت ما تمش (" + String.valueOf(t.getMessage()) + ") — جرّب تنزّل الأجزاء تاني، ولو فضلت، امسح النسخة القديمة من الإعدادات");
                js("window.onInstalled&&window.onInstalled(false,'" + esc(String.valueOf(t.getMessage())) + "')");
                return;
            }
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

    /** Open a received file with the app that handles its type. */
    /** يفتح ملف مستلم كـUri — من التنزيلات أو من مجلد Wassalha. */
    /** ملف مستلم على القرص (تنزيلات/Wassalha) — بيتشغّل جوّه التطبيق. */
    private File receivedFile(String name) {
        try {
            if (name == null || name.length() == 0 || name.contains("/") || name.contains("..")) return null;
            File dir = new File(Environment.getExternalStoragePublicDirectory(
                    Environment.DIRECTORY_DOWNLOADS), "Wassalha");
            File f = new File(dir, name);
            if (f.exists()) return f;
        } catch (Throwable ignore) { }
        return null;
    }

    private Uri receivedUri(String name) {
        try {
            Uri base = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            android.database.Cursor c = getContentResolver().query(base,
                    new String[]{MediaStore.MediaColumns._ID},
                    MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?",
                    new String[]{name, "Download/Wassalha%"}, null);
            if (c != null) {
                try { if (c.moveToFirst()) return android.content.ContentUris.withAppendedId(base, c.getLong(0)); }
                finally { c.close(); }
            }
        } catch (Throwable ignore) { }
        try {
            File f = new File(new File(Environment.getExternalStoragePublicDirectory(
                    Environment.DIRECTORY_DOWNLOADS), "Wassalha"), name);
            if (f.exists()) return ApkProvider.uriFor(f);
        } catch (Throwable ignore) { }
        return null;
    }

    /** معاينة PDF بمحرك النظام: صفحة واحدة JPEG بترجع base64. */
    private String pdfPage(String name, int page, int widthPx) {
        android.os.ParcelFileDescriptor fd = null;
        android.graphics.pdf.PdfRenderer r = null;
        try {
            Uri u = receivedUri(name);
            if (u == null) return "{\"error\":\"الملف مش موجود في التنزيلات\"}";
            fd = getContentResolver().openFileDescriptor(u, "r");
            if (fd == null) return "{\"error\":\"مش قادر أفتح الملف\"}";
            r = new android.graphics.pdf.PdfRenderer(fd);
            int n = r.getPageCount();
            if (n <= 0) return "{\"error\":\"الملف مش PDF سليم\"}";
            int p = Math.max(0, Math.min(page, n - 1));
            android.graphics.pdf.PdfRenderer.Page pg = r.openPage(p);
            try {
                int w = Math.max(240, Math.min(widthPx <= 0 ? 1080 : widthPx, 1600));
                int h = (int) ((long) w * pg.getHeight() / Math.max(1, pg.getWidth()));
                android.graphics.Bitmap bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888);
                bmp.eraseColor(android.graphics.Color.WHITE);
                pg.render(bmp, null, null, android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 82, bo);
                bmp.recycle();
                String b64 = android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP);
                return "{\"page\":" + p + ",\"pages\":" + n + ",\"img\":\"data:image/jpeg;base64," + b64 + "\"}";
            } finally { pg.close(); }
        } catch (Throwable t) {
            return "{\"error\":\"معاينة الـPDF مش متاحة على الجهاز ده\"}";
        } finally {
            try { if (r != null) r.close(); } catch (Throwable ignore) { }
            try { if (fd != null) fd.close(); } catch (Throwable ignore) { }
        }
    }

    /** محتوى ملف مستلم base64 — عشان معاينة Word وExcel تحصل جوّه الواجهة. */
    private String readReceivedB64(String name) {
        try {
            Uri u = receivedUri(name);
            if (u == null) return "";
            InputStream in = getContentResolver().openInputStream(u);
            if (in == null) return "";
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] b = new byte[65536];
            int n;
            while ((n = in.read(b)) > 0) bo.write(b, 0, n);
            in.close();
            return android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP);
        } catch (Throwable t) { return ""; }
    }

    private void openReceived(String name) {
        if (name == null || name.length() == 0) { toast("مفيش ملف بالاسم ده"); return; }
        try {
            Uri u = null;
            Uri base = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            android.database.Cursor c = getContentResolver().query(base,
                    new String[]{MediaStore.MediaColumns._ID},
                    MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?",
                    new String[]{name, "Download/Wassalha%"}, null);
            if (c != null) {
                try { if (c.moveToFirst()) u = android.content.ContentUris.withAppendedId(base, c.getLong(0)); }
                finally { c.close(); }
            }
            if (u == null) {
                File f = new File(new File(Environment.getExternalStoragePublicDirectory(
                        Environment.DIRECTORY_DOWNLOADS), "Wassalha"), name);
                if (f.exists()) u = ApkProvider.uriFor(f);
            }
            if (u == null) { toast("الملف مش موجود — يمكن اتمسح من التنزيلات"); return; }
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, mimeOf(name));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Throwable t) {
            toast("مفيش تطبيق بيفتح النوع ده على الجهاز");
        }
    }

    /** How many photos / videos / songs are on the phone, for the picker tabs. */
    private String mediaCounts() {
        int img = 0, vid = 0, aud = 0;
        try { img = countMedia(MediaStore.Images.Media.EXTERNAL_CONTENT_URI); } catch (Throwable ignore) { }
        try { vid = countMedia(MediaStore.Video.Media.EXTERNAL_CONTENT_URI); } catch (Throwable ignore) { }
        try { aud = countMedia(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI); } catch (Throwable ignore) { }
        return "{\"image\":" + img + ",\"video\":" + vid + ",\"audio\":" + aud + "}";
    }

    private int countMedia(Uri base) {
        int n = 0;
        try {
            android.database.Cursor c = getContentResolver().query(base, new String[]{"_id"}, null, null, null);
            if (c != null) { try { n = c.getCount(); } finally { c.close(); } }
        } catch (Throwable ignore) { }
        return n;
    }

    private class FileBlob implements Server.Blob {
        private final File f;
        FileBlob(File f) { this.f = f; }
        public long length() { return f.length(); }
        public InputStream open() throws IOException { return new FileInputStream(f); }
        public InputStream openAt(long off) throws IOException {
            FileInputStream in = new FileInputStream(f);
            try { in.getChannel().position(off); } catch (Throwable ignore) { }
            return in;
        }
    }

    /** شريط الحالة وشريط التنقل بلون خلفية الشاشة، والأيقونات بلون مقروء فوقه. */
    private void applyBars(String hex, boolean darkIcons) {
        try {
            int col = android.graphics.Color.parseColor(hex);
            getWindow().setStatusBarColor(col);
            getWindow().setNavigationBarColor(col);
            if (web != null) web.setBackgroundColor(col);
            if (rootBox != null) rootBox.setBackgroundColor(col);
            Ads.barBg = col;
            if (ads != null) ads.setBarBg(col);
            android.view.View dv = getWindow().getDecorView();
            int f = dv.getSystemUiVisibility();
            if (Build.VERSION.SDK_INT >= 23) {
                f = darkIcons ? (f | android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR)
                              : (f & ~android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
            }
            if (Build.VERSION.SDK_INT >= 26) {
                f = darkIcons ? (f | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR)
                              : (f & ~android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            }
            dv.setSystemUiVisibility(f);
        } catch (Throwable ignore) { }
    }

    // ---------------- app lock (fingerprint / face, PIN fallback) ----------------
    private static final int REQ_LOCK = 103;

    private static String sha256(String s) {
        try {
            java.security.MessageDigest d = java.security.MessageDigest.getInstance("SHA-256");
            byte[] out = d.digest(("wassalha-lock:" + s).getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < out.length; i++) sb.append(String.format("%02x", out[i]));
            return sb.toString();
        } catch (Throwable t) { return ""; }
    }

    private boolean lockOn() {
        try { return getSharedPreferences("nawelni", MODE_PRIVATE).getBoolean("lock", false); } catch (Throwable t) { return false; }
    }

    private void bioPromptNow() {
        try {
            if (Build.VERSION.SDK_INT >= 28) {
                android.hardware.biometrics.BiometricPrompt bp = new android.hardware.biometrics.BiometricPrompt.Builder(this)
                        .setTitle("افتح ناولني")
                        .setSubtitle("بصمة أو وش")
                        .setNegativeButton("استخدم الـPIN", getMainExecutor(), new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) {
                                js("window.onBio&&window.onBio(false)");
                            }
                        })
                        .build();
                bp.authenticate(new android.os.CancellationSignal(), getMainExecutor(),
                        new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                            public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) {
                                js("window.onBio&&window.onBio(true)");
                            }
                            public void onAuthenticationError(int code, CharSequence msg) {
                                js("window.onBio&&window.onBio(false)");
                            }
                        });
                return;
            }
            if (Build.VERSION.SDK_INT >= 23) {
                android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                if (km != null && km.isDeviceSecure()) {
                    Intent i = km.createConfirmDeviceCredentialIntent("افتح ناولني", "اكتب PIN الموبايل");
                    if (i != null) { startActivityForResult(i, REQ_LOCK); return; }
                }
            }
            js("window.onBio&&window.onBio(false)");
        } catch (Throwable t) {
            js("window.onBio&&window.onBio(false)");
        }
    }

    public class Bridge {
        @JavascriptInterface
        public String info() {
            String ip = bestIp();
            String ver = "";
            try { ver = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Throwable ignore) { }
            String fp = server == null ? "" : Server.fp(deviceKeys().publicKey());
            return "{\"device\":\"" + esc(server.device()) + "\",\"ip\":\"" + (ip == null ? "" : ip)
                 + "\",\"port\":" + server.port() + ",\"token\":\"" + server.token() + "\",\"native\":true"
                 + ",\"fp\":\"" + fp + "\""
                 + ",\"versionName\":\"" + esc(ver) + "\"}";
        }

        @JavascriptInterface
        public void pickFiles() { runOnUiThread(new Runnable() { public void run() { openPicker(); } }); }

        @JavascriptInterface
        public void pickFilesOf(final String mime) { runOnUiThread(new Runnable() { public void run() { openPicker(mime); } }); }

        @JavascriptInterface
        public void removeFile(String id) { server.removeItem(id); }

        @JavascriptInterface
        public void clearFiles() { server.clearItems(); }

        @JavascriptInterface
        public void saveFile(String base, String token, String id, String name, long size) {
            download(base, token, id, name, size, null);
        }

        @JavascriptInterface
        public void saveFileC(String base, String token, String id, String name, long size, String cid) {
            download(base, token, id, name, size, cid);
        }

        @JavascriptInterface
        public void askCamera() {
            runOnUiThread(new Runnable() {
                public void run() {
                    if (Build.VERSION.SDK_INT < 23) return;
                    if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAM);
                    }
                }
            });
        }

        @JavascriptInterface
        public void installUpdate(String url) { MainActivity.this.installUpdate(url, ""); }

        @JavascriptInterface
        public void installUpdate2(String urls, String md5) { MainActivity.this.installUpdate(urls, md5); }

        /** زرار «ثبّت» في شاشة التحديث: يثبّت الملف اللي نزل خلاص. */
        @JavascriptInterface
        public void installReady() { MainActivity.this.installReady(); }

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
        }

        @JavascriptInterface
        public void setVisible(boolean v) { if (server != null) server.setVisible(v); }

        @JavascriptInterface
        public void discover() { MainActivity.this.discover(); }

        @JavascriptInterface
        public String listApps() { return appListJson(); }

        /** تشخيص بسيط: كام تطبيق الموبايل سمح لناولني يشوفه. بيظهر في الشاشة لو القايمة فاضية. */
        @JavascriptInterface
        public String appsDiag() { return appsDiag; }

        @JavascriptInterface
        public void listAppsAsync() { MainActivity.this.listAppsAsync(); }

        @JavascriptInterface
        public void addApps(String json) { MainActivity.this.addApps(json); }

        @JavascriptInterface
        public void openFile(String name) { MainActivity.this.openReceived(name); }

        @JavascriptInterface
        public String pdfPreview(String name, int page, int width) { return pdfPage(name, page, width); }

        @JavascriptInterface
        public String readFileB64(String name) { return readReceivedB64(name); }

        @JavascriptInterface
        public String mediaCounts() { return MainActivity.this.mediaCounts(); }

        @JavascriptInterface
        public void installApks(final String json) {
            // A received .apk is an app, not a document: say so before anything gets installed.
            final String[] label = new String[]{"ملف تطبيق (APK)"};
            try {
                org.json.JSONArray arr = new org.json.JSONArray(json);
                if (arr.length() > 0) {
                    File f = new File(arr.getString(0));
                    if (f.exists()) label[0] = f.getName() + "\n" + (f.length() / 1024) + " ك.ب";
                }
            } catch (Throwable ignore) { }
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        new android.app.AlertDialog.Builder(MainActivity.this)
                                .setTitle("تثبيت تطبيق")
                                .setMessage("ده ملف تطبيق (APK) — هيتثبّت على الجهاز بعد ما توافق.\n\n" + label[0])
                                .setPositiveButton("ثبّت", new android.content.DialogInterface.OnClickListener() {
                                    public void onClick(android.content.DialogInterface d, int w) { MainActivity.this.installApks(json); }
                                })
                                .setNegativeButton("إلغاء", null)
                                .show();
                    } catch (Throwable t) { MainActivity.this.installApks(json); }
                }
            });
        }

        @JavascriptInterface
        public void toast(String m) { MainActivity.this.toast(m); }

        @JavascriptInterface
        public String uploadUrl() {
            try {
                String ip = bestIp();
                if (ip == null || server == null) return "";
                return "http://" + ip + ":" + server.port() + "/api/send?t=" + server.token()
                        + "&pin=" + server.pin() + "&fp=" + Server.fp(deviceKeys().publicKey())
                        + "&from=" + URLEncoder.encode(deviceName(), "UTF-8");
            } catch (Throwable t) { return ""; }
        }

        @JavascriptInterface
        public void sendTo(final String url) { MainActivity.this.sendTo(url); }

        @JavascriptInterface
        public void sendToMany(String urlsJson) { MainActivity.this.sendToMany(urlsJson); }

        @JavascriptInterface
        public int takeShared() { int n = sharedPending; sharedPending = 0; return n; }

        @JavascriptInterface
        public String resend(final String name, final String peer) {
            try { return MainActivity.this.resend(name, peer); } catch (Throwable t) { return "missing"; }
        }

        @JavascriptInterface
        public void copyText(final String text) {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                        cm.setPrimaryClip(android.content.ClipData.newPlainText("ناولني", text == null ? "" : text));
                        toast("اتنسخ ✓");
                    } catch (Throwable t) { toast("مش قادر أنسخ — اختار النص بإيدك وانسخه"); }
                }
            });
        }

        @JavascriptInterface
        public void shareApp() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
                        i.setType("text/plain");
                        i.putExtra(android.content.Intent.EXTRA_TEXT,
                                "ناولني — نقل ملفات من موبايل لموبايل على نفس الواي فاي، من غير نت:\n"
                                        + "https://cdn.jsdelivr.net/gh/eldoctara-lab/elshalla@main/wassalha/Wassalha.apk");
                        startActivity(android.content.Intent.createChooser(i, "ابعتها لصاحبك"));
                    } catch (Throwable t) { toast("مفيش تطبيق يبعت — انسخ اللينك من الإعدادات"); }
                }
            });
        }

        @JavascriptInterface
        public void startHotspot() { MainActivity.this.startHotspot(); }

        @JavascriptInterface
        public void stopHotspot() { MainActivity.this.stopHotspot(); }

        @JavascriptInterface
        public String hotspotState() {
            String ip = hotspot == null ? "" : bestIp();
            return "{\"on\":" + (hotspot != null) + ",\"ssid\":\"" + esc(hsSsid)
                 + "\",\"pass\":\"" + esc(hsPass) + "\",\"ip\":\"" + esc(ip == null ? "" : ip)
                 + "\",\"supported\":" + (Build.VERSION.SDK_INT >= 26) + "}";
        }

        @JavascriptInterface
        public void openAppSettings() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    i.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } catch (Throwable ignore) { }
            }});
        }

        @JavascriptInterface
        public void openWifiSettings() {
            runOnUiThread(new Runnable() { public void run() {
                try { startActivity(new Intent(android.provider.Settings.ACTION_WIFI_SETTINGS)); } catch (Throwable ignore) { }
            }});
        }

        @JavascriptInterface
        public String pin() { return server == null ? "" : server.pin(); }

        @JavascriptInterface
        public String readClipboard() {
            try {
                android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                CharSequence t = cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0
                        ? cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this) : null;
                return t == null ? "" : t.toString();
            } catch (Throwable t) { return ""; }
        }

        @JavascriptInterface
        public void addClipboardText() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                        CharSequence t = cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0
                                ? cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this) : null;
                        if (t != null && t.length() > 0) addSharedText(t.toString());
                    } catch (Throwable ignore) { }
                }
            });
        }

        @JavascriptInterface
        public String incoming() { return server == null ? "[]" : server.incoming(); }

        @JavascriptInterface
        public void pauseSend(boolean on) {
            sendPaused = on;
            js("window.onPauseState&&window.onPauseState(" + (on ? "true" : "false") + ")");
        }

        @JavascriptInterface
        public void cancelSend() {
            sendCancelled = true;
            try { if (offerCon != null) offerCon.disconnect(); } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public void p2pSend(String url, String oid) {
            presetOid = (oid == null || oid.length() == 0) ? null : oid;
            sendTo(url);
        }

        @JavascriptInterface
        public boolean p2pSupported() { return p2p != null && p2p.available(); }

        @JavascriptInterface
        public void p2pDiscover() {
            if (p2p == null) return;
            final String need = Build.VERSION.SDK_INT >= 33
                    ? "android.permission.NEARBY_WIFI_DEVICES" : Manifest.permission.ACCESS_FINE_LOCATION;
            if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(need) != PackageManager.PERMISSION_GRANTED) {
                p2pPendingDiscover = true;
                requestPermissions(new String[]{need}, REQ_P2P);
                return;
            }
            runOnUiThread(new Runnable() { public void run() { p2p.discover(); } });
        }

        @JavascriptInterface
        public void p2pConnect(String addr) {
            if (p2p == null || addr == null) return;
            final String a = addr;
            runOnUiThread(new Runnable() { public void run() { p2p.connect(a); } });
        }

        @JavascriptInterface
        public void p2pStop() {
            if (p2p == null) return;
            runOnUiThread(new Runnable() { public void run() { p2p.stop(); } });
        }

        /** عنوان Wi-Fi Direct بتاعنا — بيتحط في الكود عشان الطرف التاني يتصل على طول. */
        @JavascriptInterface
        public String p2pSelf() {
            if (p2p == null) return "";
            try { return p2p.selfAddr(); } catch (Throwable t) { return ""; }
        }

        /** الانضمام لشبكة الطرف التاني من الكود — النظام بيسأل تأكيد واحد بس. */
        @JavascriptInterface
        public void joinHotspot(String ssid, String pass) {
            final String s1 = ssid == null ? "" : ssid;
            final String p1 = pass == null ? "" : pass;
            final String need = Build.VERSION.SDK_INT >= 33
                    ? "android.permission.NEARBY_WIFI_DEVICES" : Manifest.permission.ACCESS_FINE_LOCATION;
            if (Build.VERSION.SDK_INT >= 23 && Build.VERSION.SDK_INT < 33
                    && checkSelfPermission(need) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{need}, REQ_P2P);
                js("window.onJoin&&window.onJoin(false,'لازم إذن الشبكة — اقبله وامسح الكود تاني')");
                return;
            }
            if (join == null) { js("window.onJoin&&window.onJoin(false,'مش متاح')"); return; }
            join.join(s1, p1);
        }

        @JavascriptInterface
        public void leaveHotspot() {
            if (join != null) join.leave();
        }

        @JavascriptInterface
        public void openWifiPanel() {
            if (join != null) { join.openPanel(); return; }
            runOnUiThread(new Runnable() { public void run() {
                try { startActivity(new Intent(android.provider.Settings.ACTION_WIFI_SETTINGS)); } catch (Throwable ignore) { }
            }});
        }

        @JavascriptInterface
        public String offers() { return server == null ? "[]" : server.offersJson(); }

        @JavascriptInterface
        public boolean decideOffer(String id, boolean ok) { return server != null && server.decideOffer(id, ok); }

        @JavascriptInterface
        public void pickFolder() { runOnUiThread(new Runnable() { public void run() { openTree(); } }); }

        @JavascriptInterface
        public String listMedia(String kind) { return MainActivity.this.mediaList(kind, 0, 60); }

        @JavascriptInterface
        public String mediaPage(String kind, int offset, int limit) { return MainActivity.this.mediaList(kind, offset, limit); }

        @JavascriptInterface
        public void mediaPageAsync(final String kind, final int offset, final int limit) {
            new Thread(new Runnable() { public void run() {
                final String json = MainActivity.this.mediaList(kind, offset, limit);
                runOnUiThread(new Runnable() { public void run() {
                    try {
                        if (web != null) web.evaluateJavascript("window.onMediaPage&&window.onMediaPage('"
                                + esc(kind) + "'," + offset + "," + json + ")", null);
                    } catch (Throwable ignore) { }
                }});
            }}, "media-page").start();
        }

        @JavascriptInterface
        public void askMediaPermission(String kind) { MainActivity.this.requestMediaPermission(kind); }

        @JavascriptInterface
        public String getProfile() {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            String name = sp.getString("uname", "");
            String photo = sp.getString("uphoto", "");
            return "{\"name\":\"" + esc(name) + "\",\"photo\":\"" + photo + "\",\"device\":\"" + esc(deviceName()) + "\"}";
        }

        @JavascriptInterface
        public void setProfile(String name, String device) {
            try {
                android.content.SharedPreferences.Editor e = getSharedPreferences("nawelni", MODE_PRIVATE).edit();
                if (name != null) e.putString("uname", name);
                if (device != null && device.length() > 0) e.putString("dname", device);
                e.apply();
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public void pickProfilePhoto() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.setType("image/*");
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(i, REQ_PHOTO);
                } catch (Throwable ignore) { }
            }});
        }

        @JavascriptInterface
        public String trustedDevices() {
            StringBuilder sb = new StringBuilder("[");
            try {
                android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
                java.util.Set<String> set = sp.getStringSet("trusted", new java.util.HashSet<String>());
                boolean first = true;
                for (String d : set) {
                    if (!first) sb.append(',');
                    first = false;
                    sb.append("{\"dev\":\"").append(esc(d)).append("\",\"name\":\"")
                      .append(esc(sp.getString("dname_" + d, ""))).append("\"}");
                }
            } catch (Throwable ignore) { }
            return sb.append("]").toString();
        }

        @JavascriptInterface
        public void forgetDevice(String dev) {
            try {
                android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
                java.util.Set<String> set = new java.util.HashSet<String>(sp.getStringSet("trusted", new java.util.HashSet<String>()));
                set.remove(dev);
                sp.edit().putStringSet("trusted", set).remove("k_" + dev).remove("dname_" + dev).apply();
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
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

        @JavascriptInterface
        public void removeApp(String pkg) {
            if (server == null || pkg == null) return;
            java.util.List<Server.Item> items = server.itemsCopy();
            for (Server.Item it : items) {
                if (pkg.equals(it.pkg)) server.removeItem(it.id);
            }
        }

        @JavascriptInterface
        public String getSettings() {
            String ver = "";
            try { ver = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Throwable ignore) { }
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            return "{\"workers\":" + workers()
                 + ",\"limitMBps\":" + sp.getInt("limitMBps", 0)
                 + ",\"chunkMB\":" + chunkMb()
                 + ",\"pinTtl\":" + sp.getInt("pinTtl", 5)
                 + ",\"theme\":\"" + esc(sp.getString("theme", "dark")) + "\""
                 + ",\"fontScale\":\"" + esc(sp.getString("fontScale", "1")) + "\""
                 + ",\"palette\":\"" + esc(sp.getString("palette", "navy")) + "\""
                 + ",\"sound\":" + sp.getBoolean("sound", true)
                 + ",\"notif\":" + sp.getBoolean("notif", true)
                 + ",\"confirmRecv\":" + sp.getBoolean("confirmRecv", true)
                 + ",\"imgq\":\"" + esc(sp.getString("imgq", "75")) + "\""
                 + ",\"lock\":" + sp.getBoolean("lock", false)
                 + ",\"saveDir\":\"" + esc("التنزيلات / Wassalha") + "\""
                 + ",\"version\":\"" + esc(ver) + "\""
                 + ",\"android\":\"" + esc(Build.VERSION.RELEASE == null ? "" : Build.VERSION.RELEASE) + "\"}";
        }

        @JavascriptInterface
        public String bioAvailable() {
            try {
                if (Build.VERSION.SDK_INT >= 28) {
                    return getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_FINGERPRINT)
                            || getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_FACE) ? "1" : "0";
                }
                android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                return (Build.VERSION.SDK_INT >= 23 && km != null && km.isDeviceSecure()) ? "1" : "0";
            } catch (Throwable t) { return "0"; }
        }

        @JavascriptInterface
        public void bioPrompt() { runOnUiThread(new Runnable() { public void run() { bioPromptNow(); } }); }

        @JavascriptInterface
        public void setLockPin(String pin) {
            try {
                getSharedPreferences("nawelni", MODE_PRIVATE).edit().putString("lockpin", sha256(pin)).apply();
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public String hasLockPin() {
            try {
                String h = getSharedPreferences("nawelni", MODE_PRIVATE).getString("lockpin", "");
                return h != null && h.length() > 0 ? "1" : "0";
            } catch (Throwable t) { return "0"; }
        }

        @JavascriptInterface
        public String checkLockPin(String pin) {
            try {
                String h = getSharedPreferences("nawelni", MODE_PRIVATE).getString("lockpin", "");
                return h != null && h.length() > 0 && h.equals(sha256(pin)) ? "1" : "0";
            } catch (Throwable t) { return "0"; }
        }

        @JavascriptInterface
        public void setBars(final String hex, final boolean darkIcons) {
            runOnUiThread(new Runnable() { public void run() { applyBars(hex, darkIcons); } });
        }

        @JavascriptInterface
        public void setSetting(String key, String value) {
            try {
                android.content.SharedPreferences.Editor e = getSharedPreferences("nawelni", MODE_PRIVATE).edit();
                if ("workers".equals(key)) e.putInt("workers", Integer.parseInt(value));
                else if ("limitMBps".equals(key)) e.putInt("limitMBps", Integer.parseInt(value));
                else if ("notif".equals(key)) e.putBoolean("notif", "1".equals(value) || "true".equals(value));
                else if ("sound".equals(key)) e.putBoolean("sound", "1".equals(value) || "true".equals(value));
                else if ("theme".equals(key)) e.putString("theme", value);
                else if ("fontScale".equals(key)) e.putString("fontScale", value);
                else if ("palette".equals(key)) e.putString("palette", value);
                else if ("imgq".equals(key)) e.putString("imgq", value);
                else if ("lock".equals(key)) e.putBoolean("lock", "1".equals(value) || "true".equals(value));
                else if ("confirmRecv".equals(key)) {
                    boolean on = "1".equals(value) || "true".equals(value);
                    e.putBoolean("confirmRecv", on);
                    if (server != null) server.setConfirmRecv(on);
                }
                e.apply();
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public String clearTemp() {
            long freed = 0;
            try {
                File[] fs = getCacheDir().listFiles();
                if (fs != null) for (File f : fs) { long n = f.length(); if (f.delete()) freed += n; }
                File inbox = new File(getFilesDir(), "inbox");
                File[] parts = inbox.listFiles();
                if (parts != null) for (File f : parts) { long n = f.length(); if (f.delete()) freed += n; }
            } catch (Throwable ignore) { }
            return String.valueOf(freed);
        }

        @JavascriptInterface
        public void checkUpdateNow() { checkUpdate(true); }

        @JavascriptInterface
        public boolean mediaReady(String kind) { return MainActivity.this.mediaAllowed(kind); }

        @JavascriptInterface
        public void addMedia(String json) { MainActivity.this.addMedia(json); }

        @JavascriptInterface
        public void setAdBar(final boolean on) { if (ads != null) ads.setBarVisible(on); }

        @JavascriptInterface
        public void showInterstitial() { if (ads != null) ads.maybeShowInterstitial(); }

        @JavascriptInterface
        public String adLog() { return ads == null ? "الإعلانات مش متظبطة" : ads.logText(); }

        @JavascriptInterface
        public void showAdLog() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        String txt = adLog();
                        android.widget.TextView tv = new android.widget.TextView(MainActivity.this);
                        tv.setText(txt);
                        tv.setTextSize(11);
                        tv.setTextIsSelectable(true);
                        tv.setPadding(28, 20, 28, 20);
                        android.widget.ScrollView sv = new android.widget.ScrollView(MainActivity.this);
                        sv.addView(tv);
                        new android.app.AlertDialog.Builder(MainActivity.this)
                                .setTitle("سجل الإعلانات")
                                .setView(sv)
                                .setPositiveButton("تمام", null)
                                .show();
                    } catch (Throwable t) { toast("مش قادر أفتح السجل — جرّب تاني بعد ما تقفل التطبيق وتفتحه"); }
                }
            });
        }
    }
}
