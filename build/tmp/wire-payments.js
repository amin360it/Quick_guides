// Wire the Payments & Commerce guides into every shared surface.
// Idempotent: each insertion is skipped when its marker already exists.
// Usage: node wire-payments.js [--write]
// After a write, run agent_scripts/build-searchindex.js and
// agent_scripts/fix-index-counts.js --write to refresh derived counts.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const SITE = 'https://amin360it.github.io/quick-guides';
const write = process.argv.includes('--write');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const js = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const fmt = (n) => n.toLocaleString('en-US');
const safeText = (s) => esc(String(s)
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));

const DATA = [];
for (const b of ['core', 'bd', 'global', 'commerce']) {
  const f = path.join(root, 'build/newpays/' + b + '.data.js');
  if (fs.existsSync(f)) for (const d of require(f)) DATA.push(d);
}
if (!DATA.length) throw new Error('no payment guide data found');

const CAT = { id: 'payments', name: 'Payments & Commerce', hue: 100 };

const memory = {};
function read(p) {
  if (Object.prototype.hasOwnProperty.call(memory, p)) return memory[p];
  return fs.readFileSync(path.join(root, p), 'utf8');
}
function put(p, s) { memory[p] = s; if (write) fs.writeFileSync(path.join(root, p), s); }
function findMatchingDiv(s, openIdx) {
  const re = /<div\b|<\/div>/g;
  re.lastIndex = openIdx;
  let depth = 0, m;
  while ((m = re.exec(s)) !== null) {
    if (m[0] === '</div>') { depth--; if (depth === 0) return m.index; }
    else depth++;
  }
  return -1;
}

// ---------------------------------------------------------------------------
// shell.js: catalog group, rows and glyphs
// ---------------------------------------------------------------------------
let shell = read('assets/shell.js');
let groupAdded = false, catalogAdded = 0, iconAdded = 0;
const cpuAt = shell.indexOf("  { id: 'cpu'");
const aiGroupMarker = "{ id: 'ai', name: 'AI & ML', guides: [";
const aiAt = shell.indexOf(aiGroupMarker);
if (aiAt < 0) throw new Error('ai catalog group not found');
if (!shell.includes("{ id: 'payments'")) {
  let rows = '';
  for (const d of DATA) rows += "    ['" + d.file + "', '" + js(d.bandTitle) + "'],\n";
  const block = "  { id: 'payments', name: 'Payments & Commerce', guides: [\n" + rows + '  ] },\n';
  const lineStart = shell.lastIndexOf('\n', aiAt) + 1;
  shell = shell.slice(0, lineStart) + block + shell.slice(lineStart);
  groupAdded = true;
}
for (const d of DATA) {
  const marker = "{ id: 'payments', name: 'Payments & Commerce', guides: [";
  const groupAt = shell.indexOf(marker);
  const guidesAt = shell.indexOf('guides: [', groupAt);
  const closeAt = shell.indexOf('\n  ] }', guidesAt);
  if (guidesAt < 0 || closeAt < 0) throw new Error('payments catalog group malformed');
  if (!shell.slice(groupAt, closeAt).includes("'" + d.file + "'")) {
    shell = shell.slice(0, closeAt) + "    ['" + d.file + "', '" + js(d.bandTitle) + "'],\n" + shell.slice(closeAt);
    catalogAdded++;
  }
}
if (!shell.includes('"payments": "<')) {
  const catClose = shell.indexOf('\n};', shell.indexOf('var CAT_ICONS = {'));
  if (catClose < 0) throw new Error('CAT_ICONS close not found');
  const glyph = '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>';
  shell = shell.slice(0, catClose) + '  "payments": ' + JSON.stringify(glyph) + ',' + shell.slice(catClose);
}
for (const d of DATA) {
  if (shell.includes('"' + d.file + '":')) continue;
  const iconAt = shell.indexOf('var GUIDE_ICONS = {\n');
  if (iconAt < 0) throw new Error('GUIDE_ICONS marker not found');
  const insertAt = iconAt + 'var GUIDE_ICONS = {\n'.length;
  const shape = d.file.indexOf('woocommerce') === 0
    ? '<path d="M3 6h2l2 11h11l2-7H7"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/>'
    : '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>';
  shell = shell.slice(0, insertAt) + '  "' + d.file + '": ' + JSON.stringify(shape) + ',\n' + shell.slice(insertAt);
  iconAdded++;
}
put('assets/shell.js', shell);

// ---------------------------------------------------------------------------
// index.html: chip, band, cards, cross-links
// ---------------------------------------------------------------------------
let idx = read('index.html');
if (!idx.includes('data-filter="payments"')) {
  const wpChip = /<button class="am-chip" data-filter="wordpress"[\s\S]*?<\/button>\n/;
  const m = wpChip.exec(idx);
  if (!m) throw new Error('wordpress chip not found');
  const chip = '<button class="am-chip" data-filter="payments" aria-pressed="false">Payments<span class="am-chip-n">0</span></button>\n';
  idx = idx.slice(0, m.index + m[0].length) + chip + idx.slice(m.index + m[0].length);
}
if (!idx.includes('id="cat-payments"')) {
  const anchor = '  <section class="am-band" id="cat-ai"';
  const at = idx.indexOf(anchor);
  if (at < 0) throw new Error('ai band not found');
  const band =
    '  <section class="am-band" id="cat-payments" data-cat="payments" aria-labelledby="band-h-payments">\n' +
    '    <div class="am-band-head reveal">\n' +
    '      <h2 class="am-h2" id="band-h-payments">Payments &amp; Commerce</h2>\n' +
    '      <p class="am-band-p">Payment systems engineering and every gateway that matters: Bangladesh wallets and aggregators, global processors, offline rails and WooCommerce.</p>\n' +
    '    </div>\n' +
    '    <div class="am-cards">\n' +
    '    </div>\n' +
    '  </section>\n\n';
  idx = idx.slice(0, at) + band + idx.slice(at);
}
let cardsAdded = 0;
for (const d of DATA) {
  if (idx.includes('data-file="' + d.file + '"')) continue;
  const bandAt = idx.indexOf('id="cat-payments"');
  const openAt = idx.indexOf('<div class="am-cards">', bandAt);
  const closeAt = findMatchingDiv(idx, openAt);
  if (openAt < 0 || closeAt < 0) throw new Error('payments am-cards not balanced');
  const topics = (read(d.file).match(/<h[23][^>]*\bdata-toc\b/g) || []).length;
  const card = '\n      <article class="am-card" data-cat="payments" data-file="' + d.file + '" style="--cat-hue:' + CAT.hue + '">' +
    '\n            <a class="am-card-top" href="' + d.file + '">' +
    '\n              <span class="am-card-ic">' + esc(d.letter) + '</span>' +
    '\n              <span class="am-card-body">' +
    '\n                <span class="am-card-h"><strong>' + esc(d.bandTitle) + '</strong></span>' +
    '\n                <span class="am-card-p">' + esc(d.cardDesc) + '</span>' +
    '\n              </span>' +
    '\n            </a>' +
    '\n            <span class="am-card-f"><span>' + topics + ' topics</span><span class="am-go">Open guide &rsaquo;</span></span>' +
    '\n          </article>';
  idx = idx.slice(0, closeAt) + card + idx.slice(closeAt);
  cardsAdded++;
}
put('index.html', idx);

// ---------------------------------------------------------------------------
// topics.html: rebuild the guide tree from the headings on disk
// ---------------------------------------------------------------------------
function parseCatalog(s) {
  const out = [];
  const re = /\{ id: '([^']+)', name: '([^']+)', guides: \[([\s\S]*?)\n  \] \}/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const guides = [];
    const gr = /\['([^']+\.html)', '([^']+)'\]/g;
    let g;
    while ((g = gr.exec(m[3])) !== null) guides.push({ file: g[1], label: g[2] });
    out.push({ id: m[1], name: m[2], guides });
  }
  return out;
}
const catalog = parseCatalog(read('assets/shell.js'));
const stripHeading = (s) => String(s).replace(/<[^>]+>/g, '');
function guideTree(file) {
  const s = read(file);
  const main = s.slice(s.indexOf('<main id='), s.lastIndexOf('</main>'));
  const re = /<h([234]) id="([^"]+)"(?: data-toc)?>([\s\S]*?)<\/h\1>/g;
  const chapters = [];
  let ch = null, sec = null, m;
  while ((m = re.exec(main)) !== null) {
    const level = +m[1], id = m[2], text = stripHeading(m[3]);
    if (level === 2) { ch = { id, text, sections: [] }; chapters.push(ch); sec = null; }
    else if (level === 3) { sec = { id, text, subs: [] }; if (ch) ch.sections.push(sec); }
    else if (level === 4 && sec) sec.subs.push({ id, text });
  }
  return chapters;
}
let details = '';
let totalTopics = 0, guideCount = 0;
for (const group of catalog) {
  for (const gd of group.guides) {
    if (!fs.existsSync(path.join(root, gd.file))) throw new Error('catalog guide missing on disk: ' + gd.file);
    const tree = guideTree(gd.file);
    const s = read(gd.file);
    const label = (s.match(/<h1 class="am-band">[\s\S]*?<span class="am-band-t">([^<]*)</) || [, gd.label])[1];
    const count = tree.reduce((n, c) => n + 1 + c.sections.length, 0);
    totalTopics += count; guideCount++;
    details += '<details class="am-tg" data-cat="' + group.id + '">\n';
    details += '      <summary class="am-tg-sum"><span class="am-tg-t">' + safeText(label) + '</span><span class="am-tg-n">' + count + '</span></summary>\n';
    details += '      <ul class="am-tlist">\n';
    for (const c of tree) {
      details += '        <li><a href="' + gd.file + '#' + c.id + '">' + safeText(c.text) + '</a>\n';
      if (c.sections.length) {
        details += '          <ul>\n';
        for (const sec of c.sections) {
          details += '            <li><a href="' + gd.file + '#' + sec.id + '">' + safeText(sec.text) + '</a>\n';
          if (sec.subs.length) {
            details += '              <ul>\n';
            for (const sub of sec.subs) details += '                <li><a href="' + gd.file + '#' + sub.id + '">' + safeText(sub.text) + '</a></li>\n';
            details += '              </ul>\n';
          }
          details += '            </li>\n';
        }
        details += '          </ul>\n';
      }
      details += '        </li>\n';
    }
    details += '      </ul>\n    </details>\n';
  }
}
let topics = read('topics.html');
const groupsAt = topics.indexOf('<div class="am-tgroups" id="tgroups">');
const groupsClose = findMatchingDiv(topics, groupsAt);
if (groupsAt < 0 || groupsClose < 0) throw new Error('#tgroups not balanced');
topics = topics.slice(0, groupsAt) + '<div class="am-tgroups" id="tgroups">\n' + details + topics.slice(groupsClose);
topics = topics
  .replace(/\b\d[\d,]* topics across \d[\d,]* offline developer guides\b/g, fmt(totalTopics) + ' topics across ' + guideCount + ' offline developer guides')
  .replace(/\bAll \d[\d,]* topics\b/g, 'All ' + fmt(totalTopics) + ' topics')
  .replace(/"numberOfItems":\d+/g, '"numberOfItems":' + guideCount);
put('topics.html', topics);

// ---------------------------------------------------------------------------
// sitemap.xml and manifest.json
// ---------------------------------------------------------------------------
const allHtml = fs.readdirSync(root).filter((f) => f.endsWith('.html') && !/^(index|topics|search|favorites)\.html$/.test(f)).sort();
const hubs = ['index.html', 'topics.html'];
let sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
for (const file of hubs.concat(allHtml)) {
  const s = read(file);
  const modified = (s.match(/<meta property="article:modified_time" content="([^"]+)"/) || [, '2026-10-02'])[1];
  const priority = file === 'index.html' ? '1.0' : file === 'topics.html' ? '0.6' : '0.8';
  const freq = file === 'index.html' ? 'weekly' : 'monthly';
  sm += '  <url>\n    <loc>' + SITE + '/' + file + '</loc>\n    <lastmod>' + modified + '</lastmod>\n    <changefreq>' + freq + '</changefreq>\n    <priority>' + priority + '</priority>\n  </url>\n';
}
sm += '</urlset>\n';
put('sitemap.xml', sm);
const manifest = JSON.parse(read('manifest.json'));
manifest.description = 'Amin360iT Quick Guides - ' + guideCount + ' offline developer guides.';
put('manifest.json', JSON.stringify(manifest, null, 2) + '\n');

// ---------------------------------------------------------------------------
// AGENTS.md: File Index table and the counts around it
// ---------------------------------------------------------------------------
const guides = fs.readdirSync(root).filter((f) => f.endsWith('.html') && !/^(index|topics|search|favorites)\.html$/.test(f)).sort();
const rows = [];
let totCh = 0, totSub = 0, totCode = 0, totBytes = 0;
for (const f of guides) {
  const s = read(f);
  const b = s.slice(s.indexOf('<main id='), s.lastIndexOf('</main>'));
  const ch = (b.match(/<h2[^>]*data-toc/g) || []).length;
  const sub = (b.match(/<h3[^>]*data-toc/g) || []).length;
  const code = (b.match(/<div class="codeWrap"><pre><code>/g) || []).length;
  const label = (s.match(/<h1 class="am-band">[\s\S]*?<span class="am-band-t">([^<]*)</) || [, f.replace('.html', '')])[1];
  totCh += ch; totSub += sub; totCode += code; totBytes += Buffer.byteLength(s);
  rows.push({ f, label, ch, sub, topics: ch + sub, code, kb: Math.round(Buffer.byteLength(s) / 1024) });
}
rows.sort((a, b) => a.label.localeCompare(b.label));
let table = '| File | Guide | Chapters | Topics | Code | Size |\n|---|---|---:|---:|---:|---:|\n';
for (const r of rows) table += '| `' + r.f + '` | ' + r.label + ' | ' + r.ch + ' | ' + r.topics + ' | ' + r.code + ' | ' + r.kb + ' KB |\n';
const pages = guides.length + 2;
const allPages = pages + 2;
const topicsTotal = totCh + totSub;
const mb = Math.round(totBytes / 1048576);
let agents = read('AGENTS.md');
const replaceOnce = (re, to) => { agents = agents.replace(re, to); };
replaceOnce(/\*\*\d+ pages: 2 hubs \+ \d+ guides\.\*\*/, '**' + pages + ' pages: 2 hubs + ' + guides.length + ' guides.**');
replaceOnce(/on all \d+ pages/g, 'on all ' + pages + ' pages');
replaceOnce(/\| \*\*Guides\*\* \| \d+ `\.html` files, one per technology\. \|/, '| **Guides** | ' + guides.length + ' `.html` files, one per technology. |');
replaceOnce(/unique across all \d+ pages/, 'unique across all ' + pages + ' pages');
replaceOnce(/Header lockup is identical on all \d+ pages\./, 'Header lockup is identical on all ' + pages + ' pages.');
replaceOnce(/listing all \d+ guides/, 'listing all ' + guides.length + ' guides');
replaceOnce(/so all \d+\n  pages have exactly one skip target/, 'so all ' + allPages + '\n  pages have exactly one skip target');
replaceOnce(/reports a false mismatch on all \d+\n(?=guides\.)/, 'reports a false mismatch on all ' + guides.length + '\n');
replaceOnce(/Runs `check-guide\.js` across all \d+ and summarises/, 'Runs `check-guide.js` across all ' + guides.length + ' and summarises');
replaceOnce(/would check \d+ pages/, 'would check ' + pages + ' pages');
const startMarker = '## File Index\n\n';
const endMarker = '\n## Tech Stack Summary';
const start = agents.indexOf(startMarker), end = agents.indexOf(endMarker, start);
if (start < 0 || end < 0) throw new Error('AGENTS.md File Index markers not found');
const header = guides.length + ' guides, ' + topicsTotal + ' topics, ' + totCode + ' code samples, ~' + mb + ' MB. The **Guide** column is the visible h1 band. Measured 2026-12-01 by `build/tmp/make-index.js`, which counts a topic as a chapter plus its subsections and a code sample as a well-formed `<div class="codeWrap"><pre><code>` block.';
agents = agents.slice(0, start) + startMarker + header + '\n\n' + table + '\n\n' + agents.slice(end + 1);
put('AGENTS.md', agents);

console.log('shell.js: group ' + (groupAdded ? 'added' : 'present') + ', ' + catalogAdded + ' rows, ' + iconAdded + ' icons');
console.log('index.html: ' + cardsAdded + ' cards added, payments band ' + (idx.includes('id="cat-payments"') ? 'present' : 'missing'));
console.log('topics: ' + guideCount + ' guides, ' + fmt(totalTopics) + ' topics');
console.log('sitemap: ' + (allHtml.length + 2) + ' URLs');
console.log('AGENTS.md: ' + guides.length + ' guides, ' + topicsTotal + ' topics, ' + totCode + ' code samples');
if (!write) console.log('dry run \u2014 pass --write to commit');
