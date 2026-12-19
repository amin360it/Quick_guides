const fs = require('fs');

// ---------------------------------------------------------------------------
// 1. shell.js — replace the nav builder with a single mega trigger + panel
// ---------------------------------------------------------------------------
let s = fs.readFileSync('assets/shell.js', 'utf8');

const navAt = s.indexOf("var nav = document.getElementById('topnav');");
const jsStart = s.lastIndexOf('(function () {', navAt);
const jsEnd = s.indexOf('// ---------- Guide marks ----------------------------------------------------');
if (navAt < 0 || jsStart < 0 || jsEnd < 0) throw new Error('JS markers not found ' + jsStart + ' ' + jsEnd);

const jsNew = String.raw`(function () {
  var nav = document.getElementById('topnav');
  if (!nav) return;
  var header = document.querySelector('header.top');
  var spacer = header && header.querySelector('.spacer');
  // Put the menu immediately after the lockup, before the spacer, on every
  // page. The spacer then pushes the right-hand controls over.
  if (header && spacer && spacer.parentNode === header) header.insertBefore(nav, spacer);
  nav.innerHTML = '';

  var NS = 'http://www.w3.org/2000/svg';
  var currentFile = (location.pathname.split('/').pop() || '');

  var item = document.createElement('div');
  item.className = 'tn-item tn-mega';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tn-btn';
  btn.id = 'tnGuidesBtn';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  btn.textContent = 'Guides';

  var caret = document.createElementNS(NS, 'svg');
  caret.setAttribute('class', 'tn-caret');
  caret.setAttribute('viewBox', '0 0 24 24');
  caret.setAttribute('fill', 'none');
  caret.setAttribute('stroke', 'currentColor');
  caret.setAttribute('stroke-width', '2.5');
  caret.setAttribute('stroke-linecap', 'round');
  caret.setAttribute('stroke-linejoin', 'round');
  caret.setAttribute('aria-hidden', 'true');
  var cp = document.createElementNS(NS, 'path');
  cp.setAttribute('d', 'm9 5 7 7-7 7');
  caret.appendChild(cp);
  btn.appendChild(caret);
  item.appendChild(btn);

  var menu = document.createElement('div');
  menu.className = 'tn-menu tn-mega-panel';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'All guides');

  var filterBox = document.createElement('div');
  filterBox.className = 'tn-filter';
  var input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Filter guides\u2026';
  input.setAttribute('aria-label', 'Filter guides');
  input.setAttribute('autocomplete', 'off');
  filterBox.appendChild(input);
  menu.appendChild(filterBox);

  var scroll = document.createElement('div');
  scroll.className = 'tn-scroll tn-mega-cols';
  var cols = [];
  for (var g = 0; g < GUIDES_CATALOG.length; g++) {
    var group = GUIDES_CATALOG[g];
    var col = document.createElement('div');
    col.className = 'tn-col';
    var head = document.createElement('div');
    head.className = 'tn-col-h';
    head.textContent = group.name;
    col.appendChild(head);
    var colLinks = [];
    for (var k = 0; k < group.guides.length; k++) {
      var gd = group.guides[k];
      var a = document.createElement('a');
      a.className = 'tn-link';
      a.href = gd[0];
      a.setAttribute('data-file', gd[0]);
      a.setAttribute('data-cat', group.id);
      a.textContent = gd[1];
      if (gd[0] === currentFile) a.className += ' cur';
      col.appendChild(a);
      colLinks.push(a);
    }
    scroll.appendChild(col);
    cols.push({ el: col, links: colLinks });
  }
  menu.appendChild(scroll);

  var note = document.createElement('a');
  note.className = 'tn-menu-note';
  note.href = 'index.html#guides';
  note.textContent = 'All guides and topics \u203A';
  menu.appendChild(note);

  item.appendChild(menu);
  nav.appendChild(item);

  function setOpen(open) {
    item.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    setOpen(!item.classList.contains('open'));
  });

  var hoverMq = window.matchMedia ? window.matchMedia('(hover:hover) and (pointer:fine)') : null;
  function canHover() { return hoverMq ? hoverMq.matches : false; }
  var timer = null;
  item.addEventListener('mouseenter', function () {
    if (!canHover()) return;
    clearTimeout(timer);
    setOpen(true);
  });
  item.addEventListener('mouseleave', function () {
    if (!canHover()) return;
    if (document.activeElement && item.contains(document.activeElement)) return;
    timer = setTimeout(function () { setOpen(false); }, 180);
  });

  document.addEventListener('click', function (e) {
    if (!item.classList.contains('open')) return;
    if (item.contains(e.target)) return;
    setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && item.classList.contains('open')) {
      setOpen(false);
      btn.focus();
    }
  });

  input.addEventListener('input', function () {
    var q = input.value.trim().toLowerCase();
    for (var i = 0; i < cols.length; i++) {
      var shown = 0;
      for (var j = 0; j < cols[i].links.length; j++) {
        var show = !q || cols[i].links[j].textContent.toLowerCase().indexOf(q) !== -1;
        cols[i].links[j].style.display = show ? '' : 'none';
        if (show) shown++;
      }
      cols[i].el.style.display = shown ? '' : 'none';
    }
  });

  // -------------------------------------------------------------------------
  // Mobile: right-side off-canvas with the same categories and guide links
  // -------------------------------------------------------------------------
  var offBtn = document.getElementById('navBtn');
  if (!offBtn) {
    offBtn = document.createElement('button');
    offBtn.id = 'navBtn';
    offBtn.className = 'btn nav-btn';
    offBtn.type = 'button';
    offBtn.setAttribute('aria-label', 'Open guides menu');
    offBtn.setAttribute('aria-expanded', 'false');
    offBtn.setAttribute('aria-controls', 'navCanvas');
    offBtn.innerHTML = '<svg class="theme-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/><path d="m14 15 3 3 3-3"/></svg><span class="nav-btn-label">Guides</span>';
    // sit right after the (hidden on mobile) top nav, before the spacer
    if (nav.parentNode) nav.parentNode.insertBefore(offBtn, nav.nextSibling);
  }

  var canvas = document.getElementById('navCanvas');
  var backdrop = document.getElementById('navCanvasBackdrop');
  if (!canvas) {
    backdrop = document.createElement('div');
    backdrop.id = 'navCanvasBackdrop';
    backdrop.className = 'nav-canvas-backdrop';
    document.body.appendChild(backdrop);
    canvas = document.createElement('aside');
    canvas.id = 'navCanvas';
    canvas.className = 'nav-canvas';
    canvas.setAttribute('aria-label', 'Guides menu');
    canvas.innerHTML = '<div class="nav-canvas-head"><strong>Browse guides</strong><button type="button" class="btn nav-canvas-close" id="navCanvasClose" aria-label="Close guides menu"><svg class="theme-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="nav-canvas-body" id="navCanvasBody"></div>';
    document.body.appendChild(canvas);
  }
  var canvasBody = document.getElementById('navCanvasBody');

  function buildCanvas() {
    if (!canvasBody || canvasBody.getAttribute('data-built') === '1') return;
    for (var g = 0; g < GUIDES_CATALOG.length; g++) {
      (function (group) {
        var det = document.createElement('details');
        det.className = 'nav-cg';
        if (group.guides.some(function (gd) { return gd[0] === currentFile; })) det.open = true;
        var sum = document.createElement('summary');
        sum.className = 'nav-cg-sum';
        sum.innerHTML = '<span class="nav-cg-name"></span><span class="nav-cg-n"></span>';
        sum.querySelector('.nav-cg-name').textContent = group.name;
        sum.querySelector('.nav-cg-n').textContent = group.guides.length;
        det.appendChild(sum);
        var list = document.createElement('div');
        list.className = 'nav-cg-list';
        for (var k = 0; k < group.guides.length; k++) {
          var gd = group.guides[k];
          var a = document.createElement('a');
          a.className = 'nav-cg-link' + (gd[0] === currentFile ? ' cur' : '');
          a.href = gd[0];
          a.textContent = gd[1];
          list.appendChild(a);
        }
        var sec = document.createElement('a');
        sec.className = 'nav-cg-sec';
        sec.href = 'index.html#cat-' + group.id;
        sec.textContent = 'View ' + group.name + ' section \u203A';
        list.appendChild(sec);
        det.appendChild(list);
        canvasBody.appendChild(det);
      })(GUIDES_CATALOG[g]);
    }
    canvasBody.setAttribute('data-built', '1');
  }

  function openOffcanvas() {
    buildCanvas();
    canvas.classList.add('open');
    backdrop.classList.add('open');
    offBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nav-canvas-open');
  }
  function closeOffcanvas() {
    if (!canvas) return;
    canvas.classList.remove('open');
    backdrop.classList.remove('open');
    offBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-canvas-open');
  }

  offBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (canvas.classList.contains('open')) closeOffcanvas();
    else openOffcanvas();
  });
  backdrop.addEventListener('click', closeOffcanvas);
  var closeBtn = document.getElementById('navCanvasClose');
  if (closeBtn) closeBtn.addEventListener('click', closeOffcanvas);
  canvas.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (a) closeOffcanvas();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeOffcanvas();
  });
  document.addEventListener('click', function (e) {
    if (canvas && canvas.classList.contains('open') && !canvas.contains(e.target) && e.target !== offBtn && !offBtn.contains(e.target)) closeOffcanvas();
  });
})();

`;

const eolJs = s.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
s = s.slice(0, jsStart) + jsNew.replace(/\n/g, eolJs) + s.slice(jsEnd);
fs.writeFileSync('assets/shell.js', s);
console.log('shell.js patched');

// ---------------------------------------------------------------------------
// 2. shell.css — replace the panel/off-canvas region with the new design
// ---------------------------------------------------------------------------
let c = fs.readFileSync('assets/shell.css', 'utf8');
const cssStart = c.indexOf('/* panel: mega dropdown per top-level category */');
const cssEnd = c.indexOf('/* The bar no longer wraps, so below tablet width the brand shrinks and the');
if (cssStart < 0 || cssEnd < 0) throw new Error('CSS markers not found ' + cssStart + ' ' + cssEnd);

const cssNew = String.raw`/* Mega panel: one trigger, a wide multi-column sheet of top-level
   categories, each column listing its guide links. */
.topnav .tn-menu{
  position:absolute; top:100%; left:0; z-index:70;
  background:var(--panel); border:1px solid var(--am-line); border-top:3px solid var(--brand);
  box-shadow:0 18px 40px rgba(16,24,40,.25);
  display:none;
}
.topnav .tn-item.open > .tn-menu{display:block;}
.topnav .tn-menu.tn-mega-panel{
  position:fixed; top:var(--topbar-h); left:50%; transform:translateX(-50%);
  width:min(1180px, calc(100vw - 24px)); max-height:min(78vh, 760px);
  display:none; flex-direction:column; overflow:hidden;
}
.topnav .tn-item.open > .tn-menu.tn-mega-panel{display:flex;}

.topnav .tn-filter{padding:12px 16px 10px; border-bottom:1px solid var(--am-line); background:var(--bg);}
.topnav .tn-filter input{
  width:100%; height:38px; padding:0 12px; font:inherit; font-size:13.5px;
  border:1px solid var(--am-line); border-radius:var(--radius);
  background:var(--panel); color:var(--text); outline:none;
}
.topnav .tn-filter input:focus{border-color:var(--brand); box-shadow:0 0 0 2px var(--accent-soft);}

.topnav .tn-scroll{overflow-y:auto;}
.topnav .tn-mega-cols{
  display:grid; grid-template-columns:repeat(4, minmax(0, 1fr));
  gap:0 20px; padding:16px 18px 20px;
}
.topnav .tn-col{min-width:0;}
.topnav .tn-col-h{
  font-size:10.5px; font-weight:700; text-transform:uppercase;
  letter-spacing:.14em; color:var(--muted);
  padding:0 8px 7px; margin-bottom:4px;
  border-bottom:1px solid var(--am-line);
}
.topnav .tn-link{
  display:block; padding:6px 8px;
  font-size:13px; color:var(--text); text-decoration:none; line-height:1.35;
  border-radius:var(--radius);
  transition:background .1s ease, color .1s ease;
}
.topnav .tn-link:hover{ background:var(--am-hover); color:var(--accent); }
.topnav .tn-link:focus-visible{outline:2px solid var(--brand); outline-offset:-2px;}
.topnav .tn-link.cur{ color:var(--accent); font-weight:700; background:var(--am-active); box-shadow:inset 3px 0 0 var(--brand); }
.topnav .tn-menu-note{
  display:block; padding:11px 16px; font-size:12.5px; font-weight:700;
  color:var(--accent); text-decoration:none;
  border-top:1px solid var(--am-line); background:var(--bg);
}
.topnav .tn-menu-note:hover{background:var(--am-hover); color:var(--brand);}

@media (max-width:1100px){
  .topnav .tn-mega-cols{grid-template-columns:repeat(2, minmax(0, 1fr));}
}

/* Mobile: hide the bar, expose a Guides button and a right-side off-canvas */
.nav-btn{display:none; align-items:center; gap:8px; white-space:nowrap;}
.nav-btn-label{font-size:13px;}
.nav-canvas-backdrop{position:fixed; inset:0; background:rgba(2,10,28,.45); opacity:0; pointer-events:none; transition:opacity .18s ease; z-index:90;}
.nav-canvas-backdrop.open{opacity:1; pointer-events:auto;}
.nav-canvas{position:fixed; top:0; right:0; bottom:0; width:min(360px, calc(100vw - 24px)); background:var(--panel); border-left:1px solid var(--am-line); box-shadow:-12px 0 30px rgba(0,0,0,.22); transform:translateX(100%); transition:transform .2s ease; z-index:91; display:flex; flex-direction:column; visibility:hidden;}
.nav-canvas.open{transform:translateX(0); visibility:visible;}
.nav-canvas-head{display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 16px; border-bottom:1px solid var(--am-line); background:var(--bg); color:var(--text);}
.nav-canvas-head strong{font-size:14px;}
.nav-canvas-close{width:42px; min-width:42px; height:42px; justify-content:center; padding:0;}
.nav-canvas-body{overflow-y:auto; padding:10px 12px 18px;}
.nav-cg{border:1px solid var(--am-line); border-radius:var(--radius); background:var(--bg); margin:0 0 8px; overflow:hidden;}
.nav-cg-sum{list-style:none; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px; font-size:13px; font-weight:700; color:var(--text);}
.nav-cg-sum::-webkit-details-marker{display:none;}
.nav-cg-sum::after{content:'+'; color:var(--muted); font-size:16px; line-height:1;}
.nav-cg[open] .nav-cg-sum::after{content:'–';}
.nav-cg-n{margin-left:auto; font-size:11px; color:var(--muted); font-family:var(--font-mono); font-weight:400;}
.nav-cg-list{padding:4px 8px 10px; border-top:1px solid var(--am-line); display:flex; flex-direction:column; gap:2px;}
.nav-cg-link{display:block; padding:8px; font-size:13px; color:var(--text); text-decoration:none; border-radius:var(--radius); line-height:1.35;}
.nav-cg-link:hover{background:var(--am-hover); color:var(--accent);}
.nav-cg-link.cur{background:var(--am-active); color:var(--accent); font-weight:700; box-shadow:inset 3px 0 0 var(--brand);}
.nav-cg-sec{display:block; padding:9px 8px 2px; font-size:12px; font-weight:700; color:var(--accent); text-decoration:none;}
body.nav-canvas-open{overflow:hidden;}

@media (max-width:1100px){
  .topnav{display:none !important;}
  .nav-btn{display:inline-flex;}
}
@media (min-width:1101px){
  .nav-canvas,.nav-canvas-backdrop{display:none !important;}
}

`;

const eolCss = c.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
c = c.slice(0, cssStart) + cssNew.replace(/\n/g, eolCss) + c.slice(cssEnd);
fs.writeFileSync('assets/shell.css', c);
console.log('shell.css patched');
