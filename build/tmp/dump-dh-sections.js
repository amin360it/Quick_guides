// Read-only: list every h3 in domains-hosting.html ch6+ with its topic-desc and
// a short peek at the content that follows, to design tailored h4 headings.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const s = fs.readFileSync(path.join(root, 'domains-hosting.html'), 'utf8');
const re = /<h3 ([^>]*)>(.*?)<\/h3>([\s\S]*?)(?=<h3 |<\/section>)/g;
let m, n = 0;
while ((m = re.exec(s))) {
  const id = (/id="([^"]+)"/.exec(m[1]) || [])[1];
  if (!/^ch(?:6|7|8|9|10|11|12|13|14|15|16|17|18|19|20)-/.test(id || '')) continue;
  const strip = x => x.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const desc = (/<p class="topic-desc">([\s\S]*?)<\/p>/.exec(m[3]) || [])[1] || '';
  const body = strip(m[3]).slice(0, 220);
  const h4 = (m[3].match(/<h4\b/g) || []).length;
  console.log(`${++n}. ${id} | ${strip(m[2])} | h4=${h4}`);
  console.log(`   desc: ${strip(desc)}`);
  console.log(`   body: ${body}`);
}
