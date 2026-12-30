'use strict';
// Update AGENTS.md present-tense counts and File Index table for the 14 new guides.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const agentsPath = path.join(root, 'AGENTS.md');
const table = fs.readFileSync(path.join(root, 'build/tmp/file-index-table.md'), 'utf8').trimEnd();
const rows = table.split('\n').filter((l) => /^\| `/.test(l));
if (rows.length !== 174) throw new Error('expected 174 rows, got ' + rows.length);

let s = fs.readFileSync(agentsPath, 'utf8');
const replacements = [
  ['**162 pages: 2 hubs + 160 guides.**', '**176 pages: 2 hubs + 174 guides.**'],
  ['Linked from every header on all 162 pages.', 'Linked from every header on all 176 pages.'],
  ['unique across all 162 pages', 'unique across all 176 pages'],
  ['identical on all 162 pages', 'identical on all 176 pages'],
  ['a Guides dropdown listing all 160 guides', 'a Guides dropdown listing all 174 guides'],
  ['16,718', '18,398'],
  ['pre-rendered into all 160 guides', 'pre-rendered into all 174 guides'],
  ['`sitemap.xml` (162 URLs', '`sitemap.xml` (176 URLs'],
  ['would check 162 pages', 'would check 176 pages'],
];
for (const [from, to] of replacements) {
  if (s.includes(to)) continue;
  if (!s.includes(from)) throw new Error('missing AGENTS.md text: ' + from);
  s = s.split(from).join(to);
}

const a = s.indexOf('## File Index\n');
const b = s.indexOf('## Tech Stack Summary', a);
if (a < 0 || b < 0) throw new Error('File Index markers missing');
const header = '## File Index\n\n174 guides, 18398 topics, 29312 code samples, ~65 MB. The **Guide** column is the visible h1 band. Measured 2026-12-30 by `build/tmp/make-index.js`, which counts a topic as a chapter plus its subsections and a code sample as a well-formed `<div class="codeWrap"><pre><code>` block.\n\n';
s = s.slice(0, a) + header + table + '\n\n' + s.slice(b);

fs.writeFileSync(agentsPath, s, 'utf8');
console.log('AGENTS.md updated:', rows.length, 'rows,', s.length, 'chars');
