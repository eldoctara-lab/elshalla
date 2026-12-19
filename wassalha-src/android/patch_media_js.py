import re

# ---------------- app.js ----------------
p = 'assets/app.js'
s = open(p, encoding='utf-8').read()

# --- apps: one tap adds, icons come from our own /icon route ---
old_apps = '''    $('#appList').innerHTML = list.map(function (a) {
      var sel = st.sel[a.pkg] ? ' sel' : '';
      var icon = a.icon ? '<img src="data:image/png;base64,' + a.icon + '">' : '<img>';
      return '<li class="approw' + sel + '" data-pkg="' + esc(a.pkg) + '">' + icon +
        '<span class="meta"><b>' + esc(a.label) + '</b><small>' + fmt(a.size) +
        (a.splits ? ' · ' + a.splits + ' جزء' : '') + '</small></span>' +
        '<span class="chk">' + (st.sel[a.pkg] ? '✓' : '') + '</span></li>';
    }).join('');'''
new_apps = '''    $('#appList').innerHTML = list.map(function (a) {
      var sel = st.sel[a.pkg] ? ' sel' : '';
      var icon = '<img src="' + iconUrl(a.pkg) + '" loading="lazy" alt="">';
      return '<li class="approw' + sel + '" data-pkg="' + esc(a.pkg) + '">' + icon +
        '<span class="meta"><b>' + esc(a.label) + '</b><small>' + fmt(a.size) +
        (a.splits ? ' · ' + a.splits + ' جزء' : '') + '</small></span>' +
        '<span class="chk">' + (st.sel[a.pkg] ? '✓' : '') + '</span></li>';
    }).join('');'''
assert old_apps in s, 'apps render'
s = s.replace(old_apps, new_apps, 1)

# helper for asset urls
s = s.replace('''  // ---------------- apps ----------------''',
'''  function hostBase() {
    return (st.host && st.host.base) ? st.host.base : 'http://127.0.0.1:' + ((st.host && st.host.port) || 8080);
  }
  function iconUrl(pkg) {
    var t = (st.host && st.host.token) || '';
    return hostBase() + '/icon?pkg=' + encodeURIComponent(pkg) + '&t=' + encodeURIComponent(t);
  }
  function thumbUrl(id, kind) {
    var t = (st.host && st.host.token) || '';
    return hostBase() + '/thumb?id=' + encodeURIComponent(id) + '&kind=' + encodeURIComponent(kind) + '&t=' + encodeURIComponent(t);
  }

  // ---------------- apps ----------------''', 1)

# --- media: paged, thumbnails, permission gate ---
start = s.index('  // ---------------- media browsing ----------------')
end = s.index('  // ---------------- home: history + nearby + tiles ----------------')
new_media = '''  // ---------------- media browsing ----------------
  var mState = { kind: 'image', items: [], sel: {}, off: 0, more: true, loading: false, need: '' };

  function mediaTitle(k) { return k === 'video' ? 'فيديوهات' : k === 'audio' ? 'موسيقى' : 'صور'; }

  function renderMedia() {
    var ul = document.getElementById('mediaList');
    if (!ul) return;
    if (mState.need) {
      ul.innerHTML = '<li class="needbox"><b>محتاج إذن ' + mediaTitle(mState.kind) + '</b>' +
        '<small>من غير الإذن التطبيق مش شايف صورك وفيديوهاتك.</small>' +
        '<button class="btn primary small2" id="mediaPerm">سمّح بالوصول</button>' +
        '<button class="btn ghost small2" id="mediaPermSet">إعدادات التطبيق</button></li>';
      var b1 = document.getElementById('mediaPerm');
      if (b1) b1.addEventListener('click', function () {
        if (N && N.askMediaPermission) N.askMediaPermission(mState.kind); else toast('من التطبيق بس');
      });
      var b2 = document.getElementById('mediaPermSet');
      if (b2) b2.addEventListener('click', function () {
        if (N && N.openAppSettings) N.openAppSettings(); else toast('من التطبيق بس');
      });
      return;
    }
    if (!mState.items.length && !mState.loading) {
      ul.innerHTML = '<li class="needbox"><b>مفيش ' + mediaTitle(mState.kind) + ' على الموبايل</b><small>جرّب تاب تاني أو نزّل صورك الأول.</small></li>';
      return;
    }
    var html = mState.items.map(function (m, i) {
      var sel = mState.sel[m.id] ? ' sel' : '';
      var pic = '<span class="mthumb"><img loading="lazy" src="' + thumbUrl(m.id, m.kind) + '" alt=""></span>';
      return '<li class="mcard' + sel + '" data-mid="' + m.id + '">' + pic +
        '<span class="mname">' + esc(m.name) + '</span><small>' + fmt(m.size) + '</small></li>';
    }).join('');
    if (mState.more) html += '<li class="morebox"><button class="btn ghost small2" id="mediaMore">هات كمان</button></li>';
    ul.innerHTML = html;
    var more = document.getElementById('mediaMore');
    if (more) more.addEventListener('click', function () { loadMediaPage(true); });
  }

  function loadMediaPage(more) {
    if (!N || !N.mediaPage) { mState.need = ''; mState.items = []; renderMedia(); return; }
    if (mState.loading) return;
    mState.loading = true;
    if (!more) { mState.items = []; mState.sel = {}; mState.off = 0; mState.more = true; mState.need = ''; renderMedia(); }
    var raw = '';
    try { raw = N.mediaPage(mState.kind, mState.off, 60); } catch (e) { raw = ''; }
    var obj = {};
    try { obj = JSON.parse(raw) || {}; } catch (e) { obj = {}; }
    if (obj.need) { mState.need = obj.need; mState.loading = false; renderMedia(); return; }
    var got = obj.items || [];
    mState.off += got.length;
    mState.items = mState.items.concat(got);
    mState.more = got.length >= 60;
    mState.loading = false;
    renderMedia();
  }

  function loadMedia(kind) {
    mState.kind = kind || 'image';
    document.querySelectorAll('.mtab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-kind') === mState.kind); });
    var t = document.getElementById('mediaTitle');
    if (t) t.textContent = mediaTitle(mState.kind);
    loadMediaPage(false);
  }

  function initMedia() {
    document.querySelectorAll('.mtab').forEach(function (b) {
      b.addEventListener('click', function () { loadMedia(b.getAttribute('data-kind')); });
    });
    var list = document.getElementById('mediaList');
    if (list) list.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('[data-mid]') : null;
      if (!li) return;
      var id = li.getAttribute('data-mid');
      mState.sel[id] = !mState.sel[id];
      renderMedia();
    });
    var add = document.getElementById('addMediaBtn');
    if (add) add.addEventListener('click', function () {
      var pick = mState.items.filter(function (m) { return mState.sel[m.id]; });
      if (!pick.length) { toast('اختار حاجة الأول'); return; }
      if (!N || !N.addMedia) { toast('من التطبيق بس'); return; }
      N.addMedia(JSON.stringify(pick));
      mState.sel = {};
      setTimeout(function () { show('send'); }, 300);
    });
    window.onMediaPerm = function () { loadMediaPage(false); };
  }

'''
s = s[:start] + new_media + s[end:]

# media screen open -> load page
s = s.replace("""        else if (k === 'code') { show('send'); if (st.host) $('#linkBox').classList.remove('hidden'); }""",
"""        else if (k === 'code') { show('send'); if (st.host) $('#linkBox').classList.remove('hidden'); }""", 1)

open(p, 'w', encoding='utf-8').write(s)
print('app.js media+apps rewritten')
