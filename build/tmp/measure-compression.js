// Measure how "compressed" each guide is: prose bytes per h3 section, plus
// subsection and nesting density. Prose only - code samples and tables are
// stripped, because a section that is long only because it embeds a large
// sample is not a deep section.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const files = fs.readdirSync(root)
  .filter(f => f.endsWith('.html'))
  .filter(f => !['index.html', 'topics.html', 'search.html', 'favorites.html'].includes(f));

function strip(html) {
  return html
    .replace(/<div class="codeWrap">[\s\S]*?<\/div>/g, ' ')
    .replace(/<div class="table-scroll">[\s\S]*?<\/div>/g, ' ')
    .replace(/<table[\s\S]*?<\/table>/g, ' ')
    .replace(/<div class="ch-toc">[\s\S]*?<\/div>\s*<\/div>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const rows = [];
for (const f of files) {
  const html = fs.readFileSync(path.join(root, f), 'utf8');
  // split into h3 sections
  const secs = html.split(/(?=<h3 [^>]*data-toc)/).slice(1);
  const prose = secs.map(s => {
    const end = s.search(/<h2 [^>]*data-toc|<h3 [^>]*data-toc(?![\s\S])/);
    const body = end > 0 ? s.slice(0, end) : s;
    return strip(body).length;
  });
  prose.sort((a, b) => a - b);
  const n = prose.length || 1;
  const median = prose.length ? prose[Math.floor(n / 2)] : 0;
  const h4 = (html.match(/<h4[ >]/g) || []).length;
  const h5 = (html.match(/<h5[ >]/g) || []).length;
  const under600 = prose.filter(p => p < 600).length;
  rows.push({
    f, sections: secs.length, median,
    mean: Math.round(prose.reduce((a, b) => a + b, 0) / n),
    under600, h4, h5,
    short: `${under600}/${secs.length}`
  });
}

rows.sort((a, b) => a.median - b.median);
const pad = (s, w) => String(s).padEnd(w);
console.log(pad('file', 42) + pad('secs', 6) + pad('median', 8) + pad('mean', 8) + pad('under600', 10) + pad('h4', 6) + 'h5');
for (const r of rows.slice(0, 30)) {
  console.log(pad(r.f, 42) + pad(r.sections, 6) + pad(r.median, 8) + pad(r.mean, 8) + pad(r.short, 10) + pad(r.h4, 6) + r.h5);
}
console.log('--- totals: ' + rows.length + ' guides, median of medians ' +
  Math.round(rows.reduce((a, b) => a + b.median, 0) / rows.length));
