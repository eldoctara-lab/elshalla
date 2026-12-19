package com.eldara.elshalla;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Calendar;

/** Schedules the daily "come and play" reminder. Everything runs on the phone, no server needed. */
public final class ReminderScheduler {
    static final int HOUR = 20;
    static final int MINUTE = 0;
    private static final int REQ = 4711;

    private ReminderScheduler() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("karkaba_reminders", Context.MODE_PRIVATE);
    }

    static void markOpened(Context c) {
        try { prefs(c).edit().putLong("last_open", System.currentTimeMillis()).apply(); } catch (Throwable t) {}
    }

    static long lastOpened(Context c) {
        try { return prefs(c).getLong("last_open", 0L); } catch (Throwable t) { return 0L; }
    }

    static boolean openedToday(Context c) {
        long last = lastOpened(c);
        if (last <= 0) return false;
        Calendar a = Calendar.getInstance();
        a.setTimeInMillis(last);
        Calendar b = Calendar.getInstance();
        return a.get(Calendar.YEAR) == b.get(Calendar.YEAR)
                && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR);
    }

    static PendingIntent pending(Context c) {
        Intent i = new Intent(c, ReminderReceiver.class);
        i.setAction("com.eldara.elshalla.REMIND");
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(c, REQ, i, flags);
    }

    static long nextFire() {
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, HOUR);
        cal.set(Calendar.MINUTE, MINUTE);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis() + 60000L) cal.add(Calendar.DAY_OF_YEAR, 1);
        return cal.getTimeInMillis();
    }

    /** Idempotent: safe to call on every launch, after a boot and after an update. */
    static void schedule(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            PendingIntent pi = pending(c);
            am.cancel(pi);
            am.setInexactRepeating(AlarmManager.RTC_WAKEUP, nextFire(), AlarmManager.INTERVAL_DAY, pi);
        } catch (Throwable t) {}
    }
}
