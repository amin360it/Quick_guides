// Insert tailored h4 blocks under selected h3 sections of a guide.
// Usage: node add-h4-patch.js <guide.html> <edits.js> [--write]
// Edits file: module.exports = [{ id: 'ch6-provider', html: '<h4 ...>...</h4>\n<p>...</p>' }, ...]
// Guards: one real h3 per id, insertion after </h3> (or after its topic-desc),
// h2/h3 id sequence + codeWrap count + band counts unchanged, h4 grows by the
// exact number of blocks inserted, byte delta equals inserted bytes, backup
// written to build/bak/h4/ before any write.
const fs = require('fs');
const path = require('path');

const guide = process.argv[2];
const editsFile = process.argv[3];
const write = process.argv.includes('--write');
if (!guide || !editsFile) {
  console.error('usage: node add-h4-patch.js <guide.html> <edits.js> [--write]');
  process.exit(2);
}
const root = path.resolve(__dirname, '../..');
const file = path.resolve(root, guide);
const edits = require(path.resolve(root, editsFile));
if (!Array.isArray(edits) || !edits.length) throw new Error('edits file must export a non-empty array');

const before = fs.readFileSync(file, 'utf8');
const canon = s => (s.match(/<div class="codeWrap"><pre><code>/g) || []).length;
const h2s = s => (s.match(/<h2\b[^>]*\bid="([^"]+)"/g) || []).map(x => /id="([^"]+)"/.exec(x)[1]);
const h3s = s => (s.match(/<h3\b[^>]*\bid="([^"]+)"/g) || []).map(x => /id="([^"]+)"/.exec(x)[1]);
const h4count = s => (s.match(/<h4\b/g) || []).length;
const band = s => {
  const m = /<h1 class="am-band">[\s\S]*?<span class="am-band-s">(\d+) chapters · (\d+) topics · (\d+) code samples/.exec(s);
  return m ? [m[1], m[2], m[3]] : null;
};

const expectedH4 = edits.reduce((n, e) => n + (e.html.match(/<h4\b/g) || []).length, 0);
const expectedBytes = edits.reduce((n, e) => n + Buffer.byteLength(e.html, 'utf8'), 0);
const seen = new Set();
const spans = [];

for (const e of edits) {
  if (!e || typeof e.id !== 'string' || typeof e.html !== 'string') throw new Error('bad edit: ' + JSON.stringify(e));
  if (seen.has(e.id)) throw new Error('duplicate edit id: ' + e.id);
  seen.add(e.id);
  if (!/<h4\b[^>]*\bid="[^"]+"[^>]*>[^<]+<\/h4>/.test(e.html)) throw new Error('edit ' + e.id + ': malformed h4 block');
  if (/\$\{/.test(e.html)) throw new Error('edit ' + e.id + ': unescaped template interpolation');
  // Match a real h3 element with this id, not text inside a code sample.
  const re = new RegExp('<h3\\b[^>]*\\bid="' + e.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*>[\\s\\S]*?<\\/h3>', 'g');
  const hits = [...before.matchAll(re)];
  if (hits.length !== 1) throw new Error(`edit ${e.id}: expected 1 h3 element, found ${hits.length}`);
  const m = hits[0];
  let at = m.index + m[0].length;
  // Keep topic-desc immediately under the h3: insert after it when present.
  const td = /^<p class="topic-desc">[\s\S]*?<\/p>\s*/.exec(before.slice(at));
  if (td) at += td[0].length;
  spans.push({ id: e.id, at, html: e.html });
}

// Apply back to front so earlier offsets stay valid.
let after = before;
for (const s of spans.slice().sort((a, b) => b.at - a.at)) {
  after = after.slice(0, s.at) + s.html + after.slice(s.at);
}

const delta = Buffer.byteLength(after, 'utf8') - Buffer.byteLength(before, 'utf8');
const checks = [
  ['byte delta', delta === expectedBytes, `${delta} vs ${expectedBytes}`],
  ['h2 ids', JSON.stringify(h2s(after)) === JSON.stringify(h2s(before)), ''],
  ['h3 ids / order', JSON.stringify(h3s(after)) === JSON.stringify(h3s(before)), ''],
  ['codeWrap count', canon(after) === canon(before), `${canon(after)} vs ${canon(before)}`],
  ['band', JSON.stringify(band(after)) === JSON.stringify(band(before)), ''],
  ['h4 growth', h4count(after) - h4count(before) === expectedH4, `${h4count(after) - h4count(before)} vs ${expectedH4}`],
];
let ok = true;
for (const [name, pass, info] of checks) {
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`);
  if (!pass) ok = false;
}
if (!ok) { console.error('refusing to write: guard failed'); process.exit(1); }
console.log(`${before.length} -> ${after.length} chars; h4 ${h4count(before)} -> ${h4count(after)}; ${edits.length} sections`);

if (write) {
  const bakDir = path.join(root, 'build/bak/h4');
  fs.mkdirSync(bakDir, { recursive: true });
  const bak = path.join(bakDir, path.basename(file) + '.before-' + Date.now());
  fs.writeFileSync(bak, before);
  fs.writeFileSync(file, after);
  console.log('wrote', file, '| backup', bak);
} else {
  console.log('dry run — pass --write to commit');
}
