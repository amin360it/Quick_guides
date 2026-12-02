# Final Update Plan - 1 December 2026

**Program:** add a **Payments & Commerce** guide group, one page per payment
system, plus WooCommerce store/theme/plugin/payments coverage.

**Baseline:** 128 guides, 130 pages, 12,736 topics, 19,946 code samples, ~48 MB.
**Cutoff for every "current release" claim:** 2026-12-01.
**Program status:** complete - all 31 pages authored, wired, signed off, and
code-sample accuracy audited on 2026-12-02.

---

## 0. Final state

| Metric | Before | After |
|---|---:|---:|
| Guides | 128 | 159 |
| Pages (2 hubs + guides) | 130 | 161 |
| HTML files on disk (incl. search/favorites) | 130 | 163 |
| Chapters | 2,147 | 2,777 |
| Subsections | 10,589 | 13,739 |
| Topics (chapters + subsections) | 12,736 | 16,516 |
| Code samples | 19,946 | 26,246 |
| Exercise sets | 881 | 892 |
| Index cards | 128 | 159 |
| Sitemap URLs | 130 | 161 |
| Search-index guides | 128 | 159 |
| Approx. size | 48 MB | 59.2 MB |

The 31 new guides contribute **630 chapters, 3,780 topics and 6,300 code
samples**. Tiers: 8 x A, 14 x B, 9 x C.

Surfaces carrying the new group:

- `assets/shell.js` - `payments` catalog group, 31 guide icons, `payments` category icon.
- `index.html` - `#cat-payments` band with 31 cards, `Payments` chip, WordPress cross-link row.
- `topics.html` - rebuilt from disk, 159 guide groups / 16,516 topics, new category pill.
- `assets/hub.js` - generic category filter picks the group up from `data-cat`; no code change needed.
- `searchindex.json`, `sitemap.xml`, `manifest.json`, `AGENTS.md` - regenerated.
- WordPress guides - companion cross-links added to `wordpress.html`, `wp-theme.html`, `wp-plugin.html`.
- `rocket.html` - disambiguation note pointing at `rocket-dbbl.html`.

Interactivity: no Alpine, jQuery or Vue was needed. The hub filter, guide search,
chapter contents and copy buttons already run on the shared zero-dependency
`assets/shell.js` / `assets/hub.js`, so the new pages stay offline and
dependency-free like the rest of the library.

---

## 1. Decisions

| Decision | Value |
|---|---|
| Category id | `payments` |
| Category label | Payments & Commerce |
| Index position | after `#cat-wordpress`, before `#cat-ai` |
| Band hue | `100` (previously unused) |
| Guide count | 31 |
| Canonical WooCommerce home | `#cat-payments` |
| WooCommerce visibility | cross-link rows in **both** `#cat-payments` and `#cat-wordpress`; cards appear once so filter counts stay exact |
| Depth tiers | A = 28 ch / 140 topics / 280 samples; B = 20 / 100 / 200; C = 14 / 70 / 140 |
| Prose floor | 1,500 B per section, 2 code samples per section, at least 1 nested heading |
| Docs policy | provider documentation only, exact version + access date, no unsourced "latest" |
| Live calls | none; every sample is offline-safe and marked sandbox where it matters |

---

## 2. Roster and final status

Status values: `todo` - `data` - `generated` - `wired` - `verified`.
Every page below reached **verified**: markup counts match its tier, and the
shared surfaces list it on card, catalog, icon, topics, sitemap and search index.

### Cross-cutting - 3

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 1 | `payments.html` | Payment Systems Engineering | A | verified |
| 2 | `payment-integration.html` | Gateway Integration Patterns | A | verified |
| 3 | `offline-payments.html` | Bank Transfer, COD and Manual Reconciliation | B | verified |

### Bangladesh - 9

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 4 | `bkash.html` | bKash PGW | A | verified |
| 5 | `nagad.html` | Nagad | A | verified |
| 6 | `rocket-dbbl.html` | Rocket (DBBL) | B | verified |
| 7 | `upay.html` | Upay (UCB) | C | verified |
| 8 | `sslcommerz.html` | SSLCommerz | A | verified |
| 9 | `aamarpay.html` | AamarPay | B | verified |
| 10 | `shurjopay.html` | ShurjoPay | B | verified |
| 11 | `portwallet.html` | PortWallet | C | verified |
| 12 | `tap-mcash.html` | Tap and mCash | C | verified |

### Global - 15

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 13 | `stripe.html` | Stripe | A | verified |
| 14 | `paypal.html` | PayPal | A | verified |
| 15 | `payoneer.html` | Payoneer | B | verified |
| 16 | `adyen.html` | Adyen | B | verified |
| 17 | `square.html` | Square | B | verified |
| 18 | `braintree.html` | Braintree | B | verified |
| 19 | `authorize-net.html` | Authorize.Net | B | verified |
| 20 | `checkout-com.html` | Checkout.com | B | verified |
| 21 | `razorpay.html` | Razorpay | B | verified |
| 22 | `verifone-2checkout.html` | Verifone (2Checkout) | C | verified |
| 23 | `skrill.html` | Skrill | C | verified |
| 24 | `worldpay.html` | Worldpay | C | verified |
| 25 | `paystack.html` | Paystack | C | verified |
| 26 | `flutterwave.html` | Flutterwave | C | verified |
| 27 | `klarna.html` | Klarna | C | verified |

### Commerce - 4

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 28 | `woocommerce.html` | WooCommerce Store Development | A | verified |
| 29 | `woocommerce-theme.html` | WooCommerce Theme Development | B | verified |
| 30 | `woocommerce-plugin.html` | WooCommerce Extension Development | B | verified |
| 31 | `woocommerce-payments.html` | WooCommerce Payment Gateways | B | verified |

---

## 3. Chapter spine (payment-system pages)

1. Market position and when to use it
2. Account, onboarding, KYC and regulatory scope
3. Credentials, environments and sandbox setup
4. Authentication and token model
5. Payment lifecycle: create, authorise, capture, settle
6. Hosted page, redirect and drop-in integration
7. Server-side direct API integration
8. Client-side integration: web, SPA and mobile
9. Return URL, callback and deep-link handling
10. Webhook and IPN verification
11. Status query and reconciliation
12. Refunds, partial refunds, voids and chargebacks
13. Settlement, fees, payout timing and ledger posting
14. Idempotency, retries and duplicate prevention
15. Failure taxonomy and error mapping
16. Recurring, tokenised and subscription payments
17. Payouts, disbursement and marketplace splits
18. Security: PCI scope, secret handling, signature checks, fraud
19. Testing: sandbox, simulators, test cards and contract tests
20. Go-live checklist and provider certification
21. Operations: monitoring, alerting and support escalation
22. Framework recipes: Laravel, Node, Django, ASP.NET, Flutter
23. Multi-currency, rounding and FX
24. Transaction limits and velocity rules
25. Disputes, chargebacks and evidence packs
26. Customer support and refund policy
27. Version baseline and deprecation watch
28. Official documentation map and access dates

Variants: wallets add USSD/app flow, MFS limits and disbursement; aggregators add
method routing, EMI and bank lists; global PSPs add 3-D Secure/SCA, multi-currency
and marketplace KYC. Tier C uses the first 14 keys, tier B the first 20; `docs`
is always last.

---

## 4. Pipeline

| Artefact | Purpose |
|---|---|
| `build/newpays/spine.js` | chapter-title templates, A/B/C key lists, store spine, count assertions |
| `build/newpays/snippets.js` | archetype prose and setup/failure code emitters |
| `build/newpays/core.data.js` | `payments`, `payment-integration`, `offline-payments` |
| `build/newpays/bd.data.js` | Bangladesh gateways |
| `build/newpays/global.data.js` | global PSPs |
| `build/newpays/commerce.data.js` | WooCommerce cluster |
| `build/tmp/gen-payments.js` | generator: `--only=<batch>` and `--write`, dry-run by default |
| `build/tmp/wire-payments.js` | index band/chip, topics, shell catalog, icons, search index, sitemap, `AGENTS.md` |
| `build/tmp/recount-chips.js` | recomputes every index chip count from the rendered cards |
| `build/tmp/signoff-payments.js` | per-guide tier, band, title/description and wiring sign-off |

Shared surfaces touched by wiring: `index.html`, `topics.html`, `assets/shell.js`,
`assets/hub.js`, `searchindex.json`, `sitemap.xml`, `AGENTS.md`, `TODOS.md`.

---

## 5. Waves

| Wave | Guides | Gate | Result |
|---|---|---|---|
| 1 | `payments`, `payment-integration`, `offline-payments` | template frozen, all three verified | passed |
| 2 | `bkash`, `nagad`, `sslcommerz` | BD wallet + aggregator proven | passed |
| 3 | `rocket-dbbl`, `upay`, `aamarpay`, `shurjopay`, `portwallet`, `tap-mcash` | BD long tail | passed |
| 4 | `stripe`, `paypal`, `payoneer` | global PSP proven | passed |
| 5a | `adyen`, `square`, `braintree`, `authorize-net`, `checkout-com`, `razorpay` | tier B global | passed |
| 5b | `verifone-2checkout`, `skrill`, `worldpay`, `paystack`, `flutterwave`, `klarna` | tier C global | passed |
| 6 | `woocommerce`, `woocommerce-theme`, `woocommerce-plugin`, `woocommerce-payments` | commerce closure | passed |
| 7 | wiring + cross-links + full-library QA | zero defects | passed |

---

## 6. Verification gates and results

Per guide:

```
node agent_scripts/check-guide.js <file>
node build/tmp/signoff-payments.js
```

Whole library:

```
node build/tmp/run-all-guides.js
node agent_scripts/check-codeesc.js --all
node build/tmp/check-links.js
node build/tmp/audit-chtoc.js
node build/tmp/audit-quotes.js
node build/tmp/audit-a11y.js
node build/tmp/audit-bands.js
node build/tmp/check-seo.js
node agent_scripts/seo-audit.js
node build/tmp/check-modes4.js
node build/tmp/verify-topnav.js
```

Results on 2026-12-01:

| Gate | Result |
|---|---|
| Per-guide sign-off | 31 / 31 pass |
| `run-all-guides.js` | 159 / 159 OK |
| `check-codeesc.js --all` | 26,246 blocks, 0 raw-tag defects, 0 error double-escapes (25 documented warnings) |
| `check-links.js` | 44,443 links, 0 broken |
| `audit-bands.js` | 0 mismatches: 2,777 chapters + 13,739 subsections = 16,516 topics |
| `audit-chtoc.js` / `audit-quotes.js` | 0 problems |
| `audit-a11y.js` | all 159 guides pass |
| `check-seo.js` | 163 pages, 0 problems, 0 duplicate band labels, 34 head tags per guide |
| `seo-audit.js` | 0 problems |
| `check-modes4.js` | 20 palettes, 35 tokens each, 0 mismatches |
| `verify-topnav.js` | 159 catalog entries = 159 guides on disk |
| Index reconciliation | 159 cards, chips All 159 / Payments 31 / WordPress 3 |
| Derived files | sitemap 161 URLs, search index 159 guides, `AGENTS.md` 159 / 16,516 / 26,246 |

---

## 7. Known hazards

1. **`rocket.html` is the Rust framework.** The wallet page is `rocket-dbbl.html`,
   titled with "(DBBL)", and `rocket.html` carries a disambiguation note.
2. **Hand-editing counts drifts.** Chip and band numbers are regenerated from
   disk or from rendered cards, never typed.
3. **Duplicate cards break counts.** WooCommerce cards live in one band only;
   the WordPress band gets a link row.
4. **Script escape traps.** Backticks and `${` inside template-literal content
   are the documented way these generators corrupt a file. Every sample is
   written with double quotes and no interpolation.
5. **Brand casing.** A naive title-case helper turned `bKash` into `BKash`.
   `cap()` now leaves mixed-case first words alone and `lower()` lowercases
   only the first character.
6. **Backups** go to `build/bak/payments-20261201/`, never the repo root.

---

## 8. Per-guide sign-off

Produced by `node build/tmp/signoff-payments.js --md`. Each row confirms: one h1,
tier-exact h2/h3/code counts, one Contents block per chapter, sidebar parity,
band counts, title 20-65 chars, description 148-156 chars, unique title and
description, no `${` or double-escaped entities, and presence on all six shared
surfaces.

| # | Guide | Tier | Chapters | Topics | Code | Size | Sign-off |
|---|---|---|---:|---:|---:|---:|---|
| 1 | `payments.html` | A | 28 | 168 | 280 | 504 KB | verified |
| 2 | `payment-integration.html` | A | 28 | 168 | 280 | 508 KB | verified |
| 3 | `offline-payments.html` | B | 20 | 120 | 200 | 367 KB | verified |
| 4 | `bkash.html` | A | 28 | 168 | 280 | 506 KB | verified |
| 5 | `nagad.html` | A | 28 | 168 | 280 | 505 KB | verified |
| 6 | `rocket-dbbl.html` | B | 20 | 120 | 200 | 370 KB | verified |
| 7 | `upay.html` | C | 14 | 84 | 140 | 263 KB | verified |
| 8 | `sslcommerz.html` | A | 28 | 168 | 280 | 511 KB | verified |
| 9 | `aamarpay.html` | B | 20 | 120 | 200 | 368 KB | verified |
| 10 | `shurjopay.html` | B | 20 | 120 | 200 | 368 KB | verified |
| 11 | `portwallet.html` | C | 14 | 84 | 140 | 263 KB | verified |
| 12 | `tap-mcash.html` | C | 14 | 84 | 140 | 264 KB | verified |
| 13 | `stripe.html` | A | 28 | 168 | 280 | 506 KB | verified |
| 14 | `paypal.html` | A | 28 | 168 | 280 | 506 KB | verified |
| 15 | `payoneer.html` | B | 20 | 120 | 200 | 366 KB | verified |
| 16 | `adyen.html` | B | 20 | 120 | 200 | 364 KB | verified |
| 17 | `square.html` | B | 20 | 120 | 200 | 365 KB | verified |
| 18 | `braintree.html` | B | 20 | 120 | 200 | 367 KB | verified |
| 19 | `authorize-net.html` | B | 20 | 120 | 200 | 371 KB | verified |
| 20 | `checkout-com.html` | B | 20 | 120 | 200 | 369 KB | verified |
| 21 | `razorpay.html` | B | 20 | 120 | 200 | 366 KB | verified |
| 22 | `verifone-2checkout.html` | C | 14 | 84 | 140 | 269 KB | verified |
| 23 | `skrill.html` | C | 14 | 84 | 140 | 261 KB | verified |
| 24 | `worldpay.html` | C | 14 | 84 | 140 | 261 KB | verified |
| 25 | `paystack.html` | C | 14 | 84 | 140 | 261 KB | verified |
| 26 | `flutterwave.html` | C | 14 | 84 | 140 | 263 KB | verified |
| 27 | `klarna.html` | C | 14 | 84 | 140 | 260 KB | verified |
| 28 | `woocommerce.html` | A | 28 | 168 | 280 | 468 KB | verified |
| 29 | `woocommerce-theme.html` | B | 20 | 120 | 200 | 332 KB | verified |
| 30 | `woocommerce-plugin.html` | B | 20 | 120 | 200 | 330 KB | verified |
| 31 | `woocommerce-payments.html` | B | 20 | 120 | 200 | 340 KB | verified |

---

## 9. Progress log

| Date | Wave | Result |
|---|---|---|
| 2026-12-01 | setup | plan written, pipeline scaffolded |
| 2026-12-01 | 1 | `payments`, `payment-integration`, `offline-payments` generated and verified |
| 2026-12-01 | 2 | `bkash`, `nagad`, `sslcommerz` generated and verified |
| 2026-12-01 | 3 | `rocket-dbbl`, `upay`, `aamarpay`, `shurjopay`, `portwallet`, `tap-mcash` generated and verified |
| 2026-12-01 | 4 | `stripe`, `paypal`, `payoneer` generated and verified |
| 2026-12-01 | 5a-5b | 12 remaining global PSP guides generated and verified |
| 2026-12-01 | 6 | 4 WooCommerce guides generated and verified |
| 2026-12-01 | 7 | wired all 31: shell catalog, icons, index band + chips, WordPress cross-links, topics, sitemap (161 URLs), search index, `AGENTS.md` |
| 2026-12-01 | sign-off | 31/31 per-guide audit pass; full library re-gate clean (159/159 guides, 44,443 links, 0 defects) |
| 2026-12-02 | accuracy audit | all 6,300 samples regenerated from lens-aware provider facts; 0 repeated samples per chapter, 1,726 normalised families; full library recheck clean |

---

## 10. Code-sample accuracy audit (2026-12-02)

The first sign-off proved structure, not provider accuracy. A second pass audited
all 6,300 samples in the 31 generated guides for factual endpoint/body errors,
placeholders and irrelevant repetition.

| Problem class | Repair |
|---|---|
| Generic OAuth token calls | bKash now uses `POST /tokenized/checkout/token/grant` with `username`/`password` headers, `app_key`/`app_secret` body and `X-App-Key` on create; other providers keep their own auth contract. |
| Placeholders in runnable paths | Removed `{account}`, `{merchant_id}`, `{id}` and similar unfilled tokens from emitted samples. |
| Wrong capture and amount bodies | Stripe subscriptions, Adyen/Square/Braintree capture flags, Authorize.Net amount/root paths and PayPal capture paths now match the provider contract. |
| Invented capabilities | Mandate, payout and dispute samples fall back to local state/evidence when the provider profile has no such object; Braintree and Skrill webhooks use their real form-field signature models. |
| Irrelevant repetition | Added a lens-aware emitter (`build/newpays/code.js`) so every chapter's five sections get distinct contract, implementation, load, diagnosis and production samples. WooCommerce samples now use real `WC_Product_Attribute` objects and a working cart price override. |

Verification:

| Metric | Before | After |
|---|---:|---:|
| Chapters repeating a sample | 630 / 630 | 0 / 630 |
| Normalised distinct families | 304 | 1,726 |
| Exact distinct blocks | 377 | 1,759 |
| Pseudo-code samples | 1,580 | 197 |

`build/tmp/test-code-emitter.js` exercises all 31 guides / 630 chapters / 6,300
samples without writing files: 0 duplicate samples inside a chapter, 0
placeholder/empty/undefined problems. Tier counts are unchanged at
28/140/280, 20/100/200 and 14/70/140.

---

## 11. Closure

All 31 planned pages exist, carry their tier's exact chapter/topic/sample counts,
are listed on the index under **Payments & Commerce**, and are reachable from the
WordPress category as well. Shared surfaces and derived files are regenerated,
not hand-typed. No live payment calls were made; provider hosts and sample
payloads are sandbox-documented and version-dated to 2026-12-01. A post-sign-off
accuracy audit on 2026-12-02 regenerated all 6,300 samples without changing any
tier count. Nothing was pushed.
