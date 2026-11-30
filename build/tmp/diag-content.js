const fs = require('fs');
for (const name of ['axum', 'actix-web', 'rocket', 'warp', 'salvo']) {
  const file = 'build/newguides/' + name + '.content.js';
  const s = fs.readFileSync(file, 'utf8');
  const lines = s.split(/\r?\n/);
  const odd = [];
  lines.forEach((line, i) => {
    let n = 0;
    for (const ch of line) if (ch === '`') n++;
    if (n % 2) odd.push(i + 1);
  });
  let syntax = 'OK';
  try { require('./../newguides/' + name + '.content.js'); } catch (e) { syntax = e.message.replace(/\s+/g, ' ').slice(0, 140); }
  console.log(name, 'odd-backtick-lines=' + JSON.stringify(odd), 'syntax=' + syntax);
}
