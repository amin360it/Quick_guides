// Per-guide sign-off for the 31 Payments & Commerce guides.
// Usage: node build/tmp/signoff-payments.js [--md]
// Audits markup counts against tier, then checks every shared surface.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const md = process.argv.includes('--md');

const TIERS = {
  A: { h2: 28, h3: 140, code: 280 },
  B: { h2: 20, h3: 100, code: 200 },
  C: { h2: 14, h3: 70, code: 140 },
};

const ROSTER = [
  ['payments.html', 'A', 'Payment Systems Engineering'],
  ['payment-integration.html', 'A', 'Gateway Integration Patterns'],
  ['offline-payments.html', 'B', 'Offline Payments'],
  ['bkash.html', 'A', 'bKash'],
  ['nagad.html', 'A', 'Nagad'],
  ['rocket-dbbl.html', 'B', 'Rocket (DBBL)'],
  ['upay.html', 'C', 'Upay (UCB)'],
  ['sslcommerz.html', 'A', 'SSLCommerz'],
  ['aamarpay.html', 'B', 'AamarPay'],
  ['shurjopay.html', 'B', 'ShurjoPay'],
  ['portwallet.html', 'C', 'PortWallet'],
  ['tap-mcash.html', 'C', 'Tap and mCash'],
  ['stripe.html', 'A', 'Stripe'],
  ['paypal.html', 'A', 'PayPal'],
  ['payoneer.html', 'B', 'Payoneer'],
  ['adyen.html', 'B', 'Adyen'],
  ['square.html', 'B', 'Square'],
  ['braintree.html', 'B', 'Braintree'],
  ['authorize-net.html', 'B', 'Authorize.Net'],
  ['checkout-com.html', 'B', 'Checkout.com'],
  ['razorpay.html', 'B', 'Razorpay'],
  ['verifone-2checkout.html', 'C', 'Verifone (2Checkout)'],
  ['skrill.html', 'C', 'Skrill'],
  ['worldpay.html', 'C', 'Worldpay'],
  ['paystack.html', 'C', 'Paystack'],
  ['flutterwave.html', 'C', 'Flutterwave'],
  ['klarna.html', 'C', 'Klarna'],
  ['woocommerce.html', 'A', 'WooCommerce'],
  ['woocommerce-theme.html', 'B', 'WooCommerce Themes'],
  ['woocommerce-plugin.html', 'B', 'WooCommerce Extensions'],
  ['woocommerce-payments.html', 'B', 'WooCommerce Gateways'],
];

const shell = read('assets/shell.js');
const index = read('index.html');
const topics = read('topics.html');
const sitemap = read('sitemap.xml');
const search = read('searchindex.json');

let failures = 0;
const rows = [];
const titles = new Map();
const descs = new Map();

function count(re, s) {
  return (s.match(re) || []).length;
}

for (const [file, tier, label] of ROSTER) {
  const s = read(file);
  const exp = TIERS[tier];
  const h2 = count(/<h2 [^>]*\bdata-toc(?=[\s>])/g, s);
  const h3 = count(/<h3 [^>]*\bdata-toc(?=[\s>])/g, s);
  const code = count(/<div class="codeWrap"><pre><code>/g, s);
  const h1 = count(/<h1[\s>]/g, s);
  const chtoc = count(/<div class="ch-toc">/g, s);
  const sidebar = count(/<nav id="toc"[^>]*>[\s\S]*?<\/nav>/g, s) === 1
    ? count(/<a href="#ch\d+"/g, (s.match(/<nav id="toc"[^>]*>[\s\S]*?<\/nav>/) || [''])[0])
    : 0;
  const band = (s.match(/<span class="am-band-s">([\s\S]*?)<\/span>/) || [])[1] || '';
  const bandCh = (band.match(/([\d,]+) chapters/) || [])[1];
  const bandTop = (band.match(/&middot;\s*([\d,]+) topics/) || [])[1];
  const bandCode = (band.match(/([\d,]+) code samples/) || [])[1];
  const title = (s.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
  const desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';

  const problems = [];
  if (h1 !== 1) problems.push('h1=' + h1);
  if (h2 !== exp.h2) problems.push('h2=' + h2 + '/' + exp.h2);
  if (h3 !== exp.h3) problems.push('h3=' + h3 + '/' + exp.h3);
  if (code !== exp.code) problems.push('code=' + code + '/' + exp.code);
  if (chtoc !== h2) problems.push('ch-toc=' + chtoc + '/' + h2);
  if (sidebar !== h2) problems.push('sidebar=' + sidebar + '/' + h2);
  if (+bandCh !== h2) problems.push('band ch=' + bandCh);
  if (+bandTop !== h2 + h3) problems.push('band topics=' + bandTop);
  if (+bandCode !== code) problems.push('band code=' + bandCode);
  if (title.length < 20 || title.length > 65) problems.push('title len=' + title.length);
  if (desc.length < 148 || desc.length > 156) problems.push('desc len=' + desc.length);
  if (s.includes('${')) problems.push('${ in output');
  if (s.includes('&amp;amp;')) problems.push('double escape');
  if (titles.has(title)) problems.push('dup title with ' + titles.get(title));
  else titles.set(title, file);
  if (descs.has(desc)) problems.push('dup desc with ' + descs.get(desc));
  else descs.set(desc, file);

  const wiring = [];
  if (!shell.includes("['" + file + "',")) wiring.push('catalog');
  if (!shell.includes('"' + file + '"')) wiring.push('icon');
  if (!index.includes('data-file="' + file + '"')) wiring.push('index card');
  if (!topics.includes('href="' + file + '#ch1"')) wiring.push('topics entry');
  if (!sitemap.includes('/' + file + '</loc>')) wiring.push('sitemap');
  if (!search.includes(file)) wiring.push('search index');
  if (wiring.length) problems.push('wiring: ' + wiring.join(','));

  const ok = problems.length === 0;
  if (!ok) failures++;
  rows.push({ file, tier, label, h2, h3, code, bytes: s.length, ok, problems });
  if (!md) {
    console.log((ok ? 'OK   ' : 'FAIL ') + file.padEnd(28) + ' ' + tier + '  ' +
      (h2 + '/' + h3 + '/' + code).padEnd(12) + Math.round(s.length / 1024) + ' KB' +
      (ok ? '' : '  ' + problems.join('; ')));
  }
}

if (md) {
  console.log('| # | Guide | Tier | Chapters | Topics | Code | Size | Sign-off |');
  console.log('|---|---|---|---:|---:|---:|---:|---|');
  rows.forEach((r, i) => {
    console.log('| ' + (i + 1) + ' | `' + r.file + '` | ' + r.tier + ' | ' + r.h2 + ' | ' +
      (r.h2 + r.h3) + ' | ' + r.code + ' | ' + Math.round(r.bytes / 1024) + ' KB | ' +
      (r.ok ? 'verified' : 'FAIL: ' + r.problems.join('; ')) + ' |');
  });
} else {
  console.log('');
  console.log('guides: ' + rows.length + '  pass: ' + (rows.length - failures) + '  fail: ' + failures);
  console.log('totals: chapters=' + rows.reduce((a, r) => a + r.h2, 0) +
    ' topics=' + rows.reduce((a, r) => a + r.h2 + r.h3, 0) +
    ' code=' + rows.reduce((a, r) => a + r.code, 0));
}
process.exitCode = failures ? 1 : 0;
