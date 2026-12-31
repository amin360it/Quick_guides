'use strict';
/*
 xx-wire-hubs.js - regenerate cat-<id>.html pages and wire index.html to the
 current GUIDES_CATALOG: tiles, category sections/cards, aggregate stats,
 search placeholder, drawer count, and JSON-LD (ItemList + counts).
*/
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');

const shell = fs.readFileSync(path.join(ROOT, 'assets', 'shell.js'), 'utf8');
const catalog = eval(shell.match(/var GUIDES_CATALOG = (\[[\s\S]*?\n\]);/)[1]);
const HUES = {
  'web-basics': 200, foundations: 212, languages: 268, frontend: 176, frameworks: 148,
  mobile: 232, architecture: 28, data: 248, devops: 8, networking: 190,
  wordpress: 292, payments: 122, ai: 326, 'game-development': 44,
};
const ICONS = {
  'web-basics': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  foundations: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
  languages: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
  frontend: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  frameworks: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  mobile: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18.5h4"/>',
  architecture: '<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/><path d="M10 6h4a2 2 0 0 1 2 2v7"/>',
  data: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  devops: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/>',
  networking: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.4 11 15.6 7.2M8.4 13l7.2 3.8"/>',
  wordpress: '<circle cx="12" cy="12" r="9"/><path d="M8 8l2 8 2-5 2 5 2-8"/>',
  payments: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9h19"/>',
  ai: '<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M10 3v3M14 3v3M10 18v3M14 18v3M3 10h3M3 14h3M18 10h3M18 14h3"/>',
  'game-development': '<path d="M6 12h4M8 10v4"/><path d="M15 11h.01M18 13h.01"/><path d="M7 7h10a4 4 0 0 1 3.7 5.5l-1.1 2.8A2 2 0 0 1 17.8 17l-1.3-.5a2 2 0 0 0-1.5 0l-1 .4a3 3 0 0 1-2 0l-1-.4a2 2 0 0 0-1.5 0l-1.3.5a2 2 0 0 1-1.8-1.7l-1.1-2.8A4 4 0 0 1 7 7Z"/>',
};
const BLURBS = {
  networking: 'From cabling and routing to SD-WAN, security, data center fabrics and day-2 operations.',
  devops: 'The infrastructure track: version control, hosting, servers, containers, automation and delivery.',
  foundations: 'Programming foundations, complex algorithms and the self-paced software engineering curriculum.',
  'web-basics': 'The web platform from first principles: HTML, CSS, lightweight frameworks and publishing.',
  data: 'Data analysis, scientific computing, business intelligence and spreadsheet automation.',
  ai: 'AI engineering, machine learning frameworks, generative systems and modern AI tooling.',
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function unesc(s) {
  return String(s).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&rsquo;/g, '’').replace(/&mdash;/g, '—').replace(/&middot;/g, '·');
}
function stats(file) {
  const s = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const main = s.slice(s.indexOf('<main id="content">'), s.lastIndexOf('</main>'));
  const h2 = (main.match(/<h2 [^>]*data-toc/g) || []).length;
  const h3 = (main.match(/<h3 [^>]*data-toc/g) || []).length;
  const code = (main.match(/<div class="codeWrap"><pre><code>/g) || []).length;
  const dm = s.match(/<meta name="description" content="([^"]*)"/);
  return { chapters: h2, topics: h2 + h3, code, desc: dm ? unesc(dm[1]) : '' };
}

const catData = [];
const TOTALS = { guides: 0, chapters: 0, topics: 0, code: 0 };
for (const c of catalog) {
  const items = c.guides.map(([file, label]) => {
    const st = stats(file);
    TOTALS.guides++; TOTALS.chapters += st.chapters; TOTALS.topics += st.topics; TOTALS.code += st.code;
    return { file, label, ...st };
  });
  catData.push({ ...c, hue: HUES[c.id] || 200, icon: ICONS[c.id] || ICONS.devops, items });
}
const fmt = (v) => v.toLocaleString('en-US');

const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const HEAD_FULL = indexHtml.slice(0, indexHtml.indexOf('<main id="content"'));
const FOOTER = indexHtml.slice(indexHtml.indexOf('<footer'));

function card(cat, it) {
  const short = it.desc.length > 140 ? it.desc.slice(0, 137).replace(/\s+\S*$/, '') + '...' : it.desc;
  return `      <article class="am-card" data-cat="${esc(cat.id)}" data-file="${esc(it.file)}" style="--cat-hue:${cat.hue}">
        <a class="am-card-top" href="${esc(it.file)}">
          <span class="am-card-ic">${esc(it.label.trim().charAt(0).toUpperCase())}</span>
          <span class="am-card-body">
            <span class="am-card-h"><strong>${esc(it.label)}</strong></span>
            <span class="am-card-p">${esc(short)}</span>
          </span>
        </a>
        <span class="am-card-f"><span>${it.topics} topics</span><a class="am-go" href="${esc(it.file)}">Open guide &rsaquo;</a></span>
      </article>`;
}

// ---------------- 1. regenerate category pages -----------------------------
for (const cat of catData) {
  const tt = cat.items.reduce((a, b) => a + b.topics, 0);
  const title = cat.name + ' Guides - Category';
  const labels = cat.items.map((x) => x.label);
  const encLen = (x) => esc(x).length;
  let desc = `${cat.name} guides on Amin 360iT: ${cat.items.length} guides and ${fmt(tt)} topics`;
  // Build a unique 140-160 char (measured after escaping) description.
  for (const label of labels) {
    if (encLen(desc) >= 144) break;
    const part = (desc.endsWith('topics') ? ' including ' : ', ') + label;
    if (encLen(desc + part) <= 147) desc += part;
  }
  desc = desc.replace(/[,;:\s]+$/, '') + (desc.includes('including') ? ' and more.' : '.');
  while (encLen(desc) < 140) {
    const next = desc.replace(/\.$/, '') + ' Browse this category from one page.';
    if (encLen(next) > 158) break;
    desc = next;
  }
  while (encLen(desc) > 158) {
    const words = desc.replace(/\.$/, '').split(' ');
    words.pop();
    while (/\b(and|with|of|the|in|for|to|or|more|including)$/i.test(words[words.length - 1])) words.pop();
    desc = words.join(' ').replace(/[,;:\s]+$/, '') + '.';
  }
  const url = `https://amin360it.github.io/quick-guides/cat-${esc(cat.id)}.html`;
  const hero = 'https://amin360it.github.io/quick-guides/assets/brand/hero.jpg';
  const iconData = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%2303122f'/%3E%3Cpath d='M16 6 L26 26 H21.6 L19.4 21.4 H12.6 L10.4 26 H6 Z M14.2 17.6 H17.8 L16 13.8 Z' fill='%2300d1ff'/%3E%3C/svg%3E";
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url + '#collection',
        name: title, description: desc, url, inLanguage: 'en',
        isPartOf: { '@id': 'https://amin360it.github.io/quick-guides/index.html#website' },
        numberOfItems: cat.items.length,
      },
      {
        '@type': 'ItemList', name: cat.name + ' guides', numberOfItems: cat.items.length,
        itemListElement: cat.items.map((it, i) => ({
          '@type': 'ListItem', position: i + 1, name: it.label,
          url: 'https://amin360it.github.io/quick-guides/' + it.file,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://amin360it.github.io/quick-guides/index.html' },
          { '@type': 'ListItem', position: 2, name: cat.name, item: url },
        ],
      },
    ],
  };
  const header = HEAD_FULL
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${url}">`)
    .replace(/<meta property="og:type" content="[^"]*"/, '<meta property="og:type" content="website">')
    .replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${esc(title)}">`)
    .replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${esc(desc)}">`)
    .replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${url}">`)
    .replace(/<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${esc(title)}">`)
    .replace(/<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${esc(desc)}">`)
    .replace('<meta property="og:image"', `<meta name="twitter:image" content="${hero}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Amin360iT Quick Guides">\n<meta name="author" content="Amin360iT">\n<meta name="theme-color" content="#f4f8fd" media="(prefers-color-scheme: light)">\n<link rel="manifest" href="manifest.json">\n<link rel="apple-touch-icon" href="${iconData}">\n<script type="application/ld+json">${JSON.stringify(ld)}</script>\n<meta property="og:image"`)
    .replace(/<span class="logo-page">[^<]*<\/span>/, `<span class="logo-page">${esc(cat.name)}</span>`)
    .replace(/placeholder="Search [^"]*"/, `placeholder="Search ${TOTALS.guides} guides"`);
  const body = `<main id="content" class="am-main">
  <section class="am-hero am-hero-sm" id="hero">
    <p class="am-eyebrow"><a href="index.html">All categories</a> / ${esc(cat.name)}</p>
    <h1 class="am-h1">${esc(cat.name)}</h1>
    <p class="am-hero-p">${cat.items.length} guides &middot; ${fmt(tt)} topics. Pick a guide and start reading, or <a href="index.html">browse all categories</a>.</p>
  </section>
  <section class="am-band" id="cat-${esc(cat.id)}" data-cat="${esc(cat.id)}" aria-labelledby="band-h-${esc(cat.id)}">
    <div class="am-band-head">
      <h2 class="am-h2" id="band-h-${esc(cat.id)}">${esc(cat.name)} guides</h2>
      <p class="am-band-p">All guides in this category, kept at root for easy linking.</p>
    </div>
    <div class="am-cards">
${cat.items.map((it) => card(cat, it)).join('\n')}
    </div>
  </section>
</main>
`;
  fs.writeFileSync(path.join(ROOT, 'cat-' + cat.id + '.html'), header + body + FOOTER, 'utf8');
}
console.log('category pages regenerated:', catData.length);

// ---------------- 2. index.html -------------------------------------------
let idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const tiles = catData.map((c) => {
  const tt = c.items.reduce((a, b) => a + b.topics, 0);
  return `      <a class="am-tile" href="cat-${esc(c.id)}.html" style="--cat-hue:${c.hue}">
              <span class="am-tile-ic"><svg class="am-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c.icon}</svg></span>
              <span class="am-tile-b">
                <strong>${esc(c.name)}</strong>
                <span class="am-tile-n">${c.items.length} guides &middot; ${fmt(tt)} topics</span>
              </span>
              <span class="am-tile-arrow" aria-hidden="true">&rsaquo;</span>
            </a>`;
}).join('\n');

function makeSection(cat) {
  const cards = cat.items.map((it) => card(cat, it)).join('\n');
  return `  <section class="am-band" id="cat-${esc(cat.id)}" data-cat="${esc(cat.id)}" aria-labelledby="band-h-${esc(cat.id)}">
    <div class="am-band-head reveal">
      <h2 class="am-h2" id="band-h-${esc(cat.id)}"><a href="cat-${esc(cat.id)}.html" style="color:inherit;text-decoration:none">${esc(cat.name)}</a></h2>
      <p class="am-band-p">${esc(BLURBS[cat.id] || `Guides in ${cat.name}.`)} <a href="cat-${esc(cat.id)}.html">View category page &rsaquo;</a></p>
    </div>
    <div class="am-cards">
${cards}
    </div>
  </section>`;
}

// replace tiles
const tStart = idx.indexOf('<div class="am-tiles">');
const tEnd = idx.indexOf('</div>', idx.indexOf('href="cat-game-development.html"', tStart)) + 6;
if (tStart < 0 || tEnd < 6) throw new Error('tiles markers not found');
idx = idx.slice(0, tStart) + `<div class="am-tiles">\n${tiles}\n    </div>` + idx.slice(tEnd);

// replace all category band sections
const sStart = idx.indexOf('<section class="am-band" id="cat-web-basics"');
const sEnd = idx.indexOf('<footer', sStart);
if (sStart < 0 || sEnd < 0) throw new Error('section markers not found');
const sections = catData.map(makeSection).join('\n\n');
idx = idx.slice(0, sStart) + sections + '\n\n' + idx.slice(sEnd);

// hero + stats + misc counts
idx = idx.replace(/<h1 class="am-h1">Amin360iT<br><span>Quick Guides<\/span><\/h1>\s*<p class="am-hero-p">[\s\S]*?<\/p>/,
  `<h1 class="am-h1">Amin360iT<br><span>Quick Guides</span></h1>\n    <p class="am-hero-p">${TOTALS.guides} complete guides, from first principles to deployment. Read them in order, jump to any chapter, copy any of the ${fmt(TOTALS.code)} code samples. No account, no signups.</p>`);
idx = idx.replace(/<ul class="am-stats">[\s\S]*?<\/ul>/, `<ul class="am-stats">
      <li><b>${TOTALS.guides}</b><span>guides</span></li>
      <li><b>${fmt(TOTALS.topics)}</b><span>linked topics</span></li>
      <li><b>${fmt(TOTALS.code)}</b><span>code samples</span></li>
      <li><b>${catalog.length}</b><span>categories</span></li>
    </ul>`);
idx = idx.replace(/placeholder="Search [\d,]+ guides"/g, `placeholder="Search ${TOTALS.guides} guides"`);
idx = idx.replace(/All [\d,]+ topics/g, `All ${fmt(TOTALS.topics)} topics`);
idx = idx.replace(/Search [\d,]+ guides/g, `Search ${TOTALS.guides} guides`);
idx = idx.replace(/<title>[^<]+<\/title>/, `<title>Amin 360iT — ${TOTALS.guides} Free Software, Web &amp; Engineering Guides</title>`);
idx = idx.replace(/content="Browse [\d,]+ free guides/, `content="Browse ${TOTALS.guides} free guides`);

// JSON-LD: counts + ItemList from catalog
const ldStart = idx.indexOf('<script type="application/ld+json">');
const ldEnd = idx.indexOf('</script>', ldStart) + '</script>'.length;
if (ldStart < 0) throw new Error('JSON-LD missing');
const ld = JSON.parse(idx.slice(ldStart + '<script type="application/ld+json">'.length, ldEnd - '</script>'.length));
for (const node of ld['@graph']) {
  if (node['@type'] === 'WebSite') {
    node.description = `${TOTALS.guides} self-contained HTML guides, entirely offline. ${fmt(TOTALS.chapters)} chapters, ${fmt(TOTALS.topics)} linked topics and ${fmt(TOTALS.code)} code samples, covering languages, frameworks, databases, networking, AI and web fundamentals.`;
  }
  if (node['@type'] === 'CollectionPage') {
    node.name = `Amin 360iT Quick Guides - ${TOTALS.guides} Offline Developer Guides`;
    node.description = `${TOTALS.guides} self-contained HTML guides across ${catalog.length} categories. ${fmt(TOTALS.topics)} linked topics and ${fmt(TOTALS.code)} code samples, offline.`;
    node.numberOfItems = TOTALS.guides;
  }
  if (node['@type'] === 'ItemList') {
    node.name = 'All guides';
    node.itemListElement = [];
    let pos = 1;
    for (const c of catData) for (const it of c.items) {
      node.itemListElement.push({
        '@type': 'ListItem', position: pos++, name: it.label,
        url: 'https://amin360it.github.io/quick-guides/' + it.file,
      });
    }
  }
}
idx = idx.slice(0, ldStart) + '<script type="application/ld+json">' + JSON.stringify(ld) + '</script>' + idx.slice(ldEnd);

// drawer category buttons: ensure every category present
for (const c of catData) {
  const needle = `data-jump-cat="${c.id}"`;
  if (!idx.includes(needle)) {
    idx = idx.replace('<p class="am-drawer-l">Browse by category</p>',
      `<p class="am-drawer-l">Browse by category</p>\n    <button class="am-drawer-a" ${needle}>${esc(c.name)}</button>`);
  }
}

fs.writeFileSync(path.join(ROOT, 'index.html'), idx, 'utf8');
console.log('index.html wired:', JSON.stringify(TOTALS), 'ItemList', ld['@graph'].find((x) => x['@type'] === 'ItemList').itemListElement.length);
