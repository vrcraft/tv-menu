package com.tvmenu.home;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.KeyEvent;
import android.widget.FrameLayout;
import android.widget.VideoView;

import java.io.File;

/**
 * Plays the intro video over the menu each time the TV turns on (the box wakes
 * up or restarts), but not when you just come back to the menu from an app.
 *
 * The video lives only on the box, so it never goes on the public site. Put it there
 * over the cable (it survives app updates, but not an uninstall):
 *   adb push beatlestvintro.mp4 /sdcard/Android/data/com.tvmenu.home/files/
 */
final class IntroVideo {
    private static final String FILE = "beatlestvintro.mp4";
    // Gives the TV a moment to show a picture before the video starts.
    private static final long START_DELAY_MS = 1500;
    private static final long GIVE_UP_MS = 60000;      // never get stuck

    /** The TV just turned on and the video hasn't played yet. */
    private static boolean due = false;
    private static boolean watching = false;
    private static Runnable onWake;                    // set by the Home helper: opens the menu
    private static IntroVideo active;                  // the menu's player, while it exists

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final MainActivity a;
    private final FrameLayout root;
    private final Runnable begin = this::begin;
    private final Runnable stop = this::stop;
    private FrameLayout screen;
    private long startedAt;
    private boolean pressed;
    private VideoView video;

    IntroVideo(MainActivity a, FrameLayout root) {
        this.a = a;
        this.root = root;
        active = this;
        watch(a);
    }

    static void setOnWake(Runnable r) { onWake = r; }

    /** Starts listening for the TV turning on. Safe to call more than once. */
    static void watch(Context c) {
        if (watching) return;
        watching = true;
        // Android starts the Home helper right after the box restarts.
        if (SystemClock.elapsedRealtime() < 3 * 60 * 1000) due = true;
        c.getApplicationContext().registerReceiver(new Wake(), new IntentFilter(Intent.ACTION_SCREEN_ON));
    }

    private static final class Wake extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            due = true;
            if (MainActivity.showing && active != null) active.playIfDue();
            else if (onWake != null) onWake.run();
        }
    }

    boolean playing() { return screen != null; }

    /** Called when the menu comes on screen. */
    void playIfDue() {
        if (!due || playing()) return;
        due = false;
        pressed = false;
        startedAt = SystemClock.elapsedRealtime();
        if (!file().canRead()) return;                 // no video on the box: just the menu
        screen = new FrameLayout(a);
        screen.setBackgroundColor(Color.BLACK);
        root.addView(screen, new FrameLayout.LayoutParams(-1, -1));
        handler.postDelayed(begin, START_DELAY_MS);
        handler.postDelayed(stop, GIVE_UP_MS);
    }

    private File file() { return new File(a.getExternalFilesDir(null), FILE); }

    private void begin() {
        if (!playing()) return;
        video = new VideoView(a);
        video.setFocusable(false);
        video.setOnCompletionListener(mp -> stop());
        video.setOnErrorListener((mp, what, extra) -> {
            CrashLog.saveText(a, "Intro video didn't play (" + what + ", " + extra + ")");
            stop();
            return true;
        });
        screen.addView(video, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));
        video.setVideoPath(file().getPath());
        video.start();
    }

    void stop() {
        handler.removeCallbacks(begin);
        handler.removeCallbacks(stop);
        if (!playing()) return;
        if (video != null) video.stopPlayback();
        root.removeView(screen);
        screen = null;
        video = null;
        a.introEnded();
    }

    /**
     * Something covered the menu. Right after the TV turns on that's usually Google's
     * home screen jumping in front, so start over once the menu is back.
     */
    void covered() {
        if (playing() && SystemClock.elapsedRealtime() - startedAt < 6000) due = true;
        stop();
    }

    void destroy() {
        stop();
        if (active == this) active = null;
    }

    /** While the video plays, any button except volume skips it (and does nothing else). */
    boolean handleKey(KeyEvent e) {
        if (!playing()) return false;
        int k = e.getKeyCode();
        if (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN
                || k == KeyEvent.KEYCODE_VOLUME_MUTE) return false;
        // Skip on release, so the menu underneath never sees half of the press.
        // A release without a press is the button that turned the TV on.
        if (e.getAction() == KeyEvent.ACTION_DOWN) pressed = true;
        else if (pressed) { pressed = false; stop(); }
        return true;
    }
}
