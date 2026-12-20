'use strict';
// Replace the File Index table in AGENTS.md with the one measured from disk.
const fs = require('fs');
const page = 'AGENTS.md';
let s = fs.readFileSync(page, 'utf8');
const table = fs.readFileSync('build/tmp/file-index-table.md', 'utf8').trim();
const start = s.indexOf('| File | Guide | Chapters | Topics | Code | Size |');
const end = s.indexOf('\n\n## Tech Stack Summary', start);
if (start < 0 || end < 0) throw new Error('File Index table bounds not found');
s = s.slice(0, start) + table + s.slice(end);
fs.writeFileSync(page, s);
console.log('AGENTS.md File Index table replaced: ' + (table.match(/\n\|/g) || []).length + ' rows');
