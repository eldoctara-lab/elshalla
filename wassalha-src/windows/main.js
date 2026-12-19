// Wassalha for Windows — Electron shell.
// Runs the same transfer server as the phone app (Node port) and shows the same UI.
'use strict';
const { app, BrowserWindow, dialog, shell, clipboard, ipcMain, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

let win = null;
let serverProc = null;
let serverInfo = null;

let PORT = 0;   // picked by the OS so two copies never fight over a port

function startServer() {
  return new Promise((resolve, reject) => {
    serverProc = spawn(process.execPath, [path.join(__dirname, 'app', 'server.js')], {
      env: Object.assign({}, process.env, {
        PORT: String(process.env.WASSALHA_PORT || '0'),
        WASSALHA_ASSETS: path.join(__dirname, 'assets'),
        WASSALHA_INBOX: path.join(app.getPath('downloads'), 'Wassalha'),
        WASSALHA_SETTINGS: path.join(app.getPath('userData'), 'settings.json'),
        ELECTRON_RUN_AS_NODE: '1'
      }),
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let out = '';
    const onData = d => {
      out += d.toString();
      const m = out.match(/URL=(\S+)/);
      const p = out.match(/PIN=(\d+)/);
      if (m && p) {
        try { PORT = parseInt(new URL(m[1]).port, 10); } catch (e) { }
        resolve({ url: m[1], pin: p[1] });
      }
    };
    serverProc.stdout.on('data', onData);
    serverProc.stderr.on('data', d => console.error('[server] ' + d.toString()));
    serverProc.on('error', reject);
    setTimeout(() => reject(new Error('server did not start')), 15000);
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1000,
    height: 700,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: '#2E3640',
    icon: path.join(__dirname, 'icon.png'),
    title: 'ناولني',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      plugins: true
    }
  });
  Menu.setApplicationMenu(null);
  win.loadURL(serverInfo.url + '&host=1');
  if (process.env.WASSALHA_OPEN_DOC) {
    win.webContents.once('did-finish-load', () => setTimeout(() => openDoc(process.env.WASSALHA_OPEN_DOC), 1500));
  }
  if (process.env.WASSALHA_CAPTURE) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const scr = process.env.WASSALHA_SCREEN;
          if (scr) {
            const id = '#go' + scr.charAt(0).toUpperCase() + scr.slice(1);
            try { await win.webContents.executeJavaScript("(function(){var e=document.querySelector('" + id + "');if(e)e.click();})()"); } catch (e) { console.error('click failed ' + e); }
          }
          await new Promise(r => setTimeout(r, 900));
          try { console.log('URLNOW ' + win.webContents.getURL()); } catch (e) { }
          const img = await win.webContents.capturePage();
          fs.writeFileSync(process.env.WASSALHA_CAPTURE, img.toPNG());
          console.log('CAPTURED ' + process.env.WASSALHA_CAPTURE);
        } catch (e) { console.error('capture failed ' + e); }
        app.quit();
      }, 3500);
    });
  }
}

app.whenReady().then(async () => {
  try {
    serverInfo = await startServer();
    createWindow();
  } catch (e) {
    dialog.showErrorBox('مش قادر أشغّل ناولني', String(e && e.message || e));
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (serverProc) { try { serverProc.kill(); } catch (e) { } }
  app.quit();
});

// ---- bridge helpers used by preload ----
ipcMain.handle('pick-files', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] });
  if (r.canceled) return [];
  return r.filePaths.map(p => ({ path: p, name: path.basename(p), size: fs.statSync(p).size }));
});
ipcMain.handle('pick-folder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  if (r.canceled) return [];
  const out = [];
  const walk = (dir, prefix) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      const rel = prefix ? prefix + '/' + e.name : e.name;
      if (e.isDirectory()) {
        const before = out.length;
        walk(full, rel);
        if (out.length === before) out.push({ dir: true, name: rel + '/', size: 0 });
      } else {
        out.push({ path: full, name: rel, size: fs.statSync(full).size });
      }
    }
  };
  walk(r.filePaths[0], '');
  return out;
});
ipcMain.on('show-in-folder', (e, name) => {
  const f = findInbox(String(name || ''));
  if (f) { try { shell.showItemInFolder(f); } catch (err) { } }
  e.returnValue = !!f;
});

function findInbox(name) {
  const dl = app.getPath('downloads');
  const cands = [
    path.join(dl, 'Wassalha', name),
    path.join(dl, name),
    path.join(os.homedir(), 'Downloads', 'Wassalha', name),
    path.join(os.homedir(), 'Downloads', name)
  ];
  return cands.find(p => fs.existsSync(p)) || null;
}

// A received .apk is an app, not a file: pull its icon out of the package so the
// card can show it. Reading the zip's central directory only — no unpacking.
ipcMain.handle('apk-info', async (e, name) => {
  const file = findInbox(String(name || ''));
  if (!file) return { ok: false };
  try {
    const JSZip = require('jszip');
    const zip = await JSZip.loadAsync(fs.readFileSync(file));
    let best = null, bestSize = 0;
    for (const n of Object.keys(zip.files)) {
      const f = zip.files[n];
      if (f.dir || !/\.png$/i.test(n)) continue;
      if (!/^res\//i.test(n)) continue;
      if (!/ic_launcher|icon|logo|app_icon/i.test(n)) continue;
      const sz = (f._data && f._data.uncompressedSize) || 0;
      if (sz > bestSize && sz < 400000) { best = f; bestSize = sz; }
    }
    let icon = '';
    if (best) {
      const b = await best.async('nodebuffer');
      icon = 'data:image/png;base64,' + b.toString('base64');
    }
    let pkg = '', versionName = '', versionCode = 0;
    try {
      const mf = zip.file('AndroidManifest.xml');
      if (mf) {
        const { readApkManifest } = require('./app/apk.js');
        const m = readApkManifest(await mf.async('nodebuffer'));
        if (m) { pkg = m.pkg; versionName = m.versionName; versionCode = m.versionCode; }
      }
    } catch (err) { }
    return { ok: true, icon, path: file, size: fs.statSync(file).size, pkg, versionName, versionCode };
  } catch (err) { return { ok: false, error: String(err && err.message || err) }; }
});

// Desktop -> phone. Same uploader the CLI test used (AES-256-CBC + RSA parts).
let sending = false;
let sendCancelled = false;
let offerAbort = null;
ipcMain.on('cancel-send', () => { sendCancelled = true; try { if (offerAbort) offerAbort.abort(); } catch (e) { } });
function push(js) { try { if (win && !win.isDestroyed()) win.webContents.executeJavaScript(js).catch(() => { }); } catch (e) { } }
ipcMain.handle('send-files', async (e, payload) => {
  if (sending) return { ok: false, error: 'busy' };
  let url = String((payload && payload.url) || '');
  // The code the user reads off the phone is the page address; the wire protocol lives under /api/send.
  try { const ux = new URL(url); if (!/\/api\/send/.test(ux.pathname)) { ux.pathname = '/api/send'; url = ux.toString(); } } catch (e) { }
  const files = ((payload && payload.files) || []).filter(f => f && f.path && fs.existsSync(f.path));
  if (!url || !files.length) return { ok: false, error: 'empty' };
  sending = true;
  sendCancelled = false;
  const results = [];
  try {
    const { upload } = require('./app/uploader.js');
    // one approval for the whole batch (confirm-before-receive on the phone)
    let oid = '';
    let totalBytes = 0;
    for (const f of files) totalBytes += (f.size || 0) || (fs.existsSync(f.path) ? fs.statSync(f.path).size : 0);
    try {
      const oq = url.replace('/api/send', '/api/offer') +
        '&from=' + encodeURIComponent(os.hostname()) + '&dev=' + encodeURIComponent(os.hostname()) +
        '&count=' + files.length + '&bytes=' + totalBytes +
        '&names=' + encodeURIComponent(files.slice(0, 6).map(f => f.name || path.basename(f.path)).join(','));
      push('window.onOfferWait && window.onOfferWait(' + files.length + ',' + totalBytes + ')');
      offerAbort = new AbortController();
      const r = await fetch(oq, { method: 'POST', signal: offerAbort.signal }).catch(err => {
        if (sendCancelled) throw new Error('cancelled');
        throw err;
      });
      offerAbort = null;
      if (r.status !== 404 && r.status !== 405) {
        const j = await r.json().catch(() => ({}));
        if (j && j.state === 'accepted') oid = j.oid || '';
        else if (j && j.state === 'rejected') {
          push('window.onUpErr && window.onUpErr("","الطرف التاني رفض الاستقبال")');
          push('window.onUpAll && window.onUpAll()');
          return { ok: false, error: 'rejected' };
        } else if (j && j.state === 'expired') {
          push('window.onUpErr && window.onUpErr("","الطرف التاني مردّش — ابعت تاني لما يكون جاهز")');
          push('window.onUpAll && window.onUpAll()');
          return { ok: false, error: 'expired' };
        }
      }
    } catch (e) {
      if (sendCancelled) {
        push('window.onUpErr && window.onUpErr("","اتلغى الإرسال")');
        push('window.onUpAll && window.onUpAll()');
        return { ok: false, error: 'cancelled' };
      }
    }
    for (const f of files) {
      if (sendCancelled) { push('window.onUpErr && window.onUpErr("","اتلغى الإرسال")'); break; }
      const name = f.name || path.basename(f.path);
      let last = 0;
      try {
        const r = await upload({
          base: url, file: f.path, name,
          dev: os.hostname(), from: os.hostname(), oid,
          onProgress: (got, total) => {
            const now = Date.now();
            if (now - last < 180 && got < total) return;
            last = now;
            push('window.onUp && window.onUp(' + JSON.stringify(name) + ',' + got + ',' + total + ')');
          }
        });
        push('window.onSentOk && window.onSentOk(' + JSON.stringify(name) + ',' + (f.size || 0) + ',' +
          JSON.stringify('الموبايل') + ')');
        results.push({ name, ok: true, ms: r.ms, speedMBps: r.speedMBps });
      } catch (err) {
        const msg = String(err && err.message || err);
        push('window.onUpErr && window.onUpErr(' + JSON.stringify(name) + ',' + JSON.stringify(msg) + ')');
        results.push({ name, ok: false, error: msg });
      }
    }
    push('window.onUpAll && window.onUpAll()');
    return { ok: results.every(r => r.ok), results };
  } finally { sending = false; }
});

function verNum(v) { return String(v || '').replace(/^[^0-9]*/, '').split(/[.\-+]/).map(n => parseInt(n, 10) || 0); }
function verCmp(a, b) {
  const x = verNum(a), y = verNum(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}
// لو GitHub API محجوب على شبكة المستخدم، بنقرا نفس ملف النسخة من Pages أو jsDelivr.
const VERSION_JSONS = [
  'https://eldoctara-lab.github.io/elshalla/wassalha/version.json',
  'https://cdn.jsdelivr.net/gh/eldoctara-lab/elshalla@main/wassalha/version.json'
];
async function checkUpdateFromJson(cur) {
  for (const u of VERSION_JSONS) {
    try {
      const r = await fetch(u + (u.includes('?') ? '&' : '?') + 'cb=' + Date.now(), {
        headers: { 'Cache-Control': 'no-cache', 'User-Agent': 'Wassalha-Desktop' }
      });
      if (!r.ok) continue;
      const j = await r.json();
      const v = String(j.winVersion || '');
      if (!v) continue;
      return {
        ok: true, newer: verCmp(v, cur) > 0, latest: v, current: cur,
        url: j.winUrl || 'https://github.com/eldoctara-lab/elshalla/releases'
      };
    } catch (e) { }
  }
  return { ok: false, error: 'no route' };
}

ipcMain.handle('check-update', async () => {
  try {
    const cur = infoObject().versionName;
    const r = await fetch('https://api.github.com/repos/eldoctara-lab/elshalla/releases', {
      headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'Wassalha-Desktop' }
    });
    if (!r.ok) return await checkUpdateFromJson(cur);
    const list = await r.json();
    let best = null;
    for (const rel of (Array.isArray(list) ? list : [])) {
      const tag = String(rel.tag_name || '');
      if (!tag.startsWith('wassalha-win-')) continue;
      const v = tag.slice('wassalha-win-'.length);
      if (!best || verCmp(v, best.version) > 0) best = { version: v, url: rel.html_url || '' };
    }
    if (!best) return { ok: true, newer: false };
    return { ok: true, newer: verCmp(best.version, cur) > 0, latest: best.version, current: cur, url: best.url };
  } catch (e) { return await checkUpdateFromJson(infoObject().versionName); }
});

ipcMain.on('info-sync', e => { e.returnValue = infoObject(); });

// ---- إعدادات محفوظة (اللون والوضع وحجم الخط) ----
const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'settings.json');
function readSettings() {
  try { return JSON.parse(fs.readFileSync(SETTINGS_FILE(), 'utf8')) || {}; } catch (e) { return {}; }
}
function writeSettings(o) {
  try { fs.mkdirSync(path.dirname(SETTINGS_FILE()), { recursive: true }); fs.writeFileSync(SETTINGS_FILE(), JSON.stringify(o)); } catch (e) { }
}
ipcMain.on('settings-sync', e => { e.returnValue = JSON.stringify(readSettings()); });
ipcMain.on('setting-set', (e, k, v) => { const o = readSettings(); o[k] = v; writeSettings(o); });

// ---- البحث عن الأجهزة على نفس الشبكة (زي الموبايل بالظبط) ----
ipcMain.on('discover', () => {
  const dgram = require('dgram');
  const found = new Map();
  let sock;
  try { sock = dgram.createSocket({ type: 'udp4', reuseAddr: true }); } catch (e) { return; }
  const probe = Buffer.from('WASSALHA?', 'utf8');
  sock.on('message', (msg, rinfo) => {
    if (!rinfo || !rinfo.address || rinfo.address.startsWith('127.')) return;
    let info = {};
    try { info = JSON.parse(String(msg)); } catch (e) { return; }
    if (!info || !info.port) return;
    found.set(rinfo.address, { ip: rinfo.address, info });
  });
  sock.on('error', () => { });
  try {
    sock.bind(() => {
      try { sock.setBroadcast(true); } catch (e) { }
      const targets = new Set(['255.255.255.255']);
      try {
        for (const list of Object.values(os.networkInterfaces())) {
          for (const a of list || []) {
            if (!a.internal && a.family === 'IPv4' && a.netmask) {
              const ip = a.address.split('.').map(Number), mk = a.netmask.split('.').map(Number);
              targets.add(ip.map((n, i) => (n & mk[i]) | (~mk[i] & 255)).join('.'));
            }
          }
        }
      } catch (e) { }
      for (const t of targets) {
        try { sock.send(probe, 0, probe.length, 8787, t, () => { }); } catch (e) { }
      }
    });
  } catch (e) { }
  setTimeout(() => {
    try { sock.close(); } catch (e) { }
    const list = Array.from(found.values());
    if (win && !win.isDestroyed()) {
      const js = 'window.onNearby && window.onNearby(' + JSON.stringify(list) + ');';
      win.webContents.executeJavaScript(js).catch(() => { });
    }
  }, 1800);
});
ipcMain.on('copy-sync', (e, t) => { clipboard.writeText(String(t || '')); e.returnValue = true; });
ipcMain.on('open-doc-sync', (e, name) => { e.returnValue = openDoc(String(name || '')); });

async function openDoc(name) {
  console.log('openDoc called: ' + name);
  try {
    const dl = app.getPath('downloads');
    const candidates = [
      path.join(dl, 'Wassalha', name),
      path.join(dl, name),
      path.join(os.homedir(), 'Downloads', 'Wassalha', name),
      path.join(os.homedir(), 'Downloads', name)
    ];
    let file = candidates.find(p => fs.existsSync(p));
    if (!file) { console.log('openDoc missing: ' + candidates[0]); return false; }
    const { toHtml } = require('./app/viewer.js');
    console.log('openDoc file: ' + file);
    const r = await toHtml(file);
    console.log('openDoc kind: ' + r.kind);
    if (r.kind === 'none') return false;
    const vw = win;
    if (process.env.WASSALHA_DOC_CAPTURE) {
      vw.webContents.once('did-finish-load', () => {
        setTimeout(async () => {
          try {
            const img = await vw.webContents.capturePage();
            fs.writeFileSync(process.env.WASSALHA_DOC_CAPTURE, img.toPNG());
            console.log('DOCCAP ' + process.env.WASSALHA_DOC_CAPTURE);
          } catch (e) { console.error('doccap failed ' + e); }
          setTimeout(() => app.exit(0), 300);
        }, 7000);
      });
    }
    if (r.kind === 'pdf') {
      vw.loadURL('file://' + file.split(path.sep).join('/'));
    } else {
      const html = `<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>
        body{background:#0b1026;color:#e9edff;font-family:'Segoe UI',Tahoma,sans-serif;margin:0;padding:26px 34px;line-height:1.9}
        h1,h2,h3{color:#fff} h3.sheetname{color:#7ee7a5;margin:22px 0 8px}
        table{border-collapse:collapse;width:100%;margin:10px 0} td,th{border:1px solid #2a3468;padding:7px 10px;font-size:14px}
        tr:nth-child(even) td{background:#131a3a}
        .doc p{margin:8px 0} .doc img{max-width:100%}
        .slide{background:#131a3a;border:1px solid #26305e;border-radius:16px;padding:18px 22px;margin:14px 0}
        .slide img{max-width:100%;border-radius:10px;margin:6px 0}
        .snum{color:#8b93bb;font-size:12px;margin-bottom:8px}
        .imgwrap{text-align:center} .imgwrap img{max-width:100%}
        pre.txt{white-space:pre-wrap;font-size:13.5px}
        .dim{color:#8b93bb}
      </style></head><body>${r.html}</body></html>`;
      const tmp = path.join(app.getPath('temp'), 'wassalha-view.html');
      fs.writeFileSync(tmp, html);
      vw.loadURL('file://' + tmp.split(path.sep).join('/'));
    }
    return true;
  } catch (e) { console.error('openDoc failed ' + e); return false; }
}
ipcMain.on('pick-sync', e => {
  const r = dialog.showOpenDialogSync(win, { properties: ['openFile', 'multiSelections'] });
  e.returnValue = (r || []).map(p => ({ path: p, name: path.basename(p), size: fs.statSync(p).size }));
});
ipcMain.on('pickfolder-sync', e => {
  const r = dialog.showOpenDialogSync(win, { properties: ['openDirectory'] });
  if (!r || !r.length) { e.returnValue = []; return; }
  const out = [];
  const walk = (dir, prefix) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      const rel = prefix ? prefix + '/' + ent.name : ent.name;
      if (ent.isDirectory()) {
        const before = out.length;
        walk(full, rel);
        if (out.length === before) out.push({ dir: true, name: rel + '/', size: 0 });
      } else out.push({ path: full, name: rel, size: fs.statSync(full).size });
    }
  };
  walk(r[0], '');
  e.returnValue = out;
});
ipcMain.on('pin-sync', e => { e.returnValue = serverInfo.pin; });
ipcMain.on('upload-url-sync', e => { e.returnValue = uploadUrl(); });
function uploadUrl() {
  return serverInfo.url.replace('/?t=', '/api/send?t=') + '&pin=' + serverInfo.pin + '&from=' + encodeURIComponent(os.hostname());
}
function infoObject() {
  return {
    device: os.hostname(), ip: localIp(), port: PORT, token: (serverInfo.url.match(/t=(\w+)/) || [])[1],
    native: true, desktop: true, versionName: '5.4'
  };
}
ipcMain.handle('info', () => ({
  device: os.hostname(), ip: localIp(), port: PORT, token: (serverInfo.url.match(/t=(\w+)/) || [])[1],
  native: true, desktop: true, versionName: '5.4'
}));
ipcMain.handle('pin', () => serverInfo.pin);
ipcMain.handle('upload-url', () => serverInfo.url.replace('/?t=', '/api/send?t=') + '&pin=' + serverInfo.pin + '&from=' + encodeURIComponent(os.hostname()));
ipcMain.handle('copy', (e, text) => { clipboard.writeText(String(text || '')); return true; });
ipcMain.handle('open-external', (e, url) => { shell.openExternal(url); return true; });
ipcMain.handle('downloads-dir', () => path.join(app.getPath('downloads'), 'Wassalha'));

function localIp() {
  const nets = os.networkInterfaces();
  for (const k of Object.keys(nets)) for (const n of nets[k]) if (n.family === 'IPv4' && !n.internal) return n.address;
  return '127.0.0.1';
}
