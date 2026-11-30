// Read-only: compare the corrupted ch4b-when region in php.html with a known-good backup.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const startMark = '<p class="topic-desc">Section 4 covered Composer as a consumer';
const endMark = '<h3 id="ch4b-anatomy"';
function region(s) {
  const a = s.indexOf(startMark);
  const b = s.indexOf(endMark, a);
  if (a < 0 || b < 0) throw new Error('markers not found');
  return s.slice(a, b);
}
for (const f of ['php.html', 'build/bak/counts/php.html', 'build/bak/desc/php.html', 'build/bak/headings/php.html']) {
  const s = fs.readFileSync(path.join(root, f), 'utf8');
  const r = region(s);
  console.log('===== ' + f + ' (' + r.length + ' chars) =====');
  console.log(r);
}
