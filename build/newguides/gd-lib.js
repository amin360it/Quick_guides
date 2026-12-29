'use strict';
/*
 gd-lib.js - mechanical HTML composer for the Game Development guides.

 Every substantive sentence and every code sample comes from the guide's data
 modules; this file only enforces the library's markup contract:

   - 20 <section class="chapter"> blocks per guide, each with one h2[data-toc]
   - 5 <h3 data-toc> subsections per chapter (100 topics? no: 100 h3 + 20 h2 = 120 topics)
   - >=3 <h4> with prose per h3
   - exactly 2 canonical <div class="codeWrap"><pre><code> blocks per h3
   - code bodies escaped exactly once (data supplies raw code)
   - unique URL-safe ids across the whole guide

 Usage: const { buildFragment } = require('./gd-lib');
        const html = buildFragment(require('./gd-01.js'));
*/
const fs = require('fs');
const path = require('path');

function esc(t) {
  return String(t)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fail(msg) {
  throw new Error('gd-lib: ' + msg);
}

function buildFragment(data, opts = {}) {
  const expectChapters = opts.chapters || 20;
  const expectTopics = opts.topicsPerChapter || 5;
  const expectCode = opts.codePerTopic || 2;
  if (!data || !Array.isArray(data.chapters)) fail('missing chapters array');
  if (data.chapters.length !== expectChapters)
    fail(`${data.key}: chapters ${data.chapters.length} != ${expectChapters}`);

  const ids = new Set();
  const useId = (id, where) => {
    if (!/^[a-z0-9-]+$/.test(id || '')) fail(`${where}: bad id ${JSON.stringify(id)}`);
    if (ids.has(id)) fail(`${where}: duplicate id ${id}`);
    ids.add(id);
    return id;
  };

  const out = [];
  let codeCount = 0;
  let h3Count = 0;
  let h4Count = 0;

  for (let ci = 0; ci < data.chapters.length; ci++) {
    const ch = data.chapters[ci];
    const chId = useId(ch.id, `chapter ${ci + 1}`);
    if (!ch.title) fail(`${chId}: missing title`);
    if (!ch.lead || ch.lead.length < 120) fail(`${chId}: chapter lead too short`);
    if (!Array.isArray(ch.topics) || ch.topics.length !== expectTopics)
      fail(`${chId}: topics ${(ch.topics || []).length} != ${expectTopics}`);

    out.push('<section class="chapter">');
    out.push(`<h2 id="${chId}" data-toc>${ch.title}</h2>`);
    out.push(`<p class="topic-desc">${ch.lead}</p>`);
    out.push('');

    for (let ti = 0; ti < ch.topics.length; ti++) {
      const tp = ch.topics[ti];
      const tpId = useId(tp.id, `${chId} topic ${ti + 1}`);
      if (!tp.title) fail(`${tpId}: missing title`);
      if (!tp.lead || tp.lead.length < 120) fail(`${tpId}: topic lead too short`);
      if (!Array.isArray(tp.h4) || tp.h4.length < 3) fail(`${tpId}: needs >=3 h4 blocks`);
      if (!Array.isArray(tp.code) || tp.code.length !== expectCode)
        fail(`${tpId}: code samples ${(tp.code || []).length} != ${expectCode}`);
      h3Count++;

      out.push(`<h3 id="${tpId}" data-toc>${tp.title}</h3>`);
      out.push(`<p class="topic-desc">${tp.lead}</p>`);
      out.push('');
      for (const [heading, prose] of tp.h4) {
        if (!heading) fail(`${tpId}: empty h4 title`);
        if (!prose || prose.length < 300) fail(`${tpId} / ${heading}: prose too short (${(prose || '').length})`);
        // Avoid accidental double escaping in authored prose.
        if (/&amp;(amp|lt|gt|quot|middot|nbsp|mdash);/.test(prose))
          fail(`${tpId} / ${heading}: double-escaped entity in prose`);
        out.push(`<h4>${heading}</h4>`);
        out.push(`<p>${prose}</p>`);
        out.push('');
        h4Count++;
      }
      for (const [lang, raw] of tp.code) {
        if (!raw || raw.trim().length < 40) fail(`${tpId}: empty code sample`);
        if (/&amp;(amp|lt|gt|quot);|&lt;script|<\/code>/.test(raw))
          fail(`${tpId}: code sample looks pre-escaped or contains a closer`);
        // `lang` is metadata for the author, never emitted into the page.
        if (!lang) fail(`${tpId}: missing code language label`);
        out.push('<div class="codeWrap"><pre><code>' + esc(raw) + '</code></pre></div>');
        out.push('');
        codeCount++;
      }
    }
    out.push('</section>');
    out.push('');
  }
  return out.join('\n');
}

function writeFragment(data, name, opts) {
  const html = buildFragment(data, opts);
  const out = path.join(__dirname, name);
  fs.writeFileSync(out, html, 'utf8');
  console.log(`${name}: ${data.chapters.length} chapters, ${h3Total(html)} h3, ${codeTotal(html)} code, ${Buffer.byteLength(html)} bytes`);
  return out;
}

const h3Total = (s) => (s.match(/<h3 /g) || []).length;
const codeTotal = (s) => (s.match(/<div class="codeWrap"><pre><code>/g) || []).length;

module.exports = { buildFragment, writeFragment, esc };
