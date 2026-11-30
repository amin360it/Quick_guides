for (const name of ['axum', 'actix-web', 'rocket', 'warp', 'salvo']) {
  const m = require('../newguides/' + name + '.content.js');
  const code = m.chapters[0].sections[0].subs[0].code;
  console.log(name, JSON.stringify(code.slice(0, 90)), 'literal-backslash-n:', code.includes('\\n'));
}
