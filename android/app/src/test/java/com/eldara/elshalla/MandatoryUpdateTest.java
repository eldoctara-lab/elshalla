package com.eldara.elshalla;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.os.Looper;
import android.view.ViewGroup;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowAlertDialog;
import org.robolectric.shadows.ShadowLooper;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * The three rules the app has to follow on launch:
 * 1. up to date + network  -> the game opens, no update message at all
 * 2. newer build + network -> mandatory update screen, no way into the game
 * 3. no network            -> the game opens and no update request is even attempted
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 33)
public class MandatoryUpdateTest {

    /** Pretends the phone has a connection. */
    public static class OnlineActivity extends MainActivity {
        @Override boolean hasNetwork() { return true; }
    }

    /** Pretends airplane mode is on. */
    public static class OfflineActivity extends MainActivity {
        @Override boolean hasNetwork() { return false; }
    }

    private ServerSocket serverSocket;
    private Thread serverThread;
    private int port;
    private final AtomicInteger requests = new AtomicInteger();

    private static final String FEED_JSON =
            "{\"tag_name\":\"v99\",\"assets\":[{\"name\":\"Karkaba.apk\",\"browser_download_url\":\"%s\",\"size\":64}]}";
    /** A feed that says the newest release is older than what is installed. */
    static final String OLD_FEED_JSON =
            "{\"tag_name\":\"v1\",\"assets\":[{\"name\":\"Karkaba.apk\",\"browser_download_url\":\"%s\",\"size\":64}]}";

    @Before public void setUp() throws Exception {
        serverSocket = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
        port = serverSocket.getLocalPort();
        final String apkUrl = "http://127.0.0.1:" + port + "/apk";
        serverThread = new Thread(() -> {
            while (!serverSocket.isClosed()) {
                try (Socket socket = serverSocket.accept()) {
                    BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
                    String requestLine = in.readLine();
                    String path = requestLine == null ? "" : (requestLine.split(" ").length > 1 ? requestLine.split(" ")[1] : "");
                    String header;
                    while ((header = in.readLine()) != null && !header.isEmpty()) { /* drain */ }
                    requests.incrementAndGet();
                    byte[] body;
                    String type;
                    if (path.startsWith("/apk")) {
                        body = new byte[64];
                        type = "application/octet-stream";
                    } else if (path.startsWith("/oldfeed")) {
                        body = String.format(OLD_FEED_JSON, apkUrl).getBytes(StandardCharsets.UTF_8);
                        type = "application/json";
                    } else if (path.startsWith("/broken")) {
                        byte[] msg = "boom".getBytes(StandardCharsets.UTF_8);
                        String head = "HTTP/1.1 500 Server Error\r\nContent-Type: text/plain\r\nContent-Length: "
                                + msg.length + "\r\nConnection: close\r\n\r\n";
                        OutputStream out = socket.getOutputStream();
                        out.write(head.getBytes(StandardCharsets.UTF_8));
                        out.write(msg);
                        out.flush();
                        continue;
                    } else {
                        body = String.format(FEED_JSON, apkUrl).getBytes(StandardCharsets.UTF_8);
                        type = "application/json";
                    }
                    String head = "HTTP/1.1 200 OK\r\nContent-Type: " + type
                            + "\r\nContent-Length: " + body.length + "\r\nConnection: close\r\n\r\n";
                    OutputStream out = socket.getOutputStream();
                    out.write(head.getBytes(StandardCharsets.UTF_8));
                    out.write(body);
                    out.flush();
                } catch (IOException e) {
                    break;
                }
            }
        });
        serverThread.setDaemon(true);
        serverThread.start();
        requests.set(0);
    }

    @After public void tearDown() {
        try { serverSocket.close(); } catch (Throwable ignored) {}
        UpdateChecker.feedUrl = UpdateChecker.FEED;
        UpdateChecker.pagesApkUrl = UpdateChecker.PAGES_APK;
        UpdateChecker.latestPageUrl = UpdateChecker.LATEST_PAGE;
        UpdateChecker.useLongTimeouts();
    }

    private <T extends MainActivity> T launchAndWait(Class<T> type) {
        ActivityController<T> controller = Robolectric.buildActivity(type).setup();
        T activity = controller.get();
        ShadowLooper.idleMainLooper();
        long deadline = System.currentTimeMillis() + 12000;
        while (System.currentTimeMillis() < deadline) {
            ShadowLooper.idleMainLooper();
            if (activity.launchDecided && !activity.checking) break;
            try { Thread.sleep(100); } catch (InterruptedException ignored) {}
        }
        ShadowLooper.idleMainLooper();
        return activity;
    }

    private ViewGroup content(MainActivity a) {
        return a.findViewById(android.R.id.content);
    }

    private void pointFeedAt(String path) {
        UpdateChecker.feedUrl = "http://127.0.0.1:" + port + path;
        UpdateChecker.pagesApkUrl = "http://127.0.0.1:" + port + "/apk";
        UpdateChecker.latestPageUrl = "http://127.0.0.1:" + port + "/latest";
    }

    @Test public void newerBuildOnline_meansAMandatoryUpdateScreen() {
        pointFeedAt("/feed");
        MainActivity a = launchAndWait(OnlineActivity.class);

        assertTrue("the mandatory update screen must be showing", a.updateGateActive);
        assertNotNull(a.updateScreen);
        assertEquals("the update screen is what the user sees", a.updateScreen, content(a).getChildAt(0));
        assertFalse("the game must never be loaded in this case", a.webLoaded);

        a.onBackPressed();
        assertTrue("back must close the app", a.isFinishing());
        assertEquals("the game must not appear", a.updateScreen, content(a).getChildAt(0));
    }

    @Test public void noNetwork_opensTheGameAndNeverTouchesTheServer() {
        pointFeedAt("/feed");
        OfflineActivity a = launchAndWait(OfflineActivity.class);

        assertEquals("no request may be attempted without a connection", 0, requests.get());
        assertFalse("no update screen offline", a.updateGateActive);
        assertTrue("the game is open", a.gameOpened);
        assertEquals("the game is what the user sees", a.gameLayout, content(a).getChildAt(0));
        assertNull("offline never asks about updates", ShadowAlertDialog.getLatestAlertDialog());
    }

    @Test public void networkButServerFails_opensTheGameAfterTheSplash() {
        UpdateChecker.feedUrl = "http://127.0.0.1:" + port + "/broken";
        UpdateChecker.pagesApkUrl = "http://127.0.0.1:" + port + "/apk";
        UpdateChecker.latestPageUrl = "http://127.0.0.1:" + port + "/broken";
        MainActivity a = launchAndWait(OnlineActivity.class);

        assertFalse("a failing check must not block the game", a.updateGateActive);
        assertTrue("the game is open", a.gameOpened);
        assertEquals("the game is what the user sees", a.gameLayout, content(a).getChildAt(0));
        assertNull("no update dialog", ShadowAlertDialog.getLatestAlertDialog());
    }

    @Test public void alreadyUpToDateOnline_opensTheGameWithNoUpdateMessage() {
        pointFeedAt("/oldfeed");
        MainActivity a = launchAndWait(OnlineActivity.class);

        assertFalse("on the newest version there is no update screen", a.updateGateActive);
        assertTrue("the game is open", a.gameOpened);
        assertEquals("the game is what the user sees", a.gameLayout, content(a).getChildAt(0));
        assertNull("no update dialog on an automatic check", ShadowAlertDialog.getLatestAlertDialog());
    }

    @Test public void onlineLaunch_showsTheSplashInsteadOfTheGameWhileChecking() {
        pointFeedAt("/feed");
        ActivityController<OnlineActivity> controller = Robolectric.buildActivity(OnlineActivity.class).setup();
        OnlineActivity a = controller.get();
        ShadowLooper.idleMainLooper();

        assertNotNull("a splash must be up while the check runs", a.splashView);
        assertEquals("the splash covers the screen, not the game", a.splashView, content(a).getChildAt(0));
        assertFalse("the game must not be visible yet", a.webLoaded);
    }
}
