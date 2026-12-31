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

// Find the mode definition for an id, falling back to the brand default.
function modeDef(id) {
  for (var i = 0; i < MODES.length; i++) if (MODES[i].id === id) return MODES[i];
  return MODES[0];
}

// The current mode id, validated against MODE_IDS.
function currentMode() {
  var m = document.documentElement.getAttribute('data-mode');
  return MODE_IDS.indexOf(m) !== -1 ? m : 'default';
}

// syncChrome updates the UI chrome (theme icons + labels, mode swatch + label
// + active row) from the current theme and mode, and is called from
// applyTheme / applyMode on every page. The actual CSS token values live in
// assets/shell.css blocks that target html[data-theme="light"],
// html[data-theme="dark"], etc.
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

  var mBtn = document.getElementById('modeBtn');
  var mLbl = document.getElementById('modeLabel');
  var mSw  = document.getElementById('modeSwatch');
  var def  = modeDef(currentMode());
  if (mSw) mSw.style.background = def.swatch;
  if (mLbl) mLbl.textContent = def.label;
  if (mBtn) {
    mBtn.setAttribute('title', 'Colour mode: ' + def.label);
    mBtn.setAttribute('aria-label', 'Colour mode, currently ' + def.label);
  }
  if (modePop) {
    var opts = modePop.querySelectorAll('[data-mode]');
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i].getAttribute('data-mode') === def.id;
      opts[i].setAttribute('aria-checked', on ? 'true' : 'false');
      opts[i].classList.toggle('on', on);
    }
  }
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
    row.setAttribute('aria-checked', 'false');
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
    tick.textContent = '\u2713';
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
,
    ['w3-css.html', 'W3.CSS'],
    ['intro-to-html-css.html', 'Intro to HTML & CSS']
  ] },
  { id: 'foundations', name: 'Foundations', guides: [
    ['software-engineering.html', 'Software Engineering'],
    ['idea-to-deploy.html', 'Idea to Deploy'],
    ['ui-ux.html', 'UI / UX Design']
,
    ['intro-to-programming.html', 'Intro to Programming'],
    ['dsa.html', 'Data Structures & Algorithms']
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
,
    ['sass.html', 'Sass']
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
,
    ['swift.html', 'Swift']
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
,
    ['numpy.html', 'NumPy'],
    ['pandas.html', 'Pandas'],
    ['scipy.html', 'SciPy'],
    ['power-bi.html', 'Power BI'],
    ['google-sheets.html', 'Google Sheets']
  ] },
  { id: 'devops', name: 'DevOps & Hosting', guides: [
    ['git-github.html', 'Git & GitHub'],
    ['vercel.html', 'Vercel'],
    ['netlify.html', 'Netlify'],
    ['cpanel.html', 'cPanel & WHM'],
    ['it-infrastructure.html', 'IT Infrastructure'],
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
,
    ['aws.html', 'AWS']
  ] },
  { id: 'networking', name: 'Networking', guides: [
    ['networking-basics.html', 'Networking Basics'],
    ['ccna.html', 'CCNA'],
    ['ccnp.html', 'CCNP Enterprise'],
    ['cisco.html', 'Cisco'],
    ['mikrotik.html', 'MikroTik'],
    ['enterprise-network-building.html', 'Enterprise Network Building'],
    ['cisco-packet-tracer.html', 'Cisco Packet Tracer'],
    ['network-cabling.html', 'Network Cabling'],
    ['routing-switching.html', 'Routing and Switching'],
    ['wireless-networking.html', 'Wireless Networking'],
    ['network-security.html', 'Network Security'],
    ['wan-sdwan.html', 'WAN and SD-WAN'],
    ['data-center-networking.html', 'Data Center Networking'],
    ['network-operations.html', 'Network Operations'],
    ['modern-networking.html', 'Modern Networking'],
    ['network-design.html', 'Network System Design'],
    ['tech-networking.html', 'Tech Networking']
,
    ['cybersecurity.html', 'Cybersecurity']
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
,
    ['data-science.html', 'Data Science'],
    ['pytorch.html', 'PyTorch'],
    ['gen-ai.html', 'Gen AI']
  ] }
,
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
    head.setAttribute('data-cat', group.id);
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

  // --- Categories dropdown (category pages) ---------------------------------
  var catItem = document.createElement('div');
  catItem.className = 'tn-item tn-cats';
  var catBtn = document.createElement('button');
  catBtn.type = 'button';
  catBtn.className = 'tn-btn';
  catBtn.id = 'tnCatsBtn';
  catBtn.setAttribute('aria-haspopup', 'true');
  catBtn.setAttribute('aria-expanded', 'false');
  catBtn.textContent = 'Categories';
  var catCaret = document.createElementNS(NS, 'svg');
  catCaret.setAttribute('class', 'tn-caret');
  catCaret.setAttribute('viewBox', '0 0 24 24');
  catCaret.setAttribute('fill', 'none');
  catCaret.setAttribute('stroke', 'currentColor');
  catCaret.setAttribute('stroke-width', '2.5');
  catCaret.setAttribute('stroke-linecap', 'round');
  catCaret.setAttribute('stroke-linejoin', 'round');
  catCaret.setAttribute('aria-hidden', 'true');
  var catCp = document.createElementNS(NS, 'path');
  catCp.setAttribute('d', 'm9 5 7 7-7 7');
  catCaret.appendChild(catCp);
  catBtn.appendChild(catCaret);
  catItem.appendChild(catBtn);

  var catMenu = document.createElement('div');
  catMenu.className = 'tn-menu tn-cat-menu';
  catMenu.setAttribute('role', 'menu');
  catMenu.setAttribute('aria-label', 'Category pages');
  for (var ci = 0; ci < GUIDES_CATALOG.length; ci++) {
    var cg2 = GUIDES_CATALOG[ci];
    var ca2 = document.createElement('a');
    ca2.className = 'tn-link tn-cat-link';
    ca2.setAttribute('role', 'menuitem');
    ca2.href = 'cat-' + cg2.id + '.html';
    ca2.dataset.file = 'cat-' + cg2.id + '.html';
    ca2.setAttribute('data-cat', cg2.id);
    ca2.textContent = cg2.name;
    var ccount = document.createElement('span');
    ccount.className = 'tn-cat-count';
    ccount.textContent = String(cg2.guides.length);
    ca2.appendChild(ccount);
    if (currentFile === ('cat-' + cg2.id + '.html')) ca2.classList.add('active');
    catMenu.appendChild(ca2);
  }
  catItem.appendChild(catMenu);

  var catOpen = false;
  var catSuppress = false;
  var setCatOpen = function (open) {
    catOpen = !!open;
    catItem.classList.toggle('open', catOpen);
    catBtn.setAttribute('aria-expanded', catOpen ? 'true' : 'false');
  };
  catItem.addEventListener('mouseenter', function(){ if(!catSuppress) setCatOpen(true); });
  catItem.addEventListener('focusin', function(){ if(!catSuppress) setCatOpen(true); });
  catItem.addEventListener('mouseleave', function(e){ var to=e.relatedTarget; if(to && catItem.contains(to)) return; if(catItem.contains(document.activeElement)) return; setCatOpen(false); });
  catItem.addEventListener('focusout', function(){ setTimeout(function(){ if(!catItem.contains(document.activeElement)) setCatOpen(false); },0); });
  catBtn.addEventListener('click', function(e){
    e.preventDefault(); e.stopPropagation();
    if(catItem.classList.contains('open')){ setCatOpen(false); catSuppress=true; catItem.addEventListener('mouseleave', function lift(){ catSuppress=false; catItem.removeEventListener('mouseleave', lift); }); }
    else { catSuppress=false; setCatOpen(true); }
  });
  document.addEventListener('click', function(e){ if(!catItem.contains(e.target)) setCatOpen(false); });
  catItem.addEventListener('keydown', function(e){ if(e.key==='Escape'){ setCatOpen(false); catBtn.focus(); } });
  nav.appendChild(catItem);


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
  "webapp-design.html": "fa-solid fa-object-group",
  "web-app-development.html": "fa-solid fa-code",
  "website-webapp-deployment.html": "fa-solid fa-cloud-arrow-up",
  "website-seo.html": "fa-solid fa-magnifying-glass-chart",
  "digital-marketing.html": "fa-solid fa-bullhorn",
  "website-design.html": "fa-solid fa-palette",
  "website-development.html": "fa-solid fa-globe",
  "static-dynamic-website-development.html": "fa-solid fa-file-code",
  "w3-css.html": "fa-brands fa-css3",
  "intro-to-html-css.html": "fa-brands fa-html5",
  "software-engineering.html": "fa-solid fa-gears",
  "idea-to-deploy.html": "fa-solid fa-lightbulb",
  "ui-ux.html": "fa-solid fa-pen-ruler",
  "intro-to-programming.html": "fa-solid fa-laptop-code",
  "dsa.html": "fa-solid fa-diagram-project",
  "javascript.html": "fa-brands fa-js",
  "typescript.html": "fa-solid fa-code",
  "csharp.html": "fa-solid fa-hashtag",
  "python.html": "fa-brands fa-python",
  "php.html": "fa-brands fa-php",
  "php-oop-mysql.html": "fa-brands fa-php",
  "c-programming.html": "fa-solid fa-c",
  "cpp-programming.html": "fa-solid fa-code",
  "go-programming.html": "fa-brands fa-golang",
  "rust-programming.html": "fa-brands fa-rust",
  "r-programming.html": "fa-brands fa-r-project",
  "windows-batch.html": "fa-solid fa-terminal",
  "linux-shell.html": "fa-brands fa-linux",
  "hardware-interfaces.html": "fa-solid fa-microchip",
  "powershell-scripting.html": "fa-solid fa-terminal",
  "nodejs.html": "fa-brands fa-node-js",
  "bun.html": "fa-solid fa-bolt",
  "java.html": "fa-brands fa-java",
  "python-advanced.html": "fa-brands fa-python",
  "kotlin.html": "fa-solid fa-code",
  "go-advanced.html": "fa-brands fa-golang",
  "html.html": "fa-brands fa-html5",
  "css.html": "fa-brands fa-css3-alt",
  "bootstrap5.html": "fa-brands fa-bootstrap",
  "jquery.html": "fa-brands fa-js",
  "axios.html": "fa-solid fa-right-left",
  "alpinejs.html": "fa-solid fa-mountain-sun",
  "react.html": "fa-brands fa-react",
  "ui-ux-graphics.html": "fa-solid fa-pen-nib",
  "fontawesome-icons.html": "fa-brands fa-font-awesome",
  "sass.html": "fa-brands fa-sass",
  "laravel.html": "fa-brands fa-laravel",
  "laravel-blade.html": "fa-brands fa-laravel",
  "aspnet-core.html": "fa-brands fa-microsoft",
  "aspnet-core-advanced.html": "fa-brands fa-microsoft",
  "winforms-wpf.html": "fa-brands fa-windows",
  "dotnet-vue.html": "fa-brands fa-vuejs",
  "laravel-vue.html": "fa-brands fa-laravel",
  "leaf-mvc.html": "fa-solid fa-leaf",
  "blazor.html": "fa-brands fa-microsoft",
  "laravel13-advanced.html": "fa-brands fa-laravel",
  "nuxtjs.html": "fa-brands fa-vuejs",
  "vuejs.html": "fa-brands fa-vuejs",
  "svelte.html": "fa-solid fa-code",
  "sveltekit.html": "fa-solid fa-bolt",
  "nextjs.html": "fa-brands fa-react",
  "electron-apps.html": "fa-solid fa-desktop",
  "spring-boot.html": "fa-solid fa-leaf",
  "jsp.html": "fa-brands fa-java",
  "actix-web.html": "fa-brands fa-rust",
  "axum.html": "fa-brands fa-rust",
  "rocket.html": "fa-brands fa-rust",
  "salvo.html": "fa-brands fa-rust",
  "warp.html": "fa-brands fa-rust",
  "django.html": "fa-brands fa-python",
  "go-frameworks.html": "fa-brands fa-golang",
  "angularjs.html": "fa-brands fa-angular",
  "angular.html": "fa-brands fa-angular",
  "react-advanced.html": "fa-brands fa-react",
  "nodejs-advanced.html": "fa-brands fa-node-js",
  "electron-js.html": "fa-solid fa-desktop",
  "ejs.html": "fa-solid fa-code",
  "ejs-express.html": "fa-brands fa-node-js",
  "adonisjs.html": "fa-solid fa-code",
  "dart.html": "fa-solid fa-code",
  "flutter.html": "fa-solid fa-mobile-screen-button",
  "react-native.html": "fa-brands fa-react",
  "capacitor.html": "fa-solid fa-plug",
  "vue-nuxt-capacitor.html": "fa-brands fa-vuejs",
  "swift.html": "fa-brands fa-swift",
  "system-design.html": "fa-solid fa-sitemap",
  "system-design-mastery.html": "fa-solid fa-diagram-project",
  "software-design.html": "fa-solid fa-pen-ruler",
  "architecture.html": "fa-solid fa-building-columns",
  "microservices.html": "fa-solid fa-cubes",
  "system-design-scale.html": "fa-solid fa-chart-line",
  "postgresql.html": "fa-solid fa-database",
  "mysql.html": "fa-solid fa-database",
  "cicd.html": "fa-solid fa-arrows-rotate",
  "database.html": "fa-solid fa-database",
  "sqlserver.html": "fa-solid fa-database",
  "db-design.html": "fa-solid fa-diagram-project",
  "mongodb.html": "fa-solid fa-leaf",
  "api-design.html": "fa-solid fa-plug",
  "oracle-sql.html": "fa-solid fa-database",
  "redis.html": "fa-solid fa-bolt",
  "memcached.html": "fa-solid fa-memory",
  "kafka.html": "fa-solid fa-stream",
  "rabbitmq.html": "fa-solid fa-comments",
  "elasticsearch.html": "fa-solid fa-magnifying-glass",
  "excel.html": "fa-solid fa-file-excel",
  "database-design-relational.html": "fa-solid fa-table-columns",
  "numpy.html": "fa-solid fa-calculator",
  "pandas.html": "fa-solid fa-table",
  "scipy.html": "fa-solid fa-square-root-variable",
  "power-bi.html": "fa-solid fa-chart-pie",
  "google-sheets.html": "fa-solid fa-table",
  "git-github.html": "fa-brands fa-git-alt",
  "vercel.html": "fa-solid fa-cloud",
  "netlify.html": "fa-solid fa-cloud-arrow-up",
  "cpanel.html": "fa-solid fa-server",
  "it-infrastructure.html": "fa-solid fa-network-wired",
  "servers.html": "fa-solid fa-server",
  "domains-hosting.html": "fa-solid fa-globe",
  "package-publishing.html": "fa-solid fa-box-open",
  "docker-compose.html": "fa-brands fa-docker",
  "docker.html": "fa-brands fa-docker",
  "vm.html": "fa-solid fa-hard-drive",
  "kubernetes.html": "fa-solid fa-cubes",
  "terraform.html": "fa-solid fa-cube",
  "nginx-haproxy.html": "fa-solid fa-server",
  "observability.html": "fa-solid fa-chart-line",
  "identity-security.html": "fa-solid fa-key",
  "aws.html": "fa-brands fa-aws",
  "networking-basics.html": "fa-solid fa-network-wired",
  "ccna.html": "fa-solid fa-certificate",
  "ccnp.html": "fa-solid fa-certificate",
  "cisco.html": "fa-solid fa-network-wired",
  "mikrotik.html": "fa-solid fa-wifi",
  "enterprise-network-building.html": "fa-solid fa-building",
  "cisco-packet-tracer.html": "fa-solid fa-diagram-project",
  "network-cabling.html": "fa-solid fa-ethernet",
  "routing-switching.html": "fa-solid fa-route",
  "wireless-networking.html": "fa-solid fa-wifi",
  "network-security.html": "fa-solid fa-shield-halved",
  "wan-sdwan.html": "fa-solid fa-globe",
  "data-center-networking.html": "fa-solid fa-server",
  "network-operations.html": "fa-solid fa-gauge-high",
    "modern-networking.html": "fa-solid fa-cloud",
  "network-design.html": "fa-solid fa-sitemap",
  "tech-networking.html": "fa-solid fa-users",
  "cybersecurity.html": "fa-solid fa-user-shield",
  "wordpress.html": "fa-brands fa-wordpress",
  "wp-theme.html": "fa-brands fa-wordpress",
  "wp-plugin.html": "fa-solid fa-puzzle-piece",
  "woocommerce.html": "fa-solid fa-cart-shopping",
  "woocommerce-theme.html": "fa-solid fa-cart-shopping",
  "woocommerce-plugin.html": "fa-solid fa-puzzle-piece",
  "woocommerce-payments.html": "fa-solid fa-credit-card",
  "payments.html": "fa-solid fa-money-bill-wave",
  "payment-integration.html": "fa-solid fa-credit-card",
  "offline-payments.html": "fa-solid fa-money-bill",
  "bkash.html": "fa-solid fa-mobile-screen-button",
  "nagad.html": "fa-solid fa-mobile-screen-button",
  "rocket-dbbl.html": "fa-solid fa-mobile-screen-button",
  "upay.html": "fa-solid fa-mobile-screen-button",
  "sslcommerz.html": "fa-solid fa-lock",
  "aamarpay.html": "fa-solid fa-wallet",
  "shurjopay.html": "fa-solid fa-wallet",
  "portwallet.html": "fa-solid fa-wallet",
  "tap-mcash.html": "fa-solid fa-wallet",
  "stripe.html": "fa-brands fa-stripe",
  "paypal.html": "fa-brands fa-paypal",
  "payoneer.html": "fa-solid fa-money-bill-transfer",
  "adyen.html": "fa-solid fa-credit-card",
  "square.html": "fa-solid fa-credit-card",
  "braintree.html": "fa-solid fa-credit-card",
  "authorize-net.html": "fa-solid fa-credit-card",
  "checkout-com.html": "fa-solid fa-cart-shopping",
  "razorpay.html": "fa-solid fa-bolt",
  "verifone-2checkout.html": "fa-solid fa-credit-card",
  "skrill.html": "fa-solid fa-wallet",
  "worldpay.html": "fa-solid fa-globe",
  "paystack.html": "fa-solid fa-credit-card",
  "flutterwave.html": "fa-solid fa-wave-square",
  "klarna.html": "fa-solid fa-bag-shopping",
  "ai-engineering.html": "fa-solid fa-robot",
  "n8n.html": "fa-solid fa-diagram-project",
  "chatgpt.html": "fa-solid fa-comments",
  "midjourney.html": "fa-solid fa-wand-magic-sparkles",
  "claude.html": "fa-solid fa-asterisk",
  "ai-models.html": "fa-solid fa-brain",
  "ai-tools.html": "fa-solid fa-screwdriver-wrench",
  "data-science.html": "fa-solid fa-chart-line",
  "pytorch.html": "fa-solid fa-fire",
  "gen-ai.html": "fa-solid fa-wand-magic-sparkles",
  "game-development.html": "fa-solid fa-gamepad",
  "game-engines.html": "fa-solid fa-cubes",
  "2d-game-development.html": "fa-solid fa-gamepad",
  "3d-game-development.html": "fa-solid fa-cube",
  "single-player-games.html": "fa-solid fa-user",
  "multiplayer-games.html": "fa-solid fa-users",
  "cod-online.html": "fa-solid fa-crosshairs",
  "gta-online.html": "fa-solid fa-city",
  "free-fire-online.html": "fa-solid fa-fire",
  "offline-games.html": "fa-solid fa-gamepad",
  "game-servers.html": "fa-solid fa-server",
  "game-data.html": "fa-solid fa-database",
  "game-security.html": "fa-solid fa-shield-halved",
  "game-studio.html": "fa-solid fa-film",
};

var CAT_ICONS = {
  "web-basics": "fa-solid fa-globe",
  "foundations": "fa-solid fa-layer-group",
  "languages": "fa-solid fa-code",
  "frontend": "fa-solid fa-laptop-code",
  "frameworks": "fa-solid fa-cubes",
  "mobile": "fa-solid fa-mobile-screen-button",
  "architecture": "fa-solid fa-sitemap",
  "data": "fa-solid fa-database",
  "devops": "fa-solid fa-server",
  "networking": "fa-solid fa-network-wired",
  "wordpress": "fa-brands fa-wordpress",
  "payments": "fa-solid fa-credit-card",
  "ai": "fa-solid fa-robot",
  "game-development": "fa-solid fa-gamepad",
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
    if (markup && markup.charAt(0) !== '<') {
      var icon = document.createElement('i');
      icon.className = markup + (cls ? ' ' + cls : '');
      icon.setAttribute('aria-hidden', 'true');
      return icon;
    }
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', cls || 'am-glyph');
    if (markup) svg.innerHTML = markup;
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

// ---------- Mobile navigation: left browse drawer + right Guides panel -----
// Both panels are built at runtime from GUIDES_CATALOG / GUIDE_ICONS /
// CAT_ICONS so every new guide or category appears in both of them without
// editing 220 pages. Breakpoints live in shell.css: below 1100px the top bar
// hides, the burger opens the left panel and the Guides button opens the
// right panel. On guide pages the left panel is the existing chapter sidebar,
// enhanced with a mobile head, close button and quick links.
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  function iconSvg(markup, cls) {
    if (markup && markup.charAt(0) !== '<') {
      var icon = document.createElement('i');
      icon.className = markup + (cls ? ' ' + cls : '');
      icon.setAttribute('aria-hidden', 'true');
      return icon;
    }
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.9');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', cls || 'am-glyph');
    if (markup) svg.innerHTML = markup;
    return svg;
  }

  function guideGlyph(file) {
    var mark = GUIDE_ICONS[file];
    return mark ? iconSvg(mark, 'm-glyph am-glyph') : null;
  }

  function catGlyph(id) {
    var mark = CAT_ICONS[id];
    return mark ? iconSvg(mark, 'm-glyph am-glyph') : null;
  }

  var CLOSE_MARK = 'fa-solid fa-xmark';
  var QUICK = [
    { href: 'index.html', label: 'Home', icon: 'fa-solid fa-house' },
    { href: 'index.html#guides', label: 'All guides', icon: 'fa-solid fa-list' },
    { href: 'topics.html', label: 'Topics', icon: 'fa-solid fa-book-open' },
    { href: 'search.html', label: 'Search', icon: 'fa-solid fa-magnifying-glass' },
    { href: 'favorites.html', label: 'Saved', icon: 'fa-solid fa-star' }
  ];
  function guideTotal() {
    var n = 0;
    for (var i = 0; i < GUIDES_CATALOG.length; i++) n += GUIDES_CATALOG[i].guides.length;
    return n;
  }

  function currentCatId() {
    if (here.indexOf('cat-') === 0 && here.slice(-5) === '.html') return here.slice(4, -5);
    for (var g = 0; g < GUIDES_CATALOG.length; g++) {
      var group = GUIDES_CATALOG[g];
      for (var k = 0; k < group.guides.length; k++) {
        if (group.guides[k][0].toLowerCase() === here) return group.id;
      }
    }
    return '';
  }

  function buildBrowseBody(body, mode) {
    body.innerHTML = '';
    var curCat = currentCatId();
    var showCats = mode !== 'guides';
    var showGuides = mode !== 'browse';

    // quick links
    var quick = document.createElement('div');
    quick.className = 'mnav-quick';
    for (var q = 0; q < QUICK.length; q++) {
      var item = QUICK[q];
      var qa = document.createElement('a');
      qa.href = item.href;
      qa.appendChild(iconSvg(item.icon, 'm-glyph am-glyph'));
      var qs = document.createElement('span');
      qs.textContent = item.label;
      qa.appendChild(qs);
      quick.appendChild(qa);
    }
    body.appendChild(quick);

    // Left/browse drawer: links to the category pages.
    if (showCats) {
      var ch = document.createElement('p');
      ch.className = 'mnav-sec-h';
      ch.textContent = 'Category pages';
      body.appendChild(ch);
      var cats = document.createElement('div');
      cats.className = 'mnav-cats';
      for (var c = 0; c < GUIDES_CATALOG.length; c++) {
        var cg = GUIDES_CATALOG[c];
        var ca = document.createElement('a');
        ca.className = 'mnav-cat' + (curCat === cg.id ? ' cur' : '');
        ca.href = 'cat-' + cg.id + '.html';
        ca.setAttribute('data-cat', cg.id);
        ca.setAttribute('data-name', cg.name.toLowerCase());
        var cgicon = catGlyph(cg.id);
        if (cgicon) ca.appendChild(cgicon);
        var cspan = document.createElement('span');
        cspan.className = 'mnav-txt';
        cspan.textContent = cg.name;
        ca.appendChild(cspan);
        var cc = document.createElement('span');
        cc.className = 'mnav-count';
        cc.textContent = String(cg.guides.length);
        ca.appendChild(cc);
        cats.appendChild(ca);
      }
      body.appendChild(cats);
    }

    // Right Guides drawer: every category as an expandable group of guides.
    if (showGuides) {
      var gh = document.createElement('p');
      gh.className = 'mnav-sec-h';
      gh.textContent = 'All ' + guideTotal() + ' guides';
      body.appendChild(gh);

      var groupsWrap = document.createElement('div');
      groupsWrap.className = 'mnav-groups';
      for (var g = 0; g < GUIDES_CATALOG.length; g++) {
        var group = GUIDES_CATALOG[g];
        var det = document.createElement('details');
        det.className = 'mnav-group';
        det.setAttribute('data-cat', group.id);
        det.setAttribute('data-name', group.name.toLowerCase());
        var isCur = group.id === curCat;
        det.setAttribute('data-open', isCur ? '1' : '0');
        if (isCur) det.open = true;

        var sum = document.createElement('summary');
        sum.className = 'mnav-group-sum';
        var gicon = catGlyph(group.id);
        if (gicon) sum.appendChild(gicon);
        var gname = document.createElement('span');
        gname.className = 'mnav-txt';
        gname.textContent = group.name;
        sum.appendChild(gname);
        var gn = document.createElement('span');
        gn.className = 'mnav-group-n';
        gn.textContent = String(group.guides.length);
        sum.appendChild(gn);
        det.appendChild(sum);

        var list = document.createElement('div');
        list.className = 'mnav-list';
        for (var k = 0; k < group.guides.length; k++) {
          var gd = group.guides[k];
          var a = document.createElement('a');
          a.className = 'mnav-link' + (gd[0].toLowerCase() === here ? ' cur' : '');
          a.href = gd[0];
          a.setAttribute('data-file', gd[0]);
          a.setAttribute('data-cat', group.id);
          var gi = guideGlyph(gd[0]);
          if (gi) a.appendChild(gi);
          var at = document.createElement('span');
          at.className = 'mnav-txt';
          at.textContent = gd[1];
          a.appendChild(at);
          list.appendChild(a);
        }
        var catLink = document.createElement('a');
        catLink.className = 'mnav-link mnav-catpage';
        catLink.href = 'cat-' + group.id + '.html';
        catLink.appendChild(iconSvg('fa-solid fa-folder-open', 'm-glyph am-glyph'));
        var clt = document.createElement('span');
        clt.className = 'mnav-txt';
        clt.textContent = 'Open ' + group.name + ' category page';
        catLink.appendChild(clt);
        list.appendChild(catLink);
        det.appendChild(list);
        groupsWrap.appendChild(det);
      }
      body.appendChild(groupsWrap);
    }

    var empty = document.createElement('p');
    empty.className = 'mnav-empty';
    empty.textContent = 'No guides match that filter.';
    body.appendChild(empty);
  }
  function wireFilter(input, body) {
    if (!input || !body) return;
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      var groups = body.querySelectorAll('.mnav-group');
      var total = 0;
      for (var g = 0; g < groups.length; g++) {
        var det = groups[g];
        var catName = det.getAttribute('data-name') || '';
        var catMatch = q && catName.indexOf(q) !== -1;
        var links = det.querySelectorAll('.mnav-link[data-file]');
        var visible = 0;
        for (var k = 0; k < links.length; k++) {
          var a = links[k];
          var show = !q || catMatch || a.textContent.toLowerCase().indexOf(q) !== -1;
          a.style.display = show ? '' : 'none';
          if (show) visible++;
        }
        det.style.display = visible ? '' : 'none';
        det.open = q ? visible > 0 : det.getAttribute('data-open') === '1';
        total += visible;
      }
      var catItems = body.querySelectorAll('.mnav-cats .mnav-cat');
      var catMatches = 0;
      for (var c = 0; c < catItems.length; c++) {
        var item = catItems[c];
        var nm = item.getAttribute('data-name') || '';
        var showCat = !q || nm.indexOf(q) !== -1;
        item.style.display = showCat ? '' : 'none';
        if (showCat && q) catMatches++;
      }
      var quick = body.querySelector('.mnav-quick');
      if (quick) quick.style.display = q ? 'none' : '';
      var empty = body.querySelector('.mnav-empty');
      if (empty) empty.classList.toggle('on', !!q && total === 0 && catMatches === 0);
    });
  }

  function fillPanel(panel, opts) {
    panel.innerHTML = '';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', opts.label);
    panel.setAttribute('aria-hidden', 'true');

    var head = document.createElement('div');
    head.className = 'mnav-head';
    var title = document.createElement('div');
    title.className = 'mnav-title';
    title.appendChild(iconSvg(opts.icon, 'm-glyph am-glyph'));
    var tbox = document.createElement('span');
    tbox.className = 'mnav-title-txt';
    var strong = document.createElement('strong');
    strong.textContent = opts.title;
    var sub = document.createElement('span');
    sub.className = 'mnav-sub';
    sub.textContent = guideTotal() + ' guides \u00B7 ' + GUIDES_CATALOG.length + ' categories';
    tbox.appendChild(strong);
    tbox.appendChild(sub);
    title.appendChild(tbox);
    head.appendChild(title);
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn mnav-close';
    close.id = opts.closeId;
    close.setAttribute('aria-label', opts.closeLabel);
    close.appendChild(iconSvg(CLOSE_MARK, 'm-glyph am-glyph'));
    head.appendChild(close);
    panel.appendChild(head);

    var search = document.createElement('div');
    search.className = 'mnav-search';
    search.appendChild(iconSvg('fa-solid fa-magnifying-glass', 'm-glyph am-glyph'));
    var input = document.createElement('input');
    input.type = 'search';
    input.id = opts.filterId;
    input.placeholder = 'Filter guides\u2026';
    input.setAttribute('aria-label', 'Filter guides');
    input.setAttribute('autocomplete', 'off');
    search.appendChild(input);
    panel.appendChild(search);

    var body = document.createElement('div');
    body.className = 'mnav-body';
    body.id = opts.bodyId;
    panel.appendChild(body);
    buildBrowseBody(body, opts.mode || 'browse');
    wireFilter(input, body);
    return { close: close, body: body, input: input };
  }

  // ---------- Right panel: Guides -------------------------------------------
  var header = document.querySelector('header.top');
  var nav = document.getElementById('topnav');
  var offBtn = document.getElementById('navBtn');
  if (!offBtn) {
    offBtn = document.createElement('button');
    offBtn.id = 'navBtn';
    offBtn.className = 'btn nav-btn';
    offBtn.type = 'button';
    offBtn.setAttribute('aria-label', 'Open guides menu');
    offBtn.setAttribute('aria-expanded', 'false');
    offBtn.setAttribute('aria-controls', 'navCanvas');
    offBtn.innerHTML = '<i class="fa-solid fa-layer-group nav-btn-ic" aria-hidden="true"></i><span class="nav-btn-label">Guides</span>';
    if (nav && nav.parentNode) nav.parentNode.insertBefore(offBtn, nav.nextSibling);
    else if (header) header.appendChild(offBtn);
  }
  offBtn.setAttribute('aria-controls', 'navCanvas');
  offBtn.setAttribute('aria-expanded', 'false');

  var rightBackdrop = document.getElementById('navCanvasBackdrop');
  if (!rightBackdrop) {
    rightBackdrop = document.createElement('div');
    rightBackdrop.id = 'navCanvasBackdrop';
    rightBackdrop.className = 'mnav-backdrop';
    rightBackdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(rightBackdrop);
  }
  var canvas = document.getElementById('navCanvas');
  if (!canvas) {
    canvas = document.createElement('aside');
    canvas.id = 'navCanvas';
    canvas.className = 'mnav mnav-right';
    document.body.appendChild(canvas);
  } else {
    canvas.className = 'mnav mnav-right';
  }
  fillPanel(canvas, {
    label: 'Guides menu',
    mode: 'guides',
    title: 'Guides',
    icon: 'fa-solid fa-layer-group',
    closeId: 'navCanvasClose',
    closeLabel: 'Close guides menu',
    filterId: 'navCanvasFilter',
    bodyId: 'navCanvasBody'
  });

  // ---------- Left panel: Browse (hub, category, search pages) -------------
  var sidebar = document.getElementById('sidebar');
  var hasSidebar = !!sidebar;
  var leftPanel = null;
  if (!hasSidebar) {
    leftPanel = document.getElementById('drawer');
    if (!leftPanel) {
      leftPanel = document.createElement('aside');
      leftPanel.id = 'drawer';
      document.body.appendChild(leftPanel);
    }
    leftPanel.removeAttribute('hidden');
    leftPanel.className = 'mnav mnav-left';
    fillPanel(leftPanel, {
      label: 'Browse library',
      mode: 'browse',
      title: 'Browse',
      icon: 'fa-solid fa-compass',
      closeId: 'drawerClose',
      closeLabel: 'Close menu',
      filterId: 'drawerFilter',
      bodyId: 'drawerBody'
    });
  }
  var leftBackdrop = document.getElementById('drawerBackdrop');
  if (!leftBackdrop && !hasSidebar) {
    leftBackdrop = document.createElement('div');
    leftBackdrop.id = 'drawerBackdrop';
    leftBackdrop.className = 'mnav-backdrop';
    leftBackdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(leftBackdrop);
  }

  // ---------- Guide sidebar (left panel on guides and favorites) -----------
  var sideBackdrop = null;
  var sideClose = null;
  if (hasSidebar) {
    if (!sidebar.querySelector('.side-mobile')) {
      var sideMobile = document.createElement('div');
      sideMobile.className = 'side-mobile';
      var smHead = document.createElement('div');
      smHead.className = 'side-mobile-head';
      var smTitle = document.createElement('div');
      smTitle.className = 'side-mobile-title';
      var lp = document.querySelector('header.top .logo-page');
      var smName = document.createElement('strong');
      smName.textContent = (lp && lp.textContent.trim()) || 'Contents';
      var smSub = document.createElement('span');
      smSub.className = 'mnav-sub';
      smSub.textContent = 'Chapters and topics';
      smTitle.appendChild(smName);
      smTitle.appendChild(smSub);
      smHead.appendChild(smTitle);
      var smClose = document.createElement('button');
      smClose.type = 'button';
      smClose.className = 'btn mnav-close';
      smClose.id = 'sideClose';
      smClose.setAttribute('aria-label', 'Close chapter list');
      smClose.appendChild(iconSvg(CLOSE_MARK, 'm-glyph am-glyph'));
      smHead.appendChild(smClose);
      sideMobile.appendChild(smHead);

      var sideQuick = document.createElement('div');
      sideQuick.className = 'side-mobile-quick';
      var guideBtn = document.createElement('button');
      guideBtn.type = 'button';
      guideBtn.className = 'side-quick-btn';
      guideBtn.id = 'sideGuidesBtn';
      guideBtn.appendChild(iconSvg('fa-solid fa-list', 'm-glyph am-glyph'));
      var gbTxt = document.createElement('span');
      gbTxt.textContent = 'All guides';
      guideBtn.appendChild(gbTxt);
      sideQuick.appendChild(guideBtn);
      var sideLinks = [
        { href: 'index.html', label: 'Home', icon: 'fa-solid fa-house' },
        { href: 'topics.html', label: 'Topics', icon: 'fa-solid fa-book-open' },
        { href: 'search.html', label: 'Search', icon: 'fa-solid fa-magnifying-glass' },
        { href: 'favorites.html', label: 'Saved', icon: 'fa-solid fa-star' }
      ];
      for (var si = 0; si < sideLinks.length; si++) {
        var sa = document.createElement('a');
        sa.href = sideLinks[si].href;
        sa.appendChild(iconSvg(sideLinks[si].icon, 'm-glyph am-glyph'));
        var sl = document.createElement('span');
        sl.textContent = sideLinks[si].label;
        sa.appendChild(sl);
        sideQuick.appendChild(sa);
      }
      sideMobile.appendChild(sideQuick);

      var sideCats = document.createElement('details');
      sideCats.className = 'side-mobile-cats';
      var scSum = document.createElement('summary');
      scSum.className = 'side-mobile-cats-sum';
      scSum.appendChild(iconSvg('fa-solid fa-folder-tree', 'm-glyph am-glyph'));
      var scTxt = document.createElement('span');
      scTxt.textContent = 'Category pages';
      scSum.appendChild(scTxt);
      var scN = document.createElement('span');
      scN.className = 'mnav-count';
      scN.textContent = String(GUIDES_CATALOG.length);
      scSum.appendChild(scN);
      sideCats.appendChild(scSum);
      var scList = document.createElement('div');
      scList.className = 'side-mobile-cats-list';
      var curCatSide = currentCatId();
      for (var sci = 0; sci < GUIDES_CATALOG.length; sci++) {
        var scg = GUIDES_CATALOG[sci];
        var sca = document.createElement('a');
        sca.href = 'cat-' + scg.id + '.html';
        sca.className = 'side-mobile-cat-link' + (curCatSide === scg.id ? ' cur' : '');
        sca.setAttribute('data-cat', scg.id);
        var sci2 = catGlyph(scg.id);
        if (sci2) sca.appendChild(sci2);
        var sct = document.createElement('span');
        sct.textContent = scg.name;
        sca.appendChild(sct);
        scList.appendChild(sca);
      }
      sideCats.appendChild(scList);
      sideMobile.appendChild(sideCats);
      sidebar.insertBefore(sideMobile, sidebar.firstChild);
      sideClose = smClose;
    } else {
      sideClose = sidebar.querySelector('#sideClose');
    }
    sideBackdrop = document.getElementById('sideBackdrop');
    if (!sideBackdrop) {
      sideBackdrop = document.createElement('div');
      sideBackdrop.id = 'sideBackdrop';
      sideBackdrop.className = 'mnav-backdrop side-backdrop';
      sideBackdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(sideBackdrop);
    }
  }

  var burger = document.getElementById('burger');
  if (burger) {
    burger.setAttribute('aria-controls', hasSidebar ? 'sidebar' : 'drawer');
    burger.setAttribute('aria-expanded', 'false');
  }

  // ---------- Open / close state -------------------------------------------
  function isRightOpen() { return canvas.classList.contains('open'); }
  function isLeftOpen() { return leftPanel && leftPanel.classList.contains('open'); }
  function isSideOpen() { return hasSidebar && document.body.classList.contains('menu-open'); }

  function closeRight(restore) {
    if (!isRightOpen()) return;
    canvas.classList.remove('open');
    canvas.setAttribute('aria-hidden', 'true');
    rightBackdrop.classList.remove('open');
    document.body.classList.remove('nav-canvas-open');
    offBtn.setAttribute('aria-expanded', 'false');
    if (restore !== false && offBtn.offsetParent !== null) offBtn.focus();
  }
  function openRight() {
    closeLeft(false);
    closeSide(false);
    canvas.classList.add('open');
    canvas.setAttribute('aria-hidden', 'false');
    rightBackdrop.classList.add('open');
    document.body.classList.add('nav-canvas-open');
    offBtn.setAttribute('aria-expanded', 'true');
    var cb = document.getElementById('navCanvasClose');
    if (cb) cb.focus();
  }
  function closeLeft(restore) {
    if (!leftPanel || !isLeftOpen()) return;
    leftPanel.classList.remove('open');
    leftPanel.setAttribute('aria-hidden', 'true');
    if (leftBackdrop) leftBackdrop.classList.remove('open');
    document.body.classList.remove('drawer-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    if (restore !== false && burger && burger.offsetParent !== null) burger.focus();
  }
  function openLeft() {
    if (!leftPanel) return;
    closeRight(false);
    closeSide(false);
    leftPanel.classList.add('open');
    leftPanel.setAttribute('aria-hidden', 'false');
    if (leftBackdrop) leftBackdrop.classList.add('open');
    document.body.classList.add('drawer-open');
    if (burger) burger.setAttribute('aria-expanded', 'true');
    var cb = document.getElementById('drawerClose');
    if (cb) cb.focus();
  }
  function closeSide(restore) {
    if (!isSideOpen()) return;
    document.body.classList.remove('menu-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    if (restore !== false && burger && burger.offsetParent !== null) burger.focus();
  }
  function openSide() {
    closeRight(false);
    closeLeft(false);
    document.body.classList.add('menu-open');
    if (burger) burger.setAttribute('aria-expanded', 'true');
    if (sideClose) sideClose.focus();
  }

  if (burger) {
    burger.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (hasSidebar) {
        if (isSideOpen()) closeSide(); else openSide();
      } else {
        if (isLeftOpen()) closeLeft(); else openLeft();
      }
    });
  }
  offBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (isRightOpen()) closeRight(); else openRight();
  });
  if (rightBackdrop) rightBackdrop.addEventListener('click', function () { closeRight(); });
  if (leftBackdrop) leftBackdrop.addEventListener('click', function () { closeLeft(); });
  if (sideBackdrop) sideBackdrop.addEventListener('click', function () { closeSide(); });
  var rightClose = document.getElementById('navCanvasClose');
  if (rightClose) rightClose.addEventListener('click', function () { closeRight(); });
  var leftClose = document.getElementById('drawerClose');
  if (leftClose) leftClose.addEventListener('click', function () { closeLeft(); });
  if (sideClose) sideClose.addEventListener('click', function () { closeSide(); });
  var sideGuides = document.getElementById('sideGuidesBtn');
  if (sideGuides) sideGuides.addEventListener('click', function () { openRight(); });

  function wirePanel(panel, closeFn) {
    if (!panel) return;
    panel.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (a) closeFn(false);
    });
  }
  wirePanel(canvas, closeRight);
  wirePanel(leftPanel, closeLeft);
  if (hasSidebar) {
    sidebar.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (a && a.getAttribute('href') && a.getAttribute('href').charAt(0) === '#') closeSide(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (isRightOpen()) closeRight();
    else if (isLeftOpen()) closeLeft();
    else if (isSideOpen()) closeSide();
  });
  document.addEventListener('click', function (e) {
    var fromBotnav = e.target.closest ? e.target.closest('.botnav-c') : null;
    if (fromBotnav) return;
    if (isSideOpen() && sidebar && !sidebar.contains(e.target) && !(burger && burger.contains(e.target))) closeSide();
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1100) {
      closeRight(false);
      closeLeft(false);
      closeSide(false);
    }
  });

  // ---------- Category icons in the header menus ----------------------------
  document.querySelectorAll('.topnav .tn-cat-link[data-cat]').forEach(function (a) {
    if (a.querySelector('.am-glyph')) return;
    var svg = catGlyph(a.getAttribute('data-cat'));
    if (!svg) return;
    svg.classList.add('am-glyph');
    a.insertBefore(svg, a.firstChild);
  });
  document.querySelectorAll('.topnav .tn-col-h[data-cat]').forEach(function (h) {
    if (h.querySelector('.am-glyph')) return;
    var svg = catGlyph(h.getAttribute('data-cat'));
    if (!svg) return;
    svg.classList.add('am-glyph');
    var txt = document.createElement('span');
    txt.textContent = h.textContent.trim();
    h.textContent = '';
    h.appendChild(svg);
    h.appendChild(txt);
  });

  // Hydrate any mobile guide links that were built before this block ran.
  document.querySelectorAll('.mnav-link[data-file], .nav-cg-link[data-file]').forEach(function (a) {
    if (a.querySelector('.am-glyph')) return;
    var svg = guideGlyph(a.getAttribute('data-file'));
    if (!svg) return;
    svg.classList.add('am-glyph');
    a.insertBefore(svg, a.firstChild);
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

  // Sidebar drawer open/close is handled by the shared mobile navigation module.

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
      var b = document.getElementById('burger');
      if (b) b.click();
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
