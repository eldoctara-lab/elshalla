p = 'assets/app.js'
s = open(p, encoding='utf-8').read()

start = s.index('  // ---------------- settings + profile ----------------')
end = s.index('  // ---------------- splash ----------------')
new = r'''  // ---------------- settings + profile ----------------
  function applyTheme(mode, scale) {
    var light = mode === 'light' || (mode === 'auto' && window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: light)').matches);
    document.body.classList.toggle('light', !!light);
    if (scale) document.documentElement.style.setProperty('--fscale', scale);
  }

  function segPick(sel, attr, value, onPick) {
    var btns = document.querySelectorAll(sel + ' button');
    Array.prototype.forEach.call(btns, function (b) {
      b.classList.toggle('on', String(b.getAttribute(attr)) === String(value));
      b.onclick = function () {
        Array.prototype.forEach.call(btns, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        onPick(b.getAttribute(attr));
      };
    });
  }

  function fmtBytes(n) {
    n = n || 0;
    if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' ج.ب';
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' م.ب';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' ك.ب';
    return n + ' بايت';
  }

  function renderPerms(list) {
    var ul = $('#permList');
    if (!ul) return;
    ul.innerHTML = list.map(function (p) {
      return '<li class="setrow"><span>' + esc(p.label) + '</span>' +
        (p.ok ? '<span class="okpill">مسموح</span>'
              : '<button class="btn ghost tiny" data-perm="' + esc(p.id) + '">سمّح</button>') + '</li>';
    }).join('');
  }

  function loadPerms() {
    if (!N || !N.permissionsState) return;
    var list = [];
    try { list = JSON.parse(N.permissionsState()) || []; } catch (e) { list = []; }
    renderPerms(list);
  }

  function loadStats() {
    if (!N || !N.stats) return;
    var v = {};
    try { v = JSON.parse(N.stats()) || {}; } catch (e) { v = {}; }
    var f = $('#stFiles'), b = $('#stBytes'), sp = $('#stSpeed'), sd = $('#stSplit');
    if (f) f.textContent = (v.files || 0);
    if (b) b.textContent = fmtBytes(v.bytes || 0);
    if (sp) {
      var secs = (v.ms || 0) / 1000;
      sp.textContent = secs > 0 ? ((v.bytes || 0) / 1048576 / secs).toFixed(1) + ' م.ب/ث' : '—';
    }
    if (sd) sd.textContent = fmtBytes(v.sent || 0) + ' / ' + fmtBytes(v.recv || 0);
  }

  function renderSetHist() {
    var ul = $('#setHist');
    if (!ul) return;
    var l = hRead();
    if (!l.length) { ul.innerHTML = '<li class="dim">لسه مفيش نقلات</li>'; return; }
    ul.innerHTML = l.map(function (h) {
      return '<li class="setrow"><span>' + esc(h.n) + '</span><span class="dim">' +
        (h.d === 'in' ? 'وصل' : 'اتبعت') + ' · ' + fmt(h.s) + ' · ' + ago(h.t) + '</span></li>';
    }).join('');
  }

  function loadSettings() {
    if (!N || !N.getSettings) return;
    var v = {};
    try { v = JSON.parse(N.getSettings()) || {}; } catch (e) { v = {}; }
    applyTheme(v.theme || 'dark', v.fontScale || '1');

    segPick('#segWorkers', 'data-w', v.workers, function (w) {
      if (N && N.setSetting) N.setSetting('workers', w);
      toast('عدد الاتصالات: ' + w);
    });
    segPick('#segTheme', 'data-th', v.theme || 'dark', function (t) {
      if (N && N.setSetting) N.setSetting('theme', t);
      applyTheme(t, v.fontScale || '1');
    });
    segPick('#segFont', 'data-f', v.fontScale || '1', function (f) {
      if (N && N.setSetting) N.setSetting('fontScale', f);
      applyTheme(v.theme || 'dark', f);
    });
    segPick('#segTtl', 'data-t', v.pinTtl || 5, function (t) {
      if (N && N.setPinTtl) N.setPinTtl(t);
      toast('صلاحية الكود: ' + t + ' دقايق');
    });

    var li = $('#limitInput');
    if (li) {
      li.value = v.limitMBps || 0;
      li.onchange = function () { if (N && N.setSetting) N.setSetting('limitMBps', li.value || '0'); };
    }
    settingToggle($('#notifBtn'), v.notif !== false);
    settingToggle($('#soundBtn'), v.sound !== false);
    var nb = $('#notifBtn');
    if (nb) nb.onclick = function () {
      var on = !nb.classList.contains('on');
      settingToggle(nb, on);
      if (N && N.setSetting) N.setSetting('notif', on ? '1' : '0');
    };
    var sb = $('#soundBtn');
    if (sb) sb.onclick = function () {
      var on = !sb.classList.contains('on');
      settingToggle(sb, on);
      if (N && N.setSetting) N.setSetting('sound', on ? '1' : '0');
    };

    var sd = $('#saveDir'); if (sd) sd.textContent = v.saveDir || 'التنزيلات / Wassalha';
    var av = $('#aboutVer'); if (av) av.textContent = 'ناولني ' + (v.version || '') + ' · أندرويد ' + (v.android || '');
    var ci = $('#chunkInfo'); if (ci) ci.textContent = (v.chunkMB || 4) + ' م.ب';
    var np = $('#netPort'); if (np && st.host) np.textContent = String(st.host.port || '—');

    loadProfile();
    loadTrusted();
    loadPerms();
    loadStats();
    renderSetHist();
    refreshHotspotInfo();
  }

  function refreshHotspotInfo() {
    if (!N || !N.hotspotState) return;
    try {
      var v = JSON.parse(N.hotspotState());
      var s1 = $('#hsSsid'), p1 = $('#hsPass');
      if (s1) s1.textContent = v.on ? (v.ssid || '—') : 'مقفولة';
      if (p1) p1.textContent = v.on ? (v.pass || '—') : '—';
    } catch (e) { }
  }

  function loadProfile() {
    if (!N || !N.getProfile) return;
    var p = {};
    try { p = JSON.parse(N.getProfile()) || {}; } catch (e) { p = {}; }
    var n = $('#profName'), d = $('#profDevice'), ph = $('#profPhoto');
    if (n) n.value = p.name || '';
    if (d) d.value = p.device || '';
    if (ph) {
      if (p.photo) ph.innerHTML = '<img src="data:image/jpeg;base64,' + p.photo + '" alt="">';
      else ph.textContent = (p.name || '؟').slice(0, 1);
    }
  }

  function loadTrusted() {
    var ul = $('#trustedList');
    if (!ul) return;
    var list = [];
    try { list = JSON.parse(N.trustedDevices()) || []; } catch (e) { list = []; }
    if (!list.length) { ul.innerHTML = '<li class="dim">لسه مفيش أجهزة موثوقة. أول مرة تقبل جهاز هيظهر هنا.</li>'; return; }
    ul.innerHTML = list.map(function (d) {
      return '<li class="setrow"><span>' + esc(d.name || d.dev) + '</span>' +
        '<button class="linkbtn del" data-forget="' + esc(d.dev) + '">امسح الثقة</button></li>';
    }).join('');
  }

  window.onProfilePhoto = function (b64) {
    var ph = $('#profPhoto');
    if (ph && b64) ph.innerHTML = '<img src="data:image/jpeg;base64,' + b64 + '" alt="">';
    toast('الصورة اتغيرت');
  };
  window.onSaveDir = function (label) {
    var sd = $('#saveDir');
    if (sd) sd.textContent = label || 'التنزيلات / Wassalha';
    toast('مكان الحفظ: ' + label);
  };
  window.onPermResult = function () { setTimeout(loadPerms, 400); };
  window.onReset = function () {
    try { localStorage.removeItem(HKEY); } catch (e) { }
    toast('التطبيق اترجع لحالته الأصلية');
    show('home'); renderHist();
  };

  function initSettings() {
    var save = $('#profSave');
    if (save) save.addEventListener('click', function () {
      if (!N || !N.setProfile) { toast('من التطبيق بس'); return; }
      N.setProfile(($('#profName').value || '').trim(), ($('#profDevice').value || '').trim());
      toast('اتحفظ');
      loadProfile();
    });
    var pp = $('#profPhotoBtn');
    if (pp) pp.addEventListener('click', function () {
      if (N && N.pickProfilePhoto) N.pickProfilePhoto(); else toast('من التطبيق بس');
    });
    var psd = $('#pickSaveDir');
    if (psd) psd.addEventListener('click', function () {
      if (N && N.pickSaveDir) N.pickSaveDir(); else toast('من التطبيق بس');
    });
    var rsd = $('#resetSaveDir');
    if (rsd) rsd.addEventListener('click', function () {
      if (N && N.resetSaveDir) { N.resetSaveDir(); var sd = $('#saveDir'); if (sd) sd.textContent = 'التنزيلات / Wassalha'; toast('رجع الافتراضي'); }
    });
    var pl = $('#permList');
    if (pl) pl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-perm]') : null;
      if (!b) return;
      if (N && N.askPermission) N.askPermission(b.getAttribute('data-perm'));
    });
    var rp = $('#rotatePin');
    if (rp) rp.addEventListener('click', function () {
      if (N && N.rotatePin) { N.rotatePin(); toast('الكود اتغير'); } else toast('من التطبيق بس');
    });
    var ct = $('#clearTrusted');
    if (ct) ct.addEventListener('click', function () {
      if (!N || !N.trustedDevices) return;
      var list = [];
      try { list = JSON.parse(N.trustedDevices()) || []; } catch (e) { }
      list.forEach(function (d) { if (N.forgetDevice) N.forgetDevice(d.dev); });
      toast('اتمسحوا كلهم');
      loadTrusted();
    });
    var tl = $('#trustedList');
    if (tl) tl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-forget]') : null;
      if (!b) return;
      if (N && N.forgetDevice) N.forgetDevice(b.getAttribute('data-forget'));
      toast('اتشال. هيطلب قبول تاني في المرة الجاية.');
      loadTrusted();
    });
    var cl = $('#clearTemp');
    if (cl) cl.addEventListener('click', function () {
      if (!N || !N.clearTemp) { toast('من التطبيق بس'); return; }
      var freed = 0;
      try { freed = parseInt(N.clearTemp(), 10) || 0; } catch (e) { }
      toast('اتمسح ' + (freed / 1048576).toFixed(1) + ' م.ب');
      loadStats();
    });
    var cp = $('#clearParts');
    if (cp) cp.addEventListener('click', function () {
      if (!N || !N.clearTemp) { toast('من التطبيق بس'); return; }
      var freed = 0;
      try { freed = parseInt(N.clearTemp(), 10) || 0; } catch (e) { }
      toast('اتمسحت الملفات الناقصة');
    });
    var cu = $('#checkUpd');
    if (cu) cu.addEventListener('click', function () {
      if (N && N.checkUpdateNow) { N.checkUpdateNow(); toast('بندوّر على تحديث…'); } else toast('من التطبيق بس');
    });
    var ch2 = $('#clearHist2');
    if (ch2) ch2.addEventListener('click', function () { hWrite([]); renderHist(); renderSetHist(); toast('السجل اتمسح'); });
    var bo = $('#backupOut');
    if (bo) bo.addEventListener('click', function () {
      if (!N || !N.exportBackup) { toast('من التطبيق بس'); return; }
      var json = N.exportBackup();
      try {
        var blob = new Blob([json], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'nawelni-backup.json';
        document.body.appendChild(a); a.click(); a.remove();
        toast('الملف اتصدّر');
      } catch (e) { toast('التصدير فشل'); }
    });
    var bi = $('#backupIn'), bf = $('#backupFile');
    if (bi && bf) {
      bi.addEventListener('click', function () { bf.click(); });
      bf.addEventListener('change', function () {
        var f = bf.files && bf.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          var n = '0';
          try { n = N.importBackup(String(r.result)); } catch (e) { n = '0'; }
          toast('اتضاف ' + n + ' جهاز من النسخة');
          loadSettings();
        };
        r.readAsText(f);
        bf.value = '';
      });
    }
    var pr = $('#showPrivacy');
    if (pr) pr.addEventListener('click', function () {
      toast('مفيش حساب ولا سيرفر. الملفات بتتنقل على شبكتك المحلية بس، ومفيش أي بيانات بتتبعت لنا.');
    });
    var tm = $('#showTerms');
    if (tm) tm.addEventListener('click', function () {
      toast('التطبيق مجاني وبيتنقل على مسؤوليتك. متبعتش ملفات على شبكة مش بتثق فيها.');
    });
    var ra = $('#resetApp');
    if (ra) ra.addEventListener('click', function () {
      if (!confirm('ده هيمسح الإعدادات والأجهزة الموثوقة. متأكد؟')) return;
      if (N && N.resetApp) N.resetApp(); else toast('من التطبيق بس');
    });
  }

  function openSettings() { show('settings'); loadSettings(); }

'''
s = s[:start] + new + s[end:]
open(p, 'w', encoding='utf-8').write(s)
print('settings js replaced')
