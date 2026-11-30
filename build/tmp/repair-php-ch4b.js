// Repair the corrupted ch4b-when region in php.html from a known-good backup.
// Usage: node repair-php-ch4b.js [--write]
// Guards: exact current/backup region shapes, +1 h3, +1 canonical codeWrap,
// band topics equals h2+h3 afterwards, exact byte delta, backup before write.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const write = process.argv.includes('--write');
const target = path.join(root, 'php.html');
const backupSrc = path.join(root, 'build/bak/counts/php.html');
const startMark = '<p class="topic-desc">Section 4 covered Composer as a consumer';
const endMark = '<h3 id="ch4b-anatomy"';

function region(s) {
  const a = s.indexOf(startMark), b = s.indexOf(endMark, a);
  if (a < 0 || b < 0) throw new Error('region markers not found');
  return s.slice(a, b);
}
const cur = fs.readFileSync(target, 'utf8');
const good = fs.readFileSync(backupSrc, 'utf8');
const curRegion = region(cur), goodRegion = region(good);

const checks = [
  ['current region lost its h3', !/<h3 id="ch4b-when"/.test(curRegion)],
  ['current region lost its codeWrap opener', !/<div class="codeWrap"><pre><code>/.test(curRegion)],
  ['current region has the commented exercise', /ch4b-when--exercise/.test(curRegion)],
  ['backup region has the h3', (goodRegion.match(/<h3 id="ch4b-when"/g) || []).length === 1],
  ['backup region has one codeWrap opener', (goodRegion.match(/<div class="codeWrap"><pre><code>/g) || []).length === 1],
  ['backup region has no commented exercise', !/ch4b-when--exercise/.test(goodRegion)],
];
for (const [name, ok] of checks) console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}`);
if (checks.some(c => !c[1])) { console.error('refusing to write: unexpected region shape'); process.exit(1); }

const after = cur.replace(curRegion, () => goodRegion);
const count = (s, re) => (s.match(re) || []).length;
const band = s => {
  const m = /<span class="am-band-s">(\d+) chapters (?:·|&middot;) (\d+) topics (?:·|&middot;) (\d+) code samples/.exec(s);
  return m && [+m[1], +m[2], +m[3]];
};
const h2 = count(after, /<h2\b[^>]*\bid="/g), h3 = count(after, /<h3\b[^>]*\bid="/g);
const b = band(after);
const delta = Buffer.byteLength(after, 'utf8') - Buffer.byteLength(cur, 'utf8');
const expectedDelta = Buffer.byteLength(goodRegion, 'utf8') - Buffer.byteLength(curRegion, 'utf8');
const final = [
  ['h3 +1', count(after, /<h3\b[^>]*\bid="/g) - count(cur, /<h3\b[^>]*\bid="/g) === 1],
  ['codeWrap +1', count(after, /<div class="codeWrap"><pre><code>/g) - count(cur, /<div class="codeWrap"><pre><code>/g) === 1],
  ['band topics == h2+h3', b && b[1] === h2 + h3, `${b && b[1]} vs ${h2 + h3}`],
  ['byte delta', delta === expectedDelta, `${delta} vs ${expectedDelta}`],
];
for (const [name, ok, info] of final) console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`);
if (final.some(c => !c[1])) { console.error('refusing to write: guard failed'); process.exit(1); }
console.log(`${cur.length} -> ${after.length} chars; h3 ${h3}; codeWrap ${count(after, /<div class="codeWrap"><pre><code>/g)}`);

if (write) {
  const bakDir = path.join(root, 'build/bak/h4');
  fs.mkdirSync(bakDir, { recursive: true });
  const bak = path.join(bakDir, 'php.html.before-' + Date.now());
  fs.writeFileSync(bak, cur);
  fs.writeFileSync(target, after);
  console.log('wrote', target, '| backup', bak);
} else console.log('dry run — pass --write to commit');
