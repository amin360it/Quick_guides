// Exercise every code sample the Payments generator can emit, without writing
// any guide. Fails on placeholders, empty blocks and duplicate samples inside a
// chapter, which is the defect the lens-aware emitter is meant to remove.
'use strict';
const path = require('path');
const root = path.resolve(__dirname, '../..');
const { codeFor } = require(path.join(root, 'build/newpays/code.js'));

const DATA = [];
for (const b of ['core', 'bd', 'global', 'commerce']) {
  for (const d of require(path.join(root, 'build/newpays/' + b + '.data.js'))) {
    DATA.push(Object.assign({ __batch: b }, d));
  }
}

const parse = (s) => {
  const i = s.indexOf(':');
  return { tag: s.slice(0, i).trim(), text: s.slice(i + 1).trim() };
};
const clean = (s) => String(s).replace(/\s+/g, ' ').trim();
const badText = (s) => {
  const out = [];
  if (!s || !s.trim()) out.push('empty');
  if (s.includes('${')) out.push('unresolved ${');
  if (/\bundefined\b/.test(s)) out.push('undefined text');
  if (/\{(?:id|account|merchant_id)\}/.test(s)) out.push('unfilled path placeholder');
  if (s.includes('&amp;amp;')) out.push('double-escaped entity');
  if (/<div class="codeWrap"/.test(s)) out.push('markup inside sample');
  return out;
};

let chapters = 0;
let blocks = 0;
let duplicateChapters = 0;
const families = new Map();
const problems = [];
const samples = new Map();
const duplicateDetails = [];

for (const g of DATA) {
  const profile = Object.assign({ key: g.key, subject: g.subject }, g.profile || {});
  for (let ci = 0; ci < g.concepts.length; ci++) {
    const raw = g.concepts[ci];
    const concept = typeof raw === 'string' ? parse(raw) : raw;
    const seen = new Map();
    chapters++;
    for (let lens = 0; lens < 5; lens++) {
      for (const variant of ['setup', 'failure']) {
        const s = codeFor(concept.tag, concept.text, variant, profile, lens);
        blocks++;
        for (const b of badText(s)) problems.push(g.key + ' ch' + (ci + 1) + ' lens' + lens + ' ' + variant + ': ' + b);
        const k = clean(s);
        if (seen.has(k)) {
          duplicateChapters++;
          problems.push(g.key + ' ch' + (ci + 1) + ': duplicate ' + variant + ' in lens ' + lens + ' and ' + seen.get(k));
          duplicateDetails.push({ guide: g.key, chapter: ci + 1, tag: concept.tag, variant, lens, other: seen.get(k), text: s });
        } else {
          seen.set(k, variant + '/lens' + lens);
        }
        const n = k.replace(/\b(BDT|USD|EUR|GBP|INR|NGN)\b/g, '{CUR}')
          .replace(/\b\d{3,}\b/g, '{N}')
          .replace(/\b[A-Z]{2,}-?\d+\b/g, '{REF}');
        families.set(n, (families.get(n) || 0) + 1);
        if (!samples.has(g.key + '|' + concept.tag + '|' + lens + '|' + variant)) {
          samples.set(g.key + '|' + concept.tag + '|' + lens + '|' + variant, s);
        }
      }
    }
  }
}

console.log('guides: ' + DATA.length);
console.log('chapters: ' + chapters);
console.log('samples: ' + blocks);
console.log('normalised families: ' + families.size);
console.log('chapters with a repeated sample: ' + duplicateChapters);
console.log('problems: ' + problems.length);
for (const p of problems.slice(0, 40)) console.log('  - ' + p);

const show = (key, tag, lens, variant) => {
  const s = samples.get(key + '|' + tag + '|' + lens + '|' + variant);
  console.log('\n--- ' + key + ' ' + tag + ' lens ' + lens + ' ' + variant + ' ---');
  console.log(s || '(missing)');
};
if (process.argv.includes('--dups')) {
  for (const d of duplicateDetails) {
    console.log('\n--- ' + d.guide + ' ch' + d.chapter + ' ' + d.tag + ' ' + d.variant + ' lens' + d.lens + ' = ' + d.other + ' ---');
    console.log(d.text);
  }
}
if (process.argv.includes('--show')) {
  show('bkash', 'auth', 1, 'setup');
  show('stripe', 'recurring', 1, 'setup');
  show('verifone-2checkout', 'create', 1, 'setup');
  show('braintree', 'create', 1, 'setup');
  show('authorize-net', 'create', 1, 'setup');
  show('woocommerce', 'catalog', 1, 'setup');
  show('offline-payments', 'reconcile', 1, 'setup');
  show('offline-payments', 'reconcile', 2, 'setup');
}

process.exitCode = problems.length ? 1 : 0;
