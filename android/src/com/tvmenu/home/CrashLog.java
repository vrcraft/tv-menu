package com.tvmenu.home;

import android.content.Context;
import android.content.SharedPreferences;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Remembers the last crash or problem so the menu can show it (we can't read
 * the box's logs over Orbi Guest). The menu shows it once, then it's cleared.
 */
final class CrashLog {
    private static final String PREFS = "crashlog";

    private CrashLog() { }

    /** Records any crash in this app's process before Android closes it. */
    static void install(Context c) {
        final Context app = c.getApplicationContext();
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        if (prev instanceof Handler) return;
        Thread.setDefaultUncaughtExceptionHandler(new Handler(app, prev));
    }

    static void save(Context c, String what, Throwable t) {
        StringWriter sw = new StringWriter();
        t.printStackTrace(new PrintWriter(sw));
        String trace = sw.toString();
        if (trace.length() > 1500) trace = trace.substring(0, 1500);
        saveText(c, what + ": " + trace);
    }

    static void saveText(Context c, String text) {
        String when = new SimpleDateFormat("MMM d h:mm a", Locale.US).format(new Date());
        prefs(c).edit().putString("last", when + " | " + text).commit();
    }

    /** Returns the saved problem (or "") and clears it. */
    static String takeLast(Context c) {
        String s = prefs(c).getString("last", "");
        prefs(c).edit().remove("last").apply();
        return s;
    }

    private static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static final class Handler implements Thread.UncaughtExceptionHandler {
        private final Context app;
        private final Thread.UncaughtExceptionHandler prev;

        Handler(Context app, Thread.UncaughtExceptionHandler prev) {
            this.app = app;
            this.prev = prev;
        }

        @Override
        public void uncaughtException(Thread t, Throwable e) {
            try { save(app, "Crash in " + t.getName(), e); } catch (Throwable ignored) { }
            if (prev != null) prev.uncaughtException(t, e);
        }
    }
}
