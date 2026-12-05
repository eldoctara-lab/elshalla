package com.eldara.elshalla;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import com.startapp.sdk.adsbase.Ad;
import com.startapp.sdk.adsbase.adlisteners.AdEventListener;
import com.startapp.sdk.adsbase.StartAppAd;
import com.startapp.sdk.adsbase.StartAppSDK;
import java.io.File;

public class MainActivity extends Activity {
    static final String START_APP_ID = "211393080";
    WebView web;
    StartAppAd interstitial;
    PermissionRequest pendingMic;
    final Handler ui = new Handler(Looper.getMainLooper());
    UpdateChecker.Info pending;
    File pendingFile;
    long lastAdMs = 0;
    boolean updateAsked = false;
    boolean updateDeclined = false;
    boolean updateDialogUp = false;
    synchronized void logAd(String what) {
        try {
            android.content.SharedPreferences sp = getSharedPreferences("adlog", MODE_PRIVATE);
            String old = sp.getString("log", "");
            String line = new java.text.SimpleDateFormat("MM-dd HH:mm:ss", java.util.Locale.US).format(new java.util.Date()) + "  " + what + "\n";
            String all = old + line;
            if (all.length() > 40000) all = all.substring(all.length() - 30000);
            sp.edit().putString("log", all).apply();
        } catch (Throwable e) {}
    }
    String logNewestFirst() {
        String[] ls = getSharedPreferences("adlog", MODE_PRIVATE).getString("log", "").split("\n");
        StringBuilder b = new StringBuilder();
        for (int i = ls.length - 1; i >= 0; i--) if (ls[i].length() > 0) b.append(ls[i]).append("\n");
        return b.length() == 0 ? "(no ad attempts recorded yet)" : b.toString();
    }
    volatile String realStatus = "not tried";

    final AdEventListener realListener = new AdEventListener() {
        @Override public void onReceiveAd(Ad ad) { realStatus = "loaded"; logAd("StartIO REQUEST RESULT: LOADED (fill ok)"); }
        @Override public void onFailedToReceiveAd(Ad ad) {
            realStatus = "FAILED: " + (ad == null ? "null" : String.valueOf(ad.getErrorMessage()));
            logAd("StartIO REQUEST RESULT: " + realStatus + " | class=" + (ad == null ? "null" : ad.getClass().getName()));
        }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        StartAppSDK.init(this, START_APP_ID, false);
        logAd("launch v" + versionName() + ": StartAppSDK.init done, id=" + START_APP_ID);
        StartAppAd.disableSplash();
        interstitial = new StartAppAd(this);
        interstitial.loadAd(StartAppAd.AdMode.AUTOMATIC, realListener);

        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        final WebViewAssetLoader.AssetsPathHandler ah = new WebViewAssetLoader.AssetsPathHandler(this);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .addPathHandler("/", path -> ah.handle("www/" + (path.isEmpty() ? "index.html" : path)))
            .build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) {}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(() -> {
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        req.grant(req.getResources());
                    } else {
                        pendingMic = req;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 7);
                    }
                });
            }
        });
        web.addJavascriptInterface(new Bridge(), "KarkabaApp");
        web.loadUrl("https://appassets.androidplatform.net/index.html");
        ui.postDelayed(() -> checkForUpdate(false), 2500);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == 7 && pendingMic != null) {
            if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) pendingMic.grant(pendingMic.getResources());
            else pendingMic.deny();
            pendingMic = null;
        }
    }


    // ---- Monetag web vignette test (zone 12411038) in an overlay WebView ----
    WebView monWeb;
    volatile boolean monShown;
    void showMonetag(final boolean report) {
        if (monWeb != null) return;
        monShown = false;
        final boolean[] st = new boolean[]{false, false}; // scriptLoaded, scriptFailed
        final WebView w = new WebView(this) {
            @Override public boolean onTouchEvent(MotionEvent e) { return monShown ? super.onTouchEvent(e) : false; }
        };
        monWeb = w;
        w.setBackgroundColor(0);
        WebSettings ws = w.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        w.addJavascriptInterface(new Object() {
            @JavascriptInterface public void s(int ok) { if (ok == 1) st[0] = true; else st[1] = true; }
        }, "Mon");
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("http") && !u.startsWith("https://eldoctara-lab.github.io/")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) {}
                    return true;
                }
                return false;
            }
        });
        addContentView(w, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        String html = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head><body style='margin:0;background:transparent'>"
            + "<script src='https://n6wxm.com/vignette.min.js' data-zone='12411038' async onload='Mon.s(1)' onerror='Mon.s(0)'></script></body></html>";
        w.loadDataWithBaseURL("https://eldoctara-lab.github.io/elshalla/", html, "text/html", "utf-8", null);
        final String probe = "(function(){var W=innerWidth,H=innerHeight,f=0;var els=document.querySelectorAll('body *');for(var i=0;i<els.length;i++){var e=els[i];if(e.tagName==='SCRIPT')continue;var r=e.getBoundingClientRect();var c=getComputedStyle(e);if(c.display!=='none'&&c.visibility!=='hidden'&&r.width*r.height>W*H*0.25&&(c.position==='fixed'||e.tagName==='IFRAME'))f++;}return f;})()";
        final long start = System.currentTimeMillis();
        final Runnable[] tick = new Runnable[1];
        tick[0] = () -> {
            if (monWeb != w) return;
            final long age = System.currentTimeMillis() - start;
            w.evaluateJavascript(probe, v -> {
                if (monWeb != w) return;
                int n = 0; try { n = Integer.parseInt(v.trim()); } catch (Exception e) {}
                if (n > 0 && !monShown) {
                    monShown = true;
                    logAd("Monetag web vignette: SHOWN"); if (report) Toast.makeText(MainActivity.this, "Monetag web ad: SHOWN", Toast.LENGTH_LONG).show();
                }
                boolean done = (monShown && n == 0) || (!monShown && age > 12000) || age > 90000;
                if (done) {
                    if (!monShown) logAd("Monetag web vignette: NO AD in 12s (script " + (st[0] ? "loaded" : st[1] ? "FAILED to load" : "not loaded") + ")"); if (report && !monShown) Toast.makeText(MainActivity.this, "Monetag web ad: NO AD in 12s (script " + (st[0] ? "loaded" : st[1] ? "FAILED to load" : "not loaded") + ")", Toast.LENGTH_LONG).show();
                    try { ((ViewGroup) w.getParent()).removeView(w); } catch (Exception e) {}
                    w.destroy();
                    monWeb = null;
                } else ui.postDelayed(tick[0], 1000);
            });
        };
        ui.postDelayed(tick[0], 1500);
    }


    // ---- owner-mode diagnostic: full Start.io error + our own probe of the exchange endpoint ----
    AlertDialog diagDialog;
    void showDiagDialog(final String sdkErr, final String adClass) {
        if (diagDialog != null && diagDialog.isShowing()) return;
        new Thread(() -> {
            StringBuilder sb = new StringBuilder();
            sb.append("Time: ").append(new java.util.Date()).append("\n");
            sb.append("App: v").append(versionName()).append("\n\n");
            sb.append("AD LOG (newest first):\n").append(sdkErr).append("\n\n");
            sb.append("\n");
            String host = "sdk-exchange.startappservice.com";
            try {
                long t0 = System.currentTimeMillis();
                java.net.InetAddress[] a = java.net.InetAddress.getAllByName(host);
                sb.append("DNS ").append(host).append(": ");
                for (java.net.InetAddress x : a) sb.append(x.getHostAddress()).append(" ");
                sb.append("(").append(System.currentTimeMillis() - t0).append(" ms)\n");
            } catch (Throwable e) { sb.append("DNS FAILED: ").append(e.getClass().getName()).append(": ").append(e.getMessage()).append("\n"); }
            String u = "https://" + host + "/1.5/getads";
            try {
                long t0 = System.currentTimeMillis();
                java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(u).openConnection();
                c.setConnectTimeout(10000); c.setReadTimeout(10000);
                c.setRequestProperty("User-Agent", "Karkaba-Diag");
                int code = c.getResponseCode();
                sb.append("Own GET ").append(u).append("\n  HTTP ").append(code).append(" ").append(c.getResponseMessage()).append(" (").append(System.currentTimeMillis() - t0).append(" ms)\n");
                c.disconnect();
            } catch (Throwable e) {
                sb.append("Own GET ").append(u).append(" FAILED\n");
                for (Throwable t = e; t != null; t = t.getCause()) sb.append("  ").append(t.getClass().getName()).append(": ").append(t.getMessage()).append("\n");
            }
            try {
                android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
                android.net.NetworkInfo ni = cm.getActiveNetworkInfo();
                sb.append("\nNetwork: ").append(ni == null ? "none" : ni.getTypeName() + " " + ni.getDetailedState()).append("\n");
            } catch (Throwable e) {}
            sb.append("Android ").append(Build.VERSION.RELEASE).append(" / SDK ").append(Build.VERSION.SDK_INT).append(" / ").append(Build.MANUFACTURER).append(" ").append(Build.MODEL).append("\n");
            final String text = sb.toString();
            ui.post(() -> {
                if (isFinishing()) return;
                TextView tv = new TextView(MainActivity.this);
                tv.setText(text);
                tv.setTextIsSelectable(true);
                tv.setTextSize(12);
                tv.setPadding(32, 24, 32, 24);
                ScrollView sv = new ScrollView(MainActivity.this);
                sv.addView(tv);
                diagDialog = new AlertDialog.Builder(MainActivity.this).setTitle("Start.io diagnostic").setView(sv).setPositiveButton("OK", null).show();
            });
        }).start();
    }

    /** JS bridge. Called by the game after a finished round. */
    public class Bridge {
        @JavascriptInterface public void interstitial() {
            runOnUiThread(() -> {
                long now = System.currentTimeMillis();
                if (now - lastAdMs < 60000) { logAd("StartIO round-end: SKIPPED (60s gap)"); return; }
                if (interstitial != null && interstitial.isReady()) {
                    logAd("StartIO round-end: READY -> showAd()");
                    lastAdMs = now;
                    interstitial.showAd();
                    interstitial = new StartAppAd(MainActivity.this);
                    interstitial.loadAd(StartAppAd.AdMode.AUTOMATIC, realListener);
                } else if (interstitial != null) {
                    logAd("StartIO round-end: NOT READY, requesting new ad (last=" + realStatus + ")");
                    interstitial.loadAd(StartAppAd.AdMode.AUTOMATIC, realListener);
                }
            });
        }
        @JavascriptInterface public void webAd(boolean report) { runOnUiThread(() -> showMonetag(report)); }
        @JavascriptInterface public void showLog() { runOnUiThread(() -> showDiagDialog(logNewestFirst(), "")); }
        @JavascriptInterface public void diag() {
            runOnUiThread(() -> {
                showMonetag(true);
                final StartAppAd d = new StartAppAd(MainActivity.this);
                Toast.makeText(MainActivity.this, "Start.io real ad: last=" + realStatus + " ready=" + (interstitial != null && interstitial.isReady()), Toast.LENGTH_LONG).show();
                d.loadAd(StartAppAd.AdMode.AUTOMATIC, new AdEventListener() {
                    @Override public void onReceiveAd(Ad ad) {
                        realStatus = "loaded";
                        Toast.makeText(MainActivity.this, "Start.io fresh request: LOADED (fill ok)", Toast.LENGTH_LONG).show();
                    }
                    @Override public void onFailedToReceiveAd(Ad ad) {
                        String m = ad == null ? "null" : String.valueOf(ad.getErrorMessage());
                        realStatus = "FAILED: " + m;
                        showDiagDialog(m, ad == null ? "null" : ad.getClass().getName());
                    }
                });
            });
        }
        @JavascriptInterface public void testAd() {
            runOnUiThread(() -> {
                Toast.makeText(MainActivity.this, "Test ad...", Toast.LENGTH_SHORT).show();
                StartAppSDK.setTestAdsEnabled(true);
                final StartAppAd t = new StartAppAd(MainActivity.this);
                t.loadAd(StartAppAd.AdMode.AUTOMATIC, new AdEventListener() {
                    @Override public void onReceiveAd(Ad ad) {
                        t.showAd();
                        StartAppSDK.setTestAdsEnabled(false);
                    }
                    @Override public void onFailedToReceiveAd(Ad ad) {
                        StartAppSDK.setTestAdsEnabled(false);
                        String m = ad == null ? "null" : String.valueOf(ad.getErrorMessage());
                        Toast.makeText(MainActivity.this, "Test ad failed: " + m, Toast.LENGTH_LONG).show();
                    }
                });
            });
        }
        @JavascriptInterface public String versionName() { return MainActivity.this.versionName(); }
        @JavascriptInterface public void checkUpdate() { runOnUiThread(() -> checkForUpdate(true)); }
        @JavascriptInterface public int versionCode() { return currentVersion(); }
    }

    int currentVersion() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? (int) pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) { return 0; }
    }

    // ---------------- in-app update ----------------
    long lastCheckMs = 0;
    boolean checking = false;

    @Override protected void onResume() {
        super.onResume();
        if (System.currentTimeMillis() - lastCheckMs > 600000 && lastCheckMs != 0) checkForUpdate(false);
    }

    void toast(String m, boolean lng) { Toast.makeText(this, m, lng ? Toast.LENGTH_LONG : Toast.LENGTH_SHORT).show(); }

    String versionName() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
        catch (Exception e) { return "?"; }
    }

    void checkForUpdate(final boolean manual) {
        if (checking) { if (manual) toast("بنشيّك دلوقتي...", false); return; }
        checking = true;
        lastCheckMs = System.currentTimeMillis();
        final int cur = currentVersion();
        ui.post(() -> toast("كركبة نسخة " + cur + " · بنشوف لو فيه تحديث...", false));
        new Thread(() -> {
            try {
                final UpdateChecker.Info info = UpdateChecker.fetchLatestRobust();
                ui.post(() -> {
                    checking = false;
                    if (info.versionCode > cur) { if (manual || (!updateDeclined && !updateDialogUp)) askUpdate(info, cur); }
                    else toast("انت على أحدث نسخة (" + cur + ")", false);
                });
            } catch (final Exception e) {
                ui.post(() -> {
                    checking = false;
                    toast("فحص التحديث فشل: " + e.getMessage(), true);
                });
            }
        }).start();
    }

    void askUpdate(final UpdateChecker.Info info, int cur) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this)
            .setTitle("فيه نسخة جديدة من كركبة: " + info.versionCode)
            .setMessage("انت على نسخة " + cur + ". هنحمّل النسخة " + info.versionCode + " هنا جوه اللعبة وتثبّتها بدوسة واحدة.")
            .setCancelable(true)
            .setPositiveButton("حدّث دلوقتي", (d, w) -> startDownload(info))
            .setNegativeButton("بعدين", (d, w) -> updateDeclined = true)
            .setOnCancelListener(d -> updateDeclined = true)
            .setOnDismissListener(d -> updateDialogUp = false)
            .show();
        updateDialogUp = true;
    }

    void startDownload(final UpdateChecker.Info info) {
        final ProgressDialog pd = new ProgressDialog(this);
        pd.setMessage("بنحمّل التحديث...");
        pd.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        pd.setMax(100); pd.setCancelable(false); pd.show();
        new Thread(() -> {
            try {
                final File f = UpdateChecker.download(info, new File(getCacheDir(), "updates"), (done, total) -> {
                    if (total > 0) ui.post(() -> pd.setProgress((int) (done * 100 / total)));
                });
                PackageInfo pi = getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(), 0);
                if (pi == null || !getPackageName().equals(pi.packageName)) throw new Exception("bad apk");
                ui.post(() -> { pd.dismiss(); pending = info; pendingFile = f; install(); });
            } catch (Exception e) {
                ui.post(() -> {
                    pd.dismiss();
                    new AlertDialog.Builder(MainActivity.this).setMessage("التحديث ما نزلش. افتح اللعبة تاني وجرّب.").setPositiveButton("تمام", null).show();
                });
            }
        }).start();
    }

    void install() {
        if (pendingFile == null || !pendingFile.exists()) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            new AlertDialog.Builder(this)
                .setMessage("اسمح للعبة تثبّت التحديث: فعّل \"السماح من هذا المصدر\" وارجع.")
                .setPositiveButton("فتح الإعدادات", (d, w) -> startActivityForResult(
                    new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())), 9))
                .show();
            return;
        }
        Uri uri = FileProvider.getUriForFile(this, "com.eldara.elshalla.updates", pendingFile);
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(i);
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == 9) install();
    }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
