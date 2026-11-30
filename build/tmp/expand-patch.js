'use strict';
/*
 expand-patch.js — insert prose into existing h3 sections, without touching the
 headings, the samples, the ch-toc blocks or the sidebar.

   node expand-patch.js <guide.html> <edits.js> [--write]

 edits.js exports [{ id, lead, tail }]:
   lead  inserted immediately after the section's <h3 ...> tag
   tail  inserted immediately before the section's trailing whitespace

 Why it is guarded the way it is. This rewrites shipped content, and every way a
 rewriting tool fails here is silent: a heading id lost, a heading or sample
 count changed (invalidating the sidebar, the ch-toc and the band), or a length
 that does not match what the tool thinks it wrote. So it asserts the counts and
 the id sequence, and it refuses to write unless the file grew by exactly the
 number of bytes it inserted.
*/
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const write = process.argv.includes('--write');
if (args.length < 2) { console.log('usage: node expand-patch.js <guide.html> <edits.js> [--write]'); process.exit(1); }

const [guide, editsFile] = args;
const file = path.join(ROOT, guide);
const s = fs.readFileSync(file, 'utf8');
const edits = require(path.resolve(__dirname, editsFile));

const count = (re, t) => (t.match(re) || []).length;
const snap = (t) => ({
  h2: count(/<h2 [^>]*\sdata-toc(?=[\s>])/g, t),
  h3: count(/<h3 [^>]*\sdata-toc(?=[\s>])/g, t),
  code: count(/<div class="codeWrap"><pre><code>/g, t),
  sections: count(/<section class="chapter">/g, t),
  /* \bid=, not \sid=. A heading whose id is its first attribute - which is the
     normal case here - has no whitespace in front of it, so an \sid= pattern
     silently matches nothing and makes both the id list and every lookup
     vacuous. */
  ids: [...t.matchAll(/<h3 [^>]*\bid="([^"]+)"[^>]*\sdata-toc(?=[\s>])/g)].map((m) => m[1]),
});
const before = snap(s);

const spans = [];
for (const e of edits) {
  const needle = RegExp('<h3 [^>]*\\bid="' + e.id + '"[^>]*\\sdata-toc(?=[\\s>])[^>]*>', 'g');
  const hits = [...s.matchAll(needle)];
  if (hits.length !== 1) { console.error('heading ' + e.id + ': ' + hits.length + ' matches (want exactly 1)'); process.exit(2); }
  /* Insert after the heading's CLOSING tag, not after its opening one. The
     opening tag ends at the '>' of '<h3 id="x" data-toc>' and the heading text
     follows it, so inserting there puts paragraphs inside the <h3> - they
     become the heading, the h3 tag count still checks out, and the page looks
     almost right. */
  const closeRel = s.slice(hits[0].index).search(/<\/h3>/);
  if (closeRel < 0) { console.error('heading ' + e.id + ': no closing tag'); process.exit(2); }
  const openEnd = hits[0].index + closeRel + '</h3>'.length;
  const stopRel = s.slice(openEnd).search(/<h3 [^>]*\sdata-toc(?=[\s>])|<\/section>/);
  if (stopRel < 0) { console.error('heading ' + e.id + ': no section end found'); process.exit(3); }
  let tailAt = openEnd + stopRel;
  while (tailAt > openEnd && /\s/.test(s[tailAt - 1])) tailAt--;
  spans.push({ id: e.id, openEnd, tailAt, lead: '\n    ' + (e.lead || ''), tail: '\n    ' + (e.tail || '') });
}

let expectedGrowth = 0;
for (const sp of spans) expectedGrowth += Buffer.byteLength(sp.lead) + Buffer.byteLength(sp.tail);

// Apply back to front: every span was measured against the original string, so
// changing one section must not move a later offset.
let out = s;
for (const sp of [...spans].sort((a, b) => b.openEnd - a.openEnd)) {
  if (sp.tailAt < sp.openEnd) { console.error('inverted span for ' + sp.id); process.exit(4); }
  out = out.slice(0, sp.tailAt) + sp.tail + out.slice(sp.tailAt);
  out = out.slice(0, sp.openEnd) + sp.lead + out.slice(sp.openEnd);
}

// --- assertions -----------------------------------------------------------
const after = snap(out);
const problems = [];
for (const k of ['h2', 'h3', 'code', 'sections']) {
  if (before[k] !== after[k]) problems.push(k + ': ' + before[k] + ' -> ' + after[k]);
}
if (before.ids.join('|') !== after.ids.join('|')) problems.push('h3 id sequence changed');
const grew = Buffer.byteLength(out) - Buffer.byteLength(s);
if (grew !== expectedGrowth) problems.push('grew ' + grew + ' bytes, expected ' + expectedGrowth);

console.log(guide + ': ' + edits.length + ' sections, ' + Buffer.byteLength(s) + ' -> ' + Buffer.byteLength(out) + ' bytes (+' + grew + ', expected +' + expectedGrowth + ')');
console.log('  h2 ' + after.h2 + '  h3 ' + after.h3 + '  samples ' + after.code + '  chapters ' + after.sections);
if (problems.length) { console.log('  PROBLEMS: ' + problems.join('; ')); process.exit(6); }

if (!write) { console.log('(dry run)'); process.exit(0); }
const bak = path.join(ROOT, 'build', 'bak', 'expand');
fs.mkdirSync(bak, { recursive: true });
fs.writeFileSync(path.join(bak, path.basename(guide)), s);
fs.writeFileSync(file, out);
console.log('  wrote ' + guide + '  (backup in build/bak/expand/)');
