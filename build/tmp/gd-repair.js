'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const dir = path.resolve('build/newguides');

function repair(src) {
  const lines = src.split('\n');
  const out = lines.map((line) => {
    // Single-quoted prose line whose internal apostrophes are unescaped.
    const m = line.match(/^(\s*)'(.*)'(,?\s*\]?,?\s*)$/);
    if (m && !m[2].includes("'") && !line.includes('\\')) {
      // Already fine; only touch lines with internal apostrophes.
    }
    if (m && m[2].includes("'")) {
      const body = m[2].replace(/(?<!\\)'/g, "\\'");
      return m[1] + "'" + body + "'" + m[3];
    }
    return line;
  }).join('\n');
  // Escape unescaped ${ in template literals (shell parameter expansions etc.).
  return out.replace(/(?<!\\)\$\{/g, '\\${');
}

for (const f of fs.readdirSync(dir).filter((x) => /^gd-.*-p\d+\.js$/.test(x)).sort()) {
  const full = path.join(dir, f);
  const src = fs.readFileSync(full, 'utf8').replace(/^\uFEFF/, '');
  const fixed = repair(src);
  try {
    new vm.Script(fixed, { filename: f });
    console.log('REPAIRED ' + f);
    fs.writeFileSync(full, fixed, 'utf8');
  } catch (e) {
    console.log('STILL-ERR ' + f + ' :: ' + String(e.message).split('\n')[0]);
    const ln = Number((String(e.stack).match(new RegExp(f + ':(\\d+)')) || [])[1] || 0);
    if (ln) {
      const l = fixed.split('\n')[ln - 1] || '';
      console.log('   line ' + ln + ': ' + l.slice(0, 180));
    }
  }
}
