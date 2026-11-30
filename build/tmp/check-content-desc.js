for (const name of ['axum', 'actix-web', 'rocket', 'warp', 'salvo']) {
  const m = require('../newguides/' + name + '.content.js');
  let h2 = m.chapters.length, h3 = 0, h4 = 0, code = 0, callouts = 0;
  for (const c of m.chapters) for (const s of c.sections) {
    h3++;
    for (const sub of s.subs) {
      h4++;
      if (sub.code) code++;
      if (sub.callout) callouts++;
    }
  }
  console.log(name, 'desc=' + m.description.length, 'h2=' + h2, 'h3=' + h3, 'h4=' + h4, 'code=' + code, 'callouts=' + callouts);
}
