// Prose depth for the 31 Payments & Commerce guides, plus reference guides.
// Prose only: code blocks, tables, callouts and tags are stripped.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const ROSTER = [
  'payments.html', 'payment-integration.html', 'offline-payments.html',
  'bkash.html', 'nagad.html', 'rocket-dbbl.html', 'upay.html', 'sslcommerz.html',
  'aamarpay.html', 'shurjopay.html', 'portwallet.html', 'tap-mcash.html',
  'stripe.html', 'paypal.html', 'payoneer.html', 'adyen.html', 'square.html',
  'braintree.html', 'authorize-net.html', 'checkout-com.html', 'razorpay.html',
  'verifone-2checkout.html', 'skrill.html', 'worldpay.html', 'paystack.html',
  'flutterwave.html', 'klarna.html', 'woocommerce.html', 'woocommerce-theme.html',
  'woocommerce-plugin.html', 'woocommerce-payments.html',
];

function strip(seg) {
  let s = seg;
  s = s.replace(/<div class="codeWrap">[\s\S]*?<\/code><\/pre><\/div>/g, ' ');
  s = s.replace(/<table[\s\S]*?<\/table>/g, ' ');
  s = s.replace(/<div class="(?:tip|warn|note)">[\s\S]*?<\/div>/g, ' ');
  s = s.replace(/<div class="ex">[\s\S]*?<\/div>/g, ' ');
  s = s.replace(/<[^>]+>/g, ' ');
  s = s.replace(/&[a-z]+;/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function measure(file) {
  const s = read(file);
  const parts = s.split(/<h3 /).slice(1);
  const sizes = [];
  let code = 0;
  let h4 = 0;
  for (const p of parts) {
    const seg = p.slice(p.indexOf('</h3>') + 5);
    code += (seg.match(/<div class="codeWrap"><pre><code>/g) || []).length;
    h4 += (seg.match(/<h4[\s>]/g) || []).length;
    sizes.push(Buffer.byteLength(strip(seg), 'utf8'));
  }
  sizes.sort((a, b) => a - b);
  const median = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0;
  const min = sizes.length ? sizes[0] : 0;
  const under = sizes.filter((n) => n < 1500).length;
  const ex = (s.match(/class="ex"/g) || []).length;
  return { file, sections: parts.length, median, min, under, code, h4, ex };
}

console.log('file'.padEnd(30) + 'sec  medB  minB  <1500  code  h4  ex');
let bad = 0;
let totalSections = 0;
let totalUnder = 0;
for (const f of ROSTER) {
  const m = measure(f);
  totalSections += m.sections;
  totalUnder += m.under;
  if (m.under > 0) bad++;
  console.log(m.file.padEnd(30) + String(m.sections).padStart(3) +
    String(m.median).padStart(6) + String(m.min).padStart(6) +
    String(m.under).padStart(7) + String(m.code).padStart(6) +
    String(m.h4).padStart(4) + String(m.ex).padStart(4));
}
console.log('');
console.log('guides with a sub-1,500 B section: ' + bad + ' / ' + ROSTER.length);
console.log('sections under floor: ' + totalUnder + ' / ' + totalSections);
console.log('');
console.log('reference guides:');
for (const f of ['docker.html', 'ai-tools.html', 'flutter.html', 'wordpress.html']) {
  const m = measure(f);
  console.log(m.file.padEnd(30) + String(m.sections).padStart(3) +
    String(m.median).padStart(6) + String(m.min).padStart(6) +
    String(m.under).padStart(7) + String(m.code).padStart(6) +
    String(m.h4).padStart(4) + String(m.ex).padStart(4));
}
