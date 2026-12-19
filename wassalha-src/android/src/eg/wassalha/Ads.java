package eg.wassalha;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;

import com.startapp.sdk.ads.banner.Banner;
import com.startapp.sdk.adsbase.Ad;
import com.startapp.sdk.adsbase.StartAppAd;
import com.startapp.sdk.adsbase.StartAppSDK;
import com.startapp.sdk.adsbase.adlisteners.AdEventListener;

/**
 * Start.io ads for ناولني: one banner on the home screen and nothing else.
 * No interstitial is loaded or shown at all, so no ad can ever appear during
 * a transfer or on the receive screen. Everything is wrapped so a missing
 * network, no fill or a broken SDK never breaks file transfer.
 */
public class Ads {

    // Same Start.io account/unit as كركبة (eldoctara-lab/elshalla).
    static final String START_APP_ID = "211393080";
    static final long INTERSTITIAL_GAP_MS = 90000L;

    private final Activity act;
    private StartAppAd inter;
    private FrameLayout bar;
    private boolean bannerTried = false;
    private long lastShown = 0;
    private String status = "لسه محصلش طلب";

    public Ads(Activity a) {
        act = a;
        try {
            StartAppSDK.init(act, START_APP_ID, false);
            StartAppAd.disableSplash();
            log("init ok · id=" + START_APP_ID);
            log("interstitial disabled by policy (banner only)");
        } catch (Throwable t) {
            log("init failed: " + t);
        }
    }

    /** لون شريط الإعلان — بيتظبط من البلِتة، عشان مفيش كحلي ثابت تحت المحتوى. */
    public static int barBg = 0xFFF4EDE4;

    public void setBarBg(final int col) {
        try {
            act.runOnUiThread(new Runnable() {
                public void run() { if (bar != null) bar.setBackgroundColor(col); }
            });
        } catch (Throwable ignore) { }
    }

    // ---------- banner ----------
    public void attachBanner(LinearLayout root) {
        try {
            bar = new FrameLayout(act);
            bar.setBackgroundColor(barBg);
            int h = (int) (56 * act.getResources().getDisplayMetrics().density);
            root.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, h));
            bar.setVisibility(View.GONE);
            log("banner container ready");
        } catch (Throwable t) {
            log("banner container failed: " + t);
        }
    }

    /** Called from the web UI: the banner shows on the home screen only. */
    public void setBarVisible(final boolean on) {
        act.runOnUiThread(new Runnable() {
            public void run() {
                try {
                    if (bar == null) return;
                    if (on && !bannerTried) { bannerTried = true; loadBanner(); }
                    bar.setVisibility(on ? View.VISIBLE : View.GONE);
                } catch (Throwable t) {
                    log("banner toggle failed: " + t);
                }
            }
        });
    }

    private void loadBanner() {
        try {
            final Banner b = new Banner(act);
            bar.addView(b, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            log("banner requested");
        } catch (Throwable t) {
            log("banner request failed: " + t);
        }
    }

    // ---------- interstitial ----------
    private void loadInter() {
        try {
            if (inter == null) inter = new StartAppAd(act);
            inter.loadAd(StartAppAd.AdMode.AUTOMATIC, new AdEventListener() {
                public void onReceiveAd(Ad ad) { status = "فيه إعلان جاهز"; log("interstitial LOADED (fill ok)"); }
                public void onFailedToReceiveAd(Ad ad) {
                    status = "مفيش fill: " + (ad == null ? "?" : String.valueOf(ad.getErrorMessage()));
                    log("interstitial NO FILL: " + status);
                }
            });
        } catch (Throwable t) {
            log("interstitial load failed: " + t);
        }
    }

    /** Called once when a transfer has fully finished. Never mid-transfer. */
    public void maybeShowInterstitial() {
        // Disabled: ads are the home banner only, never during or around a transfer.
        log("interstitial call ignored (banner only)");
    }

    // ---------- log ----------
    void log(String what) {
        try {
            SharedPreferences sp = act.getSharedPreferences("adlog", Context.MODE_PRIVATE);
            String line = new java.text.SimpleDateFormat("MM-dd HH:mm:ss", java.util.Locale.US)
                    .format(new java.util.Date()) + "  " + what + "\n";
            String all = sp.getString("log", "") + line;
            if (all.length() > 40000) all = all.substring(all.length() - 30000);
            sp.edit().putString("log", all).apply();
        } catch (Throwable ignore) { }
    }

    public String logText() {
        String out;
        try {
            String[] ls = act.getSharedPreferences("adlog", Context.MODE_PRIVATE)
                    .getString("log", "").split("\n");
            StringBuilder b = new StringBuilder();
            for (int i = ls.length - 1; i >= 0; i--) if (ls[i].length() > 0) b.append(ls[i]).append("\n");
            out = b.length() == 0 ? "لسه مفيش طلبات إعلان" : b.toString();
        } catch (Throwable t) {
            out = "مش قادر أقرأ السجل";
        }
        return "الحالة: " + status + "\nالشبكة: Start.io · " + START_APP_ID + "\n\n" + out;
    }
}
