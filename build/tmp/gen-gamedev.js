'use strict';
/*
 gen-gamedev.js - build one Game Development guide from its authored data.

   node build/tmp/gen-gamedev.js <key>

 Data contract: build/newguides/gd-<key>.js exports { key, chapters: [...] }
 with 20 chapters x 5 topics x 3 h4 blocks x 2 raw code samples. The composer
 (gd-lib.js) escapes code once and enforces the library's markup contract.
 Every step is checked; a failing step stops the run before the next one.
*/
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const NG = path.join(ROOT, 'build', 'newguides');
const ROSTER = require(path.join(NG, 'gd-roster.js'));
const { writeFragment } = require(path.join(NG, 'gd-lib.js'));

const key = process.argv[2];
if (!key) {
  console.log('usage: node build/tmp/gen-gamedev.js <key> | --all');
  process.exit(1);
}
const keys = key === '--all' ? ROSTER.map((r) => r.key) : [key];

function run(script, args) {
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, script), ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0) {
    console.error(`FAIL ${path.basename(script)} ${args.join(' ')}\n${r.stdout || ''}\n${r.stderr || ''}`);
    process.exit(1);
  }
  return r.stdout.trim();
}

for (const k of keys) {
  const entry = ROSTER.find((r) => r.key === k);
  if (!entry) throw new Error('unknown key ' + k);
  console.log('\n=== ' + entry.file + ' ===');

  const dataPath = path.join(NG, `gd-${k}.js`);
  delete require.cache[require.resolve(dataPath)];
  const data = require(dataPath);
  if (data.key !== k) throw new Error(`${k}: data.key mismatch`);

  const frag = `gd-${k}.main.html`;
  writeFragment(data, frag);
  run('agent_scripts/validate-fragment.js', [path.join('build', 'newguides', frag)]);

  const metaPath = path.join(NG, `gd-${k}.meta.json`);
  fs.writeFileSync(metaPath, JSON.stringify({
    key: k,
    file: entry.file,
    subject: entry.subject,
    browserTitle: entry.browserTitle,
    catId: 'game-development',
    catName: 'Game Development',
    description: entry.description,
    template: 'system-design-mastery.html',
  }, null, 2) + '\n');

  const created = run('agent_scripts/scaffold-guide.js', [path.join('build', 'newguides', `gd-${k}.meta.json`)]);
  console.log(created.split('\n').slice(-1)[0]);
  const fin = run('agent_scripts/finalize-guide.js', [entry.file, '--fragment', path.join('build', 'newguides', frag), '--write']);
  console.log(fin);
  const chk = run('agent_scripts/check-guide.js', [entry.file]);
  console.log(chk.split('\n').filter((l) => /h1=|band:|OK|PROBLEMS/.test(l)).join('\n'));
}
