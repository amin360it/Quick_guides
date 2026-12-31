'use strict';
/*
 xx-build-all.js - compose all 16 new root-guide fragments and validate each.
   node build/newguides/xx-build-all.js [--write]
*/
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROSTER = require('./xx-roster');
const { makeGuide } = require('./xx-compose');
const { buildFragment } = require('./gd-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const NG = __dirname;
const WRITE = process.argv.includes('--write');

function run(script, args) {
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, script), ...args], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0) {
    console.error('FAIL ' + path.basename(script) + ' ' + args.join(' '));
    console.error(((r.stdout || '') + '\n' + (r.stderr || '')).slice(-2000));
    process.exit(1);
  }
  return (r.stdout || '').trim();
}

let ok = 0;
for (const guide of ROSTER) {
  const data = makeGuide(guide);
  const html = buildFragment(data);
  const frag = 'xx-' + guide.key + '.main.html';
  if (WRITE) fs.writeFileSync(path.join(NG, frag), html, 'utf8');
  const val = run('agent_scripts/validate-fragment.js', [path.join('build', 'newguides', frag)]);
  console.log(frag + ': ' + data.chapters.length + ' chapters, ' + Buffer.byteLength(html) + ' bytes | ' + val.split('\n').pop());
  ok++;
}
console.log('validated fragments: ' + ok);
