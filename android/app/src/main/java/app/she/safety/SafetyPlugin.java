package app.she.safety;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.location.Location;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.Settings;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Iterator;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "Safety", permissions = {
    @Permission(alias = "sms", strings = { Manifest.permission.SEND_SMS }),
    @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
    @Permission(alias = "notifications", strings = { "android.permission.POST_NOTIFICATIONS" }),
})
public class SafetyPlugin extends Plugin {

    private JSObject granted() {
        JSObject o = new JSObject();
        o.put("sms", SmsSender.allowed(getContext()) && getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_TELEPHONY));
        o.put("location", Locator.allowed(getContext()));
        o.put("notifications", Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED);
        return o;
    }

    @PluginMethod
    public void permissions(PluginCall call) { call.resolve(granted()); }

    @PluginMethod
    public void requestPermissions2(PluginCall call) {
        String which = call.getString("which", "");
        if ("notifications".equals(which) && Build.VERSION.SDK_INT < 33) { call.resolve(granted()); return; }
        requestPermissionForAlias(which, call, "afterRequest");
    }

    @PermissionCallback
    private void afterRequest(PluginCall call) { call.resolve(granted()); }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", getContext().getPackageName(), null)));
        call.resolve();
    }

    private void seedFix() {
        Location l = Locator.last(getContext());
        if (l != null) Session.saveFix(getContext(), l);
    }

    @PluginMethod
    public void startSos(PluginCall call) {
        JSArray numbers = call.getArray("numbers", new JSArray());
        if (numbers.length() == 0) { call.reject("No contacts"); return; }
        if (!SmsSender.allowed(getContext())) { call.reject("SMS not allowed"); return; }
        Context c = getContext();
        CheckinAlarm.cancel(c);
        Session.start(c, Session.SOS, numbers, call.getString("text", "SOS"), 0, call.getInt("updateMinutes", 5));
        seedFix();
        // Send before anything else can go wrong; the service only adds retries and updates.
        SmsSender.alertAll(c);
        startService();
        call.resolve();
    }

    @PluginMethod
    public void startCheckin(PluginCall call) {
        JSArray numbers = call.getArray("numbers", new JSArray());
        long deadline = call.getLong("deadline", 0L);
        if (numbers.length() == 0) { call.reject("No contacts"); return; }
        if (!SmsSender.allowed(getContext())) { call.reject("SMS not allowed"); return; }
        if (deadline <= System.currentTimeMillis()) { call.reject("Deadline has passed"); return; }
        Session.start(getContext(), Session.CHECKIN, numbers, call.getString("text", ""), deadline, call.getInt("updateMinutes", 5));
        seedFix();
        CheckinAlarm.set(getContext(), deadline);
        startService();
        call.resolve();
    }

    private void startService() {
        try {
            SafetyService.start(getContext());
        } catch (RuntimeException ignored) {
            // Background start refused. The alert is out, and CheckinAlarm covers the timer.
        }
    }

    @PluginMethod
    public void extendCheckin(PluginCall call) {
        long d = call.getLong("deadline", 0L);
        JSONObject s = Session.get(getContext());
        if (!Session.CHECKIN.equals(Session.mode(s)) || s.optBoolean("fired")) { call.reject("No check-in is running"); return; }
        Session.edit(getContext(), x -> x.put("deadline", d));
        CheckinAlarm.set(getContext(), d);
        call.resolve();
    }

    @PluginMethod
    public void stopSession(PluginCall call) {
        Context c = getContext();
        JSONObject s = Session.get(c);
        String safe = call.getString("safeText");
        JSONArray n = s.optJSONArray("numbers");
        if (safe != null && Session.alerting(s) && n != null)
            for (int i = 0; i < n.length(); i++) SmsSender.send(c, n.optString(i), safe, null);
        CheckinAlarm.cancel(c);
        Session.clear(c);
        c.stopService(new Intent(c, SafetyService.class));
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        try {
            JSONObject s = Session.get(getContext());
            JSObject o = new JSObject();
            o.put("mode", Session.mode(s));
            for (String k : new String[] { "startedAt", "deadline", "fired", "fix" }) if (s.has(k)) o.put(k, s.get(k));
            JSArray sends = new JSArray();
            JSONObject all = s.optJSONObject("sends");
            if (all != null) for (Iterator<String> k = all.keys(); k.hasNext(); ) {
                String num = k.next();
                sends.put(new JSONObject(all.getJSONObject(num).toString()).put("number", num));
            }
            o.put("sends", sends);
            call.resolve(o);
        } catch (JSONException e) {
            call.reject("Could not read status", e);
        }
    }

    @PluginMethod
    public void sendTest(PluginCall call) {
        boolean ok = SmsSender.send(getContext(), call.getString("number", ""), call.getString("text", ""), null);
        JSObject o = new JSObject();
        o.put("ok", ok);
        call.resolve(o);
    }

    @PluginMethod
    public void getLocation(PluginCall call) {
        if (!Locator.allowed(getContext())) { call.reject("Location not allowed"); return; }
        Handler h = new Handler(Looper.getMainLooper());
        Locator[] box = new Locator[1];
        boolean[] done = { false };
        Locator.Sink finish = l -> {
            if (done[0]) return;
            done[0] = true;
            box[0].stop();
            try {
                call.resolve(l == null ? new JSObject() : JSObject.fromJSONObject(Session.fixJson(l)));
            } catch (JSONException e) {
                call.reject("Bad location", e);
            }
        };
        box[0] = new Locator(getContext(), l -> { if (l.getAccuracy() < 60) finish.on(l); });
        h.post(() -> box[0].start(1000));
        h.postDelayed(() -> finish.on(Locator.last(getContext())), call.getInt("timeout", 10000));
    }

    @PluginMethod
    public void pickContact(PluginCall call) {
        startActivityForResult(call, new Intent(Intent.ACTION_PICK, Phone.CONTENT_URI), "picked");
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult r) {
        JSObject o = new JSObject();
        Uri uri = r.getResultCode() == Activity.RESULT_OK && r.getData() != null ? r.getData().getData() : null;
        if (uri != null) {
            try (Cursor q = getContext().getContentResolver().query(uri, new String[] { Phone.DISPLAY_NAME, Phone.NUMBER }, null, null, null)) {
                if (q != null && q.moveToFirst()) { o.put("name", q.getString(0)); o.put("phone", q.getString(1)); }
            }
        }
        call.resolve(o);
    }

    /** Swaps the launcher icon and name between "SHE" and "Calculator". */
    @PluginMethod
    public void setDisguise(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        // Enable the new one first so there is never a moment with no way in.
        alias(on ? "LauncherCalculator" : "LauncherShe", true);
        alias(on ? "LauncherShe" : "LauncherCalculator", false);
        alias("SosTile", !on);
        call.resolve();
    }

    private void alias(String name, boolean on) {
        getContext().getPackageManager().setComponentEnabledSetting(
            new ComponentName(getContext(), "app.she.safety." + name),
            on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
            PackageManager.DONT_KILL_APP);
    }

    /** Blanks the app in the recent-apps list and blocks screenshots. */
    @PluginMethod
    public void setSecureScreen(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }

    @PluginMethod
    public void boostVolume(PluginCall call) {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        try {
            am.setStreamVolume(AudioManager.STREAM_MUSIC, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC), 0);
        } catch (SecurityException ignored) {
            // Do Not Disturb can forbid this; the siren still plays at the current volume.
        }
        call.resolve();
    }

    @PluginMethod
    public void addTile(PluginCall call) {
        JSObject o = new JSObject();
        boolean can = Build.VERSION.SDK_INT >= 33;
        o.put("asked", can);
        if (can) {
            getContext().getSystemService(android.app.StatusBarManager.class).requestAddTileService(
                new ComponentName(getContext(), SosTile.class), "SOS",
                android.graphics.drawable.Icon.createWithResource(getContext(), R.drawable.ic_tile),
                getContext().getMainExecutor(), r -> { });
        }
        call.resolve(o);
    }

    @PluginMethod
    public void graphics(PluginCall call) {
        JSObject o = new JSObject();
        o.put("ok", !MainActivity.simpleGraphics(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void launchAction(PluginCall call) {
        JSObject o = new JSObject();
        o.put("action", MainActivity.pendingAction);
        MainActivity.pendingAction = "";
        call.resolve(o);
    }

    @PluginMethod
    public void exit(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> getActivity().finishAndRemoveTask());
    }
}
