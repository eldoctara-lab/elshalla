package com.eldara.elshalla;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.Gravity;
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
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.startapp.sdk.ads.banner.Banner;
import com.startapp.sdk.ads.banner.BannerListener;
import com.startapp.sdk.adsbase.Ad;
import com.startapp.sdk.adsbase.adlisteners.AdEventListener;
import com.startapp.sdk.adsbase.StartAppAd;
import com.startapp.sdk.adsbase.StartAppSDK;
import java.io.File;

public class MainActivity extends Activity {
    static final String START_APP_ID = "211393080";
    private static final String ADMOB_INTER = "ca-app-pub-5454930127222527/9080101369";
    private static final String ADSTERRA_SMARTLINK = "https://asiafilm.org/4/6842b2705ee217df549a844f346d682b";

    WebView web;
    LinearLayout gameLayout;
    FrameLayout bannerContainer;
    Banner startBanner;
    boolean bannerReady = false;
    boolean matchActive = false;
    boolean adsReady = false;
    StartAppAd interstitial;
    InterstitialAd admobInterstitial;
    boolean admobLoading = false;
    PermissionRequest pendingMic;
    final Handler ui = new Handler(Looper.getMainLooper());
    UpdateChecker.Info pending;
    File pendingFile;
    long lastAdMs = 0;
    UpdateScreen updateScreen;
    UpdateChecker.Info requiredUpdate;
    boolean updateGateActive = false;
    boolean gameOpened = false;
    boolean webLoaded = false;
    boolean downloadingUpdate = false;
    WebView smartlinkWebView;
    boolean smartlinkOpen = false;
    View splashView;
    boolean launchDecided = false;
    static final long SPLASH_MAX_MS = 3500;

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

    private void loadAdMobInter() {
        if (admobLoading || admobInterstitial != null) return;
        admobLoading = true;
        try {
            InterstitialAd.load(this, ADMOB_INTER, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
                @Override public void onAdLoaded(InterstitialAd ad) {
                    admobLoading = false;
                    admobInterstitial = ad;
                    logAd("AdMob interstitial loaded");
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    admobLoading = false;
                    admobInterstitial = null;
                    logAd("AdMob interstitial load failed: code=" + error.getCode());
                }
            });
        } catch (Throwable t) {
            admobLoading = false;
            logAd("AdMob interstitial load threw: " + t);
        }
    }

    private void showAdMobInter(InterstitialAd ad) {
        try {
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() {
                    admobInterstitial = null;
                    logAd("AdMob interstitial dismissed");
                    loadAdMobInter();
                }
                @Override public void onAdFailedToShowFullScreenContent(AdError error) {
                    admobInterstitial = null;
                    logAd("AdMob interstitial show failed: code=" + error.getCode());
                    loadAdMobInter();
                }
            });
            ad.show(MainActivity.this);
        } catch (Throwable t) {
            admobInterstitial = null;
            logAd("AdMob interstitial show threw: " + t);
        }
    }

    /** Ads are started only after the game is already on screen, and can never stop it. */
    void initAds() {
        try {
            StartAppSDK.setTestAdsEnabled(BuildConfig.DEBUG);
            StartAppSDK.init(this, START_APP_ID, false);
            logAd("launch v" + versionName() + ": StartAppSDK.init done, id=" + START_APP_ID);
            StartAppAd.disableSplash();
            interstitial = new StartAppAd(this);
            interstitial.loadAd(StartAppAd.AdMode.AUTOMATIC, realListener);
            adsReady = true;
            ensureStartAppBanner();
        } catch (Throwable t) {
            adsReady = false;
            logAd("StartApp init failed (game keeps running): " + t);
        }
        try {
            MobileAds.initialize(this, status -> {
                logAd("AdMob SDK initialized");
                loadAdMobInter();
            });
        } catch (Throwable t) {
            logAd("AdMob init failed (game keeps running): " + t);
        }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(0xFF05060F);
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

        gameLayout = new LinearLayout(this);
        gameLayout.setOrientation(LinearLayout.VERTICAL);
        gameLayout.setBackgroundColor(0xFF05060F);
        gameLayout.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        bannerContainer = new FrameLayout(this);
        bannerContainer.setBackgroundColor(0xFF05060F);
        bannerContainer.setVisibility(View.GONE);
        gameLayout.addView(bannerContainer, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        updateScreen = new UpdateScreen(this, currentVersion());
        updateScreen.setRetryClickListener(v -> retryOrCheck());
        updateScreen.setInstallClickListener(v -> install());

        ReminderScheduler.markOpened(this);
        ReminderScheduler.schedule(this);

        // No connection at all: straight into the game, no update check, no waiting.
        // With a connection: a short splash while the check answers (max 3.5s), so the game never
        // appears and then gets covered by the update screen.
        if (hasNetwork()) {
            showSplash();
            ui.postDelayed(() -> {
                if (!launchDecided) {
                    launchDecided = true;
                    logAd("launch check too slow, opening the game");
                    openGame();
                }
            }, SPLASH_MAX_MS);
            startLaunchCheck();
        } else {
            launchDecided = true;
            openGame();
        }

        // Ads and the notification permission are optional and never block or close the game.
        ui.postDelayed(this::initAds, 1200);
        ui.postDelayed(this::askNotificationPermission, 2500);
    }

    /** Android 13+ needs the user to allow notifications; asked once, after the game is already open. */
    void askNotificationPermission() {
        try {
            if (Build.VERSION.SDK_INT < 33) return;
            if (ReminderNotifier.allowed(this)) return;
            if (getSharedPreferences("karkaba_reminders", MODE_PRIVATE).getBoolean("asked", false)) return;
            getSharedPreferences("karkaba_reminders", MODE_PRIVATE).edit().putBoolean("asked", true).apply();
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 8);
        } catch (Throwable t) {}
    }

    /** True when the phone actually has a network to try the update check on. */
    boolean hasNetwork() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            if (Build.VERSION.SDK_INT >= 23) {
                Network n = cm.getActiveNetwork();
                if (n == null) return false;
                NetworkCapabilities caps = cm.getNetworkCapabilities(n);
                return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
            }
            NetworkInfo info = cm.getActiveNetworkInfo();
            return info != null && info.isConnected();
        } catch (Throwable t) {
            return true;
        }
    }

    /** Short splash in the game's colours while the launch update check runs. */
    void showSplash() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(0xFF05060F);
        try {
            java.io.InputStream in = getAssets().open("www/assets/images/karkaba-logo-user.png");
            android.graphics.Bitmap bmp = android.graphics.BitmapFactory.decodeStream(in);
            in.close();
            if (bmp != null) {
                ImageView iv = new ImageView(this);
                iv.setImageBitmap(bmp);
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(140), dp(140));
                lp.bottomMargin = dp(28);
                box.addView(iv, lp);
            }
        } catch (Throwable t) {}
        ProgressBar pb = new ProgressBar(this);
        box.addView(pb, new LinearLayout.LayoutParams(dp(32), dp(32)));
        splashView = box;
        setContentView(box);
    }

    /** The check that decides what the user sees first: the game, or the mandatory update screen. */
    void startLaunchCheck() {
        if (checking) return;
        checking = true;
        lastCheckMs = System.currentTimeMillis();
        final int cur = currentVersion();
        UpdateChecker.useShortTimeouts();
        new Thread(() -> {
            UpdateChecker.Info info = null;
            Exception err = null;
            try { info = UpdateChecker.fetchLatestRobust(); } catch (Exception e) { err = e; }
            final UpdateChecker.Info found = info;
            final Exception failure = err;
            ui.post(() -> {
                checking = false;
                if (launchDecided) return;   // the splash already ran out and the game is open
                launchDecided = true;
                if (failure != null) {
                    logAd("launch update check failed, opening the game: " + failure.getMessage());
                    openGame();
                    return;
                }
                if (found != null && found.versionCode > cur) {
                    requireUpdate(found, cur);
                } else {
                    openGame();
                }
            });
        }).start();
    }

    void openGame() {
        updateGateActive = false;
        gameOpened = true;
        setContentView(gameLayout);
        if (!webLoaded) {
            webLoaded = true;
            web.loadUrl("https://appassets.androidplatform.net/index.html");
        }
        if (adsReady) ensureStartAppBanner();
    }

    void ensureUpdateScreen() {
        if (updateScreen == null) {
            updateScreen = new UpdateScreen(this, currentVersion());
            updateScreen.setRetryClickListener(v -> retryOrCheck());
            updateScreen.setInstallClickListener(v -> install());
        }
    }

    void retryOrCheck() {
        if (pending != null && pendingFile == null) startDownload(pending);
        else checkForUpdate(true);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == 7 && pendingMic != null) {
            if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) pendingMic.grant(pendingMic.getResources());
            else pendingMic.deny();
            pendingMic = null;
        }
    }

    private int dp(float f) {
        return Math.round(f * getResources().getDisplayMetrics().density);
    }

    // ---- Adsterra smartlink overlay, opened from the "شاهد إعلان" button in the game ----
    private void closeSmartlinkOverlay() {
        if (!smartlinkOpen) return;
        smartlinkOpen = false;
        WebView w = smartlinkWebView;
        smartlinkWebView = null;
        if (w != null) {
            try {
                w.stopLoading();
                ViewGroup parent = (ViewGroup) w.getParent();
                if (parent != null) parent.removeView(w);
                w.destroy();
            } catch (Throwable t) {}
        }
        if (gameLayout == null || isFinishing()) return;
        setContentView(gameLayout);
    }

    void showSmartlinkOverlay() {
        if (smartlinkOpen || gameLayout == null || isFinishing()) return;
        smartlinkOpen = true;
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xFF11203E);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);

        LinearLayout bar = new LinearLayout(this);
        bar.setGravity(Gravity.END | Gravity.CENTER_VERTICAL);
        bar.setPadding(dp(8), dp(4), dp(8), dp(4));
        bar.setBackgroundColor(0xFF11203E);
        TextView close = new TextView(this);
        close.setText("×");
        close.setTextSize(28);
        close.setTextColor(0xFFFFFFFF);
        close.setGravity(Gravity.CENTER);
        close.setContentDescription("إغلاق الإعلان");
        close.setClickable(true);
        close.setFocusable(true);
        close.setBackgroundColor(0xFF6C3D45);
        close.setOnClickListener(v -> closeSmartlinkOverlay());
        bar.addView(close, new LinearLayout.LayoutParams(dp(52), dp(48)));
        root.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(56)));

        WebView w = new WebView(this);
        smartlinkWebView = w;
        w.setBackgroundColor(0xFF11203E);
        WebSettings ws = w.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);
        ws.setJavaScriptCanOpenWindowsAutomatically(false);
        ws.setSupportMultipleWindows(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        w.setWebViewClient(new WebViewClient() {
            private boolean isAllowedUrl(String url) {
                if (url == null) return false;
                return "https".equalsIgnoreCase(Uri.parse(url).getScheme());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !isAllowedUrl(r.getUrl().toString());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !isAllowedUrl(url);
            }
            @Override public void onPageFinished(WebView v, String url) {
                logAd("Adsterra Smartlink WebView loaded");
            }
            @Override public void onReceivedError(WebView v, int code, String desc, String failingUrl) {
                logAd("Adsterra Smartlink WebView error=" + code);
            }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse res) {
                if (r.isForMainFrame()) logAd("Adsterra Smartlink HTTP=" + res.getStatusCode());
            }
        });
        root.addView(w, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(root);
        w.loadUrl(ADSTERRA_SMARTLINK);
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

    private void updateBannerVisibility() {
        if (bannerContainer != null) {
            bannerContainer.setVisibility(bannerReady && !matchActive ? View.VISIBLE : View.GONE);
        }
    }

    private void ensureStartAppBanner() {
        if (startBanner != null || bannerContainer == null || !adsReady) return;
        try {
            startBanner = new Banner(this, new BannerListener() {
                @Override public void onReceiveAd(View view) {
                    runOnUiThread(() -> { bannerReady = true; updateBannerVisibility(); logAd("Start.io banner loaded"); });
                }
                @Override public void onFailedToReceiveAd(View view) {
                    runOnUiThread(() -> { bannerReady = false; updateBannerVisibility(); logAd("Start.io banner failed to load (no fill or network error)"); });
                }
                @Override public void onImpression(View view) { logAd("Start.io banner impression"); }
                @Override public void onClick(View view) { logAd("Start.io banner clicked"); }
            });
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER);
            bannerContainer.addView(startBanner, lp);
            float density = getResources().getDisplayMetrics().density;
            int screenWidthDp = Math.round(getResources().getDisplayMetrics().widthPixels / density);
            startBanner.loadAd(Math.min(screenWidthDp, 320), 50);
        } catch (Throwable t) {
            startBanner = null;
            logAd("Start.io banner threw (ignored): " + t);
        }
    }

    /** JS bridge. Called by the game after a finished round. */
    public class Bridge {
        @JavascriptInterface public void setMatchActive(boolean active) {
            runOnUiThread(() -> { matchActive = active; updateBannerVisibility(); });
        }
        @JavascriptInterface public void openSmartlink() {
            runOnUiThread(MainActivity.this::showSmartlinkOverlay);
        }
        @JavascriptInterface public void interstitial() {
            runOnUiThread(() -> {
                long now = System.currentTimeMillis();
                if (now - lastAdMs < 60000) { logAd("round-end: skipped (60s minimum gap)"); return; }
                if (admobInterstitial != null) {
                    InterstitialAd ready = admobInterstitial;
                    admobInterstitial = null;
                    lastAdMs = now;
                    logAd("round-end: showing one AdMob interstitial");
                    showAdMobInter(ready);
                } else if (interstitial != null && interstitial.isReady()) {
                    lastAdMs = now;
                    logAd("round-end: AdMob not ready, showing one Start.io fallback");
                    interstitial.showAd();
                    interstitial = new StartAppAd(MainActivity.this);
                    interstitial.loadAd(StartAppAd.AdMode.AUTOMATIC, realListener);
                    loadAdMobInter();
                } else {
                    logAd("round-end: no interstitial ready; requesting ads, not showing later during play");
                    if (interstitial != null) interstitial.loadAd(StartAppAd.AdMode.AUTOMATIC, realListener);
                    loadAdMobInter();
                }
            });
        }
        @JavascriptInterface public void showLog() { runOnUiThread(() -> showDiagDialog(logNewestFirst(), "")); }
        @JavascriptInterface public void diag() {
            runOnUiThread(() -> {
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

    // ---------------- in-app update (always optional) ----------------
    long lastCheckMs = 0;
    boolean checking = false;

    private void stopWebAudio() {
        if (web == null) return;
        web.evaluateJavascript("if(window.Shalla&&window.Shalla.stopAudio){window.Shalla.stopAudio();}", null);
    }

    @Override protected void onPause() {
        stopWebAudio();
        super.onPause();
    }

    @Override protected void onStop() {
        stopWebAudio();
        super.onStop();
    }

    @Override protected void onResume() {
        super.onResume();
        ReminderScheduler.markOpened(this);
        ReminderScheduler.schedule(this);
        if (updateGateActive) {
            if (requiredUpdate != null && currentVersion() >= requiredUpdate.versionCode) {
                pendingFile = null;
                pending = null;
                requiredUpdate = null;
                openGame();
            } else if (pendingFile != null && pendingFile.exists() && updateScreen != null) {
                updateScreen.setReady(pendingFile.length());
            }
            return;
        }
        if (gameOpened && System.currentTimeMillis() - lastCheckMs > 600000 && lastCheckMs != 0) {
            checkForUpdate(false);
        }
    }

    void toast(String m, boolean lng) { Toast.makeText(this, m, lng ? Toast.LENGTH_LONG : Toast.LENGTH_SHORT).show(); }

    String versionName() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
        catch (Exception e) { return "?"; }
    }

    /**
     * Optional update check. Runs in the background; with no internet it fails silently and the
     * game keeps working. It never replaces the game with an update screen on its own.
     */
    void checkForUpdate(final boolean manual) {
        if (checking) { if (manual) toast("بنشيّك دلوقتي...", false); return; }
        checking = true;
        lastCheckMs = System.currentTimeMillis();
        final int cur = currentVersion();
        if (manual) {
            UpdateChecker.useLongTimeouts();
            toast("كركبة نسخة " + cur + " · بنشوف لو فيه تحديث...", false);
        } else {
            UpdateChecker.useShortTimeouts();
        }
        new Thread(() -> {
            try {
                final UpdateChecker.Info info = UpdateChecker.fetchLatestRobust();
                ui.post(() -> {
                    checking = false;
                    if (info.versionCode > cur) {
                        // The check answered and there really is a newer build: updating is not optional.
                        requireUpdate(info, cur);
                    } else if (manual) {
                        toast("انت على أحدث نسخة (" + cur + ")", false);
                    }
                });
            } catch (final Exception e) {
                ui.post(() -> {
                    checking = false;
                    logAd("update check failed (offline is fine): " + e.getMessage());
                    if (manual) toast("فحص التحديث فشل. جرّب تاني لما الإنترنت يرجع.", true);
                });
            }
        }).start();
    }

    /** Mandatory update screen: no way into the game until the newer build is installed. */
    void requireUpdate(final UpdateChecker.Info info, final int cur) {
        if (isFinishing()) return;
        requiredUpdate = info;
        updateGateActive = true;
        stopWebAudio();
        ensureUpdateScreen();
        updateScreen.setCurrentVersion(cur);
        updateScreen.setTargetVersion(info.versionCode);
        setContentView(updateScreen);
        if (pendingFile != null && pendingFile.exists() && pending != null && pending.versionCode == info.versionCode) {
            updateScreen.setReady(pendingFile.length());
            return;
        }
        startDownload(info);
    }

    void startDownload(final UpdateChecker.Info info) {
        if (downloadingUpdate) return;
        downloadingUpdate = true;
        pending = info;
        requiredUpdate = info;
        ensureUpdateScreen();
        updateScreen.setCurrentVersion(currentVersion());
        updateScreen.setTargetVersion(info.versionCode);
        updateScreen.setDownloading(0, info.size);
        updateGateActive = true;
        setContentView(updateScreen);
        new Thread(() -> {
            try {
                final File f = UpdateChecker.download(info, new File(getCacheDir(), "updates"), (done, total) -> {
                    long size = total > 0 ? total : info.size;
                    ui.post(() -> {
                        if (updateScreen != null && updateGateActive) updateScreen.setDownloading(done, size);
                    });
                });
                File good = f;
                try {
                    verifyDownloadedApk(good, info.versionCode);
                } catch (Exception firstTry) {
                    // The Pages copy can lag a few minutes behind the release: try the release asset alone.
                    if (info.assetUrl == null || info.assetUrl.isEmpty()) throw firstTry;
                    good = UpdateChecker.downloadOne(info, info.assetUrl, new File(getCacheDir(), "updates"),
                            (done, total) -> {
                                long size = total > 0 ? total : info.size;
                                ui.post(() -> {
                                    if (updateScreen != null && updateGateActive) updateScreen.setDownloading(done, size);
                                });
                            });
                    verifyDownloadedApk(good, info.versionCode);
                }
                final File verified = good;
                ui.post(() -> {
                    downloadingUpdate = false;
                    pendingFile = verified;
                    updateScreen.setTargetVersion(info.versionCode);
                    updateScreen.setReady(verified.length());
                });
            } catch (Exception e) {
                ui.post(() -> {
                    downloadingUpdate = false;
                    updateScreen.setError("التحميل ماكملش. اتأكد من الإنترنت واضغط إعادة المحاولة.");
                });
            }
        }).start();
    }

    private void verifyDownloadedApk(File file, int expectedVersion) throws Exception {
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo archive = getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(), flags);
        if (archive == null || !getPackageName().equals(archive.packageName)) throw new Exception("wrong package");
        long archivedVersion = Build.VERSION.SDK_INT >= 28 ? archive.getLongVersionCode() : archive.versionCode;
        if (expectedVersion > 0 && archivedVersion != expectedVersion) throw new Exception("wrong version");
        PackageInfo installed = getPackageManager().getPackageInfo(getPackageName(), flags);
        android.content.pm.Signature[] archiveSignatures = Build.VERSION.SDK_INT >= 28 && archive.signingInfo != null
                ? archive.signingInfo.getApkContentsSigners() : archive.signatures;
        android.content.pm.Signature[] installedSignatures = Build.VERSION.SDK_INT >= 28 && installed.signingInfo != null
                ? installed.signingInfo.getApkContentsSigners() : installed.signatures;
        if (archiveSignatures == null || installedSignatures == null || archiveSignatures.length == 0 || installedSignatures.length == 0) {
            throw new Exception("missing signature");
        }
        boolean sameSigner = false;
        for (android.content.pm.Signature a : archiveSignatures) {
            for (android.content.pm.Signature b : installedSignatures) {
                if (java.util.Arrays.equals(a.toByteArray(), b.toByteArray())) sameSigner = true;
            }
        }
        if (!sameSigner) throw new Exception("signature mismatch");
    }

    void install() {
        if (!updateGateActive || pendingFile == null || !pendingFile.exists()) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            updateScreen.setInstallPermissionNeeded();
            new AlertDialog.Builder(this)
                .setTitle("محتاجين إذن التثبيت")
                .setMessage("اسمح لكركبة بالتثبيت من هذا المصدر، وبعدها ارجع واضغط تثبيت.")
                .setCancelable(false)
                .setPositiveButton("فتح الإعدادات", (d, w) -> startActivityForResult(
                    new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())), 9))
                .show();
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(this, "com.eldara.elshalla.updates", pendingFile);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            updateScreen.setError("مش قادرين نفتح شاشة التثبيت. اضغط إعادة المحاولة.");
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == 9) install();
    }

    @Override public void onBackPressed() {
        if (smartlinkOpen) { closeSmartlinkOverlay(); return; }
        // A known newer build is mandatory: back closes the app instead of dropping into the game.
        if (updateGateActive) { finish(); return; }
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
