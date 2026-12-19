// Document viewer for the Windows app: turns a received file into something we can show.
// PDF is shown by Chromium's own viewer; DOCX/XLSX/PPTX are rendered to HTML here (no external tools).
'use strict';
const fs = require('fs');
const path = require('path');

async function toHtml(file) {
  const ext = path.extname(file).toLowerCase();
  const name = path.basename(file);
  if (ext === '.pdf') return { kind: 'pdf', name };
  if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp'].includes(ext)) {
    const b64 = fs.readFileSync(file).toString('base64');
    const mime = ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/' + ext.slice(1);
    return { kind: 'html', name, html: `<div class="imgwrap"><img src="data:${mime};base64,${b64}"></div>` };
  }
  if (ext === '.docx') {
    const mammoth = require('mammoth');
    const r = await mammoth.convertToHtml({ path: file });
    return { kind: 'html', name, html: `<div class="doc">${r.value || '<p class="dim">الملف فاضي</p>'}</div>` };
  }
  if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
    const XLSX = require('xlsx');
    const wb = XLSX.readFile(file);
    const parts = [];
    wb.SheetNames.slice(0, 8).forEach(sn => {
      let html = XLSX.utils.sheet_to_html(wb.Sheets[sn], { id: 'sheet' });
      const m = html.match(/<table[\s\S]*<\/table>/i);
      if (m) html = m[0];
      parts.push(`<h3 class="sheetname">${sn}</h3><div class="sheet">${html}</div>`);
    });
    return { kind: 'html', name, html: parts.join('') || '<p class="dim">مفيش صفحات</p>' };
  }
  if (ext === '.pptx') {
    const JSZip = require('jszip');
    const zip = await JSZip.loadAsync(fs.readFileSync(file));
    const slides = Object.keys(zip.files)
      .filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => parseInt(a.match(/(\d+)/)[1]) - parseInt(b.match(/(\d+)/)[1]));
    const out = [];
    for (const s of slides) {
      const xml = await zip.file(s).async('string');
      const texts = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(m => m[1]
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'));
      // الصور اللي على الشريحة (من علاقات الشريحة)
      let imgs = '';
      const relPath = s.replace('slides/', 'slides/_rels/') + '.rels';
      if (zip.file(relPath)) {
        const rels = await zip.file(relPath).async('string');
        for (const m of rels.matchAll(/Target="\.\.\/media\/([^"]+)"/g)) {
          const media = zip.file('ppt/media/' + m[1]);
          if (!media) continue;
          const ext = m[1].split('.').pop().toLowerCase();
          const mime = ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg'
            : ext === 'gif' ? 'image/gif' : null;
          if (!mime) continue;
          const b64 = Buffer.from(await media.async('nodebuffer')).toString('base64');
          imgs += `<img src="data:${mime};base64,${b64}">`;
        }
      }
      out.push(`<div class="slide"><div class="snum">شريحة ${out.length + 1}</div>${imgs}${texts.length ? texts.map(t => `<p>${t}</p>`).join('') : '<p class="dim">شريحة من غير نص</p>'}</div>`);
    }
    const note = '<p class="dim pptnote">عرض مبسط — النصوص والصور بس، الشكل النهائي ممكن يختلف</p>';
    return { kind: 'html', name, html: note + (out.join('') || '<p class="dim">مفيش شرائح</p>') };
  }
  // anything else: show it as plain text if it looks like text
  try {
    const buf = fs.readFileSync(file);
    const txt = buf.toString('utf8');
    const bad = (txt.match(/\uFFFD/g) || []).length;
    if (bad < txt.length * 0.02) {
      return { kind: 'html', name, html: `<pre class="txt">${txt.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</pre>` };
    }
  } catch (e) { }
  return { kind: 'none', name };
}

module.exports = { toHtml };
