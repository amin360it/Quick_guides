'use strict';
/*
 xx-wire-shell.js - add the 16 new guides to GUIDES_CATALOG and GUIDE_ICONS.
*/
const fs = require('fs');
const path = require('path');
const ROSTER = require('./xx-roster');

const file = path.resolve(__dirname, '..', '..', 'assets', 'shell.js');
let s = fs.readFileSync(file, 'utf8');

// 1. catalog append
for (const g of ROSTER) {
  const catRe = new RegExp("(\\{ id: '" + g.catId + "', name: '[^']+', guides: \\[)([\\s\\S]*?)(\\n  \\] \\})");
  if (!catRe.test(s)) throw new Error('category not found: ' + g.catId);
  const entry = "\n    ['" + g.file + "', '" + g.subject.replace(/'/g, "\\'") + "']";
  s = s.replace(catRe, (m, head, body, tail) => {
    if (body.includes("'" + g.file + "'")) return m;
    return head + body.replace(/,\s*$/, '') + ',' + entry + tail;
  });
}

// 2. guide icons
const iconStart = s.indexOf('var GUIDE_ICONS = {');
if (iconStart < 0) throw new Error('GUIDE_ICONS missing');
const iconEnd = s.indexOf('\n};', iconStart);
if (iconEnd < 0) throw new Error('GUIDE_ICONS end missing');
let icons = s.slice(iconStart, iconEnd);
if (icons.trimEnd().endsWith('"') && !icons.trimEnd().endsWith(',')) {
  icons = icons.replace(/(\S)"([ \t]*)$/, '$1",$2');
}
for (const g of ROSTER) {
  const key = '"' + g.file + '":';
  if (icons.includes(key)) continue;
  const val = '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + g.icon + '</g>';
  icons += '\n  ' + key + ' ' + JSON.stringify(val) + ',';
}
s = s.slice(0, iconStart) + icons + s.slice(iconEnd);

fs.writeFileSync(file, s, 'utf8');
const m = s.match(/var GUIDES_CATALOG = (\[[\s\S]*?\n\]);/);
const catalog = eval(m[1]);
console.log('catalog categories:', catalog.length, 'guides:', catalog.reduce((a, c) => a + c.guides.length, 0));
for (const g of ROSTER) {
  const c = catalog.find((x) => x.id === g.catId);
  if (!c.guides.some(([f]) => f === g.file)) throw new Error('missing ' + g.file);
}
console.log('icons:', (icons.match(/"[^"]+\.html":/g) || []).length);
