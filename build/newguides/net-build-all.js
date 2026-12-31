'use strict';
/*
 net-build-all.js - compose all 14 Networking fragments, then validate each.
   node build/newguides/net-build-all.js [--write]
*/
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROSTER = require('./net-roster');
const { makeGuide } = require('./net-compose');
const { buildFragment } = require('./gd-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const NG = __dirname;
const WRITE = process.argv.includes('--write');

function run(script, args) {
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, script), ...args], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0) {
    const out = ((r.stdout||'') + '\n' + (r.stderr||'')).slice(-2000);
    console.error('FAIL ' + path.basename(script) + ' ' + args.join(' '));
    console.error(out);
    process.exit(1);
  }
  return (r.stdout || '').trim();
}

let ok = 0;
for (let ri = 0; ri < ROSTER.length; ri++) {
  const rGuide = ROSTER[ri];
  const data = makeGuide(rGuide.key, rGuide);
  const html = buildFragment(data);
  const frag = 'net-' + rGuide.key + '.main.html';
  const fragPath = path.join(NG, frag);
  if (WRITE) fs.writeFileSync(fragPath, html, 'utf8');
  const val = run('agent_scripts/validate-fragment.js', [path.join('build', 'newguides', frag)]);
  console.log(frag + ': ' + data.chapters.length + ' chapters, ' + Buffer.byteLength(html) + ' bytes | ' + val.split('\n').pop());
  ok++;
}
console.log('validated fragments: ' + ok);
