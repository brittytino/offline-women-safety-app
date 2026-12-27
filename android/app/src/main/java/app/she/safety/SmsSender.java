package app.she.safety;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.telephony.SmsManager;
import android.util.Log;
import androidx.core.content.ContextCompat;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/** Sends SMS straight from the phone. Needs mobile signal, never internet. */
final class SmsSender {
    static final int MAX_ATTEMPTS = 40;

    static boolean allowed(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED;
    }

    @SuppressWarnings("deprecation")
    static SmsManager manager(Context c) {
        SmsManager m = Build.VERSION.SDK_INT >= 31 ? c.getSystemService(SmsManager.class) : SmsManager.getDefault();
        int sub = SmsManager.getDefaultSmsSubscriptionId();
        if (sub == -1) return m;
        return Build.VERSION.SDK_INT >= 31 ? m.createForSubscriptionId(sub) : SmsManager.getSmsManagerForSubscriptionId(sub);
    }

    /** The main alert: text plus the best location known, to everyone. */
    static void alertAll(Context c) {
        JSONObject s = Session.get(c);
        Session.edit(c, x -> {
            x.put("alertedAt", System.currentTimeMillis());
            x.put("sentFixAt", fixTime(x));
        });
        String body = s.optString("text") + " " + Session.describeFix(s, System.currentTimeMillis());
        JSONArray n = s.optJSONArray("numbers");
        for (int i = 0; n != null && i < n.length(); i++) track(c, n.optString(i), body);
    }

    /** A follow-up with a newer location. Not tracked: the alert's own result is what matters. */
    static void updateAll(Context c) {
        JSONObject s = Session.get(c);
        Session.edit(c, x -> {
            x.put("alertedAt", System.currentTimeMillis());
            x.put("sentFixAt", fixTime(x));
        });
        String body = "Location update. " + Session.describeFix(s, System.currentTimeMillis());
        JSONArray n = s.optJSONArray("numbers");
        for (int i = 0; n != null && i < n.length(); i++) send(c, n.optString(i), body, null);
    }

    static long fixTime(JSONObject s) {
        JSONObject f = s.optJSONObject("fix");
        return f == null ? 0 : f.optLong("at");
    }

    /** Tries failed contacts again, e.g. after walking out of a dead zone. */
    static void retryFailed(Context c) {
        JSONObject s = Session.get(c);
        JSONObject sends = s.optJSONObject("sends");
        JSONArray n = s.optJSONArray("numbers");
        if (sends == null || n == null) return;
        String body = s.optString("text") + " " + Session.describeFix(s, System.currentTimeMillis());
        for (int i = 0; i < n.length(); i++) {
            JSONObject r = sends.optJSONObject(n.optString(i));
            if (r != null && "failed".equals(r.optString("state")) && r.optInt("attempts") < MAX_ATTEMPTS)
                track(c, n.optString(i), body);
        }
    }

    private static void track(Context c, String number, String body) {
        long id = Session.get(c).optLong("id");
        Session.edit(c, s -> {
            JSONObject all = s.optJSONObject("sends");
            if (all == null) s.put("sends", all = new JSONObject());
            JSONObject old = all.optJSONObject(number);
            int attempts = old == null ? 1 : old.optInt("attempts") + 1;
            all.put(number, new JSONObject().put("state", "sending").put("at", System.currentTimeMillis()).put("attempts", attempts));
        });
        Intent done = new Intent(c, Result.class)
            .setData(Uri.fromParts("she", id + "/" + number, null))
            .putExtra("id", id).putExtra("number", number);
        if (!send(c, number, body, done)) mark(c, id, number, false);
    }

    /** @return false when the phone refused the message outright. */
    static boolean send(Context c, String number, String body, Intent done) {
        if (!allowed(c)) return false;
        try {
            SmsManager m = manager(c);
            ArrayList<String> parts = m.divideMessage(body);
            ArrayList<PendingIntent> results = null;
            if (done != null) {
                results = new ArrayList<>();
                PendingIntent pi = PendingIntent.getBroadcast(c, 0, done,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                for (int i = 0; i < parts.size(); i++) results.add(pi);
            }
            m.sendMultipartTextMessage(number, null, parts, results, null);
            return true;
        } catch (RuntimeException e) {
            Log.w("SHE", "SMS refused by the phone", e); // Never log the number or the text.
            return false;
        }
    }

    static void mark(Context c, long id, String number, boolean ok) {
        Session.edit(c, s -> {
            JSONObject all = s.optJSONObject("sends");
            JSONObject r = all == null ? null : all.optJSONObject(number);
            if (r == null || s.optLong("id") != id) return;
            // Long texts report once per part; one failed part means the message is not whole.
            if (ok && "failed".equals(r.optString("state"))) return;
            r.put("state", ok ? "sent" : "failed").put("at", System.currentTimeMillis());
        });
    }

    public static class Result extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            mark(c, i.getLongExtra("id", 0), i.getStringExtra("number"), getResultCode() == Activity.RESULT_OK);
        }
    }
}
