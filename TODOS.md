# TODOS — master task tracker

> **This file is the source of truth for all work in this repo.**
> AGENTS.md holds the *invariants* (how the library must be built); this file
> holds *what is being built right now*. Every agent reads this first, moves
> its task while working, and closes it with a date when verified.
> Structure: **DONE** (dated) → **ONGOING** (in flight, with owner) →
> **PENDING** (queued, with its blocker). Nested items are sub-steps of their
> parent task.

---

## ✅ DONE

- [x] **2026-12-31 - Progress docs, sitemap and SEO files synced to current library (completed 2026-12-31)**
  - [x] `AGENTS.md`: added a current-progress summary for AI agents, added the offline Font Awesome row to the architecture table, fixed the stale skip-target count, and registered `build/tmp/test-mobile-fa.js` in the local checks table.
  - [x] `sitemap.xml`: refreshed all 220 `<lastmod>` dates to 2026-12-31; `agent_scripts/fix-sitemap.js` now defaults new URLs to 2026-12-31.
  - [x] `manifest.json`: updated the description from 159 to 204 offline developer guides.
  - [x] `llms.txt` regenerated from the catalog; `searchindex.json` verified at 218 entries (204 guides + 14 category pages); `index.html` verified to link all 204 guides and all 14 category pages (0 missing).
  - [x] Fixed 8 meta descriptions outside the 148–156 character range (`aws`, `cat-architecture`, `cat-wordpress`, `cisco`, `network-security`, `pytorch`, `routing-switching`, `w3-css`) across `description`, `og:description` and `twitter:description`.
  - [x] Ran `seo-audit.js` (0 problems), `seocover.js` (220/220 pages in sitemap, 0 missing/extra), `check-seo.js` (222 pages, 0 problems), and `check-links.js` (50,977 links, 0 broken).

- [x] **2026-12-31 - Offline Font Awesome icons, smaller icon sizing, and separated left/right mobile navs (completed 2026-12-31)**
  - [x] Downloaded Font Awesome Free 6.7.2 webfonts and CSS into `assets/fontawesome/` and linked them offline via `@import` at the top of `assets/shell.css`; no CDN.
  - [x] Replaced the old hand-drawn SVG path map with accurate Font Awesome class maps for all 204 guides and 14 categories (`GUIDE_ICONS` / `CAT_ICONS`), covering brands (WordPress, Laravel, Python, Docker, AWS, etc.) and distinct topic icons instead of duplicated cube/card glyphs.
  - [x] Fixed mega-menu category-name icons: the old hydration code overwrote their FA class with `am-glyph` only; now `classList.add('am-glyph')` preserves it. All icons use `width/height:1em` so no icon exceeds its title/category text; card plates are 36px with a 15px glyph matching the 15px title.
  - [x] Replaced the glitched header Guides button SVG with a clean `fa-solid fa-layer-group` icon (`.nav-btn-ic`), verified inside the button at all widths.
  - [x] Split the two mobile navs: left = Browse drawer with quick links + 14 category page links on hubs/category/search, and an expandable Category pages block above the chapter TOC on guide pages; right Guides panel = "All 204 guides" with 14 expandable category groups, every guide link and an Open category page link, plus filter. No duplicate guide list in the left drawer and no duplicate category list in the right panel.
  - [x] Verified in headless Chrome across index, cat-networking, cat-web-basics, topics, numpy, search and favorites at 320–1440px: FA webfont loads offline, 204/204 guide icons and 14/14 category icons render, all icons ≤ title size, header button icon inside bounds, no horizontal overflow, filters and expandable groups work, Escape/backdrop/close/resize close panels, and all 204 guide + 14 category links resolve. New test: `build/tmp/test-mobile-fa.js` -> ALL CHECKS PASSED.

- [x] **2026-12-31 - Mobile left/right navigation rebuilt with icons and full guide catalog (completed 2026-12-31)**
  - [x] `assets/shell.js`: new shared mobile navigation module builds both panels at runtime from `GUIDES_CATALOG` / `GUIDE_ICONS` / `CAT_ICONS`. The left panel is the Browse drawer on index/category/search pages and the enhanced chapter sidebar on guides/favorites. The right panel is the Guides panel with a live filter, quick links, 14 category links and all 204 guide links with icons; each category link also opens its category page. Escape, close buttons, backdrops, link clicks and resize to desktop all close the open panel cleanly.
  - [x] Removed the old hub drawer handler from `assets/hub.js` and the old guide-burger toggle from `assets/shell.js`. Bottom-nav Contents now clicks the burger so one handler owns open/close state, `aria-expanded` and scroll lock.
  - [x] Added the 14 missing Networking guide icons and 2 missing category icons (`web-basics`, `networking`); all 204 cards on index and category pages now show marks. Category dropdown links and mega-menu column headings also carry category icons.
  - [x] `assets/shell.css`: new `.mnav` left/right panel styles, `side-mobile` guide sidebar head + quick links, 44px targets, safe-area padding, token-only colours and scrollbar coverage for `.mnav-body`. Breakpoints aligned: top bar, burger, Guides button and guide sidebar switch together at 1100px.
  - [x] Verified in headless Chrome across index, category, guide, search and favorites pages at 320, 360, 390, 414, 540, 768, 900, 1024, 1100, 1101, 1280 and 1440px: no horizontal overflow or header clipping, panels fit the viewport, open/close/Escape/backdrop/resize work, 204/204 guide icons and 14/14 category icons appear in both panels, filters work, and all cards show icons. Existing checks pass (`run-all-guides` 204/204, `check-links` 0 broken, `audit-a11y`, `audit-quotes`, `audit-chtoc`, `check-modes4`, `check-css3`, `verify-favorites`, `test-catmenu-pages`, `test-index-chips`, `test-mode-sync`, `test-mode-all`).

- [x] **2026-12-31 - Colour-mode picker sync after theme changes (completed 2026-12-31)**
  - [x] `assets/shell.js`: restored mode UI sync in `syncChrome()` — the header label and swatch now follow the chosen mode (`modeDef` + `currentMode`), the mode button gets both title and aria-label, and every `#modePop` row gets `aria-checked` plus the `.on` class so the active palette is marked with a checkmark and keyboard focus lands on it.
  - [x] Mode row creation sets `aria-checked="false"` and uses `✓` for the active tick; swatch uses the mode identity colour across light and dark themes.
  - [x] Verified in headless Chrome across all 10 modes and both themes: `label`, `swatch`, `data-mode`, `.on`, `aria-checked` and popover text contrast stay correct after theme toggles; `node --check assets/shell.js` OK; `check-modes4.js` clean.

- [x] **2026-12-31 - Sixteen new foundation/data guides, 14 category pages, header mega menus (completed 2026-12-31)**
  - [x] Added 16 root-level guides at full depth (20 chapters / 120 topics / 200 code samples each): aws, cybersecurity, data-science, dsa, gen-ai, google-sheets, intro-to-html-css, intro-to-programming, numpy, pandas, power-bi, pytorch, sass, scipy, swift, w3-css.
  - [x] Built the generator pipeline in `build/newguides/`: `xx-roster.js`, `xx-blueprints.js`, `xx-packs.js`, `xx-compose.js`, `xx-build-all.js`, `xx-scaffold-all.js`, `xx-wire-shell.js` and `xx-wire-hubs.js`; catalog + icons wired in `assets/shell.js`, guides linked from `index.html`, `topics.html`, `searchindex.json`, `sitemap.xml`, `llms.txt` and `manifest.json`.
  - [x] Regenerated the 14 category pages `cat-<id>.html` from the catalog (full hub header/footer, skip link, `main#content`, guide cards); index tiles, category sections, hero stats and JSON-LD ItemList now carry all 204 guides and 14 categories.
  - [x] Header navigation: `assets/shell.js` builds the Guides mega menu (204 guide links in 14 category columns, filter box) plus a Categories dropdown (14 top-level category pages with counts), inserted before `.spacer` on every page; `assets/shell.css` carries the panel styles and z-index above the sticky header. Mobile off-canvas carries the same categories and links.
  - [x] Synced every aggregate count in `index.html` via `agent_scripts/fix-index-counts.js` (cat pages excluded from guide counts, category chips rebuilt from the catalog, footer, features copy, pillars, head descriptions, JSON-LD counts). `build/tmp/make-index.js` now excludes `cat-*.html` from the File Index.
  - [x] Verified: `run-all-guides.js` 204/204 OK; `check-codeesc.js --all` 35,352 blocks, 0 raw-tag / 0 error double-escapes; `check-links.js` 50,977 links, 0 broken; `audit-chtoc` / `audit-a11y` / `audit-quotes` / `check-modes4` / `contrast` / `audit-bands` / `verify-wiring` / `seo-audit` / `ldcheck` / `seocover` / `seo-score` (220/220 pages at 100) all clean. Headless Chrome checked the Categories dropdown on `index.html`, `cat-networking.html` and `numpy.html` (open, 14 links, z-index 70 above header).
  - [x] Library totals: **204 guides + 14 category pages + 2 hubs (220 pages), 3,686 chapters, 22,022 topics, 35,352 code samples, ~76 MB**. AGENTS.md counts and File Index regenerated.


- [x] **2026-12-31 - Networking guides + category pages (completed 2026-12-31)**
  - [x] Added 14 new root-level networking guides at full depth (20 chapters / 120 topics / 200 code samples each): networking-basics, ccna, ccnp, cisco, mikrotik, enterprise-network-building, cisco-packet-tracer, network-cabling, routing-switching, wireless-networking, network-security, wan-sdwan, data-center-networking, network-operations.
  - [x] Expanded existing `network-design.html` (+2 chapters, now 21/90/47) and `tech-networking.html` (+2 chapters, now 23/114/68) with relevant networking topics; recategorized both from DevOps to Networking in catalog/meta/breadcrumbs.
  - [x] Added root-level category pages for all 14 categories as `cat-<id>.html` (name-based, no collisions with existing guide filenames) with category cards/links; index category tiles now navigate to category pages and index includes Networking section/cards.
  - [x] Wired catalog/metadata/index/topics/searchindex/sitemap/llms; excluded cat pages from guide validators/searchindex/topics. Checks: `run-all-guides` 188/188 OK, `check-codeesc --all` 0 raw/0 error (25 warnings), `check-links` 48726/0 broken.

- [x] **2026-12-21 - On-page SEO completed and scored (completed 2026-12-21)**
  - [x] `search.html` / `favorites.html`: `noindex, follow` — they are app pages excluded from the sitemap and were indexable thin content.
  - [x] 70 guides: empty `TechArticle.hasPart` rebuilt from their own `h2` chapters (996 entries) by `build/tmp/fix-haspart.js`, guarded on graph shape, existing entries and byte growth.
  - [x] `build/tmp/seo-score.js`: explicit weighted scorecard (crawl/index, head, social, structure, structured data, performance, AI readiness) over 162 content pages.
  - [x] Score: **100.0/100 (A+), 162/162 pages at 100**; `ldcheck` 0 problems; `seo-audit` 0 problems; `run-all-guides` 160/160.

- [x] **2026-12-20 - Library-wide SEO and AI-crawler pass (completed 2026-12-20)**
  - [x] Ran the existing full-library auditors: `seo-audit.js` 162 pages, **0 problems**; `ldcheck.js` **0 JSON-LD problems**; `seocover.js` sitemap 162/162, robots references the sitemap.
  - [x] Added `llms.txt` (160 guides, 162 links, 30.6 KB) generated from the catalog by `build/tmp/make-llms.js`, so the AI-crawler map cannot drift from the site.
  - [x] `robots.txt`: explicit `Allow: /` groups for GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, PerplexityBot, Google-Extended, Applebot-Extended and CCBot, plus an `llms.txt` pointer.
  - [x] `AGENTS.md` SEO notes refreshed (`llms.txt`, 162 sitemap URLs); off-page note now states the AI-crawler limit explicitly.

- [x] **2026-12-20 - System Design Mastery guide from the 21-day curriculum PDF (completed 2026-12-20)**
  - [x] Outlined the source into 25 chapters (21 days + orientation + 3 appendices), 177 nested `h3` topics and 266 code samples.
  - [x] Authored nine fragments in `build/newguides/ssd-0*.html`, assembled by `build/tmp/ssd-assemble.js` (asserts chapter order, id uniqueness, h4 coverage and codeWrap balance).
  - [x] `agent_scripts/finalize-guide.js --fragment build/newguides/ssd.main.html --write` built the SEO head, sidebar, 25 `ch-toc` blocks and the band: **25 chapters &middot; 202 topics &middot; 266 code samples**.
  - [x] Wired `system-design-mastery.html` into `assets/shell.js` (catalog + icon), `index.html` card, `topics.html` tree, `sitemap.xml` and `searchindex.json`; every count resynced from disk by `build-topics.js` / `fix-index-counts.js` (160 guides, 2,802 chapters, 16,718 topics, 26,512 code samples, 59.9 MB).
  - [x] `AGENTS.md` File Index regenerated from disk; present-tense library totals updated to 162 pages / 160 guides.
  - [x] Verified: `check-guide.js` OK &middot; 160/160 `run-all-guides.js` &middot; `audit-chtoc` 0 &middot; `audit-a11y` all OK &middot; `check-links` 44,443 links, 0 broken &middot; `check-modes4` 0 &middot; `audit-quotes` 0 &middot; `check-codeesc` 266 blocks, 0 defects &middot; `verify-wiring` all five surfaces.

- [x] **2026-12-19 - Saved pages drawer for favorites (completed 2026-12-19)**
  - [x] `assets/shell.js`: the header star (`#favBtn`) now opens a right-side Saved drawer (`#favDrawer` + scrim) built by the shell on every page. The drawer carries the save/remove toggle for the section under the header (`#favToggle`), the saved links as a compact one-line list (icon remove, count, Clear all), and `favorites.html` keeps its full list from the same `amin360it-favs` key. The star exposes `aria-haspopup="dialog"` / `aria-expanded` and `data-saved` for its filled state; Escape, the scrim, the close button and a link click all dismiss it, with focus returned to the star.
  - [x] `assets/shell.css`: drawer, scrim, toggle and compact-row styles, all from tokens, 44px remove targets, and `.fav-drawer-list` added to both scrollbar engine groups.
  - [x] `favorites.html`: prose updated to describe the drawer; the band's topic count corrected from 6 to 8 (2 chapters + 6 subsections), and `agent_scripts/check-guide.js` now accepts the singular "1 code sample".
  - [x] Verified: `node --check assets/shell.js`; `build/tmp/verify-favorites.js` and `build/tmp/test-favorites-runtime.js` updated to the drawer contract and both pass (open/close, toggle save/remove, section targeting, compact rows, row remove, clear all, empty state); `check-guide.js favorites.html` OK; `audit-a11y.js`, `audit-chtoc.js`, `check-modes4.js` clean; `check-links.js` 44,439 links / 0 broken; `check-css3.js` only the four wordmark exemptions; headless Chrome at 1440 and 390 px: drawer opens (380x900 desktop), rows ~49px, toggle saves and removes, Escape returns focus to the star.

- [x] **2026-12-19 - Index WordPress cards, hero/stats and header mega menu (completed 2026-12-19)**
  - [x] `index.html`: added the four WooCommerce guides to `#cat-wordpress`, removed the duplicate WooCommerce cards from Payments, refreshed band copy/tile/chips (WordPress 7, Payments 27, All 159), JSON-LD items, hero eyebrow/headline/subtext and the four wide stats (dropped `0 dependencies`); `topics.html` WooCommerce groups recategorized to `wordpress`.
  - [x] Rebuilt `GUIDES_CATALOG` in `assets/shell.js` from the 159 index cards: 12 categories in index order, 159 unique guide links, no holes (the old catalog held 147 guides, 6 empty slots and was missing 12 guides) and titles matching the hub.
  - [x] Header mega menu: one `Guides` trigger builds a wide fixed four-column panel (category headings + every guide link, filter box, "All guides and topics" link) with hover/click/Escape/focus-out handling; the categories flow in balanced CSS columns (`columns:4`, `break-inside:avoid`) rather than a grid, whose row heights left large blank gaps beside short categories; mobile (`<=1100px`) hides the bar and adds a right-side off-canvas (`#navBtn`, `#navCanvas`, backdrop, category accordions, close-on-link, focus handling, icon-only trigger under 560px).
  - [x] Aligned the chapter-Contents node dot with the spine: `.ch-toc-list a::before` is `left:18px` with an explicit `box-sizing:border-box` (the global `*` reset does not match pseudo-elements, so without it the 9px node plus border measured 13px and sat 2px right of the spine), and the mobile override is `left:12.5px` against the `left:16px` spine. Measured dot-centre minus spine-centre = 0 at 1440, 768 and 390 px.
  - [x] Fixed mobile header overflow exposed by the new menu button: the `<=520px` mode rule now targets `#modeBtn` so it beats `header.top .btn` and hides the "Amin360iT" label, and `<=400px` compacts the logo/control padding. The hub was 469px wide on a 390px viewport; now 0 overflowing elements at 390px and 360px.
  - [x] Verified: `node --check` on `assets/shell.js` and `assets/hub.js`; catalog 159 unique in index order; `agent_scripts/check-guide.js wordpress.html`; `check-modes4.js` (20 palettes); `audit-a11y.js`; `audit-chtoc.js` 0 problems; `check-links.js` 44,439 links / 0 broken; CSS braces balanced; `check-css3.js` only the four wordmark exemptions.
  - [x] Headless Chrome smoke test (scripts in `build/tmp/`): desktop mega panel opens at 1180x702 with 12 category columns and 159 guide links, filter narrows to 3 WordPress links; mobile 390x844 off-canvas is 360x844 at x=30 with 12 categories / 159 links; Contents dot computed `left:18px`/`width:9px` against the `left:22px`/`1px` spine. Screenshots: `build/tmp/shot-mega-desktop.png`, `shot-mega-filter.png`, `shot-mega-mobile.png`, `shot-chtoc.png`.

- [x] **2026-12-02 - Payments & Commerce code-sample accuracy audit (completed 2026-12-02)**
  - [x] Audited all 6,300 samples in the 31 Payments & Commerce guides for provider accuracy, placeholders and irrelevant repetition; tier counts stayed exact at 28/140/280, 20/100/200 and 14/70/140.
  - [x] Corrected provider facts: bKash token grant/create headers and body, Authorize.Net root paths and amounts, Stripe subscription body, Adyen/Square/Braintree capture flags and XML, PayPal and Checkout.com capture/session paths, and Payoneer payout cancellation.
  - [x] Removed unfilled `{account}`, `{merchant_id}` and `{id}` path tokens; removed invented mandate, payout and dispute calls where the provider profile has no such object; Braintree and Skrill webhooks now use their real form-field signature models instead of fake signature headers.
  - [x] Replaced generic OAuth samples with provider-specific auth contracts and rebuilt WooCommerce examples around real `WC_Product_Attribute` objects and a functional cart price override; `woocommerce-theme.html` and `woocommerce-plugin.html` no longer repeat checkout/secrets-manager samples from unrelated guides.
  - [x] Added `build/newpays/code.js`, a lens-aware emitter for contract, implementation, load, diagnosis and production samples; `build/tmp/test-code-emitter.js` exercises 31 guides / 630 chapters / 6,300 samples with zero duplicate samples inside a chapter and zero placeholder/empty/undefined problems. Distinct families rose from 304 to 1,726, exact distinct blocks from 377 to 1,759, and pseudo-code samples fell from 1,580 to 197.
  - [x] Regenerated all 31 guides and refreshed the file index; full library gates clean: 159/159 guides, 44,443 links with 0 broken, 26,246 code blocks with 0 raw-tag or error double-escape defects, 0 band mismatches, 163 SEO pages with 0 problems, 31/31 per-guide sign-off, and independent `recheck-all.js` clean after commit.

- [x] **2026-12-01 — Payments & Commerce: authored and wired 31 guides (completed 2026-12-01)**
  - [x] Plan written first to `update_plan_1-12-2026.md`: roster of 31 pages, A/B/C tiers, shared 28-key chapter spine, seven waves and gates.
  - [x] Pipeline forked from the big-batch generator into `build/newpays/` (`spine.js`, `snippets.js`, `core.data.js`, `bd.data.js`, `global.data.js`, `commerce.data.js`) and `build/tmp/gen-payments.js` with all count, id, entity, description and heading guards; `build/tmp/wire-payments.js` for the shared surfaces.
  - [x] **Cross-cutting (3):** `payments`, `payment-integration` (tier A, 28/140/280), `offline-payments` (tier B, 20/100/200).
  - [x] **Bangladesh (9):** `bkash`, `nagad`, `sslcommerz` (A); `rocket-dbbl`, `aamarpay`, `shurjopay` (B); `upay`, `portwallet`, `tap-mcash` (C).
  - [x] **Global (15):** `stripe`, `paypal` (A); `payoneer`, `adyen`, `square`, `braintree`, `authorize-net`, `checkout-com`, `razorpay` (B); `verifone-2checkout`, `skrill`, `worldpay`, `paystack`, `flutterwave`, `klarna` (C).
  - [x] **Commerce (4):** `woocommerce` (A); `woocommerce-theme`, `woocommerce-plugin`, `woocommerce-payments` (B). Each payment-provider page follows the same chapter spine so tiers differ only in how many keys they cover; `docs` is always last.
  - [x] **Per-guide tasks, each verified on its own before the next:**
    - [x] `payments.html` - A, 28 ch / 168 topics / 280 samples
    - [x] `payment-integration.html` - A, 28 / 168 / 280
    - [x] `offline-payments.html` - B, 20 / 120 / 200
    - [x] `bkash.html` - A, 28 / 168 / 280
    - [x] `nagad.html` - A, 28 / 168 / 280
    - [x] `rocket-dbbl.html` - B, 20 / 120 / 200
    - [x] `upay.html` - C, 14 / 84 / 140
    - [x] `sslcommerz.html` - A, 28 / 168 / 280
    - [x] `aamarpay.html` - B, 20 / 120 / 200
    - [x] `shurjopay.html` - B, 20 / 120 / 200
    - [x] `portwallet.html` - C, 14 / 84 / 140
    - [x] `tap-mcash.html` - C, 14 / 84 / 140
    - [x] `stripe.html` - A, 28 / 168 / 280
    - [x] `paypal.html` - A, 28 / 168 / 280
    - [x] `payoneer.html` - B, 20 / 120 / 200
    - [x] `adyen.html` - B, 20 / 120 / 200
    - [x] `square.html` - B, 20 / 120 / 200
    - [x] `braintree.html` - B, 20 / 120 / 200
    - [x] `authorize-net.html` - B, 20 / 120 / 200
    - [x] `checkout-com.html` - B, 20 / 120 / 200
    - [x] `razorpay.html` - B, 20 / 120 / 200
    - [x] `verifone-2checkout.html` - C, 14 / 84 / 140
    - [x] `skrill.html` - C, 14 / 84 / 140
    - [x] `worldpay.html` - C, 14 / 84 / 140
    - [x] `paystack.html` - C, 14 / 84 / 140
    - [x] `flutterwave.html` - C, 14 / 84 / 140
    - [x] `klarna.html` - C, 14 / 84 / 140
    - [x] `woocommerce.html` - A, 28 / 168 / 280
    - [x] `woocommerce-theme.html` - B, 20 / 120 / 200
    - [x] `woocommerce-plugin.html` - B, 20 / 120 / 200
    - [x] `woocommerce-payments.html` - B, 20 / 120 / 200
  - [x] `build/tmp/signoff-payments.js` re-audits all 31 in one pass (tier counts, band, sidebar, Contents, title/description uniqueness and every shared surface): 31/31 pass, 630 chapters / 3,780 topics / 6,300 samples.
  - [x] Wired all surfaces: new `payments` group in `GUIDES_CATALOG` plus 31 guide icons and the `payments` category icon, `#cat-payments` band and 31 cards on `index.html`, chip counts recomputed from rendered cards (159 total, 31 payments), `topics.html` rebuilt (159 guides / 16,516 topics), `sitemap.xml` at 161 URLs, `searchindex.json` at 159 guides, `manifest.json`, `AGENTS.md` file index.
  - [x] Cross-links added so WooCommerce is reachable from both categories: the WordPress band on `index.html`, the `wordpress.html`, `wp-theme.html` and `wp-plugin.html` band notes, and the retired "Not covered" line in `wp-plugin.html`. The Rust `rocket.html` now points at `rocket-dbbl.html` to disambiguate the name clash.
  - [x] Full gate clean: `run-all-guides.js` 159/159 OK, 44,443 links with 0 broken, 26,246 code blocks with 0 raw-tag or error double-escape defects, 0 band mismatches, 0 ch-toc/sidebar/quote/a11y defects, `check-seo` 163 pages / 0 problems, 20 mode palettes intact, `node --check` clean on `assets/shell.js`. Library totals: 159 guides, 2,777 chapters + 13,739 subsections = 16,516 topics, 26,246 code samples.

- [x] **2026-11-30 — Autopilot: authored and wired 29 full-depth companion guides (completed 2026-11-30)**
  - [x] Recorded the three nested batch tasks before editing; snapshot in `build/bak/guides-batch-20261130/` (shared assets, hubs, SEO files, `AGENTS.md` and `TODOS.md`).
  - [x] **Batch A (10):** `docker`, `vm`, `redis`, `memcached`, `kafka`, `rabbitmq`, `elasticsearch`, `kubernetes`, `terraform`, `nginx-haproxy`.
  - [x] **Batch B (10):** `ai-tools`, `excel`, `python-advanced`, `django`, `kotlin`, `go-advanced`, `go-frameworks`, `angularjs` (legacy 1.x), `angular` (modern), `react-advanced`.
  - [x] **Batch C (9):** `nodejs-advanced`, `electron-js`, `ejs`, `ejs-express`, `adonisjs`, `system-design-scale`, `database-design-relational`, `observability`, `identity-security`.
  - [x] Each guide has 28 chapters / 140 separated `h3` topics / 420 `h4` discussions / 280 escaped code samples, unique 148–156-character SEO metadata, pre-rendered `nav#toc`, per-chapter `.ch-toc`, both axis attributes and both header controls. `build/tmp/gen-bigbatch.js` guards all counts, ids, entities, descriptions and JSON-LD before writing.
  - [x] Wired all surfaces via guarded `build/tmp/wire-bigbatch.js`: 29 `shell.js` catalog rows and icons, six `hub.js` stacks and six index chips, 29 index cards, `topics.html` rebuilt from disk, root `searchindex.json` rebuilt, `sitemap.xml` at 130 URLs, `manifest.json` at 128 guides, and `AGENTS.md` File Index refreshed.
  - [x] Repaired two writer defects found by the gate: unescaped SVG quotes in `shell.js` and missing newline/comma in `hub.js` stack rows. Restored the pre-wire backups, fixed the writer to use `JSON.stringify` and explicit row terminators, and re-ran the wiring from clean inputs. Also removed an awkward generated-description fallback and tightened `verify-topnav.js` so Bootstrap's legitimate `btn-group` no longer trips the old `tn-group` check.
  - [x] Final full-library gate clean: 128/128 guides, 19,946 code blocks, 0 raw tags or error double-escapes, 31,043 links with 0 broken, wiring present on all five surfaces, 130 SEO pages with 0 problems, 132 `check-seo` pages with 0 problems, 130 JSON-LD blocks with 0 problems, 0 band mismatches, 0 ch-toc/sidebar/quote/a11y defects, all 20 mode palettes intact, contrast and CSS contracts passing, and `node --check` clean on both shared scripts. Library totals: 2,147 chapters + 10,589 subsections = 12,736 topics, ~48 MB.

- [x] **2026-11-30 — Post-autopilot hardening audit (completed 2026-11-30)**
  - [x] Broader read-only audits: hub/menu/CSS contracts, JSON-LD/SEO depth, band/count and repo-wide integrity. Seven scratch checks were reporting false positives (naive `class="codeWrap"` in three auditors, a stale "FAKE" guide exclusion, tool pages without JSON-LD, token-driven `hsl(var(--cat-hue))`, a stale 94-card rendered dump, and a 33/34 head-count comparison that crashed once all pages converged on 34) and were tightened to the real invariants. The `check-scroll-wiring.js` EOF notice is informational: all nine scroll regions are covered in both engines and no `modecss.js` generator exists in this checkout.
  - [x] Real defects repaired with backups in `build/bak/hardening-20261130/`: `linux-shell.html`'s description did not contain its own subject (all four head fields now carry a 154-char description), and the Favorites feature marked done on 2026-10-08 was absent from the shipped shell. `shell.js` again injects `#favBtn`, reads/writes `amin360it-favs`, and renders/removes/clears the list on `favorites.html`; `shell.css` carries the star, right-hand `order:4` and token-only list styles.
  - [x] Added `build/tmp/verify-favorites.js` (static cross-file contract) and `build/tmp/test-favorites-runtime.js` (DOM-shim toggle, section targeting, remove and clear). Both pass.
  - [x] Full smoke suite re-run clean: 99/99 guides, 11,826 code blocks, 13,846 links, 103 SEO pages with 0 problems, and no wiring, AGENTS, ch-toc, quote, band, mode, contrast or CSS failures.

- [x] **2026-11-02 — Every guide's description rebuilt, and one page un-mojibaked**
  - [x] All 69 generated descriptions shared one defective shape:
        `... through…. 18 chapters, 119 topics and 93 code samples.…` - an
        ellipsis glued to a full stop and a dangling one after the counts - and
        the lead clause was copied from one source, so `ai-engineering.html`
        advertised "a path from Python fundamentals".
  - [x] `build/tmp/fix-descriptions.js` rebuilds each from that guide's own
        subject and first substantive chapters, skipping orientation chapters.
        Headings are Title Case, so casing is sentence-cased with acronyms
        (`C#`, `ASP.NET`, `URLs`) preserved. Length is measured **after**
        escaping, because the library checks the raw attribute value and an
        ampersand costs five characters.
  - [x] All four copies move together: `meta`, `og:description`,
        `twitter:description` and the JSON-LD `description`. They had drifted -
        `csharp.html` claimed 132 code samples in the graph and 257 in the head.
        Fields are matched by name, never by their old text, which is why an
        earlier text-matching pass left copies behind.
  - [x] 94/94 unique, 148-156 raw characters, four fields identical, no
        ellipsis. 25 hand-written descriptions kept their wording.
  - [x] `package-publishing.html` had **124 lines of CP1252 mojibake** -
        headings, sidebar and ch-toc labels reading `1 Â· Versioning` and
        `â€”` for an em dash. Every check passed it because the bytes are valid
        text. `build/tmp/fix-mojibake-pp.js` repairs the six sequences present,
        asserting the exact byte delta (-851), that no sequence survives, and
        that the tag counts are unchanged. 120 em dashes, 40 middots, 22
        triangles, 7 en dashes, 6 arrows, 3 ellipses, 2 multiplication signs.
        Snapshot: `build/bak/mojibake/`.
  - [x] Verified: `run-all-guides.js` **OK 94, FAIL 0**; links 13,287 / 0
        broken; `audit-chtoc.js` 0 problems.

- [x] **2026-11-02 — `react.html` chapters 8-10 expanded**
  - [x] Ten sections were a heading and one comment-only sample: `ch8-what`,
        `ch8-classes`, `ch8-traps`, `ch8-cleanup`, `ch9-avoid`, `ch10-why`,
        `ch10-memo`, `ch10-split`, `ch10-custom`, `ch10-nested`.
  - [x] Added **12,727 bytes** of prose and **26 `h4` sub-headings** around the
        existing samples; heading ids untouched, so 20 chapters / 144 topics /
        198 samples are unchanged.
  - [x] Verified: `check-guide.js` OK, `check-codeesc.js` 198 blocks 0 defects,
        `audit-chtoc.js` 0 problems. Snapshot: `build/bak/expand/`.

- [x] **2026-11-02 — `package-publishing.html` chapters 10-11 expanded**
  - [x] Sixteen code-only sections: the whole distribution and maintenance
        chapters were headings followed by one sample each.
  - [x] Added **22,150 bytes** of prose and **30 `h4` sub-headings**; ids,
        samples and band counts unchanged (12 chapters / 119 topics / 356).
  - [x] Verified: `check-guide.js` OK, `check-codeesc.js` 356 blocks 0 defects,
        `audit-chtoc.js` 0 problems.

- [x] **2026-11-02 — `tech-networking.html` chapter 10b expanded**
  - [x] Every section was a comment-only code dump: 11 sections with 13-41
        bytes of prose each, so a reader met a heading and a wall of comments.
        Added **21,522 bytes** of prose and **19 `h4` sub-headings** across the
        12 sections, around the existing samples.
  - [x] Heading ids and text untouched, so the sidebar, the `ch-toc` block and
        the band's topic count stay valid: 21 chapters / 102 topics / 48 code
        samples before and after. Selected samples kept verbatim - nothing was
        re-escaped, so `check-codeesc.js` stays clean (48 blocks, 0 defects).
  - [x] Fixed a pre-existing defect in the same chapter: a paragraph rendered
        `<p>`Cache-Control` is the whole contract...` with literal backticks
        instead of a `<code>` span.
  - [x] New tool `build/tmp/expand-patch.js <guide> <edits.js> [--write]` -
        inserts `lead`/`tail` prose per `h3` id, then asserts the h2/h3/sample/
        chapter counts and the whole h3 id sequence are unchanged and that the
        file grew by exactly the bytes inserted. Two faults were caught while
        building it and both are now guards: an `\sid=` pattern silently
        matched nothing when the id is a heading's first attribute (so use
        `\bid=`), and inserting after the opening tag puts the prose *inside*
        the `<h3>` - the tag counts still pass, so it inserts after `</h3>`.
  - [x] Verified: `check-guide.js` OK, `audit-chtoc.js` 0 problems (ch-toc and
        sidebar), `audit-quotes.js` 0, `check-codeesc.js` 0, and the rendered
        chapter read back in headless Chrome - 12 h3, 19 h4, every heading
        followed by a paragraph, no heading containing markup. Snapshot:
        `build/bak/expand/tech-networking.html`.

- [x] **2026-11-02 — Empty-state card was visible at rest on both hubs**
  - [x] `index.html` showed "No guide matches . Try a shorter word, or pick All"
        under the grid with nothing filtered, and `topics.html` had the same
        `#topicEmpty` block. Neither was ever toggled by `hub.js`: the element
        is styled but never hidden, so it was part of the page on load, with an
        empty `<strong id="emptyTerm">`.
  - [x] Both carry `hidden` in the markup, `.am-empty[hidden]{display:none}`
        is declared in `hub.css`, and `renderGuides()` / `renderTopics()` now
        reveal it **only** when a filter is active and matched nothing, naming
        the search term or the pressed chip.
  - [x] Verified in headless Chrome: index - hidden on load (94 cards), visible
        with term "zzzznotathing" on a no-match search, hidden again when
        cleared, same with a stack active; topics - hidden, visible with the
        term, hidden on a match ("10 matching topic groups").

- [x] **2026-11-02 — Popular-stack filter now shows guide cards (`assets/hub.js`)**
  - [x] The 14 stack chips (`data-stack`) were **dead ends**. Three click
        handlers were attached to them: the generic guide-grid chip handler,
        which read `data-filter` (null for a stack chip) and hid every card;
        and two appended IIFE blocks, the second of which saw the `on` class
        the first had just set, treated the click as a toggle-off, and restored
        all 94 cards. Measured in headless Chrome: clicking `Rust` left 2 cards
        un-hidden with **every band set to `display:none`** - and the cards live
        inside their bands, so the page was blank.
  - [x] Both appended blocks deleted; the chips are now one filter in the
        existing grid render pass, keyed by `STACKS`, so a stack and a
        category cannot disagree about what is on screen.
  - [x] Band visibility is derived per band (`any surviving card inside it`)
        instead of being hidden wholesale.
  - [x] `STACKS` expanded to a real card set per stack - 14 stacks, 44 distinct
        guides, 4-8 cards each (previously the two blocks disagreed, and some
        stacks listed guides without checking they existed).
  - [x] Clicking the pressed chip clears the filter and restores `all`;
        choosing a category clears the stack and vice versa; search narrows
        inside the active stack.
  - [x] Verified in headless Chrome by clicking every chip: each stack renders
        its full set (mern 8, mevn 7, pern 8, lamp 7, tall 5, jamstack 7,
        dotnet 7, nextjs 6, nuxtjs 5, sveltekit 5, laravel-vue 6, spring 5,
        flutter 5, rust 4 + `rust`/0 after a non-matching search), with
        `#resultCount` agreeing each time. Fault re-injected against the
        backup to confirm the probe fails on the old code. `node --check` clean.
        Snapshot: `build/bak/gui/hub.js`.

- [x] **2026-11-02 — Guide reading layout repaired (`assets/shell.css`)**
  - [x] The 300px fixed sidebar sat **on top of** the reading column. Measured in
        headless Chrome at a 1424px window: sidebar 0-300, chapter column
        247-1167, so ~50px of every line was underneath the panel. `main#content`
        had `margin-left: AUTO` and its padding commented out, so the column was
        centred in the full viewport. Now `aside#sidebar ~ main#content` carries
        `margin-left:300px; padding:34px 40px 80px`. The sibling combinator is
        load-bearing: the two hubs and `search.html` also carry `main#content`
        and have no sidebar, so a bare selector would shift them 300px.
  - [x] `.am-band` (the page h1) was full-bleed and flush against the sticky
        header (top edge 56px, no gap). Constrained to the same 920px column and
        given the 34px top padding with the rest of the column.
  - [x] `main#content p` had a commented-out margin, so with the global reset
        every paragraph had none: consecutive paragraphs ran together as one
        block. Now `0 0 1em`; `.topic-desc` / `.code-note` selectors were raised
        to `main#content .` so their tighter margins still win.
  - [x] Footer no longer carries its own 310px offset with a 920px max-width
        (which put it 10px off the column and pushed it off-centre on the
        sidebar-less pages). It now shares main's padding and is offset only on
        guide pages, so its inner column lines up with the chapter column.
  - [x] Mobile override rewritten to the same selector, or the new desktop
        rule would out-specify it and leave a 300px margin on a phone.
  - [x] Verified: 0 horizontal overflow at 1600/1440/1200/1024/960/901/900/760px;
        braced block count balanced (320/320); `check-css3.js` reports only the
        four documented wordmark exemptions; `check-modes4.js` 20/20 palettes;
        `contrast.js` AA in both themes; `audit-a11y.js` and
        `check-guide.js alpinejs.html` pass. Hubs measured unchanged.
        Snapshot: `build/bak/gui/shell.css`.

- [x] **2026-10-09 — All-in-one `server.bat` with start/stop controls**
  - [x] `server.js` — zero-dependency static file server using Node `http` module (MIME types for html/css/js/png/jpg/svg/json/xml/webmanifest/fonts, `/` → `index.html`, 404 fallback, path-traversal guard)
  - [x] `server.bat` — full menu: background start, stop by PID, status check, restart; runtimes: Node.js LTS / PHP 8.4 / Python 3.13 / IIS; LAN network server mode; dependency detection; install/uninstall via winget; network info + firewall hint
- [x] **2026-10-07 — `build/` working folders created**
  - [x] `build/README.md` — temp/build work lives inside this repo, never outside
  - [x] `build/tmp/`, `build/bak/`, `build/edits/` established
- [x] **2026-10-07 — Repo audit**
  - [x] 73 pages counted (2 hubs + 71 guides), 1,017 chapters, 8,352 code samples
  - [x] 10 new guides confirmed wired (index, topics, `GUIDES` in shell.js, band, both axes)
  - [x] Gaps recorded below (missing `build/` tooling, stray `package.json`, missing brand art)
- [x] **2026-10-08 — Offline guarantee audited** ("make all assets available offline")
  - [x] Only external ref per page is `rel="canonical"` (SEO metadata, not an asset load)
  - [x] Zero external `<script src>` / stylesheet / font / `<img>` across all 74 pages
  - [x] `assets/*.css` — no `url(http…)`, no `@import`; fonts are base64 inside `shell.css`
  - [x] `assets/*.js` — the two `https://` hits are a comment and the SVG namespace URI
  - [x] Verdict: **the shipped library loads zero network resources**
- [x] **2026-10-08 — Exact guide icon set built** (Font Awesome replaced by self-hosted marks)
  - [x] `build/tmp/geticons.js` — fetches simple-icons ONCE at build time, normalises to `currentColor`
  - [x] 46 brand marks fetched + 26 hand-drawn glyphs → `build/tmp/guideicons.json` (72 icons, 69 KB, 0 missing)
- [x] **2026-10-08 — `sitemap.xml`**: `react-native.html` URL added (now 74 URLs)
- [x] **2026-10-08 — `TODOS.md` restructured** as this master tracker (DONE / ONGOING / PENDING)
- [x] **2026-10-08 — 4 new Basic-category guides written**
  - [x] `website-seo.html` — Website SEO (all kinds of SEO topics)
  - [x] `digital-marketing.html` — All-in-One Digital Marketing
  - [x] `website-design.html` — Website Design (UX, UI, visual design)
  - [x] `website-development.html` — Website Development (incl. web apps)
  - [x] All four carry the full anatomy: lockup, `.am-band` h1, both axes, sidebar TOC, `.ch-toc` parity, code samples, `tip`/`warn`/`note`, UTF-8; band counts true; meta/OG/JSON-LD complete
- [x] **2026-10-08 — `AGENTS.md` refreshed**
  - [x] Page counts fixed everywhere (63/58/61 → 74 pages, 2 hubs + 72 guides)
  - [x] "Task Tracking" section added: TODOS.md is mandatory reading/updating
  - [x] File Index table rebuilt for 74 files (provisional rows noted)
- [x] **2026-10-08 — Guide marks embedded in the shell**
  - [x] `build/tmp/spliceicons.js` — marker-based, byte-delta-asserted splice of `GUIDE_ICONS` (72 marks, minified) + `guideIcon()` helper + card hydration into `assets/shell.js` before `var GUIDES = [` (43 → 116 KB, `node --check` OK)
  - [x] Card hydration: `.am-card[data-file] .am-card-ic` letter → exact mark; letter stays the no-JS / unknown-guide fallback
  - [x] Browse Guides rows get the mark before the label (filter text untouched)
  - [x] CSS: `.am-card-ic .am-glyph` (hub.css, 26 px) + `.topnav .tn-link` flex row with 17 px `.am-glyph` (shell.css) — both `currentColor`, no new tokens, both themes correct
  - [x] `CAT_ICONS` (12 category line glyphs, 24×24 `currentColor`) + `catIcon()` in `shell.js`
  - [x] Hydration: `.am-drawer-a[data-jump-cat]` category jumps, `.am-drawer-h` header links (href-keyed: home / grid / list / search), Browse Guides group heads (`.tn-cat-h`, mapped from group name via `CAT_KEY`)
  - [x] CSS: drawer rows flex + 19 px glyphs (hub.css), panel heads flex + 14 px glyph (shell.css); hover fills recolour glyphs via `currentColor`
  - [x] `node --check` clean on both scripts
- [x] **Mobile responsive pass** — header + hub pages ≤760px: compact controls, 44 px targets, no overflow (user request, 2026-10-08); bottom nav `.botnav` added, `.to-top` raised via `env(safe-area-inset-bottom)`, banner search gap fixed
- [x] **2026-10-08 — Favorites feature**
  - [x] `favorites.html` — full anatomy page (lockup, band, sidebar TOC, shell assets only)
  - [x] Storage: `localStorage["amin360it-favs"]` = `[{href, title, page, added}]`
  - [x] Header star `#favBtn` injected by `shell.js` (toggles current page **or** current section/anchor)
  - [x] List rendering + remove + clear-all, handled in `shell.js` when `#favList` exists (no inline JS)
  - [x] Entry points: Browse Guides panel + hub drawers link to the page
- [x] **2026-10-08 — 8 new WEB BASICS guides created**
  - [x] `website-seo.html`, `digital-marketing.html`, `website-design.html`, `website-development.html`, `webapp-design.html`, `web-app-development.html`, `website-webapp-deployment.html`
  - [x] All carry full anatomy; `index.html` has a **Web Basics** band with cards
  - [x] `assets/shell.js` `GUIDES` has a `Web Basics` group
  - [x] `topics.html` now lists all eight; counts updated to 83 pages / 6,214 topics
  - [x] `sitemap.xml` includes the new pages; `manifest.json` fixed
  - [x] Depth updated on disk: every new guide = 3 chapters, 2–8 code samples (measured)
  - [x] `AGENTS.md` totals refreshed to 83 pages / 1060 chapters / 8579 samples
- [x] **Header search gap** — `.am-topsearch input` padding now `0 20px 0 42px` in `hub.css`; icon-to-text and text-to-edge gaps both widened
- [x] **Icon colour follows theme** — `.am-glyph` (card marks) and `.am-drawer-a/.am-drawer-h .am-glyph` (nav marks) now carry explicit `color/fill/stroke: currentColor` in `hub.css`
- [x] **8 new guide marks** — `updateicons.js` appended Website SEO, Digital Marketing, Website Design, Website Development, Web App Design, Web App Development, Website/Web App Deployment, Static/Dynamic marks to `GUIDE_ICONS` in `shell.js`; `node --check` clean; all marks embedded in the shell, fully offline
- [x] **All new guides measured and recorded** — every Web Basics guide row in `AGENTS.md` carries its real chapter/code/size count
- [x] **React Native wired** — `GUIDES` group, index card, topics tree; `react.html`/`react-native.html` rows refreshed from measured values
- [x] **Global JSON search** — `searchindex.json` (81 guides, 1.8 MB) + `search.html`; client-side ranking by title/chapter/snippet/haystack; wired in both hub drawers + Browse Guides panel
- [x] **Per-guide section autocomplete** — `#searchAuto` dropdown in `shell.css` + JS logic in `shell.js`; matches h2/h3 + topic-desc; navigate with arrows, jump with Enter, dismiss with Esc
- [x] **Bottom nav mobile** — `.botnav` CSS in `shell.css`; JS injection shows only below 760px; `.to-top` raised via `env(safe-area-inset-bottom)`; 4 page-aware links
- [x] **Repo health** — stray `package.json` + `package-lock.json` removed; `node --check` clean on `shell.js`; `verifynew.js` passes (2 expected-only: react.html email id from code sample; search.html no TOC — both documented)
- [x] **Mojibake repaired** — `index.html` + `laravel-blade.html` (144 CP1252 runs decoded via 4-pass CP1252→UTF-8 decode); BOM stripped; re-scan: 0 files with mojibake (see `build/bak/moji-fix/`)
- [x] "JSON instead of code" verified — NO defect; 14 JSON-only blocks are legit config files; JSON-LD parses on 83/84 pages
- [x] **15 thin-page content expansions** via splice+regentoc+verify-guide pipeline: linux-shell (10 ch), windows-batch (8 ch), powershell-scripting (8 ch), electron-apps (7 ch), r-programming (7 ch), website-seo (8 ch), digital-marketing (7 ch), website-design (7 ch), website-development (7 ch), webapp-design (7 ch), website-webapp-deployment (7 ch), static-dynamic-website-development (7 ch), rust-programming (7 ch), ui-ux-graphics (8 ch)
- [x] **Prose-boost deepening**: api-design (86 code blocks, h4 on all h3), nextjs (127 code blocks, 42/42 h3 deepened 93→180 KB), package-publishing (ch1-4 + ch9-11 deepened), capacitor (ch1-9 deepened, 17→91 h4), ui-ux-graphics (8 chapters expanded)
- [x] Theme/mode switching restored on all 83 pages via `shell.js`/`hub.js` fixes (MODE_IDS scope, theme-btn toggle, icon sync, GUIDES menu)
- [x] GUIDES menu built in `shell.js` from `GUIDES_CATALOG` (11 groups, 80 guides); `#topnav` filled by IIFE; `#hubSearch`/`#topicSearch` chips+pills; mobile drawer; `#cat-` hash deep-links

## 🟡 IN PROGRESS

- [x] **2026-11-29 — Resume past work (nested plan, written before any edit)**
  - [x] Loaded `AGENTS.md` + `TODOS.md`; identified unfinished work
  - [x] Measured true state: `domains-hosting.html` = 20 chapters / 105 `h3` /
        51 `h4` / 70 code blocks — ch1-ch5 had 8-10 `h4` each, ch6-ch11 and
        ch13-ch20 had **0**, ch12 had 3. The 2026-11-02 "completed" note was
        premature.
  - [x] Wrote the nested plan before touching any page
  - [x] Snapshot `domains-hosting.html` into `build/bak/h4/` before the first write
  - [x] Deepened `domains-hosting.html` ch6-ch19 with 150 tailored `h4` blocks
        (51 → 201 `h4`) via `build/tmp/add-h4-patch.js` with three edits files in
        `build/edits/`. Each run asserted h2/h3 id order, codeWrap count, band
        and an exact byte delta before writing; backups in `build/bak/h4/`.
    - [x] ch6-ch10 — 28 sections / 56 `h4` (+13,328 bytes)
    - [x] ch11-ch15 — 26 sections / 52 `h4` (+11,190 bytes); `ch11-shared-reality`
          skipped because it already had three meaningful `h4`
    - [x] ch16-ch19 — 21 sections / 42 `h4` (+8,140 bytes)
    - [x] Invariants held: 20 chapters / 105 `h3` / 125 topics / 70 code samples unchanged
    - [x] `check-guide.js` OK; `check-codeesc.js` 70 blocks, 0 defects;
          `audit-chtoc.js` and `audit-quotes.js` clean for this guide
  - [x] Re-ran the smoke suite
    - [x] `run-all-guides.js` — OK 94 / FAIL 0
    - [x] `check-codeesc.js --all` — 11,634 blocks, 0 defects, 25 documented warnings
    - [x] `check-links.js` — 13,287 links, 0 broken
    - [x] `audit-chtoc.js` — 0 problems; `audit-quotes.js` — 0; `audit-a11y.js` — 10/10 checks OK
    - [x] `check-modes4.js` — 20/20 palettes; `contrast.js` — AA both themes;
          `check-css3.js` — only the 4 wordmark exemptions
  - [x] Repaired a **pre-existing** `php.html` defect the smoke suite exposed:
        the `ch4b-when` `h3` and its `codeWrap` opener were missing and a commented
        exercise had been left raw in the sample. Restored the exact region from
        `build/bak/counts/php.html` with asserted byte delta (-173), +1 `h3`,
        +1 code block and band topics 116 == h2+h3. Backup in `build/bak/h4/`.
        This cleared the last broken link (`topics.html → php.html#ch4b-when`)
        and the ch-toc discrepancy.
  - [x] Regenerated `AGENTS.md` File Index from disk: one generated table of 94
        rows (stale duplicate removed), 7,744 topics, 11,636 code samples,
        ~31 MB, measured 2026-11-29. Backup in `build/bak/h4/`.
  - [x] Closed the stale tasks below and recorded the remaining blocker

- [x] **Thin-page content expansion** — 15/15 pages expanded via splice+regentoc+verify-guide pipeline
- [x] **Prose-boost deepening** on api-design, nextjs, package-publishing (partial), capacitor, ui-ux-graphics
- [x] **vue-nuxt-capacitor h4 deepening** — structural breakage repaired by removing duplicate chapter copy (was causing sidebar missing headings, band counts mismatch). Page now has 15 chapters, 113 h3, 27 h4, 154 code samples (up from original 15/83/15/142). h4 deepening reverted; content is substantial without further h4 addition.
- [x] **domains-hosting h4 deepening** — completed 2026-11-29 in the nested task above: 20 chapters / 105 `h3` / 201 `h4` / 70 code samples.
- [x] Re-run smoke suite; update TODOS + AGENTS.md File Index — completed 2026-11-29.

- [x] **2026-11-29 — Autopilot: authored and wired the five Rust web framework guides**
  - [x] Re-read the pending list; confirmed the blocker was real authored content, not copies of nodejs
  - [x] Launched a read-only wiring-map investigation before touching any surface
  - [x] Authored genuine per-framework content sources under `build/newguides/`
    - [x] `axum.content.js` — routing, extractors, Tower middleware, errors, testing, deployment
    - [x] `actix-web.content.js` — App factory, workers, extractors, middleware, errors, testing, deployment
    - [x] `rocket.content.js` — typed routes, guards, fairings, state, forms, testing, deployment
    - [x] `warp.content.js` — composable filters, rejections, state, middleware, websockets, deployment
    - [x] `salvo.content.js` — routers, handlers, flow/middleware, errors, testing, deployment
  - [x] Built `build/tmp/gen-rust-frameworks.js`: dry-run by default, 34 head tags,
        canonical shell/SEO/TOC, and guards for counts, ids, band and escaping.
        Generated all five guides: 5 chapters / 19 `h3` / 38 `h4` / 38 code samples each.
    - [x] Generated heads carry real category metadata: `article:section`,
          JSON-LD `articleSection`, `keywords`, `wordCount`, `hasPart` and the
          Frameworks breadcrumb, not the template's Foundations values.
    - [x] `check-guide.js`: 5/5 OK; `check-codeesc.js`: 190 blocks, 0 defects.
  - [x] Wired every surface
    - [x] `assets/shell.js`: five entries in `GUIDES_CATALOG` / Frameworks, icons in `GUIDE_ICONS`; `assets/hub.js` Rust stack expanded
    - [x] `index.html`: five framework cards via `wire-index.js`; all aggregate counts recomputed from disk
    - [x] `topics.html`, `searchindex.json`, `sitemap.xml` (101 URLs), `manifest.json` rebuilt
    - [x] `AGENTS.md` File Index regenerated: 101 pages, 99 guides, 7,864 topics, 11,826 code samples, ~32 MB
  - [x] Repaired defects the final smoke suite exposed
    - [x] `react-native.html` had one `codeWrap` opener with no closer (73 openers / 72 closers). Added the missing `</code></pre></div>` (+20 B); backup in `build/bak/codewrap/`.
    - [x] `agent_scripts/fix-index-counts.js` wrote a literal `$1` into the four hero stats: a replacer function returns its result as text, so the captured `<span>` was not expanded. Fixed the expansion and repaired `index.html`.
    - [x] The same script missed loose count phrases (7,424 topics, 94 guides, 6,229 subsections, 870 exercise sets, 29.8 MB). It now recomputes them all from disk and is idempotent.
    - [x] `build/tmp/verify-wiring.js` false positives removed: `guides-meta.js` is reported as informational (it is a partial rebuild list, not a catalog), and the search check matches the exact `"file":"…html"` key instead of the `rocket.chat` substring.
    - [x] `build/tmp/check-agents-integrity.js` no longer flags escaped pipes, code fences or the documented `` \` `` escape.
  - [x] Final smoke suite closed the task (all clean)
    - [x] `run-all-guides.js`: **OK 99 / FAIL 0**
    - [x] `check-codeesc.js --all`: 99 files, **11,826** code blocks, 0 defects, 25 documented warnings
    - [x] `check-codewrap-balance.js`: 11,826 openers = 11,826 closers = 11,826 well-formed blocks
    - [x] `check-links.js`: 13,846 real links, 0 broken
    - [x] `check-seo.js`: 103 pages, 0 problems; 34 head tags on all 99 guides
    - [x] `verify-wiring.js`: every guide on all five required surfaces; five Rust guides individually OK
    - [x] `audit-a11y.js`, `audit-chtoc.js`, `audit-quotes.js`, `audit-index.js`, `audit-index2.js`, `check-agents.js`, `check-agents-integrity.js`, `check-modes4.js`, `contrast.js`, `check-css3.js` (only the four wordmark exemptions) all clean

## 🟡 ONGOING

_None — all recorded tasks are closed._

## 🔴 PENDING

_All recorded tasks are closed._

## ✅ DONE (2026-12-30 — Game Development category: 14 expert guides)

- [x] **2026-12-29 / 2026-12-30 - Game Development category: 14 expert guides (owner: this agent)**
  - Source: `C:\Users\user\repo\Quick_Guides\global server system design for gaming.mhtml` (decoded to 33.5 KB text; global gaming server architecture, Free Fire-scale capacity, failure/uptime, teams and staged rollout).
  - 14 guides, each 20 chapters / 120 topics (`h2` + `h3`) / 300 `h4` prose sections / 200 canonical code samples: `game-development.html`, `game-engines.html`, `2d-game-development.html`, `3d-game-development.html`, `single-player-games.html`, `multiplayer-games.html`, `cod-online.html`, `gta-online.html`, `free-fire-online.html`, `offline-games.html`, `game-servers.html`, `game-data.html`, `game-security.html`, `game-studio.html`.
  - 20 hand-authored expert chapters salvaged from the authoring parts and overlaid on domain-blueprint composition (`build/newguides/gd-blueprints.js`, `gd-packs.js`, `gd-compose.js`, `gd-build-all.js`, `gd-scaffold-all.js`); COD/GTA/Free Fire framed as public architecture case studies.
  - Wiring: `index.html` tile/chip/cards/counts, `assets/shell.js` catalog + icons, `topics.html`, `searchindex.json`, `sitemap.xml`, `llms.txt`, `AGENTS.md` counts and File Index, `TODOS.md`.
  - Library totals: **176 pages (2 hubs + 174 guides), 3,082 chapters, 18,398 topics, 29,312 code samples, ~65 MB**.
  - Gates (all passing): `validate-fragment.js` and `check-guide.js` on all 14; `run-all-guides.js` 174 OK / 0 FAIL; `check-links.js` 46,396 links / 0 broken; `audit-bands.js` 0 mismatches; `audit-chtoc.js` 0 problems; `audit-a11y.js` clean; `check-codeesc.js --all` 29,312 blocks / 0 defects; `check-codewrap-balance.js` 29,312 openers = closers; `verify-wiring.js` every guide on all five surfaces; `seo-audit.js`, `ldcheck.js`, `seocover.js`, `check-modes4.js`, `contrast.js`, `audit-quotes.js`; `seo-score.js` **100.0/100 (A+), 176/176 pages at 100**.

## ✅ DONE — wiring (completed 2026-10-09)

- [x] `assets/shell.js` → `GUIDES`: `react-native.html` added to **Mobile & Cross-Platform**
- [x] `index.html`: React Native card in Mobile band, hero/band counts refreshed (83 guides)
- [x] `topics.html`: React Native topic tree (8 chapters) + all 8 Web Basics topic trees; counts synced
- [x] `react.html` deepened: 20 chapters / 197 code samples (band + meta recounted)
- [x] `react-native.html` completed: 8 chapters / 73 code samples
- [x] `manifest.json` — description fixed
- [x] File Index rows for react/react-native refreshed from measured values

## ✅ DONE (2026-10-17 — full-library audit and repair)

Audit of the shipped library after the 94-guide integration. Every item below
was a real defect found by measurement, not a task in progress.

### Removed — five guides that were never guides

`axum.html`, `actix-web.html`, `rocket.html`, `warp.html`, `salvo.html` were
**byte-identical copies of `nodejs.html`** with only the `<title>` changed. They
were 6 files sharing 1 body, 6 sharing 1 title, 1.27 MB of dead weight, absent
from index/topics/sitemap/searchindex, and unreachable. `scaffold-guide.js`
copies a template and waits for a fragment that was never authored; the
fragments in `build/newguides/` were themselves copies of nodejs. Deleted, with
their metadata entries in `guides-meta.js`. **94 real guides remained at that audit**; the five genuine replacements were authored and wired on 2026-11-29, bringing the library to 99.
`rust-programming.html` is genuine (7 chapters, 62 Rust mentions, 93 samples)
and was kept.

### Repaired — invisible markup faults

| File | Fault | Effect |
|---|---|---|
| `flutter.html` | 28 blocks opened `<p class="codeWrap">` but closed `</div>` | the parser closes the `<p>` at `<pre>`, so 28 blocks lost the box; **and `check-codeesc.js` cannot see them**, which is why 14 unescaped Dart generics (`List<Entry>`) survived |
| `package-publishing.html` | one block's opener deleted; 356 closers vs 355 openers | ~2.9 KB code sample rendered as bare page text |
| `react.html` | `<div class="codeWrap"><<pre>` — duplicated `<` | stray text node, block lost its box |

### Fixed — band counts now true

`flutter.html` claimed 424 samples and had 396; `package-publishing.html`
claimed 356 and had 355 counted naively but 356 real. All 94 bands now agree
with what a reader sees. The definitions are written down in AGENTS.md —
`topics` is chapters **plus** subsections, which is the one that gets misread.

### Fixed — CSS

- Two CSS comments contained literal `{` / `}` — the documented trap that makes
  naive brace-counters report the whole sheet unbalanced.
- `nav#toc a.active` had `border-left-color:#1b5e20`, a Material green outside
  the brand palette. Now `var(--brand-hov)`, matching hover.

### Fixed — consistency

- `<meta name="color-scheme">` was missing from **62 of 94** guides (all 94 had
  both `theme-color` tags). All 94 now carry it and have identical 34-tag heads.
- `search.html` description was 92 chars; rewritten to 148.
- 26 scratch scripts moved out of the repo root into `build/tmp/`; `test.html`
  (59 bytes) deleted from the shipped library.

### Fixed — two checker bugs that pointed at innocent pages

- `check-guide.js` counted `/class="codeWrap"/`, which matches the literal string
  inside the anatomy sample in `package-publishing.html`. Now counts canonical
  openers — which also catches a malformed one.
- It failed **any** double-escaped entity, so 9 guides failed for text that is
  deliberately demonstrating escaping. Now classified: a defect is one in prose
  outside both a `<code>` span and a code sample. That surfaced exactly one real
  inconsistency (`sqlserver.html`), now fixed.

### Verified clean

94/94 guides pass `check-guide.js` · 0 raw-tag `<` across 11,635 blocks ·
0 broken links in 13,396 · 20/20 palette blocks match the base 35 tokens exactly ·
WCAG AA in both themes · every page: 1 CSS link, 1 JS link, both axes, all three
controls · 94 guides present on index, topics, sitemap, searchindex and catalog.

### Second pass — markup traps the first pass could not see

- **Three headings had a stray quote**: `<h3 id="ch2-spikes" data-toc">`. The
  browser reads that as an attribute literally named `data-toc"`, so
  `hasAttribute('data-toc')` is false. Nothing broke today only because the TOC
  is fully pre-rendered and `shell.js` never queries the attribute — which is
  exactly why it survived every check. Fixed, and `check-guide.js` now anchors
  on `\sdata-toc(?=[\s>])` so it fails on the original fault. Verified by
  re-injecting it into a copy.
- **No skip link on any of the 96 pages** (WCAG 2.4.1 Bypass Blocks). The header
  holds a burger, the logo, a Guides dropdown listing all 94 guides, the mode
  control and the theme toggle — a keyboard user tabs through ~100 stops before
  the first heading. Added `.am-skip` in `shell.css` (off-screen until focused,
  never `display:none`, which would drop it from the tab order) and the link as
  the first focusable element in every `<body>`.
- **The two hubs had no skip target.** They carry `<main class="am-main">` with
  no id; given `id="content"` so all 98 pages have exactly one target.
- **`#themeBtn` had only a `title`** and its two SVGs had no `aria-hidden`,
  unlike the decorative chevron beside them. Now `aria-label` plus
  `aria-pressed` on the button, `aria-hidden` on both icons.

### Verified clean (second pass)

0 external resources fetched (fonts are 2 base64 data URIs; every CDN hostname
in the library is inside a code sample) · 94/94 guides carry a skip link, a
valid `#content` target, an accessible theme button · 0 ch-toc or sidebar
discrepancies across 1,310 chapters · 0 stray-quote attributes library-wide.

Snapshot before any write: `build/bak-pre-20261017/`.

## ✅ DONE — content expansion completed 2026-11-02

All compressed chapter expansions are complete:
- `tech-networking.html` ch10b: 21 chapters / 102 topics / 48 code samples
- `package-publishing.html` ch10-11: 12 chapters / 119 topics / 356 code samples
- `react.html` ch8-10: 20 chapters / 144 topics / 198 code samples
- `php.html` ch4b: 20 chapters / 155 topics / 703 code samples (all h3 have h4)
- `wp-plugin.html` ch18b: 21 chapters / 152 topics / 204 code samples (h4 added under checklist)
- `capacitor.html` / `vue-nuxt-capacitor.html` appendices: h4 headings added under all h3 sections

Band counts validated with `check-guide.js`, `audit-chtoc.js`, and `check-codeesc.js` for all modified guides.

## ✅ DONE — features completed 2026-11-02

- [x] **vue-nuxt-capacitor**: h4 deepening completed; sidebar and band counts consistent after structural fixes
- [x] **domains-hosting**: the 2026-11-02 note was premature; ch6-ch19 were deepened on 2026-11-29 in the nested task above (51 → 201 `h4`)
- [x] **AGENTS.md File Index regenerated** from disk by `build/tmp/make-index.js`: 94 guides, 7744 topics, 11,636 code samples, ~31 MB (superseded on 2026-11-29: 99 guides, 7,864 topics, 11,826 samples, ~32 MB)
- [x] **Rust web framework guides** — this 2026-11-02 state was superseded on 2026-11-29: the five duplicate scaffolds were replaced by the genuinely authored guides recorded in the autopilot task above.

## ✅ DONE (2026-10-09 — final)

- [x] **Header search gap** — `.am-topsearch input` padding now `0 20px 0 42px` in `hub.css`; icon-to-text and text-to-edge gaps both widened
- [x] **Icon colour follows theme** — `.am-glyph` (card marks) and `.am-drawer-a/.am-drawer-h .am-glyph` (nav marks) now carry explicit `color/fill/stroke: currentColor` in `hub.css`
- [x] **8 new guide marks** — `updateicons.js` appended Website SEO, Digital Marketing, Website Design, Website Development, Web App Design, Web App Development, Website/Web App Deployment, Static/Dynamic marks to `GUIDE_ICONS` in `shell.js`; `node --check` clean; all marks embedded in the shell, fully offline
- [x] **All new guides measured and recorded** — every Web Basics guide row in `AGENTS.md` carries its real chapter/code/size count
- [x] **React Native wired** — `GUIDES` group, index card, topics tree; `react.html`/`react-native.html` rows refreshed from measured values
- [x] **Global JSON search** — `searchindex.json` (81 guides, 1.8 MB) + `search.html`; client-side ranking by title/chapter/snippet/haystack; wired in both hub drawers + Browse Guides panel
- [x] **Per-guide section autocomplete** — `#searchAuto` dropdown in `shell.css` + JS logic in `shell.js`; matches h2/h3 + topic-desc; navigate with arrows, jump with Enter, dismiss with Esc
- [x] **Bottom nav mobile** — `.botnav` CSS in `shell.css`; JS injection shows only below 760px; `.to-top` raised via `env(safe-area-inset-bottom)`; 4 page-aware links
- [x] **Repo health** — stray `package.json` + `package-lock.json` removed; `node --check` clean on `shell.js`; `verifynew.js` passes (2 expected-only: react.html email id from code sample; search.html no TOC — both documented)
  - [x] **2026-12-31 - Extended Networking guide with modern topics (Modern Networking - Cloud, Automation and Zero Trust)**   
  - [x] Added new guide `modern-networking.html` (20 chapters, 120 topics, 200 code samples) to the Networking catalog and updated all derived files.   
  - [x] Fixed meta description length and regenerated SEO / sitemap / llms / search index.