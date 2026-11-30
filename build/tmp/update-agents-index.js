// Update AGENTS.md from the measured file index. Guarded: refuses to write
// unless every expected marker is present and the generated table has 99 rows.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const agentsPath = path.join(root, 'AGENTS.md');
const tablePath = path.join(__dirname, 'file-index-table.md');
let s = fs.readFileSync(agentsPath, 'utf8');
const table = fs.readFileSync(tablePath, 'utf8').trimEnd();
const lines = table.split(/\r?\n/);
if (lines.length !== 101) throw new Error('generated table has ' + lines.length + ' lines, expected 101');
for (const f of ['axum', 'actix-web', 'rocket', 'warp', 'salvo']) {
  if (!table.includes('`' + f + '.html`')) throw new Error('generated table missing ' + f);
}

const replacements = [
  ['**96 pages: 2 hubs + 94 guides.**', '**101 pages: 2 hubs + 99 guides.**'],
  ['Linked from every header on all 96 pages.', 'Linked from every header on all 101 pages.'],
  ['| **Guides** | 94 `.html` files, one per technology. |', '| **Guides** | 99 `.html` files, one per technology. |'],
  ['unique across all 96 pages', 'unique across all 101 pages'],
  ['**Header lockup is identical on all 96 pages.**', '**Header lockup is identical on all 101 pages.**'],
  ['a Guides dropdown listing all 94 guides', 'a Guides dropdown listing all 99 guides'],
  ['and were given `id="content"` so all 98\n  pages have exactly one skip target.',
    'and were given `id="content"` so all 103\n  pages have exactly one skip target.'],
  ['own, so comparing it against `<h3>` alone reports a false mismatch on all 94\nguides.',
    'own, so comparing it against `<h3>` alone reports a false mismatch on all 99\nguides.'],
  ['1310 chapters + 6434\nsubsections = 7744 — which is why `topics.html`\'s "7,744 topics"',
    '1335 chapters + 6529\nsubsections = 7864 — which is why `topics.html`\'s "7,864 topics"'],
  ['would check 96 pages:', 'would check 101 pages:'],
  ['Runs `check-guide.js` across all 94 and summarises', 'Runs `check-guide.js` across all 99 and summarises'],
];
for (const [from, to] of replacements) {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error('expected exactly one occurrence of: ' + JSON.stringify(from) + ' (found ' + n + ')');
  s = s.replace(from, to);
}

const startMarker = '## File Index\n\n';
const endMarker = '\n## Tech Stack Summary';
const start = s.indexOf(startMarker);
const end = s.indexOf(endMarker, start);
if (start < 0 || end < 0) throw new Error('File Index markers not found');
const header = '99 guides, 7864 topics, 11826 code samples, ~32 MB. The **Guide** column is the visible h1 band. Measured 2026-11-29 by `build/tmp/make-index.js`, which counts a topic as a chapter plus its subsections and a code sample as a well-formed `<div class="codeWrap"><pre><code>` block.';
const block = startMarker + header + '\n\n' + table + '\n\n';
s = s.slice(0, start) + block + s.slice(end + 1);
if ((s.match(/\| File \| Guide \| Chapters \| Topics \| Code \| Size \|/g) || []).length !== 1) {
  throw new Error('more than one File Index table after replacement');
}
fs.writeFileSync(agentsPath, s, 'utf8');
console.log('AGENTS.md updated: 101 pages, 99 guides, 7864 topics, 11826 code samples');
