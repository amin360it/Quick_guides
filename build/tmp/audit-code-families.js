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
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&amp;/g, '&');

const bases = new Set();
for (const f of GUIDES) {
  const s = read(f);
  for (const m of s.matchAll(/https?:\/\/[a-z0-9.-]+/gi)) bases.add(m[0]);
}

function norm(t) {
  let x = t;
  for (const b of bases) x = x.split(b).join('{BASE}');
  x = x.replace(/\b(BDT|USD|EUR|GBP|INR|NGN)\b/g, '{CUR}');
  x = x.replace(/\b\d{3,}\b/g, '{N}');
  x = x.replace(/\b[A-Z]{2,}-?\d+\b/g, '{REF}');
  x = x.replace(/[0-9a-f]{8}-[0-9a-f-]{20,}/gi, '{UUID}');
  return x.replace(/\s+/g, ' ').trim();
}

const CODE_START = /^(curl|const|let|var|\$|SELECT|INSERT|UPDATE|DELETE|POST|GET|PUT|PATCH|if |switch|class |add_action|add_filter|function|return|#[^\s]|\/\/|\{|<|go-live|merchant |api_version|limits:|rate\(|alert:|\$order|\$product|\$coupon|it\(|WC_|as_schedule|echo|PATH=|RELEASE=)/;
const PSEUDO_START = /^(go-live checklist|merchant onboarding package|# capability matrix|api_version:|rate\(|alert:|POST |GET |PUT |DELETE )/;

let total = 0;
let chapterRep = 0;
let chapterSections = 0;
const families = new Map();
let pseudo = 0;
const perFile = [];

for (const f of GUIDES) {
  const s = read(f);
  const bs = [...s.matchAll(/<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g)]
    .map((m) => decode(m[1]));
  total += bs.length;
  let pend = 0, psec = 0, pc = 0;
  for (const b of bs) {
    const n = norm(b);
    families.set(n, (families.get(n) || 0) + 1);
    if (PSEUDO_START.test(b.trim())) { pseudo++; pc++; }
    if (!CODE_START.test(b.trim())) { /* uncategorised */ }
  }
  // chapter repetition: count chapters where a block text appears >=2 times
  const parts = s.split('<section class="chapter">').slice(1);
  for (const part of parts) {
    psec++;
    const bl = [...part.matchAll(/<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g)]
      .map((m) => decode(m[1]).replace(/\s+/g, ' ').trim());
    const counts = new Map();
    for (const x of bl) counts.set(x, (counts.get(x) || 0) + 1);
    if ([...counts.values()].some((v) => v > 1)) pend++;
  }
  perFile.push({ f, blocks: bs.length, pseudo: pc, chaptersWithRepeats: pend, chapters: psec });
  chapterRep += pend;
  chapterSections += psec;
}

console.log('total samples: ' + total);
console.log('normalised distinct families (host/currency/amount stripped): ' + families.size);
console.log('chapters with a repeated sample inside them: ' + chapterRep + ' / ' + chapterSections);
console.log('pseudo-code samples (checklists/raw HTTP/matrices): ' + pseudo + ' / ' + total);
console.log('');
console.log('file'.padEnd(28) + 'samples  pseudo  chapters-with-repeat');
for (const r of perFile) {
  console.log(r.f.padEnd(28) + String(r.blocks).padStart(6) + String(r.pseudo).padStart(8) +
    String(r.chaptersWithRepeats + ' / ' + r.chapters).padStart(22));
}
