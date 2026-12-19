// Static verification of the shared Favorites feature.
// Nothing here executes the page; it asserts the cross-file contract that a
// browser regression would otherwise leave invisible.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const js = read('assets/shell.js');
const css = read('assets/shell.css');
const fav = read('favorites.html');
let bad = 0;

function need(label, haystack, needle) {
  const ok = haystack.indexOf(needle) !== -1;
  console.log((ok ? '  OK   ' : '  FAIL ') + label);
  if (!ok) bad++;
}

console.log('=== shell.js ===');
need('storage key', js, "var FAV_KEY = 'amin360it-favs';");
need('header injection', js, "star.id = 'favBtn';");
need('saved state on the star', js, "star.setAttribute('data-saved'");
need('star opens a dialog', js, "star.setAttribute('aria-haspopup', 'dialog')");
need('drawer built by the shell', js, "getElementById('favDrawer')");
need('drawer save toggle', js, "getElementById('favToggle')");
need('drawer list renderer', js, "getElementById('favDrawerList')");
need('drawer clear handler', js, "getElementById('favDrawerClear')");
need('section under header rule', js, 'getBoundingClientRect().top > top');
need('heading candidates', js, 'main h2[id], main h3[id]');
need('entry href', js, 'href: target.href');
need('entry title', js, 'title: target.title');
need('entry page', js, 'page: target.page');
need('entry added', js, 'added: new Date().toISOString()');
need('list renderer', js, "getElementById('favList')");
need('count renderer', js, "getElementById('favCount')");
need('clear handler', js, "getElementById('favClear')");
need('cross-tab sync', js, "addEventListener('storage'");

console.log('=== shell.css ===');
need('right-hand control order', css, 'header.top #favBtn{order:4;}');
need('saved icon state', css, '#favBtn[data-saved="true"] .fav-ic{fill:currentColor;}');
['.fav-tools', '.fav-count', 'button.fav-del', '#favList', '.fav-row', '.fav-link', '.fav-meta', '.fav-empty',
 '.fav-backdrop', '.fav-drawer', '.fav-drawer-list', '.fav-toggle', '.fav-del-ic']
  .forEach((sel) => need('styled ' + sel, css, sel));
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const open = (stripped.match(/{/g) || []).length;
const close = (stripped.match(/}/g) || []).length;
console.log((open === close ? '  OK   ' : '  FAIL ') + 'shell.css braces ' + open + '/' + close);
if (open !== close) bad++;

console.log('=== favorites.html ===');
['amin360it-favs', 'id="favCount"', 'id="favClear"', 'id="favList"']
  .forEach((s) => need('page contract ' + s, fav, s));

console.log('\nproblems: ' + bad);
process.exit(bad ? 1 : 0);
