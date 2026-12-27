package app.she.safety;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.Application;
import android.content.Context;
import android.content.Intent;
import android.location.Location;
import android.telephony.SmsManager;
import androidx.test.core.app.ApplicationProvider;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.shadows.ShadowLooper;
import org.robolectric.shadows.ShadowSmsManager;

@RunWith(RobolectricTestRunner.class)
public class SafetyTest {
    private Application c;
    private ShadowSmsManager sms;
    private final JSONArray two = new JSONArray().put("+911111111111").put("+912222222222");

    @Before
    public void setUp() {
        c = ApplicationProvider.getApplicationContext();
        shadowOf(c).grantPermissions(Manifest.permission.SEND_SMS, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION);
        sms = shadowOf(SmsSender.manager(c));
        sms.clearLastSentMultipartTextMessageParams(); // reset() leaves this behind
        Session.clear(c);
    }

    private static Location at(double lat, long time) {
        Location l = new Location("gps");
        l.setLatitude(lat); l.setLongitude(77.5); l.setAccuracy(8); l.setTime(time);
        return l;
    }

    private String lastText() { return String.join("", sms.getLastSentMultipartTextMessageParams().getParts()); }

    private String state(String number) {
        return Session.get(c).optJSONObject("sends").optJSONObject(number).optString("state");
    }

    private void report(int result) throws Exception {
        for (android.app.PendingIntent p : sms.getLastSentMultipartTextMessageParams().getSentIntents()) p.send(result);
        ShadowLooper.idleMainLooper();
    }

    @Test
    public void sosTextsEveryContactWithLocation() throws Exception {
        long now = System.currentTimeMillis();
        Session.start(c, Session.SOS, two, "SOS from Asha.", 0, 5);
        Session.saveFix(c, at(11.01684, now));
        SmsSender.alertAll(c);
        assertEquals("SOS from Asha. I am at https://www.openstreetmap.org/?mlat=11.01684&mlon=77.50000&zoom=17 (within 8 m)", lastText());
        assertEquals("+912222222222", sms.getLastSentMultipartTextMessageParams().getDestinationAddress());
        assertEquals("sending", state("+911111111111"));
        report(Activity.RESULT_OK);
        assertEquals("sent", state("+912222222222"));
        assertEquals("sending", state("+911111111111"));
    }

    @Test
    public void sosGoesOutWithoutAnyLocation() {
        Session.start(c, Session.SOS, two, "SOS.", 0, 5);
        SmsSender.alertAll(c);
        assertEquals("SOS. Location not found yet.", lastText());
    }

    @Test
    public void failedTextIsRetriedUntilSent() throws Exception {
        Session.start(c, Session.SOS, new JSONArray().put("+911111111111"), "SOS.", 0, 5);
        SmsSender.alertAll(c);
        report(SmsManager.RESULT_ERROR_NO_SERVICE);
        assertEquals("failed", state("+911111111111"));
        SmsSender.retryFailed(c);
        assertEquals("sending", state("+911111111111"));
        report(Activity.RESULT_OK);
        assertEquals("sent", state("+911111111111"));
        sms.clearLastSentMultipartTextMessageParams();
        SmsSender.retryFailed(c);
        assertNull(sms.getLastSentMultipartTextMessageParams());
    }

    @Test
    public void resultFromAnOldSessionIsIgnored() throws Exception {
        Session.start(c, Session.SOS, two, "SOS.", 0, 5);
        long old = Session.get(c).optLong("id");
        SmsSender.alertAll(c);
        Session.start(c, Session.SOS, two, "SOS again.", 0, 5);
        SmsSender.alertAll(c);
        SmsSender.mark(c, old, "+911111111111", true);
        assertEquals("sending", state("+911111111111"));
    }

    @Test
    public void checkinFiresOnceAndOnlyWhenOverdue() {
        long due = System.currentTimeMillis() + 60_000;
        Session.start(c, Session.CHECKIN, two, "Asha did not check in.", due, 5);
        assertFalse(Session.claimExpiry(c, due - 1));
        assertTrue(Session.claimExpiry(c, due));
        assertFalse(Session.claimExpiry(c, due + 1));
    }

    @Test
    public void backupAlarmSendsWhenServiceIsGone() {
        Session.start(c, Session.CHECKIN, two, "Asha did not check in.", System.currentTimeMillis() - 1, 5);
        new CheckinAlarm().onReceive(c, new Intent());
        assertTrue(lastText().startsWith("Asha did not check in."));
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        assertNotNull("keeps retrying until sent", shadowOf(am).peekNextScheduledAlarm());
    }

    @Test
    public void rebootBeforeDeadlineSetsTheAlarmAgainAndStaysQuiet() {
        long due = System.currentTimeMillis() + 600_000;
        Session.start(c, Session.CHECKIN, two, "x", due, 5);
        new BootReceiver().onReceive(c, new Intent(Intent.ACTION_BOOT_COMPLETED));
        assertNull(sms.getLastSentMultipartTextMessageParams());
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        assertEquals(due + 5_000, shadowOf(am).peekNextScheduledAlarm().getTriggerAtMs());
    }

    @Test
    public void serviceSendsExpiredCheckinAndStopsWhenCleared() {
        Session.start(c, Session.CHECKIN, two, "Asha did not check in.", System.currentTimeMillis() + 1_000, 5);
        ServiceController<SafetyService> sc = Robolectric.buildService(SafetyService.class).create().startCommand(0, 1);
        ShadowLooper.idleMainLooper();
        assertNull(sms.getLastSentMultipartTextMessageParams());
        Session.edit(c, s -> s.put("deadline", System.currentTimeMillis() - 1));
        ShadowLooper.idleMainLooper(16, TimeUnit.SECONDS);
        assertTrue(lastText().startsWith("Asha did not check in."));
        Session.clear(c);
        ShadowLooper.idleMainLooper(16, TimeUnit.SECONDS);
        assertTrue(shadowOf(sc.get()).isStoppedBySelf());
        sc.destroy();
    }

    @Test
    public void locationUpdateRules() throws Exception {
        long t = 10_000_000;
        JSONObject s = new JSONObject().put("alertedAt", t).put("sentFixAt", 0).put("updateMinutes", 5);
        assertFalse("nothing new to say", SafetyService.updateDue(s, t + 600_000));
        s.put("fix", new JSONObject().put("at", t + 8_000));
        assertTrue("first real fix goes out fast", SafetyService.updateDue(s, t + 9_000));
        s.put("updates", 1).put("sentFixAt", t).put("alertedAt", t);
        assertFalse(SafetyService.updateDue(s, t + 60_000));
        assertTrue(SafetyService.updateDue(s, t + 300_000));
        s.put("updates", SafetyService.MAX_UPDATES);
        assertFalse(SafetyService.updateDue(s, t + 300_000));
    }

    @Test
    public void nothingIsSentWithoutPermission() {
        shadowOf(c).denyPermissions(Manifest.permission.SEND_SMS);
        Session.start(c, Session.SOS, two, "SOS.", 0, 5);
        SmsSender.alertAll(c);
        assertNull(sms.getLastSentMultipartTextMessageParams());
        assertEquals("failed", state("+911111111111"));
    }
}
