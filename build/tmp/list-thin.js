// List the thinnest h3 sections library-wide: prose bytes, code samples, h4s.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const only = process.argv[2];

const files = fs.readdirSync(root).filter(f => f.endsWith('.html'))
  .filter(f => !['index.html', 'topics.html', 'search.html', 'favorites.html'].includes(f))
  .filter(f => !only || f === only);

function strip(html) {
  return html
    .replace(/<div class="codeWrap">[\s\S]*?<\/div>/g, ' ')
    .replace(/<table[\s\S]*?<\/table>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ').trim();
}

const out = [];
for (const f of files) {
  const html = fs.readFileSync(path.join(root, f), 'utf8');
  const parts = html.split(/(?=<h3 [^>]*data-toc[\s>])/).slice(1);
  for (const p of parts) {
    const id = (p.match(/^<h3[^>]*\bid="([^"]+)"/) || [, '?'])[1];
    const title = (p.match(/^<h3[^>]*>([\s\S]*?)<\/h3>/) || [, ''])[1].replace(/<[^>]+>/g, '');
    // section ends at the next h3 or the chapter close
    const stop = p.slice(4).search(/<h3 [^>]*data-toc[\s>]|<\/section>/);
    const body = stop > 0 ? p.slice(0, stop + 4) : p;
    const prose = strip(body).length;
    const codeN = (body.match(/<div class="codeWrap"><pre><code>/g) || []).length;
    const h4 = (body.match(/<h4[ >]/g) || []).length;
    out.push({ f, id, title, prose, codeN, h4 });
  }
}
out.sort((a, b) => a.prose - b.prose);
const pad = (s, w) => String(s).padEnd(w);
for (const r of out.slice(0, Number(process.argv[3] || 60))) {
  console.log(pad(r.f, 30) + pad(r.id, 30) + pad(r.prose, 6) + pad('code:' + r.codeN, 8) + 'h4:' + r.h4 + '  ' + r.title.slice(0, 46));
}
const byFile = {};
for (const r of out) if (r.prose < 500) byFile[r.f] = (byFile[r.f] || 0) + 1;
console.log('--- thin (<500B) sections per guide, worst 12:');
Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([f, n]) => console.log('  ' + pad(f, 34) + n));
