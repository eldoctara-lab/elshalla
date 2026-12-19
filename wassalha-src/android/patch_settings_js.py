p = 'assets/app.js'
s = open(p, encoding='utf-8').read()

anchor = '  // ---------------- splash ----------------'
settings = '''  // ---------------- settings + profile ----------------
  function settingToggle(btn, on) {
    if (!btn) return;
    btn.classList.toggle('on', !!on);
  }

  function loadSettings() {
    if (!N || !N.getSettings) return;
    var v = {};
    try { v = JSON.parse(N.getSettings()) || {}; } catch (e) { v = {}; }
    var seg = document.querySelectorAll('#segWorkers button');
    Array.prototype.forEach.call(seg, function (b) {
      b.classList.toggle('on', String(v.workers) === b.getAttribute('data-w'));
      b.onclick = function () {
        if (N && N.setSetting) N.setSetting('workers', b.getAttribute('data-w'));
        Array.prototype.forEach.call(seg, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        toast('عدد الاتصالات: ' + b.getAttribute('data-w'));
      };
    });
    var li = $('#limitInput');
    if (li) { li.value = v.limitMBps || 0; li.onchange = function () { if (N && N.setSetting) N.setSetting('limitMBps', li.value || '0'); }; }
    settingToggle($('#notifBtn'), v.notif !== false);
    var nb = $('#notifBtn');
    if (nb) nb.onclick = function () {
      var on = !nb.classList.contains('on');
      settingToggle(nb, on);
      if (N && N.setSetting) N.setSetting('notif', on ? '1' : '0');
    };
    var sd = $('#saveDir'); if (sd) sd.textContent = v.saveDir || 'التنزيلات / Wassalha';
    var av = $('#aboutVer'); if (av) av.textContent = 'ناولني ' + (v.version || '') + ' · أندرويد ' + (v.android || '');
    loadProfile();
    loadTrusted();
  }

  function loadProfile() {
    if (!N || !N.getProfile) return;
    var p = {};
    try { p = JSON.parse(N.getProfile()) || {}; } catch (e) { p = {}; }
    var n = $('#profName'), d = $('#profDevice'), ph = $('#profPhoto');
    if (n) n.value = p.name || '';
    if (d) d.value = p.device || '';
    if (ph) {
      if (p.photo) { ph.innerHTML = '<img src="data:image/jpeg;base64,' + p.photo + '" alt="">'; }
      else { ph.textContent = (p.name || '؟').slice(0, 1); }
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
    var tl = $('#trustedList');
    if (tl) tl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-forget]') : null;
      if (!b) return;
      var dev = b.getAttribute('data-forget');
      if (N && N.forgetDevice) N.forgetDevice(dev);
      toast('اتشال. هيطلب قبول تاني في المرة الجاية.');
      loadTrusted();
    });
    var cu = $('#checkUpd');
    if (cu) cu.addEventListener('click', function () {
      if (N && N.checkUpdateNow) { N.checkUpdateNow(); toast('بندوّر على تحديث…'); } else toast('من التطبيق بس');
    });
    var ct = $('#clearTemp');
    if (ct) ct.addEventListener('click', function () {
      if (!N || !N.clearTemp) { toast('من التطبيق بس'); return; }
      var freed = 0;
      try { freed = parseInt(N.clearTemp(), 10) || 0; } catch (e) { }
      toast('اتمسح ' + (freed / 1048576).toFixed(1) + ' م.ب');
    });
  }

  function openSettings() { show('settings'); loadSettings(); }

''' + anchor
assert anchor in s
s = s.replace(anchor, settings, 1)

# wire: gear from home + call initSettings at boot
s = s.replace('''  var goApps = $('#goApps'); if (goApps) goApps.addEventListener('click', loadApps);''',
'''  var goApps = $('#goApps'); if (goApps) goApps.addEventListener('click', loadApps);
  var goSet = $('#goSettings'); if (goSet) goSet.addEventListener('click', openSettings);''', 1)

s = s.replace('''    initHost();
    initHome(); initMedia();''', '''    initHost();
    initHome(); initMedia(); initSettings();''', 1)
open(p, 'w', encoding='utf-8').write(s)
print('settings js added')
