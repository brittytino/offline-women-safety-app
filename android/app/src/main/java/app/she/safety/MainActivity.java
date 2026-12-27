package app.she.safety;

import android.content.Intent;
import android.os.Bundle;
import android.content.SharedPreferences;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    static final String ACTION_SOS = "app.she.safety.SOS";
    /** Read once by the web layer, see SafetyPlugin.launchAction. */
    static volatile String pendingAction = "";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SafetyPlugin.class);
        if (savedInstanceState == null) remember(getIntent());
        super.onCreate(savedInstanceState);
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                recover(detail.didCrash());
                return true;
            }
        });
    }

    /**
     * The page's process can crash or be killed for memory. By default Android then kills the
     * whole app; here we reopen it instead. After a crash we stop using 3D, the likeliest cause.
     */
    private void recover(boolean crashed) {
        SharedPreferences p = getSharedPreferences("graphics", MODE_PRIVATE);
        long now = System.currentTimeMillis();
        boolean looping = now - p.getLong("at", 0) < 10_000 && !simpleGraphicsJustSet(p);
        SharedPreferences.Editor e = p.edit().putLong("at", now);
        if (crashed) e.putInt("simpleFor", BuildConfig.VERSION_CODE);
        e.commit();
        getWindow().getDecorView().post(looping ? this::finish : this::recreate);
    }

    private static boolean simpleGraphicsJustSet(SharedPreferences p) {
        return p.getInt("simpleFor", 0) != BuildConfig.VERSION_CODE;
    }

    /** Forgotten on update, so a fixed version gets 3D back. */
    static boolean simpleGraphics(android.content.Context c) {
        return !simpleGraphicsJustSet(c.getSharedPreferences("graphics", MODE_PRIVATE));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        remember(intent);
    }

    private static void remember(Intent i) {
        if (i != null && ACTION_SOS.equals(i.getAction())) pendingAction = "sos";
    }
}
