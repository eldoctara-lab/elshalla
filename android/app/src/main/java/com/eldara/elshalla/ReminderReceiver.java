package com.eldara.elshalla;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Fires at the daily reminder time, even when the game is closed. */
public class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        try {
            if (ReminderScheduler.openedToday(context)) return; // played already today, leave them alone
            ReminderNotifier.show(context);
        } catch (Throwable t) {}
    }
}
