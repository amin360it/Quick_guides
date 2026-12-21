'use strict';
/*
 fix-haspart.js - fill an empty TechArticle.hasPart from a guide's own chapters.

   node build/tmp/fix-haspart.js          (dry run)
   node build/tmp/fix-haspart.js --write

 Why: hasPart is what tells a search engine that the h2 chapters are parts of
 this article, with real anchor URLs. 71 guides shipped with hasPart: [].

 Guards, because this rewrites a shipped head:
   - only pages with exactly one JSON-LD script and a TechArticle node;
   - only when hasPart is absent or empty (never overwrites existing entries);
   - entries are built from <h2 data-toc> in <main>, order-independent attributes;
   - the graph's node types must be identical before and after;
   - the replacement must grow the script body (a shrink is refused).
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const WRITE = process.argv.includes('--write');
const SKIP = new Set(['index.html', 'topics.html', 'search.html', 'favorites.html', 'test.html']);
const files = fs.readdirSync(ROOT).filter((f) => /\.html$/.test(f) && !SKIP.has(f) && !/\.bak$/.test(f)).sort();

const decode = (t) => t.replace(/&([a-z#0-9]+);/gi, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", middot: '·', mdash: '—', ndash: '–', rsaquo: '›', nbsp: ' ' }[k] || m));
const text = (h) => decode(h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

let changed = 0, skipped = 0, entries = 0, bytes = 0;
const done = [];

for (const f of files) {
  const file = path.join(ROOT, f);
  const s = fs.readFileSync(file, 'utf8');
  const scripts = (s.match(/<script type="application\/ld\+json">/g) || []).length;
  if (scripts !== 1) { skipped++; continue; }
  const m = s.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  let o;
  try { o = JSON.parse(m[1]); } catch (e) { console.log('SKIP unparsable: ' + f); skipped++; continue; }
  const graph = o['@graph'] || [];
  const art = graph.find((n) => n['@type'] === 'TechArticle');
  if (!art || (Array.isArray(art.hasPart) && art.hasPart.length)) { skipped++; continue; }

  const canonical = (s.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canonical) { console.log('SKIP no canonical: ' + f); skipped++; continue; }

  const main = s.slice(s.indexOf('<main'), s.lastIndexOf('</main>'));
  const parts = [];
  for (const h of main.matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g)) {
    if (!/\bdata-toc(?=[\s>])/.test(h[1] + ' ')) continue;
    const id = (h[1].match(/\bid="([^"]+)"/) || [])[1];
    if (!id) continue;
    parts.push({ '@type': 'WebPageElement', name: text(h[2]), url: canonical + '#' + id });
  }
  if (!parts.length) { console.log('SKIP no h2 chapters: ' + f); skipped++; continue; }

  art.hasPart = parts;
  const json = JSON.stringify(o);
  const before = m[1].length;
  const types = graph.map((n) => n['@type']).join(',');
  const after = JSON.parse(json)['@graph'].map((n) => n['@type']).join(',');
  if (types !== after) throw new Error(f + ': graph node types changed');
  if (json.length <= before) throw new Error(f + ': replacement does not grow (' + before + ' -> ' + json.length + ')');

  if (WRITE) {
    fs.writeFileSync(file, s.slice(0, m.index) + '<script type="application/ld+json">' + json + '</script>' + s.slice(m.index + m[0].length));
  }
  changed++; entries += parts.length; bytes += json.length - before;
  done.push(f + ' (+' + parts.length + ')');
}

console.log(done.slice(0, 5).join('\n'));
if (done.length > 5) console.log('... ' + (done.length - 5) + ' more');
console.log(`${changed} pages ${WRITE ? 'written' : 'would change'}, ${entries} hasPart entries, ${bytes} bytes added, ${skipped} skipped`);
