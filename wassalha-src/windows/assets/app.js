(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var N = (typeof Android !== 'undefined' && Android && typeof Android.info === 'function') ? Android : null;

  // باليتات جاهزة: بتتغير من الإعدادات وبتتحفظ (المفتاح palette)
  // ١٢ باليتة كاملة: كل واحدة بتحدد الخلفية والكارت والحدود والنص والثانوي والأساسي.
  var PALETTES = {
    a: { name: 'بيج وبنّي', light: true, bg: '#F4EDE4', card: '#FFFFFF', line: '#E3D8C9', ink: '#33281F', muted: '#7A6A5A', acc: '#8B5E3C' },
    b: { name: 'بنّي غامق', light: false, bg: '#1E1712', card: '#2A211A', line: '#3A2E24', ink: '#F3E9DD', muted: '#B39C86', acc: '#C08B5C' },
    c: { name: 'برجاندي وأسود', light: false, bg: '#120C0E', card: '#1D1316', line: '#2C1D22', ink: '#F4E7E9', muted: '#B48F97', acc: '#9B2C3F' },
    d: { name: 'برجاندي فاتح', light: true, bg: '#F6EDEE', card: '#FFFFFF', line: '#E8D3D7', ink: '#2B161B', muted: '#7D5A62', acc: '#9B2C3F' },
    e: { name: 'زيتوني وكريمي', light: true, bg: '#F2EFE4', card: '#FFFFFF', line: '#E0DBC8', ink: '#2C2E1F', muted: '#6E7059', acc: '#6B7A46' },
    f: { name: 'رمادي دافئ', light: true, bg: '#EDEAE5', card: '#FFFFFF', line: '#DCD7CF', ink: '#2A2723', muted: '#6F6A62', acc: '#7C6F5F' },
    g: { name: 'أزرق ليلي', light: false, bg: '#0F141A', card: '#171E26', line: '#232D38', ink: '#EAF0F6', muted: '#8FA1B3', acc: '#5B87A8' },
    h: { name: 'تركواز', light: false, bg: '#15171C', card: '#1D2027', line: '#2A2E37', ink: '#EEF1F5', muted: '#98A2B3', acc: '#4EC9A8' },
    i: { name: 'فحمي وذهبي', light: false, bg: '#17150F', card: '#221F16', line: '#302B1F', ink: '#F2ECDD', muted: '#A99C82', acc: '#C9A227' },
    j: { name: 'وردي مطفي', light: true, bg: '#F7EDEA', card: '#FFFFFF', line: '#EAD6D0', ink: '#2F2220', muted: '#7E6660', acc: '#B5675C' },
    k: { name: 'زيتوني غامق', light: false, bg: '#12160F', card: '#1B2117', line: '#283020', ink: '#E9F0E1', muted: '#94A085', acc: '#7FA05A' },
    sm: { name: 'ShareMax غامق', light: false, bg: '#0B0B0F', card: '#14161C', line: '#23252E', ink: '#FFFFFF', muted: '#98A2B3', acc: '#2FD4BF' },
    l: { name: 'أزرق فاتح هادي', light: true, bg: '#EEF2F5', card: '#FFFFFF', line: '#D9E1E8', ink: '#1C2429', muted: '#64757F', acc: '#4E7A9B' },
  };

  // المظهر المحفوظ (فاتح/غامق وحجم الخط) بيتطبّق من أول لحظة،
  // مش لما حد يفتح الإعدادات. قبل كده كان التطبيق بيفتح غامق دايمًا.
  (function () {
    try {
      if (!N || !N.getSettings) return;
      var s0 = JSON.parse(N.getSettings() || '{}') || {};
      applyTheme(s0.theme || 'dark', s0.fontScale || '1');
      applyPalette(!s0.palette || s0.palette === 'a' ? 'sm' : s0.palette);
    } catch (e) { }
  })();
  var CID = (function () {
    try {
      var v = sessionStorage.getItem('cid');
      if (!v) { v = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('cid', v); }
      return v;
    } catch (e) { return 'c' + Math.random().toString(36).slice(2, 8); }
  })();
  var st = { host: null, guest: null, transfers: {}, scanning: false, stream: null, speed: {}, apps: null, appsLoading: false, appsRefreshing: false, appsErr: '', sel: {}, dfiles: [] };
  // نافذة الكمبيوتر الواسعة (تطبيق ويندوز) — الموبايل عمره ما يدخل هنا.
  function isDesk() { return window.innerWidth >= 900 && !!(N && N.isDesktop); }

  function speedOf(key, got) {
    var now = Date.now(), t = st.speed[key];
    if (!t) { st.speed[key] = { got: got, t: now, v: 0 }; return 0; }
    var dt = (now - t.t) / 1000;
    if (dt < 0.25) return t.v;
    var v = (got - t.got) / dt;
    if (v < 0) v = 0;
    st.speed[key] = { got: got, t: now, v: v };
    return v;
  }
  function fmtSpeed(bps) { return (bps && bps > 20000) ? (bps / 1048576).toFixed(1) + ' م.ب/ث' : ''; }

  function etaText(got, size, bps) {
    if (!bps || bps < 1000 || !size) return '';
    var left = (size - got) / bps;
    if (!isFinite(left) || left <= 0) return '';
    if (left < 60) return ' · باقي ' + Math.round(left) + ' ث';
    return ' · باقي ' + Math.round(left / 60) + ' د';
  }

  function fmt(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + ' بايت';
    if (b < 1048576) return (b / 1024).toFixed(0) + ' ك.ب';
    if (b < 1073741824) return (b / 1048576).toFixed(1) + ' م.ب';
    return (b / 1073741824).toFixed(2) + ' ج.ب';
  }
  // الحجم بالحروف اللاتينية زي ShareMax: 2.4 MB · 879 KB
  function fmtEn(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1048576) return Math.round(b / 1024) + ' KB';
    if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB';
    return (b / 1073741824).toFixed(2) + ' GB';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function show(id) {
    if (N && N.setAdBar) { try { N.setAdBar(id === 'home'); } catch (e) { } }
    Array.prototype.forEach.call(document.querySelectorAll('.screen'), function (s) {
      s.classList.toggle('on', s.id === id);
    });
    window.scrollTo(0, 0);
    offerWatch(id === 'recv');
    if (st.host) {
      var on = (id === 'send') ? '1' : '0';
      fetch(st.host.base + '/api/visible?t=' + st.host.token + '&on=' + on).catch(function () { });
      if (N && N.setVisible) { try { N.setVisible(id === 'send'); } catch (e) { } }
    }
    if (id === 'send') {
      sendStep(1);
      try { paintMediaCounts(); } catch (e) { }   // الأرقام من غير ما يدوس حاجة
      if (!document.querySelector('#sendTabs .mtab.on')) markCat('all');
    }
  }

  // ---------------- مسار الإرسال على ٣ خطوات: اختار ← اختار الجهاز ← ابعت ----------------
  var STEP_IDS = { 1: 'stepPick', 2: 'stepDevice', 3: 'stepConnect', 4: 'stepSending', 5: 'stepDone' };
  function sendStep(n) {
    st.step = n;
    Object.keys(STEP_IDS).forEach(function (k) {
      var el = document.getElementById(STEP_IDS[k]);
      if (el) el.classList.toggle('hidden', Number(k) !== n);
    });
    var bar = $('#sendBar');
    if (bar) bar.classList.toggle('hidden', n !== 1);
    var sb1 = $('#sendSearchBtn'), vb1 = $('#sendViewBtn');
    if (sb1) sb1.classList.toggle('hidden', n !== 1);
    if (vb1) vb1.classList.toggle('hidden', n !== 1);
    var t = $('#sendTitle');
    if (t) t.textContent = n === 1 ? 'اختيار الملفات' : (n === 2 ? 'امسح الكود' : (n === 5 ? 'تم الإرسال' : 'بنبعت…'));
    var pbtn = $('#pauseBtn');
    if (pbtn) {
      pbtn.classList.toggle('hidden', true);
      pbtn.textContent = 'إيقاف مؤقت'; st.paused = false;
      waitBar(false);
    }
    var nm = $('#sdName'), cn = $('#connName');
    if (nm) nm.textContent = st.peerName || 'الجهاز';
    if (cn) cn.textContent = st.peerName || 'الجهاز';
    if (n === 1 && typeof sendTab === 'function' && document.getElementById('sendGrid')) {
      var cur = document.querySelector('#sendTabs .mtab.on');
      sendTab(cur ? cur.getAttribute('data-sk') : 'all');
    }
    if (n === 2) {
      startRadar();
      if (N && N.p2pSupported && N.p2pSupported()) { try { N.p2pDiscover(); } catch (e) { } }
      // الكاميرا تفتح لوحدها — مفيش خطوة زيادة بين الاختيار والمسح
      setTimeout(function () { if (st.step === 2) { try { startScan(); } catch (e) { } } }, 320);
    }
    else { stopRadar(); if (N && N.p2pStop) { try { N.p2pStop(); } catch (e) { } } }
  }

  function updateSendBar(hold) {
    var list = st.hostFiles || [];
    var n = list.length, tot = 0;
    for (var i = 0; i < n; i++) tot += Number(list[i].size) || 0;
    // المختار من الشبكة لسه مااتضافش للقايمة — بنحسبه في العدّاد برضه
    var pk = mState.picked || {}, picked = 0;
    for (var k in pk) { picked++; tot += Number(pk[k].size) || 0; }
    n += picked;
    var c = $('#sbCount'), b = $('#sbNext');
    if (c && !hold) c.textContent = String(n);
    if (b) {
      if (n) b.removeAttribute('disabled'); else b.setAttribute('disabled', 'disabled');
    }
    var bar = $('#sendBar');
    if (bar) bar.classList.toggle('has', n > 0);
  }

  // عربي مظبوط: جهاز واحد / جهازين / ٣ أجهزة / ١١ جهاز
  function arCount(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return n + ' ' + few;
    return n + ' ' + many;
  }
  function renderDeviceCards(list) {
    var el = $('#deviceCards');
    if (!el) return;
    var n = (list || []).length;
    st.nearCount = n;
    var hint = $('#radarHint');
    if (!n) { el.innerHTML = ''; return; }
    if (hint) hint.textContent = 'لقيت ' + arCount(n, 'جهاز واحد', 'جهازين', 'أجهزة', 'جهاز') + ' جنبك — دوس على اللي هيستقبل';
    el.innerHTML = list.map(function (d) {
      var info = d.info || {};
      return '<li><span class="dot"></span><span class="nname">' + esc(info.name || d.ip || 'جهاز') + '</span>' +
        '<button class="go" data-near="' + esc(d.ip || '') + '|' + esc(info.port || 8080) + '|' + esc(info.t || '') + '|' + esc(info.pin || '') + '">ابعت له</button></li>';
    }).join('');
  }

  // ---------------- Wi-Fi Direct (مسار بديل من غير راوتر) ----------------
  var p2pPeers = [];

  function renderAllDevices(lanList) {
    if (lanList) st.near = lanList;
    var rows = [];
    (st.near || []).forEach(function (d) {
      var info = d.info || {};
      var key = esc(d.ip || '') + '|' + esc(info.port || 8080) + '|' + esc(info.t || '') + '|' + esc(info.pin || '');
      rows.push('<li class="pickdev" data-pickdev="' + key + '"><span class="pchk">✓</span><span class="dot"></span><span class="nname">' +
        esc(info.name || d.ip || 'جهاز') + '</span>' +
        '<button class="go" data-near="' + key + '">ابعت له</button></li>');
    });
    p2pPeers.forEach(function (p) {
      rows.push('<li class="pickdev" data-pickdev="p2p:' + esc(p.addr || '') + '"><span class="pchk">✓</span><span class="dot p2p"></span><span class="nname">' +
        esc(p.name || 'جهاز') + '</span>' +
        '<button class="go" data-p2p="' + esc(p.addr || '') + '">ابعت له</button></li>');
    });
    var el = $('#deviceCards');
    if (!el) return;
    el.innerHTML = rows.join('');
    st.picks = [];
    paintSendAll();
    var hint = $('#radarHint');
    if (hint && rows.length) {
      hint.textContent = 'لقيت ' + arCount(rows.length, 'جهاز واحد', 'جهازين', 'أجهزة', 'جهاز') + ' جنبك — دوس على اللي هيستقبل';
    }
  }

  // إرسال لأكتر من جهاز: تختار كام جهاز وتدوس مرة واحدة
  function paintSendAll() {
    var b = $('#sendAllBtn');
    if (!b) return;
    var n = (st.picks || []).length;
    b.classList.toggle('hidden', n < 2);
    b.textContent = 'ابعت للكل (' + n + ' أجهزة)';
  }

  function togglePick(key) {
    st.picks = st.picks || [];
    var i = st.picks.indexOf(key);
    if (i >= 0) st.picks.splice(i, 1); else st.picks.push(key);
    st.pickNames = st.pickNames || {};
    document.querySelectorAll('[data-pickdev]').forEach(function (li) {
      var k = li.getAttribute('data-pickdev');
      var nm = li.querySelector('.nname');
      if (nm) st.pickNames[k] = nm.textContent.trim();
      li.classList.toggle('picked', st.picks.indexOf(k) >= 0);
    });
    paintSendAll();
  }

  function sendAllPicked() {
    var picks = (st.picks || []).slice();
    if (picks.length < 2) return;
    if (!(st.hostFiles && st.hostFiles.length)) { toast('اختار الملفات الأول'); return; }
    var urls = [];
    st.pickNames = st.pickNames || {};
    picks.forEach(function (k) {
      if (k.indexOf('p2p:') === 0) return;
      var p = k.split('|');
      if (p.length >= 3 && p[0]) {
        var u = 'http://' + p[0] + ':' + p[1] + '/api/send?t=' + p[2] + (p[3] ? '&pin=' + p[3] : '');
        urls.push(u);
        if (st.pickNames[k] && !st.pickNames[u]) st.pickNames[u] = st.pickNames[k];
      }
    });
    if (!urls.length) { toast('اختار جهاز على نفس الشبكة الأول'); return; }
    if (N && N.sendToMany) {
      st.devState = {};
      paintDevProgress(urls);
      toast('ببعت لـ' + urls.length + ' جهاز في نفس الوقت');
      try { N.sendToMany(JSON.stringify(urls)); } catch (e) { toast('مش عارف أبدأ الإرسال للأجهزة'); }
      return;
    }
    st.allQueue = urls;
    st.allIdx = 0;
    toast('هبعت لـ' + urls.length + ' جهاز — واحد ورا التاني');
    startNextAll();
  }

  function paintDevProgress(urls) {
    var ul = $('#devProgress');
    if (!ul) return;
    st.devState = st.devState || {};
    ul.innerHTML = urls.map(function (u) {
      var s = st.devState[u] || { state: 'wait', msg: 'مستني' };
      var host = u.replace(/^https?:\/\//, '').split('/')[0];
      var label = (st.pickNames && st.pickNames[u]) || host;
      var txt = s.state === 'done' ? ('خلص ' + (s.msg || ''))
        : s.state === 'fail' ? ('مشي: ' + (s.msg || ''))
        : s.state === 'part' ? ('بيبعت ' + (s.msg || '')) : 'مستني';
      return '<li class="devrow ' + s.state + '"><span class="dname">' + esc(label) + '</span><span class="dstate">' + esc(txt) + '</span></li>';
    }).join('');
  }

  window.onDevState = function (url, state, msg) {
    st.devState = st.devState || {};
    st.devState[url] = { state: state, msg: msg || '' };
    var keys = Object.keys(st.devState);
    paintDevProgress(keys);
    if (state === 'done') {
      var all = keys.every(function (k) { return st.devState[k].state === 'done' || st.devState[k].state === 'fail'; });
      if (all) toast('خلصت كل الأجهزة');
    }
  };

  // كل جهاز بيستنى اللي قبله يخلص — مفيش ناقلين شغالين في نفس اللحظة على نفس الطابور
  function startNextAll() {
    if (!st.allQueue || st.allIdx >= st.allQueue.length) {
      st.allQueue = null;
      toast('خلصت كل الأجهزة');
      return;
    }
    var u = st.allQueue[st.allIdx++];
    startSendTo(u);
  }

  window.onP2pPeers = function (list) {
    p2pPeers = list || [];
    if (st.wantP2p) {
      var want = String(st.wantP2p).toLowerCase();
      for (var i = 0; i < p2pPeers.length; i++) {
        if (String(p2pPeers[i].addr || '').toLowerCase() === want) {
          st.wantP2p = null;
          if (st.wantP2pT) { clearTimeout(st.wantP2pT); st.wantP2pT = null; }
          toast('لقيته — بنتوصل…');
          if (N && N.p2pConnect) { try { N.p2pConnect(p2pPeers[i].addr); } catch (e) { } }
          break;
        }
      }
    }
    renderAllDevices(null);
  };

  window.onP2pState = function (text) {
    var hint = $('#radarHint');
    if (hint && text) hint.textContent = text;
  };

  // البورت بييجي من الكود اللي اتصوّر — ولو مش موجود بندوّر على المدى كله (8080–8090)
  function p2pPorts() {
    var list = [];
    if (st.joinPort) list.push(String(st.joinPort));
    for (var p = 8080; p <= 8090; p++) { if (list.indexOf(String(p)) < 0) list.push(String(p)); }
    return list;
  }

  function p2pHello(ip, files, cb) {
    var ports = p2pPorts(), i = 0;
    var bytes = 0;
    files.forEach(function (f) { bytes += Number(f.size) || 0; });
    var names = files.slice(0, 6).map(function (f) { return f.name; }).join(',');
    var qs = '?from=' + encodeURIComponent('جهاز') + '&dev=' + encodeURIComponent('') +
      '&count=' + files.length + '&bytes=' + bytes + '&names=' + encodeURIComponent(names);
    function next() {
      if (i >= ports.length) { cb(null, null); return; }
      var port = ports[i++], settled = false;
      var ctl = window.AbortController ? new AbortController() : null;
      var to = setTimeout(function () {
        if (settled) return; settled = true;
        if (ctl) { try { ctl.abort(); } catch (e) { } }
        next();
      }, 1100);
      fetch('http://' + ip + ':' + port + '/api/p2p-hello' + qs, ctl ? { signal: ctl.signal } : {})
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (settled) return; settled = true; clearTimeout(to);
          cb(port, res);
        })
        .catch(function () {
          if (settled) return; settled = true; clearTimeout(to);
          next();
        });
    }
    next();
  }

  window.onP2pConnected = function (o) {
    if (!o || !o.ip) return;
    if (o.owner) { toast('الاتصال جاهز — خلي الطرف التاني يبعت'); return; }
    var files = st.hostFiles || [];
    if (!files.length) { toast('اختار الملفات الأول'); return; }
    toast('بنسأل الجهاز التاني…');
    p2pHello(o.ip, files, function (port, res) {
      if (!port) {
        toast('مقدرناش نوصل للجهاز التاني على Wi-Fi Direct — بنرجع للواي فاي العادي');
        return;
      }
      if (!res || !res.ok) {
        toast(res && res.state === 'rejected' ? 'الطرف التاني رفض الاستقبال'
          : 'الطرف التاني مردّش — جرب تاني');
        return;
      }
      var url = 'http://' + o.ip + ':' + (res.port || port) + '/api/send?t=' + encodeURIComponent(res.t || '');
      if (N && N.p2pSend) N.p2pSend(url, res.oid || '');
      else toast('الإرسال من التطبيق بس');
    });
  };

  var radarT = null, radarN = 0;
  function stopRadar() { if (radarT) { clearTimeout(radarT); radarT = null; } }
  function startRadar() {
    stopRadar();
    radarN = 0;
    st.nearCount = 0;
    var ul = $('#deviceCards'); if (ul) ul.innerHTML = '';
    var hint = $('#radarHint');
    if (!N || !N.discover) {
      if (hint) hint.textContent = 'البحث التلقائي على الموبايل. هنا تقدر تكتب الكود من الموبايل تحت.';
      var ab = $('#advBody'); if (ab) ab.classList.remove('hidden');
      return;
    }
    if (hint) hint.textContent = 'صوّر كود الـQR اللي على شاشة التاني';
    var tick = function () {
      if (st.step !== 2) { stopRadar(); return; }
      try { N.discover(); } catch (e) { }
      radarN++;
      if (radarN >= 7) {
        if (hint && !st.nearCount) hint.textContent = 'مفيش جهاز ظهر. اتأكد إن التاني فاتح «استقبل ملفات» على نفس الواي فاي، أو امسح كود الـQR تحت.';
        return;
      }
      radarT = setTimeout(tick, 2600);
    };
    tick();
  }
  var toastT;
  function toast(m) {
    var t = $('#toast'); t.textContent = m; t.classList.remove('hidden');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add('hidden'); }, 2600);
  }

  // ---------------- host ----------------
  // الكود اللي بين الموبايلين بيحمل بيانات الاتصال كلها: الطريقة + الشبكة + الباسورد + العنوان + التوكن
  function buildJoinUri(url) {
    var h = '', po = '8080', t = '';
    try {
      var u = new URL(url);
      h = u.hostname; po = u.port || '8080';
      t = u.searchParams.get('t') || '';
    } catch (e) { return url; }
    var m = 'lan', ss = '', pw = '';
    try {
      if (N && N.hotspotState) {
        var v = JSON.parse(N.hotspotState() || '{}') || {};
        if (v.on && v.ssid) { m = 'hotspot'; ss = v.ssid; pw = v.pass || ''; if (v.ip) h = v.ip; }
      }
    } catch (e) { }
    var mac = '';
    try {
      var p2pOk = true;
      if (N && N.p2pSupported) { try { p2pOk = !!N.p2pSupported(); } catch (e) { p2pOk = false; } }
      if (p2pOk && N && N.p2pSelf) mac = N.p2pSelf() || '';
    } catch (e) { }
    if (m === 'lan' && !h) m = 'p2p';
    var q = 'wassalha://j?m=' + m + '&h=' + encodeURIComponent(h) + '&po=' + encodeURIComponent(po) + '&t=' + encodeURIComponent(t);
    if (ss) q += '&s=' + encodeURIComponent(ss) + '&p=' + encodeURIComponent(pw);
    if (mac) q += '&a=' + encodeURIComponent(mac);
    return q;
  }

  function renderQR(url, sel) {
    var el = document.querySelector(sel || '#qr');
    if (!el) return;
    var data = (sel === '#webQr') ? url : buildJoinUri(url);
    try {
      var qr = qrcode(0, 'M');
      qr.addData(data);
      qr.make();
      var n = qr.getModuleCount ? qr.getModuleCount() : 0;
      var cell = (sel === '#myQr') ? 8 : 6;
      if (n > 45) cell = (sel === '#myQr') ? 6 : 4;
      else if (n > 37) cell = (sel === '#myQr') ? 7 : 5;
      el.innerHTML = qr.createSvgTag(cell, 5);
    } catch (e) { el.textContent = data; }
  }

  function initHost() {
    st.host = JSON.parse(N.info());
    st.host.base = 'http://127.0.0.1:' + st.host.port;
    if (isDesk() && $('#linkBox')) $('#linkBox').classList.remove('hidden');
    var dn = $('#myDevName');
    if (dn && st.host.device) dn.textContent = st.host.device;
    if (!st.host.ip) {
      $('#qr').innerHTML = '<div class="noip">شغّل الهوت سبوت أو الواي فاي الأول<br>عشان الكود يشتغل</div>';
      $('#codeText').textContent = 'مفيش شبكة';
      var sp0 = $('#sendPin'); if (sp0) sp0.textContent = '—';
    } else {
      st.host.url = 'http://' + st.host.ip + ':' + st.host.port + '/?t=' + st.host.token;
      $('#codeText').textContent = st.host.ip + ':' + st.host.port + '/' + st.host.token;
      var sp = $('#sendPin');
      if (sp) { try { sp.textContent = (N && N.pin) ? N.pin() : '—'; } catch (e) { sp.textContent = '—'; } }
      renderQR(st.host.url);
      var wurl = 'http://' + st.host.ip + ':' + st.host.port + '/w?t=' + st.host.token;
      st.host.webUrl = wurl;
      renderQR(wurl, '#webQr');
      var wl = $('#webLink');
      if (wl) wl.textContent = st.host.ip + ':' + st.host.port + '/w';
    }
    pollHost();
  }

  function renderMyCode() {
    if (!N || !N.uploadUrl) return;
    try {
      var u = N.uploadUrl();
      if (!u) return;
      st.myUrl = u;
      renderQR(u, '#myQr');
      var pe = document.getElementById('myPin');
      if (pe && N.pin) pe.textContent = N.pin();
      var el = document.getElementById('myLink');
      if (el) el.textContent = u.replace('http://', '').split('/api/')[0] + '/api/send';
    } catch (e) { }
  }

  // صف بسيط في خطوة الاختيار: الاسم والحجم وبس (من غير شريط تقدّم)
  function compactRow(f) {
    var isDir = f.name && f.name.charAt(f.name.length - 1) === '/';
    return '<li data-id="' + f.id + '"><div class="frow">' +
      '<span class="fname">' + esc(isDir ? f.name.slice(0, -1) : f.name) + '</span>' +
      '<span class="fsize">' + (isDir ? 'مجلد' : fmt(f.size)) + '</span>' +
      '<button class="x" data-remove="' + f.id + '">×</button></div></li>';
  }

  function hostRow(f, sent) {
    if (f.name && f.name.charAt(f.name.length - 1) === '/') {
      return '<li data-id="' + f.id + '">' +
        '<div class="frow"><span class="fname">' + esc(f.name.slice(0, -1)) + '</span><span class="fsize">مجلد</span>' +
        '<button class="x" data-remove="' + f.id + '">×</button></div></li>';
    }
    var pct = f.size ? Math.min(100, sent / f.size * 100) : (sent > 0 ? 100 : 0);
    var done = f.size ? sent >= f.size : false;
    var sp = fmtSpeed(speedOf('h' + f.id, sent));
    var state = done ? '<span class="ok">خلص ✓</span>'
      : (sent > 0 ? '<span>بيتبعت ' + pct.toFixed(0) + '%' + (sp ? ' · <span class="spd">' + sp + '</span>' : '') + etaText(sent, f.size, speedOf('h' + f.id, sent)) + '</span>' : '<span>مستني</span>');
    return '<li data-id="' + f.id + '">' +
      '<div class="frow"><span class="fname">' + esc(f.name) + '</span><span class="fsize">' + fmt(f.size) + '</span>' +
      '<button class="x" data-remove="' + f.id + '">×</button></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="fmeta"><span>' + state + '</span><span>' + fmt(sent) + ' من ' + fmt(f.size) + '</span></div>' +
      '</li>';
  }

  function findHostFile(id) {
    var l = st.hostFiles || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }

  function renderClients(list) {
    var el = $('#devices');
    if (!el) return;
    if (!list.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="devhead">متوصل دلوقتي: ' + list.length + (list.length === 1 ? ' جهاز' : ' أجهزة') + '</div>' +
      list.map(function (c) {
        var got = 0, total = 0;
        Object.keys(c.files || {}).forEach(function (id) {
          var f = findHostFile(id);
          if (f) { got += c.files[id]; total += f.size; }
        });
        var pct = total ? Math.min(100, got / total * 100) : 0;
        return '<div class="devrow"><span class="dot"></span><span class="devip">' + esc(c.ip) + '</span>' +
          '<div class="bar dbar"><i style="width:' + pct.toFixed(0) + '%"></i></div>' +
          '<span class="devpct">' + pct.toFixed(0) + '%</span></div>';
      }).join('');
  }

  function pollHost() {
    setInterval(function () {
      if (!st.host) return;
      if (document.hidden) return;
      var onSend = document.querySelector('.screen.on');
      if (onSend && onSend.id !== 'send' && onSend.id !== 'home') return;
      fetch(st.host.base + '/api/clients?t=' + st.host.token).then(function (r) { return r.json(); }).then(function (cl) {
        renderClients((cl && cl.clients) || []);
        var n = (cl && cl.clients || []).length;
        setState(n ? ('متوصل: ' + n + (n === 1 ? ' جهاز' : ' أجهزة')) : 'جاهز', true);
      }).catch(function () { });
      if (isDesk()) return;   // الكمبيوتر بيمسك قائمة ملفاته بنفسه (مفيش سيرفر بيديرها)
      fetch(st.host.base + '/api/info?t=' + st.host.token).then(function (r) { return r.json(); }).then(function (info) {
        st.hostFiles = info.files || [];
        updateSendBar();
        return fetch(st.host.base + '/api/progress?t=' + st.host.token).then(function (r) { return r.json(); }).then(function (p) {
          var sent = p.sent || {};
          var ul = $('#hostFiles');
          if (!info.files.length) { ul.innerHTML = ''; return; }
          if (st.step === 1) ul.innerHTML = info.files.map(compactRow).join('');
          else ul.innerHTML = info.files.map(function (f) { return hostRow(f, sent[f.id] || 0); }).join('');
          info.files.forEach(function (f) {
            if (f.size && (sent[f.id] || 0) >= f.size) hSent[f.id] = 1;
          });
        });
      }).catch(function () { });
    }, 1500);
  }

  // ---------------- guest ----------------
  function parseJoin(text) {
    if (!/^wassalha:\/\//i.test(text)) return null;
    var out = { join: 1, m: 'lan', h: '', po: '8080', t: '', s: '', p: '', a: '' };
    var q = text.replace(/^wassalha:\/\/[^?]*\??/i, '');
    q.split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i < 1) return;
      var k = kv.slice(0, i);
      if (!(k in out)) return;
      var v = kv.slice(i + 1).replace(/\+/g, ' ');
      try { out[k] = decodeURIComponent(v); } catch (e) { out[k] = v; }
    });
    return out.h ? out : null;
  }

  // بنستنى جهاز Wi-Fi Direct معيّن يظهر، وأول ما يظهر بنتوصل بيه لوحدنا
  function wantP2p(addr) {
    st.wantP2p = addr;
    st.wantP2pT = setTimeout(function () {
      if (!st.wantP2p) return;
      st.wantP2p = null;
      toast('الجهاز مش ظهر على Wi-Fi Direct — جرّب تاني أو استخدم الشبكة');
    }, 25000);
    toast('بندوّر على الجهاز على Wi-Fi Direct…');
    if (N && N.p2pDiscover) { try { N.p2pDiscover(); } catch (e) { } }
  }

  function joinPeer(c) {
    var port = c.po || '8080';
    var base = 'http://' + c.h + ':' + port + '/?t=' + encodeURIComponent(c.t || '');
    var onNow = document.querySelector('.screen.on');
    var sending = onNow && onNow.id === 'send' && st.hostFiles && st.hostFiles.length;
    st.joinGo = function () {
      st.joined = true;
      if (sending && st.hostFiles && st.hostFiles.length) {
        startSendTo('http://' + c.h + ':' + port + '/api/send?t=' + encodeURIComponent(c.t || ''));
      } else connect(base);
    };
    st.joinCode = c;
    st.joinPort = c.po || '';
    if (c.m === 'hotspot' && c.s && N && N.joinHotspot) {
      toast('بندخل على شبكة صاحبك…');
      try { N.joinHotspot(c.s, c.p || ''); } catch (e) { }
      return;
    }
    if (c.m === 'p2p' && c.a && N && N.p2pConnect) { wantP2p(c.a); return; }
    st.joinGo();
  }

  window.onJoin = function (ok, err) {
    if (ok) {
      var g = st.joinGo; st.joinGo = null; st.joinCode = null;
      toast('اتوصلنا بالشبكة ✓');
      if (g) setTimeout(g, 400);
      return;
    }
    var c = st.joinCode;
    if (c && c.a && N && N.p2pConnect) {
      toast('الشبكة مفتحتش — بجرب Wi-Fi Direct');
      wantP2p(c.a);
      return;
    }
    toast('مقدرناش ندخل الشبكة' + (err ? (' (' + err + ')') : '') + ' — بنفتحلك إعدادات الواي فاي');
    if (N && N.openWifiPanel) { try { N.openWifiPanel(); } catch (e) { } }
  };

  function parseCode(text) {
    text = (text || '').trim();
    if (/^https?:\/\//i.test(text)) return text;
    var m = text.match(/^([\d\.]+):(\d+)\s*\/?\s*([a-z0-9]*)$/i);
    if (m) return 'http://' + m[1] + ':' + m[2] + '/?t=' + (m[3] || '');
    return null;
  }

  function connect(url) {
    var u;
    try { u = new URL(url); } catch (e) { toast('الكود مش مظبوط — صوّره تاني، أو اكتبه زي 192.168.1.5:8080/abc123'); return; }
    var token = u.searchParams.get('t') || '';
    var base = u.origin;
    toast('بندوّر على الموبايل…');
    fetch(base + '/api/info?t=' + token + '&c=' + CID).then(function (r) {
      if (!r.ok) throw new Error('مش لاقي الموبايل');
      return r.json();
    }).then(function (info) {
      st.guest = { base: base, token: token, device: info.device, files: info.files || [] };
      $('#scanBox').classList.add('hidden');
      $('#remoteBox').classList.remove('hidden');
      $('#devName').textContent = info.device;
      renderRemote();
      toast('اتوصلنا ✓');
    }).catch(function (e) {
      toast('مش عارف أوصل بالجهاز التاني. اتأكد إنكم على نفس الواي فاي، وإن الكود لسه ظاهر على شاشته، وجرّب تاني');
    });
  }

  function renderRemote() {
    var ul = $('#remoteFiles');
    if (!st.guest.files.length) { ul.innerHTML = '<li><div class="frow"><span class="fname">مفيش ملفات عند الطرف التاني</span></div></li>'; return; }
    var byPkg = {};
    st.guest.files.forEach(function (f) { if (f.pkg) { (byPkg[f.pkg] = byPkg[f.pkg] || []).push(f); } });
    ul.innerHTML = st.guest.files.map(function (f) {
      var t = st.transfers[f.id] || { got: 0 };
      var pct = f.size ? Math.min(100, t.got / f.size * 100) : 0;
      var sp = fmtSpeed(speedOf('g' + f.id, t.got || 0));
      var isApk = (f.type || '').indexOf('android.package-archive') >= 0 || /\.apk$/i.test(f.name || '');
      var meta = t.done ? '<span class="ok">اتحفظت ✓ ' + esc(t.where || '') + '</span>'
        : t.err ? '<span class="err">' + esc(t.err) + '</span>'
        : (t.got ? '<span>' + (t.resumed ? 'هيكمّل من ' + pct.toFixed(0) + '%' : 'بينزل ' + pct.toFixed(0) + '%') + (sp ? ' · <span class="spd">' + sp + '</span>' : '') + '</span>' : '<span>' + fmt(f.size) + '</span>');
      var grp = f.pkg ? byPkg[f.pkg] : null;
      var act;
      if (isApk && grp && grp.length > 1) {
        var doneParts = 0;
        grp.forEach(function (x) { var tx = st.transfers[x.id] || {}; if (tx.done && tx.localPath) doneParts++; });
        if (grp[0].id !== f.id) {
          act = t.done ? '<span class="ok">جزء ' + (grp.indexOf(f) + 1) + ' من ' + grp.length + '</span>'
            : '<button class="btn small primary" data-dl="' + f.id + '">نزّل</button>';
        } else if (doneParts >= grp.length) {
          act = '<button class="btn small primary" data-install="' + esc(f.pkg) + '">ثبّت التطبيق (' + grp.length + ' أجزاء)</button>';
        } else {
          act = '<button class="btn small ghost" disabled>مستني الأجزاء (' + doneParts + '/' + grp.length + ')</button>';
        }
      } else {
        act = (t.done && t.localPath && isApk) ? '<button class="btn small primary" data-install="' + esc(f.pkg || f.id) + '">ثبّت</button>'
          : '<button class="btn small primary" data-dl="' + f.id + '">نزّل</button>';
      }
      return '<li data-id="' + f.id + '">' +
        '<div class="frow"><span class="fname">' + esc(f.name) + '</span>' + act + '</div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="fmeta"><span>' + meta + '</span><span>' + (t.got ? fmt(t.got) + ' من ' + fmt(f.size) : '') + '</span></div>' +
        '</li>';
    }).join('');
  }

  function findRemote(id) {
    if (!st.guest) return null;
    for (var i = 0; i < st.guest.files.length; i++) if (st.guest.files[i].id === id) return st.guest.files[i];
    return null;
  }

  function download(id) {
    var f = findRemote(id); if (!f || !st.guest) return;
    st.transfers[id] = { got: 0, name: f.name, size: f.size };
    renderRemote();
    if (N) { (N.saveFileC ? N.saveFileC : N.saveFile)(st.guest.base, st.guest.token, f.id, f.name, f.size, CID); return; }
    // browser: stream with progress
    var url = st.guest.base + '/f?id=' + encodeURIComponent(f.id) + '&t=' + st.guest.token + '&c=' + CID;
    if (f.size > 300 * 1024 * 1024) { window.location.href = url; return; }
    fetch(url).then(function (res) {
      if (!res.ok || !res.body) throw new Error('فشل');
      var reader = res.body.getReader(), chunks = [], got = 0;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) return;
          chunks.push(r.value); got += r.value.length;
          window.onDl(f.id, got, f.size);
          return pump();
        });
      }
      return pump().then(function () {
        var blob = new Blob(chunks, { type: f.type || 'application/octet-stream' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = f.name;
        document.body.appendChild(a); a.click(); a.remove();
        window.onDlDone(f.id, 'التنزيلات');
      });
    }).catch(function (e) { window.onDlErr(f.id, 'النقل وقف'); });
  }

  // ---------------- التحديث: شاشة في النص ----------------
  var upd = { url: '', urls: [], md5: '', ver: '', cur: '', state: '', pct: 0, got: 0, total: -1 };

  function updOpen(open) {
    var m = $('#updModal');
    if (!m) return;
    if (open) m.classList.remove('hidden'); else m.classList.add('hidden');
  }
  function updBar(show, text, pct) {
    var bar = $('#updateBar');
    if (!bar) return;
    if (!show) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    if (text) $('#updateText').textContent = text;
    var w = $('#updateProgWrap'), f = $('#updateProg');
    if (pct === null || pct === undefined) { if (w) w.classList.add('hidden'); }
    else {
      if (w) w.classList.remove('hidden');
      if (f) f.style.width = Math.max(2, pct) + '%';
    }
  }
  function mb(n) {
    if (typeof n !== 'number' || n < 0) return '—';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function updRender() {
    var ver = $('#updVname'), go = $('#updGo'), ins = $('#updInstall'),
        set = $('#updSettings'), w = $('#updProgWrap'), f = $('#updProg'), later = $('#updLater'),
        stats = $('#updStats'), pctEl = $('#updPct'), mbEl = $('#updMb');
    if (!ver) return;
    ver.textContent = upd.cur
      ? 'النسخة الحالية ' + upd.cur + '  ←  النسخة الجديدة ' + (upd.ver || '—')
      : 'النسخة الجديدة ' + (upd.ver || '—');
    var dl = upd.state === 'download', ready = upd.state === 'ready';
    var showBar = dl || ready;
    if (w) { if (showBar) w.classList.remove('hidden'); else w.classList.add('hidden'); }
    if (f && upd.pct >= 0) f.style.width = Math.max(2, Math.min(100, upd.pct)) + '%';
    if (stats) { if (showBar) stats.classList.remove('hidden'); else stats.classList.add('hidden'); }
    if (pctEl) pctEl.textContent = (upd.pct >= 0 ? Math.min(100, upd.pct) : 0) + '%';
    if (mbEl) mbEl.textContent = (upd.got >= 0 ? mb(upd.got) : '0.0 MB') + ' / ' + (upd.total > 0 ? mb(upd.total) : '— MB');
    if (go) {
      go.classList.toggle('hidden', dl || ready || upd.state === 'install' || upd.state === 'done');
      go.textContent = upd.state === 'error' ? 'جرّب تاني' : (upd.ext ? 'حمّل النسخة الجديدة' : 'حدّث دلوقتي');
    }
    if (ins) ins.classList.toggle('hidden', !ready);
    if (set) set.classList.toggle('hidden', upd.state !== 'perm');
    if (later) later.classList.toggle('hidden', upd.state === 'done');
  }

  window.onUpdate = function (version, url, md5, current, mirrors) {
    upd.ver = version || ''; upd.url = url || ''; upd.md5 = md5 || ''; upd.cur = current || '';
    // سيرفرات التحميل بالترتيب: GitHub Pages الأول، وبعده jsDelivr وبعده نسخة الـrelease
    upd.urls = String(mirrors || '').split('\n').map(function (u) { return u.trim(); }).filter(function (u) { return !!u; });
    if (!upd.urls.length && upd.url) upd.urls = [upd.url];
    if (upd.url && upd.urls.indexOf(upd.url) < 0) upd.urls.unshift(upd.url);
    upd.state = 'idle'; upd.pct = 0; upd.got = 0; upd.total = -1;
    var bar = $('#updateBar');
    if (bar) { bar.setAttribute('data-url', upd.url); bar.setAttribute('data-md5', upd.md5); }
    updRender();
    updOpen(true);
    updBar(true, 'في تحديث جديد' + (version ? ' (' + version + ')' : ''), null);
  };

  window.onUpdateState = function (state, pct, msg, got, total) {
    upd.state = state;
    if (typeof pct === 'number' && pct >= 0) upd.pct = pct;
    if (typeof got === 'number' && got >= 0) upd.got = got;
    if (typeof total === 'number' && total >= 0) upd.total = total;
    var m = $('#updMsg');
    if (m && msg) m.textContent = msg;
    if (state === 'download') {
      if (upd.pct < 0) upd.pct = 0;
      updBar(true, msg || 'بننزّل التحديث…', upd.pct);
    } else if (state === 'ready') {
      upd.pct = 100;
      if (upd.total > 0) upd.got = upd.total;
      updBar(true, 'التحديث نزل — دوس «افتح»', 100);
    } else if (state === 'done') {
      updBar(false);
    } else if (state === 'error') {
      updBar(true, 'التحديث ما نزلش — دوس «افتح»', null);
    } else {
      updBar(true, msg || ('في تحديث جديد' + (upd.ver ? ' (' + upd.ver + ')' : '')), null);
    }
    updRender();
    if (state === 'done') updOpen(false);
  };

  window.onNearby = function (list) {
    renderNearHome(list);
    renderAllDevices(list);
    var ul = $('#nearbyList');
    if (!ul) return;
    if (!list || !list.length) {
      ul.classList.remove('hidden');
      ul.innerHTML = '<li><div class="frow"><span class="fname">مفيش حد ظهر. اتأكد إن التاني فاتح «ابعت ملفات» على نفس الشبكة</span></div></li>';
      return;
    }
    ul.classList.remove('hidden');
    ul.innerHTML = list.map(function (d) {
      var info = d.info || {};
      return '<li><div class="frow"><span class="dot"></span><span class="fname">' + esc(info.name || d.ip) +
        '</span><button class="btn small primary" data-near="' + esc(d.ip) + '|' + (info.port || 8080) + '|' + esc(info.t || '') + '">اتوصل</button></div></li>';
    }).join('');
  };

  window.onShared = function (name) {
    show('send');
    updateSendBar();
  };
  window.onSharedGo = function () { show('send'); };
  window.onSharedMany = function (n) {
    if (!n) return;
    show('send');
    updateSendBar();
  };
  window.onAppsAdded = function () { show('send'); updateSendBar(); };
  window.onInstalled = function (ok, msg) { toast(ok ? 'اتثبتت ✓' : (msg || 'التثبيت ما تمش — جرّب تاني، ولو فضل بيفشل امسح النسخة القديمة من الإعدادات')); };


  window.onPicked = function (list) {
    updateSendBar();   // العدّاد في الشريط التحتاني هو اللي بيقول، مفيش توست يغطّيه
  };
  window.onDl = function (id, got, size) {
    var t = st.transfers[id] || (st.transfers[id] = {});
    if (!t.started && got > 0) { t.resumed = got; }
    t.started = 1;
    t.got = got; t.size = size;
    recvRunTick();
    if (st.guest) renderRemote();
  };
  window.onDlDone = function (id, where, localPath) {
    var t = st.transfers[id] || (st.transfers[id] = {});
    t.done = true; t.where = where || ''; t.localPath = localPath || '';
    var f = findRemote(id);
    hAdd(f ? f.name : 'ملف', f ? f.size : (t.size || 0), 'in', '', t.start ? (Date.now() - t.start) : 0, true);
    recvRunTick();
    if (st.rv) { st.rv.done = (st.rv.done || 0) + 1; if (st.rv.done >= (st.rv.count || 1)) recvRunEnd(); }
    if (st.guest) renderRemote();
    toast('خلص النقل ✓');
  };
  window.onDlErr = function (id, msg) {
    var t = st.transfers[id] || (st.transfers[id] = {});
    t.err = msg || 'وقف';
    if (st.guest) renderRemote();
  };

  // ---------------- camera scan ----------------
  var jsqrLoading = false;
  function ensureJsQR(cb) {
    if (window.jsQR) { cb(); return; }
    if (jsqrLoading) { setTimeout(function () { ensureJsQR(cb); }, 120); return; }
    jsqrLoading = true;
    var sc = document.createElement('script');
    sc.src = 'jsQR.js';
    sc.onload = function () { jsqrLoading = false; cb(); };
    sc.onerror = function () { jsqrLoading = false; toast('مش قادر أحمّل قارئ الكود — اكتب الكود بإيدك بدل ما تصوّره'); };
    document.head.appendChild(sc);
  }

  var scanTries = 0;
  function startScan() {
    // الإذن بياخد لحظة — بنحاول بعد ما المستخدم يقبل، مش قبلها
    if (N && N.askCamera) { try { N.askCamera(); } catch (e) { } }
    scanTries = 0;
    ensureJsQR(function () { tryScan(0); });
  }
  function tryScan(n) {
    if (n > 0 && (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)) {
      if (n >= 4) { scanManual('الكاميرا مش متاحة في المتصفح ده — اكتب الكود'); return; }
      setTimeout(function () { tryScan(n + 1); }, 500);
      return;
    }
    realStartScan();
  }
  window.onCamReady = function (ok) {
    if (ok) { tryScan(0); return; }
    scanManual('مرفوض إذن الكاميرا — افتح إعدادات التطبيق واقبل الكاميرا، أو اكتب الكود');
  };
  // لو الكاميرا مش راضية تشتغل، بنفتح خانة كتابة الكود بدل ما الزرار يبقى ميّت
  function scanManual(msg) {
    toast(msg);
    try { stopScan(); } catch (e) { }
    var box = document.getElementById('scanBox');
    if (box) { box.classList.remove('hidden'); try { box.scrollIntoView({ block: 'center' }); } catch (e) { } }
    var inp = document.getElementById('codeInput');
    if (inp) { try { inp.focus(); } catch (e) { } }
  }

  function realStartScan() {
    $('#camWrap').classList.remove('hidden');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('الكاميرا مش متاحة، اكتب الكود'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } })
      .then(function (s) {
        st.stream = s; st.scanning = true;
        var v = $('#cam'); v.srcObject = s; v.play();
        requestAnimationFrame(tick);
      }).catch(function (e) {
        var nm = (e && e.name) ? e.name : '';
        if (nm === 'NotAllowedError' || nm === 'SecurityError') scanManual('لازم إذن الكاميرا — اقبله أو اكتب الكود');
        else if (scanTries++ < 3) setTimeout(function () { realStartScan(); }, 700);
        else scanManual('مش قادر أفتح الكاميرا — اكتب الكود بإيدك');
      });
  }
  var cv = document.createElement('canvas'), cx = cv.getContext('2d');
  function tick() {
    if (!st.scanning) return;
    var v = $('#cam');
    if (v.readyState === 4 && v.videoWidth) {
      var w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth);
      cv.width = w; cv.height = h;
      cx.drawImage(v, 0, 0, w, h);
      try {
        var img = cx.getImageData(0, 0, w, h);
        var code = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
        if (code && code.data) { stopScan(); onScanned(code.data); return; }
      } catch (e) { }
    }
    requestAnimationFrame(tick);
  }
  function stopScan() {
    st.scanning = false;
    if (st.stream) { st.stream.getTracks().forEach(function (t) { t.stop(); }); st.stream = null; }
    $('#camWrap').classList.add('hidden');
  }
  function onScanned(text) {
    var j = parseJoin(text);
    if (j) { stopScan(); joinPeer(j); return; }
    var url = parseCode(text);
    if (!url) { toast('الكود مش مفهوم — صوّر كود الطرف التاني تاني، أو اكتبه بإيدك'); return; }
    stopScan();
    var onNow = document.querySelector('.screen.on');
    var sending = onNow && onNow.id === 'send' && st.hostFiles && st.hostFiles.length;
    if (url.indexOf('/api/send') >= 0 && N && N.sendTo) { startSendTo(url); return; }
    if (sending) {
      // ده كود اللي هيستقبل: بنحوّله لطلب إرسال بدل ما نفتحه كزائر
      try {
        var u = new URL(url);
        var tk = u.searchParams.get('t') || '';
        var pn = u.searchParams.get('pin') || '';
        startSendTo('http://' + u.hostname + ':' + (u.port || 8080) + '/api/send?t=' + encodeURIComponent(tk) + (pn ? '&pin=' + pn : ''));
        return;
      } catch (e) { }
    }
    connect(url);
  }

  function startSendTo(url) {
    try { localStorage.setItem('lastPeer', url); } catch (e) { }
    st.up = { url: url, files: {} };
    show('send');
    sendStep(3);
    setTimeout(function () { if (st.step === 3) sendStep(4); }, 900);
    if (!st.hostFiles || !st.hostFiles.length) { toast('اختار الملفات الأول وبعدين اختار الجهاز'); sendStep(1); return; }
    renderUp();
    toast('بنبعت لصاحبك…');
    if (isDesk() && N.sendFiles) {
      N.sendFiles(url, st.hostFiles.map(function (f) { return { path: f.path, name: f.name, size: f.size }; }))
        .then(function (r) { if (!r || !r.ok) { /* الرسالة بتظهر جوه القائمة */ } })
        .catch(function () { toast('الإرسال وقف. اتأكد إن الجهاز التاني لسه على نفس الشبكة والشاشة مفتوحة، وجرّب تاني'); });
    } else if (N && N.sendTo) { N.sendTo(url); }
  }

  // ---- اختيار الملفات على الكمبيوتر (مفيش سيرفر بيدير الطابور، الصفحة بتمسكه) ----
  function addDeskFiles(list) {
    var have = {};
    (st.dfiles || []).forEach(function (f) { have[f.path] = 1; });
    (list || []).forEach(function (f) {
      if (!f || !f.path || f.dir || have[f.path]) return;
      st.dfiles.push({ id: 'd' + st.dfiles.length + '_' + Date.now(), path: f.path, name: f.name, size: f.size || 0 });
    });
    renderDeskFiles();
  }
  function renderDeskFiles() {
    st.hostFiles = st.dfiles;
    updateSendBar();
    var el = $('#hostFiles'); if (!el) return;
    if (!st.dfiles.length) { el.innerHTML = ''; return; }
    el.innerHTML = st.dfiles.map(function (f) {
      return '<li data-id="' + f.id + '"><div class="frow"><span class="fname">' + esc(f.name) + '</span>' +
        '<span class="fsize">' + fmt(f.size) + '</span>' +
        '<button class="x" data-dremove="' + f.id + '">×</button></div></li>';
    }).join('');
  }
  // كارت التطبيق: «سطّبه على موبايل» = يبعت الـAPK للموبايل، والموبايل بيسأل على التثبيت.
  function apkSend(name) {
    if (!N || !N.apkInfo) return;
    // التطبيق ممكن يكون أكتر من جزء (base + splits): بنبعتهم كلهم مع بعض.
    var card = document.querySelector('#histList li.appli');
    var names = [name];
    if (card && card.dataset.names) { try { var nl = JSON.parse(card.dataset.names); if (nl && nl.length) names = nl; } catch (e) { } }
    try {
      Promise.all(names.map(function (nm) {
        return Promise.resolve(N.apkInfo(nm)).catch(function () { return null; });
      })).then(function (list) {
        var files = [];
        (list || []).forEach(function (r, i) {
          if (!r || !r.ok) return;
          files.push({ id: 'apk' + i, path: r.path, name: names[i], size: r.size || 0 });
        });
        if (!files.length) { toast('مش لاقي ملف التطبيق في مجلد التنزيل — يمكن اتمسح. ابعتُه من الموبايل تاني'); return; }
        st.dfiles = files;
        renderDeskFiles();
        show('send');
        var box = $('#dsend'); if (box) box.classList.remove('hidden');
        var inp = $('#dcode'); if (inp) { try { inp.focus(); } catch (e) { } }
        toast(files.length > 1 ? ('التطبيق ' + files.length + ' أجزاء — اكتب كود الموبايل') : 'اكتب كود الموبايل تحت وبعدين ابعت');
      }).catch(function () { toast('مش قادر أقرا التطبيق — الملف ممكن يكون ناقص. ابعتُه تاني'); });
    } catch (e) { toast('مش قادر أقرا التطبيق — الملف ممكن يكون ناقص. ابعتُه تاني'); }
  }

  function renderUp() {
    var el = document.getElementById('upList');
    if (!el || !st.up) return;
    var files = st.hostFiles || [];
    el.innerHTML = files.map(function (f) {
      var t = st.up.files[f.name] || {};
      var pct = f.size ? Math.min(100, (t.got || 0) / f.size * 100) : 0;
      var meta = t.err ? '<span class="err">' + esc(t.err) + '</span>'
        : t.done ? '<span class="ok">وصل ✓</span>'
        : '<span>بيبعت ' + pct.toFixed(0) + '%' + etaText(t.got || 0, f.size, speedOf('u' + f.name, t.got || 0)) + '</span>';
      return '<li><div class="frow"><span class="fname">' + esc(f.name) + '</span><span class="fsize">' + fmt(f.size) + '</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="fmeta"><span>' + meta + '</span><span>' + fmt(t.got || 0) + ' من ' + fmt(f.size) + '</span></div></li>';
    }).join('');
  }

  window.onTrusted = function (from) { toast('جهاز موثوق: ' + from); };

  window.onReceipt = function (r) {
    var el = document.getElementById('receipt');
    if (!el) return;
    var secs = Math.max(0.1, (r.ms || 0) / 1000);
    var speed = ((r.size || 0) / 1048576) / secs;
    var good = r.md5ok !== false;
    el.className = 'receipt' + (good ? '' : ' bad');
    el.innerHTML = '<h3><span class="rt">' + (good ? '✓' : '!') + '</span>' +
      (good ? 'الملف وصل زي ما هو' : 'البصمة مش مطابقة') + '</h3>' +
      '<div class="rrow"><span>الملف</span><span>' + esc(r.name || '') + '</span></div>' +
      '<div class="rrow"><span>الحجم</span><span>' + fmt(r.size || 0) + '</span></div>' +
      '<div class="rrow"><span>الوقت</span><span>' + secs.toFixed(1) + ' ثانية</span></div>' +
      '<div class="rrow"><span>السرعة</span><span>' + speed.toFixed(1) + ' م.ب/ث</span></div>' +
      (r.from ? '<div class="rrow"><span>من</span><span>' + esc(r.from) + '</span></div>' : '') +
      '<div class="rrow"><span>البصمة MD5</span><b>' + esc((r.md5 || '').slice(0, 16)) + '…</b></div>';
    el.classList.remove('hidden');
  };

  // ---------------- party mode ----------------
  var partyT = null;
  function partyTick() {
    if (!N || !N.incoming) return;
    var raw = '[]';
    try { raw = N.incoming(); } catch (e) { }
    var list = [];
    try { list = JSON.parse(raw) || []; } catch (e) { }
    var el = document.getElementById('partyList');
    if (!el) return;
    el.innerHTML = list.length ? list.map(function (u) {
      var pct = u.size ? Math.min(100, (u.got || 0) / u.size * 100) : 0;
      return '<li><span class="nname">' + esc(u.name) + '</span>' +
        '<span class="devip">' + esc(u.from || '') + '</span>' +
        '<span class="devpct">' + pct.toFixed(0) + '%</span></li>';
    }).join('') : '<li><span class="nname">مستنيين ملفات…</span></li>';
  }
  function partyOn(on) {
    if (partyT) { clearInterval(partyT); partyT = null; }
    if (on) { partyTick(); partyT = setInterval(partyTick, 900); }
  }

  // ---------- طابور النقل: ملف ورا ملف، شريط للكل وشريط لكل واحد ----------
  var q = { total: 0, idx: -1, done: 0, failed: 0, totalBytes: 0, doneBytes: 0, cur: null, state: {} };
  function qPct() {
    var got = q.doneBytes + (q.cur ? Math.min(q.cur.got || 0, q.cur.size || 0) : 0);
    return q.totalBytes > 0 ? Math.min(100, got / q.totalBytes * 100) : 0;
  }
  function renderQueue() {
    var box = document.getElementById('qBox');
    if (!box) return;
    if (!q.total) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    var el = document.getElementById('qBar');
    if (el) el.style.width = qPct().toFixed(1) + '%';
    var c = document.getElementById('qCount');
    if (c) c.textContent = (q.done + q.failed) + ' من ' + q.total + (q.failed ? (' · ' + q.failed + ' مشي') : '');
    var n = document.getElementById('qNow');
    if (n) n.textContent = q.cur ? (q.cur.name + (q.cur.size ? (' · ' + fmt(q.cur.size)) : '')) : 'خلص';
    var p = document.getElementById('qPct');
    if (p) p.textContent = qPct().toFixed(0) + '%';
    // نفس الأرقام في شاشة الإرسال الجديدة
    var sb = document.getElementById('sdBar'), sp = document.getElementById('sdPct');
    var pc0 = qPct();
    if (sb) sb.style.width = pc0.toFixed(1) + '%';
    if (sp) sp.textContent = pc0.toFixed(0) + '%';
    var rg = document.getElementById('sdRing');
    if (rg) rg.style.strokeDashoffset = String(326.7 * (1 - Math.min(100, pc0) / 100));
    var ss = document.getElementById('sdSub');
    if (ss && q.total) ss.innerHTML = arCount(q.total, 'ملف واحد', 'ملفين', 'ملفات', 'ملف') + ' · <bdi>' + fmtEn(q.totalBytes || q.doneBytes || 0) + '</bdi>';
    var sn = document.getElementById('sdNow');
    if (sn) sn.textContent = q.cur ? q.cur.name : 'خلص';
    var sv = document.getElementById('sdSpeed');
    if (sv) {
      var bps = 0;
      if (q.cur && q.cur.start && q.cur.got) bps = q.cur.got / Math.max(0.2, (Date.now() - q.cur.start) / 1000);
      sv.textContent = bps > 20000 ? (bps / 1048576).toFixed(1) + ' MB/s' : '—';
      var eta = document.getElementById('sdEta');
      if (eta) {
        var left = (q.totalBytes || 0) - (q.doneBytes || 0) - (q.cur ? (q.cur.got || 0) : 0);
        if (bps > 20000 && left > 0) {
          var s2 = Math.round(left / bps);
          eta.textContent = s2 < 1 ? 'باقي لحظات'
            : (s2 >= 60 ? ('باقي ' + Math.floor(s2 / 60) + ' د ' + (s2 % 60) + ' ث') : ('باقي ' + s2 + ' ث'));
        } else eta.textContent = 'باقي لحظات';
      }
    }
    if (q.total && st.step !== 5 && document.getElementById('stepSending')) sendStep(4);
  }
  window.onQPlan = function (total, totalBytes) {
    q = { total: total, idx: -1, done: 0, failed: 0, totalBytes: totalBytes || 0, doneBytes: 0, cur: null, state: {} };
    renderQueue();
  };
  window.onQStart = function (i, total, name, size) {
    waitBar(false);
    if (q.total !== total) { q.total = total; }
    q.idx = i; q.cur = { name: name, size: size || 0, got: 0, start: Date.now() }; q.state[name] = 'sending';
    renderQueue(); renderUp();
  };
  window.onQEnd = function (i, total, name, size, ok) {
    q.state[name] = ok ? 'done' : 'fail';
    if (ok) q.done++; else q.failed++;
    q.doneBytes += (size || 0);
    var ms = (q.cur && q.cur.name === name && q.cur.start) ? (Date.now() - q.cur.start) : 0;
    hAdd(name, size || 0, 'out', '', ms, ok);
    if (q.cur && q.cur.name === name) q.cur = null;
    renderQueue(); renderUp();
  };
  window.onUp = function (name, got, size) {
    if (!st.up) st.up = { files: {} };
    var t = st.up.files[name] || (st.up.files[name] = {});
    t.got = got; t.size = size;
    if (q.cur && q.cur.name === name) { q.cur.got = got; renderQueue(); }
    renderUp();
  };
  window.onUpErr = function (name, msg) {
    if (!st.up) st.up = { files: {} };
    (st.up.files[name] = st.up.files[name] || {}).err = msg || 'وقف';
    renderUp();
  };
  window.onSentOk = function (name, size, to) {
    toast('وصل ✓ ' + (to || ''));
    hAdd(name, size || 0, 'out', to || '');
  };
  window.onUpAll = function () {
    waitBar(false); var pb=$('#pauseBtn'); if(pb) pb.classList.add('hidden'); renderUp(); playSnd('send');
    var ds = document.getElementById('doneSub');
    if (ds) {
      var okN = q.done || 0, failN = q.failed || 0;
      ds.innerHTML = arCount(okN, 'ملف واحد', 'ملفين', 'ملفات', 'ملف') + ' · <bdi>' + fmtEn(q.doneBytes || 0) + '</bdi>' +
        (failN ? ' · ' + failN + ' مشي' : '');
    }
    if (document.getElementById('stepDone')) sendStep(5);
    else toast('خلص الإرسال');
    // لو كنا دخلنا شبكة صاحبنا، نرجّع التطبيق على شبكته الأصلية بعد ما خلصنا
    if (st.joined && N && N.leaveHotspot) { st.joined = false; try { setTimeout(function () { N.leaveHotspot(); }, 1200); } catch (e) { } }
    if (st.allQueue) { setTimeout(startNextAll, 900); }
  };
  window.onUpDone = function (name, where, from, md5ok) {
    var tail = md5ok === true ? ' — سليم ✓' : md5ok === false ? ' — البصمة مش مطابقة!' : '';
    toast('وصل: ' + name + (from ? ' من ' + from : '') + tail); playSnd('recv');
    hAdd(name, 0, 'in', from || '');
  };

  function hostBase() {
    return (st.host && st.host.base) ? st.host.base : 'http://127.0.0.1:' + ((st.host && st.host.port) || 8080);
  }
  // اسم ملف عربي بامتداد لاتيني: نغلفه بعلامات LTR عشان الامتداد مايتقلبش
  function ltrName(x) {
    // نقسم الاسم عند آخر نقطة: الجزء العربي + الامتداد، في سطر اتجاهه LTR —
    // كده الامتداد يقف على يمين الاسم مهما كان اتجاه الصفحة
    var t = String(x == null ? '' : x), i = t.lastIndexOf('.');
    if (i > 0 && /^[A-Za-z0-9]{1,6}$/.test(t.slice(i + 1))) {
      return '<span class="fnbase">' + t.slice(0, i) + '</span><span class="fnext">' + t.slice(i) + '</span>';
    }
    return t;
  }
  function iconUrl(pkg) {
    var t = (st.host && st.host.token) || '';
    return hostBase() + '/icon?pkg=' + encodeURIComponent(pkg) + '&t=' + encodeURIComponent(t);
  }
  function thumbUrl(id, kind) {
    var t = (st.host && st.host.token) || '';
    return hostBase() + '/thumb?id=' + encodeURIComponent(id) + '&kind=' + encodeURIComponent(kind) + '&t=' + encodeURIComponent(t);
  }

  // ---------------- apps ----------------
  // فتح شاشة التطبيقات بدوسة واحدة: الشاشة تظهر فورًا بحالة تحميل،
  // والقايمة توصل من الخلفية من غير ما تعلّق الواجهة.
  function openApps() {
    show('apps');
    var sb = $('#appSearch'); if (sb) { sb.value = ''; }
    if (st.apps) {
      renderApps();
      // تحديث صامت في الخلفية عشان التطبيقات الجديدة تظهر من غير ما نعلّق الشاشة
      if (N && N.listAppsAsync && !st.appsRefreshing) {
        st.appsRefreshing = true;
        try { N.listAppsAsync(); } catch (e) { st.appsRefreshing = false; }
      }
      return;
    }
    if (st.appsLoading) return;
    st.appsLoading = true;
    renderApps();
    if (!N) { st.appsLoading = false; st.appsErr = 'من التطبيق بس'; renderApps(); return; }
    if (N.listAppsAsync) {
      try { N.listAppsAsync(); } catch (e) { st.appsLoading = false; st.appsErr = 'حصلت مشكلة'; renderApps(); }
      return;
    }
    // نسخة قديمة من الجسر: بنجيبها بره دورة الرسم عشان الشاشة متعلّقش
    setTimeout(function () {
      try { st.apps = JSON.parse(N.listApps()); } catch (e) { st.apps = []; }
      st.appsLoading = false;
      renderApps();
    }, 30);
  }
  window.onAppsLoaded = function (json) {
    try { st.apps = (typeof json === 'string') ? JSON.parse(json) : json; } catch (e) { st.apps = []; }
    st.appsLoading = false;
    st.appsRefreshing = false;
    st.appsErr = '';
    if (mState.kind === 'all') { rebuildAll(); return; }
    if (mState.kind === 'apps') { mState.items = appsAsItems(); renderMedia(); return; }
    renderApps();
  };
  function renderApps() {
    var ul = $('#appList');
    if (!ul) return;
    if (st.appsLoading && !st.apps) {
      ul.innerHTML = '<li class="appsload"><span class="spin"></span><b>بنجهّز قائمة التطبيقات…</b></li>';
      return;
    }
    if (st.appsErr) {
      ul.innerHTML = '<li class="appsload"><b>' + esc(st.appsErr) + '</b>' +
        '<button class="btn ghost small2" id="appsRetry">جرّب تاني</button></li>';
      var rb = document.getElementById('appsRetry');
      if (rb) rb.addEventListener('click', function () { st.appsErr = ''; st.apps = null; openApps(); });
      return;
    }
    var q = ($('#appSearch').value || '').trim();
    var list = (st.apps || []).filter(function (a) {
      return !q || (a.label || '').indexOf(q) >= 0 || (a.pkg || '').indexOf(q) >= 0;
    });
    if (!list.length) {
      // القايمة فاضية من الموبايل نفسه، مش من البحث: بنقول السبب الحقيقي بدل شاشة فاضية
      var diag = '';
      try { if (N && N.appsDiag) diag = String(N.appsDiag() || ''); } catch (e) { }
      var why = q ? 'مفيش نتايج للبحث ده'
        : (diag && diag.indexOf('shown=0') >= 0
          ? 'الموبايل مش سامح لناولني يشوف التطبيقات'
          : 'مفيش تطبيقات ظاهرة');
      var tip = q ? 'جرّب اسم تاني.'
        : 'استخدم «ملفات» بدل «تطبيقات» واختار الـAPK أو الملف من هناك.' + (diag ? ' (' + diag + ')' : '');
      ul.innerHTML = '<li class="appsload"><b>' + esc(why) + '</b><small>' + esc(tip) + '</small></li>';
      return;
    }
    $('#appList').innerHTML = list.map(function (a) {
      var sel = st.sel[a.pkg] ? ' sel' : '';
      var icon = '<img src="' + iconUrl(a.pkg) + '" loading="lazy" alt="" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'noimg\')">';
      return '<li class="approw' + sel + '" data-pkg="' + esc(a.pkg) + '">' + icon +
        '<span class="meta"><b>' + esc(a.label) + '</b><small>' + fmt(a.size) +
        (a.splits ? ' · ' + a.splits + ' جزء' : '') + '</small></span>' +
        '<span class="chk">' + (st.sel[a.pkg] ? '✓' : '') + '</span></li>';
    }).join('');
  }


  // ---------------- معاينة الملفات جوّه التطبيق ----------------
  var PV = { name: '', kind: '', page: 0, pages: 1, busy: false };

  function b64ToBuf(b64) {
    var bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
    for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }

  function loadScript(src, cb) {
    var s = document.createElement('script');
    s.src = src;
    s.onload = cb;
    s.onerror = function () { cb(new Error('load')); };
    document.head.appendChild(s);
  }

  function previewKind(name) {
    var n = String(name || '').toLowerCase();
    if (/\.pdf$/.test(n)) return 'pdf';
    if (/\.(docx|doc)$/.test(n)) return 'doc';
    if (/\.(xlsx|xls|csv)$/.test(n)) return 'sheet';
    if (/\.(jpg|jpeg|png|webp|gif)$/.test(n)) return 'img';
    if (/\.(mp4|mkv|webm|3gp|mov|m4v)$/.test(n)) return 'video';
    if (/\.(mp3|m4a|aac|wav|ogg|opus|flac)$/.test(n)) return 'audio';
    return '';
  }

  function closePreview() {
    var m = $('#prevModal');
    if (m) m.classList.add('hidden');
    var b = $('#prevBody');
    if (b) b.innerHTML = '';
    PV.name = ''; PV.busy = false;
  }

  function previewMsg(txt) {
    var b = $('#prevBody');
    if (b) b.innerHTML = '<div class="prevmsg">' + esc(txt) + '</div>';
  }

  function openPreview(name) {
    var kind = previewKind(name);
    var m = $('#prevModal'), body = $('#prevBody'), foot = $('#prevFoot');
    if (!m) return;
    PV.name = name; PV.kind = kind; PV.page = 0; PV.pages = 1;
    $('#prevName').innerHTML = ltrName(name);
    m.classList.remove('hidden');
    if (foot) foot.classList.toggle('hidden', kind !== 'pdf');
    if (kind === 'pdf') renderPdfPage(0);
    else if (kind === 'img') {
      if (N && N.readFileB64) {
        var b64 = '';
        try { b64 = N.readFileB64(name) || ''; } catch (e) { b64 = ''; }
        if (b64) {
          body.innerHTML = '<img src="data:image/jpeg;base64,' + b64 + '" alt="">' +
            '<button class="btn primary small2" id="ocrOpen" style="margin-top:10px">استخرج النص من الصورة</button>';
          var ob = $('#ocrOpen');
          if (ob) ob.onclick = function () { ocrPanel(name); };
        }
        else previewMsg('مش قادر أقرا الصورة — يمكن اتمسحت من التنزيلات');
      } else previewMsg('المعاينة من التطبيق بس');
    }
    else if (kind === 'video' || kind === 'audio') {
      var u = localUrl(name);
      if (!u) { previewMsg('المعاينة من التطبيق بس'); return; }
      if (kind === 'video') body.innerHTML = '<video class="prevmedia" controls playsinline preload="metadata" src="' + u + '"></video>';
      else body.innerHTML = '<div class="prevaudio"><b>' + esc(name) + '</b><audio class="prevmedia" controls preload="metadata" src="' + u + '"></audio></div>';
    }
    else if (kind === 'doc') renderDoc(name);
    else if (kind === 'sheet') renderSheet(name);
    else previewMsg('النوع ده مفيش معاينة ليه — دوس «افتح» وهيظهر في تطبيق تاني');
  }

  // لينك الملف المستلم على السيرفر المحلي — بيتشغّل بيه الفيديو والصوت جوّه التطبيق
  function localUrl(name) {
    if (!st.host || !st.host.base || !st.host.token) return '';
    return st.host.base + '/local/' + encodeURIComponent(name) + '?t=' + encodeURIComponent(st.host.token);
  }

  function playSnd(which) {
    try {
      var on = true;
      try { on = JSON.parse((N && N.getSettings ? N.getSettings() : '{}')).sound !== false; } catch (e) { on = true; }
      if (!on) return;
      var au = new Audio('snd/' + which + '.mp3');
      au.volume = 0.5;
      au.play().catch(function () { });
    } catch (e) { }
  }

  // نص الـPDF: pdf.js بيقرا النص من الملف عشان تقدر تحدده وتدوّر عليه
  function ensurePdfJs(cb) {
    if (window.pdfjsLib) { cb(null); return; }
    try {
      import('./pdf.min.mjs').then(function (m) {
        window.pdfjsLib = m;
        try { m.GlobalWorkerOptions.workerSrc = './pdf.worker.min.mjs'; } catch (e) { }
        cb(null);
      }).catch(function (e) { cb(e || new Error('load')); });
    } catch (e) { cb(e); }
  }

  function showPdfText() {
    if (!N || !N.readFileB64) { previewMsg('النص من التطبيق بس'); return; }
    previewMsg('بنقرا نص الـPDF…');
    ensurePdfJs(function (err) {
      if (err || !window.pdfjsLib) { previewMsg('قراءة النص مش متاحة على الجهاز ده — الصفحات بتتعرض عادي'); return; }
      var b64 = '';
      try { b64 = N.readFileB64(PV.name) || ''; } catch (e) { b64 = ''; }
      if (!b64) { previewMsg('مش قادر أقرا الملف'); return; }
      window.pdfjsLib.getDocument({ data: new Uint8Array(b64ToBuf(b64)) }).promise.then(function (doc) {
        var pages = [];
        var i = 1;
        (function nextPage() {
          if (i > doc.numPages) { paintPdfText(pages); return; }
          doc.getPage(i).then(function (pg) {
            return pg.getTextContent().then(function (tc) {
              var line = (tc.items || []).map(function (it) { return it.str; }).join(' ').replace(/\s+/g, ' ').trim();
              pages.push({ n: i, text: line });
              i++;
              nextPage();
            });
          }).catch(function () { i++; nextPage(); });
        })();
      }).catch(function () { previewMsg('الملف ده مش PDF مقروء'); });
    });
  }

  function paintPdfText(pages) {
    var body = $('#prevBody');
    if (!body) return;
    var all = pages.map(function (p) { return p.text; }).join(' ').trim();
    if (!all) { previewMsg('الـPDF ده صور مش نص — مفيش نص أستخرجه'); return; }
    body.innerHTML = '<div class="pdftext">' +
      '<input id="pdfSearch" class="input small" placeholder="دوّر على كلمة…" dir="auto">' +
      '<div id="pdfHits" class="dim"></div>' +
      pages.map(function (p) { return '<div class="pdfpage"><b>صفحة ' + p.n + '</b><p>' + esc(p.text) + '</p></div>'; }).join('') +
      '</div>';
    var inp = $('#pdfSearch');
    if (!inp) return;
    inp.oninput = function () {
      var q = String(inp.value || '').trim();
      var hits = $('#pdfHits');
      document.querySelectorAll('#prevBody mark').forEach(function (m) { m.outerHTML = m.textContent; });
      if (!q) { if (hits) hits.textContent = ''; return; }
      var count = 0;
      document.querySelectorAll('#prevBody .pdfpage p').forEach(function (el) {
        var txt = el.textContent || '';
        var low = txt.toLowerCase(), ql = q.toLowerCase();
        var idx = low.indexOf(ql);
        if (idx < 0) return;
        var out = '', rest = txt, pos;
        while ((pos = rest.toLowerCase().indexOf(ql)) >= 0) {
          out += esc(rest.slice(0, pos)) + '<mark>' + esc(rest.slice(pos, pos + q.length)) + '</mark>';
          rest = rest.slice(pos + q.length);
          count++;
        }
        out += esc(rest);
        el.innerHTML = out;
      });
      if (hits) hits.textContent = count ? arCount(count, 'نتيجة واحدة', 'نتيجتين', 'نتائج', 'نتيجة') : 'مفيش نتائج';
      var first = document.querySelector('#prevBody mark');
      if (first && first.scrollIntoView) first.scrollIntoView({ block: 'center' });
    };
  }

  // ---------------- استخراج نص من صورة (OCR عربي/إنجليزي) ----------------
  var OCR = { busy: false, worker: null };

  function ensureTess(cb) {
    if (window.Tesseract) { cb(null); return; }
    loadScript('tess/tesseract.min.js', function (e) {
      if (!window.Tesseract) { cb(e || new Error('load')); return; }
      cb(null);
    });
  }

  function ocrPanel(name) {
    var body = $('#prevBody');
    if (!body) return;
    body.innerHTML = '<div class="ocrbox">' +
      '<div class="ocrbar"><b>استخراج النص من الصورة</b><span class="dim" id="ocrState">جاهز</span></div>' +
      '<button class="btn primary small2" id="ocrGo">استخرج النص</button>' +
      '<div id="ocrProg" class="dim"></div>' +
      '<textarea id="ocrOut" class="input ocrtext" placeholder="النص هيظهر هنا…" spellcheck="false"></textarea>' +
      '<div class="ocrfoot"><button class="btn ghost small2" id="ocrCopy">انسخ النص</button>' +
      '<button class="btn ghost small2" id="ocrSend">ابعته كملف نصي</button></div>' +
      '</div>';
    var go = $('#ocrGo');
    if (go) go.onclick = function () { runOcr(name); };
    var cp = $('#ocrCopy');
    if (cp) cp.onclick = function () {
      var t = $('#ocrOut');
      if (!t || !t.value) { toast('مفيش نص لسه'); return; }
      t.select();
      try { document.execCommand('copy'); toast('اتنسخ'); } catch (e) { toast('مش عارف أنسخ — حدد النص بإيدك'); }
    };
    var sd = $('#ocrSend');
    if (sd) sd.onclick = function () {
      var t = $('#ocrOut');
      if (!t || !t.value.trim()) { toast('مفيش نص لسه'); return; }
      if (N && N.addClipboardText) {
        try { N.addClipboardText(); } catch (e) { }
        toast('النص اتضاف كملف — تقدر تبعته');
      }
    };
  }

  function runOcr(name) {
    if (OCR.busy) { toast('في استخراج شغال دلوقتي'); return; }
    var out = $('#ocrOut'), st = $('#ocrState'), prog = $('#ocrProg'), btn = $('#ocrGo');
    if (!N || !N.readFileB64) { if (st) st.textContent = 'من التطبيق بس'; return; }
    var b64 = '';
    try { b64 = N.readFileB64(name) || ''; } catch (e) { b64 = ''; }
    if (!b64) { if (st) st.textContent = 'مش قادر أقرا الصورة'; return; }
    var ext = (/\.png$/i.test(name) ? 'png' : /\.webp$/i.test(name) ? 'webp' : 'jpeg');
    var dataUrl = 'data:image/' + ext + ';base64,' + b64;
    OCR.busy = true;
    if (btn) btn.disabled = true;
    if (st) st.textContent = 'بنجهّز المحرك…';
    ensureTess(function (err) {
      if (err || !window.Tesseract) {
        OCR.busy = false; if (btn) btn.disabled = false;
        if (st) st.textContent = 'محرك الاستخراج مش متاح';
        return;
      }
      try {
        if (!OCR.worker) {
          OCR.worker = window.Tesseract.createWorker(['ara', 'eng'], 1, {
            workerPath: 'tess/worker.min.js',
            corePath: 'tess/tesseract-core-simd.wasm.js',
            langPath: 'tess/',
            workerBlobURL: false,
            gzip: true,
            logger: function (m) {
              if (prog && m && m.status) {
                prog.textContent = m.status === 'recognizing text'
                  ? ('بيقرا… ' + Math.round((m.progress || 0) * 100) + '٪')
                  : m.status;
              }
            }
          });
        }
        if (st) st.textContent = 'بيشتغل…';
        OCR.worker.then(function (w) {
          w.recognize(dataUrl).then(function (r) {
            var txt = (r && r.data && r.data.text) || '';
            txt = txt.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
            if (out) out.value = txt || 'مفيش نص واضح في الصورة';
            if (st) st.textContent = txt ? 'خلص ✓' : 'مفيش نص';
            if (prog) prog.textContent = '';
            OCR.busy = false;
            if (btn) btn.disabled = false;
          }).catch(function () {
            OCR.busy = false; if (btn) btn.disabled = false;
            if (st) st.textContent = 'الاستخراج فشل — جرّب صورة أوضح';
          });
        }).catch(function () {
          OCR.busy = false; if (btn) btn.disabled = false;
          if (st) st.textContent = 'المحرك مش عارف يشتغل';
        });
      } catch (e) {
        OCR.busy = false; if (btn) btn.disabled = false;
        if (st) st.textContent = 'المحرك مش عارف يشتغل';
      }
    });
  }

  function renderPdfPage(page) {
    if (!N || !N.pdfPreview) { previewMsg('المعاينة من التطبيق بس'); return; }
    previewMsg('بنجهّز الصفحة…');
    setTimeout(function () {
      var raw = '';
      try { raw = N.pdfPreview(PV.name, page, Math.min(1400, Math.round((window.innerWidth || 380) * 2.2))); } catch (e) { raw = ''; }
      var o = {};
      try { o = JSON.parse(raw || '{}'); } catch (e) { o = {}; }
      if (!o || !o.img) { previewMsg((o && o.error) || 'مش قادر أعرض الصفحة دي'); return; }
      PV.page = o.page || 0; PV.pages = o.pages || 1;
      $('#prevBody').innerHTML = '<img src="' + o.img + '" alt="">';
      var p = $('#prevPage');
      if (p) p.textContent = 'صفحة ' + (PV.page + 1) + ' من ' + PV.pages;
      var pt = $('#prevText');
    if (pt) pt.onclick = function () {
      if (PV.kind === 'pdf') showPdfText();
      else previewMsg('النص لملفات الـPDF بس');
    };
    var pp = $('#prevPrev'), pn = $('#prevNext');
      if (pp) pp.disabled = PV.page <= 0;
      if (pn) pn.disabled = PV.page >= PV.pages - 1;
    }, 10);
  }

  function renderDoc(name) {
    previewMsg('بنقرا المستند…');
    var go = function () {
      if (!window.mammoth) { previewMsg('مكتبة قراءة Word مش موجودة'); return; }
      var b64 = '';
      try { b64 = N && N.readFileB64 ? (N.readFileB64(name) || '') : ''; } catch (e) { b64 = ''; }
      if (!b64) { previewMsg('مش قادر أقرا الملف — يمكن اتمسح من التنزيلات'); return; }
      try {
        window.mammoth.convertToHtml({ arrayBuffer: b64ToBuf(b64) }, {})
          .then(function (r) {
            var html = (r && r.value) || '';
            if (!html) { previewMsg('المستند فاضي أو مش مقروء'); return; }
            $('#prevBody').innerHTML = '<div class="doc">' + html + '</div>';
          })
          .catch(function () { previewMsg('الملف ده مش Word سليم'); });
      } catch (e) { previewMsg('مش قادر أفتح المستند'); }
    };
    if (window.mammoth) go(); else loadScript('mammoth.browser.min.js', function () { go(); });
  }

  function renderSheet(name) {
    previewMsg('بنقرا الجدول…');
    var go = function () {
      if (!window.XLSX) { previewMsg('مكتبة قراءة Excel مش موجودة'); return; }
      var b64 = '';
      try { b64 = N && N.readFileB64 ? (N.readFileB64(name) || '') : ''; } catch (e) { b64 = ''; }
      if (!b64) { previewMsg('مش قادر أقرا الملف — يمكن اتمسح من التنزيلات'); return; }
      try {
        var wb = window.XLSX.read(new Uint8Array(b64ToBuf(b64)), { type: 'array' });
        var first = wb.SheetNames && wb.SheetNames[0];
        if (!first) { previewMsg('الملف مفيهوش شيتات'); return; }
        var html = window.XLSX.utils.sheet_to_html(wb.Sheets[first]);
        $('#prevBody').innerHTML = '<div class="sheet">' + html + '</div>';
      } catch (e) { previewMsg('الملف ده مش Excel سليم'); }
    };
    if (window.XLSX) go(); else loadScript('xlsx.full.min.js', function () { go(); });
  }

  function initPreview() {
    var m = $('#prevModal');
    if (!m) return;
    var cl = $('#prevClose'); if (cl) cl.onclick = closePreview;
    m.addEventListener('click', function (e) { if (e.target === m) closePreview(); });
    var pp = $('#prevPrev'), pn = $('#prevNext');
    if (pp) pp.onclick = function () { if (PV.kind === 'pdf' && PV.page > 0) renderPdfPage(PV.page - 1); };
    if (pn) pn.onclick = function () { if (PV.kind === 'pdf' && PV.page < PV.pages - 1) renderPdfPage(PV.page + 1); };
  }

  window.openPreview = openPreview;

  // ---------------- media browsing ----------------
  var mState = { kind: 'all', items: [], sel: {}, picked: {}, order: [], off: 0, more: true, loading: false, need: '', partial: false, asked: {} };

  function mediaTitle(k) { return k === 'video' ? 'فيديوهات' : k === 'audio' ? 'موسيقى' : 'صور'; }
  // بالـ«ال» عشان الجملة تطلع مظبوطة: «محتاج إذن الصور» مش «إذن صور»
  function mediaNoun(k) { return k === 'video' ? 'الفيديوهات' : k === 'audio' ? 'الموسيقى' : 'الصور'; }

  function renderMedia() {
    var gridId = mState.grid || 'mediaList';
    var ul = document.getElementById(gridId);
    if (!ul) return;
    if (mState.need) {
      ul.innerHTML = '<li class="needbox"><b>محتاج إذن ' + mediaNoun(mState.kind) + '</b>' +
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
    paintBar();
    paintPlaceBar();
    var html = '';
    if (mState.partial) {
      html += '<li class="needbox" style="grid-column:1/-1"><b>بتشوف جزء من ' + mediaNoun(mState.kind) + ' بس</b>' +
        '<small>الموبايل سامح لناولني باللي اخترته انت. دوس تحت عشان تشوف الكل.</small>' +
        '<button class="btn ghost small2" id="mediaAllPerm">سمّح بكل ' + mediaNoun(mState.kind) + '</button></li>';
    }
    var q = (document.getElementById('sendSearch') || {}).value || '';
    q = String(q).trim().toLowerCase();
    var src = mState.items;
    if (q) src = src.filter(function (m) { return String(m.name || '').toLowerCase().indexOf(q) >= 0; });
    html += src.map(function (m, i) {
      var on = !!mState.sel[m.id];
      var sel = on ? ' sel' : '';
      var num = on ? '<span class="picknum">✓</span>' : '';
      var pic = '<span class="mthumb"><img loading="lazy" src="' + (m.kind === 'app' ? iconUrl(m.pkg) : thumbUrl(m.id, m.kind)) +
        '" alt="" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'noimg\');this.parentNode.setAttribute(\'data-k\',\'' + esc(m.kind) + '\')"></span>' + num;
      return '<li class="mcard' + sel + '" data-mid="' + m.id + '" data-k="' + esc(m.kind) + '">' + pic +
        '<span class="mname" dir="ltr">' + ltrName(esc(m.name)) + '</span><small>' + fmtEn(m.size) + '</small></li>';
    }).join('');
    var moreId = gridId === 'sendGrid' ? 'sendMore' : 'mediaMore';
    if (mState.more) html += '<li class="morebox"><button class="btn ghost small2" id="' + moreId + '">هات كمان</button></li>';
    ul.innerHTML = html;
    var more = document.getElementById(moreId);
    if (more) more.addEventListener('click', function () { loadMediaPage(true); });
    var allp = document.getElementById('mediaAllPerm');
    if (allp) allp.addEventListener('click', function () {
      mState.asked[mState.kind] = 0;
      if (N && N.askMediaPermission) { try { N.askMediaPermission(mState.kind); } catch (e) { } }
      else toast('من التطبيق بس');
    });
  }

  // قراءة MediaStore على خيط خلفي: الشاشة بتفضل سلسة مهما كان عدد الصور
  // تبويب «كل الملفات»: بنجيب أول صفحة من كل نوع وندمجهم بالتاريخ
  var allBuf = null;
  function loadAllMedia() {
    mState.items = []; mState.sel = {}; mState.order = []; mState.off = 0;
    mState.more = false; mState.need = ''; mState.loading = true;
    allBuf = { image: [], video: [], audio: [] };
    mState.allLeft = 3;
    renderMedia();
    ensureApps();
    if (!N || !N.mediaPageAsync) { mState.loading = false; rebuildAll(); return; }
    ['image', 'video', 'audio'].forEach(function (k) {
      try { N.mediaPageAsync(k, 0, 40); } catch (e) { mState.allLeft--; }
    });
  }

  function loadMediaPage(more) {
    if (mState.kind === 'all' && !more) { loadAllMedia(); return; }
    if (!N || (!N.mediaPageAsync && !N.mediaPage)) { mState.need = ''; mState.items = []; renderMedia(); return; }
    if (mState.loading) return;
    mState.loading = true;
    if (!more) { mState.items = []; mState.sel = {}; mState.order = []; mState.off = 0; mState.more = true; mState.need = ''; }
    renderMedia();
    if (N.mediaPageAsync) {
      try { N.mediaPageAsync(mState.kind, mState.off, 60); } catch (e) { mState.loading = false; renderMedia(); }
      return;
    }
    setTimeout(function () {
      var raw = '';
      try { raw = N.mediaPage(mState.kind, mState.off, 60); } catch (e) { raw = ''; }
      window.onMediaPage(mState.kind, mState.off, raw);
    }, 20);
  }
  window.onMediaPage = function (kind, off, obj) {
    if (mState.kind === 'all') {
      var o2 = obj;
      if (typeof o2 === 'string') { try { o2 = JSON.parse(o2); } catch (e) { o2 = {}; } }
      o2 = o2 || {};
      if (!allBuf) allBuf = { image: [], video: [], audio: [] };
      if (kind && allBuf[kind]) allBuf[kind] = o2.items || [];
      mState.allLeft = (typeof mState.allLeft === 'number' ? mState.allLeft : 1) - 1;
      if (mState.allLeft > 0) return;
      rebuildAll();
      return;
    }
    if (kind && kind !== mState.kind) { mState.loading = false; return; }
    // رد قديم من تبويب اتغيّر: لو الـoffset مش اللي مستنيينه منضيفهوش (كان بيكرر الملفات)
    if (typeof off === 'number' && off !== mState.off) { return; }
    if (typeof obj === 'string') { try { obj = JSON.parse(obj); } catch (e) { obj = {}; } }
    obj = obj || {};
    if (obj.need) { mState.need = obj.need; mState.loading = false; renderMedia(); return; }
    mState.partial = !!obj.partial;
    var got = obj.items || [];
    mState.off += got.length;
    mState.items = mState.items.concat(got);
    mState.more = got.length >= 60;
    mState.loading = false;
    renderMedia();
  };

  // رد إذن الميديا: لو اتقبل نعيد تحميل الشاشة، ولو اترفض نقول السبب وزرار الإعدادات
  window.onMediaPerm = function (ok) {
    if (ok) { mState.need = ''; loadMediaPage(false); return; }
    mState.need = mState.kind; mState.loading = false; renderMedia();
  };

  function paintBar() {
    var selCount = mState.order.length, selBytes = 0;
    mState.items.forEach(function (m) { if (mState.sel[m.id]) selBytes += Number(m.size) || 0; });
    var bar = document.getElementById('pickBar');
    if (bar) bar.classList.toggle('hidden', !selCount);
    var label = arCount(selCount, 'ملف واحد', 'ملفين', 'ملفات', 'ملف') + ' · ' + fmt(selBytes);
    var t1 = document.getElementById('pickCount');
    if (t1) t1.textContent = label;
    var sb = document.getElementById('sendPickBar'), sc = document.getElementById('sendPickCount');
    if (sb) sb.classList.toggle('hidden', !(selCount && mState.grid === 'sendGrid'));
    if (sc) sc.textContent = label;
  }

  function renumber() {
    var cards = document.querySelectorAll('#mediaList .mcard, #sendGrid .mcard');
    Array.prototype.forEach.call(cards, function (c) {
      var b = c.querySelector('.picknum');
      if (!b) return;
      b.textContent = '✓';
    });
  }

  // أنيميشن الطيران: المصغّر بيطير من مكانه في الجريد للشريط التحتاني ويهبط فيه
  function flyThumb(img, fromRect, toRect, back, done) {
    try {
      var size = Math.max(28, Math.min(fromRect.width, 66));
      var el = document.createElement('div');
      el.className = 'flythumb';
      if (img) el.style.backgroundImage = 'url("' + img.replace(/"/g, '\\"') + '")';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.left = (fromRect.left + fromRect.width / 2 - size / 2) + 'px';
      el.style.top = (fromRect.top + fromRect.height / 2 - size / 2) + 'px';
      document.body.appendChild(el);
      var dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
      var dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
      var arc = back ? 70 : -70;
      var frames = [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(' + (dx * 0.5) + 'px,' + (dy * 0.5 + arc) + 'px) scale(.72)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.3)', opacity: 0 }
      ];
      var opts = { duration: 280, easing: 'cubic-bezier(.32,.72,.36,1)', fill: 'forwards' };
      var fin = function () {
        if (fin.called) return; fin.called = 1;
        if (el.parentNode) el.parentNode.removeChild(el); if (done) done();
      };
      // شبكة أمان: لو حدث إنهاء الأنيميشن ماوصلش، العدّاد لازم يتحدّث برضه والمصغّر يتشال
      setTimeout(fin, 480);
      if (el.animate) { var an = el.animate(frames, opts); an.onfinish = fin; an.oncancel = fin; }
      else {
        el.style.transition = 'transform .28s ease-out, opacity .28s ease-out';
        requestAnimationFrame(function () { el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.3)'; el.style.opacity = '0'; });
        setTimeout(fin, 320);
      }
    } catch (e) { if (done) done(); }
  }
  function barTarget() {
    var b = document.getElementById('sbCount');
    if (b && !b.classList.contains('hidden')) return b.getBoundingClientRect();
    var bar = document.getElementById('sendBar');
    return (bar || document.body).getBoundingClientRect();
  }
  function pulseBar() {
    var bar = document.getElementById('sendBar'), c = document.getElementById('sbCount');
    [bar, c].forEach(function (el) {
      if (!el) return;
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    });
    setTimeout(function () { if (bar) bar.classList.remove('bump'); if (c) c.classList.remove('bump'); }, 340);
  }

  // تحديث الكارت نفسه بدل ما نعيد رسم الشبكة كلها (أسرع بكتير مع السحب)
  function mediaToggle(id) {
    if (!id) return;
    var card = document.querySelector('#mediaList .mcard[data-mid="' + id + '"], #sendGrid .mcard[data-mid="' + id + '"]');
    if (mState.sel[id]) {
      delete mState.sel[id];
      delete mState.picked[id];
      var k = mState.order.indexOf(id);
      if (k >= 0) mState.order.splice(k, 1);
      if (card) {
        card.classList.remove('sel');
        var b0 = card.querySelector('.picknum');
        if (b0) b0.remove();
      }
      // الإلغاء مش بيطيّر حاجة، فالعدّاد يتحدّث على طول
      try { updateSendBar(); } catch (e) { }
    } else {
      mState.sel[id] = true;
      var it = null;
      (mState.items || []).forEach(function (m) { if (m.id === id) it = m; });
      if (it) mState.picked[id] = it;
      mState.order.push(id);
      if (card) {
        var im = card.querySelector('img');
        flyThumb(im ? im.src : '', card.getBoundingClientRect(), barTarget(), false, function () {
          updateSendBar(); pulseBar();
        });
      }
      if (card) {
        card.classList.add('sel');
        var b = card.querySelector('.picknum');
        if (!b) { b = document.createElement('span'); b.className = 'picknum'; card.appendChild(b); }
        b.textContent = '✓';
      }
    }
    renumber();
    try { updateSendBar(true); } catch (e) { }
    paintBar();
  }

  function loadMedia(kind) {
    paintMediaCounts();
    // أول دخول للشاشة: نطلب إذن الصور/الفيديو/الموسيقى على طول بدل ما نسيبها فاضية
    if (N && N.askMediaPermission && !mState.asked[kind || 'image']) {
      mState.asked[kind || 'image'] = 1;
      try { N.askMediaPermission(kind || 'image'); } catch (e) { }
    }
    // شبكة الإرسال بتسيب mState.grid على sendGrid؛ لو دخلنا شاشة المكتبة لازم نرجّعه،
    // وإلا الصور تترسم في القايمة المخفية والشاشة تفضل فاضية.
    mState.grid = 'mediaList';
    mState.kind = kind || 'image';
    document.querySelectorAll('.mtab[data-kind]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-kind') === mState.kind); });
    var t = document.getElementById('mediaTitle');
    if (t) t.textContent = mediaTitle(mState.kind);
    loadMediaPage(false);
  }

  // شريط المكان: اسم المكان اللي بنتصفح فيه + عدد الملفات في التصنيف المختار
  var mediaCountsCache = { image: -1, video: -1, audio: -1 };
  function paintMediaCounts() {
    if (N && N.mediaCounts) {
      try {
        var c = JSON.parse(N.mediaCounts() || '{}');
        mediaCountsCache = { image: c.image, video: c.video, audio: c.audio };
      } catch (e) { }
    }
    paintPlaceBar();
  }
  function paintPlaceBar() {
    var nm = document.getElementById('placeName'), ct = document.getElementById('placeCount');
    if (!nm || !ct) return;
    var k = mState.kind || 'image';
    nm.textContent = (k === 'apps') ? 'التطبيقات المثبتة' : 'وحدة التخزين الداخلية';
    var n = -1;
    if (k === 'apps') n = (st.apps && st.apps.length) ? st.apps.length : -1;
    else if (k === 'all') {
      var a = mediaCountsCache.image, b = mediaCountsCache.video, d = mediaCountsCache.audio;
      var ap = (st.apps && st.apps.length) ? st.apps.length : 0;
      n = (a >= 0 || b >= 0 || d >= 0) ? (Math.max(a, 0) + Math.max(b, 0) + Math.max(d, 0) + ap) : -1;
    } else n = mediaCountsCache[k];
    ct.textContent = (typeof n === 'number' && n >= 0) ? String(n) : '—';
  }

  // شاشة الإرسال: جريد واحد فيه كل الأنواع. التبويبات بتفلتر بس.
  function appsAsItems() {
    return (st.apps || []).map(function (a) {
      return { id: 'app:' + a.pkg, kind: 'app', name: a.label || a.pkg, size: a.size || 0, pkg: a.pkg };
    });
  }
  function ensureApps() {
    if (st.apps || st.appsLoading || !N || !N.listAppsAsync) return;
    st.appsLoading = true;
    try { N.listAppsAsync(); } catch (e) { st.appsLoading = false; }
  }
  function rebuildAll() {
    if (!allBuf) return;
    var media = [].concat(allBuf.image || [], allBuf.video || [], allBuf.audio || []);
    media.sort(function (a, b) { return (Number(b.date) || 0) - (Number(a.date) || 0); });
    var merged = [].concat(appsAsItems(), media);
    mState.items = merged;
    mState.loading = false; mState.partial = false; mState.need = '';
    renderMedia();
  }
  function sendTab(kind) {
    var tabs = document.querySelectorAll('#sendTabs .mtab');
    Array.prototype.forEach.call(tabs, function (b) { b.classList.toggle('on', b.getAttribute('data-sk') === kind); });
    mState.grid = 'sendGrid';
    mState.kind = kind;
    mState.loading = false;
    mState.need = '';
    if (kind === 'apps') {
      ensureApps();
      mState.items = appsAsItems();
      paintMediaCounts();
      renderMedia();
      return;
    }
    paintMediaCounts();
    loadMediaPage(false);
  }

  function initSendTabs() {
    var tabs = document.querySelectorAll('#sendTabs .mtab');
    Array.prototype.forEach.call(tabs, function (b) {
      b.addEventListener('click', function () {
        // التطبيقات في نفس الجريد — مفيش شاشة تانية ولا أي تنقّل
        sendTab(b.getAttribute('data-sk'));
      });
    });
    var grid = document.getElementById('sendGrid');
    if (grid) grid.addEventListener('click', function (e) {
      if (mState.dragged) { mState.dragged = false; return; }
      var li = e.target.closest ? e.target.closest('[data-mid]') : null;
      if (!li) return;
      mediaToggle(li.getAttribute('data-mid'));
    });
    var add = document.getElementById('sendAdd');
    if (add) add.addEventListener('click', function () {
      var pick = mState.items.filter(function (m) { return mState.sel[m.id]; });
      if (!pick.length) { toast('اختار صورة أو أكتر الأول'); return; }
      if (!N || !N.addMedia) { toast('من التطبيق بس'); return; }
      N.addMedia(JSON.stringify(pick));
      mState.sel = {}; mState.order = [];
      mState.items = mState.items.slice();
      renderMedia(); paintBar();
      toast('اتضافوا للقايمة — تحت تقدر تختار الجهاز');
      updateSendBar();
    });
    var pa = document.getElementById('pickApps');
    if (pa) pa.addEventListener('click', function () { sendTab('apps'); });
  }

  if (document.getElementById('sendTabs')) { try { initSendTabs(); } catch (e) { } }

  function initMedia() {
    document.querySelectorAll('.mtab[data-kind]').forEach(function (b) {
      b.addEventListener('click', function () { loadMedia(b.getAttribute('data-kind')); });
    });
    var list = document.getElementById('mediaList');
    if (list) list.addEventListener('click', function (e) {
      if (mState.dragged) { mState.dragged = false; return; }
      var li = e.target.closest ? e.target.closest('[data-mid]') : null;
      if (!li) return;
      mediaToggle(li.getAttribute('data-mid'));
    });

    // السحب بالإصبع: تدوس وتسحب على الصور يتحددوا ورا بعض
    if (list) {
      var dragOn = null;
      var applyAt = function (x, y) {
        var el = document.elementFromPoint(x, y);
        var card = el && el.closest ? el.closest('[data-mid]') : null;
        if (!card) return;
        var id = card.getAttribute('data-mid');
        if (mState.sel[id] === dragOn) return;
        mediaToggle(id);
        mState.dragged = true;
      };
      list.addEventListener('pointerdown', function (e) {
        var li = e.target.closest ? e.target.closest('[data-mid]') : null;
        if (!li || e.pointerType === 'mouse' && e.button !== 0) return;
        dragOn = !mState.sel[li.getAttribute('data-mid')];
        mState.dragging = true;
        try { list.setPointerCapture(e.pointerId); } catch (err) { }
      });
      list.addEventListener('pointermove', function (e) {
        if (!mState.dragging) return;
        e.preventDefault();
        applyAt(e.clientX, e.clientY);
      });
      var endDrag = function () { mState.dragging = false; };
      list.addEventListener('pointerup', endDrag);
      list.addEventListener('pointercancel', endDrag);
      list.addEventListener('pointerleave', endDrag);
    }
    var allB = document.getElementById('pickAll');
    if (allB) allB.addEventListener('click', function () {
      mState.sel = {}; mState.order = [];
      mState.items.forEach(function (m) { mState.sel[m.id] = true; mState.order.push(m.id); });
      renderMedia();
    });
    var clrB = document.getElementById('pickClear');
    if (clrB) clrB.addEventListener('click', function () {
      mState.sel = {}; mState.order = []; renderMedia();
    });

    var add = document.getElementById('addMediaBtn');
    if (add) add.addEventListener('click', function () {
      var pick = mState.items.filter(function (m) { return mState.sel[m.id]; });
      if (!pick.length) { toast('اختار ملف واحد على الأقل وبعدين دوس ضيف'); return; }
      if (!N || !N.addMedia) { toast('من التطبيق بس'); return; }
      N.addMedia(JSON.stringify(pick));
      mState.sel = {}; mState.order = [];
      setTimeout(function () { show('send'); }, 300);
    });
    window.onMediaPerm = function () { loadMediaPage(false); };
  }

  // ---------------- home: history + nearby + tiles ----------------
  var HKEY = 'nawelni.hist', hSent = {};
  function hRead() { try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch (e) { return []; } }
  function hWrite(l) { try { localStorage.setItem(HKEY, JSON.stringify(l.slice(0, 20))); } catch (e) { } }
  function hAdd(name, size, dir, dev, ms, ok) {
    var l = hRead();
    l.unshift({ n: name || 'ملف', s: size || 0, d: dir, t: Date.now(), v: dev || '',
                ms: ms || 0, ok: ok === false ? 0 : 1 });
    hWrite(l); renderHist();
    if (typeof renderSetHist === 'function') { try { renderSetHist(); } catch (e) { } }
  }
  function hSpeed(h) {
    if (!h.ms || !h.s) return '';
    return ((h.s / 1048576) / (h.ms / 1000)).toFixed(1) + ' م.ب/ث';
  }
  function ago(t) {
    var d = Math.max(0, Date.now() - t) / 1000;
    if (d < 60) return 'دلوقتي';
    if (d < 3600) return Math.round(d / 60) + ' دقيقة';
    if (d < 86400) return Math.round(d / 3600) + ' ساعة';
    return Math.round(d / 86400) + ' يوم';
  }
  function wireDesktopOpen() {
    if (window.innerWidth < 900 || !N || !N.openDoc) return;
    var ul = document.getElementById('histList');
    if (!ul || ul.dataset.wired) return;
    ul.dataset.wired = '1';
    ul.addEventListener('click', function (ev) {
      var li = ev.target.closest('li');
      if (!li || li.classList.contains('appli')) return;
      var nm = li.querySelector('.hname');
      if (nm && nm.textContent) { try { N.openDoc(nm.textContent); } catch (e) { } }
    });
    ul.style.cursor = 'pointer';
  }

  /** زراير سطر النقل في خانة واحدة — زمان كانوا فوق بعض في نفس الخانة. */
  function histActs(h, inb) {
    if (!inb || isDesk()) return '';
    var out = '<span class="hacts">';
    out += '<button class="btn ghost small2 hopen" data-openf="' + esc(h.n) + '">افتح</button>';
    if (previewKind(h.n)) out += '<button class="btn ghost small2 hopen" data-prevf="' + esc(h.n) + '">معاينة</button>';
    return out + '</span>';
  }

  function renderHist() {
    var el = $('#histList'); if (!el) return;
    var l = hRead();
    if (!l.length) {
      el.innerHTML = '<li class="empty"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" ' +
        'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg>' +
        '<span>لا توجد عمليات سابقة</span></li>';
      var ch0 = $('#clearHist'); if (ch0) ch0.classList.add('hidden');
      return;
    }
    el.innerHTML = l.slice(0, 5).map(function (h) {
      var inb = h.d === 'in';
      // على الكمبيوتر: الـAPK تطبيق مش ملف — كارت باسم التطبيق وأيقونته وإجراءين.
      if (inb && isDesk() && /\.apk$/i.test(h.n || '')) {
        return '<li class="appli" data-name="' + esc(h.n) + '">' +
          '<span class="apkicon" data-icon="' + esc(h.n) + '">' + APKSVG + '</span>' +
          '<span class="apkinfo"><b>' + esc(appName(h.n)) + '</b>' +
          '<span class="apkmeta" data-bytes="' + (h.s || 0) + '">تطبيق أندرويد<span class="apkver"></span> · <span class="apksz">' + fmt(h.s) + '</span> · ' + ago(h.t) + '</span></span>' +
          '<span class="apkacts">' +
            '<button class="btn small primary" data-apksend="' + esc(h.n) + '">سطّبه على موبايل</button>' +
            '<button class="btn small ghost" data-apkopen="' + esc(h.n) + '">المجلد</button>' +
          '</span></li>';
      }
      return '<li><span class="hdir ' + (inb ? 'hin' : 'hout') + '">' + (inb ? '↓' : '↑') + '</span>' +
        '<span class="hname" dir="auto">' + esc(h.n) + '</span>' +
        '<span class="hmeta">' + (inb ? 'استلمت' + (h.v ? ' من <bdi>' + esc(h.v) + '</bdi>' : '') : 'بعتّ' + (h.v ? ' إلى <bdi>' + esc(h.v) + '</bdi>' : '')) +
          ' · <bdi>' + fmt(h.s) + '</bdi> · ' + ago(h.t) + '</span>' +
        histActs(h, inb) + '</li>';
    }).join('');
    var ch1 = $('#clearHist'); if (ch1) ch1.classList.remove('hidden');
    fillApkIcons();
  }

  var APKSVG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9h10v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/><path d="M9 9l-1.6-3M15 9l1.6-3M9.5 13.5h.01M14.5 13.5h.01"/></svg>';
  function appName(n) {
    var s = String(n || '').replace(/\.apk$/i, '');
    s = s.split(/\.split/i)[0];
    s = s.replace(/[_]+/g, ' ').trim();
    s = s.replace(/[\s\-_]*v?\d+(\.\d+){1,3}$/i, '').replace(/[\s\-_]+$/, '').trim();
    return s || 'تطبيق';
  }
  // الأيقونة من جوه الـAPK نفسه (main بيقرأها من الأرشيف).
  // وكمان: أجزاء التطبيق الواحد (base + splits) بتتجمع في كارت واحد بدل كروت كتير.
  function fillApkIcons() {
    if (!isDesk() || !N.apkInfo) return;
    var els = document.querySelectorAll('.apkicon[data-icon]');
    var byPkg = {};
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        if (el.dataset.done) return;
        el.dataset.done = '1';
        try {
          Promise.resolve(N.apkInfo(el.getAttribute('data-icon'))).then(function (r) {
            if (!r || !r.ok) return;
            var li = el.closest('li');
            if (!li) return;
            if (r.icon) el.innerHTML = '<img src="' + r.icon + '" alt="">';
            var ver = li.querySelector('.apkver');
            if (ver && r.versionName) ver.textContent = ' · الإصدار ' + r.versionName;
            if (!r.pkg) return;
            var first = byPkg[r.pkg];
            if (!first) { byPkg[r.pkg] = li; li.dataset.parts = '1'; return; }
            // جزء تاني من نفس التطبيق: يتشال ويتحسب على الكارت الأول
            var n = (parseInt(first.dataset.parts, 10) || 1) + 1;
            first.dataset.parts = String(n);
            var chip = first.querySelector('.apkparts');
            if (!chip) {
              chip = document.createElement('span');
              chip.className = 'apkparts';
              var meta = first.querySelector('.apkmeta');
              if (meta) meta.appendChild(chip);
            }
            chip.textContent = ' · ' + n + ' أجزاء';
            try {
              var nl = JSON.parse(first.dataset.names || '[]');
              if (nl.indexOf(first.dataset.name) < 0) nl.push(first.dataset.name);
              if (li.dataset.name && nl.indexOf(li.dataset.name) < 0) nl.push(li.dataset.name);
              first.dataset.names = JSON.stringify(nl);
            } catch (e) { }
            var m1 = first.querySelector('.apkmeta');
            var m2 = li.querySelector('.apkmeta');
            if (m1 && m2) {
              var tot = (parseInt(m1.getAttribute('data-bytes'), 10) || 0) + (parseInt(m2.getAttribute('data-bytes'), 10) || 0);
              m1.setAttribute('data-bytes', String(tot));
              var sz = m1.querySelector('.apksz');
              if (sz) sz.textContent = fmt(tot);
            }
            li.parentNode && li.parentNode.removeChild(li);
          }).catch(function () { });
        } catch (e) { }
      })(els[i]);
    }
  }
  function renderNearHome(list) {
    var el = $('#nearbyHome'); if (!el) return;
    if (!list || !list.length) {
      el.innerHTML = '';
      $('#nearSub').textContent = 'نفس الواي فاي — من غير نت';
      return;
    }
    $('#nearSub').textContent = 'نفس الواي فاي — لقيت ' + arCount(list.length, 'جهاز واحد', 'جهازين', 'أجهزة', 'جهاز') + ' جنبك';
    el.innerHTML = list.map(function (d) {
      var inf = d.info || {};
      return '<li><span class="dot"></span><span class="nname">' + esc(inf.name || d.ip || 'جهاز') + '</span>' +
        '<button class="go" data-near="' + esc(d.ip || '') + '|' + esc(d.port || '') + '|' + esc(d.token || '') + '|' + esc(d.pin || '') + '">' +
        ((st.hostFiles && st.hostFiles.length) ? 'ابعت' : 'اتوصل') + '</button></li>';
    }).join('');
  }
  function setState(txt, on) {
    var s = $('#tbState'); if (!s) return;
    $('#tbStateText').textContent = txt;
    s.classList.toggle('off', !on);
  }
  function pickKind(kind) {
    if (!N) { toast('الاختيار من التطبيق بس. نزّل التطبيق وابعت من موبايلك'); return; }
    show('send');
    if (N.pickFilesOf) N.pickFilesOf(kind); else N.pickFiles();
  }
  function autoDiscover() {
    if (!N || !N.discover) return;
    try { N.discover(); } catch (e) { }
  }

  function initHome() {
    renderHist();
    setTimeout(autoDiscover, 900);
    // لوحة الإعلانات التشخيصية مش موجودة في الصفحة خالص. البانر الحقيقي على الموبايل
    // بيرسمه النظام برّه الويب، والـplaceholder ده للنسخة اللي بتتفتح في المتصفح بس.
    var adSlot = document.querySelector('.ad[data-ad="home"]');
    if (adSlot) {
      if (N) { adSlot.classList.add('hidden'); adSlot.innerHTML = ''; }
      else { adSlot.innerHTML = '<span>الإعلان بيظهر هنا في التطبيق</span>'; }
    }
    // سجل الإعلانات تشخيص: مفيش زرار ظاهر في أي مكان، ولا بيتخزن.
    // ٧ دوسات ورا بعض على سطر الحقوق بتفتحه — على الموبايل والكمبيوتر.
    var about = document.getElementById('aboutLine');
    if (about && !about.dataset.secret) {
      about.dataset.secret = '1';
      var taps = 0, last = 0;
      about.addEventListener('click', function () {
        var now = Date.now();
        taps = (now - last < 900) ? taps + 1 : 1;
        last = now;
        if (taps >= 7) { taps = 0; if (N && N.showAdLog) { try { N.showAdLog(); } catch (e) { } } }
      });
    }
    var tiles = document.querySelectorAll('.tile');
    Array.prototype.forEach.call(tiles, function (t) {
      t.addEventListener('click', function () {
        var k = t.getAttribute('data-kind');
        if (k === 'apps') { sendTab('apps'); }
        else if (k === 'image' || k === 'video' || k === 'audio') { show('media'); loadMedia(k); }
        else if (k === 'code') { show('recv'); renderMyCode(); }
        else pickKind(k);
      });
    });
    var vb = $('#visBtn');
    if (vb) vb.addEventListener('click', function () {
      var on = !vb.classList.contains('on');
      vb.classList.toggle('on', on);
      if (N && N.setVisible) N.setVisible(on);
      toast(on ? 'بقيت ظاهر — أي حد جنبك على نفس الواي فاي هيشوفك ويقدر يبعتلك'
              : 'بقيت مخفي — محدش هيشوفك، بس تقدر تدوّر انت عليهم');
    });
    var fb = $('#findBtn');
    if (fb) fb.addEventListener('click', function () {
      if (!N) { toast('البحث عن الأجهزة من التطبيق بس'); return; }
      $('#nearbyHome').innerHTML = '<li><span class="dot"></span><span class="nname">بندوّر على الأجهزة اللي جنبك…</span></li>';
      $('#nearSub').textContent = 'بندوّر على الأجهزة اللي جنبك…';
      N.discover();
    });
    var pb = $('#partyBtn');
    if (pb) pb.addEventListener('click', function () {
      var on = !pb.classList.contains('on');
      pb.classList.toggle('on', on);
      partyOn(on);
      if (on) renderMyCode();
      toast(on ? 'وضع الشلة شغال — خلي الكل يصوّر الكود' : 'وضع الشلة اتقفل');
    });
    var ch = $('#clearHist');
    if (ch) ch.addEventListener('click', function () { hWrite([]); renderHist(); toast('اتمسح السجل'); });
  }

  // طرق الإرسال على الرئيسية: متاح / مش متاح على الجهاز ده / متصل
  // «للكمبيوتر»: مسار حقيقي — بنوديه على تحميل نسخة الويندوز بدل ما نسيبه في طريق مسدود
  function pcWayInfo() {
    var url = (st.update && st.update.winUrl) || 'https://github.com/eldoctara-lab/elshalla/releases/latest';
    var sub = document.getElementById('nearSub');
    if (sub) sub.textContent = 'للكمبيوتر: نزّل نسخة الويندوز من ناولني وسيبها مفتوحة على نفس الشبكة';
    toast('للكمبيوتر — بنفتح صفحة تحميل نسخة الويندوز');
    try { window.open(url, '_blank'); } catch (e) { }
  }
  function paintWays() {
    var p2pOk = false, hotOk = false;
    try { p2pOk = !!(N && N.p2pSupported && N.p2pSupported()); } catch (e) { p2pOk = false; }
    try {
      if (N && N.hotspotState) {
        var v = JSON.parse(N.hotspotState() || '{}') || {};
        hotOk = (v.supported === false) ? false : true;
      } else hotOk = !!(N && N.startHotspot);
    } catch (e) { hotOk = !!(N && N.startHotspot); }
    var sel = st.way || 'lan';
    var rows = { p2p: p2pOk, lan: true, hotspot: hotOk, pc: true, qr: true };
    var names = { p2p: 'Wi-Fi Direct', lan: 'عبر الراوتر', hotspot: 'نقطة الاتصال', pc: 'للكمبيوتر', qr: 'كود QR' };
    document.querySelectorAll('#waysList .way').forEach(function (li) {
      var k = li.getAttribute('data-way');
      var on = rows[k] !== false;
      li.classList.toggle('off', !on);
      li.classList.toggle('on', on && k === sel);
      var st1 = li.querySelector('.wstate');
      if (!st1) return;
      if (!on) { st1.textContent = 'مش متاح على الجهاز ده'; st1.className = 'wstate off'; return; }
      var label = (k === sel) ? '✓ مختار' : 'متاح';
      if (k === 'p2p' && st.p2pOn) label = (k === sel ? '✓ ' : '') + 'متصل';
      st1.textContent = label;
      st1.className = 'wstate ' + (k === sel ? 'sel' : 'ok');
    });
  }
  (function () {
    var list = document.getElementById('waysList');
    if (!list) return;
    list.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('.way') : null;
      if (!li) return;
      if (li.classList.contains('off')) { toast('الطريقة دي مش متاحة على الجهاز ده'); return; }
      st.way = li.getAttribute('data-way');
      paintWays();
      if (st.way === 'hotspot' && N && N.startHotspot) { try { N.startHotspot(); } catch (e) { } }
      if (st.way === 'pc') pcWayInfo();
    });
    paintWays();
  })();

  // أسهم صندوق التبويبات: بتزحزح الشريط بدل ما تدوس على تاب مش باين
  (function () {
    var box = document.getElementById('sendTabs');
    var a = document.getElementById('skA'), b = document.getElementById('skB');
    function shift(d) { if (box) box.scrollBy({ left: d * 120, behavior: 'smooth' }); }
    if (a) a.addEventListener('click', function () { shift(-1); });
    if (b) b.addEventListener('click', function () { shift(1); });
    var head = document.getElementById('connHead'), more = document.getElementById('connMore');
    if (head && more) head.addEventListener('click', function () {
      var open = more.classList.toggle('hidden') === false;
      head.classList.toggle('open', open);
    });
  })();

  // ---------------- wiring ----------------
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-go],[data-dl],[data-remove],[data-apkopen],[data-apksend],[data-dremove],[data-near],[data-p2p],[data-install],[data-openf],[data-prevf],[data-mid],[data-pickdev]') : null;
    if (!t) return;
    if (t.hasAttribute('data-go')) { show(t.getAttribute('data-go')); }
    else if (t.hasAttribute('data-dl')) { download(t.getAttribute('data-dl')); }
    else if (t.hasAttribute('data-apkopen')) {
      if (N && N.showInFolder) N.showInFolder(t.getAttribute('data-apkopen'));
      else toast('مش لاقي الملف في مجلد التنزيل — يمكن اتمسح');
    }
    else if (t.hasAttribute('data-apksend')) { apkSend(t.getAttribute('data-apksend')); }
    else if (t.hasAttribute('data-dremove')) {
      var did = t.getAttribute('data-dremove');
      st.dfiles = (st.dfiles || []).filter(function (f) { return f.id !== did; });
      renderDeskFiles();
    }
    else if (t.hasAttribute('data-pickdev') && !t.closest('[data-near]') && !t.closest('[data-p2p]')) {
      togglePick(t.getAttribute('data-pickdev'));
    }
    else if (t.hasAttribute('data-near')) {
      var parts = (t.getAttribute('data-near') || '').split('|');
      if (parts.length >= 3 && parts[0]) {
        var pin = parts[3] || '';
        var sendUrl = 'http://' + parts[0] + ':' + parts[1] + '/api/send?t=' + parts[2] + (pin ? '&pin=' + pin : '');
        var li = t.closest ? t.closest('li') : null;
        var nn = li ? li.querySelector('.nname') : null;
        st.peerName = (nn && nn.textContent) ? nn.textContent.trim() : 'الجهاز';
        if (st.hostFiles && st.hostFiles.length) {
          if (N && N.sendTo) startSendTo(sendUrl);
          else toast('الإرسال من التطبيق بس');
        } else {
          connect('http://' + parts[0] + ':' + parts[1] + '/?t=' + parts[2]);
        }
      }
    }
    else if (t.hasAttribute('data-p2p')) {
      var addr = t.getAttribute('data-p2p') || '';
      if (!addr) return;
      if (!(st.hostFiles && st.hostFiles.length)) { toast('اختار الملفات الأول وبعدين اختار الجهاز'); return; }
      toast('بنتوصل مباشرة…');
      if (N && N.p2pConnect) { try { N.p2pConnect(addr); } catch (e) { } }
    }
    else if (t.hasAttribute('data-prevf')) {
      openPreview(t.getAttribute('data-prevf'));
    }
    else if (t.hasAttribute('data-openf')) {
      var fn = t.getAttribute('data-openf') || '';
      if (N && N.openFile) { try { N.openFile(fn); } catch (e) { toast('مش عارف أفتح الملف ده — نزّله الأول، أو افتحه من تطبيق تاني'); } }
      else toast('من التطبيق بس');
    }
    else if (t.hasAttribute('data-install')) {
      var pkg = t.getAttribute('data-install');
      var paths = [];
      Object.keys(st.transfers).forEach(function (k) {
        var tr = st.transfers[k], f = findRemote(k);
        if (tr.localPath && f && (f.pkg === pkg || k === pkg)) paths.push(tr.localPath);
      });
      if (N && paths.length) N.installApks(JSON.stringify(paths));
      else toast('مفيش ملف جاهز للتثبيت — نزّل التطبيق الأول، وبعد ما يخلص دوس «ثبّت»');
    }
    else if (t.hasAttribute('data-remove')) {
      if (N) N.removeFile(t.getAttribute('data-remove'));
      toast('اتشال');
    }
  });

  $('#goSend').addEventListener('click', function () {
    if (!N) { toast('الإرسال من التطبيق بس. نزّل التطبيق وابعت من موبايلك'); return; }
    // كل دخول لشاشة الإرسال يبدأ من خطوة الاختيار — مش من «تم الإرسال» اللي فاضلة من المرة اللي فاتت
    try { sendStep(1); } catch (e) { }
    try {
      var cur = document.querySelector('#sendTabs .mtab.on');
      sendTab(cur ? cur.getAttribute('data-sk') : 'all');
    } catch (e) { }
    show('send');
  });
  // ---------------- network without a router ----------------
  function hsRender(s2) {
    var body = document.getElementById('hsBody');
    var hint = document.getElementById('hsHint');
    if (!body) return;
    if (!s2.on) {
      body.innerHTML = '<button class="btn primary small2" id="hsStart">شغّل الشبكة</button>' +
        (s2.msg ? '<button class="btn ghost small2" id="hsSettings" style="margin-top:8px">إعدادات التطبيق</button>' : '');
      var b = document.getElementById('hsStart');
      if (b) b.addEventListener('click', function () {
        if (N && N.startHotspot) N.startHotspot(); else toast('من التطبيق بس');
      });
      var sg = document.getElementById('hsSettings');
      if (sg) sg.addEventListener('click', function () {
        if (N && N.openAppSettings) N.openAppSettings(); else toast('من التطبيق بس');
      });
      if (hint && s2.msg) hint.textContent = s2.msg;
      return;
    }
    body.innerHTML =
      '<div class="codebox"><span>اسم الشبكة</span><b>' + esc(s2.ssid) + '</b></div>' +
      '<div class="codebox" style="margin-top:8px"><span>الباسورد</span><b>' + esc(s2.pass) + '</b></div>' +
      '<button class="btn ghost small2" id="hsStop">اقفل الشبكة</button>';
    var sp = document.getElementById('hsStop');
    if (sp) sp.addEventListener('click', function () { if (N && N.stopHotspot) N.stopHotspot(); });
    if (hint) hint.innerHTML = 'على التاني: افتح الواي فاي واختار <b>' + esc(s2.ssid) + '</b> واكتب الباسورد. لو مش لاقيها، افتح إعدادات الواي فاي عنده واختارها من هناك.';
    if (s2.ip && st.host) {
      var u = 'http://' + s2.ip + ':' + st.host.port + '/api/send?t=' + st.host.token +
        '&pin=' + (N && N.pin ? N.pin() : '') + '&from=' + encodeURIComponent(st.host.device || '');
      st.myUrl = u;
      renderQR(u, '#myQr');
      var el = document.getElementById('myLink');
      if (el) el.textContent = s2.ip + ':' + st.host.port + '/api/send';
    }
  }

  window.onHotspot = function (on, ssid, pass, extra) {
    hsRender({ on: !!on, ssid: ssid || '', pass: pass || '', ip: on ? (extra || '') : '', msg: on ? '' : (extra || '') });
    if (on) toast('الشبكة شغالة: ' + ssid);
  };

  function refreshHotspot() {
    if (!N || !N.hotspotState) return;
    try {
      var v = JSON.parse(N.hotspotState());
      if (v.on) hsRender({ on: true, ssid: v.ssid, pass: v.pass, ip: v.ip });
    } catch (e) { }
  }

  var hsBtn0 = document.getElementById('hsStart');
  if (hsBtn0) hsBtn0.addEventListener('click', function () {
    if (N && N.startHotspot) N.startHotspot(); else toast('من التطبيق بس');
  });

    $('#goRecv').addEventListener('click', function () {
      show('recv'); renderMyCode(); refreshHotspot(); autoDiscover();
      // لو مفيش شبكة شغالة، بنشغّل نقطة الاتصال لوحدنا عشان اللي بيصوّر الكود يدخل على طول
      try {
        var hv = (N && N.hotspotState) ? JSON.parse(N.hotspotState() || '{}') : null;
        if (hv && !hv.on && N.startHotspot && !st.hsAsked) { st.hsAsked = 1; N.startHotspot(); }
      } catch (e) { }
    });
  var goApps = $('#goApps'); if (goApps) goApps.addEventListener('click', function () { show('send'); sendTab('apps'); });
  var goSet = $('#goSettings'); if (goSet) goSet.addEventListener('click', openSettings);
  var goHp = $('#goHelp'); if (goHp) goHp.addEventListener('click', function () { show('help'); });
  var appSearch = $('#appSearch'); if (appSearch) appSearch.addEventListener('input', renderApps);
  var appListEl = $('#appList'); if (appListEl) appListEl.addEventListener('click', function (e) {
    var li = e.target.closest ? e.target.closest('.approw') : null;
    if (!li) return;
    var pkg = li.getAttribute('data-pkg');
    // الضغط = تحديد بس، زي الصور — مفيش أي نداء للجسر ولا Intent
    mediaToggle('app:' + pkg);
  });
  var addAppsBtn = $('#addAppsBtn');
  if (addAppsBtn) addAppsBtn.addEventListener('click', function () {
    var pkgs = Object.keys(st.sel).filter(function (k) { return st.sel[k]; });
    if (!pkgs.length) { toast('اختار تطبيق من القايمة الأول، وبعدين دوس «ضيف المختار»'); return; }
    if (!N) { toast('من التطبيق بس'); return; }
    N.addApps(JSON.stringify(pkgs.map(function (p) { return { pkg: p }; })));
    st.sel = {};
    setTimeout(function () { show('send'); }, 400);
  });
  var wcopy = $('#webCopy');
  if (wcopy) wcopy.addEventListener('click', function () {
    var u = (st.host && st.host.webUrl) || '';
    if (!u) { toast('مفيش عنوان شبكة — شغّل الواي فاي أو الهوت سبوت وجرّب تاني'); return; }
    try {
      var ta = document.createElement('textarea');
      ta.value = u; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      toast('اتنسخ اللينك');
    } catch (e) { toast(u); }
  });
  var cb = $('#clipBtn');
  if (cb) cb.addEventListener('click', function () {
    if (N && N.addClipboardText) { N.addClipboardText(); setTimeout(function () { show('send'); }, 350); }
    else toast('من التطبيق بس');
  });
  var pf = $('#pickFolder');
  if (pf) pf.addEventListener('click', function () {
    if (N && N.pickFolder) N.pickFolder(); else toast('من التطبيق بس');
  });
  $('#pick').addEventListener('click', function () {
    if (!N) { toast('اختار الملفات من التطبيق'); return; }
    var r = N.pickFiles();
    if (isDesk() && r && r.length) addDeskFiles(r);
  });
  var dsBtn = $('#dsendBtn');
  if (dsBtn) dsBtn.addEventListener('click', function () {
    var codeEl = $('#dcode'), pinEl = $('#dpin');
    var u = parseCode(codeEl ? codeEl.value : '');
    if (!u) { toast('العنوان مش مفهوم — اكتبه زي 192.168.1.5:8080/abc123'); return; }
    var pv = (pinEl ? pinEl.value : '').replace(/[^0-9]/g, '');
    if (!pv) { toast('اكتب الرقم السري اللي على شاشة الموبايل'); return; }
    if (u.indexOf('pin=') < 0) u += (u.indexOf('?') >= 0 ? '&' : '?') + 'pin=' + pv;
    try { localStorage.setItem('dsend.code', codeEl.value.trim()); localStorage.setItem('dsend.pin', pv); } catch (e) { }
    if (!st.hostFiles || !st.hostFiles.length) { toast('اختار الملفات الأول'); return; }
    startSendTo(u);
  });
  function updStart() {
    if (!upd.url) { toast('مفيش لينك تحديث. دوس «اتأكد من التحديث» في الإعدادات'); return; }
    if (upd.ext) {   // نسخة الكمبيوتر: بنفتح صفحة التحميل في المتصفح
      try { if (N && N.openExternal) N.openExternal(upd.url); } catch (e) { }
      updOpen(false);
      return;
    }
    if (N && N.installUpdate2) N.installUpdate2((upd.urls && upd.urls.length ? upd.urls : [upd.url]).join('\n'), upd.md5);
    else if (N && N.installUpdate) N.installUpdate(upd.url);
    else toast('التحديث من التطبيق بس');
  }
  var upBtn = $('#updateBtn');           // الشريط الصغير: بيفتح الشاشة تاني
  if (upBtn) upBtn.addEventListener('click', function () { updRender(); updOpen(true); });
  var uGo = $('#updGo');
  if (uGo) uGo.addEventListener('click', updStart);
  var uIns = $('#updInstall');
  if (uIns) uIns.addEventListener('click', function () {
    if (N && N.installReady) N.installReady();
    else toast('التثبيت من التطبيق بس');
  });
  var uSet = $('#updSettings');
  if (uSet) uSet.addEventListener('click', function () {
    if (N && N.openInstallSettings) N.openInstallSettings(); else toast('من التطبيق بس');
  });
  var uLater = $('#updLater');
  if (uLater) uLater.addEventListener('click', function () { updOpen(false); });
  var uWrap = $('#updModal');
  if (uWrap) uWrap.addEventListener('click', function (e) { if (e.target === uWrap) updOpen(false); });
  var nb2 = $('#nearbyBtn');
  if (nb2) nb2.addEventListener('click', function () {
    if (!N) { toast('البحث عن الأجهزة من التطبيق بس'); return; }
    $('#nearbyList').classList.remove('hidden');
    $('#nearbyList').innerHTML = '<li><div class="frow"><span class="fname">بندوّر على الأجهزة اللي جنبك…</span></div></li>';
    N.discover();
  });
  try { initPreview(); } catch (e) { }
  var sab = $('#sendAllBtn');
  if (sab) sab.addEventListener('click', sendAllPicked);
  $('#scanBtn').addEventListener('click', startScan);
  var sb2 = $('#scanBtn2');
  if (sb2) sb2.addEventListener('click', startScan);
  var sb0 = $('#scanBtn0');
  if (sb0) sb0.addEventListener('click', startScan);
  var cc = $('#camClose');
  if (cc) cc.addEventListener('click', function () { stopScan(); });
  var sbn = $('#sbNext');
  if (sbn) sbn.addEventListener('click', function () {
    var pick = [], apps = [];
    for (var k in (mState.picked || {})) {
      var it = mState.picked[k];
      if (!it) continue;
      if (it.kind === 'app') apps.push({ pkg: it.pkg });
      else pick.push(it);
    }
    if ((pick.length || apps.length) && N) {
      // الشاشة تتقدّم الأول — لو الجسر رمى استثناء مش هنعلّق المستخدم في مكانه
      try { sendStep(2); } catch (e) { }
      if (pick.length && N.addMedia) { try { N.addMedia(JSON.stringify(pick)); } catch (e) { } }
      if (apps.length && N.addApps) { try { N.addApps(JSON.stringify(apps)); } catch (e) { } }
      mState.sel = {}; mState.picked = {}; mState.order = [];
      try { renderMedia(); paintBar(); updateSendBar(); } catch (e) { }
      return;
    }
    if (!st.hostFiles || !st.hostFiles.length) { toast('اختار ملف واحد على الأقل الأول'); return; }
    sendStep(2);
  });

  var adv = $('#advToggle');
  if (adv) adv.addEventListener('click', function () {
    var b = $('#advBody');
    if (b) b.classList.toggle('hidden');
  });
  var nr = $('#noRouterBtn');
  if (nr) nr.addEventListener('click', function () {
    show('recv');
    var hs = $('#hsCard');
    if (hs) { try { hs.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { } }
  });
  var inv = $('#inviteBtn');
  if (inv) inv.addEventListener('click', function () {
    var link = 'https://cdn.jsdelivr.net/gh/eldoctara-lab/elshalla@main/wassalha/Wassalha.apk';
    if (N && N.shareApp) { try { N.shareApp(); return; } catch (e) { } }
    copyWhat(link, 'لينك');
  });
  // بحث وتبديل عرض في شاشة اختيار الملفات
  var ssb = $('#sendSearchBtn'), sw = $('#sendSearchWrap'), si = $('#sendSearch'), svb = $('#sendViewBtn');
  if (ssb) ssb.addEventListener('click', function () {
    if (!sw) return;
    var open = !sw.classList.toggle('hidden');
    if (open && si) { try { si.focus(); } catch (e) { } }
    else if (si) si.value = '';
    renderMedia();
  });
  if (si) si.addEventListener('input', function () { renderMedia(); });
  if (svb) svb.addEventListener('click', function () {
    var g = document.getElementById('sendGrid');
    if (!g) return;
    var list = g.classList.toggle('listview');
    svb.classList.toggle('on', list);
    renderMedia();
  });

  // تبويبات شاشة الإرسال: الصور · الفيديوهات · التطبيقات · الموسيقى · كل الملفات
  var crow = $('#sendTabs');
  if (crow) crow.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.mtab') : null;
    if (!b) return;
    var k = b.getAttribute('data-sk');
    if (!k) return;
    if (k === 'apps') { markCat('apps'); sendTab('apps'); return; }
    markCat(k);
    sendTab(k);
  });
  function markCat(kind) {
    document.querySelectorAll('#sendTabs .mtab').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-sk') === kind);
    });
  }
  if (!isDesk()) {
    var lb0 = $('#linkBox'); if (lb0) lb0.classList.add('hidden');
    var ds0 = $('#dsend'); if (ds0) ds0.classList.add('hidden');
  }

  function copyWhat(text, what) {
    if (!text) { toast('مفيش حاجة تنسخها'); return; }
    if (N && N.copyText) { try { N.copyText(text); return; } catch (e) { } }
    try { navigator.clipboard.writeText(text); toast('اتنسخ'); } catch (e) { toast('مش قادر أنسخ — حدد النص بإيدك'); }
  }
  var cpBtn = $('#copyPin');
  if (cpBtn) cpBtn.addEventListener('click', function () { copyWhat(N && N.pin ? N.pin() : '', 'كود'); });
  var clBtn = $('#copyLink');
  if (clBtn) clBtn.addEventListener('click', function () { copyWhat(st.myUrl || '', 'لينك'); });
  $('#connectBtn').addEventListener('click', function () {
    var url = parseCode($('#codeInput').value);
    if (!url) { toast('اكتب الكود زي ما هو عند صاحبك'); return; }
    connect(url);
  });
  $('#dlAll').addEventListener('click', function () {
    if (!st.guest) return;
    st.guest.files.forEach(function (f) { if (!(st.transfers[f.id] && (st.transfers[f.id].done || st.transfers[f.id].got))) download(f.id); });
  });

  // ---------------- hardware back ----------------
  window.appBack = function () {
    try {
      if (st.scanning) { stopScan(); return true; }
      var on = document.querySelector('.screen.on');
      var id = on ? on.id : 'home';
      if (id !== 'home') { show('home'); return true; }
    } catch (e) { }
    return false;
  };

  // ---------------- settings + profile ----------------
  function settingToggle(btn, on) {
    if (!btn) return;
    btn.classList.toggle('on', !!on);
  }

  // يغمّق لون شوية عشان آخر الشاشة ما يبقاش لون تاني غريب
  function shade(hex, amt) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    var r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * (1 + amt))));
    var g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * (1 + amt))));
    var b = Math.max(0, Math.min(255, Math.round((n & 255) * (1 + amt))));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function applyPalette(name) {
    var p = PALETTES[name] || PALETTES.a;
    var r = document.documentElement.style;
    r.setProperty('--bg', p.bg); r.setProperty('--bg2', p.bg);
    r.setProperty('--bg3', shade(p.bg, p.light ? -0.06 : -0.35));
    r.setProperty('--card', p.card); r.setProperty('--card2', p.card);
    r.setProperty('--line', p.line); r.setProperty('--ink', p.ink);
    r.setProperty('--muted', p.muted);
    r.setProperty('--acc', p.acc); r.setProperty('--acc2', p.acc); r.setProperty('--cy', p.acc);
    var mt = document.querySelector('meta[name=theme-color]');
    if (mt) mt.setAttribute('content', p.bg);
    if (N && N.setBars) { try { N.setBars(p.bg, !!p.light); } catch (e) { } }
    document.body.classList.toggle('light', !!p.light);
    var nm = document.getElementById('palName');
    if (nm) nm.textContent = p.name;
  }


  function applyTheme(mode, scale) {
    var light = mode === 'light' || (mode === 'auto' && window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: light)').matches);
    document.body.classList.toggle('light', !!light);
    if (scale) document.documentElement.style.setProperty('--fscale', scale);
  }

  // ---------------- قفل التطبيق (بصمة أو PIN) ----------------
  var LK = { mode: '', locked: false, awayAt: 0 };

  function lockEls() {
    return { scr: $('#lockScreen'), title: $('#lockTitle'), sub: $('#lockSub'),
      bio: $('#lockBio'), pin: $('#lockPin'), pin2: $('#lockPin2'),
      go: $('#lockGo'), msg: $('#lockMsg') };
  }

  function paintLock() {
    var e = lockEls();
    if (!e.scr) return;
    var setup = LK.mode === 'setup';
    e.scr.classList.toggle('hidden', !LK.locked && !setup);
    if (e.title) e.title.textContent = setup ? 'حدد PIN للقفل' : 'ناولني مقفول';
    if (e.sub) e.sub.textContent = setup ? 'من ٤ لـ٨ أرقام — هتستخدمه لو البصمة مش متاحة'
      : 'افتح بالبصمة أو بالرقم السري اللي حددته';
    if (e.pin2) e.pin2.classList.toggle('hidden', !setup);
    if (e.bio) e.bio.classList.toggle('hidden', setup);
    if (e.go) e.go.textContent = setup ? 'احفظ الPIN' : 'فتح';
    if (e.msg) e.msg.textContent = '';
    if (e.pin) e.pin.value = '';
    if (e.pin2) e.pin2.value = '';
  }

  function openLockSetup() { LK.mode = 'setup'; LK.locked = true; paintLock(); }

  function lockNow() { LK.mode = 'open'; LK.locked = true; paintLock(); }

  function unlockNow() {
    LK.locked = false; LK.mode = '';
    var e = lockEls();
    if (e.scr) e.scr.classList.add('hidden');
    LK.awayAt = 0;
  }

  window.onBio = function (ok) {
    if (ok) { unlockNow(); toast('أهلاً بيك'); }
    else { var e = lockEls(); if (e.msg && LK.locked) e.msg.textContent = 'مش عارف أتأكد — اكتب الرقم السري'; }
  };

  function initLock() {
    var e = lockEls();
    if (!e.scr) return;
    if (e.bio) e.bio.onclick = function () {
      if (N && N.bioPrompt) { try { N.bioPrompt(); return; } catch (x) { } }
      if (e.msg) e.msg.textContent = 'البصمة مش متاحة — اكتب الرقم السري';
    };
    if (e.go) e.go.onclick = function () {
      var p = (e.pin && e.pin.value || '').replace(/\D/g, '');
      if (p.length < 4) { if (e.msg) e.msg.textContent = 'الرقم السري لازم ٤ أرقام على الأقل'; return; }
      if (LK.mode === 'setup') {
        var p2 = (e.pin2 && e.pin2.value || '').replace(/\D/g, '');
        if (p !== p2) { if (e.msg) e.msg.textContent = 'الرقمين مش زي بعض'; return; }
        if (N && N.setLockPin) { try { N.setLockPin(p); } catch (x) { } }
        unlockNow(); toast('القفل شغال بالـPIN');
        return;
      }
      var ok = '0';
      try { ok = N && N.checkLockPin ? String(N.checkLockPin(p)) : '0'; } catch (x) { ok = '0'; }
      if (ok === '1') { unlockNow(); toast('أهلاً بيك'); }
      else if (e.msg) e.msg.textContent = 'الرقم السري غلط — جرّب تاني';
    };
    if (e.pin) e.pin.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && e.go) e.go.click(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { LK.awayAt = Date.now(); return; }
      var on = false;
      try { on = JSON.parse((N && N.getSettings ? N.getSettings() : '{}')).lock === true; } catch (x) { on = false; }
      if (on && LK.awayAt && Date.now() - LK.awayAt > 60000) lockNow();
    });
    var boot = false;
    try { boot = JSON.parse((N && N.getSettings ? N.getSettings() : '{}')).lock === true; } catch (x) { boot = false; }
    console.log('LOCKBOOT ' + boot + ' scr=' + !!e.scr);
    if (boot) lockNow();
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
    ul.innerHTML = l.slice(0, 20).map(function (h) {
      var okTxt = h.ok === 0 ? '<span class="err">فشل</span>' : '<span class="ok">تم</span>';
      var sp = hSpeed(h);
      return '<li class="setrow histrow"><span class="hname" dir="ltr">' + esc(h.n) + '</span>' +
        '<span class="dim">' + okTxt + ' · ' + (h.d === 'in' ? 'وصل' : 'اتبعت') + ' · ' + fmt(h.s) +
        (sp ? ' · ' + sp : '') + ' · ' + ago(h.t) + '</span>' +
        '<button class="btn ghost small2" data-resend="' + esc(h.n) + '">ابعت تاني</button></li>';
    }).join('');
    Array.prototype.forEach.call(ul.querySelectorAll('[data-resend]'), function (b) {
      b.addEventListener('click', function () {
        var nm = b.getAttribute('data-resend');
        var has = (st.hostFiles || []).some(function (f) { return f.name === nm; });
        var peer = '';
        try { peer = localStorage.getItem('lastPeer') || ''; } catch (e) { peer = ''; }
        var res = 'missing';
        if (N && N.resend) { try { res = String(N.resend(nm, peer)); } catch (e) { res = 'missing'; } }
        if (res === 'missing') { toast('الملف مش موجود — ضيفه من «اختار ملفات»'); return; }
        if (res === 'sent' || res === 'added-sent') {
          st.up = st.up || { url: peer, files: {} };
          show('send');
          toast('بنسرّع تاني: ' + nm);
          return;
        }
        show('send');
        toast(res === 'added' ? 'الملف رجع للقايمة — اختار الجهاز' : 'الملف جاهز — اختار الجهاز');
      });
    });
  }

  function loadSettings() {
    if (!N || !N.getSettings) return;
    var v = {};
    try { v = JSON.parse(N.getSettings()) || {}; } catch (e) { v = {}; }
    applyTheme(v.theme || 'dark', v.fontScale || '1');
    applyPalette(!v.palette || v.palette === 'a' ? 'sm' : v.palette);
    var pr = document.querySelectorAll('#palRow .pcard');
    Array.prototype.forEach.call(pr, function (b) {
      var nm = b.getAttribute('data-pal');
      b.classList.toggle('on', nm === (v.palette || 'a'));
      b.onclick = function () {
        Array.prototype.forEach.call(pr, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        applyPalette(nm);
        if (N && N.setSetting) N.setSetting('palette', nm);
        toast('اللون اتغير');
      };
    });

    segPick('#segWorkers', 'data-w', v.workers, function (w) {
      if (N && N.setSetting) N.setSetting('workers', w);
      toast('عدد الاتصالات: ' + w);
    });
    segPick('#segFont', 'data-f', v.fontScale || '1', function (f) {
      if (N && N.setSetting) N.setSetting('fontScale', f);
    });
    segPick('#segImgQ', 'data-q', v.imgq == null ? '75' : String(v.imgq), function (q) {
      if (N && N.setSetting) N.setSetting('imgq', q);
      toast(q === '0' ? 'الضغط مقفول — الصور هتتبعت زي ما هي'
        : 'ضغط الصور: ' + (q === '90' ? 'عالي (أوضح)' : q === '75' ? 'متوسط' : 'صغير (أوفر)'));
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
    var lk = $('#lockBtn');
    settingToggle(lk, v.lock === true);
    if (lk) lk.onclick = function () {
      var on = !lk.classList.contains('on');
      settingToggle(lk, on);
      if (N && N.setSetting) N.setSetting('lock', on ? '1' : '0');
      if (!on) { toast('القفل اتقفل'); return; }
      var has = '0';
      try { has = N && N.hasLockPin ? String(N.hasLockPin()) : '0'; } catch (e) { has = '0'; }
      if (has === '1') { toast('القفل شغال — هيتقفل لما تقفل التطبيق'); }
      else openLockSetup();
    };
    settingToggle($('#notifBtn'), v.notif !== false);
    settingToggle($('#confirmBtn'), v.confirmRecv !== false);
    var cbtn = $('#confirmBtn');
    if (cbtn) cbtn.onclick = function () {
      var on = !cbtn.classList.contains('on');
      settingToggle(cbtn, on);
      if (isDesk()) {
        try {
          var tk = (new URLSearchParams(location.search)).get('t') || '';
          fetch('/api/gate?on=' + (on ? '1' : '0') + '&t=' + encodeURIComponent(tk), { method: 'POST' });
        } catch (e) { }
      } else if (N && N.setSetting) N.setSetting('confirmRecv', on ? '1' : '0');
      toast(on ? 'هسألك قبل أي استلام' : 'هيستقبل على طول من غير سؤال');
    };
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
  window.onSaveDir = function (label) { st.saveDir = label || '';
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
      if (N && N.checkUpdateNow) {
        toast('بندوّر على تحديث…');
        // على الكمبيوتر الرد جاي من العملية الرئيسية — بنقول السبب الحقيقي لو فشل
        Promise.resolve(N.checkUpdateNow()).then(function (r) {
          if (!r) return;
          if (!r.ok) {
            toast(r.error === 'no route'
              ? 'مش قادر أوصل لسيرفر التحديث — اتأكد من النت وجرّب تاني'
              : 'سيرفر التحديث مش راد (' + (r.error || '') + ') — جرّب تاني بعد شوية');
            return;
          }
          if (!r.newer) { toast('أنت على أحدث نسخة' + (r.current ? ' (' + r.current + ')' : '')); return; }
          upd.ver = r.latest || ''; upd.cur = r.current || ''; upd.url = r.url || ''; upd.md5 = '';
          upd.ext = true; upd.state = 'idle'; upd.pct = 0;
          updRender(); updOpen(true);
          updBar(true, 'في نسخة جديدة' + (r.latest ? ' (' + r.latest + ')' : ''), null);
        }).catch(function () { });
      } else toast('من التطبيق بس');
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
      } catch (e) { toast('التصدير فشل — جرّب تاني، ولو فضل بيفشل اختار مكان تاني للحفظ'); }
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

  // ---------------- splash ----------------
  function hideSplash() {
    var sp = document.getElementById('splash');
    if (!sp) return;
    sp.classList.add('gone');
    setTimeout(function () { if (sp && sp.parentNode) sp.parentNode.removeChild(sp); }, 500);
  }
  setTimeout(hideSplash, 550);

  // ---------------- تأكيد قبل الاستلام ----------------
  var curOffer = null, offerPoll = null;

  function offerShow(list) {
    var card = $('#offerCard');
    if (!card) return;
    var o = (list && list.length) ? list[0] : null;
    curOffer = o;
    if (!o) {
      card.classList.add('hidden');
      var w1 = document.getElementById('recvWait');
      if (w1) w1.classList.remove('hidden');
      return;
    }
    var f = $('#ofFrom'); if (f) f.textContent = o.from || 'جهاز';
    var c = $('#ofCount');
    if (c) c.textContent = arCount(o.count || 1, 'ملف', 'ملفين', 'ملفات', 'ملف');
    var z = $('#ofSize'); if (z) z.innerHTML = '<bdi>' + fmtEn(o.bytes || 0) + '</bdi>';
    var n = $('#ofNames');
    if (n) {
      var names = String(o.names || '').split(',').filter(Boolean);
      // bdi لكل اسم: أسماء زي «صورة.jpg» كانت بتتقلب في السطر بسبب الاتجاه
      n.innerHTML = names.slice(0, 3).map(function (x) { return '<span class="fname" dir="ltr">' + ltrName(esc(x)) + '</span>'; }).join('، ')
        + (names.length > 3 ? '…' : '');
    }
    card.classList.remove('hidden');
    var w0 = document.getElementById('recvWait');
    if (w0) w0.classList.add('hidden');
  }

  function recvRunStart(o) {
    st.rv = { count: (o && o.count) || 1, bytes: (o && o.bytes) || 0, done: 0, got: 0, name: (o && o.from) || 'جهاز', t: Date.now() };
    var w = document.getElementById('recvWait'); if (w) w.classList.add('hidden');
    var d = document.getElementById('recvDone'); if (d) d.classList.add('hidden');
    var r = document.getElementById('recvRun'); if (r) r.classList.remove('hidden');
    var n = document.getElementById('rvName'); if (n) n.textContent = st.rv.name;
    var sub = document.getElementById('rvSub');
    if (sub) sub.innerHTML = arCount(st.rv.count, 'ملف واحد', 'ملفين', 'ملفات', 'ملف') + ' · <bdi>' + fmtEn(st.rv.bytes) + '</bdi>';
    var bar = document.getElementById('rvBar'); if (bar) bar.style.width = '0%';
    var pc = document.getElementById('rvPct'); if (pc) pc.textContent = '0%';
  }
  function recvRunTick() {
    if (!st.rv) return;
    var sum = 0, tot = 0;
    for (var k in st.transfers) { sum += st.transfers[k].got || 0; tot += st.transfers[k].size || 0; }
    // الحجم الحقيقي للـtransfers هو الأساس؛ كلام المتصل مجرد احتياطي
    var base = tot || st.rv.bytes || 1;
    var sb2 = document.getElementById('rvSub');
    if (sb2) sb2.innerHTML = arCount(st.rv.count || 1, 'ملف واحد', 'ملفين', 'ملفات', 'ملف') + ' · <bdi>' + fmtEn(base) + '</bdi>';
    var pct = Math.min(100, sum / base * 100);
    var bar = document.getElementById('rvBar'); if (bar) bar.style.width = pct.toFixed(1) + '%';
    var pc = document.getElementById('rvPct'); if (pc) pc.textContent = pct.toFixed(0) + '%';
    var sp = document.getElementById('rvSpeed');
    var secs = Math.max(0.3, (Date.now() - st.rv.t) / 1000);
    if (sp) sp.textContent = sum > 20000 ? ((sum / secs) / 1048576).toFixed(1) + ' MB/s' : '—';
    var nw = document.getElementById('rvNow');
    if (nw) nw.textContent = fmt(sum) + ' من ' + fmt(base);
  }
  function recvRunEnd() {
    if (!st.rv) return;
    var n = st.rv.count || 1;
    var w1 = document.getElementById('recvWait'); if (w1) w1.classList.add('hidden');
    var r = document.getElementById('recvRun'); if (r) r.classList.add('hidden');
    var d = document.getElementById('recvDone');
    if (d) {
      d.classList.remove('hidden');
      var sub = document.getElementById('rvDoneSub');
      // الرقم من اللي اتحوّل فعلًا، مش من اللي المتصل قاله
      var got = 0;
      for (var k in st.transfers) got += Number(st.transfers[k].size) || 0;
      if (!got) got = st.rv.bytes || 0;
      if (sub) sub.innerHTML = arCount(n, 'ملف واحد', 'ملفين', 'ملفات', 'ملف') + ' · <bdi>' + fmtEn(got) + '</bdi>' +
        (st.saveDir ? ' اتحفظوا في <bdi>' + esc(st.saveDir) + '</bdi>' : ' اتحفظوا في التنزيلات');
    }
    playSnd('recv');
  }

  function offerDecide(ok) {
    if (!curOffer) return;
    var id = curOffer.id;
    if (isDesk()) {
      try {
        var tk = (new URLSearchParams(location.search)).get('t') || '';
        fetch('/api/offer/decide?id=' + encodeURIComponent(id) + '&ok=' + (ok ? '1' : '0') + '&t=' + encodeURIComponent(tk), { method: 'POST' });
      } catch (e) { }
    } else if (N && N.decideOffer) { try { N.decideOffer(id, !!ok); } catch (e) { } }
    toast(ok ? 'تمام — استلم الملفات' : 'رفضت الاستلام');
    if (ok) recvRunStart(curOffer);
    curOffer = null;
    offerShow(null);
    // لو قبلنا، شاشة التقدم هي اللي تفضل — مش شاشة الانتظار
    if (ok) { var w0 = document.getElementById('recvWait'); if (w0) w0.classList.add('hidden'); }
  }

  function offerTick() {
    if (isDesk()) {
      try {
        fetch('/api/offers').then(function (r) { return r.json(); })
          .then(function (j) { offerShow((j && j.offers) || []); }).catch(function () { });
      } catch (e) { }
      return;
    }
    if (N && N.offers) { try { offerShow(JSON.parse(N.offers() || '[]')); } catch (e) { } }
  }

  function offerWatch(on) {
    if (on) { if (!offerPoll) { offerTick(); offerPoll = setInterval(offerTick, 1500); } }
    else if (offerPoll) { clearInterval(offerPoll); offerPoll = null; offerShow(null); }
  }

  window.onOffer = function (o) { if (o && o.state === 'pending') offerShow([o]); };
  function waitBar(on, txt) {
    var w = $('#waitBar');
    if (!w) return;
    w.classList.toggle('hidden', !on);
    var t = $('#waitTxt');
    if (t && txt) t.textContent = txt;
  }

  window.onOfferWait = function (count, bytes) {
    waitBar(true, 'مستني موافقة الطرف التاني على ' + arCount(count, 'ملف', 'ملفين', 'ملفات', 'ملف') + '…');
    var sub = $('#sendSub');
    if (sub) sub.textContent = 'مستني موافقة الطرف التاني على ' + arCount(count, 'ملف', 'ملفين', 'ملفات', 'ملف') + ' (' + fmt(bytes) + ')…';
    toast('مستني موافقة الطرف التاني…');
  };

  var pb = $('#pauseBtn');
  if (pb) pb.addEventListener('click', function () {
    st.paused = !st.paused;
    pb.textContent = st.paused ? 'كمّل' : 'إيقاف مؤقت';
    if (N && N.pauseSend) { try { N.pauseSend(st.paused); } catch (e) { } }
    toast(st.paused ? 'النقل وقف مؤقتًا — دوس «كمّل» لما تحب' : 'بنكمّل النقل…');
  });

  window.onPauseState = function (on) {
    st.paused = !!on;
    var b = $('#pauseBtn');
    if (b) b.textContent = on ? 'كمّل' : 'إيقاف مؤقت';
  };

  // شاشة الإرسال: تمم / إلغاء
  var dnB = $('#doneBtn');
  if (dnB) dnB.addEventListener('click', function () {
    st.peerName = '';
    mState.sel = {}; mState.picked = {}; mState.order = [];
    sendStep(1); updateSendBar();
  });
  var sdC = $('#sdCancel');
  if (sdC) sdC.addEventListener('click', function () {
    if (N && N.cancelSend) { try { N.cancelSend(); } catch (e) { } }
    toast('اتلغى الإرسال');
    sendStep(1);
  });
  // شاشة الاستلام: تمم / إلغاء + طرق تانية
  var rvB = $('#rvDoneBtn');
  if (rvB) rvB.addEventListener('click', function () {
    var d = $('#recvDone'); if (d) d.classList.add('hidden');
    var w = $('#recvWait'); if (w) w.classList.remove('hidden');
    st.rv = null;
  });
  var rvC = $('#rvCancel');
  if (rvC) rvC.addEventListener('click', function () {
    if (N && N.cancelSend) { try { N.cancelSend(); } catch (e) { } }
    var r = $('#recvRun'); if (r) r.classList.add('hidden');
    var w = $('#recvWait'); if (w) w.classList.remove('hidden');
    st.rv = null;
    toast('اتلغى الاستلام');
  });
  var rvT = $('#recvTools');
  if (rvT) rvT.addEventListener('click', function () {
    var b = $('#recvToolsBody'); if (b) b.classList.toggle('hidden');
  });

  var wc = $('#waitCancel');
  if (wc) wc.addEventListener('click', function () {
    waitBar(false);
    if (N && N.cancelSend) { try { N.cancelSend(); } catch (e) { } }
    toast('اتلغى الإرسال');
  });

  var ofA = $('#ofAccept'), ofR = $('#ofReject');
  if (ofA) ofA.addEventListener('click', function () { offerDecide(true); });
  if (ofR) ofR.addEventListener('click', function () { offerDecide(false); });

  // ---------------- desktop two-column layout ----------------
  // Only runs when the window is wide (the Windows app); the phone never gets here.
  function desktopLayout() {
    if (window.innerWidth < 900) return;
    var plan = {
      send: { main: ['qBox', 'dsend', 'hostFiles', 'upBox', 'upList'],
              side: ['linkBox', 'webCard'] },
      recv: { main: ['remoteBox', 'receipt', 'dlAll', 'recvHint'],
              side: ['scanBox'] }
    };
    Object.keys(plan).forEach(function (screenId) {
      var screen = document.getElementById(screenId);
      if (!screen || screen.querySelector('.dcol-main')) return;
      var main = document.createElement('div'); main.className = 'dcol-main';
      var side = document.createElement('div'); side.className = 'dcol-side';
      plan[screenId].main.forEach(function (id) { var e = document.getElementById(id); if (e) main.appendChild(e); });
      plan[screenId].side.forEach(function (id) { var e = document.getElementById(id); if (e) side.appendChild(e); });
      if (screenId === 'send') {
        // على الكمبيوتر الكود والـQR لازم يبانوا على طول في العمود الشمال
        var sd0 = document.getElementById('stepDevice');
        if (sd0) sd0.classList.remove('hidden');
        var lb0 = document.getElementById('linkBox');
        if (lb0) lb0.classList.remove('hidden');
        var ab0 = document.getElementById('advBody');
        if (ab0) ab0.classList.remove('hidden');
        // سطر الشرح يبقى فوق الكود عشان يبان كامل على الكمبيوتر
        var lbx = document.getElementById('linkBox');
        if (lbx) {
          var hintEl = lbx.querySelector('.hint');
          if (hintEl) lbx.insertBefore(hintEl, lbx.firstChild);
        }
        // أزرار الإضافة في صف واحد تحت التابات — مش مبعثرة في عمود
        var row = document.createElement('div'); row.className = 'pickrow';
        ['pick', 'pickFolder', 'clipBtn', 'pickApps'].forEach(function (id) {
          var e = document.getElementById(id);
          if (e) row.appendChild(e);
        });
        var hf = document.getElementById('hostFiles');
        if (hf && hf.parentElement === main) main.insertBefore(row, hf); else main.appendChild(row);
        // the nearby-devices card stays with the files column
        var near = screen.querySelector('.card.near');
        if (near) main.insertBefore(near, main.firstChild);
      }
      screen.appendChild(main); screen.appendChild(side);
    });
    // The ads log is a diagnostic, not a feature: hidden on desktop behind 7 taps on the version line.
    var dsBox = document.getElementById('dsend');
    if (dsBox && N && N.sendFiles) {
      dsBox.classList.remove('hidden');
      try {
        var lc = localStorage.getItem('dsend.code') || '', lp = localStorage.getItem('dsend.pin') || '';
        var ic = document.getElementById('dcode'), ip = document.getElementById('dpin');
        if (ic && lc && !ic.value) ic.value = lc;
        if (ip && lp && !ip.value) ip.value = lp;
      } catch (e) { }
    }
    var adSlot = document.querySelector('.ad[data-ad="home"]');
    if (adSlot) { adSlot.classList.add('hidden'); adSlot.innerHTML = ''; }
  }
  function checkWinUpdate() {
    if (!isDesk() || !N.checkUpdate) return;
    try {
      Promise.resolve(N.checkUpdate()).then(function (r) {
        if (!r || !r.ok || !r.newer) return;
        // نفس شاشة التحديث الوسطانية، بس التحميل بيفتح في المتصفح
        upd.ver = r.latest || ''; upd.cur = ''; upd.url = r.url || ''; upd.md5 = '';
        upd.ext = true; upd.state = 'idle'; upd.pct = 0;
        updRender(); updOpen(true);
        updBar(true, 'في نسخة جديدة' + (r.latest ? ' (' + r.latest + ')' : ''), null);
      }).catch(function () { });
    } catch (e) { }
  }

  window.addEventListener('resize', desktopLayout);

  // ---------------- boot ----------------
  if (N) {
    try {
      var meta = JSON.parse(N.info());
      var ab = document.getElementById('aboutLine');
      if (ab && meta.versionName) ab.textContent = window.APP_NAME + ' ' + meta.versionName + ' · من تطوير Dr Mohamed Hamada';
    } catch (e) { }
    initHost();
    initHome(); initMedia(); initSettings();
    desktopLayout();
    show('home');
    wireDesktopOpen();
    checkWinUpdate();
    // A file shared in before the page loaded: jump straight to the send screen.
    try {
      if (N.takeShared && N.takeShared() > 0) { show('send'); toast('الملف اتضاف — اختار الجهاز'); }
    } catch (e) { }
  } else {
    var q = new URLSearchParams(location.search);
    var tok = q.get('t');
    if (tok && location.pathname !== '/' ) { /* asset path, ignore */ }
    if (tok && !q.get('host')) {
      show('recv');
      connect(location.href);
    } else {
      initHome(); initMedia();
      show('home');
    }
  }

  // القفل بيتظبط في الآخر بعد ما كل الدوال بتاعته اتعرّفت
  try { initLock(); } catch (e) { }
})();