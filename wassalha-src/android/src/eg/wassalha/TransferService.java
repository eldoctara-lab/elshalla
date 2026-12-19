package eg.wassalha;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

/** Keeps a transfer alive while the screen is off or another app is in front. */
public class TransferService extends Service {

    public static final String EXTRA_TEXT = "text";
    private static final String CHANNEL = "nawelni_transfer";
    private static final int ID = 4242;

    public static void start(Context c, String text) {
        try {
            if (!c.getSharedPreferences("nawelni", Context.MODE_PRIVATE).getBoolean("notif", true)) return;
            Intent i = new Intent(c, TransferService.class);
            i.putExtra(EXTRA_TEXT, text);
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Throwable ignore) { }
    }

    public static void stop(Context c) {
        try { c.stopService(new Intent(c, TransferService.class)); } catch (Throwable ignore) { }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "النقل", NotificationManager.IMPORTANCE_LOW);
                ch.setShowBadge(false);
                nm.createNotificationChannel(ch);
            }
        } catch (Throwable ignore) { }
    }

    private static Notification.Builder build(Context c, String text, int pct) {
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) b = new Notification.Builder(c, CHANNEL);
        else b = new Notification.Builder(c);
        b.setContentTitle("ناولني")
                .setContentText(text)
                .setSmallIcon(android.R.drawable.stat_sys_download)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false);
        if (pct >= 0 && pct <= 100) {
            b.setProgress(100, pct, false);
            b.setSubText(pct + "٪");
        }
        return b;
    }

    /** Redraws the same notification with a live percentage — never opens a second one. */
    public static void progress(Context c, int pct, String text) {
        try {
            if (!c.getSharedPreferences("nawelni", Context.MODE_PRIVATE).getBoolean("notif", true)) return;
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            nm.notify(ID, build(c, text == null ? "بننقل ملف" : text, pct).build());
        } catch (Throwable ignore) { }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String text = intent == null ? "بننقل ملف" : intent.getStringExtra(EXTRA_TEXT);
        if (text == null) text = "بننقل ملف";
        try { startForeground(ID, build(this, text, -1).build()); } catch (Throwable ignore) { }
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
