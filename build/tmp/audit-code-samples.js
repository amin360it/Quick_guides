// Audit the 6,300 code samples in the 31 Payments & Commerce guides.
// Usage: node build/tmp/audit-code-samples.js [--dump]
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const GUIDES = [
  'payments.html', 'payment-integration.html', 'offline-payments.html',
  'bkash.html', 'nagad.html', 'rocket-dbbl.html', 'upay.html', 'sslcommerz.html',
  'aamarpay.html', 'shurjopay.html', 'portwallet.html', 'tap-mcash.html',
  'stripe.html', 'paypal.html', 'payoneer.html', 'adyen.html', 'square.html',
  'braintree.html', 'authorize-net.html', 'checkout-com.html', 'razorpay.html',
  'verifone-2checkout.html', 'skrill.html', 'worldpay.html', 'paystack.html',
  'flutterwave.html', 'klarna.html', 'woocommerce.html', 'woocommerce-theme.html',
  'woocommerce-plugin.html', 'woocommerce-payments.html',
];

const BD = new Set(['bkash.html', 'nagad.html', 'rocket-dbbl.html', 'upay.html',
  'sslcommerz.html', 'aamarpay.html', 'shurjopay.html', 'portwallet.html', 'tap-mcash.html']);
const WOO = new Set(['woocommerce.html', 'woocommerce-theme.html', 'woocommerce-plugin.html', 'woocommerce-payments.html']);

function decode(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

function blocks(s) {
  const out = [];
  const re = /<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g;
  let m;
  while ((m = re.exec(s))) out.push({ raw: m[1], text: decode(m[1]) });
  return out;
}

function balanced(t, open, close) {
  let n = 0;
  for (const c of t) { if (c === open) n++; else if (c === close) n--; if (n < 0) return false; }
  return n === 0;
}

function looksJson(t) {
  const s = t.trim();
  return s.startsWith('{') && s.endsWith('}') && /"[\w-]+"\s*:/.test(s);
}

const issues = [];
const perGuide = [];
const globalSeen = new Map();
let total = 0;

for (const file of GUIDES) {
  const s = read(file);
  const bs = blocks(s);
  total += bs.length;
  const seen = new Map();
  const report = { file, count: bs.length, unique: 0, dupes: 0, problems: [] };
  bs.forEach((b, i) => {
    const t = b.text;
    const key = t.replace(/\s+/g, ' ').trim();
    if (seen.has(key)) report.dupes++;
    else { seen.set(key, i); report.unique++; }
    globalSeen.set(key, (globalSeen.get(key) || 0) + 1);

    // JSON samples must parse.
    if (looksJson(t)) {
      try { JSON.parse(t); } catch (e) {
        report.problems.push('#' + i + ' invalid JSON: ' + e.message.slice(0, 60));
      }
    }
    // Quote balance for shell/curl style blocks.
    const dq = (t.match(/(?<!\\)"/g) || []).length;
    if (/^(curl|POST |GET |DELETE |PUT )/.test(t.trim()) && dq % 2) {
      report.problems.push('#' + i + ' odd quote count');
    }
    // Brace balance for JS/PHP/SQL-looking blocks (skip prose/lists).
    if (/[{}]/.test(t) && !/^[\w -]+$/.test(t)) {
      if (!balanced(t, '{', '}')) report.problems.push('#' + i + ' unbalanced braces');
    }
    // Parenthesis balance in code-looking blocks.
    if (/^[ \t]*(const|let|var|if|for|function|SELECT|INSERT|UPDATE|DELETE|class|add_action|\$|curl)/.test(t)
      && /[()]/.test(t) && !balanced(t, '(', ')')) {
      report.problems.push('#' + i + ' unbalanced parens');
    }
  });

  // Provider host consistency: no placeholder host may leak into a page.
  if (s.includes('example-psp.test')) report.problems.push('placeholder host leaked');

  // Cross-provider contamination in code.
  const text = bs.map((b) => b.text).join('\n');
  const lower = file.replace('.html', '');
  const others = {
    bkash: 'bKash', nagad: 'Nagad', 'rocket-dbbl': 'Rocket', upay: 'Upay',
    sslcommerz: 'SSLCommerz', aamarpay: 'AamarPay', shurjopay: 'ShurjoPay',
    portwallet: 'PortWallet', stripe: 'Stripe', paypal: 'PayPal', payoneer: 'Payoneer',
    adyen: 'Adyen', square: 'Square', braintree: 'Braintree',
    'authorize-net': 'Authorize.Net', 'checkout-com': 'Checkout.com',
    razorpay: 'Razorpay', skrill: 'Skrill', worldpay: 'Worldpay',
    paystack: 'Paystack', flutterwave: 'Flutterwave', klarna: 'Klarna',
  };
  for (const [k, name] of Object.entries(others)) {
    if (k === lower) continue;
    if (text.includes(name)) report.problems.push('mentions ' + name + ' in code');
  }

  perGuide.push(report);
  for (const p of report.problems) issues.push(file + ' ' + p);
}

console.log('guides=' + GUIDES.length + ' blocks=' + total);
console.log('distinct block texts across all guides=' + globalSeen.size);

console.log('\n--- per guide ---');
console.log('file'.padEnd(28) + 'blocks  unique  exact-dupes  problems');
for (const r of perGuide) {
  console.log(r.file.padEnd(28) + String(r.count).padStart(5) + String(r.unique).padStart(8) +
    String(r.dupes).padStart(12) + '  ' + (r.problems.length ? r.problems.join('; ') : 'ok'));
}

console.log('\n--- most repeated identical blocks (filler signal) ---');
const top = [...globalSeen.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
for (const [t, n] of top) {
  console.log(String(n).padStart(4) + '  ' + t.slice(0, 110).replace(/\n/g, ' | '));
}

console.log('\n--- issue summary ---');
console.log(issues.length ? issues.join('\n') : 'no structural issues found');

if (process.argv.includes('--dump')) {
  console.log('\n--- distinct blocks per guide ---');
  for (const file of GUIDES) {
    const bs = blocks(read(file));
    const seen = new Set();
    console.log('\n=== ' + file + ' ===');
    for (const b of bs) {
      const k = b.text.replace(/\s+/g, ' ').trim();
      if (seen.has(k)) continue;
      seen.add(k);
      console.log('---');
      console.log(b.text);
    }
  }
}
