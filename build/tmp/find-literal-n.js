const fs = require('fs');
for (const name of ['axum', 'actix-web', 'rocket', 'warp', 'salvo']) {
  const s = fs.readFileSync('build/newguides/' + name + '.content.js', 'utf8');
  const lines = s.split(/\r?\n/);
  lines.forEach((line, i) => {
    const re = /.{0,30}\\\\n.{0,30}/g;
    let m;
    while ((m = re.exec(line))) {
      if (/["']\\\\n/.test(m[0]) || /\\\\n["']/.test(m[0])) {
        console.log(name + ':' + (i + 1) + ' ' + m[0]);
      }
    }
  });
}
