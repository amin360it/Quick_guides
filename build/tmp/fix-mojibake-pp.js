'use strict';
/*
 fix-mojibake-pp.js — repair the double-decoded characters in
 package-publishing.html.

 The page stored UTF-8 bytes as if they were CP1252, so U+2014 EM DASH had
 become the three characters "â€”". It affected headings, the sidebar, ch-toc
 labels and body prose - 124 lines - and it was invisible to every check
 because "â€”" is valid text.

 Mapping is by the exact sequences present in this file, counted before the
 write, and the script refuses unless the byte delta matches the sum of the
 per-replacement changes and no sequence survives.

   node fix-mojibake-pp.js [--write]
*/
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const file = path.join(ROOT, 'package-publishing.html');
const write = process.argv.includes('--write');
let s = fs.readFileSync(file, 'utf8');
const original = s;

// UTF-8 byte sequence read back as CP1252, then as UTF-8.
const MAP = [
  ['\u00e2\u20ac\u201d', '\u2014'],      // em dash
  ['\u00e2\u20ac\u201c', '\u2013'],      // en dash
  ['\u00e2\u20ac\u00a6', '\u2026'],      // horizontal ellipsis
  ['\u00e2\u2013\u00b8', '\u25b8'],      // black right-pointing small triangle
  ['\u00e2\u2020\u2019', '\u2192'],      // rightwards arrow
  ['\u00c2\u00b7', '\u00b7'],            // middle dot
  ['\u00c3\u2014', '\u00d7']             // multiplication sign
];

let expected = 0;
const counts = [];
for (const [bad, good] of MAP) {
  const n = s.split(bad).length - 1;
  counts.push([bad, good, n]);
  if (!n) continue;
  expected += (Buffer.byteLength(good) - Buffer.byteLength(bad)) * n;
  s = s.split(bad).join(good);
}

for (const [bad, good, n] of counts) {
  const name = Array.from(bad).map((c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase()).join(' ');
  console.log('  ' + name + ' -> U+' + good.codePointAt(0).toString(16).toUpperCase() + '  x' + n);
}

// --- assertions -----------------------------------------------------------
const problems = [];
const delta = Buffer.byteLength(s) - Buffer.byteLength(original);
if (delta !== expected) problems.push('delta ' + delta + ', expected ' + expected);
if (/\u00e2\u20ac|\u00c2\u00b7|\u00c3\u2014/.test(s)) problems.push('a mojibake sequence survived');
// The repair must not change how the page parses: same tag counts.
for (const re of [/<h2[ >]/g, /<h3[ >]/g, /<h4[ >]/g, /<div class="codeWrap"><pre><code>/g, /<\/section>/g]) {
  const a = (original.match(re) || []).length, b = (s.match(re) || []).length;
  if (a !== b) problems.push(re.source + ': ' + a + ' -> ' + b);
}
// Headings must read as characters, not as byte pairs.
const mojiHeadings = [...s.matchAll(/<h[23][^>]*>([^<]*)/g)].filter((m) => /[\u00c2\u00c3\u00e2]/.test(m[1])).length;
if (mojiHeadings) problems.push(mojiHeadings + ' headings still contain mojibake');

console.log('  ' + Buffer.byteLength(original) + ' -> ' + Buffer.byteLength(s) + ' bytes (' + delta + ', expected ' + expected + ')');
if (problems.length) { console.log('PROBLEMS:\n  ' + problems.join('\n  ')); process.exit(1); }

if (!write) { console.log('(dry run)'); process.exit(0); }
const bak = path.join(ROOT, 'build', 'bak', 'mojibake');
fs.mkdirSync(bak, { recursive: true });
fs.writeFileSync(path.join(bak, 'package-publishing.html'), original);
fs.writeFileSync(file, s);
console.log('  wrote package-publishing.html (backup in build/bak/mojibake/)');
