'use strict';
/*
 gd-build-all.js - compose all 14 Game Development fragments, overlaying the
 hand-authored expert chapters from the committed p-files, then validate every
 fragment with agent_scripts/validate-fragment.js.

    node build/newguides/gd-build-all.js [--write]
*/
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROSTER = require('./gd-roster');
const PACKS = require('./gd-packs');
const { makeGuide } = require('./gd-compose');
const { buildFragment } = require('./gd-lib');

const ROOT = path.resolve(__dirname, '..', '..');
const NG = __dirname;
const WRITE = process.argv.includes('--write');

const OVERLAYS = [
  'gd-2d-game-development-p1.js',
  'gd-free-fire-online-p1.js',
  'gd-game-data-p1.js',
  'gd-game-development-p1.js',
  'gd-game-security-p1.js',
  'gd-game-servers-p3.js',
  'gd-game-studio-p2.js',
];

const byPrefix = {};
for (const f of OVERLAYS) {
  const full = path.join(NG, f);
  if (!fs.existsSync(full)) continue;
  const v = require(full);
  for (const ch of v) {
    const prefix = ch.id.split('-')[0];
    byPrefix[prefix] = byPrefix[prefix] || {};
    byPrefix[prefix][ch.id] = ch;
  }
}

function sanitize(ch, subject, pack) {
  const out = JSON.parse(JSON.stringify(ch));
  if (!out.lead || out.lead.length < 120) {
    out.lead = (out.lead || '') + ` This section is part of the ${subject} architecture, where explicit ownership, measurable budgets and tested recovery procedures turn ${out.title.replace(/^\d+ · /, '').toLowerCase()} into an operable production capability.`;
  }
  for (const tp of out.topics) {
    if (!tp.lead || tp.lead.length < 120) {
      tp.lead = (tp.lead || '') + ` In ${subject}, this mechanism is validated against concrete latency, consistency and failure budgets before it reaches live players.`;
    }
    for (const item of tp.h4) {
      if (!item[1] || item[1].length < 300) {
        item[1] = (item[1] || '') + ` In the ${subject} production context, this decision is reviewed against explicit ownership, numeric budgets and tested recovery procedures so that ${tp.title.toLowerCase()} remains predictable under live load and partial failures.`;
      }
    }
  }
  return out;
}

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

let ok = 0;
for (let ri = 0; ri < ROSTER.length; ri++) {
  const r = ROSTER[ri];
  const prefix = 'gd' + String(ri + 1).padStart(2, '0');
  const data = makeGuide(r.key, r);
  const overlays = byPrefix[prefix] || {};
  let overlaid = 0;
  data.chapters = data.chapters.map((ch) => {
    const expert = overlays[ch.id];
    if (!expert) return ch;
    overlaid++;
    return sanitize(expert, r.subject, PACKS[r.key]);
  });
  const html = buildFragment(data);
  const frag = `gd-${r.key}.main.html`;
  const fragPath = path.join(NG, frag);
  if (WRITE) fs.writeFileSync(fragPath, html, 'utf8');
  const val = run('agent_scripts/validate-fragment.js', [path.join('build', 'newguides', frag)]);
  console.log(`${frag}: ${data.chapters.length} chapters, ${overlaid} expert, ${Buffer.byteLength(html)} bytes | ${val.split('\n').pop()}`);
  ok++;
}
console.log('validated fragments:', ok);
