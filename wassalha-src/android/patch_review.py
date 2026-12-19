import re

# ---------------- Server: private cache ----------------
p = 'src/eg/wassalha/Server.java'
s = open(p, encoding='utf-8').read()
s = s.replace('"Cache-Control: max-age=86400\\r\\n"', '"Cache-Control: private, max-age=86400\\r\\n"')
open(p, 'w', encoding='utf-8').write(s)

# ---------------- MainActivity ----------------
p = 'src/eg/wassalha/MainActivity.java'
t = open(p, encoding='utf-8').read()

# 2. media query: stable ordering + filter empty names in the query
old = '''            c = getContentResolver().query(mediaBase(kind), MEDIA_COLS, null, null,
                    android.provider.MediaStore.MediaColumns.DATE_ADDED + " DESC");'''
new = '''            String sel = android.provider.MediaStore.MediaColumns.DISPLAY_NAME + " IS NOT NULL AND "
                    + android.provider.MediaStore.MediaColumns.DISPLAY_NAME + " != ''";
            String order = android.provider.MediaStore.MediaColumns.DATE_ADDED + " DESC, "
                    + android.provider.MediaStore.MediaColumns._ID + " DESC";
            c = getContentResolver().query(mediaBase(kind), MEDIA_COLS, sel, null, order);'''
assert old in t, 'media order'
t = t.replace(old, new, 1)

# 5. Android 14 partial access counts as granted for images/video
old2 = '''    private boolean mediaAllowed(String kind) {
        try {
            if (Build.VERSION.SDK_INT >= 33) return checkSelfPermission(mediaPermission(kind)) == PackageManager.PERMISSION_GRANTED;
            return checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) { return false; }
    }'''
new2 = '''    private boolean mediaAllowed(String kind) {
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                if (checkSelfPermission(mediaPermission(kind)) == PackageManager.PERMISSION_GRANTED) return true;
                // Android 14+: the user may allow only the picked photos/videos
                if (Build.VERSION.SDK_INT >= 34 && ("image".equals(kind) || "video".equals(kind))) {
                    return checkSelfPermission("android.permission.READ_MEDIA_VISUAL_USER_SELECTED")
                            == PackageManager.PERMISSION_GRANTED;
                }
                return false;
            }
            return checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) { return false; }
    }'''
assert old2 in t, 'mediaAllowed'
t = t.replace(old2, new2, 1)

# 6. icon size clamped between 96 and 192 px
old3 = '''            int w = Math.max(1, d.getIntrinsicWidth());
            int h = Math.max(1, d.getIntrinsicHeight());'''
new3 = '''            int w = Math.max(96, Math.min(192, Math.max(1, d.getIntrinsicWidth())));
            int h = Math.max(96, Math.min(192, Math.max(1, d.getIntrinsicHeight())));'''
assert old3 in t, 'icon size'
t = t.replace(old3, new3, 1)

# 7. native removal of an app from the share list
anchor = '''        @JavascriptInterface
        public String getSettings() {'''
add = '''        @JavascriptInterface
        public void removeApp(String pkg) {
            if (server == null || pkg == null) return;
            java.util.List<Server.Item> items = server.itemsCopy();
            for (Server.Item it : items) {
                if (pkg.equals(it.pkg)) server.removeItem(it.id);
            }
        }

''' + anchor
assert anchor in t, 'settings anchor'
t = t.replace(anchor, add, 1)
open(p, 'w', encoding='utf-8').write(t)

# ---------------- app.js ----------------
p2 = 'assets/app.js'
j = open(p2, encoding='utf-8').read()

# 3. broken thumbnails fall back to a file-type glyph
old4 = '''      var pic = '<span class="mthumb"><img loading="lazy" src="' + thumbUrl(m.id, m.kind) + '" alt=""></span>';'''
new4 = '''      var pic = '<span class="mthumb"><img loading="lazy" src="' + thumbUrl(m.id, m.kind) +
        '" alt="" onerror="this.style.display=\\'none\\';this.parentNode.classList.add(\\'noimg\\');this.parentNode.setAttribute(\\'data-k\\',\\'' + esc(m.kind) + '\\')"></span>';'''
assert old4 in j, 'thumb img'
j = j.replace(old4, new4, 1)

# same for app icons
old5 = '''      var icon = '<img src="' + iconUrl(a.pkg) + '" loading="lazy" alt="">';'''
new5 = '''      var icon = '<img src="' + iconUrl(a.pkg) + '" loading="lazy" alt="" onerror="this.style.display=\\'none\\';this.parentNode.classList.add(\\'noimg\\')">';'''
assert old5 in j, 'app icon'
j = j.replace(old5, new5, 1)

# 4. selecting a thumbnail only toggles that card
old6 = '''    if (list) list.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('[data-mid]') : null;
      if (!li) return;
      var id = li.getAttribute('data-mid');
      mState.sel[id] = !mState.sel[id];
      renderMedia();
    });'''
new6 = '''    if (list) list.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('[data-mid]') : null;
      if (!li) return;
      var id = li.getAttribute('data-mid');
      mState.sel[id] = !mState.sel[id];
      li.classList.toggle('sel', !!mState.sel[id]);
    });'''
assert old6 in j, 'media click'
j = j.replace(old6, new6, 1)

# 7. one tap adds, second tap removes for real
old7 = '''  var appListEl = $('#appList'); if (appListEl) appListEl.addEventListener('click', function (e) {
    var li = e.target.closest ? e.target.closest('.approw') : null;
    if (!li) return;
    var pkg = li.getAttribute('data-pkg');
    if (!N || !N.addApps) { toast('من التطبيق بس'); return; }
    li.classList.add('sel');
    N.addApps(JSON.stringify([{ pkg: pkg }]));
    toast('اتضاف للشير');
    setTimeout(function () { show('send'); }, 350);
  });'''
new7 = '''  var appListEl = $('#appList'); if (appListEl) appListEl.addEventListener('click', function (e) {
    var li = e.target.closest ? e.target.closest('.approw') : null;
    if (!li) return;
    var pkg = li.getAttribute('data-pkg');
    if (!N || !N.addApps) { toast('من التطبيق بس'); return; }
    if (li.classList.contains('sel')) {
      li.classList.remove('sel');
      if (N.removeApp) N.removeApp(pkg);
      toast('اتشال من الإرسال');
      return;
    }
    li.classList.add('sel');
    N.addApps(JSON.stringify([{ pkg: pkg }]));
    toast('اتضاف للشير');
  });'''
assert old7 in j, 'app click'
j = j.replace(old7, new7, 1)
open(p2, 'w', encoding='utf-8').write(j)

# ---------------- css: fallback glyph ----------------
c = open('assets/style.css', encoding='utf-8').read()
c += '''
.mthumb.noimg,.approw.noimg img{display:block}
.mthumb.noimg::after{content:'\\1F4C4';display:grid;place-items:center;width:100%;height:100%;font-size:26px;color:#8fa0d0}
.mthumb.noimg[data-k="video"]::after{content:'\\1F3AC'}
.mthumb.noimg[data-k="audio"]::after{content:'\\1F3B5'}
.approw.noimg{position:relative}
'''
open('assets/style.css', 'w', encoding='utf-8').write(c)
print('review items applied')
