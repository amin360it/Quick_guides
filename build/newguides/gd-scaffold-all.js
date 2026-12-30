'use strict';
/*
 gd-scaffold-all.js - scaffold, finalize and check all 14 Game Development guides
 from their already-validated gd-<key>.main.html fragments.
*/
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROSTER = require('./gd-roster');

const ROOT = path.resolve(__dirname, '..', '..');
const NG = __dirname;

function run(script, args) {
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, script), ...args], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0) {
    console.error(`FAIL ${path.basename(script)} ${args.join(' ')}\n${r.stdout || ''}\n${r.stderr || ''}`);
    process.exit(1);
  }
  return r.stdout.trim();
}

for (const entry of ROSTER) {
  const frag = `gd-${entry.key}.main.html`;
  const meta = path.join(NG, `gd-${entry.key}.meta.json`);
  fs.writeFileSync(meta, JSON.stringify({
    key: entry.key,
    file: entry.file,
    subject: entry.subject,
    browserTitle: entry.browserTitle,
    catId: 'game-development',
    catName: 'Game Development',
    description: entry.description,
    template: 'system-design-mastery.html',
  }, null, 2) + '\n');
  console.log('=== ' + entry.file + ' ===');
  if (!fs.existsSync(path.join(ROOT, entry.file))) {
    console.log(run('agent_scripts/scaffold-guide.js', [path.join('build', 'newguides', `gd-${entry.key}.meta.json`)]).split('\n').pop());
  }
  console.log(run('agent_scripts/finalize-guide.js', [entry.file, '--fragment', path.join('build', 'newguides', frag), '--write']).split('\n').pop());
  console.log(run('agent_scripts/check-guide.js', [entry.file]).split('\n').filter((l) => /h1=|band:|OK|PROBLEMS/.test(l)).join('\n'));
}
console.log('ALL 14 GUIDES GENERATED AND CHECKED');
