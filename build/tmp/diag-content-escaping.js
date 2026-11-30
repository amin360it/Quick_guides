for (const name of ['axum', 'actix-web', 'rocket', 'warp', 'salvo']) {
  const m = require('../newguides/' + name + '.content.js');
  for (const c of m.chapters) for (const s of c.sections) for (const sub of s.subs) {
    if (!sub.code) continue;
    const lines = sub.code.split('\n');
    lines.forEach((line, i) => {
      if (/&(?!amp;|lt;|gt;|quot;|#\d+;)/.test(line)) console.log(name, sub.id, 'AMP', i + 1, line);
      if (/<(?:[A-Za-z!/])/.test(line)) console.log(name, sub.id, 'TAG', i + 1, line);
    });
  }
}
