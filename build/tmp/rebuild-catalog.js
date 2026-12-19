const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');
const shellPath = 'assets/shell.js';
let s = fs.readFileSync(shellPath, 'utf8');

function decode(t) {
  return t
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '\u2014')
    .replace(/&ndash;/g, '\u2013')
    .replace(/&rsaquo;/g, '\u203A')
    .replace(/&hellip;/g, '\u2026')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

function jsStr(t) {
  return "'" + t.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
}

const ids = [...html.matchAll(/id="cat-([a-z0-9-]+)"/g)].map(m => m[1]);
const cats = [];

for (const id of ids) {
  const at = html.indexOf('id="cat-' + id + '"');
  let next = html.length;
  for (const o of ids) {
    if (o === id) continue;
    const p = html.indexOf('id="cat-' + o + '"');
    if (p > at && p < next) next = p;
  }
  const seg = html.slice(at, next);
  const nameM = seg.match(new RegExp('id="band-h-' + id + '"[^>]*>([^<]+)<'));
  const name = decode(nameM[1].trim());
  const guides = [];
  const re = /<article class="am-card"[^>]*data-file="([^"]+)"[^>]*>[\s\S]*?<span class="am-card-h">\s*<strong>([\s\S]*?)<\/strong>/g;
  let m;
  while ((m = re.exec(seg))) guides.push([m[1], decode(m[2].replace(/<[^>]+>/g, '').trim())]);
  cats.push({ id, name, guides });
}

const total = cats.reduce((n, c) => n + c.guides.length, 0);
const seen = new Set();
for (const c of cats) for (const [f] of c.guides) {
  if (seen.has(f)) throw new Error('duplicate file in index categories: ' + f);
  seen.add(f);
}
console.log('categories', cats.length, 'guides', total, 'unique', seen.size);
if (total !== 159) throw new Error('expected 159 guides, got ' + total);

const eol = s.includes('\r\n') ? '\r\n' : '\n';
let block = 'var GUIDES_CATALOG = [' + eol;
cats.forEach((c, ci) => {
  block += '  { id: ' + jsStr(c.id) + ', name: ' + jsStr(c.name) + ', guides: [' + eol;
  c.guides.forEach((g, gi) => {
    block += '    [' + jsStr(g[0]) + ', ' + jsStr(g[1]) + ']' + (gi < c.guides.length - 1 ? ',' : '') + eol;
  });
  block += '  ] }' + (ci < cats.length - 1 ? ',' : '') + eol;
});
block += '];';

const start = s.indexOf('var GUIDES_CATALOG = [');
const end = s.indexOf('];', start);
if (start < 0 || end < 0) throw new Error('catalog not found');
const oldLen = end + 2 - start;
s = s.slice(0, start) + block + s.slice(end + 2);
fs.writeFileSync(shellPath, s);
console.log('replaced', oldLen, 'bytes with', block.length);
