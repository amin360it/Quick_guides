// Shared chapter spines for the Payments & Commerce guides.
// Chapter titles are templated on %N% (the provider or platform name) so each
// page reads for its own subject while the 28/20/14 tier structure stays exact.
// Concept strings are "archetype: Title"; the archetype selects the prose block
// in build/newpays/snippets.js.
'use strict';

const SPINE = {
  market: 'Where %N% sits in the payment market',
  onboard: 'Merchant onboarding, KYC and %N% approval',
  env: '%N% sandbox, staging and production environments',
  auth: 'Authentication and token model for %N%',
  create: 'Creating a payment with %N%',
  authorize: 'Authorisation, capture and the %N% lifecycle',
  hosted: 'The %N% hosted page and redirect flow',
  direct: 'Server-side direct API calls',
  client: 'Client-side integration for web, SPA and mobile',
  return: 'Return URL and callback handling',
  webhook: 'Webhook and IPN verification',
  status: 'Status query and reconciliation endpoints',
  reconcile: 'Reconciling %N% settlements against orders',
  refund: 'Refunds, partial refunds and voids',
  settle: 'Settlement, fees and payout timing',
  idem: 'Idempotency, retries and duplicate prevention',
  errors: 'Failure taxonomy and %N% error codes',
  recurring: 'Recurring, tokenised and agreement payments',
  payout: 'Disbursement and payout APIs',
  security: 'PCI scope, secret handling and fraud controls',
  testing: 'Sandbox testing and test instruments',
  golive: 'Go-live checklist and provider certification',
  ops: 'Monitoring, alerting and support escalation',
  currency: 'Multi-currency, rounding and FX',
  limits: 'Transaction limits and velocity rules',
  dispute: 'Disputes, chargebacks and evidence packs',
  support: 'Customer support and refund policy',
  docs: 'Version baseline and documentation map',
};

// 28 keys, in logical order. Tier A uses all of them.
const A = [
  'market', 'onboard', 'env', 'auth', 'create', 'authorize', 'hosted', 'direct',
  'client', 'return', 'webhook', 'status', 'reconcile', 'refund', 'settle',
  'idem', 'errors', 'recurring', 'payout', 'security', 'testing', 'golive',
  'ops', 'currency', 'limits', 'dispute', 'support', 'docs',
];

// 14 keys: the smallest honest spine. Ends with docs on purpose.
const C = [
  'market', 'onboard', 'env', 'auth', 'create', 'hosted', 'return', 'webhook',
  'status', 'reconcile', 'refund', 'security', 'golive', 'docs',
];

// 20 keys: C plus the six that repay their space at medium depth.
const B = [
  'market', 'onboard', 'env', 'auth', 'create', 'hosted', 'return', 'webhook',
  'status', 'reconcile', 'refund', 'security', 'golive',
  'settle', 'idem', 'errors', 'testing', 'ops', 'currency', 'docs',
];

function gateway(name, keys, expect) {
  if (!name) throw new Error('gateway spine needs a provider name');
  if (expect && keys.length !== expect) {
    throw new Error(name + ': expected ' + expect + ' chapters, got ' + keys.length);
  }
  return keys.map(function (k) {
    const t = SPINE[k];
    if (!t) throw new Error('unknown spine key: ' + k);
    return k + ': ' + t.split('%N%').join(name);
  });
}

// --- WooCommerce store spine (tier A, 28 chapters) ------------------------
const STORE = {
  market: 'Where %N% fits, and when a different platform is better',
  catalog: 'Products, attributes and variations',
  cart: 'Cart sessions and derived totals',
  checkout: 'Classic checkout and block checkout',
  orders: 'Orders, statuses and the CRUD layer',
  hpos: 'High-Performance Order Storage',
  tax: 'Tax classes, rates and inclusive pricing',
  shipping: 'Shipping zones, methods and fulfilment',
  coupon: 'Coupons, usage limits and stacking',
  inventory: 'Stock reservation and concurrency',
  gateway: 'Payment gateways inside %N%',
  blocks: 'The Store API and block checkout',
  api: 'The REST API and store webhooks',
  cron: 'Action Scheduler and background jobs',
  template: 'Template hierarchy and overrides',
  themejson: 'theme.json and block themes',
  pluginarch: 'Extending %N% without breaking it',
  security: 'Nonces, capabilities and data exposure',
  testing: 'Testing a store before launch',
  golive: 'Launch checklist for a live store',
  ops: 'Monitoring, updates and maintenance',
  currency: 'Multi-currency, rounding and tax display',
  refund: 'Refunds, partial refunds and order adjustments',
  webhook: 'Webhooks to external systems',
  reconcile: 'Reconciling orders, payouts and refunds',
  settle: 'Settlement reporting and payout timing',
  support: 'Customer support workflows',
  docs: 'Version baseline and documentation map',
};

const STORE_KEYS = [
  'market', 'catalog', 'cart', 'checkout', 'orders', 'hpos', 'tax', 'shipping',
  'coupon', 'inventory', 'gateway', 'blocks', 'api', 'cron', 'template',
  'themejson', 'pluginarch', 'security', 'testing', 'golive', 'ops', 'currency',
  'refund', 'webhook', 'reconcile', 'settle', 'support', 'docs',
];

function store(name) {
  if (STORE_KEYS.length !== 28) throw new Error('store spine must be 28');
  return STORE_KEYS.map(function (k) { return k + ': ' + STORE[k].split('%N%').join(name); });
}

module.exports = { SPINE, STORE, A, B, C, STORE_KEYS, gateway, store };
