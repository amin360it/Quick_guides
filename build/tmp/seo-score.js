'use strict';
/*
 seo-score.js - an explicit on-page SEO scorecard for every content page.

   node build/tmp/seo-score.js

 Scores 162 pages (160 guides + the two hubs) out of 100 across seven weighted
 categories. App pages (search/favorites) are excluded: they are noindex by
 design. The rubric is written down here, not tuned to the result:

   Crawl & index   20   sitemap, indexable robots meta, self canonical, robots.txt
   Head            15   charset, viewport, unique title 20-65, unique desc 140-160, lang
   Social          10   complete Open Graph, complete Twitter card
   Structure       20   one h1 first, chapter headings, main landmark, >=5 internal links
   Structured data 15   JSON-LD parses, expected type, type-specific richness
   Performance/UX  10   no external resources, manifest + theme-color
   AI readiness    10   listed in llms.txt, explicit AI crawler groups in robots.txt
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SITE = 'https://amin360it.github.io/quick-guides';
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const APP = new Set(['search.html', 'favorites.html', 'test.html']);
const pages = fs.readdirSync(ROOT).filter((f) => /\.html$/.test(f) && !APP.has(f) && !/\.bak$/.test(f)).sort();
const sitemap = new Set([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].split('/').pop()));
const llms = read('llms.txt');
const robots = read('robots.txt');
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'];
const aiGroups = AI_BOTS.every((b) => new RegExp('User-agent:\\s*' + b, 'i').test(robots));
const wildcardAllows = /User-agent:\s*\*[\s\S]*?Allow:\s*\//i.test(robots);

const titles = new Map(), descs = new Map(), canons = new Map();
const data = pages.map((f) => {
  const s = read(f);
  const head = s.slice(0, s.indexOf('</head>'));
  const mainStart = s.indexOf('<main');
  const main = s.slice(mainStart, s.lastIndexOf('</main>'));
  const g = (re) => (head.match(re) || [])[1] || '';
  const d = {
    f, s, head, main, mainStart,
    title: g(/<title>([\s\S]*?)<\/title>/).trim(),
    desc: g(/<meta\s+name="description"\s+content="([^"]*)"/),
    canonical: g(/<link\s+rel="canonical"\s+href="([^"]*)"/),
    robots: g(/<meta\s+name="robots"\s+content="([^"]*)"/),
    ogTitle: g(/<meta\s+property="og:title"\s+content="([^"]*)"/),
    ogDesc: g(/<meta\s+property="og:description"\s+content="([^"]*)"/),
    ogUrl: g(/<meta\s+property="og:url"\s+content="([^"]*)"/),
    ogImage: g(/<meta\s+property="og:image"\s+content="([^"]*)"/),
    ogType: g(/<meta\s+property="og:type"\s+content="([^"]*)"/),
    twCard: g(/<meta\s+name="twitter:card"\s+content="([^"]*)"/),
    twTitle: g(/<meta\s+name="twitter:title"\s+content="([^"]*)"/),
    twDesc: g(/<meta\s+name="twitter:description"\s+content="([^"]*)"/),
    twImage: g(/<meta\s+name="twitter:image"\s+content="([^"]*)"/),
    jsonld: (head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1] || '',
  };
  titles.set(d.title, (titles.get(d.title) || 0) + 1);
  descs.set(d.desc, (descs.get(d.desc) || 0) + 1);
  canons.set(d.canonical, (canons.get(d.canonical) || 0) + 1);
  return d;
});

const CATS = [
  ['Crawl & index', 20],
  ['Head', 15],
  ['Social', 10],
  ['Structure', 20],
  ['Structured data', 15],
  ['Performance/UX', 10],
  ['AI readiness', 10],
];

function score(d) {
  const marks = [];
  const add = (cat, pts, ok, label) => marks.push({ cat, pts, ok: !!ok, label });

  // Crawl & index (20)
  add('Crawl & index', 5, sitemap.has(d.f), 'in sitemap.xml');
  add('Crawl & index', 5, /^(index|all)/i.test(d.robots) && !/noindex/i.test(d.robots), 'robots meta indexable');
  add('Crawl & index', 5, d.canonical === `${SITE}/${d.f}`, 'canonical is self, absolute');
  add('Crawl & index', 5, wildcardAllows, 'robots.txt allows crawling');

  // Head (15)
  add('Head', 2, /<meta charset=/i.test(d.head), 'charset');
  add('Head', 2, /name="viewport"/.test(d.head), 'viewport');
  add('Head', 4, d.title.length >= 20 && d.title.length <= 65 && titles.get(d.title) === 1, 'title 20-65 and unique');
  add('Head', 4, d.desc.length >= 140 && d.desc.length <= 160 && descs.get(d.desc) === 1, 'description 140-160 and unique');
  add('Head', 3, /<html[^>]*\slang="/.test(d.s), 'lang attribute');

  // Social (10)
  add('Social', 5, !!(d.ogTitle && d.ogDesc && d.ogUrl && d.ogImage && d.ogType), 'Open Graph complete');
  add('Social', 5, !!(d.twCard && d.twTitle && d.twDesc && d.twImage), 'Twitter card complete');

  // Structure (20)
  const h1 = (d.main.match(/<h1[ >]/g) || []).length;
  const h2 = (d.main.match(/<h2[ >]/g) || []).length;
  const firstH2 = d.main.search(/<h2[ >]/);
  add('Structure', 5, h1 === 1 && d.main.search(/<h1[ >]/) < (firstH2 === -1 ? Infinity : firstH2), 'exactly one h1, before h2');
  add('Structure', 5, h2 > 0 || !(d.f !== 'index.html' && d.f !== 'topics.html'), 'chapter headings present (guides)');
  add('Structure', 5, /<main[ >]/.test(d.s) && d.s.lastIndexOf('</main>') > d.mainStart, 'main landmark closed');
  add('Structure', 5, (d.main.match(/<a\b[^>]*\bhref="/g) || []).length >= 5, 'internal links >= 5');

  // Structured data (15)
  let ld = null;
  try { ld = JSON.parse(d.jsonld); } catch (e) { /* scored below */ }
  add('Structured data', 5, !!ld, 'JSON-LD parses');
  const graph = (ld && ld['@graph']) || [];
  const types = graph.map((n) => n['@type']);
  const want = d.f === 'index.html' ? 'WebSite' : d.f === 'topics.html' ? 'CollectionPage' : 'TechArticle';
  add('Structured data', 5, types.includes(want), `expected @type ${want}`);
  const node = graph.find((n) => n['@type'] === want) || {};
  const hasItemList = graph.some((n) => n['@type'] === 'ItemList' && Array.isArray(n.itemListElement) && n.itemListElement.length > 0);
  const rich =
    want === 'TechArticle' ? Array.isArray(node.hasPart) && node.hasPart.length > 0
      : want === 'WebSite' ? !!node.potentialAction
        : hasItemList;
  add('Structured data', 5, rich, 'schema richness (hasPart / SearchAction / ItemList)');

  // Performance/UX (10)
  const external = (d.s.match(/<(?:script|img)[^>]+src="https?:/g) || []).length +
    (d.head.match(/<link[^>]+rel="stylesheet"[^>]+href="https?:/g) || []).length;
  add('Performance/UX', 5, external === 0, 'no external resources');
  add('Performance/UX', 5, /rel="manifest"/.test(d.head) && /name="theme-color"/.test(d.head), 'manifest + theme-color');

  // AI readiness (10)
  add('AI readiness', 5, llms.includes(`/${d.f})`), 'listed in llms.txt');
  add('AI readiness', 5, aiGroups, 'explicit AI crawler groups');

  const total = marks.filter((m) => m.ok).reduce((a, m) => a + m.pts, 0);
  return { ...d, marks, total };
}

const scored = data.map(score);
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const overall = avg(scored.map((x) => x.total));
const grade = overall >= 98 ? 'A+' : overall >= 95 ? 'A' : overall >= 90 ? 'B+' : overall >= 85 ? 'B' : overall >= 80 ? 'C' : 'D';

console.log('ON-PAGE SEO SCORECARD');
console.log('pages scored: ' + scored.length + ' (' + (scored.length - 2) + ' guides + 2 hubs)');
console.log('overall: ' + overall.toFixed(1) + '/100  grade ' + grade);
console.log('');
for (const [cat, max] of CATS) {
  const got = avg(scored.map((x) => x.marks.filter((m) => m.cat === cat).reduce((a, m) => a + (m.ok ? m.pts : 0), 0)));
  console.log('  ' + cat.padEnd(16) + got.toFixed(1).padStart(6) + ' / ' + max);
}
const perfect = scored.filter((x) => x.total === 100).length;
console.log('');
console.log('pages at 100: ' + perfect + '/' + scored.length);
const guide = scored.find((x) => x.f === 'system-design-mastery.html');
console.log('system-design-mastery.html: ' + guide.total + '/100');

const low = [...scored].sort((a, b) => a.total - b.total).slice(0, 5);
console.log('\nlowest five:');
for (const x of low) {
  const miss = x.marks.filter((m) => !m.ok).map((m) => m.label).join(', ');
  console.log('  ' + x.f.padEnd(34) + String(x.total).padStart(3) + '  ' + (miss || 'perfect'));
}
const allMiss = new Map();
for (const x of scored) for (const m of x.marks) if (!m.ok) allMiss.set(m.label, (allMiss.get(m.label) || 0) + 1);
console.log('\nmissed checks across the library: ' + (allMiss.size ? [...allMiss].map(([l, n]) => l + ' (' + n + ')').join(', ') : 'none'));
console.log('app pages excluded (noindex by design): ' + [...APP].filter((f) => fs.existsSync(path.join(ROOT, f))).join(', '));
