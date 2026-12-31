// Sync every aggregate count rendered in index.html with the real content:
// the hero stats, the category chips, the category tiles, each guide card's
// topic count, the four pillars, the features copy, the footer line, the head
// descriptions and the JSON-LD aggregate fields. Dry-run unless --write.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const WRITE = process.argv.includes('--write');
// cat-*.html are category hub pages, not guides. Counting them inflates every
// aggregate (guides, chapters, size) and they have no per-guide topic counts.
const EXCLUDE = /^(index|topics|search|favorites|test|cat-)\b/;
const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !EXCLUDE.test(f)).sort();

const fmt = (v) => v.toLocaleString('en-US');

// per-guide topics = <h2>/<h3> carrying data-toc inside <main>
const per = {};
let chapters = 0, sub = 0, code = 0, ex = 0, bytes = 0;
for (const f of files) {
  const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const s = raw.slice(raw.indexOf('<main id='), raw.lastIndexOf('</main>'));
  per[f] = (s.match(/<h[23][^>]*\bdata-toc\b/g) || []).length;
  chapters += (s.match(/<h2[^>]*\bdata-toc\b/g) || []).length;
  sub += (s.match(/<h3[^>]*\bdata-toc\b/g) || []).length;
  code += (raw.match(/<div class="codeWrap"><pre><code>/g) || []).length;
  ex += (raw.match(/<div class="ex">/g) || []).length;
  bytes += Buffer.byteLength(raw);
}

// Category order and names come from the shell catalog, the same source the
// navigation is built from.
const shell = fs.readFileSync(path.join(ROOT, 'assets', 'shell.js'), 'utf8');
const catalog = eval(shell.match(/var GUIDES_CATALOG = (\[[\s\S]*?\n\]);/)[1]);

const S = {
  guides: files.length,
  chapters,
  sub,
  topics: Object.values(per).reduce((a, b) => a + b, 0),
  code,
  ex,
  mb: (bytes / 1048576).toFixed(1),
};

const P = path.join(ROOT, 'index.html');
const before = fs.readFileSync(P, 'utf8');
let s = before;
const log = [];
const subStr = (re, to, label) => {
  let n = 0;
  s = s.replace(re, (...a) => {
    n++;
    if (typeof to === 'function') return to(...a);
    // String replacements are expanded against the captures by hand. A
    // replacer *function* returns its result literally, so `$1` would be
    // written as two characters instead of the captured tag.
    return String(to).replace(/\$(\d+)/g, (_, i) => a[Number(i)] || '');
  });
  if (n) log.push(`${label}: ${n}`);
};

// ---- 1. head descriptions (meta, og, twitter) --------------------------------
subStr(/\d[\d,]* self-contained HTML guides, entirely offline\. [\d,]+ chapters, [\d,]+ sub-sections, [\d,]+ linked topics and [\d,]+ code samples, covering languages/g,
  `${S.guides} self-contained HTML guides, entirely offline. ${fmt(S.chapters)} chapters, ${fmt(S.sub)} sub-sections, ${fmt(S.topics)} linked topics and ${fmt(S.code)} code samples, covering languages`, 'head descriptions');

// ---- 2. hero copy + hero stats -----------------------------------------------
subStr(/(<p class="am-hero-p">)[\s\S]*?(<\/p>)/, (w, p1, p2) =>
  `${p1}${S.guides} complete guides, from first principles to deployment. Read them in order, jump to any chapter, copy any of the ${fmt(S.code)} code samples. No account, no signups.${p2}`, 'hero paragraph');
for (const [label, val] of [['guides', S.guides], ['chapters', S.chapters], ['sub-sections', S.sub], ['linked topics', S.topics], ['topics', S.topics], ['code samples', S.code], ['exercise sets', S.ex], ['categories', catalog.length]]) {
  subStr(new RegExp(`<b>[\\d,]+</b>(<span>)${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span>`, 'g'),
    `<b>${fmt(val)}</b>$1${label}</span>`, 'hero ' + label);
}

// ---- 3. category chips --------------------------------------------------------
const CHIP_LABEL = {
  'web-basics': 'Web Basics', foundations: 'Foundations', languages: 'Languages',
  frontend: 'Frontend', frameworks: 'Frameworks', mobile: 'Mobile',
  architecture: 'Architecture', data: 'Data', devops: 'DevOps',
  networking: 'Networking', wordpress: 'WordPress', payments: 'Payments',
  ai: 'AI', 'game-development': 'Game Development',
};
const chipCount = {};
{
  const re = /data-cat="([^"]+)" data-file="([^"]+)"/g;
  let m;
  while ((m = re.exec(s)) !== null) chipCount[m[1]] = (chipCount[m[1]] || 0) + 1;
}
const chips = [`        <button class="am-chip on" data-filter="all" aria-pressed="true">All<span class="am-chip-n">${S.guides}</span></button>`]
  .concat(catalog.map((c) => `        <button class="am-chip" data-filter="${c.id}" aria-pressed="false">${CHIP_LABEL[c.id] || c.name}<span class="am-chip-n">${chipCount[c.id] || 0}</span></button>`))
  .join('\n');
const chipRe = /(<nav class="am-chips" aria-label="Filter by category">)[\s\S]*?(\s*<\/nav>)/;
if (!chipRe.test(s)) throw new Error('category chips nav not found');
subStr(chipRe, (w, p1, p2) => `${p1}\n${chips}${p2}`, 'chips');

// ---- 4. category tiles --------------------------------------------------------
const cats = {};
{
  const re = /data-cat="([^"]+)" data-file="([^"]+)"/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const c = m[1], f = m[2];
    cats[c] = cats[c] || { n: 0, topics: 0 };
    cats[c].n++; cats[c].topics += per[f] || 0;
  }
}
subStr(/(<a class="am-tile" href="cat-([a-z-]+)\.html"[\s\S]*?<span class="am-tile-n">)[^<]*(<\/span>)/g, (w, p1, c, p2) => {
  const v = cats[c];
  return v ? `${p1}${v.n} guides &middot; ${fmt(v.topics)} topics${p2}` : w;
}, 'tiles');

// ---- 5. four pillars -----------------------------------------------------------
const GROUP = {
  Software: ['languages', 'foundations', 'frameworks'],
  Web: ['frontend', 'web-basics'],
  Mobile: ['mobile'],
  Digital: ['data', 'devops', 'architecture', 'wordpress', 'ai'],
};
const pillarVals = {};
for (const [name, members] of Object.entries(GROUP)) {
  pillarVals[name] = {
    n: members.reduce((a, c) => a + (cats[c] ? cats[c].n : 0), 0),
    topics: members.reduce((a, c) => a + (cats[c] ? cats[c].topics : 0), 0),
  };
}
const order = ['Software', 'Web', 'Mobile', 'Digital'];
let pi = 0;
subStr(/(<a class="am-pillar"[\s\S]*?<span class="am-pillar-n">)[^<]*(<\/span>)/g, (w, p1, p2) => {
  const name = order[pi++];
  const v = pillarVals[name];
  return v ? `${p1}${v.n} guides &middot; ${fmt(v.topics)} topics${p2}` : w;
}, 'pillars');

// ---- 6. features copy -----------------------------------------------------------
subStr(/\b\d[\d,]* topics and \d[\d,]* exercise sets\b/g, `${fmt(S.topics)} topics and ${fmt(S.ex)} exercise sets`, 'features topics+ex');
subStr(/\b\d[\d,]* runnable snippets\b/g, `${fmt(S.code)} runnable snippets`, 'features snippets');

// ---- 7. per-card topic counts ----------------------------------------------------
subStr(/(<article class="am-card" data-cat="[^"]+" data-file="([^"]+)"[\s\S]*?<span class="am-card-f"><span>)[^<]*(<\/span>)/g, (w, p1, f, p2) => {
  return per[f] != null ? `${p1}${per[f]} topics${p2}` : w;
}, 'cards');

// ---- 8. footer line ----------------------------------------------------------------
const footLine = `<p><b>${S.guides} guides</b> &middot; ${fmt(S.chapters)} chapters &middot; ${fmt(S.sub)} subsections &middot; ${fmt(S.code)} code samples &middot; ${fmt(S.ex)} exercise sets &middot; ${S.mb} MB in total.</p>`;
subStr(/<p><b>\d[\d,]* guides<\/b> &middot; [\d,]+ chapters &middot; [\d,]+ subsections &middot; [\d,]+ code samples &middot; [\d,]+ exercise sets &middot; [\d,.]+ MB in total\.<\/p>/, footLine, 'footer');

// ---- 9. misc phrases ---------------------------------------------------------------
subStr(/\bAll \d[\d,]* topics\b/g, `All ${fmt(S.topics)} topics`, 'all topics');
subStr(/placeholder="Search [\d,]+ guides"/g, `placeholder="Search ${S.guides} guides"`, 'search placeholder');
subStr(/\bSearch [\d,]+ guides\b/g, `Search ${S.guides} guides`, 'search copy');
subStr(/<title>Amin 360iT — [\d,]+ Free Software, Web &amp; Engineering Guides<\/title>/g,
  `<title>Amin 360iT — ${S.guides} Free Software, Web &amp; Engineering Guides</title>`, 'title');
subStr(/content="Browse [\d,]+ free guides/g, `content="Browse ${S.guides} free guides`, 'browse description');

// ---- 10. JSON-LD aggregate fields ---------------------------------------------------
const ldRe = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/;
const ldMatch = s.match(ldRe);
if (!ldMatch) throw new Error('JSON-LD block missing');
const ld = JSON.parse(ldMatch[2]);
let ldChanged = 0;
for (const node of ld['@graph']) {
  if (node['@type'] === 'WebSite') {
    const next = `${S.guides} self-contained HTML guides, entirely offline. ${fmt(S.chapters)} chapters, ${fmt(S.topics)} linked topics and ${fmt(S.code)} code samples, covering languages, frameworks, databases, networking, AI and web fundamentals.`;
    if (node.description !== next) { node.description = next; ldChanged++; }
  }
  if (node['@type'] === 'CollectionPage') {
    const name = `Amin 360iT Quick Guides - ${S.guides} Offline Developer Guides`;
    const desc = `${S.guides} self-contained HTML guides across ${catalog.length} categories. ${fmt(S.topics)} linked topics and ${fmt(S.code)} code samples, offline.`;
    if (node.name !== name) { node.name = name; ldChanged++; }
    if (node.description !== desc) { node.description = desc; ldChanged++; }
    if (node.numberOfItems !== S.guides) { node.numberOfItems = S.guides; ldChanged++; }
  }
  if (node['@type'] === 'ItemList') {
    if (!Array.isArray(node.itemListElement) || node.itemListElement.length !== S.guides) {
      throw new Error(`ItemList has ${node.itemListElement && node.itemListElement.length} items, expected ${S.guides}`);
    }
    if (node.numberOfItems !== S.guides) { node.numberOfItems = S.guides; ldChanged++; }
  }
  if (node['@type'] === 'BreadcrumbList' && Array.isArray(node.itemListElement)) {
    for (const li of node.itemListElement) {
      if (typeof li.name === 'string' && /Offline Developer Guides$/.test(li.name)) {
        const next = `Amin 360iT Quick Guides - ${S.guides} Offline Developer Guides`;
        if (li.name !== next) { li.name = next; ldChanged++; }
      }
    }
  }
}
if (ldChanged) {
  s = s.slice(0, ldMatch.index) + ldMatch[1] + JSON.stringify(ld) + ldMatch[3] + s.slice(ldMatch.index + ldMatch[0].length);
  log.push(`json-ld fields: ${ldChanged}`);
}

console.log('stats:', JSON.stringify(S), 'catalog:', catalog.length);
for (const l of log) console.log('  ' + l);
if (s !== before) {
  console.log('index.html changed');
  if (WRITE) fs.writeFileSync(P, s);
} else console.log('index.html unchanged');
