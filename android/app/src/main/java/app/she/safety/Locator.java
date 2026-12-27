package app.she.safety;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Looper;
import androidx.core.content.ContextCompat;

/** Plain Android GPS. Works without internet and without Google Play services. */
@SuppressLint("MissingPermission")
final class Locator implements LocationListener {
    interface Sink { void on(Location l); }

    private final LocationManager lm;
    private final Context c;
    private final Sink sink;

    Locator(Context c, Sink sink) {
        this.c = c;
        this.sink = sink;
        lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
    }

    static boolean allowed(Context c) {
        return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    void start(long everyMs) {
        if (!allowed(c)) return;
        for (String p : lm.getAllProviders()) {
            if (LocationManager.PASSIVE_PROVIDER.equals(p)) continue;
            try {
                lm.requestLocationUpdates(p, everyMs, 0, this, Looper.getMainLooper());
            } catch (SecurityException | IllegalArgumentException ignored) {
                // This provider needs precise location, or doesn't exist. The others still count.
            }
        }
    }

    void stop() { lm.removeUpdates(this); }

    static Location last(Context c) {
        if (!allowed(c)) return null;
        LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        Location best = null;
        for (String p : lm.getAllProviders()) {
            try {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && better(l, best)) best = l;
            } catch (SecurityException ignored) { }
        }
        return best;
    }

    /** Newer wins, unless it is much less accurate and only slightly newer. */
    static boolean better(Location a, Location b) {
        if (b == null) return true;
        long newer = a.getTime() - b.getTime();
        if (newer > 60_000) return true;
        if (newer < -60_000) return false;
        return a.getAccuracy() <= b.getAccuracy() || (newer > 20_000 && a.getAccuracy() < 200);
    }

    @Override public void onLocationChanged(Location l) { sink.on(l); }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }
    // Android 10 and older call this; it has no default there.
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
}
