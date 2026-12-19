const fs=require('fs');
let s=fs.readFileSync('assets/shell.js','utf8');
const start = s.indexOf("  var nav = document.getElementById('topnav');");
const end = s.indexOf("// ---------- Guide marks ----------------------------------------------------");
if(start<0 || end<0) throw new Error('not found '+start+' '+end);
const neu = String.raw`  var nav = document.getElementById('topnav');
  if (!nav || nav.querySelector('.tn-item')) return;
  nav.innerHTML = '';

  var NS = 'http://www.w3.org/2000/svg';
  var currentFile = (location.pathname.split('/').pop() || '');
  var items = [];

  function makeCaret(){
    var caret = document.createElementNS(NS, 'svg');
    caret.setAttribute('class', 'tn-caret');
    caret.setAttribute('viewBox', '0 0 24 24');
    caret.setAttribute('fill', 'none');
    caret.setAttribute('stroke', 'currentColor');
    caret.setAttribute('stroke-width', '2.5');
    caret.setAttribute('stroke-linecap', 'round');
    caret.setAttribute('stroke-linejoin', 'round');
    caret.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', 'm9 5 7 7-7 7');
    caret.appendChild(p);
    return caret;
  }

  function closeAll(except){
    for (var i=0;i<items.length;i++){ if(items[i]===except) continue; items[i].classList.remove('open'); var b=items[i].querySelector('.tn-btn'); if(b) b.setAttribute('aria-expanded','false'); }
  }

  for (var g = 0; g < GUIDES_CATALOG.length; g++) {
    (function(group){
      var item = document.createElement('div');
      item.className = 'tn-item tn-mega';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tn-btn';
      btn.setAttribute('aria-haspopup', 'true');
      btn.setAttribute('aria-expanded', 'false');
      btn.textContent = group.name;
      btn.appendChild(makeCaret());
      item.appendChild(btn);

      var menu = document.createElement('div');
      menu.className = 'tn-menu tn-menu-mega';
      menu.setAttribute('role', 'group');
      menu.setAttribute('aria-label', group.name + ' guides');

      var head = document.createElement('div');
      head.className = 'tn-mega-head';
      var headTitle = document.createElement('span');
      headTitle.className = 'tn-mega-title';
      headTitle.textContent = group.name;
      var headCount = document.createElement('span');
      headCount.className = 'tn-mega-count';
      headCount.textContent = group.guides.length + ' guide' + (group.guides.length===1?'':'s');
      head.appendChild(headTitle);
      head.appendChild(headCount);
      menu.appendChild(head);

      var scroll = document.createElement('div');
      scroll.className = 'tn-scroll tn-mega-links';
      for (var k = 0; k < group.guides.length; k++) {
        var gd = group.guides[k];
        var a = document.createElement('a');
        a.className = 'tn-link';
        a.href = gd[0];
        a.setAttribute('data-file', gd[0]);
        a.setAttribute('data-cat', group.id);
        a.textContent = gd[1];
        if (gd[0] === currentFile) { a.className += ' cur'; item.classList.add('has-current'); }
        scroll.appendChild(a);
      }
      menu.appendChild(scroll);

      var note = document.createElement('a');
      note.className = 'tn-menu-note';
      note.href = 'index.html#cat-' + group.id;
      note.textContent = 'View ' + group.name + ' section \u203A';
      menu.appendChild(note);

      item.appendChild(menu);
      nav.appendChild(item);
      items.push(item);

      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = !item.classList.contains('open');
        closeAll(item);
        item.classList.toggle('open', willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    })(GUIDES_CATALOG[g]);
  }

  document.addEventListener('click', function (e) {
    if (nav.contains(e.target)) return;
    closeAll(null);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var openItem = null;
      for (var i=0;i<items.length;i++) if(items[i].classList.contains('open')) openItem=items[i];
      closeAll(null);
      if(openItem){ var b=openItem.querySelector('.tn-btn'); if(b) b.focus(); }
    }
  });

  var hoverMq = window.matchMedia ? window.matchMedia('(hover:hover) and (pointer:fine)') : null;
  function canHover(){ return hoverMq ? hoverMq.matches : false; }
  for (var hi=0; hi<items.length; hi++){
    (function(item){
      var btn=item.querySelector('.tn-btn');
      var timer=null;
      item.addEventListener('mouseenter', function(){ if(!canHover()) return; clearTimeout(timer); closeAll(item); item.classList.add('open'); btn.setAttribute('aria-expanded','true'); });
      item.addEventListener('mouseleave', function(){ if(!canHover()) return; timer=setTimeout(function(){ item.classList.remove('open'); btn.setAttribute('aria-expanded','false'); }, 180); });
    })(items[hi]);
  }
}

`;
s=s.slice(0,start) + neu + s.slice(end);
fs.writeFileSync('assets/shell.js',s);
console.log('ok');
