'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&amp;/g, '&');

function show(file, needle, label) {
  const s = fs.readFileSync(path.join(root, file), 'utf8');
  const bs = [...s.matchAll(/<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g)]
    .map((m) => decode(m[1]));
  const hit = bs.find((b) => b.includes(needle));
  console.log('\n### ' + file + ' :: ' + label);
  console.log(hit ? hit : '(no block containing ' + JSON.stringify(needle) + ')');
}

show('bkash.html', '/oauth/token', 'auth sample');
show('bkash.html', '/mandates', 'recurring sample');
show('bkash.html', '/payout', 'payout sample');
show('bkash.html', '/disputes', 'dispute sample');
show('bkash.html', '/checkout/create', 'create sample');
show('verifone-2checkout.html', '{account}', 'base url substitution');
show('stripe.html', '/oauth/token', 'auth sample');
show('stripe.html', '"customer":"cus_91"', 'subscription sample');
show('braintree.html', '/transactions', 'create sample');
show('woocommerce.html', 'set_attributes', 'variable product sample');
show('woocommerce-theme.html', 'set_price', 'cart sample');
