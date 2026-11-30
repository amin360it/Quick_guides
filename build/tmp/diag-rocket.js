const fs = require('fs');
const s = fs.readFileSync('build/newguides/rocket.content.js', 'utf8');
const dollarBrace = String.fromCharCode(36, 123);
console.log('has ${:', s.indexOf(dollarBrace));
console.log('backticks:', (s.match(/`/g) || []).length);
const lines = s.split(/\r?\n/);
lines.forEach((line, i) => {
  let n = 0;
  for (const ch of line) if (ch === '`') n++;
  if (n % 2) console.log('odd backticks', i + 1, n, line.slice(0, 120));
});
