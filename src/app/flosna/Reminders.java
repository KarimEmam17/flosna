package app.flosna;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Payment reminders. The app (JavaScript) works out what is due and when, and hands a list here;
 * this class schedules an alarm for each one and shows a notification when it fires.
 * Also re-schedules after the phone restarts. Nothing leaves the phone.
 */
public class Reminders extends BroadcastReceiver {
    static final String CHANNEL = "payments";
    static final int MAX = 40;
    static final int FLAG_IMMUTABLE = 0x04000000; // PendingIntent.FLAG_IMMUTABLE (API 23)

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("flosna", Context.MODE_PRIVATE); }

    /** Replace all reminders with this list: [{id, title, text, at}] (at = epoch ms). */
    static void set(Context c, String json) {
        prefs(c).edit().putString("reminders", json == null ? "[]" : json).apply();
        schedule(c);
    }

    static PendingIntent pi(Context c, int slot, Intent i) {
        return PendingIntent.getBroadcast(c, 7000 + slot, i, PendingIntent.FLAG_UPDATE_CURRENT | FLAG_IMMUTABLE);
    }

    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int s = 0; s < MAX; s++) am.cancel(pi(c, s, new Intent(c, Reminders.class).setAction("app.flosna.REMIND")));
        try {
            JSONArray a = new JSONArray(prefs(c).getString("reminders", "[]"));
            long now = System.currentTimeMillis();
            int slot = 0;
            for (int k = 0; k < a.length() && slot < MAX; k++) {
                JSONObject o = a.getJSONObject(k);
                long at = o.optLong("at");
                if (at < now - 60000) continue;
                Intent i = new Intent(c, Reminders.class).setAction("app.flosna.REMIND")
                        .putExtra("id", o.optString("id")).putExtra("title", o.optString("title")).putExtra("text", o.optString("text"));
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, Math.max(at, now + 5000), pi(c, slot, i));
                slot++;
            }
        } catch (Exception ignored) { }
    }

    static void ensureChannel(Context c, NotificationManager nm) {
        if (Build.VERSION.SDK_INT < 26) return;
        try { // NotificationChannel is API 26; called by reflection so the app builds against an older SDK
            Class<?> ch = Class.forName("android.app.NotificationChannel");
            Object channel = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance(CHANNEL, "Payment reminders", 4);
            ch.getMethod("setDescription", String.class).invoke(channel, "Card bills and gam'eya installments that are due soon");
            nm.getClass().getMethod("createNotificationChannel", ch).invoke(nm, channel);
        } catch (Exception ignored) { }
    }

    static void show(Context c, String id, String title, String text) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        ensureChannel(c, nm);
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(c)
                .setSmallIcon(R.drawable.ic_notify)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true)
                .setPriority(Notification.PRIORITY_HIGH)
                .setDefaults(Notification.DEFAULT_ALL)
                .setContentIntent(tap);
        if (Build.VERSION.SDK_INT >= 26) {
            try { b.getClass().getMethod("setChannelId", String.class).invoke(b, CHANNEL); } catch (Exception ignored) { }
        }
        try { nm.notify(id == null ? 1 : id.hashCode(), b.build()); } catch (Exception ignored) { } // no permission → nothing shown
    }

    @Override
    public void onReceive(Context c, Intent i) {
        String act = i.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(act) || "android.intent.action.MY_PACKAGE_REPLACED".equals(act)) { schedule(c); return; }
        show(c, i.getStringExtra("id"), i.getStringExtra("title"), i.getStringExtra("text"));
    }
}
