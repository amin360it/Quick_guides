// Recompute index.html chip counts from the cards that are actually rendered.
// Usage: node recount-chips.js [--write]
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const write = process.argv.includes('--write');
const file = path.join(root, 'index.html');
let s = fs.readFileSync(file, 'utf8');

const counts = {};
const re = /<article class="am-card" data-cat="([^"]+)" data-file="([^"]+)"/g;
let m;
let total = 0;
while ((m = re.exec(s)) !== null) { counts[m[1]] = (counts[m[1]] || 0) + 1; total++; }

const chipRe = /(<button class="am-chip(?: on)?" data-filter="([^"]+)" aria-pressed="(?:true|false)">[\s\S]*?<span class="am-chip-n">)(\d+)(<\/span>)/g;
const seen = [];
s = s.replace(chipRe, function (w, pre, id, num, post) {
  const v = id === 'all' ? total : (counts[id] || 0);
  seen.push(id + '=' + v);
  return pre + v + post;
});

const missing = Object.keys(counts).filter((k) => !seen.some((x) => x.startsWith(k + '=')));
const extra = seen.filter((x) => { const k = x.split('=')[0]; return k !== 'all' && !counts[k]; });

console.log('cards: ' + total);
console.log('by category: ' + Object.keys(counts).sort().map((k) => k + '=' + counts[k]).join(' '));
console.log('chips: ' + seen.join(' '));
if (missing.length) console.log('category with no chip: ' + missing.join(','));
if (extra.length) console.log('chip with no card: ' + extra.join(','));
if (write) { fs.writeFileSync(file, s); console.log('index.html written'); }
else console.log('dry run');
