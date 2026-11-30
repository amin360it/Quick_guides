// Generate the five Rust web framework guides from authored content sources.
// Usage: node gen-rust-frameworks.js [--write]
// Dry run by default. Every output is checked before any file is written.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const write = process.argv.includes('--write');
const names = ['axum', 'actix-web', 'rocket', 'warp', 'salvo'];
const tpl = fs.readFileSync(path.join(root, 'rust-programming.html'), 'utf8');

const oldTitle = 'Rust Programming - Ownership, Borrowing and Cargo';
const oldDesc = /<meta name="description" content="([^"]*)"/.exec(tpl)[1];
const oldFile = 'rust-programming.html';
const SITE = 'https://amin360it.github.io/quick-guides';
const DATE_MODIFIED = '2026-11-29';

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripTags = (s) => String(s).replace(/<[^>]+>/g, '').trim();

function slice(from, to) {
  const a = tpl.indexOf(from), b = tpl.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('template marker not found: ' + from);
  return tpl.slice(a, b + to.length);
}

const headTpl = slice('<head>', '</head>');
const headerTpl = slice('<header class="top">', '</header>');
const toTop = slice('<button id="toTop"', '</button>');
const footerTpl = slice('<footer>', '</footer>');

function buildHead(m, body) {
  const url = `${SITE}/${m.file}`;
  const hero = `${SITE}/assets/brand/hero.jpg`;
  const hasPart = m.chapters.map((c) => ({
    '@type': 'WebPageElement',
    name: stripTags(c.title),
    url: `${url}#${c.id}`,
  }));
  const plain = body.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
  const wordCount = (plain.match(/\S+/g) || []).length;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        '@id': `${url}#article`,
        headline: m.title,
        name: m.title,
        description: m.description,
        inLanguage: 'en',
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        image: hero,
        author: { '@type': 'Organization', name: 'Amin360iT', url: SITE },
        publisher: {
          '@type': 'Organization',
          name: 'Amin360iT',
          url: SITE,
          logo: { '@type': 'ImageObject', url: `${SITE}/assets/brand/logo.png` },
        },
        datePublished: '2026-01-01',
        dateModified: DATE_MODIFIED,
        articleSection: m.catName,
        keywords: [m.subject, m.catName],
        wordCount,
        proficiencyLevel: 'Beginner',
        isAccessibleForFree: true,
        hasPart,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/index.html` },
          { '@type': 'ListItem', position: 2, name: m.catName, item: `${SITE}/index.html#cat-${m.catId}` },
          { '@type': 'ListItem', position: 3, name: m.title, item: url },
        ],
      },
    ],
  };
  let out = headTpl
    .split(oldDesc).join(m.description)
    .split(oldTitle).join(m.title)
    .split(oldFile).join(m.file);
  const sectionTag = `<meta property="article:section" content="${esc(m.catName)}">`;
  if (!out.includes('<meta property="article:section" content="Foundations">')) throw new Error('article section marker not found');
  out = out.replace('<meta property="article:section" content="Foundations">', sectionTag);
  out = out.replace(
    '<meta property="article:modified_time" content="2026-10-02">',
    `<meta property="article:modified_time" content="${DATE_MODIFIED}">`
  );
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
  return out;
}

function buildHeader(m) {
  const mark = '<span class="logo-page">WordPress Plugin</span>';
  if (!headerTpl.includes(mark)) throw new Error('header lockup marker not found');
  return headerTpl.replace(mark, '<span class="logo-page">' + esc(m.subject) + '</span>');
}

function buildNav(m) {
  let out = '<aside id="sidebar"><div id="searchWrap">\n  <input id="search" type="text" placeholder="Search topics / chapters...">\n  </div>\n  <div id="tocCount"></div>\n  <nav id="toc" aria-label="Table of contents"><ul>\n';
  for (const c of m.chapters) {
    out += `<li class="chapter open"><span class="arrow">▸</span><a href="#${c.id}" data-target="${c.id}">${esc(c.title)}</a><ul>\n`;
    for (const s of c.sections) {
      out += `<li><a href="#${s.id}" data-target="${s.id}">${esc(s.title)}</a></li>\n`;
    }
    out += '</ul></li>\n';
  }
  return out + '</ul></nav>\n</aside>';
}

function buildSections(m) {
  let out = '';
  for (const c of m.chapters) {
    const links = c.sections.map((s) => `<a href="#${s.id}">${esc(s.title)}</a>`).join('');
    out += `<section class="chapter">\n`;
    out += `<h2 id="${c.id}" data-toc>${esc(c.title)}</h2>\n`;
    out += `<div class="ch-toc"><button type="button" class="ch-toc-head" aria-expanded="true"><span class="arrow">▸</span>Contents &middot; ${esc(c.title)}</button><div class="ch-toc-list">${links}</div></div>\n`;
    out += `<p class="topic-desc">${c.desc}</p>\n`;
    for (const s of c.sections) {
      out += `<h3 id="${s.id}" data-toc>${esc(s.title)}</h3>\n`;
      out += `<p class="topic-desc">${s.desc}</p>\n`;
      for (const sub of s.subs) {
        out += `<h4 id="${sub.id}">${esc(sub.title)}</h4>\n`;
        out += `<p>${sub.prose}</p>\n`;
        if (sub.code) out += `<div class="codeWrap"><pre><code>${sub.code}</code></pre></div>\n`;
        if (sub.callout) {
          const k = sub.callout;
          if (!['tip', 'warn', 'note'].includes(k.type)) throw new Error('bad callout type ' + k.type);
          out += `<div class="${k.type}"><strong>${esc(k.title)}.</strong> ${k.text}</div>\n`;
        }
      }
    }
    out += '</section>\n';
  }
  return out.trimEnd();
}

function buildGuide(m) {
  const h2 = m.chapters.length;
  const h3 = m.chapters.reduce((n, c) => n + c.sections.length, 0);
  const h4 = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.length, 0), 0);
  const code = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.filter((x) => x.code).length, 0), 0);
  const band = `${h2} chapters &middot; ${h2 + h3} topics &middot; ${code} code samples &middot; works offline`;
  const footer = footerTpl.replace('<strong>Rust Programming.</strong>', '<strong>' + esc(m.subject) + '.</strong>');
  const sections = buildSections(m);
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark" data-mode="default">
${buildHead(m, sections)}

<body>
  <a class="am-skip" href="#content">Skip to content</a>

${buildHeader(m)}

${buildNav(m)}

<main id="content">
<h1 class="am-band">
      <span class="am-band-t">${esc(m.bandTitle)}</span>
      <span class="am-band-s">${band}</span>
    </h1>
${sections}
</main>

${toTop}

${footer}

<script src="assets/shell.js" defer></script>
</body>
</html>
`;
}

function check(file, html, m) {
  const problems = [];
  const ct = (re) => (html.match(re) || []).length;
  const h2 = m.chapters.length;
  const h3 = m.chapters.reduce((n, c) => n + c.sections.length, 0);
  const h4 = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.length, 0), 0);
  const code = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.filter((x) => x.code).length, 0), 0);
  const band = (html.match(/<span class="am-band-s">([^<]*)<\/span>/) || [, ''])[1];
  const nums = band.match(/(\d+) chapters &middot; (\d+) topics &middot; (\d+) code samples/);
  if (ct(/<h1[ >]/g) !== 1) problems.push('h1 count');
  if (ct(/<section class="chapter">/g) !== h2) problems.push('section count');
  if (ct(/<h2 [^>]*\sdata-toc(?=[\s>])/g) !== h2) problems.push('h2 data-toc');
  if (ct(/<h3 [^>]*\sdata-toc(?=[\s>])/g) !== h3) problems.push('h3 data-toc');
  if (ct(/<h4[ >]/g) !== h4) problems.push('h4 count');
  if (ct(/<div class="codeWrap"><pre><code>/g) !== code) problems.push('code openers');
  if (ct(/<\/code><\/pre><\/div>/g) !== code) problems.push('code closers');
  if (ct(/<div class="ch-toc">/g) !== h2) problems.push('ch-toc count');
  if (ct(/<nav id="toc"/g) !== 1) problems.push('nav count');
  if (!nums || +nums[1] !== h2 || +nums[2] !== h2 + h3 || +nums[3] !== code) problems.push('band counts');
  const ids = [...html.matchAll(/<([a-z0-9]+)[^>]*\sid="([^"]+)"/g)].map((x) => x[2]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) problems.push('duplicate ids: ' + [...new Set(dup)].join(','));
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
  if (desc.length < 148 || desc.length > 156) problems.push('description length ' + desc.length);
  const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  const tags = (head.match(/<(meta|link|title|script)\b/g) || []).length;
  if (tags !== 34) problems.push('head tags ' + tags);
  const sectionTag = (head.match(/<meta property="article:section" content="([^"]*)"/) || [, ''])[1];
  if (sectionTag !== m.catName) problems.push('article:section ' + sectionTag);
  try {
    const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(head)[1];
    const ld = JSON.parse(raw);
    const article = ld['@graph'].find((n) => n['@type'] === 'TechArticle');
    const crumbs = ld['@graph'].find((n) => n['@type'] === 'BreadcrumbList');
    if (article.articleSection !== m.catName) problems.push('JSON-LD articleSection');
    if (!Array.isArray(article.hasPart) || article.hasPart.length !== h2) problems.push('JSON-LD hasPart');
    if (!article.keywords.includes(m.subject) || !article.keywords.includes(m.catName)) problems.push('JSON-LD keywords');
    if (!(article.wordCount > 0)) problems.push('JSON-LD wordCount');
    if (crumbs.itemListElement[1].item !== `${SITE}/index.html#cat-${m.catId}`) problems.push('JSON-LD breadcrumb');
  } catch (e) {
    problems.push('JSON-LD: ' + e.message);
  }
  if (html.includes('${')) problems.push('unresolved template interpolation');
  if (/&amp;(amp|lt|gt|quot|middot|nbsp|mdash);/.test(html)) problems.push('double-escaped entity');
  const bad = [];
  for (const block of html.match(/<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g) || []) {
    const body = block.replace(/^<div class="codeWrap"><pre><code>/, '').replace(/<\/code><\/pre><\/div>$/, '');
    if (/<(?:[A-Za-z!/])/.test(body)) bad.push('raw tag: ' + body.slice(0, 120));
    if (/&(?!amp;|lt;|gt;|quot;|#\d+;)/.test(body)) bad.push('bare ampersand: ' + body.slice(0, 120));
  }
  if (bad.length) problems.push('code escaping: ' + bad.slice(0, 3).join(' | '));
  console.log((problems.length ? 'FAIL ' : 'OK   ') + file + ' h2=' + h2 + ' h3=' + h3 + ' h4=' + h4 + ' code=' + code + ' head=' + tags);
  return problems;
}

const outputs = [];
let failed = false;
for (const name of names) {
  const m = require('../newguides/' + name + '.content.js');
  const html = buildGuide(m);
  const problems = check(m.file, html, m);
  if (problems.length) { failed = true; problems.forEach((p) => console.log('   - ' + p)); }
  outputs.push({ file: m.file, html });
}
if (failed) { console.error('refusing to write: guard failed'); process.exit(1); }

if (write) {
  const bakDir = path.join(root, 'build/bak/h4');
  fs.mkdirSync(bakDir, { recursive: true });
  for (const out of outputs) {
    const target = path.join(root, out.file);
    if (fs.existsSync(target)) {
      const bak = path.join(bakDir, out.file + '.before-' + Date.now());
      fs.writeFileSync(bak, fs.readFileSync(target));
      console.log('backup', path.relative(root, bak));
    }
    fs.writeFileSync(target, out.html);
    console.log('wrote', out.file);
  }
} else {
  console.log('dry run — pass --write to commit');
}
