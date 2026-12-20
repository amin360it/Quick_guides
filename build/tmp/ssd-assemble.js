'use strict';
/*
 ssd-assemble.js - concatenate the System Design Mastery fragments in order,
 but only after proving the set is the one that was planned.

   node build/tmp/ssd-assemble.js

 Asserts:
   - all nine fragment files exist;
   - the h2 ids are exactly the 25 planned chapters, in plan order, once each;
   - no h3 id is repeated across fragments;
   - every h3 has at least one h4 before the next heading.

 Writes build/newguides/ssd.main.html on success only.
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.join(ROOT, 'build', 'newguides');
const OUT = path.join(DIR, 'ssd.main.html');

const FILES = [
  'ssd-01.html', 'ssd-02.html', 'ssd-03.html', 'ssd-04.html', 'ssd-05.html',
  'ssd-06.html', 'ssd-07.html', 'ssd-08.html', 'ssd-09.html',
];

const PLAN = [
  'ch0-orientation', 'ch1-what-is-design', 'ch2-scalability', 'ch3-databases',
  'ch4-networking', 'ch5-caching', 'ch6-messaging', 'ch7-url-shortener',
  'ch8-load-balancing', 'ch9-distributed-basics', 'ch10-microservices',
  'ch11-observability', 'ch12-security', 'ch13-reliability', 'ch14-chat',
  'ch15-data-intensive', 'ch16-search-recs', 'ch17-global-scale',
  'ch18-cloud-native', 'ch19-case-studies', 'ch20-interview', 'ch21-capstone',
  'ch22-cheatsheet', 'ch23-practice', 'ch24-glossary',
];

const fail = (msg) => { console.error('REFUSE: ' + msg); process.exit(1); };

for (const f of FILES) if (!fs.existsSync(path.join(DIR, f))) fail('missing fragment ' + f);

const parts = FILES.map((f) => fs.readFileSync(path.join(DIR, f), 'utf8'));
const all = parts.join('\n');

// h2 sequence
const h2 = [...all.matchAll(/<h2 id="([^"]+)"[^>]*data-toc[^>]*>/g)].map((m) => m[1]);
if (h2.length !== PLAN.length) fail(`h2 count ${h2.length} != planned ${PLAN.length}`);
h2.forEach((id, i) => { if (id !== PLAN[i]) fail(`h2 #${i + 1} is ${id}, planned ${PLAN[i]}`); });

// h3 uniqueness
const h3 = [...all.matchAll(/<h3 id="([^"]+)"[^>]*data-toc[^>]*>/g)].map((m) => m[1]);
const seen = new Map();
for (const id of h3) seen.set(id, (seen.get(id) || 0) + 1);
const dup = [...seen.entries()].filter(([, n]) => n > 1);
if (dup.length) fail('duplicate h3 ids: ' + dup.map(([i, n]) => `${i}(${n})`).join(', '));

// every h3 has an h4 before the next h2/h3
const segs = all.split(/(?=<h[23]\b)/);
const noH4 = segs.filter((s) => /^<h3\b/.test(s) && !/<h4[ >]/.test(s)).length;
if (noH4) fail(noH4 + ' h3 headings without an h4');

// code blocks canonical and balanced
const open = (all.match(/<div class="codeWrap"><pre><code>/g) || []).length;
const close = (all.match(/<\/code><\/pre><\/div>/g) || []).length;
if (open !== close) fail(`codeWrap openers ${open} != closers ${close}`);

fs.writeFileSync(OUT, all);
console.log(`wrote ${path.relative(ROOT, OUT)}: ${h2.length} chapters, ${h3.length} topics, ${open} code samples, ${Buffer.byteLength(all)} bytes`);
