package com.tvmenu.home;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import android.content.ComponentName;
import android.content.pm.ResolveInfo;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;

/**
 * Full-screen WebView that shows the TV menu.
 *
 * Where the menu comes from:
 *  - If res/values/strings.xml has a menu_url, it loads the menu from there
 *    (GitHub Pages), so menu changes show up without reinstalling the app.
 *  - If that's empty, or the internet is down and nothing is cached, it uses
 *    the copy of the menu bundled inside the app (assets/menu).
 */
public class MainActivity extends Activity {

    static final String EXTRA_FROM_HOME = "fromHome";
    private static final String BUNDLED = "file:///android_asset/menu/index.html";
    // Re-check for menu updates when coming back to the menu after this long.
    private static final long REFRESH_AFTER_MS = 5 * 60 * 1000;

    /** True while the menu is the app on screen (the Home helper checks this). */
    static volatile boolean showing = false;

    private WebView web;
    private IntroVideo intro;
    private String menuUrl;
    private long lastLoad;
    private boolean usingBundled;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        CrashLog.install(this);
        menuUrl = getString(R.string.menu_url).trim();

        web = new WebView(this);
        web.setBackgroundColor(0xFF141414);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);

        web.addJavascriptInterface(new Bridge(this), "AndroidTV");
        web.setWebViewClient(new MenuClient(this));

        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(web);
        setContentView(root);
        intro = new IntroVideo(this, root);
        hideSystemBars();
        loadMenu();
        web.requestFocus();
    }

    private void loadMenu() {
        lastLoad = SystemClock.elapsedRealtime();
        if (menuUrl.isEmpty()) {
            loadBundled();
            return;
        }
        usingBundled = false;
        // Online: always fetch the newest menu. Offline: use the saved copy.
        web.getSettings().setCacheMode(isOnline()
                ? WebSettings.LOAD_NO_CACHE
                : WebSettings.LOAD_CACHE_ELSE_NETWORK);
        web.loadUrl(menuUrl);
    }

    private void loadBundled() {
        usingBundled = true;
        web.loadUrl(BUNDLED);
    }

    private boolean isOnline() {
        ConnectivityManager cm = getSystemService(ConnectivityManager.class);
        if (cm == null || cm.getActiveNetwork() == null) return false;
        NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
        return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private void hideSystemBars() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    protected void onResume() {
        super.onResume();
        showing = true;
        hideSystemBars();
        web.requestFocus();
        if (SystemClock.elapsedRealtime() - lastLoad > REFRESH_AFTER_MS) loadMenu();
        intro.playIfDue();
    }

    @Override
    protected void onPause() {
        showing = false;
        super.onPause();
    }

    // Left the menu (or the TV turned off) during the intro: don't keep playing.
    @Override
    protected void onStop() {
        intro.covered();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        intro.destroy();
        super.onDestroy();
    }

    /** The intro video finished or was skipped: slide the tiles in. */
    void introEnded() {
        web.requestFocus();
        js("window.Menu && Menu.resetTiles()");
    }

    // Home pressed while the menu is the Home app: jump back to the first tile.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        js("window.Menu && Menu.home()");
    }

    // The remote's Back button goes to the menu (jump to first tile) instead of closing the app.
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (intro.handleKey(e)) return true;
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (e.getAction() == KeyEvent.ACTION_UP) js("window.Menu && Menu.home()");
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    void toast(String msg) {
        js("window.Menu && Menu.toast(" + JSONObject.quote(msg) + ")");
    }

    void start(Intent i, String failMsg) {
        HomeRedirectService.wantMenu = false; // a tile is opening something: don't pull the menu back
        runOnUiThread(() -> {
            try {
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (ActivityNotFoundException | SecurityException ex) {
                toast(failMsg);
            }
        });
    }

    // Static nested classes (not inner) on purpose: d8 34 crashes on the
    // inner-class constructors that Java 21's javac produces.
    private static class MenuClient extends WebViewClient {
        private final MainActivity a;
        MenuClient(MainActivity a) { this.a = a; }

        @Override
        public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError err) {
            // The online menu couldn't load at all: fall back to the bundled copy.
            if (req.isForMainFrame() && !a.usingBundled) a.loadBundled();
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            return false; // keep menu navigation inside the app
        }
    }

    /** What the menu's JavaScript can call, as window.AndroidTV. */
    private static class Bridge {
        private final MainActivity a;
        Bridge(MainActivity a) { this.a = a; }

        @JavascriptInterface
        public void launchApp(String pkg) {
            PackageManager pm = a.getPackageManager();
            Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
            if (i == null) i = pm.getLaunchIntentForPackage(pkg);
            if (i == null) {
                a.toast("That app isn't installed (" + pkg + ")");
                return;
            }
            a.start(i, "Couldn't open " + pkg);
        }

        @JavascriptInterface
        public void openUrl(String url) {
            a.start(new Intent(Intent.ACTION_VIEW, Uri.parse(url)), "Nothing can open " + url);
        }

        @JavascriptInterface
        public void openSettings() {
            a.start(new Intent(Settings.ACTION_SETTINGS), "Couldn't open Settings");
        }

        @JavascriptInterface
        public void reload() {
            a.runOnUiThread(a::loadMenu);
        }

        @JavascriptInterface
        public boolean isInstalled(String pkg) {
            PackageManager pm = a.getPackageManager();
            return pm.getLeanbackLaunchIntentForPackage(pkg) != null
                    || pm.getLaunchIntentForPackage(pkg) != null;
        }

        /**
         * "My PC" tile: goes straight to the PC's desktop in Moonlight. Which PC is
         * stored on the box (set over the cable, so it never goes on GitHub):
         *   adb shell settings put global tvmenu_pc_uuid <id from Sunshine>
         * Without it, Moonlight opens on its list of PCs.
         */
        @JavascriptInterface
        public void openPc() {
            String uuid = Settings.Global.getString(a.getContentResolver(), "tvmenu_pc_uuid");
            if (uuid == null || uuid.isEmpty() || !isInstalled("com.limelight")) {
                launchApp("com.limelight");
                return;
            }
            Intent i = new Intent()
                    .setClassName("com.limelight", "com.limelight.ShortcutTrampoline")
                    .putExtra("UUID", uuid)
                    .putExtra("AppName", "Desktop")
                    .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK);
            a.start(i, "Couldn't open Moonlight");
        }

        /** Opens Google TV's own home screen, and lets it stay until another app opens. */
        @JavascriptInterface
        public void openGoogleHome() {
            ComponentName cn = HomeRedirectService.googleHome(a);
            if (cn == null) {
                a.toast("Couldn't find Google TV's home screen");
                return;
            }
            HomeRedirectService.paused = true;
            Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).setComponent(cn);
            a.start(i, "Couldn't open Google TV's home screen");
        }

        /** Opens Settings > Accessibility, where the Home button helper is turned on. */
        @JavascriptInterface
        public void openAccessibilitySettings() {
            a.start(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS), "Couldn't open Accessibility settings");
        }

        @JavascriptInterface
        public boolean homeButtonEnabled() {
            return HomeRedirectService.isEnabled(a);
        }

        /** Every app on the box that shows up on a TV home screen: [{label, pkg}], sorted by name. */
        @JavascriptInterface
        public String listApps() {
            PackageManager pm = a.getPackageManager();
            Intent q = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER);
            List<ResolveInfo> list = pm.queryIntentActivities(q, 0);
            java.util.TreeMap<String, String> sorted = new java.util.TreeMap<>(String.CASE_INSENSITIVE_ORDER);
            for (ResolveInfo r : list) {
                String pkg = r.activityInfo.packageName;
                if (pkg.equals(a.getPackageName())) continue;
                sorted.put(String.valueOf(r.loadLabel(pm)) + "\u0000" + pkg, pkg);
            }
            JSONArray out = new JSONArray();
            for (java.util.Map.Entry<String, String> en : sorted.entrySet()) {
                try {
                    out.put(new JSONObject()
                            .put("label", en.getKey().substring(0, en.getKey().indexOf('\u0000')))
                            .put("pkg", en.getValue()));
                } catch (org.json.JSONException ignored) { }
            }
            return out.toString();
        }

        /** "Update app" tile: reinstalls the newest app from GitHub (unlocks the Home helper). */
        @JavascriptInterface
        public String selfUpdate() {
            return SelfUpdater.start(a);
        }

        /** The last crash/problem the app recorded, or "" (cleared once read). */
        @JavascriptInterface
        public String lastProblem() {
            return CrashLog.takeLast(a);
        }

        @JavascriptInterface
        public String source() {
            return a.usingBundled ? "bundled" : "online";
        }
    }
}
