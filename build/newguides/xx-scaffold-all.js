'use strict';
/*
 xx-scaffold-all.js - register metadata, scaffold and finalize all 16 new guides.
   node build/newguides/xx-scaffold-all.js
*/
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROSTER = require('./xx-roster');

const ROOT = path.resolve(__dirname, '..', '..');
const META = path.join(ROOT, 'agent_scripts', 'guides-meta.js');

function run(cmd, args) {
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, cmd), ...args], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  const out = ((r.stdout || '') + (r.stderr || '')).trim();
  if (r.status !== 0) {
    console.error('FAIL ' + cmd + ' ' + args.join(' '));
    console.error(out.slice(-2000));
    process.exit(r.status || 1);
  }
  return out;
}

// 1. register metadata (idempotent)
let src = fs.readFileSync(META, 'utf8');
for (const g of ROSTER) {
  const re = new RegExp("  '" + g.file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "': \\{[\\s\\S]*?\\n  \\},\\r?\\n?");
  const block = "  '" + g.file + "': {\n" +
    '    browserTitle: ' + JSON.stringify(g.browserTitle) + ',\n' +
    '    subject: ' + JSON.stringify(g.subject) + ',\n' +
    '    catId: ' + JSON.stringify(g.catId) + ',\n' +
    '    catName: ' + JSON.stringify(g.catName) + ',\n' +
    '    description:\n      ' + JSON.stringify(g.description) + ',\n' +
    '  },\n';
  if (re.test(src)) src = src.replace(re, block);
  else {
    const end = src.lastIndexOf('};');
    src = src.slice(0, end) + block + src.slice(end);
  }
}
fs.writeFileSync(META, src, 'utf8');
console.log('metadata registered:', ROSTER.length);

// 2. scaffold + finalize each guide
for (const g of ROSTER) {
  if (!fs.existsSync(path.join(ROOT, g.file))) {
    const tmp = path.join(ROOT, 'build', 'tmp', 'meta-' + g.key + '.json');
    fs.writeFileSync(tmp, JSON.stringify({
      key: g.key, file: g.file, subject: g.subject, browserTitle: g.browserTitle,
      catId: g.catId, catName: g.catName, description: g.description,
      template: 'nodejs.html',
    }, null, 2), 'utf8');
    run('agent_scripts/scaffold-guide.js', [tmp]);
  }
  const frag = path.join('build', 'newguides', 'xx-' + g.key + '.main.html');
  const out = run('agent_scripts/finalize-guide.js', [g.file, '--fragment', frag, '--write']);
  console.log(out.split('\n').pop());
}
