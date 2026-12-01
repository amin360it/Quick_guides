'use strict';
const fs = require('fs');
const GUIDES = [
  'bkash.html', 'nagad.html', 'rocket-dbbl.html', 'upay.html', 'sslcommerz.html',
  'aamarpay.html', 'shurjopay.html', 'portwallet.html', 'tap-mcash.html',
  'stripe.html', 'paypal.html', 'payoneer.html', 'adyen.html', 'square.html',
  'braintree.html', 'authorize-net.html', 'checkout-com.html', 'razorpay.html',
  'verifone-2checkout.html', 'skrill.html', 'worldpay.html', 'paystack.html',
  'flutterwave.html', 'klarna.html',
];
for (const f of GUIDES) {
  const s = fs.readFileSync(f, 'utf8');
  const hits = [...s.matchAll(/https?:\/\/[^"\s<]*\{[^}]+\}[^"\s<]*/g)].map((m) => m[0]);
  if (hits.length) console.log(f + ' -> ' + [...new Set(hits)].slice(0, 3).join(' | '));
}
