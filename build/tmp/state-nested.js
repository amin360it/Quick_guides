// Quick state probe for the nested TODO plan. Read-only.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');

function counts(file) {
  const s = fs.readFileSync(path.join(root, file), 'utf8');
  const parts = s.split(/<section class="chapter"/).slice(1);
  const rows = parts.map((p, i) => ({
    ch: i + 1,
    h2: (p.match(/<h2\b/g) || []).length,
    h3: (p.match(/<h3\b/g) || []).length,
    h4: (p.match(/<h4\b/g) || []).length,
    code: (p.match(/<div class="codeWrap"><pre><code>/g) || []).length,
  }));
  return { file, chapters: rows.length, h3: rows.reduce((a, r) => a + r.h3, 0),
    h4: rows.reduce((a, r) => a + r.h4, 0), code: rows.reduce((a, r) => a + r.code, 0), rows };
}

const dh = counts('domains-hosting.html');
console.log('domains-hosting:', JSON.stringify({ chapters: dh.chapters, h3: dh.h3, h4: dh.h4, code: dh.code }));
dh.rows.forEach(r => console.log(`  ch${r.ch}: h3=${r.h3} h4=${r.h4} code=${r.code}`));

const fw = ['axum', 'actix-web', 'rocket', 'warp', 'salvo'];
fw.forEach(name => console.log(`rust framework ${name}.html:`, fs.existsSync(path.join(root, `${name}.html`)) ? 'PRESENT' : 'absent'));

const scripts = [
  'agent_scripts/check-guide.js', 'agent_scripts/check-codeesc.js',
  'build/tmp/run-all-guides.js', 'build/tmp/check-links.js',
  'build/tmp/audit-chtoc.js', 'build/tmp/audit-quotes.js',
  'build/tmp/check-modes4.js', 'build/tmp/check-css3.js',
  'build/tmp/contrast.js', 'build/tmp/audit-a11y.js',
  'build/tmp/make-index.js', 'build/tmp/smoke-shell.js',
];
scripts.forEach(s => console.log('script', s, fs.existsSync(path.join(root, s)) ? 'OK' : 'MISSING'));
