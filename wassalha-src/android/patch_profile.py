p = 'src/eg/wassalha/MainActivity.java'
s = open(p, encoding='utf-8').read()

# --- trusted device names ---
s = s.replace('''                                            public void onClick(android.content.DialogInterface d, int w) { yes[0] = true; trust(dev); latch.countDown(); }''',
'''                                            public void onClick(android.content.DialogInterface d, int w) { yes[0] = true; trust(dev, from); latch.countDown(); }''', 1)

old_trust = '''    private void trust(String dev) {
        if (dev == null || dev.length() == 0) return;
        try {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            java.util.Set<String> set = new java.util.HashSet<String>(sp.getStringSet("trusted", new java.util.HashSet<String>()));
            set.add(dev);
            sp.edit().putStringSet("trusted", set).apply();
        } catch (Throwable ignore) { }
    }'''
new_trust = '''    private void trust(String dev, String name) {
        if (dev == null || dev.length() == 0) return;
        try {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            java.util.Set<String> set = new java.util.HashSet<String>(sp.getStringSet("trusted", new java.util.HashSet<String>()));
            set.add(dev);
            sp.edit().putStringSet("trusted", set)
              .putString("dname_" + dev, name == null ? "" : name).apply();
        } catch (Throwable ignore) { }
    }'''
assert old_trust in s, 'trust'
s = s.replace(old_trust, new_trust, 1)

# device name from the profile
old_name = '''    private String deviceName() {
        try {
            return ((Build.MANUFACTURER == null ? "" : Build.MANUFACTURER) + " " + (Build.MODEL == null ? "" : Build.MODEL)).trim();
        } catch (Throwable t) { return "موبايل"; }
    }'''
new_name = '''    private String deviceName() {
        try {
            String custom = getSharedPreferences("nawelni", MODE_PRIVATE).getString("dname", "");
            if (custom != null && custom.length() > 0) return custom;
            return ((Build.MANUFACTURER == null ? "" : Build.MANUFACTURER) + " " + (Build.MODEL == null ? "" : Build.MODEL)).trim();
        } catch (Throwable t) { return "موبايل"; }
    }'''
assert old_name in s, 'deviceName'
s = s.replace(old_name, new_name, 1)

# --- profile + trusted devices bridge ---
anchor = '''        @JavascriptInterface
        public String getSettings() {'''
bridge = '''        @JavascriptInterface
        public String getProfile() {
            android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
            String name = sp.getString("uname", "");
            String photo = sp.getString("uphoto", "");
            return "{\\"name\\":\\"" + esc(name) + "\\",\\"photo\\":\\"" + photo + "\\",\\"device\\":\\"" + esc(deviceName()) + "\\"}";
        }

        @JavascriptInterface
        public void setProfile(String name, String device) {
            try {
                android.content.SharedPreferences.Editor e = getSharedPreferences("nawelni", MODE_PRIVATE).edit();
                if (name != null) e.putString("uname", name);
                if (device != null && device.length() > 0) e.putString("dname", device);
                e.apply();
            } catch (Throwable ignore) { }
        }

        @JavascriptInterface
        public void pickProfilePhoto() {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.setType("image/*");
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(i, REQ_PHOTO);
                } catch (Throwable ignore) { }
            }});
        }

        @JavascriptInterface
        public String trustedDevices() {
            StringBuilder sb = new StringBuilder("[");
            try {
                android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
                java.util.Set<String> set = sp.getStringSet("trusted", new java.util.HashSet<String>());
                boolean first = true;
                for (String d : set) {
                    if (!first) sb.append(',');
                    first = false;
                    sb.append("{\\"dev\\":\\"").append(esc(d)).append("\\",\\"name\\":\\"")
                      .append(esc(sp.getString("dname_" + d, ""))).append("\\"}");
                }
            } catch (Throwable ignore) { }
            return sb.append("]").toString();
        }

        @JavascriptInterface
        public void forgetDevice(String dev) {
            try {
                android.content.SharedPreferences sp = getSharedPreferences("nawelni", MODE_PRIVATE);
                java.util.Set<String> set = new java.util.HashSet<String>(sp.getStringSet("trusted", new java.util.HashSet<String>()));
                set.remove(dev);
                sp.edit().putStringSet("trusted", set).remove("k_" + dev).remove("dname_" + dev).apply();
            } catch (Throwable ignore) { }
        }

''' + anchor
assert anchor in s, 'settings anchor'
s = s.replace(anchor, bridge, 1)

# photo result
anchor2 = '''    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {'''
photo = '''    private static final int REQ_PHOTO = 9921;

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_PHOTO && res == RESULT_OK && data != null && data.getData() != null) {
            try {
                java.io.InputStream is = getContentResolver().openInputStream(data.getData());
                android.graphics.Bitmap b = android.graphics.BitmapFactory.decodeStream(is);
                if (is != null) is.close();
                if (b != null) {
                    int side = Math.min(b.getWidth(), b.getHeight());
                    android.graphics.Bitmap sq = android.graphics.Bitmap.createBitmap(b,
                            (b.getWidth() - side) / 2, (b.getHeight() - side) / 2, side, side);
                    android.graphics.Bitmap small = android.graphics.Bitmap.createScaledBitmap(sq, 160, 160, true);
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                    small.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, bo);
                    String b64 = android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP);
                    getSharedPreferences("nawelni", MODE_PRIVATE).edit().putString("uphoto", b64).apply();
                    js("window.onProfilePhoto&&window.onProfilePhoto('" + b64 + "')");
                }
            } catch (Throwable ignore) { }
        }
    }

''' + anchor2
assert anchor2 in s, 'activity result anchor'
s = s.replace(anchor2, photo, 1)

open(p, 'w', encoding='utf-8').write(s)
print('profile + trusted devices added')
