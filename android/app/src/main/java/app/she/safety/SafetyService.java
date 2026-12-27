package app.she.safety;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import org.json.JSONObject;

/** Keeps an SOS or check-in going with the screen off or the app closed. */
public class SafetyService extends Service {
    static final int TICK_MS = 15_000;
    static final int MAX_UPDATES = 24;
    private static final String CHANNEL = "active";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private Locator locator;
    private Location best;
    private PowerManager.WakeLock wake;
    private long lastRetry;

    static void start(Context c) {
        androidx.core.content.ContextCompat.startForegroundService(c, new Intent(c, SafetyService.class));
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        wake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "she:session");
        locator = new Locator(this, l -> {
            if (!Locator.better(l, best)) return;
            best = l;
            if (!Session.NONE.equals(Session.mode(Session.get(this)))) Session.saveFix(this, l);
        });
    }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        JSONObject s = Session.get(this);
        show(s);
        if (Session.NONE.equals(Session.mode(s))) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!wake.isHeld()) wake.acquire(24 * 3600_000L);
        locator.stop();
        locator.start(Session.alerting(s) ? 10_000 : 60_000);
        handler.removeCallbacksAndMessages(null);
        handler.post(this::tick);
        return START_STICKY;
    }

    private void tick() {
        long now = System.currentTimeMillis();
        if (Session.claimExpiry(this, now)) {
            SmsSender.alertAll(this);
            CheckinAlarm.cancel(this);
            locator.stop();
            locator.start(10_000);
        }
        JSONObject s = Session.get(this);
        if (Session.NONE.equals(Session.mode(s))) { stopSelf(); return; }
        show(s);
        if (Session.alerting(s)) step(this, s, now);
        handler.postDelayed(this::tick, TICK_MS);
    }

    /** One round of an active alert: retry failures, then send a newer location when due. */
    private void step(Context c, JSONObject s, long now) {
        if (now - lastRetry >= 30_000) {
            lastRetry = now;
            SmsSender.retryFailed(c);
        }
        if (updateDue(s, now)) {
            Session.edit(c, x -> x.put("updates", x.optInt("updates") + 1));
            SmsSender.updateAll(c);
        }
    }

    static boolean updateDue(JSONObject s, long now) {
        long fix = SmsSender.fixTime(s), sentFix = s.optLong("sentFixAt"), since = now - s.optLong("alertedAt");
        if (fix <= sentFix || s.optInt("updates") >= MAX_UPDATES) return false;
        // The alert left with an old or missing location: correct it as soon as we have a real one.
        boolean stale = s.optInt("updates") == 0 && (sentFix == 0 || s.optLong("alertedAt") - sentFix > 120_000);
        int every = s.optInt("updateMinutes", 5);
        return (stale && since > 5_000) || (every > 0 && since >= every * 60_000L);
    }

    private void show(JSONObject s) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Background activity", NotificationManager.IMPORTANCE_LOW);
            ch.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
            nm.createNotificationChannel(ch);
        }
        // Worded plainly on purpose: someone else may see this screen.
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(Session.alerting(s) ? "Running" : "Timer running")
            .setContentText("Tap to open")
            .setVisibility(NotificationCompat.VISIBILITY_SECRET)
            .setOngoing(true).setSilent(true).setContentIntent(open).build();
        int type = 0;
        if (Locator.allowed(this)) type = ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION;
        else if (Build.VERSION.SDK_INT >= 34) type = ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE;
        try {
            ServiceCompat.startForeground(this, 1, n, Build.VERSION.SDK_INT >= 29 ? type : 0);
        } catch (SecurityException e) {
            // Restarted by the system while in the background: location isn't allowed then,
            // but the timer and SMS must keep going with the last saved position.
            if (Build.VERSION.SDK_INT >= 34)
                ServiceCompat.startForeground(this, 1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        }
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        locator.stop();
        if (wake.isHeld()) wake.release();
        super.onDestroy();
    }
}
