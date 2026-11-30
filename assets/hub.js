/* ==========================================================================
   Amin360iT | Hub behaviour (index.html, topics.html, and only those)
   Theme icon re-sync, the mobile drawer, category-filter chips and the
   popular-stack chips (one filter, two labels), category pills, the header +
   hero search boxes, and #cat- deep links.

   The shared top-bar GUIDES menu is built by shell.js (it runs on every page);
   nothing in this file duplicates it.
   ========================================================================== */

(function () {
  'use strict';

  /* Theme icons and labels are kept in step by shell.js's syncChrome(), which
     runs on every page. Nothing to do here. */

  /* ---------- Mobile drawer ---------- */
  var burger = document.getElementById('burger');
  var drawer = document.getElementById('drawer');
  if (burger && drawer) {
    var setDrawer = function (open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) drawer.removeAttribute('hidden'); else drawer.setAttribute('hidden', '');
      document.body.classList.toggle('drawer-open', open);
    };
    burger.addEventListener('click', function () {
      setDrawer(drawer.hasAttribute('hidden'));
    });
    drawer.addEventListener('click', function (e) {
      /* a category button activates the matching filter, so the drawer and the
         filter controls can never disagree about what is showing */
      var jump = e.target.closest('[data-jump-cat]');
      if (jump) {
        var key = jump.getAttribute('data-jump-cat');
        setDrawer(false);
        var chip = document.querySelector('.am-chip[data-filter="' + key + '"]');
        var pill = document.querySelector('.am-pill[data-cat="' + key + '"]');
        if (chip) chip.click();
        else if (pill) pill.click();
        var section = document.getElementById('guides');
        if (section) {
          var headerEl = document.getElementById('top');
          var bar = headerEl ? headerEl.getBoundingClientRect().height : 0;
          var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
          window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top - bar - 12, behavior: reduced ? 'auto' : 'smooth' });
        }
        return;
      }
      if (e.target.closest('a')) setDrawer(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hasAttribute('hidden')) { setDrawer(false); burger.focus(); }
    });
    /* a resize past the breakpoint must not leave the page scroll-locked */
    window.addEventListener('resize', function () {
      if (window.innerWidth > 760 && !drawer.hasAttribute('hidden')) setDrawer(false);
    });
  }

  /* ---------- Guide grid: category and stack chips + search (index.html) ---------- */
  var chips = document.querySelectorAll('.am-chip');
  var cards = document.querySelectorAll('.am-card');
  var bands = document.querySelectorAll('.am-band[data-cat]');
  var search = document.getElementById('hubSearch');
  var resultCount = document.getElementById('resultCount');
  var emptyState = document.getElementById('emptyState');
  var emptyTerm = document.getElementById('emptyTerm');
  var currentCat = 'all';
  var currentStack = null;

  /* Popular stacks: the guides that make up each one, in reading order. The
     keys match the data-stack attributes in index.html. A stack and a
     category are the same filter wearing two labels - one list of cards, one
     render pass - so choosing a stack cannot leave the two controls
     disagreeing about what is on screen. */
  var STACKS = {
    mern: ['javascript.html', 'html.html', 'css.html', 'react.html', 'nodejs.html', 'mongodb.html', 'api-design.html', 'cicd.html'],
    mevn: ['javascript.html', 'html.html', 'css.html', 'vuejs.html', 'nodejs.html', 'mongodb.html', 'api-design.html'],
    pern: ['javascript.html', 'html.html', 'css.html', 'react.html', 'nodejs.html', 'postgresql.html', 'typescript.html', 'api-design.html'],
    lamp: ['linux-shell.html', 'servers.html', 'mysql.html', 'php.html', 'php-oop-mysql.html', 'wordpress.html', 'cpanel.html'],
    tall: ['php.html', 'laravel.html', 'laravel-blade.html', 'laravel-vue.html', 'alpinejs.html'],
    jamstack: ['html.html', 'css.html', 'javascript.html', 'git-github.html', 'netlify.html', 'vercel.html', 'api-design.html'],
    dotnet: ['csharp.html', 'aspnet-core.html', 'aspnet-core-advanced.html', 'dotnet-vue.html', 'blazor.html', 'winforms-wpf.html', 'vuejs.html'],
    nextjs: ['nextjs.html', 'react.html', 'typescript.html', 'javascript.html', 'api-design.html', 'vercel.html'],
    nuxtjs: ['nuxtjs.html', 'vuejs.html', 'typescript.html', 'javascript.html', 'api-design.html'],
    sveltekit: ['svelte.html', 'sveltekit.html', 'typescript.html', 'javascript.html', 'api-design.html'],
    'laravel-vue': ['laravel.html', 'laravel-vue.html', 'laravel-blade.html', 'vuejs.html', 'php.html', 'mysql.html'],
    spring: ['java.html', 'spring-boot.html', 'postgresql.html', 'api-design.html', 'docker-compose.html'],
    flutter: ['dart.html', 'flutter.html', 'react-native.html', 'capacitor.html', 'api-design.html'],
    rust: ['rust-programming.html', 'axum.html', 'actix-web.html', 'rocket.html', 'warp.html', 'salvo.html', 'c-programming.html', 'api-design.html', 'docker-compose.html'],
    platform: ['docker.html', 'vm.html', 'kubernetes.html', 'terraform.html', 'nginx-haproxy.html', 'observability.html'],
    messaging: ['kafka.html', 'rabbitmq.html', 'redis.html', 'memcached.html', 'elasticsearch.html'],
    python: ['python.html', 'python-advanced.html', 'django.html', 'ai-tools.html', 'excel.html'],
    modernjs: ['javascript.html', 'typescript.html', 'nodejs.html', 'nodejs-advanced.html', 'react.html', 'react-advanced.html', 'angular.html', 'angularjs.html', 'electron-js.html', 'ejs.html', 'ejs-express.html', 'adonisjs.html'],
    gostack: ['go-programming.html', 'go-advanced.html', 'go-frameworks.html', 'kotlin.html'],
    scale: ['system-design.html', 'system-design-scale.html', 'database.html', 'db-design.html', 'database-design-relational.html', 'identity-security.html']
  };

  if (chips.length || cards.length) {
    function renderGuides() {
      if (!cards.length) return;
      var q = (search ? search.value : '').trim().toLowerCase();
      var stackSet = currentStack ? (STACKS[currentStack] || []) : null;
      var count = 0;
      cards.forEach(function (card) {
        var catMatch = currentCat === 'all' || card.getAttribute('data-cat') === currentCat;
        var stackMatch = !stackSet || stackSet.indexOf(card.getAttribute('data-file')) !== -1;
        var qMatch = !q || card.textContent.toLowerCase().indexOf(q) !== -1;
        var visible = catMatch && stackMatch && qMatch;
        card.classList.toggle('hide', !visible);
        if (visible) count++;
      });
      bands.forEach(function (band) {
        /* A band is shown when one of its own cards survived the filters. The
           cards live inside their band, so hiding every band hid the results
           too: the stack chips used to blank the page. */
        var any = band.querySelector('.am-card:not(.hide)');
        band.style.display = any ? '' : 'none';
      });
      if (resultCount) resultCount.textContent = count + ' guide' + (count === 1 ? '' : 's');
      if (emptyState) {
        /* Only ever shown when a filter is active and nothing matched. With no
           filter there is always something to match, so the empty message is
           never true at rest - it shipped visible on first load. */
        var filtered = q || currentStack || currentCat !== 'all';
        var show = count === 0 && !!filtered;
        emptyState.hidden = !show;
        if (show && emptyTerm) {
          var chip = document.querySelector('.am-chip.on');
          emptyTerm.textContent = q || (chip ? chip.textContent.trim() : '');
        }
      }
    }
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var stack = chip.getAttribute('data-stack');
        if (stack) {
          /* a second click on the pressed chip clears the filter */
          var off = currentStack === stack;
          currentStack = off ? null : stack;
          currentCat = 'all';
          chips.forEach(function (c) {
            var on = !off && c === chip;
            c.classList.toggle('on', on);
            c.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          if (off) {
            var all = document.querySelector('.am-chip[data-filter="all"]');
            if (all) { all.classList.add('on'); all.setAttribute('aria-pressed', 'true'); }
          }
        } else {
          currentStack = null;
          currentCat = chip.getAttribute('data-filter');
          chips.forEach(function (c) {
            var on = c === chip;
            c.classList.toggle('on', on);
            c.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        }
        renderGuides();
      });
    });
    if (search) search.addEventListener('input', renderGuides);
  }

  /* ---------- Topic index: category pills + topic search (topics.html) ---------- */
  var pills = document.querySelectorAll('.am-pill');
  var tgs = document.querySelectorAll('.am-tg');
  var topicSearch = document.getElementById('topicSearch');
  var topicCount = document.getElementById('topicCount');
  var topicEmpty = document.getElementById('topicEmpty');
  var topicTerm = document.getElementById('topicTerm');
  var pillCat = 'all';

  if (tgs.length) {
    function pruneEmptyUls(ul) {
      var visible = Array.prototype.some.call(ul.children, function (li) { return li.style.display !== 'none'; });
      ul.style.display = visible ? '' : 'none';
    }
    function renderTopics() {
      var q = (topicSearch ? topicSearch.value : '').trim().toLowerCase();
      var count = 0;
      var matches = 0;
      tgs.forEach(function (tg) {
        var catMatch = pillCat === 'all' || tg.getAttribute('data-cat') === pillCat;
        var links = tg.querySelectorAll('a');
        var any = false;
        links.forEach(function (a) {
          var m = (!q || a.textContent.toLowerCase().indexOf(q) !== -1) && catMatch;
          a.parentNode.style.display = m ? '' : 'none';
          if (m) { any = true; matches++; }
        });
        var uls = tg.querySelectorAll('ul');
        for (var i = uls.length - 1; i >= 0; i--) pruneEmptyUls(uls[i]);
        var show = catMatch && (any || !q);
        tg.classList.toggle('hide', !show);
        if (show) count++;
      });
      if (topicEmpty) {
        /* Same rule as the guide grid: only a filter that matched nothing can
           make this true, so it is hidden at rest. */
        var show = matches === 0 && (!!q || pillCat !== 'all');
        topicEmpty.hidden = !show;
        if (show && topicTerm) {
          var pill = document.querySelector('.am-pill.on');
          topicTerm.textContent = q || (pill ? pill.textContent.trim() : '');
        }
      }
      if (topicCount) {
        topicCount.textContent = q
          ? count + ' matching topic group' + (count === 1 ? '' : 's')
          : (pillCat === 'all' ? 'All' : '') + ' ' + count + ' guide' + (count === 1 ? '' : 's');
      }
    }
    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        pillCat = pill.getAttribute('data-cat');
        pills.forEach(function (p) {
          var on = p === pill;
          p.classList.toggle('on', on);
          p.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderTopics();
      });
    });
    if (topicSearch) topicSearch.addEventListener('input', renderTopics);
  }

  /* ---------- #cat- deep links: a filter carried in the URL ---------- */
  function applyHash() {
    var h = location.hash;
    if (!h || h.indexOf('#cat-') !== 0) return;
    var key = h.slice(5);
    var chip = document.querySelector('.am-chip[data-filter="' + key + '"]');
    var pill = document.querySelector('.am-pill[data-cat="' + key + '"]');
    if (chip) chip.click();
    else if (pill) {
      pillCat = key;
      pills.forEach(function (p) {
        var on = p === pill;
        p.classList.toggle('on', on);
        p.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      renderTopics();
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyHash);
  } else {
    applyHash();
  }
  window.addEventListener('hashchange', applyHash);

  /* ---------- Smooth in-page links, without hijacking modified clicks ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var top = target.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
  });
})();
