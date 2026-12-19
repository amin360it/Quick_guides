// Run the injected Favorites IIFE against a tiny DOM shim. This is the part a
// static check cannot see: toggle, section targeting and list rendering.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const js = fs.readFileSync(path.join(ROOT, 'assets', 'shell.js'), 'utf8');
const start = js.indexOf('// ---------- Favorites');
if (start < 0) throw new Error('Favorites block not found');
const code = js.slice(start);

let bad = 0;
function ok(label, cond) {
  console.log((cond ? '  OK   ' : '  FAIL ') + label);
  if (!cond) bad++;
}

function El(tag) {
  const self = this;
  let text = '';
  this.tagName = tag.toUpperCase();
  this.children = [];
  this.attrs = {};
  this.handlers = {};
  this.className = '';
  this.innerHTML = '';
  this.href = '';
  this.type = '';
  this.title = '';
  this.disabled = false;
  this.style = {};
  const classes = new Set();
  this.classList = {
    add(c) { classes.add(c); },
    remove(c) { classes.delete(c); },
    contains(c) { return classes.has(c); }
  };
  Object.defineProperty(this, 'textContent', {
    get() { return text; },
    set(v) { text = String(v); self.children = []; }
  });
}
El.prototype.setAttribute = function (k, v) {
  this.attrs[k] = String(v);
  if (k === 'id') this.id = String(v);
};
El.prototype.getAttribute = function (k) {
  return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
};
El.prototype.addEventListener = function (k, fn) {
  (this.handlers[k] = this.handlers[k] || []).push(fn);
};
El.prototype.appendChild = function (c) { this.children.push(c); c.parentNode = this; return c; };
El.prototype.insertBefore = function (c, ref) {
  const i = ref ? this.children.indexOf(ref) : -1;
  if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
  c.parentNode = this; return c;
};
El.prototype.querySelector = function (sel) {
  if (sel === '.mode-wrap') {
    return this.children.filter((c) => c.className === 'mode-wrap')[0] || null;
  }
  return null;
};
El.prototype.click = function () {
  (this.handlers.click || []).forEach((fn) => fn.call(this, { target: this, stopPropagation() {} }));
};
El.prototype.focus = function () { this._focused = true; };
El.prototype.getBoundingClientRect = function () { return { top: this._top || 0 }; };

function env(page, stored) {
  const byId = {};
  const header = new El('header');
  header.className = 'top';
  header.offsetHeight = 56;
  const modeWrap = new El('div');
  modeWrap.className = 'mode-wrap';
  header.appendChild(modeWrap);

  const band = new El('span');
  band.className = 'am-band-t';
  band.textContent = 'Flutter';

  const mk = (id, tag, cls) => {
    const e = new El(tag || 'div');
    if (id) { e.id = id; byId[id] = e; }
    if (cls) e.className = cls;
    return e;
  };

  const h1 = mk('ch1', 'h2'); h1.textContent = '1 · Startup'; h1._top = 200;
  const h2 = mk('ch2', 'h2'); h2.textContent = '2 · Routing'; h2._top = 200;
  const h3 = mk('ch2-match', 'h3'); h3.textContent = '2.1 Matching'; h3._top = 200;

  const favList = mk('favList');
  const favCount = mk('favCount', 'span');
  const favClear = mk('favClear', 'button');

  const data = new Map();
  (stored || []).forEach((f) => data.set('amin360it-favs', JSON.stringify(stored)));
  const localStorage = {
    getItem(k) { return data.has(k) ? data.get(k) : null; },
    setItem(k, v) { data.set(k, String(v)); }
  };

  const document = {
    body: new El('body'),
    addEventListener(k, fn) { (this._handlers = this._handlers || {})[k] = (this._handlers[k] || []).concat(fn); },
    querySelector(sel) {
      if (sel === 'header.top') return header;
      if (sel === '.am-band-t') return band;
      if (sel === '.mode-wrap') return modeWrap;
      if (sel.charAt(0) === '#') return byId[sel.slice(1)] || null;
      return null;
    },
    querySelectorAll(sel) {
      return sel === 'main h2[id], main h3[id]' ? [h1, h2, h3] : [];
    },
    getElementById(id) { return byId[id] || null; },
    createElement(tag) {
      const e = new El(tag);
      const set = e.setAttribute;
      e.setAttribute = function (k, v) {
        set.call(e, k, v);
        if (k === 'id') byId[String(v)] = e;
      };
      return e;
    },
    title: 'Flutter - Advanced App Development'
  };
  const window = { handlers: {}, addEventListener(k, fn) { (this.handlers[k] = this.handlers[k] || []).push(fn); } };
  const location = { pathname: '/guides/' + page };

  new Function('document', 'window', 'localStorage', 'location', 'setTimeout', 'FAV_KEY', code)(
    document, window, localStorage, location, (fn) => { fn(); return 1; }, 'amin360it-favs'
  );
  // The star sets .id directly, so find it in the header rather than the registry.
  const star = header.children.filter((e) => e.id === 'favBtn')[0] || null;
  return { star, header, h1, h2, h3, favList, favCount, favClear, localStorage, byId };
}

console.log('=== star opens the saved drawer ===');
let t = env('flutter.html');
ok('star injected after the mode control',
  t.header.children[t.header.children.length - 1] === t.star && !!t.star);
ok('initial state is unsaved', t.star.getAttribute('data-saved') === 'false');
t.star.click();
ok('star opens the drawer', t.byId.favDrawer.classList.contains('open'));
ok('star reports expanded', t.star.getAttribute('aria-expanded') === 'true');
t.star.click();
ok('second press closes it', !t.byId.favDrawer.classList.contains('open'));
t.star.click();
t.byId.favToggle.click();
let saved = JSON.parse(t.localStorage.getItem('amin360it-favs'));
ok('drawer toggle saves the page at the top', saved.length === 1 && saved[0].href === 'flutter.html');
ok('entry carries title/page/added', !!saved[0].title && saved[0].page === 'flutter.html' && !!saved[0].added);
ok('toggle now pressed', t.byId.favToggle.getAttribute('aria-pressed') === 'true');
t.byId.favToggle.click();
saved = JSON.parse(t.localStorage.getItem('amin360it-favs'));
ok('second press removes it', saved.length === 0 && t.byId.favToggle.getAttribute('aria-pressed') === 'false');

t.h1._top = -100;
t.h2._top = 80;
t.byId.favToggle.click();
saved = JSON.parse(t.localStorage.getItem('amin360it-favs'));
ok('scrolled toggle saves the exact heading', saved.length === 1 && saved[0].href === 'flutter.html#ch2');
ok('heading title used for the entry', saved[0].title === '2 · Routing');

console.log('=== list rendering on favorites.html ===');
const seed = [
  { href: 'flutter.html#ch2', title: '2 · Routing', page: 'flutter.html', added: '2026-11-30T00:00:00.000Z' },
  { href: 'python.html', title: 'Python 3.14', page: 'python.html', added: '2026-11-29T00:00:00.000Z' }
];
t = env('favorites.html', seed);
ok('two rows rendered', t.favList.children.length === 2);
ok('drawer mirrors the two rows', t.byId.favDrawerList.children.length === 2);
ok('drawer rows are compact',
  t.byId.favDrawerList.children[0].children[0].className === 'fav-link' &&
  t.byId.favDrawerList.children[0].children[2].className === 'fav-del fav-del-ic' &&
  t.byId.favDrawerList.children[0].children[2].textContent === '\u00D7');
ok('count text agrees', t.favCount.textContent === '2 favorites saved in this browser');
ok('clear enabled', t.favClear.disabled === false);
t.favList.children[0].children[2].click();
ok('row remove drops one entry', JSON.parse(t.localStorage.getItem('amin360it-favs')).length === 1);
t.favClear.click();
ok('clear all empties storage', JSON.parse(t.localStorage.getItem('amin360it-favs')).length === 0);
ok('empty state shown', t.favList.children.length === 1 && t.favList.children[0].className === 'fav-empty');
ok('clear disabled when empty', t.favClear.disabled === true);

console.log('\nproblems: ' + bad);
process.exit(bad ? 1 : 0);
