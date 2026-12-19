p = 'src/eg/wassalha/MainActivity.java'
s = open(p, encoding='utf-8').read()

# workers() honours the setting
old = '''    private int workers() {
        int cores = Runtime.getRuntime().availableProcessors();
        return cores >= 4 ? 6 : 4;
    }'''
new = '''    private int workers() {
        int w = getSharedPreferences("nawelni", MODE_PRIVATE).getInt("workers", 0);
        if (w >= 4 && w <= 8) return w;
        int cores = Runtime.getRuntime().availableProcessors();
        return cores >= 4 ? 6 : 4;
    }

    private int speedLimitMBps() {
        return getSharedPreferences("nawelni", MODE_PRIVATE).getInt("limitMBps", 0);
    }'''
assert old in s, 'workers'
s = s.replace(old, new, 1)

# settings bridge
old2 = '''        @JavascriptInterface
        public void askMediaPermission(String kind) { MainActivity.this.requestMediaPermission(kind); }'''
new2 = '''        @JavascriptInterface
        public void askMediaPermission(String kind) { MainActivity.this.requestMediaPermission(kind); }

        @JavascriptInterface
        public String getSettings() {
            String ver = "";
            try { ver = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Throwable ignore) { }
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            return "{\\"workers\\":" + workers()
                 + ",\\"limitMBps\\":" + sp.getInt("limitMBps", 0)
                 + ",\\"notif\\":" + sp.getBoolean("notif", true)
                 + ",\\"saveDir\\":\\"" + esc("التنزيلات / Wassalha") + "\\""
                 + ",\\"version\\":\\"" + esc(ver) + "\\""
                 + ",\\"android\\":\\"" + esc(Build.VERSION.RELEASE == null ? "" : Build.VERSION.RELEASE) + "\\"}";
        }

        @JavascriptInterface
        public void setSetting(String key, String value) {
            try {
                android.content.SharedPreferences.Editor e = getSharedPreferences("nawelni", MODE_PRIVATE).edit();
                if ("workers".equals(key)) e.putInt("workers", Integer.parseInt(value));
                else if ("limitMBps".equals(key)) e.putInt("limitMBps", Integer.parseInt(value));
                else if ("notif".equals(key)) e.putBoolean("notif", "1".equals(value) || "true".equals(value));
                e.apply();
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public String clearTemp() {
            long freed = 0;
            try {
                File[] fs = getCacheDir().listFiles();
                if (fs != null) for (File f : fs) { long n = f.length(); if (f.delete()) freed += n; }
                File inbox = new File(getFilesDir(), "inbox");
                File[] parts = inbox.listFiles();
                if (parts != null) for (File f : parts) { long n = f.length(); if (f.delete()) freed += n; }
            } catch (Throwable ignore) { }
            return String.valueOf(freed);
        }

        @JavascriptInterface
        public void checkUpdateNow() { checkUpdate(); }'''
assert old2 in s, 'media bridge'
s = s.replace(old2, new2, 1)

# speed limit inside the parallel sender: sleep after each part when a limit is set
old3 = '''                            done.add(i);
                            long now = sent.addAndGet(len);'''
new3 = '''                            done.add(i);
                            long now = sent.addAndGet(len);
                            int lim = speedLimitMBps();
                            if (lim > 0) {
                                long should = (len * 1000L) / (lim * 1048576L);
                                long took = System.currentTimeMillis() - partStart;
                                if (should > took) { try { Thread.sleep(should - took); } catch (Throwable ignore) { } }
                            }'''
assert old3 in s, 'part done'
s = s.replace(old3, new3, 1)

# remember when the part started
old4 = '''                            String u = partBase + "&name=" + URLEncoder.encode(it.name, "UTF-8")'''
new4 = '''                            long partStart = System.currentTimeMillis();
                            String u = partBase + "&name=" + URLEncoder.encode(it.name, "UTF-8")'''
assert old4 in s, 'part start'
s = s.replace(old4, new4, 1)

open(p, 'w', encoding='utf-8').write(s)
print('settings bridge added')
