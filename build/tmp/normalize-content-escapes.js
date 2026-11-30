// Normalise content sources so code samples use a single JS `\n` escape for
// line breaks. Literal Rust `\n` escapes stay as `\\n` in the source.
const fs = require('fs');
for (const name of ['actix-web', 'rocket', 'warp', 'salvo']) {
  const file = 'build/newguides/' + name + '.content.js';
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/\\\\n/g, '\\n');
  if (before === after) { console.log(name, 'unchanged'); continue; }
  fs.writeFileSync(file, after);
  console.log(name, 'normalised', (before.match(/\\\\n/g) || []).length, 'escapes');
}
