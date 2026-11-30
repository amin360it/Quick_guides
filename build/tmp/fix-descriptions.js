'use strict';
/*
 fix-descriptions.js — rewrite every guide's description from that guide's own
 headings and counts.

 Why not a text patch. All 94 descriptions shared one generated shape:

   "This orientation sets up the whole course: ... through…. 18 chapters,
    119 topics and 93 code samples.…"

 which has two defects: an ellipsis glued to a full stop, and a dangling "…"
 after the counts. Worse, the lead clause was copied from one source, so
 ai-engineering.html advertised "a path from Python fundamentals". Patching the
 punctuation would leave 94 descriptions saying the same thing.

 So each one is rebuilt from the guide's own subject and first chapters, and
 every occurrence of the old string in the page (meta, og, twitter, JSON-LD) is
 replaced with the same new text, so they cannot drift apart.

   node fix-descriptions.js [--write]
*/
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const write = process.argv.includes('--write');
// --only <file> recomposes one page even if its current description looks
// clean, for the case where an earlier pass replaced the defect with a
// different but equally wrong string.
const onlyIdx = process.argv.indexOf('--only');
const only = onlyIdx > -1 ? process.argv[onlyIdx + 1] : null;

const SKIP = ['index.html', 'topics.html', 'search.html', 'favorites.html'];
const files = fs.readdirSync(ROOT)
  .filter((f) => f.endsWith('.html') && !SKIP.includes(f))
  .filter((f) => !only || f === only)
  .sort();

const decode = (s) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&middot;/g, '·')
  .replace(/&nbsp;/g, ' ').replace(/&mdash;/g, '-').replace(/&rsaquo;/g, '>')
  .replace(/&[a-z#0-9]+;/gi, ' ');
const encode = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clean = (s) => s.replace(/\s+/g, ' ').trim();

// A chapter title, reduced to something that reads inside a sentence:
// strip the leading "N · " numbering, drop anything after a colon, and drop
// parenthetical asides that are usually cross-references.
function phrase(title) {
  let t = decode(title)
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s*\d+[a-z]?\s*[·.\-]\s*/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*:\s*.*$/, '')
    .replace(/\s*[—–]\s*/g, '- ')
    // "Versioning, and How Versions Resolve" reads badly once it is one item in
    // a comma-separated list, so keep the clause before the conjunction.
    .replace(/,\s*(and|or|with|plus|then)\s+.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Orientation chapters name the guide rather than a topic, so they read as
  // "welcome - how to use this ai" inside a description. Skip them.
  if (/^(welcome|orientation|introduction|intro|preface|about this|how this|how to use this|using this|before you|contents)\b/i.test(t)) return '';
  if (t.length > 38) t = t.slice(0, 38).replace(/[,;:\s]+\S*$/, '');
  t = t.replace(/\s+(and|or|the|a|an|of|with|for|to|in)$/i, '');
  return sentence(t);
}

// Headings are Title Case and carry acronyms. Lowercasing the lot turns "C#"
// into "c#" and "ASP.NET Core" into "asp.net core"; keeping the lot leaves
// "the Request Pipeline, Dependency Injection". So: lowercase the words, and
// keep any token that is an acronym or a product spelling.
function sentence(t) {
  const keep = /^[A-Z0-9 .#+/&-]{2,}$/;
  const plural = /^[A-Z]{2,}s$/; // URLs, APIs, CDNs
  return t.split(' ').map((w) => (plural.test(w) || (keep.test(w) && /[A-Z]/.test(w)) ? w : w.toLowerCase())).join(' ');
}

const rows = [];
for (const f of files) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const subject = clean(decode((s.match(/<span class="am-band-t">([\s\S]*?)<\/span>/) || [, ''])[1]));
  const h2 = [...s.matchAll(/<h2 [^>]*\sdata-toc(?=[\s>])[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1]);
  const h3 = (s.match(/<h3 [^>]*\sdata-toc(?=[\s>])/g) || []).length;
  const code = (s.match(/<div class="codeWrap"><pre><code>/g) || []).length;
  const chapters = h2.length;
  const topics = chapters + h3;
  const old = clean(decode((s.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1]));
  const oldRaw = (s.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
  const oldLd = (s.match(/"description":"([^"]*)"/) || [, ''])[1];
  const titles = h2.map(phrase).filter((t) => t && t.length > 2);
  rows.push({ f, s, subject, chapters, topics, code, old, oldRaw, oldLd, titles });
}

// Compose a description that is specific, grammatical, and 148-156 characters.
function build(r) {
  const nums = r.chapters + ' chapters, ' + r.topics + ' topics and ' + r.code + ' code samples';
  // A subject that already ends in "Guide" must not gain a second one.
  const isGuide = /\bguide$/i.test(r.subject);
  const heads = isGuide ? [
    r.subject + ': ',
    r.subject + ' covers ',
    r.subject + ' - covering '
  ] : [
    r.subject + ' guide: ',
    r.subject + ' covers ',
    r.subject + ': ',
    r.subject + ' in depth, covering ',
    r.subject + ' - a complete guide covering '
  ];
  const tails = [
    ', with complete explanations, worked examples and runnable code samples, all offline.',
    ', with complete explanations and runnable examples, all offline.',
    ', offline and dependency-free, with runnable examples throughout.',
    ', all in one offline page with runnable examples throughout.',
    ', with worked examples you can run locally and no external dependencies.',
    ', offline and dependency-free.',
    ', with runnable examples throughout.',
    ', with worked examples you can run locally.',
    ', offline, with explanations and runnable examples.',
    ', with complete explanations and runnable examples.',
    ', all offline in a single page.',
    '.'
  ];
  const list = (n) => {
    const parts = r.titles.slice(0, n);
    if (!parts.length) return '';
    // Lower the first character only for an ordinary capitalised word. "C#"
    // and "AI" are spellings, not capitalisation, and must survive.
    if (/^[A-Z][a-z]/.test(parts[0])) parts[0] = parts[0].charAt(0).toLowerCase() + parts[0].slice(1);
    return parts.join(', ');
  };
  // Two passes over the same candidates: prefer 148-156, fall back to the range
  // the library actually enforces (140-160). Titles are discrete, and a subject
  // with several ampersands can jump from 145 to 161 encoded with no candidate
  // in between - the earlier single-range version then refused four pages
  // outright.
  for (const [lo, hi] of [[148, 156], [140, 160]]) {
    for (const head of heads) {
      for (const n of [4, 3, 2, 1, 0]) {
        if (n > r.titles.length) continue;
        const more = n > 1 && n < r.titles.length ? ' and more' : '';
        const mid = n === 0 ? nums : n === 1 ? list(1) + ', across ' + nums : list(n) + more + ', in ' + nums;
        for (const tail of tails) {
          const text = head + mid + tail;
          // Measured AFTER escaping: the check the library applies reads the raw
          // attribute value, so an ampersand costs five characters, not one.
          const len = encode(text).length;
          if (len >= lo && len <= hi) return text;
        }
      }
    }
  }
  // Nothing fitted: extend the shortest candidate rather than truncate a word.
  let best = '';
  for (const head of heads) for (const n of [3, 2, 1, 0]) {
    const more = n > 1 && n < r.titles.length ? ' and more' : '';
    const mid = n === 0 ? nums : n === 1 ? list(1) + ', across ' + nums : list(n) + more + ', in ' + nums;
    const text = head + mid + ', with runnable examples throughout.';
    if (encode(text).length > encode(best).length && encode(text).length <= 156) best = text;
  }
  return best;
}

const seen = new Map();
const problems = [];
const edits = [];
const recompose = process.argv.includes('--recompose');
// Same predicate the writer uses, so a page cannot be composed for one pass and
// skipped by the other: with a mismatch the recompose run printed "nothing
// composed" and left four over-long descriptions in place.
const needsWork = (old) => (only ? true : recompose ? /and more, in |across /.test(old) : /\u2026|â€¦/.test(old));
for (const r of rows) {
  // Only the pages that carry a defect this pass repairs. Twenty-five guides
  // have a hand-written description and rewriting those would be churn.
  if (!needsWork(r.old)) continue;
  const text = build(r);
  const encLen = text ? encode(text).length : 0;
  if (!text || encLen < 140 || encLen > 160) {
    problems.push(r.f + ': could not compose a 140-160 character description (' + encLen + ')');
    continue;
  }
  if (seen.has(text)) problems.push(r.f + ': description duplicates ' + seen.get(text));
  seen.set(text, r.f);
  if (text === r.old) continue;
  edits.push({ f: r.f, old: r.old, text, s: r.s });
}

if (problems.length) {
  console.log('PROBLEMS:\n  ' + problems.join('\n  '));
  process.exit(1);
}

console.log(edits.length + ' of ' + rows.length + ' descriptions to rewrite');
for (const e of edits.slice(0, 6)) console.log('  ' + e.f + ' (' + e.text.length + '): ' + e.text);
console.log('  ...');

console.log('(found ' + rows.filter((r) => /\u2026|â€¦/.test(r.old)).length + ' pages with the ellipsis defect)');

if (!write) { console.log('(dry run)'); process.exit(0); }

const bak = path.join(ROOT, 'build', 'bak', 'desc');
fs.mkdirSync(bak, { recursive: true });
let changed = 0;
const composed = new Map(edits.map((e) => [e.f, e.text]));
for (const r of rows) {
  /* Every guide is visited, not just the broken ones: the four copies of a
     description had drifted apart on the clean pages too (csharp carried 132
     code samples in the JSON-LD and 257 in the head), and a page whose four
     fields disagree is worse than a page whose four fields are dull. */
  const s0 = fs.readFileSync(path.join(ROOT, r.f), 'utf8');
  const curMeta = (s0.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
  // A second shape of the same defect: one page had its ellipsis stored as
  // CP1252 mojibake ("â€¦"), so a check for the character alone missed it and
  // the description survived every earlier pass.
  const broken = needsWork(curMeta);
  const text = broken ? composed.get(r.f) : decode(curMeta);
  if (!text) { console.log('  skipped (nothing composed): ' + r.f); continue; }
  if (encode(text).length < 140 || encode(text).length > 160) { console.log('  REFUSED ' + r.f + ': encoded length ' + encode(text).length); continue; }
  const toRaw = text;
  const toEnc = encode(text);
  const e = { f: r.f, text, s: s0 };

  let out = e.s;
  let removed = 0;
  let added = 0;

  // Each field is matched by its NAME, and its current value is measured before
  // it is replaced, so the byte delta is asserted against what was really there
  // rather than against an assumption about the old text. Every pattern carries
  // three groups: prefix, current value, suffix.
  const swap = (re, value) => {
    out = out.replace(re, function (m, a, oldValue, b) {
      removed += Buffer.byteLength(oldValue);
      added += Buffer.byteLength(value);
      return a + value + b;
    });
  };

  swap(/(<meta name="description" content=")([^"]*)(")/, toEnc);
  swap(/(<meta property="og:description" content=")([^"]*)(")/, toEnc);
  swap(/(<meta name="twitter:description" content=")([^"]*)(")/, toEnc);
  // JSON-LD stores the raw string. Its copy of the counts had drifted from the
  // head on several pages (csharp: 132 samples in the graph, 257 in the head),
  // so the graph is rewritten with the same text rather than left behind.
  swap(/("description":")([^"]*)(")/, toRaw);

  const delta = Buffer.byteLength(out) - Buffer.byteLength(e.s);
  const expected = added - removed;
  const checkMeta = (out.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
  const checkLd = (out.match(/"description":"([^"]*)"/) || [, ''])[1];
  if (checkMeta !== toEnc) { console.log('  REFUSED ' + e.f + ': meta field did not take'); continue; }
  if (/\u2026/.test(checkMeta) || /\u2026/.test(checkLd)) { console.log('  REFUSED ' + e.f + ': ellipsis still present'); continue; }
  if (checkLd && checkLd !== toRaw) { console.log('  REFUSED ' + e.f + ': JSON-LD description disagrees'); continue; }
  if (delta !== expected) { console.log('  REFUSED ' + e.f + ': delta ' + delta + ', expected ' + expected); continue; }
  fs.writeFileSync(path.join(bak, e.f), e.s);
  fs.writeFileSync(path.join(ROOT, e.f), out);
  changed++;
}
console.log('rewrote ' + changed + ' pages (backups in build/bak/desc/)');
