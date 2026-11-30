// Verify that every guide is reachable from the generated navigation surfaces.
// agent_scripts/guides-meta.js is a partial head-rebuild list, not a catalog,
// so it is reported for information only and never used as a gate.
var fs = require('fs');
var NON = ['index.html', 'topics.html', 'search.html', 'favorites.html'];
var guides = fs.readdirSync('.').filter(function (f) {
  return /\.html$/.test(f) && NON.indexOf(f) < 0;
});
console.log('guides on disk: ' + guides.length);

var idx = fs.readFileSync('index.html', 'utf8');
var search = JSON.parse(fs.readFileSync('searchindex.json', 'utf8'));
var sj = JSON.stringify(search);
var tp = fs.readFileSync('topics.html', 'utf8');
var sm = fs.readFileSync('sitemap.xml', 'utf8');
var shell = fs.readFileSync('assets/shell.js', 'utf8');
var meta = fs.readFileSync('agent_scripts/guides-meta.js', 'utf8');

var miss = { index: [], topics: [], search: [], sitemap: [], shell: [] };
guides.forEach(function (g) {
  if (idx.indexOf(g) === -1) miss.index.push(g);
  if (tp.indexOf(g) === -1) miss.topics.push(g);
  if (sj.indexOf('"file":"' + g + '"') === -1) miss.search.push(g);
  if (sm.indexOf('/' + g + '<') === -1) miss.sitemap.push(g);
  if (shell.indexOf("'" + g + "'") === -1) miss.shell.push(g);
});
console.log('\n=== guides MISSING from each required surface ===');
var anyMiss = false;
Object.keys(miss).forEach(function (k) {
  if (miss[k].length) {
    anyMiss = true;
    console.log('  ' + k + ': ' + miss[k].length + ' -> ' + miss[k].join(', '));
  }
});
if (!anyMiss) console.log('  none - every guide is present on all five surfaces');

var metaMissing = guides.filter(function (g) { return meta.indexOf("'" + g + "'") === -1; });
console.log('\n=== head-rebuild metadata (informational, not a gate) ===');
console.log('  guides-meta.js lists ' + (guides.length - metaMissing.length) + '/' + guides.length +
  '; this is a partial rebuild list, not a navigation surface.');

var restored = ['axum', 'actix-web', 'rocket', 'warp', 'salvo'];
console.log('\n=== Rust web framework guides ===');
var broken = false;
restored.forEach(function (name) {
  var file = name + '.html';
  var ok = idx.indexOf('data-file="' + file + '"') !== -1 &&
    tp.indexOf('href="' + file + '#') !== -1 &&
    search.some(function (e) { return e.file === file; }) &&
    sm.indexOf('/' + file + '<') !== -1 &&
    shell.indexOf("'" + file + "'") !== -1;
  if (!ok) broken = true;
  console.log('  ' + (ok ? 'OK   ' : 'FAIL ') + file);
});

if (anyMiss || broken) process.exit(1);
