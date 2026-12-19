// Wassalha for Windows — receiving side, same protocol as the Android app.
// Node port of Server.java: same endpoints, same AES/RSA scheme, same .npart + md5 rules.
'use strict';
const http = require('http');
const fs = require('fs');
const dgram = require('dgram');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const INBOX = process.env.WASSALHA_INBOX || path.join(os.homedir(), 'Downloads', 'Wassalha');
const ASSETS = process.env.WASSALHA_ASSETS || path.join(__dirname, '..', 'assets');

let token = rand(5);
let pin = String(Math.floor(100000 + Math.random() * 900000));
const nonces = new Set();
const usedNonces = new Set();
const partState = new Map();     // name -> {parts, done:Set, md5}
const trusted = new Map();       // dev -> publicKey (PEM)
const files = [];                // what we offer to send (desktop -> phone)

// ---- confirm before receive: a pending offer, nothing written to disk before approval ----
let confirmRecv = true;
try {
  const sp = process.env.WASSALHA_SETTINGS;
  if (sp && fs.existsSync(sp)) {
    const o = JSON.parse(fs.readFileSync(sp, 'utf8'));
    if (o && typeof o.confirmRecv === 'boolean') confirmRecv = o.confirmRecv;
  }
} catch (e) { }
const offers = new Map();        // id -> {id, from, dev, ip, count, bytes, names, state, ts}
const askGrants = new Map();     // "ip|dev" -> expiry
const OFFER_TTL = 120000;

function saveGate(on) {
  confirmRecv = on;
  try {
    const sp = process.env.WASSALHA_SETTINGS;
    if (!sp) return;
    let o = {};
    try { o = JSON.parse(fs.readFileSync(sp, 'utf8')) || {}; } catch (e) { o = {}; }
    o.confirmRecv = on;
    fs.writeFileSync(sp, JSON.stringify(o));
  } catch (e) { }
}

function gcOffers() {
  const now = Date.now();
  for (const [k, o] of offers) if (now - o.ts > OFFER_TTL * 3) offers.delete(k);
  for (const [k, v] of askGrants) if (v < now) askGrants.delete(k);
}

function offersList() {
  const out = [];
  for (const o of offers.values()) {
    if (o.state !== 'pending') continue;
    out.push({ id: o.id, from: o.from, count: o.count, bytes: o.bytes, names: o.names, state: o.state, age: Date.now() - o.ts });
  }
  return out;
}

function ticketOk(oid, ip, dev) {
  if (oid) {
    const o = offers.get(oid);
    if (o && o.state === 'accepted' && Date.now() - o.ts < OFFER_TTL && (!o.ip || o.ip === ip)) return true;
  }
  const g = askGrants.get((ip || '') + '|' + (dev || ''));
  return !!g && g > Date.now();
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function rand(n) {
  const c = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < n; i++) s += c[crypto.randomInt(c.length)];
  return s;
}
function b64(buf) { return Buffer.from(buf).toString('base64'); }
function unb64(s) { return Buffer.from(s, 'base64'); }
function hex(buf) { return crypto.createHash('md5').update(buf).digest('hex'); }
function md5File(p) {
  return new Promise((res, rej) => {
    const h = crypto.createHash('md5');
    fs.createReadStream(p).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej);
  });
}
function safeRel(n) {
  if (!n) return 'file';
  const parts = String(n).replace(/\\/g, '/').split('/');
  const out = [];
  for (let p of parts) {
    p = (p || '').trim();
    if (!p || p === '.' || p === '..') continue;
    p = p.replace(/[\x00-\x1f:*?"<>|]/g, '_');
    if (p.length > 120) {
      const dot = p.lastIndexOf('.');
      const ext = (dot > 0 && p.length - dot <= 12) ? p.slice(dot) : '';
      p = p.slice(0, Math.max(1, 120 - ext.length)) + ext;
    }
    out.push(p);
  }
  return out.length ? out.join('/') : 'file';
}
function targetFor(name) {
  const rel = safeRel(name);
  const full = path.join(INBOX, rel);
  const base = path.resolve(INBOX) + path.sep;
  if (!path.resolve(full).startsWith(base)) return path.join(INBOX, 'file');
  fs.mkdirSync(path.dirname(full), { recursive: true });
  return full;
}
const partFor = t => t + '.npart';
const md5For = t => t + '.npartmd5';
const stateFor = t => t + '.partstate';

function stampMd5(target, md5) {
  if (!md5) return;
  const m = md5For(target);
  if (fs.existsSync(m)) {
    const prev = fs.readFileSync(m, 'utf8').trim();
    if (prev && prev.toLowerCase() !== md5.toLowerCase()) {
      try { fs.unlinkSync(partFor(target)); } catch (e) { }
      try { fs.unlinkSync(stateFor(target)); } catch (e) { }
      partState.delete(target);
    }
  }
  fs.writeFileSync(m, md5);
}
function commit(target) {
  const p = partFor(target);
  if (!fs.existsSync(p)) return;
  try { if (fs.existsSync(target)) fs.unlinkSync(target); } catch (e) { }
  fs.renameSync(p, target);
  try { fs.unlinkSync(md5For(target)); } catch (e) { }
}

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let n = 0;
    req.on('data', d => { n += d.length; if (n > limit) { reject(new Error('too big')); req.destroy(); } else chunks.push(d); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  const q = Object.fromEntries(u.searchParams);
  const p = u.pathname;
  if (q.t !== undefined && q.t !== token && p.startsWith('/api/')) return json(res, 403, { error: 'token' });

  try {
    if (p === '/api/info') {
      return json(res, 200, {
        device: os.hostname(), ip: localIp(), port: server.address().port, token,
        native: true, versionName: '5.0-win', files: files.map(f => ({ id: f.id, name: f.name, size: f.size }))
      });
    }
    if (p === '/api/pin') return json(res, 200, { pin });
    if (p === '/api/gate') {
      const on = q.on === '1' || q.on === 'true';
      saveGate(on);
      return json(res, 200, { ok: true, confirmRecv });
    }
    if (p === '/api/offers') {
      gcOffers();
      return json(res, 200, { offers: offersList() });
    }
    if (p === '/api/offer/decide') {
      const o = offers.get(q.id || '');
      let done = false;
      if (o && o.state === 'pending') { o.state = (q.ok === '1' || q.ok === 'true') ? 'accepted' : 'rejected'; done = true; }
      return json(res, done ? 200 : 404, { ok: done });
    }
    if (p === '/api/offer' && req.method === 'POST') {
      if (q.pin !== pin) return json(res, 403, { error: 'pin' });
      gcOffers();
      if (!confirmRecv) return json(res, 200, { ok: true, state: 'accepted', oid: '', gate: 'off' });
      const o = {
        id: rand(12), from: q.from || 'device', dev: q.dev || '',
        ip: (req.socket && req.socket.remoteAddress) || '',
        count: parseInt(q.count || '1', 10) || 1,
        bytes: parseInt(q.bytes || '0', 10) || 0,
        names: q.names || '', state: 'pending', ts: Date.now()
      };
      offers.set(o.id, o);
      const end = Date.now() + OFFER_TTL;
      while (o.state === 'pending' && Date.now() < end) await sleep(400);
      if (o.state === 'pending') o.state = 'expired';
      const ok = o.state === 'accepted';
      return json(res, 200, { ok, state: o.state, oid: ok ? o.id : '' });
    }
    if (p === '/api/ask') {
      if (q.pin !== pin) return json(res, 403, { error: 'pin' });
      askGrants.set(((req.socket && req.socket.remoteAddress) || '') + '|' + (q.dev || ''), Date.now() + 300000);
      if (q.dev && q.pub) {
        try { trusted.set(q.dev, crypto.createPublicKey({ key: unb64(q.pub), format: 'der', type: 'spki' })); } catch (e) { }
      }
      return json(res, 200, { ok: true });
    }
    if (p === '/api/keys') {
      const n = Math.min(200, parseInt(q.n || '30', 10));
      const out = [];
      for (let i = 0; i < n; i++) { const k = rand(22); nonces.add(k); out.push(k); }
      return json(res, 200, { k: publicKeyB64, ns: out });
    }
    if (p === '/api/key') {
      const k = rand(22); nonces.add(k);
      return json(res, 200, { k: publicKeyB64, n: k });
    }
    if (p === '/api/state') {
      const t = targetFor(q.name || 'file');
      const ask = q.md5 || '';
      if (ask) {
        const m = md5For(t);
        if (fs.existsSync(m)) {
          const prev = fs.readFileSync(m, 'utf8').trim();
          if (prev && prev.toLowerCase() !== ask.toLowerCase()) {
            try { fs.unlinkSync(partFor(t)); } catch (e) { }
            try { fs.unlinkSync(stateFor(t)); } catch (e) { }
            try { fs.unlinkSync(m); } catch (e) { }
            partState.delete(t);
          }
        }
      }
      const pf = partFor(t);
      let have = fs.existsSync(pf) ? fs.statSync(pf).size : 0;
      const want = parseInt(q.size || '0', 10);
      if (want > 0 && have >= want) have = 0;
      let done = [];
      const st = partState.get(t);
      if (st) done = [...st.done];
      else if (fs.existsSync(stateFor(t))) {
        done = fs.readFileSync(stateFor(t), 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
      }
      return json(res, 200, { have, done });
    }
    if ((p === '/api/part' || p === '/api/send') && req.method === 'POST') {
      const name = q.name || 'file';
      const dev = req.headers['x-dev'];
      const xKey = req.headers['x-key'];
      const xPub = req.headers['x-pub'];
      const xSig = req.headers['x-sig'];
      const xNonce = req.headers['x-nonce'];
      const wantMd5 = req.headers['x-md5'];
      const len = parseInt(req.headers['content-length'] || '0', 10);
      const off = parseInt(q.off || '0', 10);

      // a signed request is single use
      let trustedDev = false;
      if (dev && xSig && xNonce && trusted.has(dev)) {
        if (usedNonces.has(xNonce)) return json(res, 403, { error: 'replay' });
        const signed = `${name}|${len}|${wantMd5 || ''}|${off}|${xNonce}`;
        try {
          trustedDev = crypto.verify('sha256', Buffer.from(signed, 'utf8'),
            trusted.get(dev), unb64(xSig));
        } catch (e) { trustedDev = false; }
        if (!trustedDev) return json(res, 403, { error: 'sig' });
        usedNonces.add(xNonce);
      } else if (q.pin !== pin) {
        return json(res, 403, { error: 'pin' });
      }

      if (confirmRecv && !ticketOk(req.headers['x-oid'], (req.socket && req.socket.remoteAddress) || '', dev)) {
        return json(res, 403, { error: 'offer' });
      }

      // empty folder marker
      if (name.endsWith('/')) {
        fs.mkdirSync(targetFor(name), { recursive: true });
        return json(res, 200, { ok: true, dir: true });
      }

      const target = targetFor(name);
      stampMd5(target, wantMd5);
      const work = partFor(target);
      const body = await readBody(req, 4 * 1024 * 1024 * 1024 + 1024 * 1024);

      let plain;
      try {
        if (xKey) {
          const sk = crypto.privateDecrypt({ key: privateKey, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' }, unb64(xKey));
          const iv = body.subarray(0, 16);
          const ct = body.subarray(16);
          const d = crypto.createDecipheriv('aes-256-cbc', sk, iv);
          plain = Buffer.concat([d.update(ct), d.final()]);
        } else {
          const iv = body.subarray(0, 16);
          const ct = body.subarray(16);
          const sk = crypto.createHash('sha256').update(String(pin)).digest();
          const d = crypto.createDecipheriv('aes-256-cbc', sk, iv);
          plain = Buffer.concat([d.update(ct), d.final()]);
        }
      } catch (e) {
        return json(res, 400, { error: 'decrypt' });
      }

      const fd = fs.openSync(work, fs.existsSync(work) ? 'r+' : 'w+');
      try {
        const total = parseInt(q.total || '0', 10);
        if (total > 0 && fs.fstatSync(fd).size > total) fs.ftruncateSync(fd, total);
        fs.writeSync(fd, plain, 0, plain.length, off);
      } finally { fs.closeSync(fd); }

      if (p === '/api/send') {
        const have = await md5File(work);
        const md5ok = wantMd5 ? have.toLowerCase() === wantMd5.toLowerCase() : null;
        const total = parseInt(q.total || '0', 10);
        const finished = plain.length > 0 && (md5ok === true || md5ok === null);
        if (finished) { commit(target); onFile(target, name); }
        return json(res, 200, { ok: true, received: plain.length, off, md5ok, md5: have, mode: xKey ? 'key' : 'pin' });
      }

      // /api/part
      const idx = parseInt(q.i || '0', 10);
      const parts = parseInt(q.parts || '1', 10);
      let st = partState.get(target);
      if (!st || st.parts !== parts) { st = { parts, done: new Set() }; partState.set(target, st); }
      st.done.add(idx);
      fs.writeFileSync(stateFor(target), '#' + parts + '\n' + [...st.done].join('\n') + '\n');
      const complete = st.done.size >= parts;
      let have = null, md5ok = false;
      if (complete) {
        have = await md5File(work);
        md5ok = wantMd5 ? have.toLowerCase() === wantMd5.toLowerCase() : false;
        try { fs.unlinkSync(stateFor(target)); } catch (e) { }
        partState.delete(target);
        if (wantMd5 && md5ok) commit(target); else if (wantMd5) { try { fs.unlinkSync(work); } catch (e) { } }
        if (md5ok) onFile(target, name);
      }
      return json(res, 200, { ok: true, part: idx, got: plain.length, done: st.done.size, parts, complete, md5ok, md5: have || '', mode: xKey ? 'key' : 'pin' });
    }
    if (p === '/f') {
      const f = files.find(x => x.id === q.id);
      if (!f) { res.writeHead(404); return res.end('no'); }
      const st = fs.statSync(f.path);
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
      return fs.createReadStream(f.path).pipe(res);
    }
    // static assets
    const rel = p === '/' ? 'index.html' : p.slice(1);
    const file = path.join(ASSETS, rel);
    if (!path.resolve(file).startsWith(path.resolve(ASSETS))) { res.writeHead(400); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      const ext = path.extname(file);
      const ct = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' }[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': ct });
      return fs.createReadStream(file).pipe(res);
    }
    res.writeHead(404); res.end('not found');
  } catch (e) {
    json(res, 500, { error: String(e && e.message || e) });
  }
});

function onFile(target, name) {
  console.log('RECEIVED ' + name + ' -> ' + target + ' (' + fs.statSync(target).size + ' bytes)');
}

function localIp() {
  const nets = os.networkInterfaces();
  for (const k of Object.keys(nets)) for (const n of nets[k]) if (n.family === 'IPv4' && !n.internal) return n.address;
  return '127.0.0.1';
}

// ---- keys ----
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const publicKeyB64 = b64(publicKey.export({ type: 'spki', format: 'der' }));

fs.mkdirSync(INBOX, { recursive: true });

// ---- discovery: نفس بروتوكول الموبايل ----
// الموبايل بيبعت "WASSALHA?" على البورت 8787، واللي عنده ملفات بيرد باسمه
// وبورتـه ومفتاحه ورقمه — الرد ده هو اللي بيخلي الدوس على الجهاز يشتغل من غير كتابة.
const DISCOVERY_PORT = 8787;
function startDiscovery() {
  let udp;
  try { udp = dgram.createSocket({ type: 'udp4', reuseAddr: true }); } catch (e) { return null; }
  udp.on('error', () => { try { udp.close(); } catch (e) { } });
  udp.on('message', (msg, rinfo) => {
    try {
      if (String(msg).trim() !== 'WASSALHA?') return;
      if (!visible) return;
      const out = Buffer.from(JSON.stringify({
        name: os.hostname() || 'الكمبيوتر',
        port: server.address() ? server.address().port : 0,
        t: token,
        pin: pin
      }), 'utf8');
      udp.send(out, 0, out.length, rinfo.port, rinfo.address, () => { });
    } catch (e) { }
  });
  try {
    udp.bind(DISCOVERY_PORT, () => {
      try { udp.setBroadcast(true); } catch (e) { }
      console.log('DISCOVERY=' + DISCOVERY_PORT);
    });
  } catch (e) { return null; }
  return udp;
}

const PORT = parseInt(process.env.PORT || '8899', 10);
server.listen(PORT, '0.0.0.0', () => {
  console.log('URL=http://' + localIp() + ':' + server.address().port + '/?t=' + token);
  console.log('PIN=' + pin);
  console.log('INBOX=' + INBOX);
  startDiscovery();
});
