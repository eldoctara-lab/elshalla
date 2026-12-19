package com.eldara.elshalla;

import static org.junit.Assert.assertEquals;
import static org.robolectric.Shadows.shadowOf;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAlarmManager;
import org.robolectric.shadows.ShadowNotificationManager;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 33)
public class ReminderTest {

    private Context ctx() { return RuntimeEnvironment.getApplication(); }

    private ShadowNotificationManager nm() {
        return shadowOf((NotificationManager) ctx().getSystemService(Context.NOTIFICATION_SERVICE));
    }

    @Test public void receiverPostsOneReminder() {
        shadowOf((android.app.Application) ctx()).grantPermissions(android.Manifest.permission.POST_NOTIFICATIONS);
        new ReminderReceiver().onReceive(ctx(), new Intent());
        assertEquals(1, nm().size());
    }

    @Test public void nothingIsPostedWhileTheUserHasNotAllowedNotifications() {
        new ReminderReceiver().onReceive(ctx(), new Intent());
        assertEquals(0, nm().size());
    }

    @Test public void receiverStaysQuietWhenTheGameWasOpenedToday() {
        shadowOf((android.app.Application) ctx()).grantPermissions(android.Manifest.permission.POST_NOTIFICATIONS);
        ReminderScheduler.markOpened(ctx());
        new ReminderReceiver().onReceive(ctx(), new Intent());
        assertEquals(0, nm().size());
    }

    @Test public void scheduleRegistersARepeatingDailyAlarm() {
        ReminderScheduler.schedule(ctx());
        ShadowAlarmManager am = shadowOf((AlarmManager) ctx().getSystemService(Context.ALARM_SERVICE));
        assertEquals(1, am.getScheduledAlarms().size());
        assertEquals(AlarmManager.INTERVAL_DAY, am.getScheduledAlarms().get(0).interval);
    }

    @Test public void nextFireIsInTheFutureAndAtEightPm() {
        long next = ReminderScheduler.nextFire();
        long now = System.currentTimeMillis();
        org.junit.Assert.assertTrue(next > now);
        java.util.Calendar c = java.util.Calendar.getInstance();
        c.setTimeInMillis(next);
        assertEquals(ReminderScheduler.HOUR, c.get(java.util.Calendar.HOUR_OF_DAY));
        assertEquals(ReminderScheduler.MINUTE, c.get(java.util.Calendar.MINUTE));
        org.junit.Assert.assertTrue(next - now <= 25L * 3600 * 1000);
    }
}
