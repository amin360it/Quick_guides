'use strict';
/*
 make-llms.js - generate llms.txt, the machine-readable map of the library for
 LLM crawlers and agents, from the same catalog the site uses.

   node build/tmp/make-llms.js

 Source of truth:
   - the guide list and category order come from GUIDES_CATALOG in assets/shell.js;
   - each guide's one-line description comes from its card in index.html.
 Nothing is hand-typed, so the map cannot drift from the site.
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SITE = 'https://amin360it.github.io/quick-guides';

// ---- catalog ----
const shell = fs.readFileSync(path.join(ROOT, 'assets', 'shell.js'), 'utf8');
const ci = shell.indexOf('GUIDES_CATALOG =');
const cj = shell.indexOf('];', ci);
if (ci < 0 || cj < 0) throw new Error('GUIDES_CATALOG not found');
const CATALOG = eval(shell.slice(ci + 'GUIDES_CATALOG ='.length, cj + 1));

// ---- card descriptions from index.html ----
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const desc = {};
for (const chunk of index.split('<article class="am-card"').slice(1)) {
  const file = (chunk.match(/data-file="([^"]+)"/) || [])[1];
  const p = (chunk.match(/<span class="am-card-p">([\s\S]*?)<\/span>/) || [])[1];
  if (file && p) desc[file] = decode(p.trim());
}

function decode(t) {
  const map = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", middot: '·', mdash: '—', ndash: '–', rsaquo: '›', nbsp: ' ' };
  return t.replace(/&([a-z#0-9]+);/gi, (m, k) => map[k] || m);
}

// ---- totals ----
let chapters = 0, topics = 0, code = 0;
for (const s of fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !/^(index|topics|search|favorites|test)\.html$/.test(f))) {
  const t = fs.readFileSync(path.join(ROOT, s), 'utf8');
  const main = t.slice(t.indexOf('<main id='), t.lastIndexOf('</main>'));
  chapters += (main.match(/<h2[^>]*data-toc/g) || []).length;
  topics += (main.match(/<h[23][^>]*data-toc/g) || []).length;
  code += (main.match(/<div class="codeWrap"><pre><code>/g) || []).length;
}
const guides = CATALOG.reduce((a, g) => a + g.guides.length, 0);

// ---- render ----
const out = [];
out.push('# Amin360iT Quick Guides');
out.push('');
out.push(
  `> A static, zero-dependency library of ${guides} software engineering guides - ${chapters.toLocaleString('en-US')} chapters, ` +
  `${topics.toLocaleString('en-US')} topics and ${code.toLocaleString('en-US')} code samples - covering programming languages, frameworks, ` +
  'databases, payment gateways, system design, AI tooling and web fundamentals. Every page is plain HTML that works offline, and every ' +
  'chapter link resolves to a real anchor.'
);
out.push('');
out.push('Start here:');
out.push('');
out.push(`- [Library home](${SITE}/index.html): every guide grouped by category`);
out.push(`- [Topic index](${SITE}/topics.html): all chapters and subsections in one searchable tree`);
out.push('');
for (const g of CATALOG) {
  out.push('## ' + g.name);
  out.push('');
  for (const [file, label] of g.guides) {
    const d = desc[file];
    out.push(`- [${label}](${SITE}/${file})${d ? ': ' + d : ''}`);
  }
  out.push('');
}
out.push('## Notes for crawlers and agents');
out.push('');
out.push('- Everything here is public documentation; robots.txt allows every crawler.');
out.push('- Reading order is free: each guide is self-contained, with a sidebar table of contents and per-chapter contents.');
out.push('- Code samples are illustrative and escaped in the HTML; the rendered page is the source of truth.');
out.push('');

const text = out.join('\n');
fs.writeFileSync(path.join(ROOT, 'llms.txt'), text, 'utf8');
console.log(`llms.txt: ${guides} guides, ${chapters} chapters, ${topics} topics, ${code} code samples, ${Buffer.byteLength(text)} bytes`);
