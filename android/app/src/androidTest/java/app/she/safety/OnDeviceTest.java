package app.she.safety;

import static org.junit.Assert.*;

import android.Manifest;
import android.app.ActivityManager;
import android.content.Context;
import android.location.Location;
import android.location.LocationManager;
import android.os.PowerManager;
import android.os.SystemClock;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.rule.GrantPermissionRule;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Sends real texts through the phone's radio. Run it on an EMULATOR only:
 *   ./gradlew connectedDebugAndroidTest
 */
@RunWith(AndroidJUnit4.class)
public class OnDeviceTest {
    @Rule public GrantPermissionRule rule = GrantPermissionRule.grant(
        Manifest.permission.SEND_SMS, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION);

    private final Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();
    private final JSONArray people = new JSONArray().put("5556").put("+919876543210");

    interface Check { boolean ok(JSONObject s); }

    private JSONObject waitFor(String what, int seconds, Check k) {
        long end = SystemClock.elapsedRealtime() + seconds * 1000L;
        JSONObject s;
        do {
            s = Session.get(c);
            if (k.ok(s)) return s;
            SystemClock.sleep(500);
        } while (SystemClock.elapsedRealtime() < end);
        throw new AssertionError("Timed out: " + what + " " + s);
    }

    private boolean allSent(JSONObject s) {
        JSONObject r = s.optJSONObject("sends");
        if (r == null || r.length() != 2) return false;
        for (int i = 0; i < 2; i++) if (!"sent".equals(r.optJSONObject(people.optString(i)).optString("state"))) return false;
        return true;
    }

    @SuppressWarnings("deprecation")
    private boolean inForeground() {
        for (ActivityManager.RunningServiceInfo i : ((ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE)).getRunningServices(50))
            if (i.service.getClassName().equals(SafetyService.class.getName())) return i.foreground;
        return false;
    }

    @After
    public void stop() {
        Session.clear(c);
        c.stopService(new android.content.Intent(c, SafetyService.class));
    }

    @Test
    public void sosIsSentToEveryoneWithGpsAndKeepsRunning() {
        Session.start(c, Session.SOS, people, "SOS from Asha. I need help now.", 0, 5);
        SmsSender.alertAll(c);
        SafetyService.start(c);
        JSONObject s = waitFor("texts sent and GPS found", 60, x -> allSent(x) && x.has("fix"));
        assertTrue(s.optJSONObject("fix").optInt("accuracy") < 100);
        assertTrue(inForeground());
        waitFor("location correction sent", 60, x -> x.optInt("updates") >= 1);
    }

    /** Needs: adb shell appops set app.she.safety android:mock_location allow */
    @Test
    public void savedPositionFollowsHer() {
        LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        lm.addTestProvider("gps", false, false, false, false, true, true, true, 1, 1);
        try {
            lm.setTestProviderEnabled("gps", true);
            Session.start(c, Session.SOS, people, "SOS from Asha.", 0, 5);
            SafetyService.start(c);
            for (double lat : new double[] { 11.01684, 11.02684 }) {
                waitFor("position " + lat, 60, x -> {
                    Location l = new Location("gps");
                    l.setLatitude(lat); l.setLongitude(76.95583); l.setAccuracy(6);
                    l.setTime(System.currentTimeMillis()); l.setElapsedRealtimeNanos(SystemClock.elapsedRealtimeNanos());
                    lm.setTestProviderLocation("gps", l);
                    return x.has("fix") && Math.abs(x.optJSONObject("fix").optDouble("lat") - lat) < 1e-6;
                });
            }
        } finally {
            lm.removeTestProvider("gps");
        }
    }

    @Test
    public void missedCheckinIsSentWithTheScreenOff() throws Exception {
        Session.start(c, Session.CHECKIN, people, "ALERT: Asha did not check in.", System.currentTimeMillis() + 15_000, 5);
        SafetyService.start(c);
        InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("input keyevent KEYCODE_SLEEP").close();
        SystemClock.sleep(4_000);
        assertFalse(((PowerManager) c.getSystemService(Context.POWER_SERVICE)).isInteractive());
        assertFalse(Session.get(c).optBoolean("fired"));
        waitFor("alert sent", 60, x -> x.optBoolean("fired") && allSent(x));
    }
}
