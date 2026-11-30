// Replace AGENTS.md "## File Index" section with the freshly generated table.
// Usage: node splice-file-index.js [--write]
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const write = process.argv.includes('--write');
const agentsPath = path.join(root, 'AGENTS.md');
const table = fs.readFileSync(path.join(root, 'build/tmp/file-index-table.md'), 'utf8').trimEnd();
const agents = fs.readFileSync(agentsPath, 'utf8');
const startMark = '## File Index\n';
const endMark = '## Tech Stack Summary';
const a = agents.indexOf(startMark), b = agents.indexOf(endMark, a);
if (a < 0 || b < 0) throw new Error('File Index section markers not found');
const rows = table.split('\n').filter(l => /^\| `/.test(l));
const checks = [
  ['94 rows', rows.length === 94, String(rows.length)],
  ['header present', table.startsWith('| File | Guide | Chapters | Topics | Code | Size |')],
];
for (const [name, ok, info] of checks) console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`);
if (checks.some(c => !c[1])) process.exit(1);

const section = `## File Index\n\n94 guides, 7744 topics, 11636 code samples, ~31 MB. The **Guide** column is the visible h1 band. Measured 2026-11-29 by \`build/tmp/make-index.js\`, which counts a topic as a chapter plus its subsections and a code sample as a well-formed \`<div class="codeWrap"><pre><code>\` block.\n\n${table}\n\n`;
const after = agents.slice(0, a) + section + agents.slice(b);
console.log(`${agents.length} -> ${after.length} chars (delta ${after.length - agents.length})`);
if (write) {
  const bakDir = path.join(root, 'build/bak/h4');
  fs.mkdirSync(bakDir, { recursive: true });
  const bak = path.join(bakDir, 'AGENTS.md.before-' + Date.now());
  fs.writeFileSync(bak, agents);
  fs.writeFileSync(agentsPath, after);
  console.log('wrote', agentsPath, '| backup', bak);
} else console.log('dry run — pass --write to commit');
