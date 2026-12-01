'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const file = process.argv[2] || 'bkash.html';
const s = fs.readFileSync(path.join(root, file), 'utf8');

const tok = /<h2 [^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>|<h3 [^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h3>|<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g;
let m, h2 = '', h3 = '', perChapter = {};
let last = '';
let seq = 0;
while ((m = tok.exec(s))) {
  if (m[1]) {
    h2 = m[2].replace(/<[^>]+>/g, '').trim();
    h3 = '';
    perChapter[h2] = { n: 0, samples: [] };
  } else if (m[3]) {
    h3 = m[4].replace(/<[^>]+>/g, '').trim();
  } else {
    const t = m[5].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    const key = t.replace(/\s+/g, ' ').trim();
    seq++;
    if (perChapter[h2]) {
      perChapter[h2].n++;
      perChapter[h2].samples.push({ h3, key });
    }
    last = key;
  }
}

for (const [ch, d] of Object.entries(perChapter)) {
  const uniq = new Set(d.samples.map((x) => x.key));
  console.log('\n=== ' + ch + '  (' + d.n + ' samples, ' + uniq.size + ' distinct) ===');
  for (const x of d.samples) {
    console.log('  [' + (x.h3 || '-').slice(0, 46).padEnd(46) + '] ' + x.key.slice(0, 70).replace(/\n/g, ' '));
  }
}
