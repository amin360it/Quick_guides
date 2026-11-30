# Update Plan — 1 December 2026

**Program:** add a **Payments & Commerce** guide group, one page per payment system,
plus WooCommerce store/theme/plugin/payments coverage.

**Baseline:** 128 guides, 130 pages, 12,736 topics, 19,946 code samples, ~48 MB.
**Cutoff for every “current release” claim:** 2026-12-01.

---

## 1. Decisions

| Decision | Value |
|---|---|
| Category id | `payments` |
| Category label | Payments & Commerce |
| Index position | after `#cat-wordpress`, before `#cat-ai` |
| Band hue | `100` (unused: 8, 28, 148, 176, 200, 212, 232, 248, 268, 292, 326) |
| Guide count | 31 |
| Canonical WooCommerce home | `#cat-payments` |
| WooCommerce visibility | cross-link rows in **both** `#cat-payments` and `#cat-wordpress`; cards appear once so filter counts stay exact |
| Depth tiers | A = 28 ch / 140 topics / 280 samples · B = 20 / 100 / 200 · C = 14 / 70 / 140 |
| Prose floor | 1,500 B per section, 2 code samples per section, ≥1 nested heading |
| Docs policy | provider documentation only, exact version + access date, no unsourced “latest” |
| Live calls | none; every sample is offline-safe and marked sandbox where it matters |

---

## 2. Roster and status

Status values: `todo` · `data` · `generated` · `verified` · `wired`

### Cross-cutting — 3

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 1 | `payments.html` | Payment Systems Engineering | A | todo |
| 2 | `payment-integration.html` | Gateway Integration Patterns | A | todo |
| 3 | `offline-payments.html` | Bank Transfer, COD and Manual Reconciliation | B | todo |

### Bangladesh — 9

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 4 | `bkash.html` | bKash PGW | A | todo |
| 5 | `nagad.html` | Nagad | A | todo |
| 6 | `rocket-dbbl.html` | Rocket (DBBL) | B | todo |
| 7 | `upay.html` | Upay (UCB) | C | todo |
| 8 | `sslcommerz.html` | SSLCommerz | A | todo |
| 9 | `aamarpay.html` | AamarPay | B | todo |
| 10 | `shurjopay.html` | ShurjoPay | B | todo |
| 11 | `portwallet.html` | PortWallet | C | todo |
| 12 | `tap-mcash.html` | Tap and mCash | C | todo |

### Global — 15

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 13 | `stripe.html` | Stripe | A | todo |
| 14 | `paypal.html` | PayPal | A | todo |
| 15 | `payoneer.html` | Payoneer | B | todo |
| 16 | `adyen.html` | Adyen | B | todo |
| 17 | `square.html` | Square | B | todo |
| 18 | `braintree.html` | Braintree | B | todo |
| 19 | `authorize-net.html` | Authorize.Net | B | todo |
| 20 | `checkout-com.html` | Checkout.com | B | todo |
| 21 | `razorpay.html` | Razorpay | B | todo |
| 22 | `verifone-2checkout.html` | Verifone (2Checkout) | C | todo |
| 23 | `skrill.html` | Skrill | C | todo |
| 24 | `worldpay.html` | Worldpay | C | todo |
| 25 | `paystack.html` | Paystack | C | todo |
| 26 | `flutterwave.html` | Flutterwave | C | todo |
| 27 | `klarna.html` | Klarna | C | todo |

### Commerce — 4

| # | File | Subject | Tier | Status |
|---|---|---|---|---|
| 28 | `woocommerce.html` | WooCommerce Store Development | A | todo |
| 29 | `woocommerce-theme.html` | WooCommerce Theme Development | B | todo |
| 30 | `woocommerce-plugin.html` | WooCommerce Extension Development | B | todo |
| 31 | `woocommerce-payments.html` | WooCommerce Payment Gateways | B | todo |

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
and marketplace KYC.

---

## 4. Pipeline

| Artefact | Purpose |
|---|---|
| `build/newpays/core.data.js` | `payments`, `payment-integration`, `offline-payments` |
| `build/newpays/bd.data.js` | Bangladesh gateways |
| `build/newpays/global.data.js` | global PSPs |
| `build/newpays/commerce.data.js` | WooCommerce cluster |
| `build/tmp/gen-payments.js` | generator: `--only=<batch>` and `--write`, dry-run by default |
| `build/tmp/wire-payments.js` | index band/chip, topics, shell catalog, icons, hub filter, search index, sitemap |
| `build/tmp/gen-pay-icons.js` | simple-icons paths for the new guide glyphs |

Shared surfaces touched by wiring: `index.html`, `topics.html`, `assets/shell.js`,
`assets/hub.js`, `searchindex.json`, `sitemap.xml`, `AGENTS.md`, `TODOS.md`.

---

## 5. Waves

| Wave | Guides | Gate |
|---|---|---|
| 1 | `payments`, `payment-integration` | template frozen, both verified |
| 2 | `bkash`, `nagad`, `sslcommerz` | BD wallet + aggregator proven |
| 3 | `stripe`, `paypal`, `payoneer` | global PSP proven |
| 4 | `rocket-dbbl`, `upay`, `aamarpay`, `shurjopay`, `portwallet`, `tap-mcash` | BD long tail |
| 5a | `adyen`, `square`, `braintree`, `authorize-net`, `checkout-com`, `razorpay` | tier B global |
| 5b | `verifone-2checkout`, `skrill`, `worldpay`, `paystack`, `flutterwave`, `klarna` | tier C global |
| 6 | `offline-payments`, `woocommerce`, `woocommerce-theme`, `woocommerce-plugin`, `woocommerce-payments` | commerce closure |
| 7 | wiring + cross-links + full-library QA | zero defects |

---

## 6. Verification gates

Per guide:

```
node agent_scripts/check-guide.js <file>
node agent_scripts/check-codeesc.js --all
node build/tmp/audit-chtoc.js
node build/tmp/audit-quotes.js
node build/tmp/audit-a11y.js
```

Per wave: `run-all-guides.js`, `check-links.js`, band-vs-markup reconciliation.

Wave 7 additionally: index card count == guide count, chip counts == actual
category counts, sitemap URL count == page count, search index length == guide
count, unique titles/descriptions/band labels, zero broken anchors.

---

## 7. Known hazards

1. **`rocket.html` is the Rust framework.** The wallet page must be
   `rocket-dbbl.html`, titled with “(DBBL)”, and `rocket.html` needs a
   disambiguation note.
2. **Hand-editing `index.html` drifts.** Its chip counts already read 94 for 128
   guides. All counts are regenerated, never typed.
3. **Duplicate cards break counts.** WooCommerce cards live in one band only;
   the other band gets a link row.
4. **Script escape traps.** Backticks and `${` inside template-literal content
   are the documented way these generators corrupt a file. Every sample is
   written with double quotes and no interpolation.
5. **Backups** go to `build/bak/payments-20261201/`, never the repo root.

---

## 8. Progress log

| Date | Wave | Result |
|---|---|---|
| 2026-12-01 | setup | plan written, pipeline scaffolded |
