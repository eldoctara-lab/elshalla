// Desktop -> phone uploader. Same wire protocol as the Android client:
// ask -> key -> state -> parallel parts (AES-256-CBC, RSA-OAEP wrapped key, RSA-SHA256 signature per part).
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function md5File(p) {
  return new Promise((res, rej) => {
    const h = crypto.createHash('md5');
    fs.createReadStream(p).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej);
  });
}
const b64 = b => Buffer.from(b).toString('base64');
const unb64 = s => Buffer.from(s, 'base64');

async function getText(url) {
  const r = await fetch(url);
  return await r.text();
}
function field(json, k) {
  const m = json.match(new RegExp('"' + k + '"\\s*:\\s*"([^"]*)"'));
  return m ? m[1] : null;
}
function numField(json, k) {
  const m = json.match(new RegExp('"' + k + '"\\s*:\\s*(-?\\d+)'));
  return m ? parseInt(m[1], 10) : null;
}

async function upload(opts) {
  const { base, file, name, workers = 12, chunkMB = 4, dev = 'WassalhaPC', from = 'Wassalha PC', oid = '', onProgress } = opts;
  const size = fs.statSync(file).size;
  const md5 = await md5File(file);
  const keys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const myPub = b64(keys.publicKey.export({ type: 'spki', format: 'der' }));

  // 1) ask — skipped when the batch already got an approved offer ticket
  if (!oid) {
    const ask = await getText(base.replace('/api/send', '/api/ask') + '&name=' + encodeURIComponent(name) +
      '&size=' + size + '&from=' + encodeURIComponent(from) + '&dev=' + encodeURIComponent(dev) +
      '&pub=' + encodeURIComponent(myPub));
    if (!/"ok"\s*:\s*true/.test(ask)) throw new Error('ask refused: ' + ask.slice(0, 120));
  }

  // 2) where did we stop
  const st = await getText(base.replace('/api/send', '/api/state') + '&name=' + encodeURIComponent(name) +
    '&size=' + size + '&md5=' + md5);
  let have = numField(st, 'have') || 0;
  if (have >= size) have = 0;

  // 3) receiver key
  const kj = await getText(base.replace('/api/send', '/api/key'));
  const rkey = field(kj, 'k');
  if (!rkey) throw new Error('no receiver key');

  const chunk = Math.max(1, chunkMB) * 1024 * 1024;
  const parts = Math.max(1, Math.ceil(size / chunk));
  const startPart = Math.floor(have / chunk);
  const partBase = base.replace('/api/send', '/api/part');

  // nonces
  let nonces = [];
  while (nonces.length < parts) {
    const j = await getText(base.replace('/api/send', '/api/keys') + '&n=' + Math.min(200, parts + 8));
    const m = j.match(/"ns"\s*:\s*\[([^\]]*)\]/);
    if (!m) break;
    const got = m[1].split(',').map(s => s.trim().replace(/^"|"$/g, '')).filter(Boolean);
    if (!got.length) break;
    nonces = nonces.concat(got);
  }
  if (nonces.length < parts) throw new Error('not enough nonces');

  const sk = crypto.randomBytes(32);
  const wrapped = b64(crypto.publicEncrypt(
    { key: crypto.createPublicKey({ key: unb64(rkey), format: 'der', type: 'spki' }), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' }, sk));

  let next = startPart;
  let sentBytes = have;
  let failed = null;
  const t0 = Date.now();

  async function worker() {
    while (!failed) {
      const i = next++;
      if (i >= parts) return;
      const off = i * chunk;
      const len = Math.min(chunk, size - off);
      const iv = crypto.randomBytes(16);
      const c = crypto.createCipheriv('aes-256-cbc', sk, iv);
      const fd = fs.openSync(file, 'r');
      const buf = Buffer.allocUnsafe(len);
      fs.readSync(fd, buf, 0, len, off);
      fs.closeSync(fd);
      const ct = Buffer.concat([c.update(buf), c.final()]);
      const body = Buffer.concat([iv, ct]);
      const nonce = nonces[i];
      const signed = `${name}|${body.length}|${md5}|${off}|${nonce}`;
      const sig = b64(crypto.sign('sha256', Buffer.from(signed, 'utf8'), keys.privateKey));

      const u = partBase + '&name=' + encodeURIComponent(name) + '&dev=' + encodeURIComponent(dev) +
        '&off=' + off + '&total=' + size + '&i=' + i + '&parts=' + parts;
      const r = await fetch(u, {
        method: 'POST',
        headers: {
          'X-Md5': md5, 'X-Dev': dev, 'X-Key': wrapped, 'X-Pub': myPub,
          'X-Nonce': nonce, 'X-Sig': sig, 'Content-Type': 'application/octet-stream',
          ...(oid ? { 'X-Oid': oid } : {})
        },
        body
      });
      if (r.status !== 200) { failed = 'HTTP ' + r.status; return; }
      const txt = await r.text();
      if (/"complete"\s*:\s*true/.test(txt) && !/"md5ok"\s*:\s*true/.test(txt)) { failed = 'md5 mismatch'; return; }
      sentBytes += len;
      if (onProgress) onProgress(sentBytes, size);
    }
  }

  const n = Math.min(workers, parts - startPart);
  await Promise.all(Array.from({ length: n }, () => worker()));
  if (failed) throw new Error(failed);
  return { ms: Date.now() - t0, bytes: size, md5, speedMBps: (size / 1048576) / ((Date.now() - t0) / 1000) };
}

module.exports = { upload };

// CLI: node app/uploader.js <baseUrlWithTokenAndPin> <file> [name]
if (require.main === module) {
  const [base, file, name] = process.argv.slice(2);
  upload({ base, file, name: name || path.basename(file), onProgress: (s, t) => process.stdout.write('.') })
    .then(r => { console.log('\n' + JSON.stringify(r)); })
    .catch(e => { console.error('ERR ' + e.message); process.exit(1); });
}
