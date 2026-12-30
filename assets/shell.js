/* ==========================================================================
   Amin360iT | Quick Guides - shared script
   Theme and colour-mode handling, sidebar, table of contents, search, reading
   progress and per-chapter prev/next navigation. One copy, shared by every
   guide instead of duplicated 33 times.
   Nothing in this file is guide-specific.
   ========================================================================== */

// TWO INDEPENDENT AXES, and why they are two rather than one
// data-theme = light | dark      the LIGHTNESS axis. Unchanged since launch,
// so the pre-paint script, every verifier and every existing page keep working.
// data-mode  = one of ten        the COLOUR axis. A palette family, each
// with its own light and dark variant.

// Folding them together would have meant either twenty data-theme values or
// throwing away the two-valued attribute every check depends on. Keeping them
// orthogonal means a mode can be added without touching the theme logic, and
// the light/dark behaviour that already shipped is untouched.

// The light theme previously had NO light code theme: :root declared a dark
// navy --code-bg and four of the seven code tokens were byte-identical to the
// dark theme's values, so code blocks never actually changed. That is fixed in
// the CSS, where the base :root block now carries real light code colours, and
// the mode blocks are an override of a correct base rather than a mask over a
// wrong one.

/* ==========================================================================
   Amin360iT | Pre-paint script
   Runs before first paint so there is no flash of wrong theme/mode.
   Reads from localStorage and sets data-theme and data-mode on <html>.
   Defaults: dark theme + default mode.
   ========================================================================== */

// KEYS for localStorage
var THEME_KEY = 'amin360it-theme';
var MODE_KEY = 'amin360it-mode';
var FAV_KEY = 'amin360it-favs';

// The ten valid colour-mode ids. Stored either as one of these or absent; a
// stale id is rejected rather than trusted (see readMode).
var MODE_IDS = ['default', 'nord', 'dracula', 'tokyo', 'rose', 'gruvbox', 'mocha', 'solar', 'paper', 'midnight'];

// Read stored theme (only 'dark' or 'light' are valid)
function readStored() {
  try {
    var v = localStorage.getItem(THEME_KEY);
    return (v === 'dark' || v === 'light') ? v : null;
  } catch (e) { return null; }
}

// Read stored mode (must be one of the 10 MODES ids)
function readMode() {
  try {
    var v = localStorage.getItem(MODE_KEY);
    // an unknown id is rejected rather than trusted: a stale key from a
    // renamed mode would otherwise leave the page with no palette at all
    return MODE_IDS.indexOf(v) !== -1 ? v : null;
  } catch (e) { return null; }
}

// System theme (OS preference), used only if no stored preference exists
function systemTheme() {
  return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
}

// Apply a theme name, storing it and updating chrome
function applyTheme(next) {
  var root = document.documentElement;
  root.setAttribute('data-theme', next);
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  syncChrome();
}

// Apply a mode name, storing it and updating chrome
function applyMode(id) {
  if (MODE_IDS.indexOf(id) === -1) id = 'default';
  var root = document.documentElement;
  root.setAttribute('data-mode', id);
  try { localStorage.setItem(MODE_KEY, id); } catch (e) {}
  syncChrome();
}

// syncChrome updates the UI chrome (theme icons + labels) from the current
// theme, and is called from applyTheme / applyMode on every page. The actual
// CSS token values live in assets/shell.css blocks that target
// html[data-theme="light"], html[data-theme="dark"], etc.
function syncChrome() {
  var d = document.documentElement.getAttribute('data-theme') === 'dark';
  var sun = document.getElementById('icSun');
  var moon = document.getElementById('icMoon');
  var lbl = document.getElementById('themeLabel');
  var btn = document.getElementById('themeBtn');
  if (sun) sun.style.display = d ? 'none' : '';
  if (moon) moon.style.display = d ? '' : 'none';
  if (lbl) lbl.textContent = d ? 'Light mode' : 'Dark mode';
  if (btn) btn.setAttribute('title', d ? 'Switch to light mode' : 'Switch to dark mode');
}

// PRE-PAINT: runs before first paint so there is no flash of wrong theme/mode
// This reads from localStorage and sets data-theme and data-mode on <html>
// Defaults: dark theme + default mode (matches the original behaviour).
(function() {
  var r = document.documentElement;
  try {
    var s = localStorage.getItem(THEME_KEY),
        d = (s === 'dark' || s === 'light') ? s : 'dark',
        m = localStorage.getItem(MODE_KEY);
    r.setAttribute('data-theme', d);
    r.setAttribute('data-mode', m || 'default');
  } catch (e) {}
})();

// ==========================================================================
// Theme toggle button (dark/light)
// ==========================================================================

// Get the theme button element and add click listener
var themeBtn = document.getElementById('themeBtn');
if (themeBtn) {
  themeBtn.addEventListener('click', function () {
    // Toggle whatever is showing NOW. Basing the toggle on the stored value
    // made the first click a no-op for a first-time visitor (nothing stored).
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });
}

// ==========================================================================
// Mode picker (10 colour palettes)
// ==========================================================================

// Get the mode button, popover, and related elements
var modeBtn = document.getElementById('modeBtn');
var modePop = document.getElementById('modePop');
var modeSwatch = document.getElementById('modeSwatch');
var modeLabel = document.getElementById('modeLabel');

// Build the mode picker list from the MODES array
var MODES = [
  { id: 'default', label: 'Amin360iT', swatch: '#00d1ff' },
  { id: 'nord',    label: 'Nord',       swatch: '#88c0d0' },
  { id: 'dracula', label: 'Dracula',    swatch: '#bd93f9' },
  { id: 'tokyo',   label: 'Tokyo Night', swatch: '#7aa2f7' },
  { id: 'rose',    label: 'Rose Pine',  swatch: '#c4a7e7' },
  { id: 'gruvbox', label: 'Gruvbox',    swatch: '#fe8019' },
  { id: 'mocha',   label: 'Catppuccin', swatch: '#cba6f7' },
  { id: 'solar',   label: 'Solarized',  swatch: '#268bd2' },
  { id: 'paper',   label: 'Paper',      swatch: '#a8632a' },
  { id: 'midnight', label: 'Midnight',  swatch: '#00e5a0' }
];

// Populate the mode popover if it doesn't already have children
if (modePop && !modePop.children.length) {
  for (var i = 0; i < MODES.length; i++) {
    var m = MODES[i];
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'mode-opt';
    row.setAttribute('data-mode', m.id);
    row.setAttribute('role', 'menuitemradio');
    row.title = m.label + (m.id === 'default' ? ' (brand)' : '');
    var dot = document.createElement('span');
    dot.className = 'mode-dot';
    dot.style.background = m.swatch;
    var txt = document.createElement('span');
    txt.className = 'mode-name';
    txt.textContent = m.label;
    var tick = document.createElement('span');
    tick.className = 'mode-tick';
    tick.setAttribute('aria-hidden', 'true');
    tick.textContent = '\u25B6';
    row.appendChild(dot);
    row.appendChild(txt);
    row.appendChild(tick);
    modePop.appendChild(row);
  }
}

// Mode popover click handler - apply the selected mode and close
if (modePop) {
  modePop.addEventListener('click', function (e) {
    var row = e.target.closest ? e.target.closest('[data-mode]') : null;
    if (!row) return;
    applyMode(row.getAttribute('data-mode'));
    close();
    modeBtn.focus();
  });
}

// Open/close functionality for the mode popover
function open() {
  modePop.hidden = false;
  modeBtn.setAttribute('aria-expanded', 'true');
  // focus the current selection so a keyboard user lands on the right row
  var cur = modePop.querySelector('[aria-checked="true"]');
  (cur || modePop.firstChild).focus();
}
function close() {
  modePop.hidden = true;
  modeBtn.setAttribute('aria-expanded', 'false');
}
function isOpen() { return !modePop.hidden; }

// Mode button click toggles open/close
if (modeBtn) {
  modeBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (isOpen()) close(); else open();
  });
}

// Close when clicking outside the popover
if (modePop) {
  document.addEventListener('click', function (e) {
    if (!isOpen()) return;
    if (modePop.contains(e.target) || modeBtn.contains(e.target)) return;
    close();
  });
}

// Keyboard navigation for the mode popover
if (modePop) {
  document.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    var rows = Array.prototype.slice.call(modePop.querySelectorAll('[data-mode]'));
    var at = rows.indexOf(document.activeElement);
    if (e.key === 'Escape') { close(); modeBtn.focus(); return; }
    if (e.key === 'Tab') { close(); return; }
    if (e.key === 'ArrowDown') { var next = (at + 1) % rows.length; e.preventDefault(); rows[next].focus(); }
    else if (e.key === 'ArrowUp') { var next = (at - 1 + rows.length) % rows.length; e.preventDefault(); rows[next].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); rows[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); rows[rows.length - 1].focus(); }
  });
}

// Initial mode setup: read stored mode, apply it, then sync
// If no stored mode, the pre-paint script already set a default
(function() {
  var storedMode = readMode();
  if (storedMode) {
    applyMode(storedMode);
  } else {
    // No stored mode: the pre-paint script already set a default
    // syncChrome to apply the CSS tokens for the default palette
    syncChrome();
  }
})();

// ==========================================================================
// Top-bar GUIDES menu (every page)
// A single "Guides" dropdown in #topnav. The markup it builds matches the
// .topnav .tn-item / .tn-menu design in shell.css; this is the one place the
// catalog lives, so a guide added to index.html only needs its card there.
// ==========================================================================

var GUIDES_CATALOG = [
  { id: 'web-basics', name: 'Web Basics', guides: [
    ['webapp-design.html', 'Web App Design'],
    ['web-app-development.html', 'Web App Development'],
    ['website-webapp-deployment.html', 'Website & Web App Deployment'],
    ['website-seo.html', 'Website SEO'],
    ['digital-marketing.html', 'Digital Marketing'],
    ['website-design.html', 'Website Design'],
    ['website-development.html', 'Website Development'],
    ['static-dynamic-website-development.html', 'Static & Dynamic Sites']
  ] },
  { id: 'foundations', name: 'Foundations', guides: [
    ['software-engineering.html', 'Software Engineering'],
    ['idea-to-deploy.html', 'Idea to Deploy'],
    ['ui-ux.html', 'UI / UX Design']
  ] },
  { id: 'languages', name: 'Languages', guides: [
    ['javascript.html', 'JavaScript & ES6+'],
    ['typescript.html', 'TypeScript'],
    ['csharp.html', 'C# 14 & .NET 10'],
    ['python.html', 'Python 3.14'],
    ['php.html', 'PHP 8.5'],
    ['php-oop-mysql.html', 'PHP OOP & MySQL'],
    ['c-programming.html', 'C Programming'],
    ['cpp-programming.html', 'C++ Programming'],
    ['go-programming.html', 'Go Programming'],
    ['rust-programming.html', 'Rust'],
    ['r-programming.html', 'R Programming'],
    ['windows-batch.html', 'Windows Batch Scripting'],
    ['linux-shell.html', 'Linux Bash and Shell Scripting'],
    ['hardware-interfaces.html', 'Port API and Hardware Access'],
    ['powershell-scripting.html', 'Windows PowerShell Scripting'],
    ['nodejs.html', 'Node.js'],
    ['bun.html', 'Bun'],
    ['java.html', 'Java'],
    ['python-advanced.html', 'Python Advanced'],
    ['kotlin.html', 'Kotlin'],
    ['go-advanced.html', 'Go Advanced']
  ] },
  { id: 'frontend', name: 'Frontend', guides: [
    ['html.html', 'HTML5'],
    ['css.html', 'CSS3'],
    ['bootstrap5.html', 'Bootstrap 5'],
    ['jquery.html', 'jQuery'],
    ['axios.html', 'Axios'],
    ['alpinejs.html', 'Alpine.js'],
    ['react.html', 'React 19'],
    ['ui-ux-graphics.html', 'UI / UX Design'],
    ['fontawesome-icons.html', 'Font Awesome & Material Icons']
  ] },
  { id: 'frameworks', name: 'Frameworks', guides: [
    ['laravel.html', 'Laravel 13'],
    ['laravel-blade.html', 'Laravel Blade'],
    ['aspnet-core.html', 'ASP.NET Core 10'],
    ['aspnet-core-advanced.html', 'ASP.NET Core 10 — Advanced'],
    ['winforms-wpf.html', 'C# .NET 10 Desktop'],
    ['dotnet-vue.html', '.NET Core + Vue'],
    ['laravel-vue.html', 'Laravel + Vue'],
    ['leaf-mvc.html', 'LEAF PHP MVC'],
    ['blazor.html', 'Blazor'],
    ['laravel13-advanced.html', 'Laravel 13 — Advanced Architecture'],
    ['nuxtjs.html', 'NuxtJS'],
    ['vuejs.html', 'Vue 3 Framework'],
    ['svelte.html', 'Svelte'],
    ['sveltekit.html', 'SvelteKit'],
    ['nextjs.html', 'Next.js 15'],
    ['electron-apps.html', 'Building Service Apps with Electron'],
    ['spring-boot.html', 'Spring Boot'],
    ['jsp.html', 'JSP & Servlets'],
    ['actix-web.html', 'Actix Web'],
    ['axum.html', 'Axum'],
    ['rocket.html', 'Rocket'],
    ['salvo.html', 'Salvo'],
    ['warp.html', 'Warp'],
    ['django.html', 'Django'],
    ['go-frameworks.html', 'Go Frameworks'],
    ['angularjs.html', 'AngularJS'],
    ['angular.html', 'Angular'],
    ['react-advanced.html', 'React Advanced'],
    ['nodejs-advanced.html', 'Node.js Advanced'],
    ['electron-js.html', 'Electron JS'],
    ['ejs.html', 'EJS'],
    ['ejs-express.html', 'EJS + Express'],
    ['adonisjs.html', 'AdonisJS']
  ] },
  { id: 'mobile', name: 'Mobile & Cross-Platform', guides: [
    ['dart.html', 'Dart'],
    ['flutter.html', 'Flutter — Advanced'],
    ['react-native.html', 'React Native'],
    ['capacitor.html', 'Capacitor'],
    ['vue-nuxt-capacitor.html', 'Vue / Nuxt + Capacitor']
  ] },
  { id: 'architecture', name: 'Architecture & Design', guides: [
    ['system-design.html', 'System Design'],
    ['system-design-mastery.html', 'System Design Mastery'],
    ['software-design.html', 'Software Design'],
    ['architecture.html', 'Software Architecture'],
    ['microservices.html', 'Microservices'],
    ['system-design-scale.html', 'System Design Scale']
  ] },
  { id: 'data', name: 'Data & Delivery', guides: [
    ['postgresql.html', 'PostgreSQL 18'],
    ['mysql.html', 'MySQL 9'],
    ['cicd.html', 'CI/CD Pipelines'],
    ['database.html', 'Databases & SQL'],
    ['sqlserver.html', 'SQL Server 2025 & T-SQL'],
    ['db-design.html', 'Database System Design'],
    ['mongodb.html', 'MongoDB'],
    ['api-design.html', 'API Design'],
    ['oracle-sql.html', 'Oracle SQL'],
    ['redis.html', 'Redis'],
    ['memcached.html', 'Memcached'],
    ['kafka.html', 'Apache Kafka'],
    ['rabbitmq.html', 'RabbitMQ'],
    ['elasticsearch.html', 'Elasticsearch'],
    ['excel.html', 'Excel'],
    ['database-design-relational.html', 'Database Design Relational']
  ] },
  { id: 'devops', name: 'DevOps & Hosting', guides: [
    ['git-github.html', 'Git & GitHub'],
    ['vercel.html', 'Vercel'],
    ['netlify.html', 'Netlify'],
    ['cpanel.html', 'cPanel & WHM'],
    ['it-infrastructure.html', 'IT Infrastructure'],
    ['network-design.html', 'Network System Design'],
    ['tech-networking.html', 'Tech Networking'],
    ['servers.html', 'Servers & Roles'],
    ['domains-hosting.html', 'Domains & Hosting'],
    ['package-publishing.html', 'Publishing & Deployment'],
    ['docker-compose.html', 'Docker Compose'],
    ['docker.html', 'Docker'],
    ['vm.html', 'Virtual Machines'],
    ['kubernetes.html', 'Kubernetes'],
    ['terraform.html', 'Terraform'],
    ['nginx-haproxy.html', 'Nginx and HAProxy'],
    ['observability.html', 'Observability'],
    ['identity-security.html', 'Identity and Secrets']
  ] },
  { id: 'wordpress', name: 'WordPress', guides: [
    ['wordpress.html', 'WordPress'],
    ['wp-theme.html', 'WordPress Theme Development'],
    ['wp-plugin.html', 'WordPress Plugin Development'],
    ['woocommerce.html', 'WooCommerce Store Development'],
    ['woocommerce-theme.html', 'WooCommerce Themes'],
    ['woocommerce-plugin.html', 'WooCommerce Extensions'],
    ['woocommerce-payments.html', 'WooCommerce Gateways']
  ] },
  { id: 'payments', name: 'Payments & Commerce', guides: [
    ['payments.html', 'Payments'],
    ['payment-integration.html', 'Payment Integration'],
    ['offline-payments.html', 'Offline Payments'],
    ['bkash.html', 'bKash'],
    ['nagad.html', 'Nagad'],
    ['rocket-dbbl.html', 'Rocket (DBBL)'],
    ['upay.html', 'Upay (UCB)'],
    ['sslcommerz.html', 'SSLCommerz'],
    ['aamarpay.html', 'AamarPay'],
    ['shurjopay.html', 'ShurjoPay'],
    ['portwallet.html', 'PortWallet'],
    ['tap-mcash.html', 'Tap and mCash'],
    ['stripe.html', 'Stripe'],
    ['paypal.html', 'PayPal'],
    ['payoneer.html', 'Payoneer'],
    ['adyen.html', 'Adyen'],
    ['square.html', 'Square'],
    ['braintree.html', 'Braintree'],
    ['authorize-net.html', 'Authorize.Net'],
    ['checkout-com.html', 'Checkout.com'],
    ['razorpay.html', 'Razorpay'],
    ['verifone-2checkout.html', 'Verifone (2Checkout)'],
    ['skrill.html', 'Skrill'],
    ['worldpay.html', 'Worldpay'],
    ['paystack.html', 'Paystack'],
    ['flutterwave.html', 'Flutterwave'],
    ['klarna.html', 'Klarna']
  ] },
  { id: 'ai', name: 'AI & ML', guides: [
    ['ai-engineering.html', 'AI Engineering'],
    ['n8n.html', 'n8n Automation'],
    ['chatgpt.html', 'ChatGPT'],
    ['midjourney.html', 'Midjourney'],
    ['claude.html', 'Claude'],
    ['ai-models.html', 'AI Models'],
    ['ai-tools.html', 'AI Tools']
  ] },
  { id: 'game-development', name: 'Game Development', guides: [
    ['game-development.html', "Game Development"],
    ['game-engines.html', "Game Engines & Tools"],
    ['2d-game-development.html', "2D Game Development"],
    ['3d-game-development.html', "3D Game Development"],
    ['single-player-games.html', "Single-Player Games"],
    ['multiplayer-games.html', "Multiplayer Games"],
    ['cod-online.html', "COD Online"],
    ['gta-online.html', "GTA Online"],
    ['free-fire-online.html', "Free Fire Online"],
    ['offline-games.html', "Offline Games"],
    ['game-servers.html', "Game Server Systems"],
    ['game-data.html', "Game Data & Persistence"],
    ['game-security.html', "Game Security & Anti-Cheat"],
    ['game-studio.html', "Game Studio & Production"],
  ] },
];

(function () {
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
  // tabbing out of the panel closes it, so it cannot be left open behind the
  // next header control
  item.addEventListener('focusout', function (e) {
    if (!item.contains(e.relatedTarget)) setOpen(false);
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

  // a link inside the panel closes it before the page changes, so the sheet
  // never stays open over the destination
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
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
    var cb = document.getElementById('navCanvasClose');
    if (cb) cb.focus();
  }
  function closeOffcanvas() {
    if (!canvas || !canvas.classList.contains('open')) return;
    canvas.classList.remove('open');
    backdrop.classList.remove('open');
    offBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nav-canvas-open');
    offBtn.focus();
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

// ---------- Guide marks ----------------------------------------------------
// guide file -> inner markup of a 24x24 monochrome glyph. Every fill and
// stroke is currentColor so a mark follows the theme and the colour mode.
// Built from build/tmp/geticons.js (simple-icons, fetched once at build time)
// plus hand-drawn glyphs; regenerate there rather than editing this literal.
//
// The letter avatar in each card stays the no-JS fallback: hydration replaces
// it only when a mark is known, so an unknown guide keeps its letter.
var GUIDE_ICONS = {
  "game-development.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 12h4l2-5 3 10 2-5h1\"/><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"3\"/></g>",
  "game-engines.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 3 9 5-9 5-9-5Z\"/><path d=\"m3 13 9 5 9-5\"/><path d=\"m3 17 9 5 9-5\"/></g>",
  "2d-game-development.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18\"/><path d=\"M8 14h3M14 14h3\"/></g>",
  "3d-game-development.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 2 9 5v10l-9 5-9-5V7Z\"/><path d=\"m12 12 9-5M12 12v10M12 12 3 7\"/></g>",
  "single-player-games.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 5h8a2 2 0 0 1 2 2v11l-6-3-6 3V7a2 2 0 0 1 2-2Z\"/></g>",
  "multiplayer-games.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"6\" cy=\"12\" r=\"2\"/><circle cx=\"18\" cy=\"6\" r=\"2\"/><circle cx=\"18\" cy=\"18\" r=\"2\"/><path d=\"m8 11 8-4M8 13l8 4\"/></g>",
  "cod-online.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M12 4v4M12 16v4M4 12h4M16 12h4\"/></g>",
  "gta-online.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 21h18\"/><path d=\"M5 21V9l4-3v15M13 21V5l6 3v13\"/></g>",
  "free-fire-online.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v4M12 17v4M3 12h4M17 12h4\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/></g>",
  "offline-games.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 4h11l3 3v13H5Z\"/><path d=\"M8 12h8M8 16h5\"/></g>",
  "game-servers.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"6\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"18\" height=\"6\" rx=\"1\"/><path d=\"M7 7h.01M7 17h.01\"/></g>",
  "game-data.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/></g>",
  "game-security.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6Z\"/><path d=\"m9 12 2 2 4-4\"/></g>",
  "game-studio.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"7\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M8 7V4h8v3M8 13h8M8 17h5\"/></g>",
  "woocommerce-payments.html": "<path d=\"M3 6h2l2 11h11l2-7H7\"/><circle cx=\"9\" cy=\"20\" r=\"1.5\"/><circle cx=\"17\" cy=\"20\" r=\"1.5\"/>",
  "woocommerce-plugin.html": "<path d=\"M3 6h2l2 11h11l2-7H7\"/><circle cx=\"9\" cy=\"20\" r=\"1.5\"/><circle cx=\"17\" cy=\"20\" r=\"1.5\"/>",
  "woocommerce-theme.html": "<path d=\"M3 6h2l2 11h11l2-7H7\"/><circle cx=\"9\" cy=\"20\" r=\"1.5\"/><circle cx=\"17\" cy=\"20\" r=\"1.5\"/>",
  "woocommerce.html": "<path d=\"M3 6h2l2 11h11l2-7H7\"/><circle cx=\"9\" cy=\"20\" r=\"1.5\"/><circle cx=\"17\" cy=\"20\" r=\"1.5\"/>",
  "klarna.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "flutterwave.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "paystack.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "worldpay.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "skrill.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "verifone-2checkout.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "razorpay.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "checkout-com.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "authorize-net.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "braintree.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "square.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "adyen.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "payoneer.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "paypal.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "stripe.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "tap-mcash.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "portwallet.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "shurjopay.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "aamarpay.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "sslcommerz.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "upay.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "rocket-dbbl.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "nagad.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "bkash.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "offline-payments.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "payment-integration.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "payments.html": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
  "identity-security.html": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M8 4v5\"/>",
  "observability.html": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M8 4v5\"/>",
  "database-design-relational.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/>",
  "system-design-scale.html": "<path d=\"M3 21h18M5 21V10l7-6 7 6v11M9 21v-5h6v5\"/>",
  "adonisjs.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "ejs-express.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "ejs.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "electron-js.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "nodejs-advanced.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "react-advanced.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "angular.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "angularjs.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "go-frameworks.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "go-advanced.html": "<path d=\"m8 6-6 6 6 6M16 6l6 6-6 6\"/>",
  "kotlin.html": "<path d=\"m8 6-6 6 6 6M16 6l6 6-6 6\"/>",
  "django.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "python-advanced.html": "<path d=\"m8 6-6 6 6 6M16 6l6 6-6 6\"/>",
  "excel.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/>",
  "ai-tools.html": "<path d=\"M12 3l2 5.5L19.5 11 14 13l-2 6-2-6-5.5-2L10 8.5z\"/>",
  "nginx-haproxy.html": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M8 4v5\"/>",
  "terraform.html": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M8 4v5\"/>",
  "kubernetes.html": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M8 4v5\"/>",
  "elasticsearch.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/>",
  "rabbitmq.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/>",
  "kafka.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/>",
  "memcached.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/>",
  "redis.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"8\" ry=\"3\"/><path d=\"M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6\"/>",
  "vm.html": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M8 4v5\"/>",
  "docker.html": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 9h18M8 4v5\"/>",
  "actix-web.html": "<rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M8 10h2M14 10h2M8 14h8\"/>",
  "ai-engineering.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 3.5 13 9l5.5 2-5.5 2-2 5.5-2-5.5L4.5 11 10 9z\"/><path d=\"m18.4 15.6.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z\"/></g>",
  "ai-models.html": "<rect x=\"4\" y=\"6\" width=\"16\" height=\"12\" rx=\"3\"/><circle cx=\"9\" cy=\"12\" r=\"1.2\"/><circle cx=\"15\" cy=\"12\" r=\"1.2\"/><path d=\"M12 2v4M2 12h2M20 12h2\"/>",
  "alpinejs.html": "<path d=\"m24 12-5.72 5.746-5.724-5.741 5.724-5.75L24 12zM5.72 6.254 0 12l5.72 5.746h11.44L5.72 6.254z\"/>",
  "api-design.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8.6 4C6.7 4 6.7 7.2 6.7 8.7 6.7 10.4 5.2 12 5.2 12s1.5 1.6 1.5 3.3c0 1.5 0 4.7 1.9 4.7M15.4 4c1.9 0 1.9 3.2 1.9 4.7 0 1.7 1.5 3.3 1.5 3.3s-1.5 1.6-1.5 3.3c0 1.5 0 4.7-1.9 4.7\"/><circle cx=\"12\" cy=\"12\" r=\"1.7\"/></g>",
  "architecture.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 21h18M5.5 21V10L12 4.8 18.5 10v11M9.6 21v-5.6h4.8V21M9 12.6h6\"/></g>",
  "aspnet-core-advanced.html": "<path d=\"M24 8.77h-2.468v7.565h-1.425V8.77h-2.462V7.53H24zm-6.852 7.565h-4.821V7.53h4.63v1.24h-3.205v2.494h2.953v1.234h-2.953v2.604h3.396zm-6.708 0H8.882L4.78 9.863a2.896 2.896 0 0 1-.258-.51h-.036c.032.189.048.592.048 1.21v5.772H3.157V7.53h1.659l3.965 6.32c.167.261.275.442.323.54h.024c-.04-.233-.06-.629-.06-1.185V7.529h1.372zm-8.703-.693a.868.829 0 0 1-.869.829.868.829 0 0 1-.868-.83.868.829 0 0 1 .868-.828.868.829 0 0 1 .869.829Z\"/>",
  "aspnet-core.html": "<path d=\"M24 8.77h-2.468v7.565h-1.425V8.77h-2.462V7.53H24zm-6.852 7.565h-4.821V7.53h4.63v1.24h-3.205v2.494h2.953v1.234h-2.953v2.604h3.396zm-6.708 0H8.882L4.78 9.863a2.896 2.896 0 0 1-.258-.51h-.036c.032.189.048.592.048 1.21v5.772H3.157V7.53h1.659l3.965 6.32c.167.261.275.442.323.54h.024c-.04-.233-.06-.629-.06-1.185V7.529h1.372zm-8.703-.693a.868.829 0 0 1-.869.829.868.829 0 0 1-.868-.83.868.829 0 0 1 .868-.828.868.829 0 0 1 .869.829Z\"/>",
  "axum.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"m8.5 9.5 3.5-2 3.5 2v5L12 16.5l-3.5-2z\"/>",
  "axios.html": "<path d=\"M11.0683 2.89968V22.2973l-2.11399 1.70265V7.8638H4.975l6.0933-4.96412zM14.93426 0v15.76724H19.025l-6.20044 5.08865V1.4689L14.93426 0z\"/>",
  "blazor.html": "<path d=\"M23.8337 8.1013a13.9123 13.9123 0 0 1-13.6424 11.72 10.1053 10.1053 0 0 1-1.994-.121 6.111 6.111 0 0 1-5.0824-5.7607 5.9344 5.9344 0 0 1 11.867-.0838c.025.9835-.4011 1.8464-1.277 1.8713-.9356 0-1.3742-.6677-1.3742-1.5674v-2.5001a1.5313 1.5313 0 0 0-1.5196-1.5328H8.7152a3.6481 3.6481 0 1 0 2.6948 6.0794l.0733-.1093.0734.1213a2.5807 2.5807 0 0 0 2.2007 1.0479 2.9088 2.9088 0 0 0 2.6947-3.0406 7.912 7.912 0 0 0-.217-1.9324 7.4043 7.4043 0 0 0-14.6395 1.6033 7.4971 7.4971 0 0 0 7.307 7.4043s.549.05 1.1677.0357a15.8029 15.8029 0 0 0 8.4747-2.5283c.036-.025.0719.025.048.0614a12.4392 12.4392 0 0 1-9.6901 3.9625A8.7442 8.7442 0 0 1 .003 13.8603a9.049 9.049 0 0 1 3.6349-7.2471 8.8634 8.8634 0 0 1 5.229-1.7262h2.813a7.9145 7.9145 0 0 0 5.8386-2.5777.1093.1093 0 0 1 .0594-.034.1115.1115 0 0 1 .1195.0522.113.113 0 0 1 .0155.0672 7.9345 7.9345 0 0 1-1.2274 3.5493.1075.1075 0 0 0-.0132.0609.1098.1098 0 0 0 .0724.0945.109.109 0 0 0 .0619.0033 8.5054 8.5054 0 0 0 5.9134-4.876.1554.1554 0 0 1 .0546-.0527.1497.1497 0 0 1 .147 0 .1535.1535 0 0 1 .0546.0527 10.779 10.779 0 0 1 1.0575 6.8746zm-14.9383 3.527a2.188 2.188 0 1 0 2.1877 2.1878v-2.0425a.1577.1577 0 0 0-.1497-.1497Z\"/>",
  "bootstrap5.html": "<path d=\"M11.77 11.24H9.956V8.202h2.152c1.17 0 1.834.522 1.834 1.466 0 1.008-.773 1.572-2.174 1.572zm.324 1.206H9.957v3.348h2.231c1.459 0 2.232-.585 2.232-1.685s-.795-1.663-2.326-1.663zM24 11.39v1.218c-1.128.108-1.817.944-2.226 2.268-.407 1.319-.463 2.937-.42 4.186.045 1.3-.968 2.5-2.337 2.5H4.985c-1.37 0-2.383-1.2-2.337-2.5.043-1.249-.013-2.867-.42-4.186-.41-1.324-1.1-2.16-2.228-2.268V11.39c1.128-.108 1.819-.944 2.227-2.268.408-1.319.464-2.937.42-4.186-.045-1.3.968-2.5 2.338-2.5h14.032c1.37 0 2.382 1.2 2.337 2.5-.043 1.249.013 2.867.42 4.186.409 1.324 1.098 2.16 2.226 2.268zm-7.927 2.817c0-1.354-.953-2.333-2.368-2.488v-.057c1.04-.169 1.856-1.135 1.856-2.213 0-1.537-1.213-2.538-3.062-2.538h-4.16v10.172h4.181c2.218 0 3.553-1.086 3.553-2.876z\"/>",
  "bun.html": "<circle cx=\"12\" cy=\"13\" r=\"8\"/><path d=\"M9 11h.01M15 11h.01\"/><path d=\"M8.5 15c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8\"/>",
  "c-programming.html": "<path d=\"M16.5921 9.1962s-.354-3.298-3.627-3.39c-3.2741-.09-4.9552 2.474-4.9552 6.14 0 3.6651 1.858 6.5972 5.0451 6.5972 3.184 0 3.5381-3.665 3.5381-3.665l6.1041.365s.36 3.31-2.196 5.836c-2.552 2.5241-5.6901 2.9371-7.8762 2.9201-2.19-.017-5.2261.034-8.1602-2.97-2.938-3.0101-3.436-5.9302-3.436-8.8002 0-2.8701.556-6.6702 4.047-9.5502C7.444.72 9.849 0 12.254 0c10.0422 0 10.7172 9.2602 10.7172 9.2602z\"/>",
  "capacitor.html": "<path d=\"M24 3.7l-5.766 5.766 5.725 5.736-3.713 3.712L5.073 3.742 8.786.03l5.736 5.726L20.284 0 24 3.7zM.029 8.785l3.713-3.713 15.173 15.173-3.713 3.714-5.732-5.726L3.7 24 0 20.285l5.754-5.764L.029 8.785z\"/>",
  "chatgpt.html": "<path d=\"M12 3a4 4 0 0 1 4 4v1\"/><path d=\"M12 21a4 4 0 0 1-4-4v-1\"/><path d=\"M5.5 8.5a4 4 0 0 1 4.5-2\"/><path d=\"M18.5 15.5a4 4 0 0 1-4.5 2\"/><path d=\"M8 12H5a4 4 0 0 0 0 8\"/><path d=\"M16 12h3a4 4 0 0 1 0-8\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "cicd.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.5 12a8.5 8.5 0 0 1-14.9 5.6M3.5 12a8.5 8.5 0 0 1 14.9-5.6\"/><path d=\"M18.5 2.9v3.7h-3.7M5.5 21.1v-3.7h3.7\"/></g>",
  "claude.html": "<path d=\"M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z\"/>",
  "cpanel.html": "<path d=\"M4.586 9.346a.538.538 0 00-.34.113.561.561 0 00-.197.299L2.74 14.654h.922a.528.528 0 00.332-.113.561.561 0 00.2-.291l.968-3.604h.744a.677.677 0 01.317.077.703.703 0 01.24.199.732.732 0 01.129.281.65.65 0 01-.01.326.698.698 0 01-.676.526h-.385a.538.538 0 00-.337.113.561.561 0 00-.2.291l-.24.896h1.201a1.939 1.939 0 001.62-.867 1.988 1.988 0 00.265-.586l.027-.1a1.854 1.854 0 00.026-.907 1.973 1.973 0 00-1.031-1.34 1.875 1.875 0 00-.88-.21H4.587zm18.447 0a.401.401 0 00-.25.082.377.377 0 00-.14.217l-1.334 5.01a1.7 1.7 0 00.57-.096 1.806 1.806 0 00.496-.266 1.74 1.74 0 00.385-.408 1.648 1.648 0 00.234-.531l.996-3.696a.23.23 0 00-.045-.217.246.246 0 00-.2-.095h-.712zM8.381 10.643l-.133.503a.564.564 0 00-.006.26.544.544 0 00.1.221.552.552 0 00.185.154.53.53 0 00.252.06h2.157a.101.101 0 01.084.038.098.098 0 01.015.088l-.02.072-.324 1.201-.013.055a.172.172 0 01-.067.105.205.205 0 01-.127.04H9.178a.147.147 0 01-.12-.057.136.136 0 01-.027-.13c.022-.074.071-.112.147-.112h.808a.53.53 0 00.332-.112.564.564 0 00.2-.293l.132-.498H8.84a1.131 1.131 0 00-.38.065 1.152 1.152 0 00-.323.176 1.194 1.194 0 00-.256.271 1.052 1.052 0 00-.156.346l-.028.1a1.095 1.095 0 00-.013.533 1.203 1.203 0 00.212.464 1.141 1.141 0 00.918.453l2.157.006a.899.899 0 00.875-.67l.525-1.95a1.101 1.101 0 00.01-.514 1.114 1.114 0 00-.205-.444 1.149 1.149 0 00-.377-.312 1.048 1.048 0 00-.498-.12H8.38zm-6.397.01a1.924 1.924 0 00-.638.107 1.989 1.989 0 00-.553.295 1.962 1.962 0 00-.7 1.045l-.027.1a1.936 1.936 0 00-.023.905 1.955 1.955 0 00.361.786 1.986 1.986 0 00.668.554 1.875 1.875 0 00.88.21h.464l.266-.983a.23.23 0 00-.043-.215.239.239 0 00-.198-.096h-.423a.702.702 0 01-.319-.074.67.67 0 01-.24-.195.732.732 0 01-.127-.281.706.706 0 01.01-.34.73.73 0 01.256-.377.675.675 0 01.42-.14h.697a.538.538 0 00.338-.114.561.561 0 00.199-.297l.232-.89h-1.5zm11.08 0l-.982 3.689a.23.23 0 00.045.217.238.238 0 00.195.095h.711a.413.413 0 00.248-.08.363.363 0 00.143-.21l.644-2.41h.745a.678.678 0 01.318.075.708.708 0 01.238.2.735.735 0 01.129.28.65.65 0 01-.01.327l-.398 1.506a.243.243 0 00.24.312h.713a.403.403 0 00.244-.08.366.366 0 00.143-.213l.332-1.248a1.897 1.897 0 00.029-.908 1.955 1.955 0 00-.361-.79 1.987 1.987 0 00-.668-.554 1.889 1.889 0 00-.885-.209h-1.813zm5.793 0a1.458 1.458 0 00-.488.081 1.489 1.489 0 00-.752.58 1.493 1.493 0 00-.205.454l-.406 1.505a1.018 1.018 0 00-.016.508 1.139 1.139 0 00.205.446 1.095 1.095 0 00.377.312 1.071 1.071 0 00.498.115h2.502a.528.528 0 00.332-.113.561.561 0 00.2-.291l.21-.791h-2.748a.2.2 0 01-.191-.252l.299-1.127a.34.34 0 01.113-.162.281.281 0 01.18-.064h1.232a.153.153 0 01.147.193l-.026.1c-.022.075-.071.113-.146.113h-.81a.538.538 0 00-.339.111.526.526 0 00-.191.293l-.133.49h2.004a.887.887 0 00.547-.181.864.864 0 00.32-.483l.12-.45a1.11 1.11 0 00.013-.513 1.076 1.076 0 00-.203-.443 1.146 1.146 0 00-.375-.313 1.047 1.047 0 00-.498-.119h-1.772Z\"/>",
  "cpp-programming.html": "<path d=\"M22.394 6c-.167-.29-.398-.543-.652-.69L12.926.22c-.509-.294-1.34-.294-1.848 0L2.26 5.31c-.508.293-.923 1.013-.923 1.6v10.18c0 .294.104.62.271.91.167.29.398.543.652.69l8.816 5.09c.508.293 1.34.293 1.848 0l8.816-5.09c.254-.147.485-.4.652-.69.167-.29.27-.616.27-.91V6.91c.003-.294-.1-.62-.268-.91zM12 19.11c-3.92 0-7.109-3.19-7.109-7.11 0-3.92 3.19-7.11 7.11-7.11a7.133 7.133 0 016.156 3.553l-3.076 1.78a3.567 3.567 0 00-3.08-1.78A3.56 3.56 0 008.444 12 3.56 3.56 0 0012 15.555a3.57 3.57 0 003.08-1.778l3.078 1.78A7.135 7.135 0 0112 19.11zm7.11-6.715h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79zm2.962 0h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79z\"/>",
  "csharp.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3\"/><path d=\"m10 8.6-1.4 6.8M14.6 8.6 13.2 15.4M8.2 11h8M7.6 13.4h8.8\"/></g>",
  "css.html": "<path d=\"M0 0v20.16A3.84 3.84 0 0 0 3.84 24h16.32A3.84 3.84 0 0 0 24 20.16V3.84A3.84 3.84 0 0 0 20.16 0Zm14.256 13.08c1.56 0 2.28 1.08 2.304 2.64h-1.608c.024-.288-.048-.6-.144-.84-.096-.192-.288-.264-.552-.264-.456 0-.696.264-.696.84-.024.576.288.888.768 1.08.72.288 1.608.744 1.92 1.296q.432.648.432 1.656c0 1.608-.912 2.592-2.496 2.592-1.656 0-2.4-1.032-2.424-2.688h1.68c0 .792.264 1.176.792 1.176.264 0 .456-.072.552-.24.192-.312.24-1.176-.048-1.512-.312-.408-.912-.6-1.32-.816q-.828-.396-1.224-.936c-.24-.36-.36-.888-.36-1.536 0-1.44.936-2.472 2.424-2.448m5.4 0c1.584 0 2.304 1.08 2.328 2.64h-1.608c0-.288-.048-.6-.168-.84-.096-.192-.264-.264-.528-.264-.48 0-.72.264-.72.84s.288.888.792 1.08c.696.288 1.608.744 1.92 1.296.264.432.408.984.408 1.656.024 1.608-.888 2.592-2.472 2.592-1.68 0-2.424-1.056-2.448-2.688h1.68c0 .744.264 1.176.792 1.176.264 0 .456-.072.552-.24.216-.312.264-1.176-.048-1.512-.288-.408-.888-.6-1.32-.816-.552-.264-.96-.576-1.2-.936s-.36-.888-.36-1.536c-.024-1.44.912-2.472 2.4-2.448m-11.031.018c.711-.006 1.419.198 1.839.63.432.432.672 1.128.648 1.992H9.336c.024-.456-.096-.792-.432-.96-.312-.144-.768-.048-.888.24-.12.264-.192.576-.168.864v3.504c0 .744.264 1.128.768 1.128a.65.65 0 0 0 .552-.264c.168-.24.192-.552.168-.84h1.776c.096 1.632-.984 2.712-2.568 2.688-1.536 0-2.496-.864-2.472-2.472v-4.032c0-.816.24-1.44.696-1.848.432-.408 1.146-.624 1.857-.63\"/>",
  "dart.html": "<path d=\"M4.105 4.105S9.158 1.58 11.684.316a3.079 3.079 0 0 1 1.481-.315c.766.047 1.677.788 1.677.788L24 9.948v9.789h-4.263V24H9.789l-9-9C.303 14.5 0 13.795 0 13.105c0-.319.18-.818.316-1.105l3.789-7.895zm.679.679v11.787c.002.543.021 1.024.498 1.508L10.204 23h8.533v-4.263L4.784 4.784zm12.055-.678c-.899-.896-1.809-1.78-2.74-2.643-.302-.267-.567-.468-1.07-.462-.37.014-.87.195-.87.195L6.341 4.105l10.498.001z\"/>",
  "database.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"12\" cy=\"6\" rx=\"7.5\" ry=\"3\"/><path d=\"M4.5 6v12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V6\"/><path d=\"M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3\"/></g>",
  "db-design.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"10.5\" cy=\"5.5\" rx=\"6.5\" ry=\"2.6\"/><path d=\"M4 5.5v11c0 1.44 2.91 2.6 6.5 2.6s6.5-1.16 6.5-2.6v-11\"/><circle cx=\"17.5\" cy=\"17.5\" r=\"2.1\"/><path d=\"M17.5 13.9v1.1M17.5 20v1.1M13.9 17.5h1.1M20 17.5h1.1\"/></g>",
  "digital-marketing.html": "<path d=\"M3 3v18h18\"/><path d=\"M7 15l4-6 3 4 5-8\"/>",
  "docker-compose.html": "<rect x=\"3\" y=\"11\" width=\"4\" height=\"4\"/><rect x=\"8\" y=\"11\" width=\"4\" height=\"4\"/><rect x=\"13\" y=\"11\" width=\"4\" height=\"4\"/><rect x=\"8\" y=\"6\" width=\"4\" height=\"4\"/><path d=\"M3 18c4 2 10 2 14-1 2-1 3-3 3-5-1 1-3 1-4 1\"/>",
  "domains-hosting.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c2.6 2.6 3.9 5.7 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.7-3.9-9S9.4 5.6 12 3z\"/></g>",
  "dotnet-vue.html": "<path d=\"M24 8.77h-2.468v7.565h-1.425V8.77h-2.462V7.53H24zm-6.852 7.565h-4.821V7.53h4.63v1.24h-3.205v2.494h2.953v1.234h-2.953v2.604h3.396zm-6.708 0H8.882L4.78 9.863a2.896 2.896 0 0 1-.258-.51h-.036c.032.189.048.592.048 1.21v5.772H3.157V7.53h1.659l3.965 6.32c.167.261.275.442.323.54h.024c-.04-.233-.06-.629-.06-1.185V7.529h1.372zm-8.703-.693a.868.829 0 0 1-.869.829.868.829 0 0 1-.868-.83.868.829 0 0 1 .868-.828.868.829 0 0 1 .869.829Z\"/>",
  "electron-apps.html": "<path d=\"M12.0111 0c-.85 0-1.5392.6891-1.5392 1.5392 0 .8501.6891 1.5393 1.5392 1.5393.595 0 1.11-.338 1.3662-.832 2.2208 1.2675 3.847 5.4728 3.847 10.3623 0 2.0715-.2891 4.056-.825 5.7685a.3215.3215 0 0 0 .2107.403.322.322 0 0 0 .4033-.2111c.5558-1.7763.8542-3.8251.8542-5.9604 0-5.1927-1.7717-9.686-4.3206-11.0027.001-.0223.0035-.0443.0035-.0669 0-.85-.6891-1.5392-1.5393-1.5392zm0 .6432a.896.896 0 1 1 0 1.792.896.896 0 1 1 0-1.792zm-5.486 4.3052c-2.067.0074-3.6473.6646-4.3885 1.9485-.7375 1.2774-.5267 2.971.5113 4.7813a.3217.3217 0 0 0 .558-.32C2.271 9.7274 2.089 8.266 2.6938 7.2185c.821-1.422 3.033-1.9552 5.9321-1.4271a.3216.3216 0 0 0 .1153-.6329c-.784-.1428-1.5271-.2125-2.216-.21zm11.0522.0176a.3216.3216 0 0 0-.0084.6432c1.8337.0239 3.1556.5956 3.7502 1.6256.8192 1.419.1798 3.5947-1.7182 5.837a.322.322 0 0 0 .0377.4535.3215.3215 0 0 0 .4532-.0377c2.0535-2.426 2.7708-4.8661 1.7845-6.5744-.7257-1.257-2.26-1.9207-4.299-1.9472zm-2.6984.2924a.3225.3225 0 0 0-.0647.0072c-1.8568.3979-3.8333 1.1755-5.7314 2.2714-4.5699 2.6384-7.5924 6.4948-7.3601 9.3717-.4726.2628-.7928.7664-.7928 1.3455 0 .85.6892 1.5392 1.5393 1.5392.85 0 1.5392-.6891 1.5392-1.5392 0-.8501-.6891-1.5393-1.5392-1.5393-.038 0-.0754.003-.1128.0057-.1002-2.5597 2.7434-6.1412 7.048-8.6265 1.8413-1.063 3.7551-1.8163 5.5445-2.1997a.3217.3217 0 0 0-.07-.636zm-2.8787 6.2364a1.1192 1.1192 0 0 0-.2243.0255c-.6012.1301-.983.7225-.8533 1.3238.1302.6012.7226.9832 1.3238.8533.6012-.1302.9832-.7226.8533-1.3238-.1139-.526-.5816-.8844-1.0995-.8788zM4.532 13.341a.321.321 0 0 0-.2318.0835.3214.3214 0 0 0-.0214.4542c1.2682 1.3936 2.9157 2.701 4.7946 3.7857 4.4146 2.5489 9.1056 3.2849 11.5608 1.8392a1.53 1.53 0 0 0 .8966.2899c.8501 0 1.5392-.6891 1.5392-1.5392 0-.8501-.689-1.5393-1.5392-1.5393-.85 0-1.5392.6892-1.5392 1.5393 0 .276.0737.5344.201.7584-2.2448 1.214-6.631.5002-10.7976-1.9054-1.8228-1.0524-3.418-2.3181-4.6404-3.6614a.3206.3206 0 0 0-.2226-.1049zm-2.0628 4.0172a.896.896 0 1 1 0 1.792.896.896 0 1 1 0-1.792zm19.0616 0a.896.896 0 1 1 0 1.792.891.891 0 0 1-.5864-.2194c-.0025-.004-.0039-.0083-.0066-.0123a.3195.3195 0 0 0-.0957-.0914.896.896 0 0 1 .6887-1.4689zm-14.0045 1.368a.3215.3215 0 0 0-.3207.4296C8.2793 22.154 10.036 24 12.0111 24c1.4406 0 2.7735-.9822 3.8128-2.711a.3215.3215 0 0 0-.11-.4413.3219.3219 0 0 0-.4415.11c-.934 1.5537-2.0812 2.399-3.2613 2.399-1.6407 0-3.2075-1.6465-4.2-4.4179a.3216.3216 0 0 0-.2848-.2126z\"/>",
  "flutter.html": "<path d=\"M14.314 0L2.3 12 6 15.7 21.684.013h-7.357zm.014 11.072L7.857 17.53l6.47 6.47H21.7l-6.46-6.468 6.46-6.46h-7.37z\"/>",
  "fontawesome-icons.html": "<path d=\"M5 21V4\"/><path d=\"M5 5h11l-2 4 2 4H5\"/>",
  "git-github.html": "<path d=\"M13.09 23.549a1.54 1.54 0 0 1-2.18 0L.451 13.089a1.54 1.54 0 0 1 0-2.179l7.191-7.19 2.733 2.733a1.85 1.85 0 0 0 .964 2.326v6.66a1.849 1.849 0 1 0 1.54 0V8.957l2.508 2.508a1.85 1.85 0 1 0 1.09-1.09l-2.634-2.634a1.85 1.85 0 0 0-2.378-2.377L8.73 2.63 10.91.451a1.54 1.54 0 0 1 2.179 0l10.459 10.46a1.54 1.54 0 0 1 0 2.179z\"/>",
  "go-programming.html": "<path d=\"M1.811 10.231c-.047 0-.058-.023-.035-.059l.246-.315c.023-.035.081-.058.128-.058h4.172c.046 0 .058.035.035.07l-.199.303c-.023.036-.082.07-.117.07zM.047 11.306c-.047 0-.059-.023-.035-.058l.245-.316c.023-.035.082-.058.129-.058h5.328c.047 0 .07.035.058.07l-.093.28c-.012.047-.058.07-.105.07zm2.828 1.075c-.047 0-.059-.035-.035-.07l.163-.292c.023-.035.07-.07.117-.07h2.337c.047 0 .07.035.07.082l-.023.28c0 .047-.047.082-.082.082zm12.129-2.36c-.736.187-1.239.327-1.963.514-.176.046-.187.058-.34-.117-.174-.199-.303-.327-.548-.444-.737-.362-1.45-.257-2.115.175-.795.514-1.204 1.274-1.192 2.22.011.935.654 1.706 1.577 1.835.795.105 1.46-.175 1.987-.77.105-.13.198-.27.315-.434H10.47c-.245 0-.304-.152-.222-.35.152-.362.432-.97.596-1.274a.315.315 0 01.292-.187h4.253c-.023.316-.023.631-.07.947a4.983 4.983 0 01-.958 2.29c-.841 1.11-1.94 1.8-3.33 1.986-1.145.152-2.209-.07-3.143-.77-.865-.655-1.356-1.52-1.484-2.595-.152-1.274.222-2.419.993-3.424.83-1.086 1.928-1.776 3.272-2.02 1.098-.2 2.15-.07 3.096.571.62.41 1.063.97 1.356 1.648.07.105.023.164-.117.2m3.868 6.461c-1.064-.024-2.034-.328-2.852-1.029a3.665 3.665 0 01-1.262-2.255c-.21-1.32.152-2.489.947-3.529.853-1.122 1.881-1.706 3.272-1.95 1.192-.21 2.314-.095 3.33.595.923.63 1.496 1.484 1.648 2.605.198 1.578-.257 2.863-1.344 3.962-.771.783-1.718 1.273-2.805 1.495-.315.06-.63.07-.934.106zm2.78-4.72c-.011-.153-.011-.27-.034-.387-.21-1.157-1.274-1.81-2.384-1.554-1.087.245-1.788.935-2.045 2.033-.21.912.234 1.835 1.075 2.21.643.28 1.285.244 1.905-.07.923-.48 1.425-1.228 1.484-2.233z\"/>",
  "hardware-interfaces.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"7.5\" y=\"7.5\" width=\"9\" height=\"9\" rx=\"1.4\"/><path d=\"M9.7 4v3.5M14.3 4v3.5M9.7 16.5V20M14.3 16.5V20M4 9.7h3.5M4 14.3h3.5M16.5 9.7H20M16.5 14.3H20\"/></g>",
  "html.html": "<path d=\"M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z\"/>",
  "idea-to-deploy.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2.5c3.2 2 5 5.4 5 9.3l-2.4 3.4H9.4L7 11.8c0-3.9 1.8-7.3 5-9.3z\"/><circle cx=\"12\" cy=\"9.5\" r=\"1.7\"/><path d=\"M9.4 15.2 7.5 20l3.4-1.4M14.6 15.2l1.9 4.8-3.4-1.4M12 18.4v3.1\"/></g>",
  "it-infrastructure.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7.2 18.5a4.6 4.6 0 0 1-.4-9.2A6.1 6.1 0 0 1 18.5 11 3.8 3.8 0 0 1 17.6 18.5z\"/></g>",
  "java.html": "<path d=\"M8 18h8\"/><path d=\"M9 14h6\"/><path d=\"M6 10c0-3 2-4 4-5 1.5-.8 2-2 2-3\"/><path d=\"M10 2c2 2 3 3 3 5s-2 3-2 5\"/>",
  "javascript.html": "<path d=\"M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z\"/>",
  "jquery.html": "<path d=\"M1.525 5.87c-2.126 3.054-1.862 7.026-.237 10.269.037.079.078.154.118.229.023.052.049.1.077.15.013.027.031.056.047.082.026.052.054.102.081.152l.157.266c.03.049.057.097.09.146.056.094.12.187.178.281.026.04.05.078.079.117a6.368 6.368 0 00.31.445c.078.107.156.211.24.315.027.038.058.076.086.115l.22.269c.028.03.055.067.084.099.098.118.202.233.306.35l.005.006a3.134 3.134 0 00.425.44c.08.083.16.165.245.245l.101.097c.111.105.223.209.34.309.002 0 .003.002.005.003l.057.05c.102.089.205.178.31.26l.125.105c.085.068.174.133.26.2l.137.105c.093.07.192.139.287.207.035.025.07.05.106.073l.03.023.28.185.12.08c.148.094.294.184.44.272.041.02.084.044.123.068.108.062.22.125.329.183.06.034.122.063.184.094.075.042.153.083.234.125a.324.324 0 01.056.023c.033.015.064.031.096.047.12.06.245.118.375.175.024.01.05.02.076.034.144.063.289.123.438.182.034.01.07.027.105.04.135.051.274.103.411.152l.05.018c.154.052.305.102.46.15.036.01.073.023.111.033.16.048.314.105.474.137 10.273 1.872 13.258-6.177 13.258-6.177-2.508 3.266-6.958 4.127-11.174 3.169-.156-.036-.312-.086-.47-.132a13.539 13.539 0 01-.567-.182l-.062-.024c-.136-.046-.267-.097-.4-.148a1.615 1.615 0 00-.11-.04c-.148-.06-.29-.121-.433-.184-.031-.01-.057-.024-.088-.036a23.44 23.44 0 01-.362-.17 1.485 1.485 0 01-.106-.052c-.094-.044-.188-.095-.28-.143a3.947 3.947 0 01-.187-.096c-.114-.06-.227-.125-.34-.187-.034-.024-.073-.044-.112-.066a15.922 15.922 0 01-.439-.27 2.107 2.107 0 01-.118-.078 6.01 6.01 0 01-.312-.207c-.035-.023-.067-.048-.103-.073a9.553 9.553 0 01-.295-.212c-.042-.034-.087-.066-.132-.1-.088-.07-.177-.135-.265-.208l-.118-.095a10.593 10.593 0 01-.335-.28.258.258 0 00-.037-.031l-.347-.316-.1-.094c-.082-.084-.166-.164-.25-.246l-.098-.1a9.081 9.081 0 01-.309-.323l-.015-.016c-.106-.116-.21-.235-.313-.355-.027-.03-.053-.064-.08-.097l-.227-.277a21.275 21.275 0 01-.34-.449C2.152 11.79 1.306 7.384 3.177 3.771m4.943-.473c-1.54 2.211-1.454 5.169-.254 7.508a9.111 9.111 0 00.678 1.133c.23.33.484.721.793.988.107.122.223.24.344.36l.09.09c.114.11.232.217.35.325l.016.013a9.867 9.867 0 00.414.342c.034.023.063.05.096.073.14.108.282.212.428.316l.015.009c.062.045.128.086.198.13.028.018.06.042.09.06.106.068.21.132.318.197.017.007.032.016.048.023.09.055.188.108.282.157.033.02.065.035.1.054.066.033.132.068.197.102l.032.014c.135.067.273.129.408.19.034.014.063.025.092.039.111.048.224.094.336.137.05.017.097.037.144.052.102.038.21.073.31.108l.14.045c.147.045.295.104.449.13C22.164 17.206 24 11.098 24 11.098c-1.653 2.38-4.852 3.513-8.261 2.628a8.04 8.04 0 01-.449-.13c-.048-.014-.09-.029-.136-.043-.104-.036-.211-.07-.312-.109l-.144-.054c-.113-.045-.227-.087-.336-.135-.034-.015-.065-.025-.091-.04-.14-.063-.281-.125-.418-.192l-.206-.107-.119-.06a5.673 5.673 0 01-.265-.15.62.62 0 01-.062-.035c-.106-.066-.217-.13-.318-.198-.034-.019-.065-.042-.097-.062l-.208-.136c-.144-.1-.285-.208-.428-.313-.032-.029-.063-.053-.094-.079-1.499-1.178-2.681-2.79-3.242-4.613-.59-1.897-.46-4.023.56-5.75m4.292-.147c-.909 1.334-.996 2.99-.37 4.46.665 1.563 2.024 2.79 3.608 3.37.065.025.128.046.196.07l.088.027c.092.03.185.063.28.084 4.381.845 5.567-2.25 5.886-2.704-1.043 1.498-2.792 1.857-4.938 1.335a4.85 4.85 0 01-.516-.16 6.352 6.352 0 01-.618-.254 6.53 6.53 0 01-1.082-.66c-1.922-1.457-3.113-4.236-1.859-6.5\"/>",
  "jsp.html": "<path d=\"M6 3h9l4 4v14H6z\"/><path d=\"M15 3v4h4\"/><path d=\"M9 12h6M9 16h6\"/>",
  "laravel-blade.html": "<path d=\"M23.642 5.43a.364.364 0 01.014.1v5.149c0 .135-.073.26-.189.326l-4.323 2.49v4.934a.378.378 0 01-.188.326L9.93 23.949a.316.316 0 01-.066.027c-.008.002-.016.008-.024.01a.348.348 0 01-.192 0c-.011-.002-.02-.008-.03-.012-.02-.008-.042-.014-.062-.025L.533 18.755a.376.376 0 01-.189-.326V2.974c0-.033.005-.066.014-.098.003-.012.01-.02.014-.032a.369.369 0 01.023-.058c.004-.013.015-.022.023-.033l.033-.045c.012-.01.025-.018.037-.027.014-.012.027-.024.041-.034H.53L5.043.05a.375.375 0 01.375 0L9.93 2.647h.002c.015.01.027.021.04.033l.038.027c.013.014.02.03.033.045.008.011.02.021.025.033.01.02.017.038.024.058.003.011.01.021.013.032.01.031.014.064.014.098v9.652l3.76-2.164V5.527c0-.033.004-.066.013-.098.003-.01.01-.02.013-.032a.487.487 0 01.024-.059c.007-.012.018-.02.025-.033.012-.015.021-.03.033-.043.012-.012.025-.02.037-.028.014-.01.026-.023.041-.032h.001l4.513-2.598a.375.375 0 01.375 0l4.513 2.598c.016.01.027.021.042.031.012.01.025.018.036.028.013.014.022.03.034.044.008.012.019.021.024.033.011.02.018.04.024.06.006.01.012.021.015.032zm-.74 5.032V6.179l-1.578.908-2.182 1.256v4.283zm-4.51 7.75v-4.287l-2.147 1.225-6.126 3.498v4.325zM1.093 3.624v14.588l8.273 4.761v-4.325l-4.322-2.445-.002-.003H5.04c-.014-.01-.025-.021-.04-.031-.011-.01-.024-.018-.035-.027l-.001-.002c-.013-.012-.021-.025-.031-.04-.01-.011-.021-.022-.028-.036h-.002c-.008-.014-.013-.031-.02-.047-.006-.016-.014-.027-.018-.043a.49.49 0 01-.008-.057c-.002-.014-.006-.027-.006-.041V5.789l-2.18-1.257zM5.23.81L1.47 2.974l3.76 2.164 3.758-2.164zm1.956 13.505l2.182-1.256V3.624l-1.58.91-2.182 1.255v9.435zm11.581-10.95l-3.76 2.163 3.76 2.163 3.759-2.164zm-.376 4.978L16.21 7.087 14.63 6.18v4.283l2.182 1.256 1.58.908zm-8.65 9.654l5.514-3.148 2.756-1.572-3.757-2.163-4.323 2.489-3.941 2.27z\"/>",
  "laravel-vue.html": "<path d=\"M23.642 5.43a.364.364 0 01.014.1v5.149c0 .135-.073.26-.189.326l-4.323 2.49v4.934a.378.378 0 01-.188.326L9.93 23.949a.316.316 0 01-.066.027c-.008.002-.016.008-.024.01a.348.348 0 01-.192 0c-.011-.002-.02-.008-.03-.012-.02-.008-.042-.014-.062-.025L.533 18.755a.376.376 0 01-.189-.326V2.974c0-.033.005-.066.014-.098.003-.012.01-.02.014-.032a.369.369 0 01.023-.058c.004-.013.015-.022.023-.033l.033-.045c.012-.01.025-.018.037-.027.014-.012.027-.024.041-.034H.53L5.043.05a.375.375 0 01.375 0L9.93 2.647h.002c.015.01.027.021.04.033l.038.027c.013.014.02.03.033.045.008.011.02.021.025.033.01.02.017.038.024.058.003.011.01.021.013.032.01.031.014.064.014.098v9.652l3.76-2.164V5.527c0-.033.004-.066.013-.098.003-.01.01-.02.013-.032a.487.487 0 01.024-.059c.007-.012.018-.02.025-.033.012-.015.021-.03.033-.043.012-.012.025-.02.037-.028.014-.01.026-.023.041-.032h.001l4.513-2.598a.375.375 0 01.375 0l4.513 2.598c.016.01.027.021.042.031.012.01.025.018.036.028.013.014.022.03.034.044.008.012.019.021.024.033.011.02.018.04.024.06.006.01.012.021.015.032zm-.74 5.032V6.179l-1.578.908-2.182 1.256v4.283zm-4.51 7.75v-4.287l-2.147 1.225-6.126 3.498v4.325zM1.093 3.624v14.588l8.273 4.761v-4.325l-4.322-2.445-.002-.003H5.04c-.014-.01-.025-.021-.04-.031-.011-.01-.024-.018-.035-.027l-.001-.002c-.013-.012-.021-.025-.031-.04-.01-.011-.021-.022-.028-.036h-.002c-.008-.014-.013-.031-.02-.047-.006-.016-.014-.027-.018-.043a.49.49 0 01-.008-.057c-.002-.014-.006-.027-.006-.041V5.789l-2.18-1.257zM5.23.81L1.47 2.974l3.76 2.164 3.758-2.164zm1.956 13.505l2.182-1.256V3.624l-1.58.91-2.182 1.255v9.435zm11.581-10.95l-3.76 2.163 3.76 2.163 3.759-2.164zm-.376 4.978L16.21 7.087 14.63 6.18v4.283l2.182 1.256 1.58.908zm-8.65 9.654l5.514-3.148 2.756-1.572-3.757-2.163-4.323 2.489-3.941 2.27z\"/>",
  "laravel.html": "<path d=\"M23.642 5.43a.364.364 0 01.014.1v5.149c0 .135-.073.26-.189.326l-4.323 2.49v4.934a.378.378 0 01-.188.326L9.93 23.949a.316.316 0 01-.066.027c-.008.002-.016.008-.024.01a.348.348 0 01-.192 0c-.011-.002-.02-.008-.03-.012-.02-.008-.042-.014-.062-.025L.533 18.755a.376.376 0 01-.189-.326V2.974c0-.033.005-.066.014-.098.003-.012.01-.02.014-.032a.369.369 0 01.023-.058c.004-.013.015-.022.023-.033l.033-.045c.012-.01.025-.018.037-.027.014-.012.027-.024.041-.034H.53L5.043.05a.375.375 0 01.375 0L9.93 2.647h.002c.015.01.027.021.04.033l.038.027c.013.014.02.03.033.045.008.011.02.021.025.033.01.02.017.038.024.058.003.011.01.021.013.032.01.031.014.064.014.098v9.652l3.76-2.164V5.527c0-.033.004-.066.013-.098.003-.01.01-.02.013-.032a.487.487 0 01.024-.059c.007-.012.018-.02.025-.033.012-.015.021-.03.033-.043.012-.012.025-.02.037-.028.014-.01.026-.023.041-.032h.001l4.513-2.598a.375.375 0 01.375 0l4.513 2.598c.016.01.027.021.042.031.012.01.025.018.036.028.013.014.022.03.034.044.008.012.019.021.024.033.011.02.018.04.024.06.006.01.012.021.015.032zm-.74 5.032V6.179l-1.578.908-2.182 1.256v4.283zm-4.51 7.75v-4.287l-2.147 1.225-6.126 3.498v4.325zM1.093 3.624v14.588l8.273 4.761v-4.325l-4.322-2.445-.002-.003H5.04c-.014-.01-.025-.021-.04-.031-.011-.01-.024-.018-.035-.027l-.001-.002c-.013-.012-.021-.025-.031-.04-.01-.011-.021-.022-.028-.036h-.002c-.008-.014-.013-.031-.02-.047-.006-.016-.014-.027-.018-.043a.49.49 0 01-.008-.057c-.002-.014-.006-.027-.006-.041V5.789l-2.18-1.257zM5.23.81L1.47 2.974l3.76 2.164 3.758-2.164zm1.956 13.505l2.182-1.256V3.624l-1.58.91-2.182 1.255v9.435zm11.581-10.95l-3.76 2.163 3.76 2.163 3.759-2.164zm-.376 4.978L16.21 7.087 14.63 6.18v4.283l2.182 1.256 1.58.908zm-8.65 9.654l5.514-3.148 2.756-1.572-3.757-2.163-4.323 2.489-3.941 2.27z\"/>",
  "laravel13-advanced.html": "<path d=\"M23.642 5.43a.364.364 0 01.014.1v5.149c0 .135-.073.26-.189.326l-4.323 2.49v4.934a.378.378 0 01-.188.326L9.93 23.949a.316.316 0 01-.066.027c-.008.002-.016.008-.024.01a.348.348 0 01-.192 0c-.011-.002-.02-.008-.03-.012-.02-.008-.042-.014-.062-.025L.533 18.755a.376.376 0 01-.189-.326V2.974c0-.033.005-.066.014-.098.003-.012.01-.02.014-.032a.369.369 0 01.023-.058c.004-.013.015-.022.023-.033l.033-.045c.012-.01.025-.018.037-.027.014-.012.027-.024.041-.034H.53L5.043.05a.375.375 0 01.375 0L9.93 2.647h.002c.015.01.027.021.04.033l.038.027c.013.014.02.03.033.045.008.011.02.021.025.033.01.02.017.038.024.058.003.011.01.021.013.032.01.031.014.064.014.098v9.652l3.76-2.164V5.527c0-.033.004-.066.013-.098.003-.01.01-.02.013-.032a.487.487 0 01.024-.059c.007-.012.018-.02.025-.033.012-.015.021-.03.033-.043.012-.012.025-.02.037-.028.014-.01.026-.023.041-.032h.001l4.513-2.598a.375.375 0 01.375 0l4.513 2.598c.016.01.027.021.042.031.012.01.025.018.036.028.013.014.022.03.034.044.008.012.019.021.024.033.011.02.018.04.024.06.006.01.012.021.015.032zm-.74 5.032V6.179l-1.578.908-2.182 1.256v4.283zm-4.51 7.75v-4.287l-2.147 1.225-6.126 3.498v4.325zM1.093 3.624v14.588l8.273 4.761v-4.325l-4.322-2.445-.002-.003H5.04c-.014-.01-.025-.021-.04-.031-.011-.01-.024-.018-.035-.027l-.001-.002c-.013-.012-.021-.025-.031-.04-.01-.011-.021-.022-.028-.036h-.002c-.008-.014-.013-.031-.02-.047-.006-.016-.014-.027-.018-.043a.49.49 0 01-.008-.057c-.002-.014-.006-.027-.006-.041V5.789l-2.18-1.257zM5.23.81L1.47 2.974l3.76 2.164 3.758-2.164zm1.956 13.505l2.182-1.256V3.624l-1.58.91-2.182 1.255v9.435zm11.581-10.95l-3.76 2.163 3.76 2.163 3.759-2.164zm-.376 4.978L16.21 7.087 14.63 6.18v4.283l2.182 1.256 1.58.908zm-8.65 9.654l5.514-3.148 2.756-1.572-3.757-2.163-4.323 2.489-3.941 2.27z\"/>",
  "leaf-mvc.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 4c-9.2 0-14.2 3.6-14.2 9.6A5.4 5.4 0 0 0 11.2 19C17.8 19 20 12.1 20 4z\"/><path d=\"M5 20c2.5-5.6 6.6-9.6 11-12\"/></g>",
  "linux-shell.html": "<path d=\"M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 00-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.132 1.884 1.071.771-.06 1.592-.536 2.257-1.306.631-.765 1.683-1.084 2.378-1.503.348-.199.629-.469.649-.853.023-.4-.2-.811-.714-1.376v-.097l-.003-.003c-.17-.2-.25-.535-.338-.926-.085-.401-.182-.786-.492-1.046h-.003c-.059-.054-.123-.067-.188-.135a.357.357 0 00-.19-.064c.431-1.278.264-2.55-.173-3.694-.533-1.41-1.465-2.638-2.175-3.483-.796-1.005-1.576-1.957-1.56-3.368.026-2.152.236-6.133-3.544-6.139zm.529 3.405h.013c.213 0 .396.062.584.198.19.135.33.332.438.533.105.259.158.459.166.724 0-.02.006-.04.006-.06v.105a.086.086 0 01-.004-.021l-.004-.024a1.807 1.807 0 01-.15.706.953.953 0 01-.213.335.71.71 0 00-.088-.042c-.104-.045-.198-.064-.284-.133a1.312 1.312 0 00-.22-.066c.05-.06.146-.133.183-.198.053-.128.082-.264.088-.402v-.02a1.21 1.21 0 00-.061-.4c-.045-.134-.101-.2-.183-.333-.084-.066-.167-.132-.267-.132h-.016c-.093 0-.176.03-.262.132a.8.8 0 00-.205.334 1.18 1.18 0 00-.09.4v.019c.002.089.008.179.02.267-.193-.067-.438-.135-.607-.202a1.635 1.635 0 01-.018-.2v-.02a1.772 1.772 0 01.15-.768c.082-.22.232-.406.43-.533a.985.985 0 01.594-.2zm-2.962.059h.036c.142 0 .27.048.399.135.146.129.264.288.344.465.09.199.14.4.153.667v.004c.007.134.006.2-.002.266v.08c-.03.007-.056.018-.083.024-.152.055-.274.135-.393.2.012-.09.013-.18.003-.267v-.015c-.012-.133-.04-.2-.082-.333a.613.613 0 00-.166-.267.248.248 0 00-.183-.064h-.021c-.071.006-.13.04-.186.132a.552.552 0 00-.12.27.944.944 0 00-.023.33v.015c.012.135.037.2.08.334.046.134.098.2.166.268.01.009.02.018.034.024-.07.057-.117.07-.176.136a.304.304 0 01-.131.068 2.62 2.62 0 01-.275-.402 1.772 1.772 0 01-.155-.667 1.759 1.759 0 01.08-.668 1.43 1.43 0 01.283-.535c.128-.133.26-.2.418-.2zm1.37 1.706c.332 0 .733.065 1.216.399.293.2.523.269 1.052.468h.003c.255.136.405.266.478.399v-.131a.571.571 0 01.016.47c-.123.31-.516.643-1.063.842v.002c-.268.135-.501.333-.775.465-.276.135-.588.292-1.012.267a1.139 1.139 0 01-.448-.067 3.566 3.566 0 01-.322-.198c-.195-.135-.363-.332-.612-.465v-.005h-.005c-.4-.246-.616-.512-.686-.71-.07-.268-.005-.47.193-.6.224-.135.38-.271.483-.336.104-.074.143-.102.176-.131h.002v-.003c.169-.202.436-.47.839-.601.139-.036.294-.065.466-.065zm2.8 2.142c.358 1.417 1.196 3.475 1.735 4.473.286.534.855 1.659 1.102 3.024.156-.005.33.018.513.064.646-1.671-.546-3.467-1.089-3.966-.22-.2-.232-.335-.123-.335.59.534 1.365 1.572 1.646 2.757.13.535.16 1.104.021 1.67.067.028.135.06.205.067 1.032.534 1.413.938 1.23 1.537v-.043c-.06-.003-.12 0-.18 0h-.016c.151-.467-.182-.825-1.065-1.224-.915-.4-1.646-.336-1.77.465-.008.043-.013.066-.018.135-.068.023-.139.053-.209.064-.43.268-.662.669-.793 1.187-.13.533-.17 1.156-.205 1.869v.003c-.02.334-.17.838-.319 1.35-1.5 1.072-3.58 1.538-5.348.334a2.645 2.645 0 00-.402-.533 1.45 1.45 0 00-.275-.333c.182 0 .338-.03.465-.067a.615.615 0 00.314-.334c.108-.267 0-.697-.345-1.163-.345-.467-.931-.995-1.788-1.521-.63-.4-.986-.87-1.15-1.396-.165-.534-.143-1.085-.015-1.645.245-1.07.873-2.11 1.274-2.763.107-.065.037.135-.408.974-.396.751-1.14 2.497-.122 3.854a8.123 8.123 0 01.647-2.876c.564-1.278 1.743-3.504 1.836-5.268.048.036.217.135.289.202.218.133.38.333.59.465.21.201.477.335.876.335.039.003.075.006.11.006.412 0 .73-.134.997-.268.29-.134.52-.334.74-.4h.005c.467-.135.835-.402 1.044-.7zm2.185 8.958c.037.6.343 1.245.882 1.377.588.134 1.434-.333 1.791-.765l.211-.01c.315-.007.577.01.847.268l.003.003c.208.199.305.53.391.876.085.4.154.78.409 1.066.486.527.645.906.636 1.14l.003-.007v.018l-.003-.012c-.015.262-.185.396-.498.595-.63.401-1.746.712-2.457 1.57-.618.737-1.37 1.14-2.036 1.191-.664.053-1.237-.2-1.574-.898l-.005-.003c-.21-.4-.12-1.025.056-1.69.176-.668.428-1.344.463-1.897.037-.714.076-1.335.195-1.814.12-.465.308-.797.641-.984l.045-.022zm-10.814.049h.01c.053 0 .105.005.157.014.376.055.706.333 1.023.752l.91 1.664.003.003c.243.533.754 1.064 1.189 1.637.434.598.77 1.131.729 1.57v.006c-.057.744-.48 1.148-1.125 1.294-.645.135-1.52.002-2.395-.464-.968-.536-2.118-.469-2.857-.602-.369-.066-.61-.2-.723-.4-.11-.2-.113-.602.123-1.23v-.004l.002-.003c.117-.334.03-.752-.027-1.118-.055-.401-.083-.71.043-.94.16-.334.396-.4.69-.533.294-.135.64-.202.915-.47h.002v-.002c.256-.268.445-.601.668-.838.19-.201.38-.336.663-.336zm7.159-9.074c-.435.201-.945.535-1.488.535-.542 0-.97-.267-1.28-.466-.154-.134-.28-.268-.373-.335-.164-.134-.144-.333-.074-.333.109.016.129.134.199.2.096.066.215.2.36.333.292.2.68.467 1.167.467.485 0 1.053-.267 1.398-.466.195-.135.445-.334.648-.467.156-.136.149-.267.279-.267.128.016.034.134-.147.332a8.097 8.097 0 01-.69.468zm-1.082-1.583V5.64c-.006-.02.013-.042.029-.05.074-.043.18-.027.26.004.063 0 .16.067.15.135-.006.049-.085.066-.135.066-.055 0-.092-.043-.141-.068-.052-.018-.146-.008-.163-.065zm-.551 0c-.02.058-.113.049-.166.066-.047.025-.086.068-.14.068-.05 0-.13-.02-.136-.068-.01-.066.088-.133.15-.133.08-.031.184-.047.259-.005.019.009.036.03.03.05v.02h.003z\"/>",
  "microservices.html": "<rect x=\"3\" y=\"3\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"15\" y=\"3\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"9\" y=\"15\" width=\"6\" height=\"6\" rx=\"1\"/><path d=\"M6 9v3h12V9\"/><path d=\"M12 12v3\"/>",
  "midjourney.html": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><circle cx=\"8.5\" cy=\"10\" r=\"1.5\"/><path d=\"M21 15l-5-5-4 4-2-2-7 7\"/>",
  "mongodb.html": "<path d=\"M17.193 9.555c-1.264-5.58-4.252-7.414-4.573-8.115-.28-.394-.53-.954-.735-1.44-.036.495-.055.685-.523 1.184-.723.566-4.438 3.682-4.74 10.02-.282 5.912 4.27 9.435 4.888 9.884l.07.05A73.49 73.49 0 0111.91 24h.481c.114-1.032.284-2.056.51-3.07.417-.296.604-.463.85-.693a11.342 11.342 0 003.639-8.464c.01-.814-.103-1.662-.197-2.218zm-5.336 8.195s0-8.291.275-8.29c.213 0 .49 10.695.49 10.695-.381-.045-.765-1.76-.765-2.405z\"/>",
  "mysql.html": "<path d=\"M16.405 5.501c-.115 0-.193.014-.274.033v.013h.014c.054.104.146.18.214.273.054.107.1.214.154.32l.014-.015c.094-.066.14-.172.14-.333-.04-.047-.046-.094-.08-.14-.04-.067-.126-.1-.18-.153zM5.77 18.695h-.927a50.854 50.854 0 00-.27-4.41h-.008l-1.41 4.41H2.45l-1.4-4.41h-.01a72.892 72.892 0 00-.195 4.41H0c.055-1.966.192-3.81.41-5.53h1.15l1.335 4.064h.008l1.347-4.064h1.095c.242 2.015.384 3.86.428 5.53zm4.017-4.08c-.378 2.045-.876 3.533-1.492 4.46-.482.716-1.01 1.073-1.583 1.073-.153 0-.34-.046-.566-.138v-.494c.11.017.24.026.386.026.268 0 .483-.075.647-.222.197-.18.295-.382.295-.605 0-.155-.077-.47-.23-.944L6.23 14.615h.91l.727 2.36c.164.536.233.91.205 1.123.4-1.064.678-2.227.835-3.483zm12.325 4.08h-2.63v-5.53h.885v4.85h1.745zm-3.32.135l-1.016-.5c.09-.076.177-.158.255-.25.433-.506.648-1.258.648-2.253 0-1.83-.718-2.746-2.155-2.746-.704 0-1.254.232-1.65.697-.43.508-.646 1.256-.646 2.245 0 .972.19 1.686.574 2.14.35.41.877.615 1.583.615.264 0 .506-.033.725-.098l1.325.772.36-.622zM15.5 17.588c-.225-.36-.337-.94-.337-1.736 0-1.393.424-2.09 1.27-2.09.443 0 .77.167.977.5.224.362.336.936.336 1.723 0 1.404-.424 2.108-1.27 2.108-.445 0-.77-.167-.978-.5zm-1.658-.425c0 .47-.172.856-.516 1.156-.344.3-.803.45-1.384.45-.543 0-1.064-.172-1.573-.515l.237-.476c.438.22.833.328 1.19.328.332 0 .593-.073.783-.22a.754.754 0 00.3-.615c0-.33-.23-.61-.648-.845-.388-.213-1.163-.657-1.163-.657-.422-.307-.632-.636-.632-1.177 0-.45.157-.81.47-1.085.315-.278.72-.415 1.22-.415.512 0 .98.136 1.4.41l-.213.476a2.726 2.726 0 00-1.064-.23c-.283 0-.502.068-.654.206a.685.685 0 00-.248.524c0 .328.234.61.666.85.393.215 1.187.67 1.187.67.433.305.648.63.648 1.168zm9.382-5.852c-.535-.014-.95.04-1.297.188-.1.04-.26.04-.274.167.055.053.063.14.11.214.08.134.218.313.346.407.14.11.28.216.427.31.26.16.555.255.81.416.145.094.293.213.44.313.073.05.12.14.214.172v-.02c-.046-.06-.06-.147-.105-.214-.067-.067-.134-.127-.2-.193a3.223 3.223 0 00-.695-.675c-.214-.146-.682-.35-.77-.595l-.013-.014c.146-.013.32-.066.46-.106.227-.06.435-.047.67-.106.106-.027.213-.06.32-.094v-.06c-.12-.12-.21-.283-.334-.395a8.867 8.867 0 00-1.104-.823c-.21-.134-.476-.22-.697-.334-.08-.04-.214-.06-.26-.127-.12-.146-.19-.34-.275-.514a17.69 17.69 0 01-.547-1.163c-.12-.262-.193-.523-.34-.763-.69-1.137-1.437-1.826-2.586-2.5-.247-.14-.543-.2-.856-.274-.167-.008-.334-.02-.5-.027-.11-.047-.216-.174-.31-.235-.38-.24-1.364-.76-1.644-.072-.18.434.267.862.422 1.082.115.153.26.328.34.5.047.116.06.235.107.356.106.294.207.622.347.897.073.14.153.287.247.413.054.073.146.107.167.227-.094.136-.1.334-.154.5-.24.757-.146 1.693.194 2.25.107.166.362.534.703.393.3-.12.234-.5.32-.835.02-.08.007-.133.048-.187v.015c.094.188.188.367.274.555.206.328.566.668.867.895.16.12.287.328.487.402v-.02h-.015c-.043-.058-.1-.086-.154-.133a3.445 3.445 0 01-.35-.4 8.76 8.76 0 01-.747-1.218c-.11-.21-.202-.436-.29-.643-.04-.08-.04-.2-.107-.24-.1.146-.247.273-.32.453-.127.288-.14.642-.188 1.01-.027.007-.014 0-.027.014-.214-.052-.287-.274-.367-.46-.2-.475-.233-1.238-.06-1.785.047-.14.247-.582.167-.716-.042-.127-.174-.2-.247-.303a2.478 2.478 0 01-.24-.427c-.16-.374-.24-.788-.414-1.162-.08-.173-.22-.354-.334-.513-.127-.18-.267-.307-.368-.52-.033-.073-.08-.194-.027-.274.014-.054.042-.075.094-.09.088-.072.335.022.422.062.247.1.455.194.662.334.094.066.195.193.315.226h.14c.214.047.455.014.655.073.355.114.675.28.962.46a5.953 5.953 0 012.085 2.286c.08.154.115.295.188.455.14.33.313.663.455.982.14.315.275.636.476.897.1.14.502.213.682.286.133.06.34.115.46.188.23.14.454.3.67.454.11.076.443.243.463.378z\"/>",
  "n8n.html": "<circle cx=\"6\" cy=\"6\" r=\"2.5\"/><circle cx=\"18\" cy=\"12\" r=\"2.5\"/><circle cx=\"6\" cy=\"18\" r=\"2.5\"/><path d=\"M8.5 6H15a3 3 0 0 1 0 6H8.5\"/><path d=\"M8.5 18H15a3 3 0 0 0 0-6\"/>",
  "netlify.html": "<path d=\"M6.49 19.04h-.23L5.13 17.9v-.23l1.73-1.71h1.2l.15.15v1.2L6.5 19.04ZM5.13 6.31V6.1l1.13-1.13h.23L8.2 6.68v1.2l-.15.15h-1.2L5.13 6.31Zm9.96 9.09h-1.65l-.14-.13v-3.83c0-.68-.27-1.2-1.1-1.23-.42 0-.9 0-1.43.02l-.07.08v4.96l-.14.14H8.9l-.13-.14V8.73l.13-.14h3.7a2.6 2.6 0 0 1 2.61 2.6v4.08l-.13.14Zm-8.37-2.44H.14L0 12.82v-1.64l.14-.14h6.58l.14.14v1.64l-.14.14Zm17.14 0h-6.58l-.14-.14v-1.64l.14-.14h6.58l.14.14v1.64l-.14.14ZM11.05 6.55V1.64l.14-.14h1.65l.14.14v4.9l-.14.14h-1.65l-.14-.13Zm0 15.81v-4.9l.14-.14h1.65l.14.13v4.91l-.14.14h-1.65l-.14-.14Z\"/>",
  "network-design.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2.5\" y=\"4\" width=\"7\" height=\"5\" rx=\"1.2\"/><rect x=\"14.5\" y=\"4\" width=\"7\" height=\"5\" rx=\"1.2\"/><rect x=\"8.5\" y=\"15\" width=\"7\" height=\"5\" rx=\"1.2\"/><path d=\"M6 9v2.6h12V9M12 11.6V15\"/></g>",
  "nextjs.html": "<path d=\"M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z\"/>",
  "nodejs.html": "<path d=\"M12 2 3 7v10l9 5 9-5V7z\"/><path d=\"M12 12v8\"/><path d=\"M12 12 3 7\"/><path d=\"M12 12l9-5\"/>",
  "nuxtjs.html": "<path d=\"M13.4642 19.8295h8.9218c.2834 0 .5618-.0723.8072-.2098a1.5899 1.5899 0 0 0 .5908-.5732 1.5293 1.5293 0 0 0 .216-.783 1.529 1.529 0 0 0-.2167-.7828L17.7916 7.4142a1.5904 1.5904 0 0 0-.5907-.573 1.6524 1.6524 0 0 0-.807-.2099c-.2833 0-.5616.0724-.807.2098a1.5904 1.5904 0 0 0-.5907.5731L13.4642 9.99l-2.9954-5.0366a1.5913 1.5913 0 0 0-.591-.573 1.6533 1.6533 0 0 0-.8071-.2098c-.2834 0-.5617.0723-.8072.2097a1.5913 1.5913 0 0 0-.591.573L.2168 17.4808A1.5292 1.5292 0 0 0 0 18.2635c-.0001.2749.0744.545.216.783a1.59 1.59 0 0 0 .5908.5732c.2454.1375.5238.2098.8072.2098h5.6003c2.219 0 3.8554-.9454 4.9813-2.7899l2.7337-4.5922L16.3935 9.99l4.3944 7.382h-5.8586ZM7.123 17.3694l-3.9083-.0009 5.8586-9.8421 2.9232 4.921-1.9572 3.2892c-.7478 1.1967-1.5972 1.6328-2.9163 1.6328z\"/>",
  "oracle-sql.html": "<ellipse cx=\"12\" cy=\"6\" rx=\"7\" ry=\"3\"/><path d=\"M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6\"/><path d=\"M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6\"/>",
  "package-publishing.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3.4 20 7.9v8.2L12 20.6 4 16.1V7.9z\"/><path d=\"M4 7.9 12 12.4l8-4.5M12 12.4v8.2\"/></g>",
  "php-oop-mysql.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"12\" cy=\"5.5\" rx=\"7\" ry=\"2.8\"/><path d=\"M5 5.5v13c0 1.54 3.13 2.8 7 2.8s7-1.26 7-2.8v-13\"/><path d=\"M10 10.6c-1 0-1 1.4-1 2.4s0 2.4 1 2.4M14 10.6c1 0 1 1.4 1 2.4s0 2.4-1 2.4\"/></g>",
  "php.html": "<path d=\"M7.01 10.207h-.944l-.515 2.648h.838c.556 0 .97-.105 1.242-.314.272-.21.455-.559.55-1.049.092-.47.05-.802-.124-.995-.175-.193-.523-.29-1.047-.29zM12 5.688C5.373 5.688 0 8.514 0 12s5.373 6.313 12 6.313S24 15.486 24 12c0-3.486-5.373-6.312-12-6.312zm-3.26 7.451c-.261.25-.575.438-.917.551-.336.108-.765.164-1.285.164H5.357l-.327 1.681H3.652l1.23-6.326h2.65c.797 0 1.378.209 1.744.628.366.418.476 1.002.33 1.752a2.836 2.836 0 0 1-.305.847c-.143.255-.33.49-.561.703zm4.024.715l.543-2.799c.063-.318.039-.536-.068-.651-.107-.116-.336-.174-.687-.174H11.46l-.704 3.625H9.388l1.23-6.327h1.367l-.327 1.682h1.218c.767 0 1.295.134 1.586.401s.378.7.263 1.299l-.572 2.944h-1.389zm7.597-2.265a2.782 2.782 0 0 1-.305.847c-.143.255-.33.49-.561.703a2.44 2.44 0 0 1-.917.551c-.336.108-.765.164-1.286.164h-1.18l-.327 1.682h-1.378l1.23-6.326h2.649c.797 0 1.378.209 1.744.628.366.417.477 1.001.331 1.751zM17.766 10.207h-.943l-.516 2.648h.838c.557 0 .971-.105 1.242-.314.272-.21.455-.559.551-1.049.092-.47.049-.802-.125-.995s-.524-.29-1.047-.29z\"/>",
  "postgresql.html": "<path d=\"M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z\"/>",
  "powershell-scripting.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4.5\" width=\"18\" height=\"15\" rx=\"2\"/><path d=\"m7 9 2.5 3L7 15M12.5 15H17\"/></g>",
  "python.html": "<path d=\"M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z\"/>",
  "r-programming.html": "<path d=\"M12 2.746c-6.627 0-12 3.599-12 8.037 0 3.897 4.144 7.144 9.64 7.88V16.26c-2.924-.915-4.925-2.755-4.925-4.877 0-3.035 4.084-5.494 9.12-5.494 5.038 0 8.757 1.683 8.757 5.494 0 1.976-.999 3.379-2.662 4.272.09.066.174.128.258.216.169.149.25.363.372.544 2.128-1.45 3.44-3.437 3.44-5.631 0-4.44-5.373-8.038-12-8.038zm-2.111 4.99v13.516l4.093-.002-.002-5.291h1.1c.225 0 .321.066.549.25.272.22.715.982.715.982l2.164 4.063 4.627-.002-2.864-4.826s-.086-.193-.265-.383a2.22 2.22 0 00-.582-.416c-.422-.214-1.149-.434-1.149-.434s3.578-.264 3.578-3.826c0-3.562-3.744-3.63-3.744-3.63zm4.127 2.93l2.478.002s1.149-.062 1.149 1.127c0 1.165-1.149 1.17-1.149 1.17h-2.478zm1.754 6.119c-.494.049-1.012.079-1.54.088v1.807a16.622 16.622 0 002.37-.473l-.471-.891s-.108-.183-.248-.394c-.039-.054-.08-.098-.111-.137z\"/>",
  "react-native.html": "<path d=\"M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z\"/>",
  "react.html": "<path d=\"M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z\"/>",
  "rocket.html": "<path d=\"M12 2c3 3 4.5 6.5 4.5 10L12 17l-4.5-5C7.5 8.5 9 5 12 2z\"/><circle cx=\"12\" cy=\"10\" r=\"1.5\"/><path d=\"m8 15-2 5 5-2M16 15l2 5-5-2\"/>",
  "salvo.html": "<path d=\"M3 17c4-7 8-10 14-11\"/><path d=\"M3 20c5-6 10-8 18-9\"/><path d=\"M15 3c2 1 3 3 3 5\"/>",
  "rust-programming.html": "<path d=\"M23.8346 11.7033l-1.0073-.6236a13.7268 13.7268 0 00-.0283-.2936l.8656-.8069a.3483.3483 0 00-.1154-.578l-1.1066-.414a8.4958 8.4958 0 00-.087-.2856l.6904-.9587a.3462.3462 0 00-.2257-.5446l-1.1663-.1894a9.3574 9.3574 0 00-.1407-.2622l.49-1.0761a.3437.3437 0 00-.0274-.3361.3486.3486 0 00-.3006-.154l-1.1845.0416a6.7444 6.7444 0 00-.1873-.2268l.2723-1.153a.3472.3472 0 00-.417-.4172l-1.1532.2724a14.0183 14.0183 0 00-.2278-.1873l.0415-1.1845a.3442.3442 0 00-.49-.328l-1.076.491c-.0872-.0476-.1742-.0952-.2623-.1407l-.1903-1.1673A.3483.3483 0 0016.256.955l-.9597.6905a8.4867 8.4867 0 00-.2855-.086l-.414-1.1066a.3483.3483 0 00-.5781-.1154l-.8069.8666a9.2936 9.2936 0 00-.2936-.0284L12.2946.1683a.3462.3462 0 00-.5892 0l-.6236 1.0073a13.7383 13.7383 0 00-.2936.0284L9.9803.3374a.3462.3462 0 00-.578.1154l-.4141 1.1065c-.0962.0274-.1903.0567-.2855.086L7.744.955a.3483.3483 0 00-.5447.2258L7.009 2.348a9.3574 9.3574 0 00-.2622.1407l-1.0762-.491a.3462.3462 0 00-.49.328l.0416 1.1845a7.9826 7.9826 0 00-.2278.1873L3.8413 3.425a.3472.3472 0 00-.4171.4171l.2713 1.1531c-.0628.075-.1255.1509-.1863.2268l-1.1845-.0415a.3462.3462 0 00-.328.49l.491 1.0761a9.167 9.167 0 00-.1407.2622l-1.1662.1894a.3483.3483 0 00-.2258.5446l.6904.9587a13.303 13.303 0 00-.087.2855l-1.1065.414a.3483.3483 0 00-.1155.5781l.8656.807a9.2936 9.2936 0 00-.0283.2935l-1.0073.6236a.3442.3442 0 000 .5892l1.0073.6236c.008.0982.0182.1964.0283.2936l-.8656.8079a.3462.3462 0 00.1155.578l1.1065.4141c.0273.0962.0567.1914.087.2855l-.6904.9587a.3452.3452 0 00.2268.5447l1.1662.1893c.0456.088.0922.1751.1408.2622l-.491 1.0762a.3462.3462 0 00.328.49l1.1834-.0415c.0618.0769.1235.1528.1873.2277l-.2713 1.1541a.3462.3462 0 00.4171.4161l1.153-.2713c.075.0638.151.1255.2279.1863l-.0415 1.1845a.3442.3442 0 00.49.327l1.0761-.49c.087.0486.1741.0951.2622.1407l.1903 1.1662a.3483.3483 0 00.5447.2268l.9587-.6904a9.299 9.299 0 00.2855.087l.414 1.1066a.3452.3452 0 00.5781.1154l.8079-.8656c.0972.0111.1954.0203.2936.0294l.6236 1.0073a.3472.3472 0 00.5892 0l.6236-1.0073c.0982-.0091.1964-.0183.2936-.0294l.8069.8656a.3483.3483 0 00.578-.1154l.4141-1.1066a8.4626 8.4626 0 00.2855-.087l.9587.6904a.3452.3452 0 00.5447-.2268l.1903-1.1662c.088-.0456.1751-.0931.2622-.1407l1.0762.49a.3472.3472 0 00.49-.327l-.0415-1.1845a6.7267 6.7267 0 00.2267-.1863l1.1531.2713a.3472.3472 0 00.4171-.416l-.2713-1.1542c.0628-.0749.1255-.1508.1863-.2278l1.1845.0415a.3442.3442 0 00.328-.49l-.49-1.076c.0475-.0872.0951-.1742.1407-.2623l1.1662-.1893a.3483.3483 0 00.2258-.5447l-.6904-.9587.087-.2855 1.1066-.414a.3462.3462 0 00.1154-.5781l-.8656-.8079c.0101-.0972.0202-.1954.0283-.2936l1.0073-.6236a.3442.3442 0 000-.5892zm-6.7413 8.3551a.7138.7138 0 01.2986-1.396.714.714 0 11-.2997 1.396zm-.3422-2.3142a.649.649 0 00-.7715.5l-.3573 1.6685c-1.1035.501-2.3285.7795-3.6193.7795a8.7368 8.7368 0 01-3.6951-.814l-.3574-1.6684a.648.648 0 00-.7714-.499l-1.473.3158a8.7216 8.7216 0 01-.7613-.898h7.1676c.081 0 .1356-.0141.1356-.088v-2.536c0-.074-.0536-.0881-.1356-.0881h-2.0966v-1.6077h2.2677c.2065 0 1.1065.0587 1.394 1.2088.0901.3533.2875 1.5044.4232 1.8729.1346.413.6833 1.2381 1.2685 1.2381h3.5716a.7492.7492 0 00.1296-.0131 8.7874 8.7874 0 01-.8119.9526zM6.8369 20.024a.714.714 0 11-.2997-1.396.714.714 0 01.2997 1.396zM4.1177 8.9972a.7137.7137 0 11-1.304.5791.7137.7137 0 011.304-.579zm-.8352 1.9813l1.5347-.6824a.65.65 0 00.33-.8585l-.3158-.7147h1.2432v5.6025H3.5669a8.7753 8.7753 0 01-.2834-3.348zm6.7343-.5437V8.7836h2.9601c.153 0 1.0792.1772 1.0792.8697 0 .575-.7107.7815-1.2948.7815zm10.7574 1.4862c0 .2187-.008.4363-.0243.651h-.9c-.09 0-.1265.0586-.1265.1477v.413c0 .973-.5487 1.1846-1.0296 1.2382-.4576.0517-.9648-.1913-1.0275-.4717-.2704-1.5186-.7198-1.8436-1.4305-2.4034.8817-.5599 1.799-1.386 1.799-2.4915 0-1.1936-.819-1.9458-1.3769-2.3153-.7825-.5163-1.6491-.6195-1.883-.6195H5.4682a8.7651 8.7651 0 014.907-2.7699l1.0974 1.151a.648.648 0 00.9182.0213l1.227-1.1743a8.7753 8.7753 0 016.0044 4.2762l-.8403 1.8982a.652.652 0 00.33.8585l1.6178.7188c.0283.2875.0425.577.0425.8717zm-9.3006-9.5993a.7128.7128 0 11.984 1.0316.7137.7137 0 01-.984-1.0316zm8.3389 6.71a.7107.7107 0 01.9395-.3625.7137.7137 0 11-.9405.3635z\"/>",
  "servers.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"3.5\" width=\"16\" height=\"6\" rx=\"1.5\"/><rect x=\"4\" y=\"12\" width=\"16\" height=\"6\" rx=\"1.5\"/><path d=\"M7.3 6.5h.01M7.3 15h.01M16.4 6.5h1.4M16.4 15h1.4M6.5 20.5h11\"/></g>",
  "software-design.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m15.5 8.5-2.1 5.1-5.1 2.1 2.1-5.1z\"/></g>",
  "software-engineering.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"3.2\"/><path d=\"M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9\"/></g>",
  "spring-boot.html": "<path d=\"M12 21c4-2 7-5 7-9a7 7 0 1 0-14 0c0 4 3 7 7 9z\"/><path d=\"M12 12c0-3 2-3 2-5\"/>",
  "sqlserver.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><ellipse cx=\"12\" cy=\"6\" rx=\"7.5\" ry=\"3\"/><path d=\"M4.5 6v12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V6\"/><path d=\"M8.6 8.6v10.1M12 9.2v9.6M15.4 8.6v10.1\"/></g>",
  "static-dynamic-website-development.html": "<path d=\"M12 2v6\"/><path d=\"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z\"/><path d=\"M12 14v8\"/>",
  "svelte.html": "<path d=\"M10.354 21.125a4.44 4.44 0 0 1-4.765-1.767 4.109 4.109 0 0 1-.703-3.107 3.898 3.898 0 0 1 .134-.522l.105-.321.287.21a7.21 7.21 0 0 0 2.186 1.092l.208.063-.02.208a1.253 1.253 0 0 0 .226.83 1.337 1.337 0 0 0 1.435.533 1.231 1.231 0 0 0 .343-.15l5.59-3.562a1.164 1.164 0 0 0 .524-.778 1.242 1.242 0 0 0-.211-.937 1.338 1.338 0 0 0-1.435-.533 1.23 1.23 0 0 0-.343.15l-2.133 1.36a4.078 4.078 0 0 1-1.135.499 4.44 4.44 0 0 1-4.765-1.766 4.108 4.108 0 0 1-.702-3.108 3.855 3.855 0 0 1 1.742-2.582l5.589-3.563a4.072 4.072 0 0 1 1.135-.499 4.44 4.44 0 0 1 4.765 1.767 4.109 4.109 0 0 1 .703 3.107 3.943 3.943 0 0 1-.134.522l-.105.321-.286-.21a7.204 7.204 0 0 0-2.187-1.093l-.208-.063.02-.207a1.255 1.255 0 0 0-.226-.831 1.337 1.337 0 0 0-1.435-.532 1.231 1.231 0 0 0-.343.15L8.62 9.368a1.162 1.162 0 0 0-.524.778 1.24 1.24 0 0 0 .211.937 1.338 1.338 0 0 0 1.435.533 1.235 1.235 0 0 0 .344-.151l2.132-1.36a4.067 4.067 0 0 1 1.135-.498 4.44 4.44 0 0 1 4.765 1.766 4.108 4.108 0 0 1 .702 3.108 3.857 3.857 0 0 1-1.742 2.583l-5.589 3.562a4.072 4.072 0 0 1-1.135.499m10.358-17.95C18.484-.015 14.082-.96 10.9 1.068L5.31 4.63a6.412 6.412 0 0 0-2.896 4.295 6.753 6.753 0 0 0 .666 4.336 6.43 6.43 0 0 0-.96 2.396 6.833 6.833 0 0 0 1.168 5.167c2.229 3.19 6.63 4.135 9.812 2.108l5.59-3.562a6.41 6.41 0 0 0 2.896-4.295 6.756 6.756 0 0 0-.665-4.336 6.429 6.429 0 0 0 .958-2.396 6.831 6.831 0 0 0-1.167-5.168Z\"/>",
  "sveltekit.html": "<path d=\"M10.354 21.125a4.44 4.44 0 0 1-4.765-1.767 4.109 4.109 0 0 1-.703-3.107 3.898 3.898 0 0 1 .134-.522l.105-.321.287.21a7.21 7.21 0 0 0 2.186 1.092l.208.063-.02.208a1.253 1.253 0 0 0 .226.83 1.337 1.337 0 0 0 1.435.533 1.231 1.231 0 0 0 .343-.15l5.59-3.562a1.164 1.164 0 0 0 .524-.778 1.242 1.242 0 0 0-.211-.937 1.338 1.338 0 0 0-1.435-.533 1.23 1.23 0 0 0-.343.15l-2.133 1.36a4.078 4.078 0 0 1-1.135.499 4.44 4.44 0 0 1-4.765-1.766 4.108 4.108 0 0 1-.702-3.108 3.855 3.855 0 0 1 1.742-2.582l5.589-3.563a4.072 4.072 0 0 1 1.135-.499 4.44 4.44 0 0 1 4.765 1.767 4.109 4.109 0 0 1 .703 3.107 3.943 3.943 0 0 1-.134.522l-.105.321-.286-.21a7.204 7.204 0 0 0-2.187-1.093l-.208-.063.02-.207a1.255 1.255 0 0 0-.226-.831 1.337 1.337 0 0 0-1.435-.532 1.231 1.231 0 0 0-.343.15L8.62 9.368a1.162 1.162 0 0 0-.524.778 1.24 1.24 0 0 0 .211.937 1.338 1.338 0 0 0 1.435.533 1.235 1.235 0 0 0 .344-.151l2.132-1.36a4.067 4.067 0 0 1 1.135-.498 4.44 4.44 0 0 1 4.765 1.766 4.108 4.108 0 0 1 .702 3.108 3.857 3.857 0 0 1-1.742 2.583l-5.589 3.562a4.072 4.072 0 0 1-1.135.499m10.358-17.95C18.484-.015 14.082-.96 10.9 1.068L5.31 4.63a6.412 6.412 0 0 0-2.896 4.295 6.753 6.753 0 0 0 .666 4.336 6.43 6.43 0 0 0-.96 2.396 6.833 6.833 0 0 0 1.168 5.167c2.229 3.19 6.63 4.135 9.812 2.108l5.59-3.562a6.41 6.41 0 0 0 2.896-4.295 6.756 6.756 0 0 0-.665-4.336 6.429 6.429 0 0 0 .958-2.396 6.831 6.831 0 0 0-1.167-5.168Z\"/>",
  "system-design.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5.5\" cy=\"6\" r=\"2.2\"/><circle cx=\"18.5\" cy=\"6\" r=\"2.2\"/><circle cx=\"12\" cy=\"18\" r=\"2.2\"/><path d=\"M7.7 6h8.6M6.7 8l4.1 8M17.3 8l-4.1 8\"/></g>",
  "system-design-mastery.html": "<path d=\"M12 3 3 8l9 5 9-5z\"/><path d=\"M3 12l9 5 9-5\"/><path d=\"M3 16l9 5 9-5\"/>",
  "tech-networking.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"13.5\" width=\"18\" height=\"6.5\" rx=\"2\"/><path d=\"M6.8 16.8h.01M10.2 16.8h.01\"/><path d=\"M8.6 10a5 5 0 0 1 6.8 0M6 7.2a9 9 0 0 1 12 0\"/></g>",
  "typescript.html": "<path d=\"M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75c.612 0 1.154.037 1.627.111a6.38 6.38 0 0 1 1.306.34v2.458a3.95 3.95 0 0 0-.643-.361 5.093 5.093 0 0 0-.717-.26 5.453 5.453 0 0 0-1.426-.2c-.3 0-.573.028-.819.086a2.1 2.1 0 0 0-.623.242c-.17.104-.3.229-.393.374a.888.888 0 0 0-.14.49c0 .196.053.373.156.529.104.156.252.304.443.444s.423.276.696.41c.273.135.582.274.926.416.47.197.892.407 1.266.628.374.222.695.473.963.753.268.279.472.598.614.957.142.359.214.776.214 1.253 0 .657-.125 1.21-.373 1.656a3.033 3.033 0 0 1-1.012 1.085 4.38 4.38 0 0 1-1.487.596c-.566.12-1.163.18-1.79.18a9.916 9.916 0 0 1-1.84-.164 5.544 5.544 0 0 1-1.512-.493v-2.63a5.033 5.033 0 0 0 3.237 1.2c.333 0 .624-.03.872-.09.249-.06.456-.144.623-.25.166-.108.29-.234.373-.38a1.023 1.023 0 0 0-.074-1.089 2.12 2.12 0 0 0-.537-.5 5.597 5.597 0 0 0-.807-.444 27.72 27.72 0 0 0-1.007-.436c-.918-.383-1.602-.852-2.053-1.405-.45-.553-.676-1.222-.676-2.005 0-.614.123-1.141.369-1.582.246-.441.58-.804 1.004-1.089a4.494 4.494 0 0 1 1.47-.629 7.536 7.536 0 0 1 1.77-.201zm-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z\"/>",
  "ui-ux-graphics.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3a9 9 0 1 0 0 18 2 2 0 0 0 1.7-3 2 2 0 0 1 1.7-3h1.9a4 4 0 0 0 4-4c0-4.4-4-8-9.3-8z\"/><circle cx=\"7.6\" cy=\"10.6\" r=\"1.05\"/><circle cx=\"12\" cy=\"7.6\" r=\"1.05\"/><circle cx=\"16.4\" cy=\"10.1\" r=\"1.05\"/></g>",
  "ui-ux.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2.5 5.2 13.6 12 21.5l6.8-7.9z\"/><circle cx=\"12\" cy=\"11.4\" r=\"1.7\"/><path d=\"M12 13.1V21.5\"/></g>",
  "vercel.html": "<path d=\"m12 1.608 12 20.784H0Z\"/>",
  "vue-nuxt-capacitor.html": "<path d=\"M13.4642 19.8295h8.9218c.2834 0 .5618-.0723.8072-.2098a1.5899 1.5899 0 0 0 .5908-.5732 1.5293 1.5293 0 0 0 .216-.783 1.529 1.529 0 0 0-.2167-.7828L17.7916 7.4142a1.5904 1.5904 0 0 0-.5907-.573 1.6524 1.6524 0 0 0-.807-.2099c-.2833 0-.5616.0724-.807.2098a1.5904 1.5904 0 0 0-.5907.5731L13.4642 9.99l-2.9954-5.0366a1.5913 1.5913 0 0 0-.591-.573 1.6533 1.6533 0 0 0-.8071-.2098c-.2834 0-.5617.0723-.8072.2097a1.5913 1.5913 0 0 0-.591.573L.2168 17.4808A1.5292 1.5292 0 0 0 0 18.2635c-.0001.2749.0744.545.216.783a1.59 1.59 0 0 0 .5908.5732c.2454.1375.5238.2098.8072.2098h5.6003c2.219 0 3.8554-.9454 4.9813-2.7899l2.7337-4.5922L16.3935 9.99l4.3944 7.382h-5.8586ZM7.123 17.3694l-3.9083-.0009 5.8586-9.8421 2.9232 4.921-1.9572 3.2892c-.7478 1.1967-1.5972 1.6328-2.9163 1.6328z\"/>",
  "vuejs.html": "<path d=\"M24,1.61H14.06L12,5.16,9.94,1.61H0L12,22.39ZM12,14.08,5.16,2.23H9.59L12,6.41l2.41-4.18h4.43Z\"/>",
  "web-app-development.html": "<polyline points=\"4 17 10 11 4 5\"/><polyline points=\"20 17 14 11 20 5\"/><line x1=\"12\" y1=\"3\" x2=\"12\" y2=\"21\"/>",
  "warp.html": "<path d=\"M3 12h6l3-6 3 12 3-6h3\"/>",
  "webapp-design.html": "<rect x=\"5\" y=\"2\" width=\"14\" height=\"20\" rx=\"2\"/><line x1=\"12\" y1=\"18\" x2=\"12.01\" y2=\"18\"/>",
  "website-design.html": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/><path d=\"M21 15l-5-5L5 21\"/>",
  "website-development.html": "<polyline points=\"16 18 22 12 16 6\"/><polyline points=\"8 6 2 12 8 18\"/>",
  "website-seo.html": "<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M21 21l-4.35-4.35\"/>",
  "website-webapp-deployment.html": "<path d=\"M22 12h-4l-3 9L9 3l-3 9H2\"/>",
  "windows-batch.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4.5\" width=\"18\" height=\"15\" rx=\"2\"/><path d=\"m7 9.5 3 2.5-3 2.5M12.5 15.5H17\"/></g>",
  "winforms-wpf.html": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4.5\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M3 8.5h18M6.2 6.5h.01M8.6 6.5h.01M8 20.5h8\"/></g>",
  "wordpress.html": "<path d=\"M21.469 6.825c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11m-7.981.105c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zM12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.393-2.325.609-3.582.609M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0\"/>",
  "wp-plugin.html": "<path d=\"M21.469 6.825c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11m-7.981.105c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zM12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.393-2.325.609-3.582.609M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0\"/>",
  "wp-theme.html": "<path d=\"M21.469 6.825c.84 1.537 1.318 3.3 1.318 5.175 0 3.979-2.156 7.456-5.363 9.325l3.295-9.527c.615-1.54.82-2.771.82-3.864 0-.405-.026-.78-.07-1.11m-7.981.105c.647-.03 1.232-.105 1.232-.105.582-.075.514-.93-.067-.899 0 0-1.755.135-2.88.135-1.064 0-2.85-.15-2.85-.15-.585-.03-.661.855-.075.885 0 0 .54.061 1.125.09l1.68 4.605-2.37 7.08L5.354 6.9c.649-.03 1.234-.1 1.234-.1.585-.075.516-.93-.065-.896 0 0-1.746.138-2.874.138-.2 0-.438-.008-.69-.015C4.911 3.15 8.235 1.215 12 1.215c2.809 0 5.365 1.072 7.286 2.833-.046-.003-.091-.009-.141-.009-1.06 0-1.812.923-1.812 1.914 0 .89.513 1.643 1.06 2.531.411.72.89 1.643.89 2.977 0 .915-.354 1.994-.821 3.479l-1.075 3.585-3.9-11.61.001.014zM12 22.784c-1.059 0-2.081-.153-3.048-.437l3.237-9.406 3.315 9.087c.024.053.05.101.078.149-1.12.393-2.325.609-3.582.609M1.211 12c0-1.564.336-3.05.935-4.39L7.29 21.709C3.694 19.96 1.212 16.271 1.211 12M12 0C5.385 0 0 5.385 0 12s5.385 12 12 12 12-5.385 12-12S18.615 0 12 0\"/>"
};

var CAT_ICONS = {
  "game-development": "<path d=\"M6 12h4l2-5 3 10 2-5h1\"/><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"3\"/>",
  "foundations": "<polygon points=\"12 2 2 7 12 12 22 7 12 2\"/><polyline points=\"2 17 12 22 22 17\"/><polyline points=\"2 12 12 17 22 12\"/>",
  "languages": "<polyline points=\"16 18 22 12 16 6\"/><polyline points=\"8 6 2 12 8 18\"/>",
  "frontend": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><line x1=\"3\" y1=\"9\" x2=\"21\" y2=\"9\"/><line x1=\"9\" y1=\"21\" x2=\"9\" y2=\"9\"/>",
  "frameworks": "<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/>",
  "mobile": "<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\"/><line x1=\"12\" y1=\"18\" x2=\"12.01\" y2=\"18\"/>",
  "architecture": "<circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><line x1=\"8.59\" y1=\"13.51\" x2=\"15.42\" y2=\"17.49\"/><line x1=\"15.41\" y1=\"6.51\" x2=\"8.59\" y2=\"10.49\"/>",
  "data": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/><path d=\"M21 12c0 1.66-4 3-9 3s-9-1.34-9-3\"/><path d=\"M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5\"/>",
  "devops": "<polyline points=\"21 3 21 9 15 9\"/><polyline points=\"3 21 3 15 9 15\"/><path d=\"M4.2 9a8 8 0 0 1 13.2-3L21 9\"/><path d=\"M3 15l3.6 3A8 8 0 0 0 19.8 15\"/>",
  "wordpress": "<path d=\"M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z\"/>",
  "ai": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/><rect x=\"9\" y=\"9\" width=\"6\" height=\"6\"/><line x1=\"9\" y1=\"2\" x2=\"9\" y2=\"4\"/><line x1=\"15\" y1=\"2\" x2=\"15\" y2=\"4\"/><line x1=\"9\" y1=\"20\" x2=\"9\" y2=\"22\"/><line x1=\"15\" y1=\"20\" x2=\"15\" y2=\"22\"/><line x1=\"20\" y1=\"9\" x2=\"22\" y2=\"9\"/><line x1=\"20\" y1=\"15\" x2=\"22\" y2=\"15\"/><line x1=\"2\" y1=\"9\" x2=\"4\" y2=\"9\"/><line x1=\"2\" y1=\"15\" x2=\"4\" y2=\"15\"/>",
  "basic": "<path d=\"M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z\"/><path d=\"M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z\"/>",
  "home": "<path d=\"M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z\"/>",
  "list": "<line x1=\"8\" y1=\"6\" x2=\"21\" y2=\"6\"/><line x1=\"8\" y1=\"12\" x2=\"21\" y2=\"12\"/><line x1=\"8\" y1=\"18\" x2=\"21\" y2=\"18\"/><line x1=\"3\" y1=\"6\" x2=\"3.01\" y2=\"6\"/><line x1=\"3\" y1=\"12\" x2=\"3.01\" y2=\"12\"/><line x1=\"3\" y1=\"18\" x2=\"3.01\" y2=\"18\"/>",
  "search": "<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20 20l-3.5-3.5\"/>",
  "payments": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/>",
};

// ==========================================================================
// RESTORED SHELL MODULES
// --------------------------------------------------------------------------
// assets/shell.js had been replaced by a 510-line file that contained only the
// theme switch, the colour-mode picker and the Guides dropdown. Everything else
// the CSS and the markup were built for had been dropped: the runtime code
// highlighter (11,636 code samples rendered flat), the back-to-top button (98
// buttons permanently invisible because nothing ever added `.show`), the 1,312
// per-chapter Contents toggles, the scroll spy, the section autocomplete, the
// copy buttons, the mobile bottom bar, the chapter prev/next footer and the
// guide marks on 94 index cards.
//
// Every module below is guarded, so a hub (which has no sidebar) runs only the
// blocks it can support. Nothing here touches the theme/mode/nav code above.
// ==========================================================================

// ---------- Guide marks ----------------------------------------------------
(function () {
  var NS = 'http://www.w3.org/2000/svg';

  if (typeof GUIDE_ICONS === 'undefined') return;

  function iconSvg(markup, cls) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', cls || 'am-glyph');
    svg.innerHTML = markup;
    return svg;
  }

  // Cards on the hub: the guide letter is the no-JS fallback, so only replace
  // it when a mark is known. An unknown guide keeps its letter rather than
  // going blank.
  document.querySelectorAll('.am-card[data-file] .am-card-ic').forEach(function (slot) {
    var file = slot.closest('.am-card').getAttribute('data-file');
    var mark = GUIDE_ICONS[file];
    if (!mark) return;
    slot.textContent = '';
    slot.appendChild(iconSvg(mark, 'am-glyph'));
  });

  // The Guides dropdown builds its rows from GUIDES_CATALOG at runtime, so the
  // rows are hydrated after the menu exists rather than pre-rendered.
  document.querySelectorAll('.topnav .tn-link[data-file]').forEach(function (a) {
    var mark = GUIDE_ICONS[a.getAttribute('data-file')];
    if (!mark || a.querySelector('.am-glyph')) return;
    a.insertBefore(iconSvg(mark, 'am-glyph'), a.firstChild);
  });
})();

// ---------- Back to top + reading progress ---------------------------------
// Standalone, because it must work on the two hubs as well as on every guide,
// and the hubs never reach the guide-chrome block below. It only needs #toTop
// and #progressBar, and it toggles a class so the fade can run.
(function () {
  'use strict';
  var tt = document.getElementById('toTop');
  var bar = document.getElementById('progressBar');
  if (!tt && !bar) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SHOW_AFTER = 420;   // px scrolled before the button appears
  var ticking = false;

  function sync() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;

    if (bar) {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    }
    if (!tt) return;

    var show = y > SHOW_AFTER;
    tt.classList.toggle('show', show);
    // never leave it reachable by keyboard while it is invisible
    tt.tabIndex = show ? 0 : -1;
    tt.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { sync(); ticking = false; });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  sync();

  tt.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // return focus to the top so a keyboard user is not left on a control
    // that is about to fade out underneath them
    var main = document.querySelector('main') || document.body;
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
  });
})();

// ---------- Guide chrome ---------------------------------------------------
// Sidebar, per-chapter Contents, TOC search, section autocomplete, the code
// highlighter, copy buttons and chapter navigation. Every one of these needs
// markup that only a guide has, so the block returns early on a hub.
(function () {
  'use strict';

  var content = document.getElementById('content');
  var toc = document.getElementById('toc');
  var search = document.getElementById('search');
  var searchWrap = document.getElementById('searchWrap');
  var sidebar = document.getElementById('sidebar');
  var burger = document.getElementById('burger');

  if (!content || !toc || !burger) return;   // hub page

  // ---------- Sidebar drawer (mobile) ----------
  burger.addEventListener('click', function () {
    document.body.classList.toggle('menu-open');
  });
  document.addEventListener('click', function (e) {
    if (!document.body.classList.contains('menu-open')) return;
    if (sidebar && (sidebar.contains(e.target) || burger.contains(e.target))) return;
    document.body.classList.remove('menu-open');
  });

  var links = toc.querySelectorAll('a[data-target]');
  var headings = content.querySelectorAll('h2[data-toc], h3[data-toc]');

  // ---------- Scroll spy ----------
  // The sidebar is pre-rendered, so this only has to move the active row; it
  // must not rebuild the list (a rebuild would lose the hand-written labels
  // and the per-chapter nesting).
  function setActive(id) {
    for (var i = 0; i < links.length; i++) {
      var l = links[i];
      var on = (l.getAttribute('data-target') === id);
      l.classList.toggle('active', on);
      if (!on) continue;

      var chapterLi = l.closest('li.chapter');
      if (chapterLi) {
        chapterLi.classList.remove('collapsed');
        chapterLi.classList.add('open');
      }
      // keep the active row visible inside the scrolling sidebar
      if (sidebar) {
        var rowTop = l.getBoundingClientRect().top;
        var boxTop = sidebar.getBoundingClientRect().top;
        var boxBottom = sidebar.getBoundingClientRect().bottom;
        if (rowTop < boxTop || rowTop > boxBottom - 24) {
          l.scrollIntoView({ block: 'center' });
        }
      }
    }
  }

  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      // pick the topmost intersecting heading so a fast scroll cannot leave
      // the last-observed (possibly lower) heading highlighted
      var best = null;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (!best || e.boundingClientRect.top < best.boundingClientRect.top) best = e;
      });
      if (best) setActive(best.target.id);
    }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
    for (var h = 0; h < headings.length; h++) spy.observe(headings[h]);
  }

  // ---------- Chapter collapse in the sidebar ----------
  toc.querySelectorAll('li.chapter').forEach(function (li) {
    var arrow = li.querySelector(':scope > .arrow');
    var title = li.querySelector(':scope > a');
    if (arrow) {
      arrow.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        li.classList.toggle('open');
        li.classList.toggle('collapsed');
      });
    }
    if (title) {
      title.addEventListener('click', function () {
        li.classList.remove('collapsed');
        li.classList.add('open');
        setActive(title.getAttribute('data-target'));
      });
    }
  });

  var tocCount = document.getElementById('tocCount');
  if (tocCount) tocCount.textContent = headings.length + ' topics';

  // ---------- Per-chapter Contents toggles ----------
  // The blocks are pre-rendered into every guide, so this binds to what is in
  // the document instead of building new markup. It runs over every .ch-toc,
  // whether it was pre-rendered or built here, which is what the previous
  // implementation got wrong: it returned early on a pre-rendered block and
  // left all 1,312 toggle buttons inert.
  function bindChToc(box) {
    var head = box.querySelector('.ch-toc-head');
    if (!head || head.getAttribute('data-bound')) return;
    head.setAttribute('data-bound', '1');
    head.addEventListener('click', function () {
      var collapsed = box.classList.toggle('collapsed');
      head.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
  }

  content.querySelectorAll('.ch-toc').forEach(bindChToc);

  // A guide with no pre-rendered block still gets one, built from its headings.
  content.querySelectorAll('section.chapter').forEach(function (sec) {
    var ch = sec.querySelector('h2[data-toc]');
    var subs = sec.querySelectorAll('h3[data-toc]');
    if (!ch || !subs.length || sec.querySelector('.ch-toc')) return;

    var box = document.createElement('div');
    box.className = 'ch-toc';
    var head = document.createElement('button');
    head.type = 'button';
    head.className = 'ch-toc-head';
    head.setAttribute('aria-expanded', 'true');
    var arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.textContent = '\u25B8';
    head.appendChild(arrow);
    head.appendChild(document.createTextNode(
      'Contents \u00B7 ' + (ch.textContent || '').replace(/^\s*\d+\s*[\u00B7.:\-]\s*/, '').trim()
    ));
    var list = document.createElement('div');
    list.className = 'ch-toc-list';
    subs.forEach(function (s) {
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.textContent = s.textContent;
      list.appendChild(a);
    });
    box.appendChild(head);
    box.appendChild(list);
    sec.insertBefore(box, ch.nextSibling);
    bindChToc(box);
  });

  // ---------- Sidebar search filter ----------
  if (search) {
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();

      toc.querySelectorAll('li.chapter').forEach(function (li) {
        var selfMatch = (li.textContent || '').toLowerCase().indexOf(q) !== -1;
        var anyChild = false;
        li.querySelectorAll(':scope > ul > li').forEach(function (sl) {
          var m = !q || (sl.textContent || '').toLowerCase().indexOf(q) !== -1;
          sl.classList.toggle('hidden-item', !m);
          if (m) anyChild = true;
        });
        li.classList.toggle('hidden-item', !!q && !selfMatch && !anyChild);
        if (q && (selfMatch || anyChild)) li.classList.add('open');
      });
    });
    search.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      this.value = '';
      this.dispatchEvent(new Event('input'));
    });
  }

  // ---------- Section autocomplete ----------
  if (searchWrap && search) {
    var auto = document.createElement('ul');
    auto.id = 'searchAuto';
    searchWrap.appendChild(auto);

    var sections = [];
    content.querySelectorAll('h2[id], h3[id]').forEach(function (hd) {
      var sub = '';
      var p = hd.nextElementSibling;
      while (p && !/^H[23]$/.test(p.tagName)) {
        if (p.classList && p.classList.contains('topic-desc')) {
          sub = (p.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90);
          break;
        }
        p = p.nextElementSibling;
      }
      sections.push({ id: hd.id, text: (hd.textContent || '').replace(/\s+/g, ' ').trim(), sub: sub });
    });

    var cur = -1;

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function hide() {
      auto.classList.remove('on');
      cur = -1;
    }

    function jump(id) {
      var t = document.getElementById(id);
      if (!t) return;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var top = t.getBoundingClientRect().top + (window.pageYOffset || 0) - 80;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', '#' + id);
    }

    function render() {
      var q = search.value.trim().toLowerCase();
      auto.innerHTML = '';
      cur = -1;
      if (!q) { hide(); return; }

      var hits = sections.filter(function (s) {
        return s.text.toLowerCase().indexOf(q) !== -1 || s.sub.toLowerCase().indexOf(q) !== -1;
      }).slice(0, 12);
      if (!hits.length) { hide(); return; }

      hits.forEach(function (s) {
        var li = document.createElement('li');
        li.innerHTML = esc(s.text) + (s.sub ? '<span class="auto-sub">' + esc(s.sub) + '</span>' : '');
        li.addEventListener('mousedown', function (e) {
          e.preventDefault();          // keep focus so blur does not fire first
          search.value = '';
          hide();
          jump(s.id);
        });
        auto.appendChild(li);
      });
      auto.classList.add('on');
    }

    function move(dir) {
      var items = auto.querySelectorAll('li');
      if (!items.length) return;
      if (cur >= 0) items[cur].classList.remove('cur');
      cur = (cur + dir + items.length) % items.length;
      items[cur].classList.add('cur');
    }

    search.addEventListener('input', render);
    search.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); render(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter' && cur >= 0) {
        e.preventDefault();
        var items = auto.querySelectorAll('li');
        if (items[cur]) items[cur].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      }
    });
    search.addEventListener('blur', function () { setTimeout(hide, 120); });
  }

  // ---------- Code highlighter + copy buttons ----------
  // Keywords are matched by exact set membership. Joining them into a string
  // and testing with indexOf() does SUBSTRING matching, so 'lt' (inside
  // "default") was treated as a keyword; because '<' is escaped to '&lt;'
  // before tokenising, that split the entity into '&<span class="k">lt</span>;'
  // and the page printed a literal '&lt;' instead of '<'. Keep it exact.
  var KWS = new Set([
    'var', 'let', 'const', 'function', 'return', 'if', 'else', 'elif', 'for', 'while',
    'do', 'switch', 'case', 'default', 'break', 'continue', 'import', 'from', 'export',
    'class', 'def', 'new', 'this', 'super', 'try', 'catch', 'finally', 'throw', 'async',
    'await', 'yield', 'public', 'private', 'protected', 'static', 'void', 'int', 'float',
    'double', 'char', 'long', 'short', 'bool', 'boolean', 'str', 'string', 'list', 'dict',
    'set', 'tuple', 'true', 'false', 'None', 'null', 'undefined', 'and', 'or', 'not', 'in',
    'is', 'with', 'as', 'lambda', 'range', 'pass', 'raise', 'package', 'func', 'type',
    'struct', 'interface', 'select', 'defer', 'go', 'map', 'chan'
  ]);

  // Comments are matched before strings, so each rule is narrowed until it
  // cannot swallow real code. Two guards were missing from the original and
  // are restored here:
  //
  //   block comments   CSS and JS samples are full of them and they were not
  //                    highlighted at all, so a CSS block comment rendered as
  //                    flat monochrome text beside highlighted code.
  //   line comments    The old comment claimed a guard that the regex did not
  //                    have, so https://example.com was coloured as a comment
  //                    to the end of the line. Now blocked after a colon or a
  //                    word character.
  //   hash             only at line start or after whitespace, followed by a
  //                    space or EOL, so CSS ids (#main, #fff) stay intact.
  //   double dash      not followed by a word character or another dash, so
  //                    CSS custom properties (--accent) and YAML document
  //                    markers survive.
  //
  // All of these are lookaround assertions, so they add no capture groups and
  // the (cm, str, num, id) argument order of the replacer stays unchanged.
  var HL = new RegExp(
    '(\\/\\*[\\s\\S]*?\\*\\/|(?<![:\\w])\\/\\/[^\\n]*|(?<![^\\s])#(?=\\s|$)[^\\n]*|(?<![^\\s])--(?![\\w-])[^\\n]*)' +
    '|("[^"\\n]*"|\'[^\'\\n]*\'|`[^`\\n]*`)' +
    '|\\b(\\d+(?:\\.\\d+)?)\\b' +
    '|([A-Za-z_$][\\w$]*)', 'g');

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlight(text) {
    var safe = escapeHtml(text);
    return safe.replace(HL, function (m, cm, str, num, id) {
      if (cm) return '<span class="c">' + cm + '</span>';
      if (str) return '<span class="s">' + str + '</span>';
      if (num) return '<span class="n">' + num + '</span>';
      if (id && KWS.has(id)) return '<span class="k">' + id + '</span>';
      return m;
    });
  }

  content.querySelectorAll('.codeWrap').forEach(function (wrap) {
    var code = wrap.querySelector('code');
    if (!code) return;

    // Highlight once, from textContent, so an already-highlighted block is not
    // re-tokenised (which would nest spans and double the sample text).
    if (!code.getAttribute('data-hl')) {
      code.textContent = code.textContent;      // normalise
      code.innerHTML = highlight(code.textContent);
      code.setAttribute('data-hl', '1');
    }

    if (wrap.querySelector('.copyBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copyBtn';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy this code sample');
    btn.addEventListener('click', function () {
      var txt = code.textContent;
      var restore = function () {
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = 'Copy'; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(restore, fallback);
      } else {
        fallback();
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        restore();
      }
    });
    wrap.appendChild(btn);
  });

  // ---------- Restore the last chapter ----------
  var PAGE_KEY = 'amin360it-last:' + (location.pathname.split('/').pop() || 'index.html');
  try {
    var last = localStorage.getItem(PAGE_KEY);
    if (last && document.getElementById(last) && !location.hash) {
      if (history.replaceState) history.replaceState(null, '', '#' + last);
    }
  } catch (e) {}

  var saveTimer = null;
  window.addEventListener('scroll', function () {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { localStorage.setItem(PAGE_KEY, location.hash.slice(1)); } catch (e) {}
    }, 400);
  }, { passive: true });

  // ---------- Chapter footer: position + labelled prev/next ----------
  // Injected, so no guide file has to change. The label comes from the
  // chapter's own <h2>, so it can never drift from the heading it points at.
  var chaps = content.querySelectorAll('section.chapter');
  var chapInfo = [];

  chaps.forEach(function (sec) {
    var hd = sec.querySelector('h2');
    if (!hd || !hd.id) return;
    var raw = (hd.textContent || '').replace(/\s+/g, ' ').trim();
    var m = /^(\d+)\s*[\u00B7.:\-]\s*(.+)$/.exec(raw);
    chapInfo.push({ id: hd.id, num: m ? m[1] : '', title: m ? m[2] : raw, full: raw, sec: sec });
  });

  var numberedTotal = chapInfo.filter(function (c) { return c.num; }).length;

  function shortTitle(t, max) {
    max = max || 46;
    if (t.length <= max) return t;
    var cut = t.slice(0, max);
    var sp = cut.lastIndexOf(' ');
    if (sp > max * 0.6) cut = cut.slice(0, sp);
    return cut.replace(/[\s,;:.\-]+$/, '') + '\u2026';
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function goTo(id) {
    var t = document.getElementById(id);
    if (!t) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    var hd = t.querySelector('h2');
    if (hd) {
      hd.setAttribute('tabindex', '-1');
      hd.focus({ preventScroll: true });
    }
  }

  if (chapInfo.length > 1) {
    chapInfo.forEach(function (c, i) {
      if (c.sec.querySelector('.chapter-nav')) return;

      var nav = el('div', 'chapter-nav');

      var end = el('div', 'ch-end');
      end.setAttribute('aria-hidden', 'true');
      end.appendChild(el('span', 'ch-end-line'));
      end.appendChild(el('span', 'ch-end-label',
        c.num ? 'Chapter ' + c.num + ' of ' + numberedTotal : 'Introduction'));
      end.appendChild(el('span', 'ch-end-line'));
      nav.appendChild(end);

      var row = el('div', 'ch-nav-row');
      var prev = i > 0 ? chapInfo[i - 1] : null;
      var next = i < chapInfo.length - 1 ? chapInfo[i + 1] : null;

      function button(dir, target) {
        var b = el('button', 'btn nav-link nav-' + dir);
        b.type = 'button';
        if (target) {
          b.setAttribute('data-go', target.id);
          b.setAttribute('title', (dir === 'prev' ? 'Previous: ' : 'Next: ') + target.full);
          b.appendChild(el('span', 'nav-dir', dir === 'prev' ? 'Previous' : 'Next'));
          b.appendChild(el('span', 'nav-title', shortTitle(target.title)));
          b.appendChild(el('span', 'nav-arrow', dir === 'prev' ? '\u2039' : '\u203A'));
        } else {
          b.disabled = true;
          b.appendChild(el('span', 'nav-dir', dir === 'prev' ? 'Start of guide' : 'End of guide'));
          b.appendChild(el('span', 'nav-title', ''));
          b.appendChild(el('span', 'nav-arrow', dir === 'prev' ? '\u2039' : '\u203A'));
        }
        row.appendChild(b);
        return b;
      }

      button('prev', prev);
      button('next', next);
      nav.appendChild(row);

      if (i === chapInfo.length - 1) {
        var done = el('div', 'ch-done');
        var top = el('button', 'btn ch-done-btn', 'Back to top \u2191');
        top.type = 'button';
        top.addEventListener('click', function () {
          var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        });
        done.appendChild(top);
        var home = el('a', 'btn ch-done-link', 'All guides');
        home.href = 'index.html';
        done.appendChild(home);
        nav.appendChild(done);
      }

      c.sec.appendChild(nav);
    });

    content.querySelectorAll('.chapter-nav .nav-link[data-go]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        goTo(this.getAttribute('data-go'));
      });
    });

    // Alt+Up / Alt+Down. Alt rather than a bare arrow so a reader scrolling
    // with arrows is never yanked to another chapter, and so it cannot collide
    // with browser back/forward (Alt+Left/Right).
    document.addEventListener('keydown', function (e) {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;

      var a = document.activeElement;
      var tag = a && a.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
          (a && a.isContentEditable)) return;
      e.preventDefault();

      var idx = 0;
      for (var k = 0; k < chapInfo.length; k++) {
        var s = document.getElementById(chapInfo[k].id);
        if (s && s.getBoundingClientRect().top <= 120) idx = k;
      }
      var target = e.key === 'ArrowDown'
        ? Math.min(chapInfo.length - 1, idx + 1)
        : Math.max(0, idx - 1);
      goTo(chapInfo[target].id);
    });
  }
})();

// ---------- Mobile bottom navigation ---------------------------------------
// Injected on every page; CSS hides it above 760px. Doing the breakpoint in CSS
// rather than checking clientWidth once at load means it also appears when the
// window is resized or the phone is rotated, which the previous width check
// could not do.
//
// The links are page-aware, as the stylesheet comment promises. On a guide the
// first slot opens the chapter drawer, because on a phone the burger is at the
// very top of a 900 KB page and this is where a thumb already is.
(function () {
  'use strict';
  if (document.querySelector('.botnav')) return;

  var here = location.pathname.split('/').pop() || 'index.html';
  var isGuide = !!document.getElementById('sidebar');
  var nav = document.createElement('nav');
  nav.className = 'botnav';
  nav.setAttribute('aria-label', 'Quick navigation');

  function link(href, label, title) {
    var a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    if (title) a.title = title;
    if (href === here) {
      a.className = 'cur';
      a.setAttribute('aria-current', 'page');
    }
    return a;
  }

  if (isGuide) {
    var contents = document.createElement('button');
    contents.type = 'button';
    contents.textContent = 'Contents';
    contents.className = 'botnav-c';
    contents.setAttribute('aria-label', 'Open the chapter list');
    contents.addEventListener('click', function () {
      document.body.classList.toggle('menu-open');
    });
    nav.appendChild(contents);
  } else {
    nav.appendChild(link('index.html', 'Home'));
  }

  nav.appendChild(link('topics.html', 'Topics'));
  nav.appendChild(link('search.html', 'Search'));
  nav.appendChild(link('favorites.html', 'Saved'));

  document.body.appendChild(nav);
})();

// ---------- Favorites -------------------------------------------------------
// The star is injected into the header so no page has to carry it. One
// localStorage key holds every saved link. The star opens a right-hand Saved
// drawer that lists them and carries the save/remove toggle for the section
// currently under the header; favorites.html renders the same list from the
// same reader. No page implements any of this locally.
(function () {
  'use strict';

  function read() {
    try {
      var raw = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (f) {
        return f && typeof f.href === 'string' && f.href &&
               typeof f.page === 'string' && typeof f.title === 'string';
      });
    } catch (e) { return []; }
  }

  function write(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function here() {
    return location.pathname.split('/').pop() || 'index.html';
  }

  function pageTitle() {
    var band = document.querySelector('.am-band-t');
    return ((band && band.textContent) || document.title || here()).trim();
  }

  // The last heading whose top has passed under the sticky header is the
  // section the reader is in. At the very top there is no such heading, and
  // the star saves the page itself. The extra 28px matches the headings'
  // scroll-margin-top (84px) over a 56px header, so a deep link counts the
  // heading it landed on instead of the one above it. Heading order is
  // document order, so the first one still below the line ends the walk.
  function currentTarget() {
    var top = 0;
    var bar = document.querySelector('header.top');
    if (bar) top = (bar.offsetHeight || 0) + 28;
    var heads = document.querySelectorAll('main h2[id], main h3[id]');
    var found = null;
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].getBoundingClientRect().top > top) break;
      found = heads[i];
    }
    if (!found) return { href: here(), title: pageTitle(), page: here() };
    return {
      href: here() + '#' + found.id,
      title: (found.textContent || '').replace(/\s+/g, ' ').trim(),
      page: here()
    };
  }

  var list = read();

  function saved(target) {
    return list.some(function (f) { return f.href === target.href; });
  }

  var header = document.querySelector('header.top');
  var star = document.getElementById('favBtn');
  if (header && !star) {
    star = document.createElement('button');
    star.id = 'favBtn';
    star.className = 'btn';
    star.type = 'button';
    star.setAttribute('aria-haspopup', 'dialog');
    star.setAttribute('aria-controls', 'favDrawer');
    star.setAttribute('aria-expanded', 'false');
    star.setAttribute('aria-label', 'Saved pages');
    star.setAttribute('data-saved', 'false');
    star.title = 'Saved pages';
    star.innerHTML = '<svg class="fav-ic" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="m12 2.6 2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.46l-5.81 3.04 1.11-6.47L2.6 9.45l6.5-.95L12 2.6Z"/>' +
      '</svg>';
    var modeWrap = header.querySelector('.mode-wrap');
    if (modeWrap && modeWrap.nextSibling) header.insertBefore(star, modeWrap.nextSibling);
    else header.appendChild(star);
  }

  function sync(target) {
    var t = target || currentTarget();
    var on = saved(t);
    if (star) {
      var label = 'Saved pages' + (list.length ? ' (' + list.length + ')' : '');
      star.setAttribute('data-saved', on ? 'true' : 'false');
      star.setAttribute('aria-label', label);
      star.title = label;
    }
    var toggle = document.getElementById('favToggle');
    if (toggle) {
      toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
      var tl = document.getElementById('favToggleLabel');
      if (tl) {
        tl.textContent = on ? 'Saved \u00B7 remove' :
          (t.href.indexOf('#') === -1 ? 'Save this page' : 'Save this section');
      }
    }
  }

  // One row shape, rendered into every list container: #favList on
  // favorites.html and #favDrawerList in the sheet. The drawer rows are
  // compact - one line, no metadata, an icon-only remove - because the sheet
  // is a quick switcher, while the page is the full manager.
  function renderList(box, compact) {
    if (!box) return;
    box.textContent = '';
    if (!list.length) {
      var empty = document.createElement('p');
      empty.className = 'fav-empty';
      empty.textContent = 'No favorites yet. Star a guide or a section to see it here.';
      box.appendChild(empty);
      return;
    }
    list.forEach(function (f, i) {
      var row = document.createElement('div');
      row.className = 'fav-row';

      var link = document.createElement('a');
      link.className = 'fav-link';
      link.href = f.href;
      link.textContent = f.title;
      row.appendChild(link);

      var meta = document.createElement('span');
      meta.className = 'fav-meta';
      meta.textContent = f.page + (f.added ? ' \u00B7 ' + String(f.added).slice(0, 10) : '');
      row.appendChild(meta);

      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = compact ? 'fav-del fav-del-ic' : 'fav-del';
      rm.setAttribute('aria-label', 'Remove ' + f.title);
      rm.textContent = compact ? '\u00D7' : 'Remove';
      rm.addEventListener('click', function () {
        write(read().filter(function (x, j) { return j !== i; }));
        render();
        sync(currentTarget());
      });
      row.appendChild(rm);
      box.appendChild(row);
    });
  }

  function render() {
    list = read();
    var count = document.getElementById('favCount');
    var clear = document.getElementById('favClear');
    if (count) {
      count.textContent = list.length + (list.length === 1 ? ' favorite saved' : ' favorites saved') +
        ' in this browser';
    }
    if (clear) clear.disabled = list.length === 0;
    renderList(document.getElementById('favList'));
    renderList(document.getElementById('favDrawerList'), true);
    var dcount = document.getElementById('favDrawerCount');
    if (dcount) dcount.textContent = list.length + (list.length === 1 ? ' saved link' : ' saved links');
    var dclear = document.getElementById('favDrawerClear');
    if (dclear) dclear.disabled = list.length === 0;
  }

  // --- the Saved drawer ------------------------------------------------------
  // The header star opens this sheet; saving and removing happen inside it
  // (and in the full list on favorites.html). Built here so no page carries
  // the markup, exactly like the header star itself.
  function mk(tag, cls, id) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (id) e.setAttribute('id', id);
    return e;
  }

  var drawer = document.getElementById('favDrawer');
  var backdrop = document.getElementById('favBackdrop');
  if (!drawer) {
    backdrop = mk('div', 'fav-backdrop', 'favBackdrop');
    document.body.appendChild(backdrop);

    drawer = mk('aside', 'fav-drawer', 'favDrawer');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'Saved pages');

    var head = mk('div', 'fav-drawer-head');
    var headTitle = mk('strong');
    headTitle.textContent = 'Saved pages';
    head.appendChild(headTitle);
    var close = mk('button', 'btn fav-drawer-close', 'favDrawerClose');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close saved pages');
    close.innerHTML = '<svg class="theme-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    head.appendChild(close);
    drawer.appendChild(head);

    var tools = mk('div', 'fav-drawer-tools');
    var toggle = mk('button', 'fav-toggle', 'favToggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.innerHTML = '<svg class="fav-ic" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="m12 2.6 2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.46l-5.81 3.04 1.11-6.47L2.6 9.45l6.5-.95L12 2.6Z"/>' +
      '</svg>';
    var toggleLabel = mk('span', '', 'favToggleLabel');
    toggleLabel.textContent = 'Save this page';
    toggle.appendChild(toggleLabel);
    tools.appendChild(toggle);
    drawer.appendChild(tools);

    var dlist = mk('div', 'fav-drawer-list', 'favDrawerList');
    dlist.setAttribute('aria-live', 'polite');
    drawer.appendChild(dlist);

    var foot = mk('div', 'fav-drawer-foot');
    var dcount = mk('span', 'fav-count', 'favDrawerCount');
    dcount.textContent = '0 saved links';
    foot.appendChild(dcount);
    var dclear = mk('button', 'fav-del', 'favDrawerClear');
    dclear.type = 'button';
    dclear.disabled = true;
    dclear.textContent = 'Clear all';
    foot.appendChild(dclear);
    drawer.appendChild(foot);

    document.body.appendChild(drawer);
  }

  function openDrawer() {
    if (!drawer || !star) return;
    render();
    sync(currentTarget());
    drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
    star.setAttribute('aria-expanded', 'true');
    document.body.classList.add('fav-open');
    var c = document.getElementById('favDrawerClose');
    if (c) c.focus();
  }

  // keepFocus is for a click on a saved link: the browser is about to move
  // focus to the destination, so pulling it back to the star would fight it.
  function closeDrawer(keepFocus) {
    if (!drawer || !drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    if (star) star.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('fav-open');
    if (!keepFocus && star) star.focus();
  }

  function toggleTarget() {
    var target = currentTarget();
    var before = read();
    var next = before.filter(function (f) { return f.href !== target.href; });
    if (next.length === before.length) {
      next.push({
        href: target.href, title: target.title, page: target.page,
        added: new Date().toISOString()
      });
    }
    write(next);
    list = next;
    sync(target);
    render();
  }

  if (star) {
    star.addEventListener('click', function (e) {
      e.stopPropagation();
      if (drawer && drawer.classList.contains('open')) closeDrawer();
      else openDrawer();
    });

    var favTimer = null;
    window.addEventListener('scroll', function () {
      if (favTimer) return;
      favTimer = setTimeout(function () { favTimer = null; sync(currentTarget()); }, 200);
    }, { passive: true });
    window.addEventListener('hashchange', function () { sync(currentTarget()); });
  }

  var toggleBtn = document.getElementById('favToggle');
  if (toggleBtn) toggleBtn.addEventListener('click', toggleTarget);
  var favClose = document.getElementById('favDrawerClose');
  if (favClose) favClose.addEventListener('click', function () { closeDrawer(); });
  if (backdrop) backdrop.addEventListener('click', function () { closeDrawer(); });
  if (drawer) {
    drawer.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) closeDrawer(true);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
  });

  function clearAll() {
    write([]);
    list = [];
    render();
    sync(currentTarget());
  }
  var favClear = document.getElementById('favClear');
  if (favClear) favClear.addEventListener('click', clearAll);
  var favDrawerClear = document.getElementById('favDrawerClear');
  if (favDrawerClear) favDrawerClear.addEventListener('click', clearAll);
  window.addEventListener('storage', function (e) {
    if (e.key && e.key !== FAV_KEY) return;
    list = read();
    render();
    sync(currentTarget());
  });

  sync(currentTarget());
  render();
})();
