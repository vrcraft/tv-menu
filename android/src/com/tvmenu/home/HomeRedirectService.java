package com.tvmenu.home;

import android.accessibilityservice.AccessibilityService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.accessibility.AccessibilityEvent;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Makes the Home button open the TV menu.
 *
 * Google TV doesn't let a sideloaded app replace its home screen, so this
 * accessibility service watches for Google's home screen to appear and
 * immediately brings the menu up instead. (That's why Google's screen can
 * flash for a moment first.)
 *
 * The "Google TV Home" tile in the menu pauses this until you open some
 * other app, so you can still reach Google's own screens on purpose.
 */
public class HomeRedirectService extends AccessibilityService {

    /** Set by the "Google TV Home" tile; cleared once another app opens. */
    static volatile boolean paused = false;

    private Set<String> launchers = new HashSet<>();
    private long lastLaunch;

    // Google's home screen sometimes relaunches itself a few milliseconds after the
    // menu opens and lands on top of it. So after each Home press, look again a few
    // times and bring the menu back if Google's screen is still the one showing.
    private static final long[] RECHECK_MS = { 400, 1000, 2000, 3500 };
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable recheck = this::bringBackIfCovered;
    /** Home was pressed and nothing else has been opened since, so the menu should be up. */
    static volatile boolean wantMenu = false;

    @Override
    public void onCreate() {
        super.onCreate();
        CrashLog.install(this);
        IntroVideo.watch(this);
        IntroVideo.setOnWake(this::goToMenu);          // TV turned on: menu + intro video
    }

    @Override
    protected void onServiceConnected() {
        try {
            launchers = otherHomePackages(this);
            CrashLog.saveText(this, "Home button helper is ON (watching: " + launchers + ")");
        } catch (Exception ex) {
            CrashLog.save(this, "Home helper failed to start", ex);
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        try {
            handle(e);
        } catch (Exception ex) {
            CrashLog.save(this, "Home helper error", ex);
        }
    }

    private void handle(AccessibilityEvent e) {
        if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        CharSequence cs = e.getPackageName();
        if (cs == null) return;
        // An app you're leaving sends one last event up to half a second late, named after
        // a plain view (android.widget.FrameLayout). Only a real screen counts as "opened".
        String screen = String.valueOf(e.getClassName());
        if (screen.startsWith("android.widget.") || screen.startsWith("android.view.")) return;
        String pkg = cs.toString();
        if (pkg.equals(getPackageName())) return;

        if (launchers.contains(pkg)) {
            if (paused) return;
            long now = SystemClock.elapsedRealtime();
            if (now - lastLaunch < 1000) return; // don't fight in a loop
            lastLaunch = now;
            goToMenu();
        } else if (!pkg.equals("com.android.systemui") && !pkg.equals("android")) {
            wantMenu = false;
            handler.removeCallbacks(recheck);
            paused = false; // you went into some other app: Home goes to the menu again
        }
    }

    /** Opens the menu and makes sure it stays up for the next few seconds. */
    private void goToMenu() {
        paused = false;
        wantMenu = true;
        handler.removeCallbacks(recheck);
        for (long ms : RECHECK_MS) handler.postDelayed(recheck, ms);
        openMenu();
    }

    private void bringBackIfCovered() {
        if (paused || !wantMenu || MainActivity.showing) return;
        try {
            openMenu();
        } catch (Exception ex) {
            CrashLog.save(this, "Home helper error", ex);
        }
    }

    private void openMenu() {
        Intent i = new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
                .putExtra(MainActivity.EXTRA_FROM_HOME, true);
        startActivity(i);
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(recheck);
        IntroVideo.setOnWake(null);
        super.onDestroy();
    }

    @Override
    public void onInterrupt() { }

    /** Packages of the other home screens on the box (Google TV's launcher). */
    static Set<String> otherHomePackages(Context c) {
        Set<String> out = new HashSet<>();
        Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        List<ResolveInfo> list = c.getPackageManager()
                .queryIntentActivities(home, PackageManager.MATCH_ALL);
        for (ResolveInfo r : list) {
            String p = r.activityInfo.packageName;
            if (!p.equals(c.getPackageName()) && !p.equals("com.android.tv.settings")) out.add(p);
        }
        return out;
    }

    /** The other launcher's home screen, to open it on purpose. Prefers Google TV's. */
    static ComponentName googleHome(Context c) {
        Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        List<ResolveInfo> list = c.getPackageManager()
                .queryIntentActivities(home, PackageManager.MATCH_ALL);
        ComponentName fallback = null;
        for (ResolveInfo r : list) {
            String p = r.activityInfo.packageName;
            if (p.equals(c.getPackageName()) || p.equals("com.android.tv.settings")) continue;
            ComponentName cn = new ComponentName(p, r.activityInfo.name);
            if (p.contains("launcherx") || p.contains("tvlauncher")) return cn;
            if (fallback == null) fallback = cn;
        }
        return fallback;
    }

    /** Whether the user has turned this service on in Accessibility settings. */
    static boolean isEnabled(Context c) {
        String on = Settings.Secure.getString(c.getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        return on != null && on.contains(c.getPackageName() + "/");
    }
}
