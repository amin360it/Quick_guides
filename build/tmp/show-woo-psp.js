'use strict';
const fs = require('fs');
const file = process.argv[2] || 'woocommerce-theme.html';
const s = fs.readFileSync(file, 'utf8');
const d = (x) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const b = [...s.matchAll(/<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g)]
  .map((m) => d(m[1]));
const u = [...new Set(b.map((x) => x.replace(/\s+/g, ' ').trim()))];
console.log(file + ': ' + b.length + ' samples, ' + u.length + ' distinct');
u.forEach((x) => {
  if (/PSP|webhook|signature|window\.|amountMinor|Bearer|\/payments/i.test(x)) {
    console.log('---');
    console.log(x);
  }
});
