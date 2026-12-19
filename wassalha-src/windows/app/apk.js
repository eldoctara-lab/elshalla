// Read package name / version straight out of an .apk's binary AndroidManifest.xml.
// Only what we need: the string pool and the <manifest> element's attributes.
'use strict';

function u16(b, o) { return b.readUInt16LE(o); }
function u32(b, o) { return b.readUInt32LE(o); }

function readStringPool(buf, off) {
  const headerSize = u16(buf, off + 2);
  const size = u32(buf, off + 4);
  const count = u32(buf, off + 8);
  const flags = u32(buf, off + 16);
  const stringsStart = u32(buf, off + 20);
  const utf8 = (flags & 0x100) !== 0;
  const base = off + stringsStart;
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const so = base + u32(buf, off + headerSize + i * 4);
    try {
      if (utf8) {
        let p = so;
        let n = buf[p++]; if (n & 0x80) p++;          // utf16 length (skipped)
        let len = buf[p++]; if (len & 0x80) len = ((len & 0x7f) << 8) | buf[p++];
        out[i] = buf.toString('utf8', p, p + len);
      } else {
        let p = so;
        let len = u16(buf, p); p += 2; if (len & 0x8000) { len = ((len & 0x7fff) << 16) | u16(buf, p); p += 2; }
        out[i] = buf.toString('utf16le', p, p + len * 2);
      }
    } catch (e) { out[i] = ''; }
  }
  return { strings: out, size };
}

function readApkManifest(buf) {
  if (!buf || buf.length < 16 || u16(buf, 0) !== 0x0003) return null;
  let off = u16(buf, 2);              // header size of the whole document
  let pool = null;
  while (off + 8 <= buf.length) {
    const type = u16(buf, off);
    const hsize = u16(buf, off + 2);
    const size = u32(buf, off + 4);
    if (size < 8) break;
    if (type === 0x0001 && !pool) pool = readStringPool(buf, off);
    if (type === 0x0102 && pool) {           // start element
      const nameIdx = u32(buf, off + 20);
      const name = pool.strings[nameIdx];
      const attrStart = u16(buf, off + 24);
      const attrCount = u16(buf, off + 28);
      if (name === 'manifest') {
        const res = { pkg: '', versionName: '', versionCode: 0 };
        const a0 = off + 16 + attrStart;
        for (let i = 0; i < attrCount; i++) {
          const a = a0 + i * 20;
          const an = pool.strings[u32(buf, a + 4)];
          const dtype = buf[a + 15];
          const data = u32(buf, a + 16);
          const val = dtype === 0x03 ? pool.strings[data] : String(data);
          if (an === 'package') res.pkg = val;
          else if (an === 'versionName') res.versionName = val;
          else if (an === 'versionCode') res.versionCode = parseInt(val, 10) || 0;
        }
        return res;
      }
    }
    off += size;
  }
  return null;
}

module.exports = { readApkManifest };
