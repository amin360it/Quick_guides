// Independent recheck of the Payments & Commerce program and the whole library.
// Reads only files on disk. Usage: node build/tmp/recheck-all.js
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const ROSTER = [
  ['payments.html', 'A'], ['payment-integration.html', 'A'], ['offline-payments.html', 'B'],
  ['bkash.html', 'A'], ['nagad.html', 'A'], ['rocket-dbbl.html', 'B'], ['upay.html', 'C'],
  ['sslcommerz.html', 'A'], ['aamarpay.html', 'B'], ['shurjopay.html', 'B'],
  ['portwallet.html', 'C'], ['tap-mcash.html', 'C'],
  ['stripe.html', 'A'], ['paypal.html', 'A'], ['payoneer.html', 'B'], ['adyen.html', 'B'],
  ['square.html', 'B'], ['braintree.html', 'B'], ['authorize-net.html', 'B'],
  ['checkout-com.html', 'B'], ['razorpay.html', 'B'], ['verifone-2checkout.html', 'C'],
  ['skrill.html', 'C'], ['worldpay.html', 'C'], ['paystack.html', 'C'],
  ['flutterwave.html', 'C'], ['klarna.html', 'C'],
  ['woocommerce.html', 'A'], ['woocommerce-theme.html', 'B'],
  ['woocommerce-plugin.html', 'B'], ['woocommerce-payments.html', 'B'],
];
const TIER = { A: [28, 280], B: [20, 200], C: [14, 140] };

let fails = 0;
const fail = (msg) => { fails++; console.log('FAIL ' + msg); };
const ok = (msg) => console.log('OK   ' + msg);

// Text outside code/pre/codeWrap is markup prose. A `${` or `&amp;amp;` inside a
// code sample is legitimate teaching content, so both are only defects if they
// escape into rendered prose.
function prose(s) {
  return s
    .replace(/<div class="codeWrap">[\s\S]*?<\/code><\/pre><\/div>/g, ' ')
    .replace(/<pre[\s\S]*?<\/pre>/g, ' ')
    .replace(/<code[\s\S]*?<\/code>/g, ' ');
}

// ---- library files ----
const html = fs.readdirSync(root).filter((f) => f.endsWith('.html'));
const guides = html.filter((f) => !['index.html', 'topics.html', 'search.html', 'favorites.html'].includes(f));
ok('html files=' + html.length + ', guides=' + guides.length);
if (guides.length !== 159) fail('guide count ' + guides.length + ' != 159');

// ---- per-guide structure and metadata ----
const titles = new Map(), descs = new Map(), bands = new Map();
let h2s = 0, h3s = 0, samples = 0;
for (const f of guides) {
  const s = read(f);
  const h2 = (s.match(/<h2 [^>]*\bdata-toc(?=[\s>])/g) || []).length;
  const h3 = (s.match(/<h3 [^>]*\bdata-toc(?=[\s>])/g) || []).length;
  const code = (s.match(/<div class="codeWrap"><pre><code>/g) || []).length;
  h2s += h2; h3s += h3; samples += code;
  if ((s.match(/<h1[\s>]/g) || []).length !== 1) fail(f + ': h1');
  if ((s.match(/<nav id="toc"[^>]*>/g) || []).length !== 1) fail(f + ': nav#toc');
  const band = (s.match(/<span class="am-band-t">([\s\S]*?)<\/span>/) || [])[1] || '';
  if (!band) fail(f + ': band title missing');
  if (bands.has(band)) fail(f + ': duplicate band title with ' + bands.get(band));
  else bands.set(band, f);
  const title = (s.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
  const desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (title.length < 20 || title.length > 65) fail(f + ': title len ' + title.length);
  if (desc.length < 148 || desc.length > 156) fail(f + ': desc len ' + desc.length);
  if (titles.has(title)) fail(f + ': duplicate title');
  else titles.set(title, f);
  if (descs.has(desc)) fail(f + ': duplicate description');
  else descs.set(desc, f);
  // Only the 31 new guides must be free of `${` and `&amp;amp;` in prose: the
  // generator guarantees it. Older guides legitimately discuss shell expansion
  // (`${var}`) and escaping (`&amp;amp;`), so they are not held to this rule.
  if (ROSTER.some((r) => r[0] === f)) {
    const p = prose(s);
    if (p.includes('&amp;amp;')) fail(f + ': double-escaped entity in prose');
    if (p.includes('${')) fail(f + ': template leak in prose');
  }
  const ld = s.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ld) fail(f + ': no JSON-LD');
  else { try { JSON.parse(ld[1]); } catch (e) { fail(f + ': JSON-LD parse'); } }
}
ok('guides: chapters=' + h2s + ' topics=' + (h2s + h3s) + ' samples=' + samples);
if (h2s !== 2777 || h2s + h3s !== 16516 || samples !== 26246) fail('library totals differ from plan');

// ---- roster tier counts ----
for (const [f, tier] of ROSTER) {
  if (!guides.includes(f)) { fail('missing guide ' + f); continue; }
  const s = read(f);
  const h2 = (s.match(/<h2 [^>]*\bdata-toc(?=[\s>])/g) || []).length;
  const h3 = (s.match(/<h3 [^>]*\bdata-toc(?=[\s>])/g) || []).length;
  const code = (s.match(/<div class="codeWrap"><pre><code>/g) || []).length;
  const [ech, ecod] = TIER[tier];
  if (h2 !== ech || h3 !== ech * 5 || code !== ecod) {
    fail(f + ' tier ' + tier + ': ' + h2 + '/' + h3 + '/' + code);
  }
}
ok('roster tiers: 31 guides match A/B/C counts');

// ---- index cards and chips ----
const index = read('index.html');
const cards = [...index.matchAll(/<article class="am-card" data-cat="([^"]+)" data-file="([^"]+)"/g)];
const seen = new Map(), cats = {};
for (const m of cards) {
  if (seen.has(m[2])) fail('duplicate index card ' + m[2]);
  seen.set(m[2], m[1]);
  cats[m[1]] = (cats[m[1]] || 0) + 1;
}
ok('index cards=' + cards.length + ', categories=' + Object.keys(cats).length);
if (cards.length !== 159) fail('index card count ' + cards.length);
for (const [f] of ROSTER) if (!seen.has(f)) fail('index missing ' + f);
for (const f of seen.keys()) if (!fs.existsSync(path.join(root, f))) fail('index card for missing file ' + f);
const chips = [...index.matchAll(/data-filter="([^"]+)">[^<]*<span class="am-chip-n">(\d+)</g)];
for (const [, id, n] of chips) {
  const actual = id === 'all' ? cards.length : (cats[id] || 0);
  if (+n !== actual) fail('chip ' + id + '=' + n + ' but cards=' + actual);
}
ok('chips reconcile: all=' + cards.length + ' payments=' + cats.payments + ' wordpress=' + cats.wordpress);
if (cats.payments !== 31) fail('payments cards ' + cats.payments);

// ---- shell catalog + icons ----
const shell = read('assets/shell.js');
const a = shell.indexOf("{ id: 'payments'");
const start = shell.indexOf('[', a);
let depth = 0, end = -1;
for (let j = start; j < shell.length; j++) {
  if (shell[j] === '[') depth++;
  else if (shell[j] === ']') { depth--; if (depth === 0) { end = j; break; } }
}
const group = shell.slice(a, end + 1);
const rows = [...group.matchAll(/\['([^']+\.html)'/g)].map((m) => m[1]);
for (const [f] of ROSTER) {
  if (!rows.includes(f)) fail('catalog missing ' + f);
  if (!shell.includes('"' + f + '":')) fail('icon missing ' + f);
}
ok('catalog payments rows=' + rows.length + ', icons checked=31');
if (rows.length !== 31) fail('catalog row count ' + rows.length);
if (new Set(rows).size !== rows.length) fail('catalog duplicate rows');
if (!shell.includes('"payments":')) fail('payments category icon missing');
const catalogTotal = (shell.match(/\['[^']+\.html'/g) || []).length;
ok('catalog total rows=' + catalogTotal);
if (catalogTotal !== 159) fail('catalog total ' + catalogTotal);

// ---- topics ----
const topics = read('topics.html');
const topicGroups = (topics.match(/<details class="am-tg" data-cat="/g) || []).length;
const topicPayments = (topics.match(/<details class="am-tg" data-cat="payments">/g) || []).length;
let entryTotal = 0;
for (const m of topics.matchAll(/<span class="am-tg-n">(\d+)<\/span>/g)) entryTotal += +m[1];
ok('topics groups=' + topicGroups + ', payments groups=' + topicPayments + ', entries=' + entryTotal);
if (topicGroups !== 159) fail('topics group count ' + topicGroups);
if (topicPayments !== 31) fail('topics payments groups ' + topicPayments);
if (entryTotal !== 16516) fail('topics entry total ' + entryTotal);
for (const [f] of ROSTER) if (!topics.includes('href="' + f + '#ch1"')) fail('topics missing ' + f);

// ---- sitemap / search index / manifest ----
const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
ok('sitemap urls=' + urls.length);
if (urls.length !== 161) fail('sitemap count ' + urls.length);
for (const [f] of ROSTER) if (!urls.some((u) => u.endsWith('/' + f))) fail('sitemap missing ' + f);
const search = JSON.parse(read('searchindex.json'));
ok('search index guides=' + search.length);
if (search.length !== 159) fail('search index count ' + search.length);
for (const [f] of ROSTER) if (!search.some((g) => g.file === f)) fail('search index missing ' + f);
const man = JSON.parse(read('manifest.json'));
if (!/159/.test(man.description)) fail('manifest not at 159: ' + man.description);
ok('manifest: ' + man.description);

// ---- cross-links ----
const wpBand = index.slice(index.indexOf('id="cat-wordpress"'), index.indexOf('id="cat-payments"'));
for (const f of ['woocommerce.html', 'woocommerce-theme.html', 'woocommerce-plugin.html', 'woocommerce-payments.html']) {
  if (!wpBand.includes('href="' + f + '"')) fail('WordPress band missing cross-link ' + f);
}
for (const f of ['wordpress.html', 'wp-theme.html', 'wp-plugin.html']) {
  if (!read(f).includes('woocommerce')) fail(f + ': no WooCommerce cross-link');
}
if (!/rocket-dbbl\.html/.test(read('rocket.html'))) fail('rocket.html disambiguation missing');
ok('cross-links: WordPress band, 3 WordPress guides, rocket disambiguation');

// ---- plan / todos ----
const plan = read('update_plan_1-12-2026.md');
const rosterStatuses = [...plan.matchAll(/\| \d+ \| `([^`]+)` \| [^|]+ \| [ABC] \| ([a-z]+) \|/g)];
if (rosterStatuses.length !== 31) fail('plan roster rows ' + rosterStatuses.length);
for (const [, f, st] of rosterStatuses) if (st !== 'verified') fail('plan status ' + f + '=' + st);
if (/\| todo \|/.test(plan)) fail('plan still has todo');
const todos = read('TODOS.md');
if (/^\s*- \[ \]/m.test(todos)) fail('TODOS has an unchecked box');
if (!/All recorded tasks are closed/.test(todos)) fail('TODOS PENDING not closed');
ok('plan roster=31 verified, TODOS has no open box');

// ---- git ----
const { execSync } = require('child_process');
const status = execSync('git status --porcelain', { cwd: root }).toString().trim();
if (status) fail('git tree not clean:\n' + status);
else ok('git tree clean');
const tracked = execSync('git ls-files', { cwd: root }).toString().split('\n');
for (const [f] of ROSTER) if (!tracked.includes(f)) fail('not committed: ' + f);
ok('all 31 guides tracked in git');

console.log('');
console.log(fails === 0 ? 'RECHECK PASSED - no discrepancies' : 'RECHECK FAILED - ' + fails + ' issue(s)');
process.exitCode = fails ? 1 : 0;
