package app.she.safety;

import android.content.Context;
import android.content.SharedPreferences;
import android.location.Location;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The running SOS or check-in, kept on disk so it survives the app being killed or the phone
 * restarting. All access is synchronized: the service, receivers and plugin share it.
 */
final class Session {
    static final String NONE = "none", SOS = "sos", CHECKIN = "checkin";
    private static final Object LOCK = new Object();

    interface Edit { void on(JSONObject s) throws JSONException; }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("session", Context.MODE_PRIVATE);
    }

    static JSONObject get(Context c) {
        synchronized (LOCK) {
            try {
                return new JSONObject(prefs(c).getString("s", "{\"mode\":\"none\"}"));
            } catch (JSONException e) {
                return new JSONObject();
            }
        }
    }

    /** commit(), not apply(): losing this write could mean an alert that never goes out. */
    static void edit(Context c, Edit e) {
        synchronized (LOCK) {
            JSONObject s = get(c);
            try {
                e.on(s);
            } catch (JSONException x) {
                throw new IllegalStateException(x);
            }
            prefs(c).edit().putString("s", s.toString()).commit();
        }
    }

    static void clear(Context c) {
        synchronized (LOCK) { prefs(c).edit().clear().commit(); }
    }

    static void start(Context c, String mode, JSONArray numbers, String text, long deadline, int updateMinutes) {
        synchronized (LOCK) {
            clear(c);
            edit(c, s -> {
                s.put("mode", mode);
                // Tells late SMS results from an earlier session apart from this one's.
                s.put("id", System.nanoTime());
                s.put("numbers", numbers);
                s.put("text", text);
                s.put("startedAt", System.currentTimeMillis());
                s.put("updateMinutes", updateMinutes);
                if (deadline > 0) s.put("deadline", deadline);
            });
        }
    }

    static String mode(JSONObject s) { return s.optString("mode", NONE); }

    /** True when messages should be going out: an SOS, or a check-in that ran out. */
    static boolean alerting(JSONObject s) {
        return SOS.equals(mode(s)) || (CHECKIN.equals(mode(s)) && s.optBoolean("fired"));
    }

    /** Marks an overdue check-in as fired. Returns true for exactly one caller. */
    static boolean claimExpiry(Context c, long now) {
        synchronized (LOCK) {
            JSONObject s = get(c);
            if (!CHECKIN.equals(mode(s)) || s.optBoolean("fired") || now < s.optLong("deadline")) return false;
            edit(c, x -> x.put("fired", true));
            return true;
        }
    }

    static void saveFix(Context c, Location l) {
        edit(c, s -> s.put("fix", fixJson(l)));
    }

    static JSONObject fixJson(Location l) throws JSONException {
        return new JSONObject()
            .put("lat", l.getLatitude()).put("lng", l.getLongitude())
            .put("accuracy", Math.round(l.getAccuracy())).put("at", l.getTime());
    }

    /** ASCII only, so it stays in cheap 160-character SMS segments. */
    static String describeFix(JSONObject s, long now) {
        JSONObject f = s.optJSONObject("fix");
        if (f == null) return "Location not found yet.";
        long mins = Math.max(0, (now - f.optLong("at")) / 60000);
        return String.format(Locale.US, "%s https://www.openstreetmap.org/?mlat=%.5f&mlon=%.5f&zoom=17 (within %d m)",
            mins < 3 ? "I am at" : "Last seen " + mins + " min ago at",
            f.optDouble("lat"), f.optDouble("lng"), f.optInt("accuracy"));
    }
}
