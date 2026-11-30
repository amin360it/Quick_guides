// Compare canonical codeWrap openers with closers, per guide.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const files = fs.readdirSync(root).filter((f) =>
  f.endsWith('.html') && !/^(index|topics|search|favorites|test)\b/.test(f)
);
let open = 0, close = 0, well = 0;
for (const f of files) {
  const s = fs.readFileSync(path.join(root, f), 'utf8');
  const o = (s.match(/<div class="codeWrap"><pre><code>/g) || []).length;
  const c = (s.match(/<\/code><\/pre><\/div>/g) || []).length;
  const w = (s.match(/<div class="codeWrap"><pre><code>[\s\S]*?<\/code><\/pre><\/div>/g) || []).length;
  open += o; close += c; well += w;
  if (o !== c || o !== w) console.log(`${f} openers=${o} closers=${c} wellFormed=${w}`);
}
console.log(`totals openers=${open} closers=${close} wellFormed=${well}`);
