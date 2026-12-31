# AGENTS.md — Learn Software Engineering

## What This Repo Is

A static, zero-dependency knowledge library for software engineering topics. One `.html` file per topic, with all styling and client behaviour coming from **two shared asset files**. No build step in the shipped output, no framework, no package manager, no CDN.

**221 pages: 2 hubs + 205 guides + 14 category pages.** Work state lives in **`TODOS.md`** — read it before starting work, update it when done.

### Current progress — updated 2026-12-31

- **Library size:** 205 guides, 14 category pages, 2 hubs (221 content pages), plus the 2 app pages `search.html` and `favorites.html`.
- **Home page:** `index.html` carries 204 guide cards with icons and links to all 14 category pages. Category pages (`cat-<id>.html`) each list their guides; every catalog guide and category link resolves.
- **Header menus:** desktop Guides mega menu lists all 205 guides in 14 category columns with a live filter; the Categories dropdown lists all 14 category pages. Mobile has two separate panels: left = category pages (plus chapter TOC on guides), right = all 205 guides in expandable category groups.
- **Icons:** Font Awesome Free 6.7.2 is stored offline in `assets/fontawesome/` and imported at the top of `assets/shell.css`. `GUIDE_ICONS` and `CAT_ICONS` live in `assets/shell.js`; every icon is capped at `1em` so it never exceeds its title.
- **SEO/index files:** `sitemap.xml` has 221 URLs, `llms.txt` maps all 14 categories and 205 guides, `searchindex.json` has 219 entries (205 guides + 14 category pages), `robots.txt` lists crawler groups and the sitemap, and `manifest.json` describes the 205-guide library.
- **Last passed checks:** `build/tmp/test-mobile-fa.js` (all checks passed), `check-links.js` (50,977 links, 0 broken), `check-css3.js`, `audit-a11y.js`, `audit-quotes.js`, `check-agents.js`, `check-agents-integrity.js`, `seo-audit.js` (0 problems), `seocover.js` (220/220), `check-seo.js` (222 pages, 0 problems).

## Architecture at a Glance

| Layer | Details |
|---|---|
| **Entry point** | `index.html` — the landing page. Linked from every header on all 221 pages. |
| **Topic index** | `topics.html` — every chapter in the library, searchable, each linking to its anchor. |
| **Guides** | 205 `.html` files, one per technology. |
| **Category pages** | 14 `cat-<id>.html` pages, one per catalog category, linked from the index tiles and the header Categories dropdown. |
| **Launcher** | `CMD.bat` — runs `start`, opening `index.html` in the default browser. |
| **Shared CSS** | `assets/shell.css` — brand tokens, guide chrome, nav, scrollbars. |
| **Hub CSS** | `assets/hub.css` — the two hub pages and the 14 category pages. Loaded *in addition to* `shell.css`. |
| **Shared JS** | `assets/shell.js` — TOC, search, theme, progress, back-to-top, nav. |
| **Hub JS** | `assets/hub.js` — the two hub pages and the 14 category pages. |
| **Brand art** | `assets/brand/logo.png`, `assets/brand/hero.jpg`, rebuilt by `assets/brand/build-assets.ps1`. |
| **SEO** | `robots.txt`, `sitemap.xml`, `manifest.json`, `llms.txt` at the repo root. |
| **Fonts** | JetBrains Sans + Mono, base64-embedded inside `shell.css`. |
| **Icons / icon font** | `assets/fontawesome/` — offline Font Awesome Free 6.7.2 (`css/all.min.css` + `webfonts/`), imported at the top of `shell.css`; no CDN. Maps are `GUIDE_ICONS` / `CAT_ICONS` in `shell.js`. |
| **Task tracking** | `TODOS.md` — the master work list (DONE / ONGOING / PENDING). Read it before starting work; update it when done. |
| **Temp / build work** | `build/` — scripts in `build/`, scratch in `build/tmp/`, backups in `build/bak/`. Never outside this repo. |

## Task Tracking — TODOS.md

**`TODOS.md` is the master work list and the source of truth for state.**

- Every piece of work — feature, fix, wiring, cleanup — is recorded there under **DONE** (dated), **ONGOING** (in flight, with owner), or **PENDING** (queued, with its blocker).
- This file holds the *invariants*; `TODOS.md` holds *what is being built right now*.
- An agent starting work: read `TODOS.md` first, pick the task, move it to ONGOING while you work.
- An agent finishing work: close the task in `TODOS.md` in the same change — untracked work gets redone or lost.
- New tasks never bypass `TODOS.md`; if it is not noted there, it does not exist.

## File-Naming Convention

- All-lowercase, hyphen-separated: `laravel-vue.html`, `dotnet-vue.html`, `vue-nuxt-capacitor.html`
- One file = one technology/topic
- `<title>` follows `"<Subject> - <Descriptor>"`, unique across all 221 pages

## Anatomy of a Guide File

```
<!DOCTYPE html>
<html lang="en" data-theme="dark" data-mode="default">
<head>
  <!-- 1. ${seoHead}: title, description, canonical, OG, Twitter, favicon,
          manifest, theme-color and JSON-LD. See "SEO" below.
          Emitted by build/seo.js - never hand-edit. -->
  <meta charset="UTF-8">
  <meta name="viewport" ...>
  <link rel="stylesheet" href="assets/shell.css">      <!-- not inline CSS -->
  <!-- 2. tiny inline <script> that resolves BOTH saved axes before first paint:
          data-theme (light|dark) and data-mode (one of ten). Both attributes
          are also on <html> so the page is correct with no JS at all. -->
</head>
<body>
  <!-- 3. <header class="top"> — burger, the brand lockup, nav, the theme
          toggle, and the colour-mode button beside it (#modeBtn + #modePop).
          The lockup is byte-identical on all pages. -->
  <!-- 4. <aside id="sidebar"> — TOC pre-rendered as <nav id="toc"> -->
  <main id="content">
    <h1 class="am-band">          <!-- the page's single h1; see "Headings" -->
    <section class="chapter">
      <h2 id=".." data-toc>Top-level section</h2>
      <div class="ch-toc">...</div>
      <h3 id=".." data-toc>Sub-section</h3>
      <h4>Minor heading</h4>
      <div class="codeWrap"><pre><code>…</code></pre></div>
      <div class="tip|warn|note">…</div>
      <div class="ex">…</div>
    </section>
  </main>
  <button id="toTop" class="to-top">…</button>          <!-- floating; see below -->
  <footer>…</footer>
  <script src="assets/shell.js" defer></script>
</body>
</html>
```

## Critical Invariants

When editing or creating a guide, **never break these**:

1. **Colours come from tokens.** Never hard-code a colour; use `var(--*)`. Every token has a `[data-theme="dark"]` counterpart. The only exemptions are the four wordmark declarations in the split-gradient block, which reproduce the artwork.
2. **Header lockup is identical on all 221 pages.** `logo.png` → `Amin` → `360iT` → chevron → page name. Edit it in `assets/shell.css` and the generators, never one file.
3. **Class prefix is `am-`, tokens are `--am-*`.** The old `w3-` / `--ws-` prefixes are gone.
4. **Code blocks**: `<div class="codeWrap"><pre><code>…</code></pre></div>`, entity-escaped once, never hand-highlighted. See "The codeWrap contract" below — the opener, the closer and the *element* all have to agree.
5. **Callouts**: only `tip` / `warn` / `note`.
6. **Shared shell**: CSS and JS live in `assets/shell.css` / `assets/shell.js`. Never fork copies into a page.
7. **Generated pages come from generators.** `index.html`, `topics.html` and four guides are built. Edit the generator, never the output.

## The codeWrap contract

A code block is only a code block if all four of these hold. Each one has
shipped broken at least once, and **each failure is invisible in a browser**,
because a mis-nested `<pre>` still renders its text — it just loses the box.

| | Rule | What breaks if you ignore it |
|---|---|---|
| opener | `<div class="codeWrap"><pre><code>` on one line | A `<p class="codeWrap">` opener parses as a `<p>` that the parser closes at `<pre>`; the block loses the scrollbar, border and radius |
| closer | `</code></pre></div>` | A missing opener leaves the sample as bare page text with an orphaned closer |
| balance | openers == closers | One extra closer is a whole code sample rendered as prose |
| element | always `div`, never `p` | a `<p>` cannot contain `<pre>` |

### `data-toc` must END at whitespace or `>`

Three headings in `idea-to-deploy.html` shipped as `<h3 id="ch2-spikes" data-toc">`
— a stray quote. The browser reads that as an attribute literally named
`data-toc"`, so `hasAttribute('data-toc')` is **false**, and any runtime
`[data-toc]` query silently misses the heading.

It survived because nothing was reading the attribute: the sidebar is fully
pre-rendered and `shell.js` never queries `data-toc`. It also survived every
check, because a check for `data-toc` matches the **prefix** of `data-toc"`.
Anchor on the terminator instead:

```js
/<h3 [^>]*\sdata-toc(?=[\s>])/g     // correct
/<h3 [^>]*data-toc/g                // passes on the broken form
```

A regex that cannot fail on the defect it is meant to catch is not a check.
Verify a tightened check by re-injecting the original fault into a copy and
confirming it now fails.

Count a block as `/<div class="codeWrap"><pre><code>/g`, **not**
`/class="codeWrap"/g`. The naive form matches the literal string inside a sample
that demonstrates this very markup — `package-publishing.html` shows the
library's section anatomy — and reports a phantom extra block.

Two consequences worth knowing:

- **`check-codeesc.js` cannot see a non-canonical block.** It scans canonical
  openers only, so 14 unescaped Dart generics (`List<Entry>`,
  `State<AppShell>`) sat inside flutter's 28 `<p class="codeWrap">` blocks for
  months without a single failure. Fixing the element surfaced all 14 at once.
- **A band count is only true if the markup is canonical.** With 28 blocks
  mis-nested, `flutter.html` claimed 424 samples and had 396. Both numbers were
  defensible on their own; only one of them was what the reader sees.

## Headings

**Every page has exactly one `<h1>`, and it is the first heading in `<main>`.**

- Guides and the two hub pages carry a **visible** title band:
  ```html
  <h1 class="am-band">
    <span class="am-band-t">Flutter</span>
    <span class="am-band-s">20 chapters · 175 topics · 245 code samples · works offline</span>
  </h1>
  ```
  It sits immediately after `<main id="content">`, before the first `<h2>`, and is styled by `.am-band` in `shell.css`.
- Historically 56 of 58 pages had no `<h1>` at all and jumped straight to `<h2>`. Do not reintroduce that.
- `.vh` (visually hidden) exists for text that must be announced but not seen — used once, to separate the site name from the page name in the lockup so a screen reader does not read "Amin360iTFlutter".

### Bypass blocks

Every page opens with a skip link, and it is the **first focusable element** in
`<body>`:

```html
<a class="am-skip" href="#content">Skip to content</a>
```

This is WCAG 2.4.1, and it is not theoretical here: the header carries a burger,
the logo, a Guides mega menu listing all 205 guides, a Categories dropdown
listing all 14 category pages, the mode control and the
theme toggle, so a keyboard user otherwise tabs through roughly a hundred stops
before reaching the first heading.

Three things are load-bearing:

- **It is off-screen, not `display:none`.** `.am-skip` uses
  `transform:translateY(-200%)` and moves to `0` on `:focus`. `display:none`
  or `visibility:hidden` removes it from the tab order entirely, which is the
  opposite of the point.
- **The target must exist on every page.** Guides have `main#content`. The two
  hubs carry `<main class="am-main">` and were given `id="content"` so every
  content page has exactly one skip target.
- **`main#content` carries `scroll-margin-top`.** The header is sticky, so a
  bare jump lands the first heading underneath it.

Icon-only buttons carry a real `aria-label`, never only `title` — a title is an
unreliable accessible name and is not exposed on touch. Decorative SVGs carry
`aria-hidden="true"`; `#themeBtn` also carries `aria-pressed` because it toggles
state.

### What the band counts actually mean

The three numbers are not three ways of saying the same thing, and the
definitions are not written down anywhere else:

| Band word | Counts | Flutter reads |
|---|---|---|
| `chapters` | `<h2 data-toc>` | 20 |
| `topics` | **chapters + subsections** — `h2` *and* `h3` together | 175 = 20 + 155 |
| `code samples` | canonical `codeWrap` blocks | 424 |

`topics` is the one that gets misread. It is *not* the subsection count on its
own, so comparing it against `<h3>` alone reports a false mismatch on all 204
guides. Library-wide the two happen to coincide — 3,686 chapters + 18,336
subsections = 22,022 — which is why `topics.html`'s "22,022 topics" and the sum of
every band's `topics` agree, and why a per-guide mismatch means only one thing:
that guide's chapter or subsection count is wrong.

Recompute rather than hand-edit. `build/tmp/make-index.js` writes the whole
table from disk; `check-guide.js` fails a guide whose band disagrees with it.

## Brand (Amin360iT)

The site is themed from two brand assets. **Do not substitute colours by eye — sample them from the artwork.**

| Asset | Use |
|---|---|
| `assets/brand/logo.png` | The `A360` mark in the header. Trimmed to its content box, 160 px tall, transparent. `alt=""` because the site name sits beside it as real text. |
| `assets/brand/hero.jpg` | The key visual. **Not** a page background — it is the `og:image` and the JSON-LD `image`. Kept on disk; see "Why the hero is text-only". |

Source art at the repo root: `amin360it-logo.png`, `Amin360iT BG (2).png`. Do not delete them. The processed files are 46 KB + 116 KB versus 2 MB of source; regenerate with `assets/brand/build-assets.ps1` (PowerShell + System.Drawing).

**Sampled ramp** — the whole palette:

| Role | Hex | Source |
|---|---|---|
| deep navy | `#021336` | key-visual background field |
| navy | `#011842` | key visual |
| mid navy | `#012A66` | key visual |
| brand blue | `#034DB8` | wave reflection |
| azure | `#009CFF` | brightest blue in the mark |
| cyan-blue | `#00A6FE` | `360iT` wordmark gradient |
| **brand cyan** | `#00D1FF` | accent cyan |
| highlight cyan | `#00F7FF` | wordmark highlight |

**The two-token rule.** Never reach for one "brand colour":

- `--accent` carries **text** on the page background, chosen for contrast. Light `#0b5fbf`, dark `#4dd2ff`.
- `--brand` carries **surfaces**: button fills, the active sidebar row, heading rules. `--brand-ink` is whatever reads on it — white on the light theme's `#0267b2`, deep navy `#03203f` on the dark theme's `#00d1ff`. The split exists because `#00F7FF` is only 2.1:1 against white and cannot carry body text.

### Brand rules

1. **Dark is the default.** The key visual is a dark navy field, so a first-time visitor gets dark: `<html data-theme="dark">` and a pre-paint fallback of `'dark'`. A theme the reader picked is stored under `amin360it-theme` and always wins. If you add a page, copy the pre-paint script from a sibling — do not write `prefers-color-scheme` back into the fallback.
2. **Contrast is computed, not assumed.** After changing any token, run `contrast.js`. All pairs clear WCAG AA (4.5:1 text, 3:1 UI edges) in both themes. Current worst case: 5.69:1 light, 8.58:1 dark.
3. **The wordmark is split to match the artwork.** Markup is `logo-brand > logo-b1 + logo-b2`. Two protections:
   - It re-declares `font-family: var(--font-sans)`. The repo styles `.logo` in `--font-mono` (shared rule with `h1..h4` and `.btn`), but the artwork is sans, and mono fights the tight letter-spacing. The override out-specifies that rule 21 to 10.
   - **The gradient must never make the text invisible.** `-webkit-text-fill-color: transparent` renders the wordmark as *nothing* where `background-clip: text` is unsupported, because the fill colour overrides `color`. So `.logo-b2` carries a solid `color` as its base state and the gradient is applied **only inside `@supports ((-webkit-background-clip:text) or (background-clip:text))`**. Use `background-image`, never the `background` shorthand — it can reset `background-clip` in some engines. Verify with `verifywordmark.js`.
4. **The logo mark is artwork, not a UI colour.** It is mostly light cyan: faint on paper, dull on navy. It is tuned per theme by `--brand-logo-filter` (darken + saturate on light, lift on dark). Change the token, not the `filter` declaration, or the themes drift apart.
5. **The back-to-top button is styled only by `.to-top`, never `.btn`.** `header.top .btn` carries `height:100%`; on a `position:fixed` element that resolves to full viewport height. Keep them separate.
6. **Never de-duplicate words blindly.** `AAAA` (the IPv6 DNS record type), `PyPy` and `mutmut` genuinely repeat. A blanket fix turns them into `A`, `Py` and `mut`. `doubledfix.js` carries an explicit allow-list; extend it, do not remove it.
7. **No literal `{` or `}` in any CSS comment.** Five verifiers count braces with a naive loop that does not skip comments, so one brace inside a comment makes all of them report the 775 KB stylesheet as unbalanced. This cost a real detour: the mode-control block documented `::-webkit-scrollbar {` in prose and broke the brace check. `modecss.js` reports both counts for exactly this reason.

## Colour Modes

The site has **two independent axes**, not one:

| Attribute | Values | Meaning |
|---|---|---|
| `data-theme` | `light` \| `dark` | the **lightness** axis. Unchanged since launch. |
| `data-mode` | `default`, `nord`, `dracula`, `tokyo`, `rose`, `gruvbox`, `mocha`, `solar`, `paper`, `midnight` | the **colour** axis. Ten palette families, each with its own light and dark variant. |

Keeping them orthogonal is deliberate. Folding them together would have meant either twenty `data-theme` values — breaking the pre-paint script and every page's markup — or discarding the two-valued attribute that the checks below depend on. Orthogonal, a new mode is one palette block and nothing else changes.

- **Storage**: `amin360it-theme` and `amin360it-mode`, both read by the pre-paint bootstrap in `<head>`.
- **Defaults**: dark and `default`. A first-time visitor sees exactly what they saw before the modes existed.
- **Control**: `#modeBtn` sits beside `#themeBtn` in the header. Its popover (`#modePop`) is built by `shell.js` from its own `MODES` array, so the ten rows are not duplicated across 74 pages and cannot drift from the CSS.
- **Source of truth**: `build/modes.js`. Each palette is 14 hand-picked **anchors** (hues); the other 21 tokens are derived by one documented rule each. Every text-bearing token is then *solved* against the surface it is painted on, so the anchors express hue and the generator guarantees contrast.
- **Generated into `assets/shell.css`** as the last block, twenty blocks of 35 tokens. Not a second stylesheet: `seoverify.js` asserts an exact head-tag count per page, so a `<link>` would fail 74 pages for no benefit.

### The code-block bug this fixed

Light mode had **no light code theme at all**. `:root` — which *is* the light theme — declared `--code-bg: #0a1a33`, a dark navy, and `--code-text`, `--code-s`, `--code-k` and `--code-n` were **byte-identical** to the dark theme's values. Five of the seven code tokens were dead tokens, and the block never changed appearance when the theme flipped.

Both axes are now correct independently: `:root` carries a real light code block and `html[data-theme="dark"]` a dark one, so a page with no `data-mode`, no JavaScript, or a blocked `localStorage` read is still correct. The mode blocks override a correct base rather than masking a wrong one. `verifymodes.js` asserts exactly this.

### Rules for modes

1. **Change `modes.js`, never `shell.css` by hand.** The palette region is generated. Re-run `node modes.js --write`.
2. **Anchors are hues; `reconcile()` owns contrast.** If a mode fails, move an anchor rather than typing a hex into the output.
3. **Every block declares all 35 tokens.** A mode that declares 34 is a half-switched page, which looks like a bug report and is impossible to diagnose later.
4. **A mode id lives in three places**: `PALETTES` in `modes.js`, `MODES` in `assets/shell.js`, and an `html[data-mode="…"]` selector in `shell.css`. Nothing compares them except `verifymodes.js`. Run it.
5. **The generators must carry both axes.** `gen2.js` and `buildhub.js` emit `data-mode="default"` on `<html>`, the two-axis bootstrap, and the mode button. Editing a generated page directly is lost on the next build.
6. **Match the file's tight brace style for `::-webkit-scrollbar`.** `verifyscroll.js` now tolerates whitespace, but the convention is no space before the brace.
7. **The colour-mode control is generated by `build/modecss.js`, not hand-written.** `modecss.js` replaces its own block on each run and appends it at the end of the sheet, so edits made directly to `.mode-*` in `shell.css` are lost. It truncates from its own marker comment to EOF and **refuses** if the tail no longer contains everything it introduced — so anything appended after that block must be moved, not just re-saved.

### The header control order is pinned by CSS, not DOM

The three right-hand controls — `#themeBtn` (light/dark), `.mode-wrap` (the mode dropdown) and the injected `#favBtn` (saved star) — are pinned explicitly with `order`, because DOM order differs between the hub and the guides:

```
header.top #burger{order:-1;}   header.top .spacer{flex:1; order:1;}
header.top .logo{order:0;}     header.top #themeBtn{order:2;}
header.top .topnav{order:0;}   header.top .mode-wrap{order:3;}
                                 header.top #favBtn{order:4;}
```

`.mode-wrap` had **no** `order` of its own. It therefore inherited `0` and rendered among the left-hand items, putting the mode dropdown to the **left** of the light/dark button with the expanding gap between them — visually "the dropdown sits before the toggle", which is the opposite of the intent. A missing declaration silently joining the wrong group is the whole failure mode here; an absent `order` is never an error.

Note `.mode-wrap > .btn`, `#themeBtn` and `#favBtn` all resolve `height:100%` from `header.top .btn`, and `.mode-wrap` carries `align-self:stretch` for the same reason. If you ever move the popover anchor, re-check that the popover's `right:0` still resolves against `.mode-wrap`. The star is injected by `shell.js`, never written into a page: its DOM sibling order is irrelevant as long as `order:4` stays.

### Header mega menus: Guides + Categories

`assets/shell.js` builds the top navigation once for every page and moves
`#topnav` immediately after the lockup, before `.spacer`, so the spacer keeps
pushing the right-hand controls over on both hub and guide headers. Two menus
are built from the same `GUIDES_CATALOG` that feeds `index.html`:

- **Guides** (`#tnGuidesBtn`, `.tn-mega-panel`) is the mega menu. It is a fixed
  four-column panel of all 204 guide links grouped by the 14 top-level
  categories, with a filter box at the top and an "All guides and topics" link
  at the bottom. Columns flow in balanced CSS columns (`columns:4`,
  `break-inside:avoid`), not a grid.
- **Categories** (`#tnCatsBtn`, `.tn-cat-menu`) is the top-level category list:
  one link per `cat-<id>.html` with a guide count, and an `active` state on the
  current category page.

Both open on hover and click, close on Escape, outside click and focus-out,
and their panels sit at `z-index:70` above the sticky header (`60`). Below
1100px the top bar hides and the header shows the burger on the left and the
Guides button on the right. `assets/shell.js` builds both mobile panels from
the same catalog, and they stay different on purpose: the left panel links to
the 14 category pages (on index/category/search pages as the Browse drawer, and
on guides/favorites as an expandable "Category pages" block above the chapter
TOC), while the right Guides panel lists all 205 guides in expandable category
groups with `<details>` plus a live filter. Every guide and category link shows
its icon, and every icon is capped at `1em` so it never exceeds its title.
Pressing Escape, a close button, the backdrop or resizing above 1100px closes an
open panel and releases the scroll lock.

Icons are **Font Awesome Free 6.7.2, stored offline** under
`assets/fontawesome/` (`css/all.min.css` + `webfonts/`) and imported once at
the top of `assets/shell.css`; there is no CDN. `GUIDE_ICONS` and `CAT_ICONS`
in `assets/shell.js` map each guide/category to a Font Awesome class string;
`iconSvg()` returns an `<i>` for those and keeps SVG inline only for small UI
glyphs. To add or change an icon, edit the map; do not overwrite the icon class
when hydrating, because `classList.add('am-glyph')` preserves the FA class.

Category pages (`cat-<id>.html`) are generated from the catalog by
`build/newguides/xx-wire-hubs.js`. They copy the hub header/footer byte for byte,
carry `main#content` so the skip target exists, and are excluded from the guide
counts and validators by the `cat-` prefix (`fix-index-counts.js`,
`make-index.js`, `run-all-guides.js`, `searchindex.json` includes them as
category entries). The index tiles link to them.

### Why the hero is text-only

The hero deliberately does **not** use `hero.jpg` as a background. That image has the logo, the wordmark, the tagline and all four pillars baked into its pixels, so using it repeated the entire brand block about 100 px below the header. It also cost 116 KB, needed a 78–94 % black scrim to stay readable — which hid the globe and the waves — and its baked-in white text forced the hero dark in **both** themes, so light mode could never apply. The brand is carried by the header lockup instead, and the eyebrow is the one place the tagline appears. `hero.jpg` is still the social-card image.

## Scrollbars

Themed once in `assets/shell.css`, for two engines:

- **Firefox**: `scrollbar-width: thin` + `scrollbar-color` on `html` and on every scrolling region.
- **Chromium / WebKit**: the `::-webkit-scrollbar` family — track, thumb, corner, hover, active.

Tokens: `--scroll-size`, `--scroll-size-h` (theme-invariant, `:root` only), and `--scroll-track`, `--scroll-thumb`, `--scroll-thumb-hov`, `--scroll-thumb-active`, `--scroll-thumb-border` (both themes).

Covered regions: `nav#toc`, `.topnav .tn-scroll`, `.am-side-nav`, `.am-drawer`, `.mnav-body`, `.am-tlist`, `.codeWrap pre`, `.table-scroll`, `table`, `.mode-pop`.

**Adding a scrolling region means adding it to both groups in the same block.** Do not add a private scrollbar rule elsewhere. The thumb **must clear 3:1 against its own track** (WCAG 1.4.11) or it is invisible to anyone with low vision — that is why `--scroll-thumb` is a full brand blue rather than a tint. The base themes are 8.81:1 light and 12.61:1 dark; `modes.js` solves every mode to at least 3.1:1. Verify with `verifyscroll.js`.

## Corner Scale

Every control is rounded on one three-step scale, declared once in `:root`:

| Token | Value | For |
|---|---|---|
| `--radius-xs` | `3px` | inline `code`, badges, tiny counts, swatches, colour-mode dots |
| `--radius` | `4px` | **the control radius** — buttons, inputs, chips, cards, tiles, icon squares |
| `--radius-lg` | `5px` | large surfaces — code blocks, tables, popovers, chapter TOCs, bands |

**Use `var(--radius)`, never a literal.** The two stylesheets previously carried nine different values — 0, 2, 3, 4, 5, 6, 8, 10 and 12px — and the *spread* was the defect, not any one value: a 3px chip beside a 6px button beside a 12px popover reads as three unrelated components rather than one library. Every individual value was legal CSS, so nothing caught it. `verifyradius.js` now asserts all 43 declarations are on the scale.

Three things are **deliberately not** on the scale, and each is a shape rather than a missed rounding:

- `.to-top` at `50%`, `.am-pill` at `999px`, `.am-chip-n` and every scrollbar thumb at `99px` — circular controls.
- `header.top .btn` at `0` — flush with the header edge; a rounded corner there would expose the page behind it.

These tokens live in `:root` and **must not** appear in any of the 20 palette blocks. A corner is not a colour: it does not change with the theme or the colour mode, and a mode that redefines it is a bug waiting to happen. `verifymodes.js` only checks that `:root` is *missing* no palette token, so adding non-palette tokens there is safe and `modes.js` stays untouched.

## Per-chapter Contents

Every chapter with sub-headings carries a `.ch-toc` block directly after its `<h2>`: a `.ch-toc-head` button that toggles `.collapsed`, and a `.ch-toc-list` of links. It is pre-rendered into all 205 guides, with `shell.js` building it at runtime only as a fallback.

The list is **vertical, one entry per line**, with a spine-and-node rail drawn in CSS. It was once `grid-template-columns:repeat(auto-fill,minmax(280px,1fr))`, which is wrong here: a chapter's contents is a *sequence* (3.1, then 3.2), and a row-flowing grid put 3.1 beside 3.3, so reading order stopped matching document order — and every individual declaration was legal CSS, so nothing caught it.

### Invariants

`.ch-toc-list` must agree with the chapter's own `h3[data-toc]` headings:

1. **Order** — document order, no exceptions.
2. **Completeness** — every `h3[data-toc]` is listed exactly once.
3. **Number parity** — an entry's section number equals its heading's. Twelve `vuejs` chapters leave the number out of both the heading and the sidebar on purpose; a number the entry already carries is kept.
4. **Entries are plain text.** A heading may carry `<code>` (`php.html`'s "The type system and `strict_types`"); a navigation label must not, or it is the one entry that renders differently.
5. **Text may be abbreviated** — "11.5 Dates, numbers and plurals" for a heading reading "Dates, times, numbers and currency" is fine. Numbers may not.

### Hover underline: there isn't one

Contents entries are **never** underlined — not at rest, not on hover. This block was once the other way round, and the rule was defended here for a long time on the grounds that every other link in the library underlines. That reasoning was wrong, and it is worth recording why it was wrong, because the same argument will be made again.

The argument was: prose links underline, so a Contents entry should too, or it is the odd one out. But prose and navigation are different objects. In a paragraph a link has to be recognisable *before* the reader reaches it, because the surrounding text is what they are reading. A Contents entry has no such problem: the entire row is the hit target, every sibling row is a link too, and they are all one colour, so there is nothing to disambiguate. What the underline bought was nothing; what it cost was visible — a line under each of twelve stacked labels reads as a ruled table and buries the spine-and-node rail, which is the only thing carrying the sequence.

So the hover signal is carried three ways instead of one: the row fills with `--accent-soft`, the text lifts to `--text`, and the node fills with `--accent`. `text-decoration: none` is declared explicitly rather than left to inherit, because the block sits inside `main#content` and must stay immune to a future change to the prose scope.

The sidebar `nav#toc a` and `.topnav .tn-link` never underlined either, for the neighbouring reason that both fill the entire row with `--brand` and switch the text to `--brand-ink`, so a line under the text would be invisible against it.

`verifychtoc.js` now asserts the **inverse** of what it used to: it fails if an underline reappears in any state, and it also fails on a leftover `transition: text-decoration-color`, because a transitioned decoration with no decoration is the signature of this rule being half-reverted.

**Do not hand-edit these blocks.** Regenerate them: `node fixtoc.js --write` rebuilds every block from its chapter's headings, and `node fixnumbers.js --write` resequences a chapter's `h2.N` headings and syncs the sidebar when sections have been removed and the numbers were never closed up. Both are dry-run by default. Verify with `verifychtoc.js`.

Both tools use **function** replacements (`s.replace(x, () => y)`). A string replacement interprets `$'`, `$&`, `$1` and `$$`, and these files are full of code samples — `dart.html` contains a Dart regex literal `r'^\d+$'`. Passing a string once appended the rest of the file to four chapters: `dart.html` went 378 KB → 671 KB with 14 duplicate heading ids. `verify.js`'s duplicate-id check is what caught it.

## SEO

Everything is generated. **Never hand-edit a `<title>`, description or canonical tag.**

Source of truth is `build/seo-config.json` (outside the repo):

```json
{
  "siteUrl": "https://amin360it.github.io/quick-guides",
  "ogImage": "assets/brand/hero.jpg",
  "themeColorDark": "#03122f",
  "datePublished": "2026-01-01",
  "dateModified": "2026-10-02"
}
```

Change `siteUrl` there and re-run the generators. It feeds canonical, `og:url`, `robots.txt` and `sitemap.xml`.

**`build/seo.js`** is the single builder, used by `gen2.js`, `buildhub.js` and `seopatch.js`, so a tag cannot drift between pages. Per page it emits:

- `<title>` — unique, 20–65 chars
- `<meta name="description">` — unique, 148–156 chars (measured, not estimated)
- `rel="canonical"`, `robots`, `author`, two `theme-color` (one per scheme), inline-SVG `icon` and `apple-touch-icon`, `rel="manifest"`
- full Open Graph incl. `og:image:width/height/alt`, and `article:*` on guides
- full Twitter / X card, `summary_large_image`
- JSON-LD — `TechArticle` + `hasPart` per chapter + `BreadcrumbList` on guides; `WebSite` (with `SearchAction`) + `CollectionPage` + `ItemList` + `BreadcrumbList` on the hubs

Root files: `robots.txt` (allow all, explicit AI-crawler groups, sitemap), `sitemap.xml` (221 URLs, hubs weighted highest), `manifest.json`, `llms.txt` (the catalog as a Markdown map for LLM crawlers, generated by `build/tmp/make-llms.js`).

### Every title-shaped field must be unique

The library contains **same-subject pairs** — `aspnet-core` / `aspnet-core-advanced`, `laravel` / `laravel13-advanced`. Both were once shipped with `og:title` "ASP.NET Core 10" / "Laravel 13", a visible h1 band of "ASP.NET Core 10", and a `TechArticle.name` of "ASP.NET Core 10". No check caught it, because only `<title>` and the description were being tested for uniqueness.

**Every field that names the page now carries the full unique `browserTitle`, never the stripped subject:**

| Field | Source |
|---|---|
| `<title>` | `browserTitle` |
| `og:title`, `twitter:title` | `browserTitle` |
| `TechArticle.headline`, `.name` | `browserTitle` |
| breadcrumb level 3 | `browserTitle` |
| visible `.am-band` h1 | subject + distinguishing word |

That is why `seo.js` resolves `ogTitle` as `page.ogTitle || page.browserTitle || page.title` — a caller that omits `ogTitle` gets a unique value. **Do not pass a stripped subject as `ogTitle`.** `buildhub.js` is the one place that still does, which is safe because the two hub titles are distinct.

The visible h1 is the exception: a bare subject reads better than a full title, so the **primary** guide keeps it (`ASP.NET Core 10`) and a **companion** guide appends its distinguishing word (`ASP.NET Core 10 — Advanced`). The word is taken from the descriptor in the `<title>`, not hard-coded, so a new pair is handled automatically.

`seoverify.js` asserts uniqueness on titles, descriptions, `og:title`, `twitter:title` and h1 band labels. If you add a guide, that is the check that will tell you.

Verify with `seoverify.js`. It enforces 24 head tags per page, title and description uniqueness, description length, JSON-LD validity and node types, sitemap completeness, exactly one title/description/canonical per page, and an `h1` before the first `h2`.

**Off-page SEO is not something code can do.** The library was built to open from disk; it only exists to a search engine once served from the real domain. Then: submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools, and earn links. On-page work is the half that is in scope here. AI crawlers get the same treatment - explicit groups in `robots.txt` and an `llms.txt` map - with no ranking guarantee: answer engines retrieve and cite, they have no #1 spot.

## Adding a New Guide

1. Copy an existing guide as a template.
2. Replace `<title>`, the body content and the `chapter` sections.
3. Keep the header lockup byte-identical and add a `.am-band` `<h1>`.
4. Keep **both** axis attributes and both header controls. Copy them from a
   sibling, do not retype them:
   - `<html lang="en" data-theme="dark" data-mode="default">`
   - the two-axis pre-paint `<script>` in `<head>`
   - `<div class="mode-wrap">` with `#modeBtn` and `#modePop`, after `#themeBtn`
5. Do **not** inline or fork `shell.css` / `shell.js`.
6. Pre-render the sidebar `<nav id="toc">` and each chapter's `<div class="ch-toc">` from the `data-toc` headings.
7. Link it from `index.html` and from `topics.html` — then run `seopatch.js` for the SEO block and the sitemap entry.
8. Add it to the `GUIDES` array in `assets/shell.js`.
9. Add it to the AGENTS.md file index.
10. Run `verifymodes.js` and confirm it still passes.

## Rebuilding Generated Pages

| Output | Built by | From |
|---|---|---|
| `capacitor.html`, `vue-nuxt-capacitor.html`, `dart.html`, `flutter.html` | `gen2.js` | `build/<name>/*.html` fragments + `meta.json` |
| `index.html`, `topics.html` | `buildhub.js` | `build/hub.json` + `build/new4.chapters.json` |
| the other 52 guides | `seopatch.js` | edited in place, once |

Order matters: `gen2.js` and `buildhub.js` regenerate their outputs, so **any manual edit to a generated page is lost on the next build.** The 52 non-generated guides are patched in place by `seopatch.js`, which is idempotent — it skips a page whose `<head>` already has a canonical.

`hub.json` and `new4.chapters.json` are extracted snapshots. If a guide's headings change, re-extract before rebuilding, or the hub's chapter links drift from the guides.

## Verifiers

Run from `build/`. All must pass before a change is done.

| Script | Checks |
|---|---|
| `finalcheck.js` | **does not exist here** — would check 220 pages: brand tokens + contrast, lockup uniformity, theme default, back-to-top, links/anchors, index-nav-disk parity, TOCs, hub leanness, CSS integrity |
| `seoverify.js` | SEO: 24 head tags per page, uniqueness, description length, JSON-LD, sitemap, one `h1` before the first `h2` |
| `verifyhub.js` | Hub selector/JS alignment, tag balance, styled classes, resolvable hrefs |
| `verifymodes.js` | Ten colour modes consistent across `modes.js`, `shell.js` and `shell.css`; 20 palette blocks of 35 tokens; the base `:root` / dark blocks correct **without** `data-mode`; both generators carry both axes; cascade order |
| `verifyradius.js` | Corner scale: every `border-radius` in both sheets is one of the three declared tokens or an intentional circular shape; no palette block redefines a radius |
| `verifychtoc.js` | Per-chapter Contents block: is vertical, spine and node drawn, **no underline in any state**, focus ring inset against `overflow:hidden`, touch targets; and across all guides — every href resolves, no duplicate target, every entry plain text, entry number matches its heading, every `h3[data-toc]` listed, correct order |
| `verify.js <file>` | One guide: shell wiring, TOC↔heading parity, duplicate ids, dead anchors, single escaping, callout classes |
| `verifyscroll.js` | Scrollbar tokens, both engines, every region, thumb/track contrast |
| `verifywordmark.js` | Split wordmark: typeface, specificity, `@supports` guard, fallbacks |
| `respcheck.js` | Responsive nav rules, drawer reset, 44 px touch targets |
| `contrast.js` | WCAG AA for every brand pair, both themes |
| `toccheck.js` / `navcheck.js` | Pre-rendered TOCs complete; top nav matches disk |
| `audit2.js` | Whole-repo link and anchor integrity |
| `verifydoubled.js` | No unexpected doubled prose words remain |
| `codeesc.js` | Every code sample in every guide: a literal tag inside one is parsed as markup, a doubly-escaped entity renders as entity text, a bare ampersand is invalid. `&amp;amp;` is always an error; `&amp;lt;` is a warning, because a sample *demonstrating* escaped output must write it doubly |
| `depthcheck.js` | Depth: prose bytes, code-sample count and nesting per section, per guide and library-wide. Ratchets against `depth-baseline.json` and fails only on a regression |
| `veriflinks.js` | Prose-link treatment: the resting underline clears 3:1 and the hover colour 4.5:1 in **all 22 palettes**; `:visited` spends no contrast; the rule is scoped away from the chrome links |
| `tagcheck.js` | Tag nesting by stack, for every tag: a `</td>` where a `</th>` belongs reports nine faults, only the first of which is real. Resyncs at a mismatch so one fault cannot hide the rest |
| `mainopen.js` | Every guide closes its `<main id="content">`. A guide whose `main` is unclosed reports **zero** headings, which is indistinguishable from a guide that has none |
| `repeats.js` | No code sample contains a second copy of its own opening text. The invariant check for anything that rewrites a guide — see "Repair tools" |
| `closefix.js` / `dropstray.js` | Repair a misclosed callout or a stray closer, asserting the exact byte change and refusing to write if it differs |
| `codeesc.js --fix` | Escapes literal tags and bare ampersands in code samples, refusing any block that would shrink |

### The checks that live here, not in `build/`

Most of the table above names a script under `build/` that **does not exist in
this checkout** — `finalcheck.js`, `seoverify.js`, `verifychtoc.js`,
`contrast.js`, `depthcheck.js` and the rest. Do not go looking for them, and do
not assume their invariants are being enforced. The checks that actually run
here are in `agent_scripts/` and `build/tmp/`, and they cover less.

| Script | Checks |
|---|---|
| `agent_scripts/check-guide.js <file>` | Per guide: one `h1`, `h2`==sections, every `h2`/`h3` carries `data-toc`, one `nav#toc`, one `ch-toc` per section, no heading closed by the wrong tag, no duplicate element ids, sidebar chapter parity, all three band counts, description length, and double-escaped entities that are **not** inside a `<code>` span or a code sample |
| `agent_scripts/check-codeesc.js --all` | Every code sample in every guide for raw `<` and bare `&`. Scans **canonical openers only** — see "The codeWrap contract" |
| `agent_scripts/validate-fragment.js <frag>` | A build fragment before it is spliced into a guide |
| `build/tmp/run-all-guides.js` | Runs `check-guide.js` across all 204 guides and summarises |
| `build/tmp/check-links.js` | Link and anchor integrity, with code samples stripped first — otherwise every sample's own `href="app/tokens.css"` reads as broken |
| `build/tmp/check-modes4.js` | All 20 palette blocks declare exactly the base palette's 35 tokens, no more and no fewer |
| `build/tmp/contrast.js` | WCAG AA on the brand pairs and the scrollbar thumb, both themes |
| `build/tmp/check-css3.js` | Any declaration hard-coding a hex instead of a token, ignoring `--token:` definitions and the wordmark exemptions |
| `build/tmp/make-index.js` | Regenerates the File Index table from disk |
| `build/tmp/audit-a11y.js` | Every guide: skip link, `main#content`, `aria-label` on the icon buttons, `aria-expanded` on the mode button, `aria-label` on the sidebar, `lang`, viewport |
| `build/tmp/audit-chtoc.js` | Per chapter: every `h3[data-toc]` listed in its Contents block exactly once, in document order; sidebar chapters and anchors resolve |
| `build/tmp/audit-quotes.js` | No stray quote inside a `data-*` attribute — the `data-toc"` trap |
| `build/tmp/test-mobile-fa.js` | Headless Chrome check at 320–1440px: offline Font Awesome loads, 204 guide + 14 category icons render, every icon is ≤ its title, mega/left/right mobile panels open and close, filters and expandable groups work, no horizontal overflow, and all guide/category links resolve |

`check-guide.js` had two counting bugs worth remembering, both fixed here and
both of which pointed at innocent pages:

- **Code samples.** It counted `/class="codeWrap"/`, which matches the literal
  string inside the anatomy sample in `package-publishing.html`. Now counts
  canonical openers, which also catches a malformed one.
- **Double-escaped entities.** It failed any occurrence, so 9 guides failed for
  text that is *deliberately* demonstrating escaping — every one either inside a
  `<code>` span or inside a sample. Now classified: a defect is one in running
  prose outside both. It surfaced exactly one genuine inconsistency
  (`sqlserver.html` naming entities in prose where every other guide wraps the
  token in `<code>`), which is now consistent.

## Repair tools

A tool that rewrites a guide is more dangerous than a tool that reads one,
because a defect in it is invisible in its own output and lands in the shipped
library. `codeesc.js --fix` did that here, and the cost was a day.

**`build/tmp/expand-patch.js <guide> <edits.js> [--write]`** is the tool for
deepening a compressed chapter. The edits file exports `[{ id, lead, tail }]`:
prose inserted after the section's `</h3>` and before the section's trailing
whitespace, keyed by heading id. Heading ids and text are never touched, so the
sidebar, the `ch-toc` block and the band's `topics` figure stay valid; without
new samples the `code samples` figure is unchanged too. It asserts the h2, h3,
sample and chapter counts and the whole h3 id sequence are identical before and
after, and that the file grew by exactly the bytes inserted. Two guards exist
because both faults shipped for a minute during its own development: `\sid=`
matches nothing when the id is a heading's *first* attribute (a heading with
`data-toc` first and `id` second would still match, which is why this hid), and
inserting after the opening tag rather than after `</h3>` puts the prose inside
the heading while every count still passes.

The bug was one missing field. It pushed a hit with no `len`, and the
replacement was

```js
out = out[0:at] + escapeAttrs(out.slice(at, at + hit.len)) + out.slice(at + hit.len)
```

`slice(x, undefined)` is `slice(x, 0)`, and `slice(NaN)` is `slice(0)` — so
`slice(at, NaN)` returned nothing and `slice(NaN)` returned **the whole sample**.
Every application re-emitted the file's content behind itself. Run twice over a
sample with two bare ampersands, it produced four copies; across 6,158 samples
it produced 587 duplicated blocks and deleted real text in the process.

Nothing caught it. `verify.js` checks the section skeleton, `finalcheck.js`
checks links and tokens, `tagcheck.js` found the document *consistently* nested
because a stray `</div>` closes a real `<div>`, and a browser silently
reparents misclosed content so the page still looked right.

Four rules follow, and they are why `repeats.js` exists:

1. **Every replacement carries its own length.** Never rely on a length being
   present. `hit.len === undefined` must not be able to reach `slice`.
2. **Drop overlapping hits before writing.** An ampersand can sit inside a
   tag's own span, and two hits describing overlapping text will delete the
   wrong number of bytes once one of them has been rewritten.
3. **Never `slice(x, NaN)`, and never `slice` from a computed offset without
   asserting it.** `String.prototype.slice` treats `NaN` as `0` rather than
   throwing, so a bad offset silently becomes "from the start" or "empty".
4. **Check the invariant, not the intent.** `repeats.js` asserts that no code
   sample contains two copies of its own first 200 characters. Run it after any
   tool that writes to a guide, not only after the ones you expect to change
   something.

### Every repair tool asserts its own effect

Rule 4 is about what the tool did not intend to touch. There is a fifth rule,
about the tool doing exactly what it intended — and it is the one that was
learned the hard way, because four successive repair tools for the same
one-character class of fault each got it wrong in a different direction:

| Attempt | How it went wrong |
|---|---|
| repair by line-ending pattern | over-corrected a multi-line callout and closed a container that was already closed |
| repair by stack walk, stopping at the first mismatch | a file with several faults got none of them fixed |
| repair with a truncated closer match | matched every correct header cell as well, so 155 good ones became `</th>>` |
| repair with no check on the result | wrote a **zero-byte** `javascript.html` and reported success |

So `closefix.js`, `dropstray.js` and `codeesc.js --fix` all refuse to write
unless the file's size moved by exactly the amount the intended edits imply:
`</p>` → `</div>` is +2 bytes per fix; dropping a line is that line's length;
escaping can only ever grow a file, so a block that shrinks is refused
outright. `dropstray.js` takes a **line number** rather than a pattern, because
a line that is only `</div>` is normal and every pattern version of "remove the
stray closer" either removed a legitimate one or removed nothing.

**Take a full snapshot before running any tool that writes.** `build/bak-green/`
holds the last state that passed the whole suite, all 63 pages plus
`assets/`. `sizes.js` compares the file index against the pages on disk and is
the cheapest early signal that something has been doubled or emptied.

Recovery notes, because the shape of the damage decides the shape of the fix:

- **`undup.js`** collapses a duplicated sample back to one copy. The copy
  boundaries are decidable from the file alone — a re-emitted copy can only
  start where the sample's own opening text already appears — so the copy length
  is the common gap between boundaries, and the surviving text is the *most
  common* copy rather than the first. It **refuses** a block where no two
  windows match, because that means the bug deleted a tail and arithmetic
  cannot bring it back. A wrong collapse loses a real sample; a left duplicate
  loses nothing.
- **`usewindow.js` / `repairblock.js`** handle the three blocks arithmetic
  cannot: a nested duplication, where the widest window between two boundaries
  is the only complete copy, and a sample whose deletions landed in a different
  place in each copy — where the last run through the sample is the whole one.
- **Generated guides are free.** `gen-all.js` rebuilds the nine guides that come
  from `build/<key>/`, so damage to them is undone by regenerating. Fixes belong
  in the **fragments**, not the output, or the next build loses them.
- **A patched-in-place guide needs a backup before any repair tool runs.**
  `wpb.bak`, `php.html.bak` and `tnb.bak` are older than the guides they
  shadow — restoring one of them silently rolled a guide back by a chapter.

### What `repeats.js` found

The duplication was not only today's. `fixdoublescape.js` and
`patchdoublescape.js`, both written on 2 October, had left **every** code sample
in `sqlserver.html`, `postgresql.html` and `vuejs.html` holding a second copy
of itself — 587 blocks in all. `sqlserver.html` was recorded in the file index
at 1,981 KB and is 918 KB now; `postgresql.html` went from 926 KB to 509 KB;
`vuejs.html` from 1,332 KB to 613 KB. Nothing noticed, because a duplicated
sample is still a valid, readable sample.

So the file index in this document was, until `writeindex.js` regenerated it,
recording damage rather than size. `sizes.js` compares the table against the
pages on disk and is the check that a repair tool has not quietly doubled a
guide again.

## Depth

**Depth is the specification, not chapter count.** A guide with 40 sections of
600 bytes is a worse guide than one with 15 sections of 3,000, and nothing in
the suite used to notice. `depthcheck.js` measures it and ratchets it.

Measured **prose only** — code blocks and tables are stripped before counting,
because a section that is long because it embeds a large code sample is not a
deep section. Getting this wrong initially reported `csharp.html` as healthy at
3.5 KB per section when its prose median was 826 bytes.

| Floor | Value | Why that number |
|---|---|---|
| Prose per section | 1,500 B | `python.html`'s median is 2,402 B and **not one** of its 112 sections falls under 600. 1,500 is a floor, not a target. |
| Code samples | 2 | `html`, `css` and `javascript` each averaged under one per section. A construct shown but never run is a description. |
| Nested sub-headings | 1 | `h4` **or** `h5`. The library had 0.22 per section and **zero `h5` elements across 63 pages**. |

Exemptions are narrow and listed in the script: a glossary, an orientation
page, a further-reading list. Padding those would make them worse.

### Nesting needed a level to exist

There were **zero `h5` elements in 63 pages** and no CSS rule for one, so a
guide could not express a third level of nesting at all. `h5` is now styled —
smaller and dimmer than `h4`, so the eye reads depth rather than another peer
heading.

`data-toc` stays on `h2`/`h3` **only**. `verifychtoc.js` asserts every
`h3[data-toc]` appears in the Contents block, so tagging `h4` would expand all
971 blocks at once. Nav stays three deep, as MDN does.

### Rewriting a section: `patchsec.js`

Never retype a whole section by hand to deepen it. `node patchsec.js
<guide.html> <edits.js>` replaces whole `h3` sections **by id**, from a data
file exporting `[{ id, html }]`.

It exists because the first attempt at this work corrupted a chapter, and
every guard in it is there because of a specific failure:

- **Stops at `</section>`, not just the next heading.** The last subsection of
  a chapter otherwise ran its span straight through `</section><section>` and
  swallowed the next chapter's opening tag. `html.html` went from 12 chapter
  sections to 11; `verify.js` caught it.
- **Applies back to front.** Spans are measured against the original string,
  so once one section changes length every later offset is wrong. The sections
  do not overlap, so replacing the last one first leaves earlier offsets valid.
- **Checks every id before writing anything**, so a typo in the last edit
  cannot leave a file half-patched.
- **Duplicate ids are counted only on real elements.** Matching `id="..."`
  counted ids inside code samples, where no element exists, and rejected three
  batches of valid work over the ordinary names `email`, `qty` and `confirm`.
- **The skeleton check covers structure only** — sections, `h2`, `h3`,
  `</section>`, `ch-toc`. Code blocks and tables were in that list first and
  aborted legitimate rewrites: adding a code sample or a table is the entire
  point.
- **Function replacers everywhere**, per the `fixtoc.js` rule.
- **Backups go to `build/bak-depth/`, never beside the guide.** A `.html` file
  in the repo root is part of the shipped library; a backup left there was
  picked up by `depthcheck.js` and the library silently grew a duplicate page.

### Writing an edits file: `lint-edits.js`

The edits files are JS template literals, so a **literal backtick inside a
code sample terminates the string** and the file will not load. Every
`${` inside a code sample must be written `\${`, and every backtick that is
content rather than a delimiter must be written `` \` ``.

`node lint-edits.js <edits.js>` reports every occurrence at once — the
first version only reported the first, so each fix revealed the next.

**`--fix` removes placeholder elements only.** It used to strip stray
backticks as well, and that was destructive: on the JavaScript edits it
removed the backticks from every template-literal sample, which then left
their `${` interpolating and silently destroyed the most topic-relevant
examples in the file. A backtick in a code sample is legitimate content; only
the template delimiter is not, and the two cannot be told apart by pattern.

**Write scratch scripts with the editor, not a PowerShell here-string.**
Three separate times a `@'...'@` heredoc silently altered a character —
turning a `>` into nothing, mangling an entity, escaping one backtick in a
pair but not the other. Every one of them looked like a mistake in the
content when it was a mistake in the transport.

**A code sample that claims to work should be executed.** An HTML-escaping
sample written to avoid a double-escape passed `verify.js` and produced
`&undefined;` for every double quote, because the object key was a
two-character string. Extracting the block, unescaping it and calling it
found it in one run. `fixesc2.js` does exactly this before it writes.

## File Index

204 guides, 22022 topics, 35352 code samples, ~76 MB. The **Guide** column is the visible h1 band. Measured 2026-12-31 by `build/tmp/make-index.js`, which counts a topic as a chapter plus its subsections and a code sample as a well-formed `<div class="codeWrap"><pre><code>` block.

| File | Guide | Chapters | Topics | Code | Size |
|---|---|---:|---:|---:|---:|
| `dotnet-vue.html` | .NET Core + Vue | 18 | 68 | 34 | 84 KB |
| `2d-game-development.html` | 2D Game Development | 20 | 120 | 200 | 388 KB |
| `3d-game-development.html` | 3D Game Development | 20 | 120 | 200 | 388 KB |
| `aamarpay.html` | AamarPay | 20 | 120 | 200 | 368 KB |
| `actix-web.html` | Actix Web | 5 | 24 | 38 | 39 KB |
| `adonisjs.html` | AdonisJS | 28 | 168 | 280 | 594 KB |
| `db-design.html` | Advanced Database System Design | 19 | 135 | 182 | 927 KB |
| `adyen.html` | Adyen | 20 | 120 | 200 | 364 KB |
| `ai-engineering.html` | AI Engineering | 18 | 119 | 93 | 215 KB |
| `ai-models.html` | AI Models | 14 | 74 | 110 | 252 KB |
| `ai-tools.html` | AI Tools | 28 | 168 | 280 | 572 KB |
| `alpinejs.html` | Alpine.js | 12 | 63 | 43 | 97 KB |
| `angular.html` | Angular | 28 | 168 | 280 | 589 KB |
| `angularjs.html` | AngularJS | 28 | 168 | 280 | 604 KB |
| `kafka.html` | Apache Kafka | 28 | 168 | 280 | 576 KB |
| `api-design.html` | API Design | 13 | 120 | 349 | 612 KB |
| `aspnet-core.html` | ASP.NET Core 10 | 11 | 63 | 91 | 160 KB |
| `aspnet-core-advanced.html` | ASP.NET Core 10 — Advanced | 19 | 133 | 263 | 329 KB |
| `authorize-net.html` | Authorize.Net | 20 | 120 | 200 | 371 KB |
| `aws.html` | AWS | 20 | 120 | 200 | 368 KB |
| `axios.html` | Axios | 12 | 59 | 40 | 93 KB |
| `axum.html` | Axum | 5 | 24 | 38 | 43 KB |
| `bkash.html` | bKash | 28 | 168 | 280 | 506 KB |
| `blazor.html` | Blazor | 20 | 119 | 109 | 241 KB |
| `bootstrap5.html` | Bootstrap 5 | 13 | 68 | 49 | 109 KB |
| `braintree.html` | Braintree | 20 | 120 | 200 | 367 KB |
| `electron-apps.html` | Building Service Apps with Electron | 7 | 40 | 69 | 87 KB |
| `bun.html` | Bun | 10 | 47 | 56 | 106 KB |
| `c-programming.html` | C Programming | 12 | 60 | 95 | 445 KB |
| `winforms-wpf.html` | C# .NET 10 Desktop | 13 | 85 | 82 | 205 KB |
| `csharp.html` | C# 14 &amp; .NET 10 | 20 | 154 | 257 | 988 KB |
| `cpp-programming.html` | C++ Programming | 9 | 34 | 49 | 243 KB |
| `capacitor.html` | Capacitor | 17 | 106 | 143 | 208 KB |
| `ccna.html` | CCNA | 20 | 120 | 200 | 357 KB |
| `ccnp.html` | CCNP Enterprise | 20 | 120 | 200 | 361 KB |
| `chatgpt.html` | ChatGPT | 11 | 45 | 23 | 104 KB |
| `checkout-com.html` | Checkout.com | 20 | 120 | 200 | 369 KB |
| `cicd.html` | CI/CD | 18 | 68 | 20 | 78 KB |
| `cisco.html` | Cisco | 20 | 120 | 200 | 355 KB |
| `cisco-packet-tracer.html` | Cisco Packet Tracer | 20 | 120 | 200 | 362 KB |
| `claude.html` | Claude | 10 | 52 | 24 | 112 KB |
| `cod-online.html` | COD Online | 20 | 120 | 200 | 378 KB |
| `cpanel.html` | cPanel and WHM | 8 | 56 | 77 | 214 KB |
| `css.html` | CSS3 | 13 | 65 | 210 | 353 KB |
| `cybersecurity.html` | Cybersecurity | 20 | 120 | 200 | 342 KB |
| `dart.html` | Dart 3 | 17 | 155 | 703 | 1569 KB |
| `data-center-networking.html` | Data Center Networking | 20 | 120 | 200 | 363 KB |
| `data-science.html` | Data Science | 20 | 120 | 200 | 405 KB |
| `dsa.html` | Data Structures &amp; Algorithms | 20 | 120 | 200 | 421 KB |
| `database-design-relational.html` | Database Design Relational | 28 | 168 | 280 | 611 KB |
| `database.html` | Databases | 19 | 86 | 44 | 113 KB |
| `digital-marketing.html` | Digital Marketing | 7 | 41 | 71 | 101 KB |
| `django.html` | Django | 28 | 168 | 280 | 570 KB |
| `docker.html` | Docker | 28 | 168 | 280 | 574 KB |
| `docker-compose.html` | Docker Compose | 13 | 60 | 61 | 114 KB |
| `domains-hosting.html` | Domains and Hosting | 20 | 125 | 70 | 220 KB |
| `ejs.html` | EJS | 28 | 168 | 280 | 580 KB |
| `ejs-express.html` | EJS + Express | 28 | 168 | 280 | 594 KB |
| `elasticsearch.html` | Elasticsearch | 28 | 168 | 280 | 572 KB |
| `electron-js.html` | Electron JS | 28 | 168 | 280 | 600 KB |
| `enterprise-network-building.html` | Enterprise Network Building | 20 | 120 | 200 | 374 KB |
| `excel.html` | Excel | 28 | 168 | 280 | 574 KB |
| `flutter.html` | Flutter | 20 | 175 | 424 | 1497 KB |
| `flutterwave.html` | Flutterwave | 14 | 84 | 140 | 263 KB |
| `fontawesome-icons.html` | Font Awesome &amp; Material Icons | 10 | 46 | 67 | 114 KB |
| `free-fire-online.html` | Free Fire Online | 20 | 120 | 200 | 369 KB |
| `game-data.html` | Game Data &amp; Persistence | 20 | 120 | 200 | 367 KB |
| `game-development.html` | Game Development | 20 | 120 | 200 | 392 KB |
| `game-engines.html` | Game Engines &amp; Tools | 20 | 120 | 200 | 386 KB |
| `game-security.html` | Game Security &amp; Anti-Cheat | 20 | 120 | 200 | 371 KB |
| `game-servers.html` | Game Server Systems | 20 | 120 | 200 | 384 KB |
| `game-studio.html` | Game Studio &amp; Production | 20 | 120 | 200 | 374 KB |
| `gen-ai.html` | Gen AI | 20 | 120 | 200 | 390 KB |
| `git-github.html` | Git and GitHub | 7 | 49 | 74 | 265 KB |
| `go-advanced.html` | Go Advanced | 28 | 168 | 280 | 566 KB |
| `go-frameworks.html` | Go Frameworks | 28 | 168 | 280 | 563 KB |
| `go-programming.html` | Go Programming | 10 | 36 | 51 | 256 KB |
| `google-sheets.html` | Google Sheets | 20 | 120 | 200 | 376 KB |
| `gta-online.html` | GTA Online | 20 | 120 | 200 | 379 KB |
| `html.html` | HTML5 | 12 | 63 | 129 | 298 KB |
| `idea-to-deploy.html` | Idea to Deploy | 20 | 140 | 181 | 1008 KB |
| `identity-security.html` | Identity and Secrets | 28 | 168 | 280 | 586 KB |
| `intro-to-html-css.html` | Intro to HTML &amp; CSS | 20 | 120 | 200 | 377 KB |
| `intro-to-programming.html` | Intro to Programming | 20 | 120 | 200 | 422 KB |
| `it-infrastructure.html` | IT Infrastructure System Design Guide | 20 | 79 | 19 | 98 KB |
| `java.html` | Java | 17 | 90 | 158 | 349 KB |
| `javascript.html` | JavaScript &amp; ES6+ | 14 | 82 | 255 | 475 KB |
| `jquery.html` | jQuery | 11 | 57 | 36 | 88 KB |
| `jsp.html` | JSP &amp; Servlets | 13 | 65 | 151 | 313 KB |
| `klarna.html` | Klarna | 14 | 84 | 140 | 260 KB |
| `kotlin.html` | Kotlin | 28 | 168 | 280 | 577 KB |
| `kubernetes.html` | Kubernetes | 28 | 168 | 280 | 574 KB |
| `laravel-vue.html` | Laravel + Vue | 18 | 67 | 35 | 78 KB |
| `laravel.html` | Laravel 13 | 18 | 75 | 43 | 91 KB |
| `laravel13-advanced.html` | Laravel 13 — Advanced | 20 | 120 | 146 | 335 KB |
| `laravel-blade.html` | Laravel Blade | 20 | 140 | 295 | 922 KB |
| `leaf-mvc.html` | Leaf PHP MVC | 20 | 120 | 210 | 478 KB |
| `linux-shell.html` | Linux Bash and Shell Scripting | 10 | 54 | 91 | 156 KB |
| `memcached.html` | Memcached | 28 | 168 | 280 | 556 KB |
| `microservices.html` | Microservices | 16 | 81 | 106 | 375 KB |
| `midjourney.html` | Midjourney | 10 | 50 | 33 | 101 KB |
| `mikrotik.html` | MikroTik | 20 | 120 | 200 | 356 KB |
| `mongodb.html` | MongoDB | 13 | 76 | 48 | 105 KB |
| `multiplayer-games.html` | Multiplayer Games | 20 | 120 | 200 | 385 KB |
| `mysql.html` | MySQL 9 | 8 | 57 | 73 | 271 KB |
| `n8n.html` | n8n | 12 | 68 | 120 | 232 KB |
| `nagad.html` | Nagad | 28 | 168 | 280 | 505 KB |
| `netlify.html` | Netlify | 8 | 57 | 80 | 270 KB |
| `network-cabling.html` | Network Cabling | 20 | 120 | 200 | 360 KB |
| `network-operations.html` | Network Operations | 20 | 120 | 200 | 363 KB |
| `network-security.html` | Network Security | 20 | 120 | 200 | 359 KB |
| `network-design.html` | Network System Design Guide | 21 | 90 | 47 | 112 KB |
| `networking-basics.html` | Networking Basics | 20 | 120 | 200 | 368 KB |
| `nextjs.html` | Next.js 15 | 6 | 48 | 127 | 176 KB |
| `nginx-haproxy.html` | Nginx and HAProxy | 28 | 168 | 280 | 575 KB |
| `nodejs.html` | Node.js | 14 | 75 | 119 | 248 KB |
| `nodejs-advanced.html` | Node.js Advanced | 28 | 168 | 280 | 579 KB |
| `numpy.html` | NumPy | 20 | 120 | 200 | 393 KB |
| `nuxtjs.html` | NuxtJS | 12 | 66 | 45 | 96 KB |
| `observability.html` | Observability | 28 | 168 | 280 | 583 KB |
| `offline-games.html` | Offline Games | 20 | 120 | 200 | 378 KB |
| `offline-payments.html` | Offline Payments | 20 | 120 | 200 | 367 KB |
| `oracle-sql.html` | Oracle SQL | 14 | 82 | 133 | 255 KB |
| `pandas.html` | Pandas | 20 | 120 | 200 | 449 KB |
| `payment-integration.html` | Payment Integration | 28 | 168 | 280 | 508 KB |
| `payments.html` | Payments | 28 | 168 | 280 | 505 KB |
| `payoneer.html` | Payoneer | 20 | 120 | 200 | 366 KB |
| `paypal.html` | PayPal | 28 | 168 | 280 | 506 KB |
| `paystack.html` | Paystack | 14 | 84 | 140 | 261 KB |
| `php.html` | PHP 8.5 | 15 | 116 | 106 | 458 KB |
| `php-oop-mysql.html` | PHP OOP and MySQL | 20 | 120 | 93 | 322 KB |
| `hardware-interfaces.html` | Port API and Hardware Access | 5 | 24 | 54 | 148 KB |
| `portwallet.html` | PortWallet | 14 | 84 | 140 | 263 KB |
| `postgresql.html` | PostgreSQL 18 | 14 | 98 | 150 | 511 KB |
| `power-bi.html` | Power BI | 20 | 120 | 200 | 367 KB |
| `package-publishing.html` | Publishing &amp; Deployment | 12 | 119 | 356 | 508 KB |
| `python.html` | Python 3.14 | 18 | 130 | 228 | 814 KB |
| `python-advanced.html` | Python Advanced | 28 | 168 | 280 | 576 KB |
| `pytorch.html` | PyTorch | 20 | 120 | 200 | 440 KB |
| `r-programming.html` | R Programming | 7 | 39 | 67 | 89 KB |
| `rabbitmq.html` | RabbitMQ | 28 | 168 | 280 | 589 KB |
| `razorpay.html` | Razorpay | 20 | 120 | 200 | 366 KB |
| `react.html` | React 19 | 20 | 144 | 198 | 442 KB |
| `react-advanced.html` | React Advanced | 28 | 168 | 280 | 608 KB |
| `react-native.html` | React Native | 8 | 45 | 73 | 194 KB |
| `redis.html` | Redis | 28 | 168 | 280 | 547 KB |
| `rocket.html` | Rocket | 5 | 24 | 38 | 38 KB |
| `rocket-dbbl.html` | Rocket (DBBL) | 20 | 120 | 200 | 370 KB |
| `routing-switching.html` | Routing and Switching | 20 | 120 | 200 | 360 KB |
| `rust-programming.html` | Rust | 7 | 37 | 93 | 120 KB |
| `salvo.html` | Salvo | 5 | 24 | 38 | 38 KB |
| `sass.html` | Sass | 20 | 120 | 200 | 369 KB |
| `scipy.html` | SciPy | 20 | 120 | 200 | 423 KB |
| `servers.html` | Servers | 32 | 135 | 44 | 153 KB |
| `shurjopay.html` | ShurjoPay | 20 | 120 | 200 | 368 KB |
| `single-player-games.html` | Single-Player Games | 20 | 120 | 200 | 386 KB |
| `skrill.html` | Skrill | 14 | 84 | 140 | 261 KB |
| `architecture.html` | Software Architecture Design Guide | 19 | 77 | 21 | 100 KB |
| `software-design.html` | Software Design | 10 | 70 | 102 | 345 KB |
| `software-engineering.html` | Software Engineering — Self-Paced Bachelor’s Guide | 40 | 277 | 579 | 2739 KB |
| `spring-boot.html` | Spring Boot | 14 | 79 | 133 | 426 KB |
| `sqlserver.html` | SQL Server 2025 &amp; T-SQL | 15 | 119 | 284 | 922 KB |
| `square.html` | Square | 20 | 120 | 200 | 365 KB |
| `sslcommerz.html` | SSLCommerz | 28 | 168 | 280 | 511 KB |
| `static-dynamic-website-development.html` | Static and Dynamic Website Development | 7 | 39 | 96 | 103 KB |
| `stripe.html` | Stripe | 28 | 168 | 280 | 506 KB |
| `svelte.html` | Svelte | 12 | 65 | 47 | 92 KB |
| `sveltekit.html` | SvelteKit | 12 | 64 | 52 | 88 KB |
| `swift.html` | Swift | 20 | 120 | 200 | 367 KB |
| `system-design.html` | System Design | 14 | 98 | 181 | 658 KB |
| `system-design-mastery.html` | System Design Mastery | 25 | 202 | 266 | 719 KB |
| `system-design-scale.html` | System Design Scale | 28 | 168 | 280 | 589 KB |
| `tap-mcash.html` | Tap and mCash | 14 | 84 | 140 | 264 KB |
| `tech-networking.html` | Tech Networking | 23 | 114 | 68 | 192 KB |
| `terraform.html` | Terraform | 28 | 168 | 280 | 566 KB |
| `typescript.html` | TypeScript | 13 | 72 | 50 | 98 KB |
| `ui-ux-graphics.html` | UI / UX Design | 8 | 46 | 91 | 167 KB |
| `ui-ux.html` | UI/UX Design — Self-Paced Bachelor’s Guide | 30 | 188 | 328 | 1764 KB |
| `upay.html` | Upay (UCB) | 14 | 84 | 140 | 263 KB |
| `vercel.html` | Vercel | 7 | 49 | 81 | 219 KB |
| `verifone-2checkout.html` | Verifone (2Checkout) | 14 | 84 | 140 | 269 KB |
| `vm.html` | Virtual Machines | 28 | 168 | 280 | 566 KB |
| `vue-nuxt-capacitor.html` | Vue + Nuxt | 15 | 98 | 154 | 224 KB |
| `vuejs.html` | Vue 3 | 16 | 112 | 100 | 615 KB |
| `w3-css.html` | W3.CSS | 20 | 120 | 200 | 406 KB |
| `wan-sdwan.html` | WAN and SD-WAN | 20 | 120 | 200 | 355 KB |
| `warp.html` | Warp | 5 | 24 | 38 | 38 KB |
| `webapp-design.html` | Web App Design | 7 | 37 | 63 | 93 KB |
| `web-app-development.html` | Web App Development | 7 | 35 | 87 | 134 KB |
| `website-webapp-deployment.html` | Website and Web App Deployment | 7 | 38 | 68 | 83 KB |
| `website-design.html` | Website Design | 7 | 41 | 69 | 91 KB |
| `website-development.html` | Website Development | 7 | 41 | 86 | 107 KB |
| `website-seo.html` | Website SEO | 8 | 41 | 70 | 81 KB |
| `windows-batch.html` | Windows Batch Scripting | 8 | 40 | 96 | 99 KB |
| `powershell-scripting.html` | Windows PowerShell Scripting | 8 | 44 | 84 | 119 KB |
| `wireless-networking.html` | Wireless Networking | 20 | 120 | 200 | 363 KB |
| `woocommerce.html` | WooCommerce | 28 | 168 | 280 | 468 KB |
| `woocommerce-plugin.html` | WooCommerce Extensions | 20 | 120 | 200 | 330 KB |
| `woocommerce-payments.html` | WooCommerce Gateways | 20 | 120 | 200 | 340 KB |
| `woocommerce-theme.html` | WooCommerce Themes | 20 | 120 | 200 | 332 KB |
| `wordpress.html` | WordPress | 14 | 97 | 220 | 618 KB |
| `wp-plugin.html` | WordPress Plugin Development | 21 | 152 | 204 | 662 KB |
| `wp-theme.html` | WordPress Theme Development | 20 | 120 | 87 | 249 KB |
| `worldpay.html` | Worldpay | 14 | 84 | 140 | 261 KB |

## Tech Stack Summary

- **HTML5** — semantic sections, ARIA-friendly
- **CSS3** — custom properties, flexbox/grid, no framework
- **Vanilla JS (ES6+)** — no dependencies, no bundler
- **Fonts** — JetBrains Sans/Mono, base64-embedded
- **Code highlighting** — runtime regex highlighter in `shell.js`, span classes `c`/`s`/`n`/`k`
- **Brand imagery** — `assets/brand/logo.png`, `assets/brand/hero.jpg` only

## What NOT to Do

- No npm packages, frameworks or CDN links.
- No build step in the shipped output.
- Never inline CSS/JS into a page — use the shared assets.
- Never rename a CSS custom property without updating both theme blocks.
- Never hand-wrap `<span class="c|s|n|k">` in code blocks.
- Never pass already-escaped text to `seo.esc()`. It escapes whatever it is given, so handing it a title read straight out of `<title>` produced `&amp;amp;` in 12 page heads. Decode first, then escape. `seoverify.js` checks for this.
- Never double-escape entities (`&amp;lt;`); single-escape only.
- Never hand-edit a generated page.
- Never hard-code the site URL — change `seo-config.json`.
- Never delete `amin360it-logo.png` or `Amin360iT BG (2).png`; they are the brand source art.