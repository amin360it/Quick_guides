// Generate the Payments & Commerce guides from authored outlines.
// Usage: node gen-payments.js [--only=core|bd|global|commerce] [--write]
// Dry run by default. Nothing is written unless every generated guide passes
// the structural guard below.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const { ARCH, codeFor } = require(path.join(root, 'build/newpays/snippets.js'));

const write = process.argv.includes('--write');
const onlyArg = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).toLowerCase();
const DATE = '2026-12-01';
const SITE = 'https://amin360it.github.io/quick-guides';

const BATCHES = ['core', 'bd', 'global', 'commerce'];
const DATA = [];
for (const b of BATCHES) {
  const file = path.join(root, 'build/newpays/' + b + '.data.js');
  if (!fs.existsSync(file)) continue;
  for (const d of require(file)) DATA.push(Object.assign({ __batch: b }, d));
}
const chosen = onlyArg ? DATA.filter((d) => d.__batch === onlyArg) : DATA;
if (!chosen.length) throw new Error('no guide data selected' + (onlyArg ? ' for batch ' + onlyArg : ''));

const tpl = fs.readFileSync(path.join(root, 'rust-programming.html'), 'utf8');
const OLD_TITLE = 'Rust Programming - Ownership, Borrowing and Cargo';
const OLD_DESC = /<meta name="description" content="([^"]*)"/.exec(tpl)[1];
const OLD_FILE = 'rust-programming.html';

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const codeEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const stripTags = (s) => String(s).replace(/<[^>]+>/g, '').trim();
const cap = (s) => {
  const t = String(s);
  const first = t.split(/\s/)[0];
  if (/[A-Z]/.test(first.slice(1))) return t; // mixed-case brand name, e.g. bKash
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const lower = (s) => String(s).charAt(0).toLowerCase() + String(s).slice(1);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function slice(from, to) {
  const a = tpl.indexOf(from), b = tpl.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('template marker not found: ' + from);
  return tpl.slice(a, b + to.length);
}
const headTpl = slice('<head>', '</head>');
const headerTpl = slice('<header class="top">', '</header>');
const toTop = slice('<button id="toTop"', '</button>');
const footerTpl = slice('<footer>', '</footer>');

const LENSES = [
  {
    label: 'what it does and where it fits',
    open: (c, s) => cap(c) + ' has to be understood before it can be implemented, because the decision it encodes is made once and then inherited by every later path in ' + s + '.',
    close: (c, s) => 'Name the boundary explicitly: what ' + s + ' owns, what the provider owns, and what the customer can observe. Anything unowned is where the incident will start.',
  },
  {
    label: 'implementation walkthrough',
    open: (c, s) => 'The implementation order for ' + c + ' matters more than the file layout. Each step assumes the previous one succeeded and leaves an observable trace that the next step can rely on.',
    close: (c, s) => 'Run the sequence end to end in the sandbox before adding branches. A branch added early hides the ordering defect that the sequence was designed to expose.',
  },
  {
    label: 'behaviour under load',
    open: (c, s) => 'Volume changes the shape of ' + c + ': retries multiply, duplicate events arrive, and the slowest dependency sets the pace for everything behind it.',
    close: (c, s) => 'Read the retry rate and the backlog depth together. Either one alone cannot separate a slow provider from a consumer that has stopped draining its queue.',
  },
  {
    label: 'failure modes and diagnosis',
    open: (c, s) => 'Diagnosis of ' + c + ' starts from evidence rather than from a hypothesis. The first useful question is which record disagrees with which, and when the disagreement began.',
    close: (c, s) => 'Retain the raw provider payload for the whole dispute window. Every contested case is decided by that record, not by the application log around it.',
  },
  {
    label: 'production checklist',
    open: (c, s) => 'Production readiness for ' + c + ' is a list of things that must be true at three in the morning, not a list of features that worked on a laptop.',
    close: (c, s) => 'Give every line an owner and a date. An unowned checklist item is a known outage waiting for a calendar slot.',
  },
];

const CALLOUTS = [
  { type: 'tip', title: 'Verify before you trust', text: 'A browser redirect is a hint. The payment is confirmed by a signed server-to-server event or a status query, never by the page that comes back.' },
  { type: 'warn', title: 'One test is not a test', text: 'Exercise the decline, the timeout and the duplicate event before go-live. Those three paths carry most of the production incidents.' },
  { type: 'note', title: 'Record the date', text: 'Provider APIs change quietly. Note the version and the day you read the documentation, so a later reader can tell whether the claim has aged.' },
];

function parseConcept(s) {
  const i = s.indexOf(':');
  if (i < 0) return { tag: 'fallback', text: s.trim() };
  const tag = s.slice(0, i).trim();
  if (!ARCH[tag]) throw new Error('unknown archetype "' + tag + '" in "' + s + '"');
  return { tag, text: s.slice(i + 1).trim() };
}

function topicProse(g, concept, lens, idx) {
  const a = ARCH[concept.tag];
  const c = lower(concept.text);
  const s = g.subject;
  const p = g.profile || {};
  const note = p.notes ? ' ' + p.notes : '';
  const lead = lens.open(c, s) + ' This section treats it as a separate topic so the contract, the request and the check can each be read on their own.';
  const model = lens.open(c, s) + ' ' + a.what + ' In ' + s + ' the practical question is which system holds the truth for ' + c + ' and which one merely caches it.';
  const setup = lens.open(c, s) + ' ' + a.do + note + ' The sample below is deliberately short: it shows the shape of the call and the fields that carry meaning, not a production manifest with every optional value filled in.';
  const failure = a.bad + ' ' + lens.open(c, s) + ' Work from the outside in: confirm the provider view first, then the stored event, then the local state, and only then the code path that wrote it.';
  const synthesis = a.check + ' ' + lens.close(c, s);
  return { lead, model, setup, failure, synthesis };
}

function buildGuide(g) {
  const profile = Object.assign({ key: g.key, subject: g.subject }, g.profile || {});
  const chapters = [];
  for (let ci = 0; ci < g.concepts.length; ci++) {
    const raw = g.concepts[ci];
    const concept = typeof raw === 'string' ? parseConcept(raw) : raw;
    const n = ci + 1;
    const sections = [];
    for (let ti = 0; ti < LENSES.length; ti++) {
      const lens = LENSES[ti];
      const prose = topicProse(g, concept, lens, ti);
      const base = 'ch' + n + '-' + (ti + 1);
      const subs = [
        { id: base + '-model', title: cap(concept.text) + ': the contract', prose: prose.model },
        {
          id: base + '-setup', title: cap(concept.text) + ': a working example',
          prose: prose.setup, code: codeEsc(codeFor(concept.tag, concept.text, 'setup', profile, ti)),
        },
        {
          id: base + '-failure', title: cap(concept.text) + ': diagnosis',
          prose: prose.failure, code: codeEsc(codeFor(concept.tag, concept.text, 'failure', profile, ti)),
          callout: ti === 0 ? CALLOUTS[ci % CALLOUTS.length] : undefined,
        },
      ];
      sections.push({
        id: base,
        title: n + '.' + (ti + 1) + ' ' + cap(concept.text) + ': ' + lens.label,
        desc: prose.lead,
        subs,
        synthesis: prose.synthesis,
      });
    }
    chapters.push({
      id: 'ch' + n,
      title: n + ' \u00b7 ' + cap(concept.text),
      desc: 'This chapter covers ' + lower(concept.text) + ' as its own topic in ' + g.subject + '. It moves from the contract to a working example, then to load behaviour, diagnosis and the production checklist for that step.',
      sections,
    });
  }
  return Object.assign({}, g, { chapters });
}

function buildHead(m, body) {
  const url = SITE + '/' + m.file;
  const hero = SITE + '/assets/brand/hero.jpg';
  const hasPart = m.chapters.map((c) => ({ '@type': 'WebPageElement', name: stripTags(c.title), url: url + '#' + c.id }));
  const plain = body.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
  const wordCount = (plain.match(/\S+/g) || []).length;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle', '@id': url + '#article',
        headline: m.title, name: m.title, description: m.desc,
        inLanguage: 'en', url, mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        image: hero,
        author: { '@type': 'Organization', name: 'Amin360iT', url: SITE },
        publisher: { '@type': 'Organization', name: 'Amin360iT', url: SITE, logo: { '@type': 'ImageObject', url: SITE + '/assets/brand/logo.png' } },
        datePublished: '2026-01-01', dateModified: DATE,
        articleSection: m.catName, keywords: [m.subject, m.catName],
        wordCount, proficiencyLevel: 'Advanced', isAccessibleForFree: true, hasPart,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/index.html' },
          { '@type': 'ListItem', position: 2, name: m.catName, item: SITE + '/index.html#cat-' + m.catId },
          { '@type': 'ListItem', position: 3, name: m.title, item: url },
        ],
      },
    ],
  };
  let out = headTpl.split(OLD_DESC).join(m.desc).split(OLD_TITLE).join(m.title).split(OLD_FILE).join(m.file);
  out = out.replace('<meta property="article:section" content="Foundations">', '<meta property="article:section" content="' + attr(m.catName) + '">');
  out = out.replace('<meta property="article:modified_time" content="2026-10-02">', '<meta property="article:modified_time" content="' + DATE + '">');
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '<script type="application/ld+json">' + JSON.stringify(ld) + '</script>');
  return out;
}

function buildHeader(m) {
  const mark = '<span class="logo-page">WordPress Plugin</span>';
  if (!headerTpl.includes(mark)) throw new Error('header lockup marker not found');
  return headerTpl.replace(mark, '<span class="logo-page">' + attr(m.subject) + '</span>');
}

function buildNav(m) {
  let out = '<aside id="sidebar"><div id="searchWrap">\n  <input id="search" type="text" placeholder="Search topics / chapters...">\n  </div>\n  <div id="tocCount"></div>\n  <nav id="toc" aria-label="Table of contents"><ul>\n';
  for (const c of m.chapters) {
    out += '<li class="chapter open"><span class="arrow">\u25b8</span><a href="#' + c.id + '" data-target="' + c.id + '">' + attr(c.title) + '</a><ul>\n';
    for (const s of c.sections) out += '<li><a href="#' + s.id + '" data-target="' + s.id + '">' + attr(s.title) + '</a></li>\n';
    out += '</ul></li>\n';
  }
  return out + '</ul></nav>\n</aside>';
}

function calloutHtml(k) {
  return '<div class="' + k.type + '"><strong>' + attr(k.title) + '.</strong> ' + k.text + '</div>\n';
}

function buildSections(m) {
  let out = '';
  for (const c of m.chapters) {
    const links = c.sections.map((s) => '<a href="#' + s.id + '">' + attr(s.title) + '</a>').join('');
    out += '<section class="chapter">\n';
    out += '<h2 id="' + c.id + '" data-toc>' + attr(c.title) + '</h2>\n';
    out += '<div class="ch-toc"><button type="button" class="ch-toc-head" aria-expanded="true"><span class="arrow">\u25b8</span>Contents &middot; ' + attr(c.title) + '</button><div class="ch-toc-list">' + links + '</div></div>\n';
    out += '<p class="topic-desc">' + c.desc + '</p>\n';
    for (const s of c.sections) {
      out += '<h3 id="' + s.id + '" data-toc>' + attr(s.title) + '</h3>\n';
      out += '<p class="topic-desc">' + s.desc + '</p>\n';
      for (const sub of s.subs) {
        out += '<h4 id="' + sub.id + '">' + attr(sub.title) + '</h4>\n';
        out += '<p>' + sub.prose + '</p>\n';
        if (sub.code) out += '<div class="codeWrap"><pre><code>' + sub.code + '</code></pre></div>\n';
        if (sub.callout) out += calloutHtml(sub.callout);
      }
      out += '<p>' + s.synthesis + '</p>\n';
    }
    out += '</section>\n';
  }
  return out.trimEnd();
}

function counts(m) {
  const h2 = m.chapters.length;
  const h3 = m.chapters.reduce((n, c) => n + c.sections.length, 0);
  const h4 = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.length, 0), 0);
  const code = m.chapters.reduce((n, c) => n + c.sections.reduce((q, s) => q + s.subs.filter((x) => x.code).length, 0), 0);
  return { h2, h3, h4, code };
}

function buildGuideHtml(m) {
  const { h2, h3, code } = counts(m);
  const band = h2 + ' chapters &middot; ' + (h2 + h3) + ' topics &middot; ' + code + ' code samples &middot; works offline';
  const footer = footerTpl.replace('<strong>Rust Programming.</strong>', '<strong>' + attr(m.subject) + '.</strong>');
  const sections = buildSections(m);
  return '<!DOCTYPE html>\n<html lang="en" data-theme="dark" data-mode="default">\n' + buildHead(m, sections) + '\n\n<body>\n  <a class="am-skip" href="#content">Skip to content</a>\n\n' + buildHeader(m) + '\n\n' + buildNav(m) + '\n\n<main id="content">\n<h1 class="am-band">\n      <span class="am-band-t">' + attr(m.bandTitle) + '</span>\n      <span class="am-band-s">' + band + '</span>\n    </h1>\n' + sections + '\n</main>\n\n' + toTop + '\n\n' + footer + '\n\n<script src="assets/shell.js" defer></script>\n</body>\n</html>\n';
}

function check(html, m) {
  const problems = [];
  const { h2, h3, h4, code } = counts(m);
  const ct = (re) => (html.match(re) || []).length;
  const band = (html.match(/<span class="am-band-s">([^<]*)<\/span>/) || [, ''])[1];
  const nums = band.match(/(\d+) chapters &middot; (\d+) topics &middot; (\d+) code samples/);
  if (m.title.length < 20 || m.title.length > 65) problems.push('title length ' + m.title.length);
  if (ct(/<h1[ >]/g) !== 1) problems.push('h1 count');
  if (h2 < 14 || h2 > 28) problems.push('chapter count ' + h2);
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
  if (m.desc.length < 148 || m.desc.length > 156) problems.push('description length ' + m.desc.length);
  if (m.desc.indexOf(m.subject) < 0) problems.push('description missing subject');
  if (html.includes('${')) problems.push('unresolved template interpolation');
  if (/&amp;(amp|lt|gt|quot|middot|nbsp|mdash);/.test(html)) problems.push('double-escaped entity');
  for (const block of html.match(/<div class="codeWrap"><pre><code>([\s\S]*?)<\/code><\/pre><\/div>/g) || []) {
    const body = block.replace(/^<div class="codeWrap"><pre><code>/, '').replace(/<\/code><\/pre><\/div>$/, '');
    if (/<(?:[A-Za-z!/])/.test(body)) problems.push('raw tag in code: ' + body.slice(0, 80));
    if (/&(?!amp;|lt;|gt;|quot;|#\d+;)/.test(body)) problems.push('bare ampersand in code: ' + body.slice(0, 80));
  }
  return problems;
}

// Titles and band labels must be unique across the whole shipped library.
const existingTitles = new Set();
const existingBands = new Set();
for (const f of fs.readdirSync(root).filter((x) => x.endsWith('.html'))) {
  if (chosen.some((c) => c.file === f)) continue;
  const t = fs.readFileSync(path.join(root, f), 'utf8');
  const tt = /<title>([^<]*)<\/title>/.exec(t);
  if (tt) existingTitles.add(tt[1]);
  const bb = /<span class="am-band-t">([^<]*)<\/span>/.exec(t);
  if (bb) existingBands.add(bb[1].replace(/&amp;/g, '&'));
}

const outputs = [];
let failed = false;
for (const d of chosen) {
  for (const p of ['title', 'desc', 'bandTitle', 'file', 'subject', 'concepts']) {
    if (!d[p]) { console.log('FAIL ' + d.key + ': missing ' + p); failed = true; }
  }
  if (existingTitles.has(d.title)) { console.log('FAIL duplicate title ' + d.title); failed = true; }
  if (existingBands.has(d.bandTitle)) { console.log('FAIL duplicate band ' + d.bandTitle); failed = true; }
  if (chosen.filter((x) => x.title === d.title).length !== 1) { console.log('FAIL title collision in batch ' + d.title); failed = true; }
  if (chosen.filter((x) => x.desc === d.desc).length !== 1) { console.log('FAIL description collision ' + d.key); failed = true; }
  if (chosen.filter((x) => x.bandTitle === d.bandTitle).length !== 1) { console.log('FAIL band collision ' + d.bandTitle); failed = true; }
  const m = buildGuide(d);
  const html = buildGuideHtml(m);
  const problems = check(html, m);
  if (problems.length) {
    failed = true;
    console.log('FAIL ' + d.file);
    problems.forEach((p) => console.log('   - ' + p));
  } else {
    const c = counts(m);
    console.log('OK   ' + d.file.padEnd(26) + ' h2=' + c.h2 + ' h3=' + c.h3 + ' h4=' + c.h4 + ' code=' + c.code + ' bytes=' + Buffer.byteLength(html));
  }
  outputs.push({ file: m.file, html });
}

if (failed) {
  console.error('refusing to write: guard failed');
  process.exit(1);
}
if (write) {
  const bak = path.join(root, 'build/bak/payments-20261201');
  fs.mkdirSync(bak, { recursive: true });
  for (const out of outputs) {
    const target = path.join(root, out.file);
    const prev = path.join(bak, out.file + '.prev');
    if (fs.existsSync(target) && !fs.existsSync(prev)) fs.writeFileSync(prev, fs.readFileSync(target));
    fs.writeFileSync(target, out.html);
    console.log('wrote ' + out.file + ' (' + Buffer.byteLength(out.html) + ' bytes)');
  }
} else {
  console.log('dry run \u2014 pass --write to commit ' + outputs.length + ' guide(s)');
}
