package eg.wassalha;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.wifi.WifiConfiguration;
import android.net.wifi.WifiManager;
import android.net.wifi.WifiNetworkSpecifier;
import android.os.Build;
import android.provider.Settings;

/**
 * الانضمام التلقائي لشبكة الطرف التاني.
 *
 * على أندرويد 10 (API 29) وفوق: بنطلب الشبكة بـ WifiNetworkSpecifier — النظام بيسأل
 * المستخدم تأكيد واحد («هل تريد الاتصال بـ…») وبعدها الجهاز بينضم لوحده، وإحنا بنربط
 * كل اتصالات التطبيق بالشبكة دي عشان النقل يمشي عليها من غير أي خطوة زيادة.
 * دوسة التأكيد دي بتاعة النظام ومفيش API يشيلها لتطبيق عادي.
 *
 * على أندرويد 9 وأقل: طريقة addNetwork القديمة بتشتغل من غير أي مربع.
 *
 * لو الاتنين فشلوا: بنفتح إعدادات الواي فاي على المستخدم (openPanel) بدل ما يلف عليها.
 */
public class Join {
    public interface Ui {
        void done(boolean ok, String msg);
    }

    private final Activity act;
    private final Ui ui;
    private ConnectivityManager.NetworkCallback cb;
    private Network net;
    private String lastSsid = "";

    public Join(Activity a, Ui u) {
        this.act = a;
        this.ui = u;
    }

    public String ssid() { return lastSsid; }

    public void join(final String ssid, final String pass) {
        if (ssid == null || ssid.length() == 0) { ui.done(false, "مفيش اسم شبكة في الكود"); return; }
        lastSsid = ssid;
        act.runOnUiThread(new Runnable() {
            public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 29) joinModern(ssid, pass);
                    else joinLegacy(ssid, pass);
                } catch (Throwable t) {
                    ui.done(false, msg(t));
                }
            }
        });
    }

    private static String msg(Throwable t) {
        String s = t == null ? "" : String.valueOf(t.getMessage());
        if (s == null || s.length() == 0) s = t == null ? "" : t.getClass().getSimpleName();
        return s.length() > 90 ? s.substring(0, 90) : s;
    }

    private void joinModern(final String ssid, final String pass) throws Exception {
        final ConnectivityManager cm = (ConnectivityManager) act.getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) { ui.done(false, "مفيش مدير شبكة"); return; }
        dropCallback();

        WifiNetworkSpecifier.Builder b = new WifiNetworkSpecifier.Builder().setSsid(ssid);
        if (pass != null && pass.length() > 0) {
            try {
                b.setWpa2Passphrase(pass);
            } catch (Throwable t1) {
                try { b.setWpa3Passphrase(pass); }
                catch (Throwable t2) { b.setWpa2Passphrase(pass); }
            }
        }
        NetworkRequest req = new NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
                .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .setNetworkSpecifier(b.build())
                .build();

        cb = new ConnectivityManager.NetworkCallback() {
            private boolean said = false;
            public void onAvailable(Network n) {
                net = n;
                try { cm.bindProcessToNetwork(n); } catch (Throwable ignore) { }
                if (!said) { said = true; ui.done(true, ""); }
            }
            public void onUnavailable() {
                if (!said) { said = true; ui.done(false, "الجهاز رفض أو الشبكة مش موجودة"); }
            }
            public void onLost(Network n) {
                net = null;
                try { cm.bindProcessToNetwork(null); } catch (Throwable ignore) { }
            }
        };
        cm.requestNetwork(req, cb, 60000);
    }

    @SuppressWarnings("deprecation")
    private void joinLegacy(String ssid, String pass) {
        WifiManager wm = (WifiManager) act.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm == null) { ui.done(false, "مفيش واي فاي"); return; }
        if (!wm.isWifiEnabled()) { try { wm.setWifiEnabled(true); } catch (Throwable ignore) { } }
        WifiConfiguration c = new WifiConfiguration();
        c.SSID = "\"" + ssid + "\"";
        if (pass != null && pass.length() > 0) {
            c.preSharedKey = "\"" + pass + "\"";
            c.allowedKeyManagement.set(WifiConfiguration.KeyMgmt.WPA_PSK);
        } else {
            c.allowedKeyManagement.set(WifiConfiguration.KeyMgmt.NONE);
        }
        int id = wm.addNetwork(c);
        if (id < 0) { ui.done(false, "مقدرناش نضيف الشبكة"); return; }
        wm.disconnect();
        wm.enableNetwork(id, true);
        wm.reconnect();
        // النظام القديم مبيرجعش نتيجة — بنقول تمام والواجهة بتعيد المحاولة لوحدها
        ui.done(true, "");
    }

    /** نلغي الربط ونرجّع التطبيق على شبكته الأصلية. */
    public void leave() {
        try {
            ConnectivityManager cm = (ConnectivityManager) act.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                try { cm.bindProcessToNetwork(null); } catch (Throwable ignore) { }
            }
        } catch (Throwable ignore) { }
        net = null;
        dropCallback();
        lastSsid = "";
    }

    private void dropCallback() {
        if (cb == null) return;
        try {
            ConnectivityManager cm = (ConnectivityManager) act.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) cm.unregisterNetworkCallback(cb);
        } catch (Throwable ignore) { }
        cb = null;
    }

    /** fallback: نفتح إعدادات الواي فاي على المستخدم بدل ما يدور على الشبكة. */
    public void openPanel() {
        act.runOnUiThread(new Runnable() {
            public void run() {
                if (Build.VERSION.SDK_INT >= 29) {
                    try {
                        Intent i = new Intent(Settings.Panel.ACTION_WIFI);
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        act.startActivity(i);
                        return;
                    } catch (Throwable ignore) { }
                }
                try {
                    act.startActivity(new Intent(Settings.ACTION_WIFI_SETTINGS));
                } catch (Throwable ignore) { }
            }
        });
    }
}
