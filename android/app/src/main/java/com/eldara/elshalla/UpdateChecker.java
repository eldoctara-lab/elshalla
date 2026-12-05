package com.eldara.elshalla;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import org.json.JSONArray;
import org.json.JSONObject;

/** Pure Java (no Android classes) so it can be tested on a plain JVM. */
public class UpdateChecker {
    public static final String FEED = "https://api.github.com/repos/eldoctara-lab/elshalla/releases/latest";
    public static final String PAGES_APK = "https://eldoctara-lab.github.io/elshalla/Karkaba.apk";
    public static final String ASSET_NAME = "Karkaba.apk";

    public static class Info {
        public int versionCode;
        public String tag;
        public String assetUrl;   // github release asset
        public String sha256;     // lower-case hex, may be null
        public long size;
    }

    public interface Progress { void onProgress(long done, long total); }

    static String readAll(InputStream in) throws Exception {
        java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
        byte[] buf = new byte[8192]; int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        return b.toString("UTF-8");
    }

    /** Version number from a tag like "v33" or "v33.0". Returns -1 if it is not a number. */
    public static int parseTag(String tag) {
        if (tag == null) return -1;
        String t = tag.trim();
        if (t.startsWith("v") || t.startsWith("V")) t = t.substring(1);
        int dot = t.indexOf('.');
        if (dot > 0) t = t.substring(0, dot);
        try { return Integer.parseInt(t); } catch (Exception e) { return -1; }
    }

    public static Info parseFeed(String json) throws Exception {
        JSONObject r = new JSONObject(json);
        Info i = new Info();
        i.tag = r.optString("tag_name");
        i.versionCode = parseTag(i.tag);
        JSONArray assets = r.optJSONArray("assets");
        if (assets != null) for (int k = 0; k < assets.length(); k++) {
            JSONObject a = assets.getJSONObject(k);
            if (ASSET_NAME.equals(a.optString("name"))) {
                i.assetUrl = a.optString("browser_download_url");
                i.size = a.optLong("size");
                String d = a.optString("digest", "");
                if (d.startsWith("sha256:")) i.sha256 = d.substring(7).toLowerCase();
            }
        }
        return i;
    }

    public static final String LATEST_PAGE = "https://github.com/eldoctara-lab/elshalla/releases/latest";

    /** API feed first; if it fails (rate limit, parse), read the tag from the releases/latest redirect. */
    public static Info fetchLatestRobust() throws Exception {
        String e1;
        try { return fetchLatest(FEED); } catch (Exception e) { e1 = String.valueOf(e.getMessage()); }
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(LATEST_PAGE).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(8000); c.setReadTimeout(10000);
            c.setRequestProperty("User-Agent", "Karkaba-App");
            int code = c.getResponseCode();
            String loc = c.getHeaderField("Location");
            c.disconnect();
            if (code / 100 != 3 || loc == null) throw new Exception("redirect http " + code);
            String tag = loc.substring(loc.lastIndexOf('/') + 1);
            Info i = new Info();
            i.tag = tag; i.versionCode = parseTag(tag);
            if (i.versionCode < 0) throw new Exception("bad tag " + tag);
            i.assetUrl = "https://github.com/eldoctara-lab/elshalla/releases/download/" + tag + "/" + ASSET_NAME;
            return i;
        } catch (Exception e2) {
            throw new Exception("api: " + e1 + " | fallback: " + e2.getMessage());
        }
    }

    public static Info fetchLatest(String feedUrl) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(feedUrl).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(10000);
        c.setRequestProperty("Accept", "application/vnd.github+json");
        c.setRequestProperty("User-Agent", "Karkaba-App");
        try {
            if (c.getResponseCode() != 200) throw new Exception("feed http " + c.getResponseCode());
            return parseFeed(readAll(c.getInputStream()));
        } finally { c.disconnect(); }
    }

    public static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        java.io.FileInputStream in = new java.io.FileInputStream(f);
        try { byte[] buf = new byte[65536]; int n; while ((n = in.read(buf)) > 0) md.update(buf, 0, n); }
        finally { in.close(); }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    static boolean tryDownload(String url, File out, long expectSize, Progress p) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(true);
            c.setConnectTimeout(10000); c.setReadTimeout(20000);
            c.setRequestProperty("User-Agent", "Karkaba-App");
            if (c.getResponseCode() != 200) { c.disconnect(); return false; }
            long total = c.getContentLengthLong();
            InputStream in = c.getInputStream();
            FileOutputStream fo = new FileOutputStream(out);
            byte[] buf = new byte[65536]; int n; long done = 0;
            while ((n = in.read(buf)) > 0) { fo.write(buf, 0, n); done += n; if (p != null) p.onProgress(done, total > 0 ? total : expectSize); }
            fo.close(); in.close(); c.disconnect();
            return expectSize <= 0 || out.length() == expectSize;
        } catch (Exception e) { return false; }
    }

    /** Downloads the APK (Pages copy first, then the release asset) and checks size and sha256. */
    public static File download(Info info, File dir, Progress p) throws Exception {
        dir.mkdirs();
        File out = new File(dir, "Karkaba-" + info.versionCode + ".apk");
        String[] urls = new String[] { PAGES_APK, info.assetUrl };
        for (String u : urls) {
            if (u == null || u.isEmpty()) continue;
            if (out.exists()) out.delete();
            if (!tryDownload(u, out, info.size, p)) continue;
            if (info.sha256 != null && !info.sha256.equals(sha256(out))) { out.delete(); continue; }
            return out;
        }
        throw new Exception("download failed or checksum mismatch");
    }
}
