'use strict';
const path = require('path');
const NG = path.join(__dirname, '..', 'newguides');

const OUTLINE = [
  'Orientation and Discipline Map',
  'Genres, Loops and Player Motivation',
  'Engines, Runtimes and Language Choice',
  'The Production Pipeline',
  'Gameplay Systems and State',
  'Content, Tools and Data Formats',
  'Rendering Foundations',
  'Audio, Input and Feel',
  'Single-Player Architecture',
  'Client-Side Networking Foundations',
  'Dedicated Server Foundations',
  'Matchmaking and Sessions',
  'Persistence and Player Data',
  'Security and Anti-Cheat Basics',
  'Offline, Hybrid and Cross-Platform Delivery',
  'Performance, Profiling and Budgets',
  'Testing, Telemetry and Quality',
  'Build, CI and Release Engineering',
  'Live Operations and Economy',
  'Studio Teams and Career Paths',
];

const files = process.argv.slice(2);
let data;
if (files.length) {
  const chapters = [];
  for (const f of files) {
    const m = require(path.resolve(f));
    if (Array.isArray(m)) chapters.push(...m);
    else chapters.push(...m.chapters);
  }
  data = { key: 'game-development', chapters };
} else {
  data = require(path.join(NG, 'gd-game-development.js'));
}

const problems = [];
const warnings = [];
const ids = new Set();
const codeMap = new Map();
const normCodeMap = new Map();
const proseMap = new Map();
const h4Titles = new Map();
let proseCount = 0, codeCount = 0, h4Count = 0, topicCount = 0;
let minP = 1e9, maxP = 0, sumP = 0;
let minL = 1e9, maxL = 0;

data.chapters.forEach((ch, ci) => {
  const cn = ci + 1;
  if (ch.id !== `gd01-c${cn}`) problems.push(`chapter index ${ci}: id ${ch.id} != gd01-c${cn}`);
  if (ids.has(ch.id)) problems.push(`dup id ${ch.id}`);
  ids.add(ch.id);
  const expTitle = `${cn} · ${OUTLINE[cn - 1]}`;
  if (ch.title !== expTitle) problems.push(`${ch.id}: title "${ch.title}" != "${expTitle}"`);
  if (!ch.lead || ch.lead.length < 180 || ch.lead.length > 250)
    warnings.push(`${ch.id}: chapter lead len ${ch.lead ? ch.lead.length : 0} (target 180-250)`);
  checkProseText(ch.lead || '', `${ch.id} lead`);

  if (!Array.isArray(ch.topics) || ch.topics.length !== 5)
    problems.push(`${ch.id}: expected 5 topics, got ${ch.topics ? ch.topics.length : 0}`);

  (ch.topics || []).forEach((tp, ti) => {
    const tn = ci * 5 + ti + 1;
    const tnum = `${cn}.${ti + 1}`;
    topicCount++;
    if (tp.id !== `gd01-t${tn}`) problems.push(`${tp.id}: expected id gd01-t${tn}`);
    if (ids.has(tp.id)) problems.push(`dup id ${tp.id}`);
    ids.add(tp.id);
    if (!tp.title || !tp.title.startsWith(tnum + ' '))
      problems.push(`${tp.id}: h3 title "${tp.title}" must start with "${tnum} "`);
    if (/[<>]/.test(tp.title)) problems.push(`${tp.id}: title has angle bracket`);
    if (!tp.lead || tp.lead.length < 170 || tp.lead.length > 220)
      warnings.push(`${tp.id}: topic lead len ${tp.lead ? tp.lead.length : 0} (target 170-220)`);
    checkProseText(tp.lead || '', `${tp.id} lead`);

    if (!Array.isArray(tp.h4) || tp.h4.length !== 3)
      problems.push(`${tp.id}: expected exactly 3 h4 blocks`);
    const seenLocal = new Set();
    (tp.h4 || []).forEach(([heading, prose], hi) => {
      h4Count++;
      if (!heading || /<[a-z/]/i.test(heading) || heading.includes('&'))
        problems.push(`${tp.id} h4[${hi}]: bad heading ${JSON.stringify(heading)}`);
      if (seenLocal.has(heading)) problems.push(`${tp.id}: duplicate h4 heading ${heading}`);
      seenLocal.add(heading);
      if (h4Titles.has(heading)) warnings.push(`${tp.id}: h4 heading reused from ${h4Titles.get(heading)}: ${heading}`);
      h4Titles.set(heading, tp.id);

      const L = (prose || '').length;
      proseCount++;
      sumP += L;
      if (L < minP) minP = L;
      if (L > maxP) maxP = L;
      if (L < 300) problems.push(`${tp.id} h4[${hi}] "${heading}": prose ${L} < 300 (HARD)`);
      else if (L < 380 || L > 520) problems.push(`${tp.id} h4[${hi}] "${heading}": prose ${L} outside target 380-520`);
      if (proseMap.has(prose)) problems.push(`${tp.id} h4[${hi}]: exact duplicate prose from ${proseMap.get(prose)}`);
      proseMap.set(prose, tp.id);
      checkProseText(prose || '', `${tp.id} h4[${hi}]`);
    });

    if (!Array.isArray(tp.code) || tp.code.length !== 2)
      problems.push(`${tp.id}: expected 2 code samples`);
    (tp.code || []).forEach(([lang, raw], ci2) => {
      codeCount++;
      if (!lang || typeof lang !== 'string') problems.push(`${tp.id} code[${ci2}]: missing lang`);
      if (!raw || raw.trim().length < 40) problems.push(`${tp.id} code[${ci2}]: code too short`);
      if (/\/\/|#/.test(raw)) { /* fine */ }
      if (/&amp;|&lt;|&gt;|&quot;|&nbsp;/.test(raw))
        problems.push(`${tp.id} code[${ci2}]: raw code contains HTML entity (will double-escape)`);
      if (/<\/code>|<span class=/i.test(raw))
        problems.push(`${tp.id} code[${ci2}]: raw code contains closer or span`);
      if (/undefined|\[object Object\]/.test(raw))
        problems.push(`${tp.id} code[${ci2}]: suspicious 'undefined' or '[object Object]' (template literal leak?)`);
      const lines = raw.split('\n').filter((l) => l.trim().length > 0).length;
      if (lines < 12 || lines > 34)
        warnings.push(`${tp.id} code[${ci2}] (${lang}): non-blank line count ${lines} (target 12-30)`);
      if (codeMap.has(raw)) problems.push(`${tp.id} code[${ci2}]: exact duplicate code from ${codeMap.get(raw)}`);
      codeMap.set(raw, `${tp.id}[${ci2}]`);
      const norm = raw.replace(/#.*$/gm, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').trim();
      if (normCodeMap.has(norm) && norm.length > 60)
        problems.push(`${tp.id} code[${ci2}]: near-exact normalized duplicate code from ${normCodeMap.get(norm)}`);
      normCodeMap.set(norm, `${tp.id}[${ci2}]`);
    });
  });
});

function checkProseText(s, where) {
  const stripped = s.replace(/<\/?code>/g, '');
  if (stripped.includes('<') || stripped.includes('>')) {
    const m = stripped.match(/.{0,20}[<>].{0,20}/);
    problems.push(`${where}: raw < or > outside <code> tags: ${m && m[0]}`);
  }
  const badAmp = s.replace(/&(amp|lt|gt);/g, '').includes('&');
  if (badAmp) problems.push(`${where}: bare & in prose (escape as &amp;)`);
  if (/&amp;(amp|lt|gt|quot|middot|nbsp|mdash);/.test(s)) problems.push(`${where}: double-escaped entity`);
}

console.log(`Loaded ${data.chapters.length} chapters, ${topicCount} topics, ${h4Count} h4 blocks, ${codeCount} code samples.`);
console.log(`Prose len: min=${minP} max=${maxP} mean=${(sumP / Math.max(1, proseCount)).toFixed(1)}`);
console.log(`Problems (${problems.length}):`);
problems.slice(0, 80).forEach((p) => console.log('  P: ' + p));
if (problems.length > 80) console.log(`  ... and ${problems.length - 80} more problems`);
console.log(`Warnings (${warnings.length}):`);
warnings.slice(0, 40).forEach((w) => console.log('  W: ' + w));
if (warnings.length > 40) console.log(`  ... and ${warnings.length - 40} more warnings`);
process.exit(problems.length ? 1 : 0);
