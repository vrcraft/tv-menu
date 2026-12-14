package com.tvmenu.home;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.provider.Settings;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * "Update app": downloads the newest TVMenu.apk from GitHub and installs it
 * with Android's PackageInstaller session API.
 *
 * Why not just use Downloader? Android 14 treats apps installed from a
 * downloaded file as "restricted" and won't let them turn on Accessibility
 * helpers (the Home button). Apps installed through a session like this one
 * aren't restricted, so updating through here unlocks the Home button helper.
 */
final class SelfUpdater {
    static final String APK_URL = "https://vrcraft.github.io/tv-menu/android/TVMenu.apk";

    private SelfUpdater() { }

    /** Returns a message for the menu to show. Runs the download in the background. */
    static String start(MainActivity a) {
        if (!a.getPackageManager().canRequestPackageInstalls()) {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + a.getPackageName()));
            a.start(i, "Couldn't open the install permission screen");
            return "Turn on TV Menu, press Back, then click Update app again";
        }
        new Thread(() -> {
            try {
                install(a);
            } catch (Exception e) {
                CrashLog.save(a, "Update failed", e);
                a.toast("Update failed: " + e.getMessage());
            }
        }, "self-update").start();
        return "Downloading the latest TV Menu app...";
    }

    private static void install(MainActivity a) throws Exception {
        PackageInstaller pi = a.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params =
                new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(a.getPackageName());
        int id = pi.createSession(params);
        PackageInstaller.Session session = pi.openSession(id);
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(APK_URL + "?t=" + System.currentTimeMillis())
                    .openConnection();
            c.setUseCaches(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            if (c.getResponseCode() != 200) throw new Exception("GitHub said " + c.getResponseCode());
            try (InputStream in = c.getInputStream();
                 OutputStream out = session.openWrite("TVMenu.apk", 0, c.getContentLengthLong())) {
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                session.fsync(out);
            }
            Intent done = new Intent(a, InstallResultReceiver.class);
            PendingIntent pend = PendingIntent.getBroadcast(a, id, done,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            a.toast("Installing... confirm on the next screen");
            session.commit(pend.getIntentSender());
        } finally {
            session.close();
        }
    }
}
