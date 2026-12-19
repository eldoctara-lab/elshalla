package com.eldara.elshalla;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;

/** The actual reminder notification. Built and posted on the phone; nothing is fetched from a server. */
public final class ReminderNotifier {
    static final String CHANNEL = "karkaba_reminders";
    private static final int NOTIF_ID = 4713;

    private static final String[] MESSAGES = new String[] {
        "الشلة مستنياك… يلا نلعب جولة كركبة؟ 🎲",
        "مين الممثل النهاردة؟ افتح كركبة واعرف 😄",
        "فاضل كام واحد في الشلة؟ لمّوا نفسكم على كركبة 🎭",
        "جولة سريعة قبل ما اليوم يخلص… كركبة مستنياك 🎉",
        "الضحك النهاردة ناقص. كركبة معاك في أي وقت 🎲"
    };

    private ReminderNotifier() {}

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
            NotificationChannel ch = new NotificationChannel(CHANNEL, "تذكير كركبة", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("تذكير بجولة كركبة مع الشلة");
            ch.enableVibration(true);
            nm.createNotificationChannel(ch);
        } catch (Throwable t) {}
    }

    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT < 33) return true;
        try {
            return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) { return false; }
    }

    static void show(Context c) {
        if (!allowed(c)) return;
        ensureChannel(c);
        try {
            int idx = (int) ((System.currentTimeMillis() / 86400000L) % MESSAGES.length);
            String msg = MESSAGES[idx];
            Intent open = new Intent(c, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getActivity(c, 4712, open, flags);
            Notification n = new NotificationCompat.Builder(c, CHANNEL)
                    .setSmallIcon(R.drawable.ic_notif)
                    .setContentTitle("كركبة 🎲")
                    .setContentText(msg)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(msg))
                    .setAutoCancel(true)
                    .setContentIntent(pi)
                    .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                    .build();
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_ID, n);
        } catch (Throwable t) {}
    }
}
