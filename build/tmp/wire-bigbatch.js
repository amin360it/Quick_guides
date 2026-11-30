// Wire every new guide into the shared navigation and SEO surfaces.
// Idempotent: every insertion is skipped when its marker already exists.
// Usage: node wire-bigbatch.js [--write]
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const SITE = 'https://amin360it.github.io/quick-guides';
const write = process.argv.includes('--write');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const js = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const fmt = (n) => n.toLocaleString('en-US');
// Heading text is read from HTML, so entities are already escaped once. Decode
// the small known set before re-escaping to avoid &amp;amp; in topics.html.
const safeText = (s) => esc(String(s)
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));

const DATA = [];
for (const b of ['A', 'B', 'C']) {
  const f = path.join(root, 'build/newguides/bigbatch/batch' + b + '.data.js');
  if (fs.existsSync(f)) for (const d of require(f)) DATA.push(d);
}
if (DATA.length !== 29) throw new Error('expected 29 guide definitions, found ' + DATA.length);

const STACKS = [
  { key: 'platform', label: 'Platform', files: ['docker.html', 'vm.html', 'kubernetes.html', 'terraform.html', 'nginx-haproxy.html', 'observability.html'] },
  { key: 'messaging', label: 'Messaging', files: ['kafka.html', 'rabbitmq.html', 'redis.html', 'memcached.html', 'elasticsearch.html'] },
  { key: 'python', label: 'Python', files: ['python.html', 'python-advanced.html', 'django.html', 'ai-tools.html', 'excel.html'] },
  { key: 'modernjs', label: 'Modern JS', files: ['javascript.html', 'typescript.html', 'nodejs.html', 'nodejs-advanced.html', 'react.html', 'react-advanced.html', 'angular.html', 'angularjs.html', 'electron-js.html', 'ejs.html', 'ejs-express.html', 'adonisjs.html'] },
  { key: 'gostack', label: 'Go Stack', files: ['go-programming.html', 'go-advanced.html', 'go-frameworks.html', 'kotlin.html'] },
  { key: 'scale', label: 'Scale', files: ['system-design.html', 'system-design-scale.html', 'database.html', 'db-design.html', 'database-design-relational.html', 'identity-security.html'] },
];

const memory = {};
function read(p) {
  if (Object.prototype.hasOwnProperty.call(memory, p)) return memory[p];
  return fs.readFileSync(path.join(root, p), 'utf8');
}
function put(p, s) {
  memory[p] = s;
  if (write) fs.writeFileSync(path.join(root, p), s);
}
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
// shell.js: catalog rows and icon glyphs
// ---------------------------------------------------------------------------
let shell = read('assets/shell.js');
let catalogAdded = 0, iconAdded = 0;
for (const d of DATA) {
  const marker = `{ id: '${d.catId}', name: `;
  const groupAt = shell.indexOf(marker);
  if (groupAt < 0) throw new Error('catalog group not found: ' + d.catId);
  const guidesAt = shell.indexOf('guides: [', groupAt);
  // The final catalog group has no trailing comma, so match the shared part.
  const closeAt = shell.indexOf('\n  ] }', guidesAt);
  if (guidesAt < 0 || closeAt < 0) throw new Error('catalog group has no closing marker: ' + d.catId);
  const row = `    ['${d.file}', '${js(d.bandTitle)}'],\n`;
  if (!shell.slice(groupAt, closeAt).includes("'" + d.file + "'")) {
    shell = shell.slice(0, closeAt) + row + shell.slice(closeAt);
    catalogAdded++;
  }
  if (!shell.includes('"' + d.file + '":')) {
    const shape = d.catId === 'data'
      ? '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/>'
      : d.catId === 'languages'
        ? '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>'
        : d.catId === 'ai'
          ? '<path d="M12 3l2 5.5L19.5 11 14 13l-2 6-2-6-5.5-2L10 8.5z"/>'
          : d.catId === 'architecture'
            ? '<path d="M3 21h18M5 21V10l7-6 7 6v11M9 21v-5h6v5"/>'
            : d.catId === 'devops'
              ? '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5"/>'
              : '<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z"/>';
    const iconAt = shell.indexOf('var GUIDE_ICONS = {\n');
    if (iconAt < 0) throw new Error('GUIDE_ICONS marker not found');
    const insertAt = iconAt + 'var GUIDE_ICONS = {\n'.length;
    // JSON.stringify escapes the quotes inside the SVG paths; a raw template
    // literal here produces invalid JavaScript in assets/shell.js.
    shell = shell.slice(0, insertAt) + `  "${d.file}": ${JSON.stringify(shape)},\n` + shell.slice(insertAt);
    iconAdded++;
  }
}
put('assets/shell.js', shell);

// ---------------------------------------------------------------------------
// hub.js: popular stacks
// ---------------------------------------------------------------------------
let hub = read('assets/hub.js');
let stacksAdded = 0;
for (const st of STACKS) {
  if (hub.includes("    '" + st.key + "':") || hub.includes('    ' + st.key + ':')) continue;
  const closeAt = hub.indexOf('\n  };', hub.indexOf('var STACKS = {'));
  if (closeAt < 0) throw new Error('STACKS close marker not found');
  // closeAt points at the newline before "};"; the previous line has no
  // trailing newline or comma. Supply the leading newline and terminate every
  // row except the final one so the object literal stays valid JavaScript.
  const isLast = st === STACKS[STACKS.length - 1];
  const line = "\n    " + (/^[a-z]+$/.test(st.key) ? st.key : "'" + st.key + "'")
    + ": ['" + st.files.join("', '") + "']" + (isLast ? '' : ',');
  let prefix = hub.slice(0, closeAt);
  if (!prefix.trimEnd().endsWith(',')) prefix = prefix.replace(/\](\s*)$/, '],$1');
  hub = prefix + line + hub.slice(closeAt);
  stacksAdded++;
}
put('assets/hub.js', hub);

// ---------------------------------------------------------------------------
// index.html: cards and stack chips
// ---------------------------------------------------------------------------
let idx = read('index.html');
let cardsAdded = 0;
for (const d of DATA) {
  if (idx.includes('data-file="' + d.file + '"')) continue;
  const bandAt = idx.indexOf('id="cat-' + d.catId + '"');
  if (bandAt < 0) throw new Error('index category not found: ' + d.catId);
  const openAt = idx.indexOf('<div class="am-cards">', bandAt);
  const closeAt = findMatchingDiv(idx, openAt);
  if (openAt < 0 || closeAt < 0) throw new Error('am-cards not balanced in ' + d.catId);
  const topics = (read(d.file).match(/<h[23][^>]*\bdata-toc\b/g) || []).length;
  const card = `\n      <article class="am-card" data-cat="${d.catId}" data-file="${d.file}" style="--cat-hue:${d.hue}">` +
    `\n            <a class="am-card-top" href="${d.file}">` +
    `\n              <span class="am-card-ic">${esc(d.letter)}</span>` +
    `\n              <span class="am-card-body">` +
    `\n                <span class="am-card-h"><strong>${esc(d.bandTitle)}</strong></span>` +
    `\n                <span class="am-card-p">${esc(d.cardDesc)}</span>` +
    `\n              </span>` +
    `\n            </a>` +
    `\n            <span class="am-card-f"><span>${topics} topics</span><span class="am-go">Open guide &rsaquo;</span></span>` +
    `\n          </article>`;
  idx = idx.slice(0, closeAt) + card + idx.slice(closeAt);
  cardsAdded++;
}
let chipsAdded = 0;
const rustChip = '        <button class="am-chip am-stack-chip" data-stack="rust" aria-pressed="false">Rust</button>\n';
for (const st of STACKS) {
  if (idx.includes('data-stack="' + st.key + '"')) continue;
  const at = idx.indexOf(rustChip);
  if (at < 0) throw new Error('rust stack chip marker not found');
  const insertAt = at + rustChip.length;
  idx = idx.slice(0, insertAt) + `        <button class="am-chip am-stack-chip" data-stack="${st.key}" aria-pressed="false">${esc(st.label)}</button>\n` + idx.slice(insertAt);
  chipsAdded++;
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
if (catalog.length !== 11) throw new Error('catalog has ' + catalog.length + ' groups, expected 11');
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
    details += `<details class="am-tg" data-cat="${group.id}">\n`;
    details += `      <summary class="am-tg-sum"><span class="am-tg-t">${safeText(label)}</span><span class="am-tg-n">${count}</span></summary>\n`;
    details += '      <ul class="am-tlist">\n';
    for (const c of tree) {
      details += `        <li><a href="${gd.file}#${c.id}">${safeText(c.text)}</a>\n`;
      if (c.sections.length) {
        details += '          <ul>\n';
        for (const sec of c.sections) {
          details += `            <li><a href="${gd.file}#${sec.id}">${safeText(sec.text)}</a>\n`;
          if (sec.subs.length) {
            details += '              <ul>\n';
            for (const sub of sec.subs) details += `                <li><a href="${gd.file}#${sub.id}">${safeText(sub.text)}</a></li>\n`;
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
  .replace(/\b\d[\d,]* topics across \d[\d,]* offline developer guides\b/g, `${fmt(totalTopics)} topics across ${guideCount} offline developer guides`)
  .replace(/\bAll \d[\d,]* topics\b/g, `All ${fmt(totalTopics)} topics`)
  .replace(/"numberOfItems":\d+/g, `"numberOfItems":${guideCount}`);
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
  const freq = file === 'index.html' ? 'weekly' : file === 'topics.html' ? 'monthly' : 'monthly';
  sm += `  <url>\n    <loc>${SITE}/${file}</loc>\n    <lastmod>${modified}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`;
}
sm += '</urlset>\n';
put('sitemap.xml', sm);
const manifest = JSON.parse(read('manifest.json'));
manifest.description = `Amin360iT Quick Guides — ${guideCount} offline developer guides.`;
put('manifest.json', JSON.stringify(manifest, null, 2) + '\n');

// ---------------------------------------------------------------------------
// AGENTS.md: File Index table and the invariant counts around it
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
const replaceOnce = (re, to, label) => {
  const before = agents;
  agents = agents.replace(re, to);
  if (agents === before) console.log('  (no change) ' + label);
};
replaceOnce(/\*\*\d+ pages: 2 hubs \+ \d+ guides\.\*\*/, `**${pages} pages: 2 hubs + ${guides.length} guides.**`, 'page count');
replaceOnce(/on all \d+ pages/g, `on all ${pages} pages`, 'on all pages');
replaceOnce(/\| \*\*Guides\*\* \| \d+ `\.html` files, one per technology\. \|/, `| **Guides** | ${guides.length} \`.html\` files, one per technology. |`, 'guides row');
replaceOnce(/unique across all \d+ pages/, `unique across all ${pages} pages`, 'title uniqueness');
replaceOnce(/Header lockup is identical on all \d+ pages\./, `Header lockup is identical on all ${pages} pages.`, 'lockup');
replaceOnce(/listing all \d+ guides/, `listing all ${guides.length} guides`, 'dropdown');
replaceOnce(/so all \d+\n  pages have exactly one skip target/, `so all ${allPages}\n  pages have exactly one skip target`, 'skip target');
replaceOnce(/reports a false mismatch on all \d+\n(?=guides\.)/, `reports a false mismatch on all ${guides.length}\n`, 'per-guide mismatch');
replaceOnce(/— \d+ chapters \+ \d+\nsubsections = \d+/, `— ${totCh} chapters + ${totSub}\nsubsections = ${topicsTotal}`, 'library totals');
replaceOnce(/Runs `check-guide\.js` across all \d+ and summarises/, `Runs \`check-guide.js\` across all ${guides.length} and summarises`, 'run-all-guides');
replaceOnce(/topics\.html.*?"[\d,]+ topics"/, (m) => m.replace(/"[\d,]+ topics"/, `"${fmt(topicsTotal)} topics"`), 'topics.html claim');
replaceOnce(/would check \d+ pages/, `would check ${pages} pages`, 'finalcheck');
const startMarker = '## File Index\n\n';
const endMarker = '\n## Tech Stack Summary';
const start = agents.indexOf(startMarker), end = agents.indexOf(endMarker, start);
if (start < 0 || end < 0) throw new Error('AGENTS.md File Index markers not found');
const header = `${guides.length} guides, ${topicsTotal} topics, ${totCode} code samples, ~${mb} MB. The **Guide** column is the visible h1 band. Measured 2026-11-30 by \`build/tmp/make-index.js\`, which counts a topic as a chapter plus its subsections and a code sample as a well-formed \`<div class="codeWrap"><pre><code>\` block.`;
agents = agents.slice(0, start) + startMarker + header + '\n\n' + table + '\n\n' + agents.slice(end + 1);
put('AGENTS.md', agents);

console.log('catalog rows added: ' + catalogAdded + ', icons added: ' + iconAdded + ', stacks added: ' + stacksAdded);
console.log('index cards added: ' + cardsAdded + ', stack chips added: ' + chipsAdded);
console.log('topics tree: ' + guideCount + ' guides, ' + fmt(totalTopics) + ' topics');
console.log('sitemap URLs: ' + (allHtml.length + 2));
console.log('AGENTS.md: ' + guides.length + ' guides, ' + topicsTotal + ' topics, ' + totCode + ' code samples, ~' + mb + ' MB');
if (!write) console.log('dry run — pass --write to commit these changes');
