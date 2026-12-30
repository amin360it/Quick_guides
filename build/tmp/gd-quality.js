'use strict';
const fs = require('fs');
const path = require('path');
const R = require('../newguides/gd-roster');
const root = path.resolve(__dirname, '..', '..');
let bad = 0;
for (const r of R) {
  const s = fs.readFileSync(path.join(root, r.file), 'utf8');
  const bodies = [...s.matchAll(/<div class="codeWrap"><pre><code[^>]*>([\s\S]*?)<\/code><\/pre><\/div>/g)].map((m) => m[1]);
  const uniq = new Set(bodies).size;
  const h4 = [...s.matchAll(/<h4>([\s\S]*?)<\/h4>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  const prose = [...s.matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .filter((m) => !m[1].startsWith('<strong>'))
    .map((m) => m[1].replace(/<[^>]+>/g, ''));
  const shortProse = prose.filter((x) => x.length < 300).length;
  const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  const ok = bodies.length === 200 && uniq === 200 && h4.length === 300 && cjk === 0 && shortProse === 0;
  if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${r.file.padEnd(28)} code=${bodies.length}/${uniq} h4=${h4.length} shortProse=${shortProse} cjk=${cjk}`);
}
console.log('failed:', bad);
