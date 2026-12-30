'use strict';
/*
 wire-gamedev.js - wire the Game Development category into index.html,
 topics.html and assets/shell.js from gd-roster.js (the single source of truth).

   node build/tmp/wire-gamedev.js [--write]

 Idempotent: already-wired entries are detected and skipped. Every insertion
 asserts its anchor was found exactly once before any write.
*/
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const WRITE = process.argv.includes('--write');
const ROSTER = require(path.join(ROOT, 'build', 'newguides', 'gd-roster.js'));
const CAT = 'game-development';
const CAT_NAME = 'Game Development';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function once(s, re, label) {
  const m = s.match(re);
  if (!m || m.length !== 1) throw new Error(`${label}: expected exactly 1 match, got ${m ? m.length : 0}`);
  return m[0];
}

const changes = [];
function replace(s, re, to, label) {
  const found = [...s.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))];
  if (found.length !== 1) throw new Error(`${label}: expected exactly 1 match, got ${found.length}`);
  const out = s.replace(re, typeof to === 'function' ? to : () => to);
  if (out !== s) changes.push(label);
  return out;
}

// ---------- index.html ----------
let idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!idx.includes(`id="cat-${CAT}"`)) {
  const tile =
`      <a class="am-tile" href="#cat-${CAT}" style="--cat-hue:44">
              <span class="am-tile-ic"><svg class="am-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12h4l2-5 3 10 2-5h1"/><rect x="2" y="5" width="20" height="14" rx="3"/></svg></span>
              <span class="am-tile-b">
                <span class="am-tile-h">${CAT_NAME}</span>
                <span class="am-tile-n">${ROSTER.length} guides &middot; 1,680 topics</span>
              </span>
              <span class="am-tile-arrow" aria-hidden="true">&rsaquo;</span>
            </a>`;
  idx = replace(idx, /(<a class="am-tile" href="#cat-ai"[\s\S]*?<\/a>\s*)/, (w) => w + tile + '\n', 'index tile');

  const chip = `    <button class="am-chip" data-filter="${CAT}" aria-pressed="false">${CAT_NAME}<span class="am-chip-n">${ROSTER.length}</span></button>`;
  idx = replace(idx, /(<button class="am-chip" data-filter="ai"[\s\S]*?<\/button>\s*)/, (w) => w + chip + '\n', 'index chip');

  const drawer = `    <button class="am-drawer-a" data-jump-cat="${CAT}">${CAT_NAME}</button>`;
  idx = replace(idx, /(<button class="am-drawer-a" data-jump-cat="ai">AI &amp; ML<\/button>\s*)/, (w) => w + drawer + '\n', 'index drawer');

  const cards = ROSTER.map((r) => `      <article class="am-card" data-cat="${CAT}" data-file="${r.file}" style="--cat-hue:${r.hue}">
        <a class="am-card-top" href="${r.file}">
          <span class="am-card-ic">${esc(r.subject.charAt(0))}</span>
          <span class="am-card-body">
            <span class="am-card-h"><strong>${esc(r.subject)}</strong></span>
            <span class="am-card-p">${esc(r.card)}</span>
          </span>
        </a>
        <span class="am-card-f"><span>120 topics</span><span class="am-go">Open guide &rsaquo;</span></span>
      </article>`).join('\n');
  const bandEnd = /(<section class="am-band" id="cat-ai"[\s\S]*?)(?=\s*<\/div>\s*<\/section>\s*<\/div>\s*<section class="am-cta")/;
  // Insert a sibling band immediately after the AI band's closing </section>.
  const aiStart = idx.indexOf('<section class="am-band" id="cat-ai"');
  if (aiStart < 0) throw new Error('index: AI band not found');
  const cta = idx.indexOf('<section class="am-cta', aiStart);
  if (cta < 0) throw new Error('index: CTA section not found');
  const between = idx.slice(aiStart, cta);
  const closes = [...between.matchAll(/<\/section>/g)];
  if (closes.length < 1) throw new Error('index: AI band has no closing section');
  const insertAt = aiStart + closes[0].index + closes[0][0].length;
  const band = `\n\n  <section class="am-band" id="cat-${CAT}" data-cat="${CAT}" aria-labelledby="band-h-${CAT}">
    <div class="am-band-head reveal">
      <h2 class="am-h2" id="band-h-${CAT}">${CAT_NAME}</h2>
      <p class="am-band-p">2D and 3D craft, single-player and multiplayer netcode, global server fleets, data, security and studio production.</p>
    </div>
    <div class="am-cards">
${cards}
    </div>
  </section>`;
  idx = idx.slice(0, insertAt) + band + idx.slice(insertAt);
  changes.push('index band');
}

// ---------- topics.html ----------
let topics = fs.readFileSync(path.join(ROOT, 'topics.html'), 'utf8');
if (!topics.includes(`data-cat="${CAT}"`)) {
  const drawer = `    <button class="am-drawer-a" data-jump-cat="${CAT}">${CAT_NAME}</button>`;
  topics = replace(topics, /(<button class="am-drawer-a" data-jump-cat="ai">AI &amp; ML<\/button>\s*)/, (w) => w + drawer + '\n', 'topics drawer');
  const pill = `    <button class="am-pill" data-cat="${CAT}" aria-pressed="false">${CAT_NAME}</button>`;
  topics = replace(topics, /(<button class="am-pill" data-cat="ai" aria-pressed="false">AI &amp; ML<\/button>\s*)/, (w) => w + pill + '\n', 'topics pill');
}

// ---------- assets/shell.js ----------
let shell = fs.readFileSync(path.join(ROOT, 'assets', 'shell.js'), 'utf8');
const nl = shell.includes('\r\n') ? '\r\n' : '\n';
const ln = (t) => t.replace(/\r?\n/g, nl);
if (!shell.includes(`id: '${CAT}'`)) {
  const group = ln(`  { id: '${CAT}', name: '${CAT_NAME}', guides: [\n` +
    ROSTER.map((r) => `    ['${r.file}', ${JSON.stringify(r.subject)}],`).join('\n') +
    `\n  ] },\n`);
  const ci = shell.indexOf('GUIDES_CATALOG =');
  const cj = shell.indexOf('\n];', ci);
  if (ci < 0 || cj < 0) throw new Error('shell: GUIDES_CATALOG not found');
  shell = shell.slice(0, cj) + ',' + nl + group.replace(new RegExp(nl + '$'), '') + shell.slice(cj);
  changes.push('shell catalog');
}
if (!shell.includes(`"${ROSTER[0].file}":`)) {
  const icons = ln(ROSTER.map((r) => `  "${r.file}": ${JSON.stringify('<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + r.icon + '</g>')},`).join('\n') + '\n');
  shell = replace(shell, /(var GUIDE_ICONS = \{\r?\n)/, (w) => w + icons, 'shell guide icons');
}
if (!shell.includes(`"${CAT}":`)) {
  const catIcon = ln(`  "${CAT}": "<path d=\\"M6 12h4l2-5 3 10 2-5h1\\"/><rect x=\\"2\\" y=\\"5\\" width=\\"20\\" height=\\"14\\" rx=\\"3\\"/>",\n`);
  shell = replace(shell, /(var CAT_ICONS = \{\r?\n)/, (w) => w + catIcon, 'shell cat icon');
}

console.log('changes:', changes.length ? changes.join(', ') : 'none (already wired)');
if (WRITE) {
  fs.writeFileSync(path.join(ROOT, 'index.html'), idx);
  fs.writeFileSync(path.join(ROOT, 'topics.html'), topics);
  fs.writeFileSync(path.join(ROOT, 'assets', 'shell.js'), shell);
  console.log('written');
} else {
  console.log('dry run');
}
