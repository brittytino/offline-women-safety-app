package app.she.safety;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONObject;

/**
 * Backup for the check-in timer. If the system kills the service or the phone restarts, this
 * still sends the alert, with the last saved location. It may run a few minutes late.
 */
public class CheckinAlarm extends BroadcastReceiver {
    private static PendingIntent intent(Context c) {
        return PendingIntent.getBroadcast(c, 1, new Intent(c, CheckinAlarm.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void set(Context c, long deadline) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, deadline + 5_000, intent(c));
    }

    static void cancel(Context c) {
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(intent(c));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        JSONObject s = Session.get(c);
        if (Session.NONE.equals(Session.mode(s))) return;
        if (Session.claimExpiry(c, System.currentTimeMillis())) SmsSender.alertAll(c);
        else if (Session.alerting(s)) SmsSender.retryFailed(c);

        s = Session.get(c);
        if (Session.alerting(s)) {
            // Without the service nothing else retries, so come back until everyone has it.
            if (hasFailures(s)) set(c, System.currentTimeMillis() + 60_000);
        } else {
            set(c, s.optLong("deadline"));
        }
    }

    static boolean hasFailures(JSONObject s) {
        JSONObject all = s.optJSONObject("sends");
        if (all == null) return false;
        for (java.util.Iterator<String> k = all.keys(); k.hasNext(); ) {
            JSONObject r = all.optJSONObject(k.next());
            if (!"sent".equals(r.optString("state")) && r.optInt("attempts") < SmsSender.MAX_ATTEMPTS) return true;
        }
        return false;
    }
}
