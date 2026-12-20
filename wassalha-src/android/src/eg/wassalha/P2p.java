package eg.wassalha;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.NetworkInfo;
import android.net.wifi.p2p.WifiP2pConfig;
import android.net.wifi.p2p.WifiP2pDevice;
import android.net.wifi.p2p.WifiP2pDeviceList;
import android.net.wifi.p2p.WifiP2pInfo;
import android.net.wifi.p2p.WifiP2pManager;
import android.net.wifi.p2p.WifiP2pManager.Channel;
import android.net.wifi.p2p.WifiP2pManager.PeerListListener;
import android.net.wifi.p2p.WifiP2pManager.ConnectionInfoListener;
import android.net.wifi.WpsInfo;

/**
 * Wi-Fi Direct (P2P): a direct link between two phones with no router in the middle.
 * Only the transport is new — the transfer itself still runs over the same HTTP server.
 */
public class P2p {
    public interface Ui {
        void peers(String json);
        void connected(String json);   // {owner:true|false, ip:"192.168.49.1", name:"..."}
        void state(String text);       // a line for the user, or "" to clear
        void failed(String msg);
    }

    private final Context ctx;
    private final Ui ui;
    private WifiP2pManager mgr;
    private Channel ch;
    private boolean started = false;
    private boolean discovering = false;
    private String self = "";

    private final BroadcastReceiver rx = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            String a = i.getAction();
            if (a == null) return;
            if (WifiP2pManager.WIFI_P2P_STATE_CHANGED_ACTION.equals(a)) {
                int st = i.getIntExtra(WifiP2pManager.EXTRA_WIFI_STATE, -1);
                if (st != WifiP2pManager.WIFI_P2P_STATE_ENABLED) ui.failed("الواي فاي مقفول — افتحه وجرب تاني");
            } else if (WifiP2pManager.WIFI_P2P_PEERS_CHANGED_ACTION.equals(a)) {
                requestPeers();
            } else if (WifiP2pManager.WIFI_P2P_THIS_DEVICE_CHANGED_ACTION.equals(a)) {
                WifiP2pDevice d = (WifiP2pDevice) i.getParcelableExtra(WifiP2pManager.EXTRA_WIFI_P2P_DEVICE);
                if (d != null && d.deviceAddress != null) self = d.deviceAddress;
            } else if (WifiP2pManager.WIFI_P2P_CONNECTION_CHANGED_ACTION.equals(a)) {
                NetworkInfo ni = (NetworkInfo) i.getParcelableExtra(WifiP2pManager.EXTRA_NETWORK_INFO);
                if (ni != null && ni.isConnected()) requestInfo();
                else ui.state("");
            }
        }
    };

    public P2p(Context c, Ui u) { this.ctx = c; this.ui = u; }

    public boolean available() {
        return ctx.getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_WIFI_DIRECT);
    }

    public void start() {
        if (started) return;
        try {
            mgr = (WifiP2pManager) ctx.getSystemService(Context.WIFI_P2P_SERVICE);
            if (mgr == null) { ui.failed("الجهاز مش بيدعم Wi-Fi Direct"); return; }
            ch = mgr.initialize(ctx, ctx.getMainLooper(), null);
            IntentFilter f = new IntentFilter();
            f.addAction(WifiP2pManager.WIFI_P2P_STATE_CHANGED_ACTION);
            f.addAction(WifiP2pManager.WIFI_P2P_PEERS_CHANGED_ACTION);
            f.addAction(WifiP2pManager.WIFI_P2P_CONNECTION_CHANGED_ACTION);
            f.addAction(WifiP2pManager.WIFI_P2P_THIS_DEVICE_CHANGED_ACTION);
            ctx.registerReceiver(rx, f);
            started = true;
        } catch (Throwable t) {
            ui.failed("Wi-Fi Direct مش متاح على الجهاز ده");
        }
    }

    public void stop() {
        if (!started) return;
        try { ctx.unregisterReceiver(rx); } catch (Throwable ignore) { }
        try { mgr.stopPeerDiscovery(ch, null); } catch (Throwable ignore) { }
        try { mgr.cancelConnect(ch, null); } catch (Throwable ignore) { }
        try { mgr.removeGroup(ch, null); } catch (Throwable ignore) { }
        started = false;
        discovering = false;
    }

    /** عنوان Wi-Fi Direct بتاع الجهاز ده — بيتحط في الكود عشان الطرف التاني يتصل عليه على طول. */
    public String selfAddr() {
        if (!started) start();
        if (mgr == null || ch == null) return self;
        if (android.os.Build.VERSION.SDK_INT >= 29) {
            try {
                mgr.requestDeviceInfo(ch, new WifiP2pManager.DeviceInfoListener() {
                    public void onDeviceInfoAvailable(WifiP2pDevice d) {
                        if (d != null && d.deviceAddress != null) self = d.deviceAddress;
                    }
                });
            } catch (Throwable ignore) { }
        }
        return self;
    }

    public void discover() {
        if (!started) start();
        if (mgr == null || ch == null) return;
        if (discovering) { requestPeers(); return; }
        try {
            mgr.discoverPeers(ch, new WifiP2pManager.ActionListener() {
                public void onSuccess() { discovering = true; ui.state("بندوّر على أجهزة جنبك…"); }
                public void onFailure(int reason) {
                    discovering = false;
                    ui.failed(reason == WifiP2pManager.BUSY ? "الواي فاي مشغول — جرب تاني بعد لحظة" : "مقدرناش ندوّر — اتأكد إن الواي فاي شغال");
                }
            });
        } catch (Throwable t) { ui.failed("مقدرناش نبدأ البحث"); }
    }

    private void requestPeers() {
        try {
            mgr.requestPeers(ch, new PeerListListener() {
                public void onPeersAvailable(WifiP2pDeviceList list) {
                    StringBuilder sb = new StringBuilder("[");
                    boolean first = true;
                    for (WifiP2pDevice d : list.getDeviceList()) {
                        if (!first) sb.append(',');
                        first = false;
                        sb.append("{\"name\":\"").append(esc(d.deviceName == null || d.deviceName.length() == 0 ? "جهاز" : d.deviceName))
                          .append("\",\"addr\":\"").append(d.deviceAddress == null ? "" : d.deviceAddress)
                          .append("\",\"status\":").append(d.status).append('}');
                    }
                    ui.peers(sb.append(']').toString());
                }
            });
        } catch (Throwable ignore) { }
    }

    public void connect(final String addr) {
        if (!started) start();
        if (mgr == null || ch == null) return;
        try {
            WifiP2pConfig c = new WifiP2pConfig();
            c.deviceAddress = addr;
            c.wps.setup = WpsInfo.PBC;
            try { c.groupOwnerIntent = 7; } catch (Throwable ignore) { }
            ui.state("بنتوصل بالجهاز…");
            mgr.connect(ch, c, new WifiP2pManager.ActionListener() {
                public void onSuccess() { ui.state("مستني موافقة الجهاز التاني…"); }
                public void onFailure(int reason) {
                    ui.failed(reason == WifiP2pManager.BUSY ? "الجهاز مشغول — جرب تاني" : "مقدرناش نوصل — جرب تاني");
                }
            });
        } catch (Throwable t) { ui.failed("مقدرناش نبدأ الاتصال"); }
    }

    private void requestInfo() {
        try {
            mgr.requestConnectionInfo(ch, new ConnectionInfoListener() {
                public void onConnectionInfoAvailable(WifiP2pInfo info) {
                    if (info == null || !info.groupFormed || info.groupOwnerAddress == null) return;
                    String ip = info.groupOwnerAddress.getHostAddress();
                    ui.connected("{\"owner\":" + info.isGroupOwner + ",\"ip\":\"" + ip + "\"}");
                }
            });
        } catch (Throwable ignore) { }
    }

    public void disconnect() {
        try { if (mgr != null && ch != null) mgr.removeGroup(ch, null); } catch (Throwable ignore) { }
        ui.state("");
    }

    private static String esc(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c == '\n') b.append("\\n");
            else if (c < 32) b.append(' ');
            else b.append(c);
        }
        return b.toString();
    }
}
