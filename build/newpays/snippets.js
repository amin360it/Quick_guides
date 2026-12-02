// Payment-domain prose and code emitters for build/tmp/gen-payments.js
// Every archetype carries four paragraphs: what it is, how it is done, how it
// fails, and what to check. The generator interpolates the guide's profile so
// the same archetype reads differently for a wallet, an aggregator and a card
// acquirer. Emitted code never contains a backtick or a ${ sequence.
'use strict';

const ARCH = {
  market: {
    what: 'Position in the market is a product decision before it is an integration decision: which customers can pay, in which currency, with which instrument, and who carries the settlement risk. A gateway that is dominant in one country can be effectively invisible in another, so the choice is made per market rather than per engineering preference.',
    do: 'Write the constraint list first: currencies, instruments, ticket sizes, refund expectations and settlement delay. Then map each provider onto it. The integration cost is usually small compared with the cost of a method your customers do not have.',
    bad: 'The common failure is choosing by developer familiarity alone. The team ships a card-only integration into a market where most buyers use a mobile wallet, then adds the wallet later as a second checkout path with a second ledger and a second reconciliation process.',
    check: 'Record the decision and its date. Markets change: a wallet that had no merchant API last year may have one now. Revisit the list at every release planning cycle, not only when something breaks.',
  },
  onboard: {
    what: 'Onboarding is the paperwork that turns an account into a live merchant: legal entity, bank account, KYC documents, website review, and in regulated markets a licence or a sponsor. It is the longest lead time in the project and the one most often discovered late.',
    do: 'Collect the documents before writing integration code. Prepare a staging site with published terms, refund policy and contact details, because reviewers open it. Submit the business category that matches what you actually sell; a mismatch is a common rejection reason.',
    bad: 'Sandbox access is granted before production review, which hides the real dependency. Teams build for weeks and then wait again for approval. A second failure is a settlement account that does not match the legal entity, which blocks payouts after go-live.',
    check: 'Track the approval as a project dependency with an owner and a date. Keep the approved entity, bank account and website in one place, because support and finance will ask for them during incidents.',
  },
  env: {
    what: 'Every provider exposes at least two environments, and the differences are wider than a hostname: separate credentials, separate merchant accounts, different limits, sometimes a different API version. Sandbox money is not real, but sandbox behaviour is not identical either.',
    do: 'Keep environment values in configuration, never in code or in the database row that also holds production data. Name them explicitly and refuse to start when a production build points at a sandbox host.',
    bad: 'The classic incident is a production deploy that still carries the sandbox key because the value lived in a committed file. The symptom is confusing: requests succeed but never settle. A second failure is testing against sandbox limits and assuming production is as permissive.',
    check: 'Print the resolved environment, merchant id and API version at boot, once, without secrets. A one-line log entry prevents most of these incidents.',
  },
  auth: {
    what: 'Authentication is how the merchant proves authority to move money. Providers differ sharply: a static API key, an OAuth client-credentials token with an expiry, a signed request using a private key, or a per-request HMAC. The model determines how secrets rotate and how a leak is contained.',
    do: 'Implement the credential exchange once, behind a small interface, and cache what is cacheable. A token with a lifetime must be refreshed before expiry, with a single-flight guard so ten concurrent requests do not all refresh at once.',
    bad: 'Two failures dominate. First, a credential is embedded in a mobile app or a browser bundle, where it is public the moment the app ships. Second, token refresh races produce a burst of 401s at the same second every hour, which looks like a provider outage.',
    check: 'Confirm which credential is server-only, how long it lives, whether it can be scoped, and how rotation works without downtime. Write down the blast radius of a leaked key.',
  },
  create: {
    what: 'Creating a payment is the first stateful call: the merchant describes an amount, a currency, a reference and where the customer should return. The provider answers with an identifier and, depending on the model, a redirect target or a client secret.',
    do: 'Send an amount in the smallest unit the provider expects, a currency from its supported list, and a reference you can find again. Persist the provider identifier against your own order in the same transaction that marks the order as pending.',
    bad: 'The recurring defects are amount units and reference reuse. Sending 10.00 where the API expects 1000 charges one hundredth of the price; reusing a reference for a different order makes reconciliation ambiguous forever. A timeout during create is also ambiguous: the payment may exist even though the response never arrived.',
    check: 'After any create timeout, query by your own reference before retrying. Store the raw request id and response body for the first 90 days; they are the only reliable evidence in a dispute.',
  },
  authorize: {
    what: 'Authorisation reserves funds; capture moves them. Some providers separate the two explicitly, some capture automatically, and some allow a partial capture. The distinction decides when stock is committed and when revenue is recognised.',
    do: 'Model the states explicitly: created, authorised, captured, settled, refunded, voided. Drive transitions from provider events, not from your own assumptions, and allow a capture amount no greater than the authorised amount.',
    bad: 'Treating authorisation as payment is the expensive mistake. Stock ships, the authorisation expires after seven days, and the capture fails. Partial capture without releasing the remainder holds customer funds and generates support tickets.',
    check: 'Document the authorisation window per provider and per instrument. Alert on authorised-but-uncaptured orders older than half that window.',
  },
  hosted: {
    what: 'A hosted page moves the card fields to the provider domain, which removes most of the PCI surface from the merchant. A redirect flow is a hosted page with a return trip; a drop-in embeds the provider iframe inside your checkout. The trade-off is control over presentation and, sometimes, over the exact instrument list.',
    do: 'Create the session server-side, redirect with the returned URL, and treat the return trip as a hint rather than proof. The authoritative result is the webhook or a server-side status query.',
    bad: 'Trusting the browser return is the classic vulnerability. A customer can close the tab, replay the URL, or edit the query string. If the order is marked paid on return, a crafted URL marks an unpaid order paid.',
    check: 'Verify that the return handler only reads a reference, then asks the provider for the truth. Confirm the hosted page carries your branding and terms, because reviewers check it during onboarding.',
  },
  direct: {
    what: 'A direct API integration collects the instrument in your own form and sends it to the provider. It gives full control of the checkout and, in exchange, puts the merchant inside a much larger compliance scope unless tokenisation is used.',
    do: 'Prefer provider-hosted fields or tokenisation so raw card data never reaches your server. If the provider returns a token, store the token, never the instrument. Send the smallest payload that completes the operation.',
    bad: 'Logging the request body is the failure that turns an integration into a breach. Card numbers and CVVs end up in application logs, APM traces and error reports. A second failure is building a custom form without a clear PCI scope decision.',
    check: 'Grep the codebase and the log pipeline for pan-like patterns. Confirm that the payment payload is excluded from request logging at the framework level, not only by convention.',
  },
  client: {
    what: 'Client-side integration covers the browser SDK, the mobile SDK and the redirect handler. It exists to keep secrets off the device while still giving the customer a fast, native flow. What the client receives is a public key or a session token, never a secret.',
    do: 'Initialise the SDK with the publishable value, create the session on the server, and pass only the session identifier to the client. Handle the cancel path as carefully as the success path.',
    bad: 'Embedding a secret key in JavaScript or in a mobile bundle is the most common serious defect in payment code. The other is assuming the SDK callback is trustworthy: it runs on a device the customer controls.',
    check: 'Open the built bundle and search for anything that looks like a secret. Then confirm the same value is absent from the mobile binary.',
  },
  return: {
    what: 'The return URL brings the customer back from a redirect. It is a user-experience mechanism, not a payment confirmation, and it is unreliable by design: customers close tabs, networks drop, and providers retry.',
    do: 'Accept only a reference, look the payment up server-side, and render the state you find. Make the page idempotent so a refresh is harmless. If the state is still pending, show a waiting screen and poll briefly.',
    bad: 'Reading the status from the query string is a spoofing vector. Reading it from the browser and then writing it to the database is worse. Another failure is a return URL that requires a session the customer no longer has, producing a login wall in the middle of a payment.',
    check: 'Test the return path with a missing session, a duplicated request and a forged status parameter. All three must show the server-derived truth.',
  },
  webhook: {
    what: 'A webhook is the provider telling your server that something changed. It is the only event stream that survives a closed browser, and it is the backbone of every reliable integration. It is also unauthenticated by default unless you verify the signature.',
    do: 'Expose one HTTPS endpoint, verify the signature against the raw body, deduplicate by event id, persist the event before processing, and return 2xx quickly. Do the work asynchronously.',
    bad: 'Parsing JSON before verifying the signature breaks verification, because re-serialisation changes the bytes. Processing inline makes the provider retry while your handler is still working. Treating every delivery as new duplicates refunds and emails.',
    check: 'Replay a captured event twice and confirm the second is a no-op. Confirm the endpoint returns 2xx within the provider timeout even when the downstream queue is slow.',
  },
  status: {
    what: 'A status query is the ground truth call. It answers what the provider believes about a payment, independent of what the browser showed and independent of what your database recorded.',
    do: 'Query by the provider identifier, fall back to the merchant reference, and map the provider status onto your own state machine rather than storing the provider string directly.',
    bad: 'Polling in a tight loop during an incident makes the incident worse and can trip rate limits. Caching a terminal status is fine; caching a pending one is not. Mapping several provider statuses onto one local status loses the distinction between failed and expired.',
    check: 'Keep a reconciliation job that queries every payment still pending after fifteen minutes. That job is what catches lost webhooks.',
  },
  reconcile: {
    what: 'Reconciliation compares three records: your order, the provider transaction list, and the bank settlement. It is the control that proves the other two agree, and it is the only way to find money that moved without an order.',
    do: 'Import the provider settlement file on a schedule, match on provider id first and merchant reference second, and write every unmatched row to an exception queue with a reason. Never silently drop a row.',
    bad: 'Reconciling on amount alone produces false matches when two orders share a total. Reconciling only once a month turns a small defect into an unanswerable question. Ignoring fees makes the ledger disagree with the bank forever.',
    check: 'Run a daily three-way check and publish the unmatched count. A non-zero count is a task, not a statistic.',
  },
  refund: {
    what: 'A refund reverses a captured payment, in full or in part, and returns funds through the original instrument. A void cancels an authorisation before capture. Chargebacks are not refunds: they are a dispute process with evidence and deadlines.',
    do: 'Refund against the provider transaction id, never against the order total. Allow partial refunds to accumulate to no more than the captured amount. Record the refund id, amount, reason and actor.',
    bad: 'Refunding by amount rather than by transaction causes double refunds when an order has several captures. Refunding after settlement may fail or may require a separate payout path. A refund that succeeds at the provider but fails to persist locally produces a permanent mismatch.',
    check: 'Reconcile refunds as their own stream. Test a partial refund, a second partial refund and a refund that exceeds the remaining balance.',
  },
  settle: {
    what: 'Settlement is when the acquirer pays the merchant, net of fees, reserves and refunds. The timing differs by provider, instrument and risk tier, and it is usually the number finance cares about most and engineering documents least.',
    do: 'Model gross, fee, reserve and net as separate ledger entries. Record the settlement batch identifier so a bank line can be traced back to a set of transactions.',
    bad: 'Booking the gross amount as revenue overstates income by the fee. Ignoring a rolling reserve makes month-end unexplainable. Treating a pending settlement as cash breaks forecasting.',
    check: 'Confirm the settlement delay, the fee schedule, the reserve policy and the minimum payout. Put all four in the runbook with the date they were confirmed.',
  },
  idem: {
    what: 'Idempotency makes a repeated request safe. Payments are the canonical case: a network timeout gives the client no way to know whether the charge happened, so the retry must be able to return the original result instead of creating a second one.',
    do: 'Generate an idempotency key per logical operation on the client, send it in the provider header, persist the key with the response, and return the stored response for a repeat. Scope the key to the merchant and the operation.',
    bad: 'Generating the key inside the retry loop defeats the purpose. Storing the key without the response means a retry still cannot answer. Using the order id as the key is usually right for create and wrong for refund, where several partial refunds are legitimate.',
    check: 'Send the same request twice and confirm one transaction. Then send two different requests with the same key and confirm the provider rejects the second.',
  },
  errors: {
    what: 'A provider error is structured data: a code, a message, a decline reason and often a retryability hint. Mapping that structure onto customer-facing copy is a product decision, not a string transformation.',
    do: 'Keep the provider code, map it to a small internal enum, and attach a user message and a retry policy to each enum value. Log the raw code; show the mapped message.',
    bad: 'Showing the raw provider message leaks internal detail and confuses customers. Treating every non-2xx as retryable duplicates charges. Collapsing all declines into "payment failed" removes the one signal support needs.',
    check: 'Collect the ten most frequent error codes from production and confirm each has a message, a retry decision and a support article.',
  },
  recurring: {
    what: 'Recurring payments need a stored credential and an agreement that permits future charges. The provider may store the instrument, or the merchant may hold a token; either way the mandate, the amount rules and the cancellation path are regulated.',
    do: 'Create the mandate explicitly, store the mandate id with the customer, and charge against it with an idempotency key per billing period. Send a pre-debit notification where the scheme or regulation requires one.',
    bad: 'Charging without a recorded mandate is the failure that produces complaints and, in many jurisdictions, refunds by default. Retrying a failed renewal in a loop generates a burst of declines and can trip risk controls.',
    check: 'Confirm the mandate text, the cancellation path, the retry schedule and the dunning emails. All four must agree with the terms page.',
  },
  payout: {
    what: 'A payout moves money out: to a seller, a rider, a contractor or the merchant own bank account. It is a different API from collection, with different limits, different KYC and a much smaller margin for error because the money leaves immediately.',
    do: 'Create the recipient once, verify the beneficiary, then create a transfer with an idempotency key and a reference. Keep a payout ledger that is separate from the collection ledger.',
    bad: 'Sending a payout twice is unrecoverable in practice. The causes are retrying on timeout without a key, and treating a queued response as a failure. Paying an unverified beneficiary is the second failure, and it is a fraud vector.',
    check: 'Test the timeout path explicitly: kill the connection after the request is sent, then confirm the retry returns the original transfer rather than a second one.',
  },
  security: {
    what: 'Payment security is mostly about reducing scope: keeping card data, secrets and signing keys away from places that do not need them, and proving that the remaining paths are controlled.',
    do: 'Classify every field, every log line and every third-party script. Store secrets in a secret manager, rotate them on a schedule, and verify every inbound webhook. Use HTTPS everywhere and pin the provider hostname.',
    bad: 'A single analytics tag on the checkout page can pull the merchant into a larger compliance scope. A secret in a CI variable that is printed by a failing command is the other common leak.',
    check: 'Run the scope inventory quarterly. It should name every system that touches an instrument, a secret or a signing key, and nothing should appear on it by surprise.',
  },
  testing: {
    what: 'Payment testing is mostly about the states you cannot easily produce by hand: a decline, a timeout, a partial refund, a duplicate webhook and a settlement file. Providers ship simulators for some of them and document magic values for others.',
    do: 'Write contract tests against the sandbox for the happy path, then unit-test the state machine with recorded payloads. Keep a fixture for each terminal status, including the ugly ones.',
    bad: 'Testing only the happy path is the norm and the reason incidents cluster on refunds and webhooks. A second failure is a sandbox that behaves differently from production in exactly the field you depend on, such as a status string.',
    check: 'Keep the recorded payloads in the repository so tests run offline. Refresh them when the API version changes and diff the result.',
  },
  golive: {
    what: 'Go-live is a checklist, not a date. It covers credentials, callback URLs, limits, monitoring, refund policy, support routing and a rollback plan.',
    do: 'Walk the checklist with the provider account manager, record who confirmed each item and when, and run a live low-value transaction with a real instrument before announcing availability.',
    bad: 'Launching without a verified webhook endpoint is the most common gap; the first sign is orders that stay pending. Launching without a refund path is the second, and it becomes urgent on day one.',
    check: 'A go-live is complete when a real payment, a real refund and a real settlement have each been observed end to end.',
  },
  ops: {
    what: 'Operations for payments means watching four things: success rate, latency, webhook lag and reconciliation exceptions. Each has a different owner and a different escalation path.',
    do: 'Dashboard the four signals per provider and per instrument. Alert on a drop in success rate relative to the same hour last week, not on an absolute threshold that ignores seasonality.',
    bad: 'Alerting on every failed payment produces noise and gets muted. Alerting on none means the first report comes from a customer. Neither is acceptable for a revenue path.',
    check: 'Confirm the on-call runbook names the provider status page, the support channel, the escalation contact and the exact query to run first.',
  },
  currency: {
    what: 'Multi-currency support is four separate problems: which currencies the provider accepts, how amounts are rounded, who performs the conversion, and which currency the ledger records.',
    do: 'Store the presentment currency and amount alongside the settlement currency and amount. Use integer minor units end to end. Record the rate and its source at the time of the transaction.',
    bad: 'Storing a float produces rounding drift that reconciliation eventually finds. Converting twice, once at checkout and once at capture, produces a mismatch no one can explain. Assuming a zero-decimal currency behaves like a two-decimal one is a classic bug.',
    check: 'Test the smallest and largest supported amount in a zero-decimal currency, and confirm the ledger stores both currencies and the rate.',
  },
  limits: {
    what: 'Limits arrive from three directions: the provider per-transaction and daily caps, the scheme or regulator caps, and the merchant own risk appetite. They differ by instrument, by customer tier and by time of day.',
    do: 'Read the limits from the provider documentation, encode them as configuration, and check them before creating a payment so the customer sees a clear message rather than a provider error.',
    bad: 'Discovering a limit in production turns a sale into a failed payment with a cryptic code. Hard-coding a limit that later changes produces the same result silently.',
    check: 'Record every limit with its source and date, and review them whenever the provider changes its pricing or terms page.',
  },
  dispute: {
    what: 'A dispute is a customer asking their bank or wallet to reverse a payment. The provider forwards it, the merchant answers with evidence, and the outcome is decided by rules rather than by the merchant.',
    do: 'Track the deadline first; it is short and absolute. Assemble the evidence pack from data you already stored: order details, delivery proof, communication, refund policy and device data.',
    bad: 'Missing the deadline loses automatically. Submitting a screenshot with no transaction reference is treated as no evidence. Fighting every dispute without a policy raises the dispute rate and can trigger monitoring programmes.',
    check: 'Confirm the dispute window and the evidence format for each provider. Keep the pack generation as a script so it is reproducible under time pressure.',
  },
  support: {
    what: 'Payment support is a distinct workflow: identify the transaction, read its state, explain it in the customer language, and act only through an audited path.',
    do: 'Give support a read-only view keyed by merchant reference and provider id, with the raw event timeline. Allow refunds only through the same service the application uses, so the ledger stays consistent.',
    bad: 'Support issuing refunds directly in the provider dashboard creates transactions the application never sees. Explaining a pending payment as a failure generates duplicate attempts and duplicate charges.',
    check: 'Every support action must appear in the same ledger as an application action. If it does not, the process is wrong.',
  },
  docs: {
    what: 'The documentation map is the part of the guide that ages fastest. It records the API version, the pages that matter, the access date and the known differences between the documented and observed behaviour.',
    do: 'List the base URL, the version, the authentication page, the lifecycle page and the webhook page. Add the changelog and the status page. Record the date each was read.',
    bad: 'Linking to a documentation root instead of the specific page makes the reference useless within a quarter. Recording no date makes it impossible to know whether a claim is stale.',
    check: 'Re-read the changelog at every release. If a version is deprecated, the guide names the replacement and the removal date.',
  },
  // Commerce-specific archetypes
  catalog: {
    what: 'The catalogue is the product model: simple and variable products, attributes, variations, categories and tags. Its shape decides how the store scales and how much of the checkout can be cached.',
    do: 'Model attributes as attributes, not as separate products. Keep variation counts bounded, because each variation is a row and a stock record. Use categories for navigation and attributes for filtering.',
    bad: 'Exploding variations produce thousands of rows and a slow admin. Duplicating products per size loses stock accuracy and breaks reporting.',
    check: 'Count products, variations and terms before and after a bulk import. A jump of an order of magnitude is a modelling error, not a growth signal.',
  },
  cart: {
    what: 'The cart is server-side session state that must survive a login, a device change and a payment redirect. In WooCommerce it is stored in the session table and mirrored to the customer session cookie.',
    do: 'Keep cart totals derived, never stored as truth. Recalculate on every load, and validate stock and price again at checkout submission.',
    bad: 'Trusting a cached total lets a customer pay the price from before a sale ended. Losing the cart across the redirect is the most common checkout abandonment cause.',
    check: 'Test cart persistence across login, across the payment redirect and across a currency switch.',
  },
  checkout: {
    what: 'Checkout is the sequence that turns a cart into an order: address, shipping, payment, review. Classic checkout posts a form; block checkout is a React application driven by the Store API.',
    do: 'Keep validation server-side and mirror it in the client for speed. Treat the order as created only after the payment step succeeds or is explicitly pending.',
    bad: 'Creating an order on every attempt leaves abandoned orders and inflates reporting. Coupling the payment step to a single gateway makes retries impossible when that gateway declines.',
    check: 'Run a guest checkout, a logged-in checkout and a retry after a decline on both classic and block checkout.',
  },
  orders: {
    what: 'An order is the commerce record: line items, totals, tax, shipping, payment state and status history. In modern WooCommerce it is a custom table with a data store, not a post.',
    do: 'Read and write through the CRUD layer so HPOS and legacy storage both work. Record status transitions with a note and an author.',
    bad: 'Querying the posts table directly breaks under HPOS. Setting status without firing the transition hooks skips emails, stock reduction and integrations.',
    check: 'Confirm every status change appears in the order notes and that stock and email side effects ran exactly once.',
  },
  tax: {
    what: 'Tax is jurisdictional: rates, thresholds, inclusive versus exclusive pricing, and digital-goods rules. A store that sells across borders inherits obligations it did not have in one country.',
    do: 'Store prices exclusive of tax and display the computed tax separately, unless the market convention is inclusive. Keep the rate and the evidence used at the time of sale.',
    bad: 'Recomputing historical orders with today rate rewrites history. Ignoring tax on shipping understates the liability. Rounding per line versus per order produces a one-cent mismatch that audits notice.',
    check: 'Test a zero-rate country, a reduced rate and a rounding boundary at the smallest currency unit.',
  },
  shipping: {
    what: 'Shipping is zones, methods, classes and rates, plus the fulfilment integration that produces a tracking number. It is where the digital order meets the physical world.',
    do: 'Model zones by the regions you actually serve, attach methods per zone, and compute the package cost before the payment step so the customer sees the full total.',
    bad: 'A missing zone falls back to a method that should not apply, which either overcharges or gives free shipping. Weight and dimension errors surface only at fulfilment.',
    check: 'Place a test order per zone and confirm the rate, the label and the tracking number all agree.',
  },
  coupon: {
    what: 'Coupons are rules: amount or percentage, product or category scope, usage limits, expiry and stacking. Their complexity is combinatorial, so the rule engine must be explicit.',
    do: 'Validate a coupon on the server at apply time and again at order creation. Record which coupon produced which discount on the order line.',
    bad: 'Validating only in the browser lets a crafted request apply any coupon. Stacking rules that are not modelled produce discounts larger than the cart.',
    check: 'Test expiry, usage limit, minimum spend, category scope and stacking, each in isolation and then together.',
  },
  inventory: {
    what: 'Stock is a counter with concurrency. Two customers can buy the last unit at the same moment, and only one payment should succeed.',
    do: 'Reserve stock at order creation with a short hold, reduce it on payment, and release the reservation on failure or timeout. Use a conditional update, not a read-then-write.',
    bad: 'Decrementing after payment guarantees overselling. Decrementing before payment without a release path locks stock forever on abandoned carts.',
    check: 'Run two concurrent checkouts for the last unit and confirm exactly one succeeds.',
  },
  hpos: {
    what: 'High-Performance Order Storage moves orders from the posts table to dedicated tables with a CRUD data store. It changes query performance and, more importantly, the correct way to read and write an order.',
    do: 'Use wc_get_order, the order object and its setters. Declare HPOS compatibility in the plugin header and test with both storage modes during the transition period.',
    bad: 'Direct SQL against postmeta works in legacy mode and silently returns nothing under HPOS. Plugins that declare compatibility without testing produce missing order data in production.',
    check: 'Run the store with HPOS enabled and disabled; order admin, reports, emails and every integration must behave identically.',
  },
  blocks: {
    what: 'The block checkout is a React application built on the Store API. Payment methods integrate as block payment methods with a React component and a server-side callback, not as a classic gateway form.',
    do: 'Register the payment method in both worlds during migration: a classic gateway for the shortcode checkout and a block payment method for the block checkout.',
    bad: 'Shipping only the classic gateway leaves the block checkout without a payment option. Handling the payment entirely on the client bypasses the server-side confirmation step.',
    check: 'Add the method to a block checkout, complete a payment, and confirm the order notes and the webhook both ran.',
  },
  gateway: {
    what: 'A payment gateway plugin is a class that declares supported features, renders fields, processes a payment and handles callbacks. In WooCommerce it extends WC_Payment_Gateway and registers through the payment gateways filter.',
    do: 'Declare supports explicitly, keep secrets in settings, process the payment on the server, and update the order through its CRUD methods. Add a webhook handler for asynchronous confirmation.',
    bad: 'Marking the order paid before the provider confirms creates revenue that never settles. Storing the secret in the settings option without masking exposes it in the admin UI and in every database dump.',
    check: 'Test a success, a decline, a timeout and a refund. Confirm the order status matches the provider in all four.',
  },
  api: {
    what: 'The REST API and webhooks are how external systems read and write store data. Authentication, permissions and idempotency are the three decisions that determine whether the integration is safe.',
    do: 'Use application passwords or key pairs for authentication, check capabilities on every endpoint, and make write endpoints idempotent where the caller may retry.',
    bad: 'Registering a route with a permission callback that returns true exposes customer data. Trusting a webhook without a signature lets anyone create orders.',
    check: 'Call every write endpoint without credentials and confirm a 401, then with insufficient capability and confirm a 403.',
  },
  cron: {
    what: 'Action Scheduler is the background job runner bundled with WooCommerce. It stores jobs in custom tables and runs them through WP-Cron or a real system cron.',
    do: 'Queue one action per unit of work, make each action idempotent, and monitor the failed-actions list. Disable WP-Cron on high-traffic sites and run the scheduler from system cron.',
    bad: 'Long-running actions hit the PHP time limit and are retried forever. Relying on visitor traffic to run cron means jobs stall on a quiet site.',
    check: 'Confirm the queue drains, that failed actions alert, and that a retried action does not duplicate its effect.',
  },
  template: {
    what: 'Templates are the theme side of commerce: the shop archive, the single product page, the cart, the checkout and the account area. WooCommerce resolves them through its own hierarchy before falling back to the theme.',
    do: 'Override in a child theme or a plugin, never in the parent theme or the plugin core. Keep the override minimal and version it, because the template changes between releases.',
    bad: 'Copying a template once and never updating it is the standard way a store breaks after an update. Overriding in the parent theme loses the change on the next theme update.',
    check: 'List every overridden template with the WooCommerce version it was copied from, and diff it at each update.',
  },
  themejson: {
    what: 'theme.json is the block theme configuration: palette, typography, spacing and layout, plus per-block settings. It is how a block theme styles commerce templates without hard-coded CSS.',
    do: 'Define tokens once in theme.json and reference them from block markup. Keep commerce-specific styling in a small stylesheet layered on top.',
    bad: 'Hard-coding colours per block defeats the palette and breaks dark mode. Setting a global font size that overrides product prices harms scannability.',
    check: 'Preview the shop, product, cart and checkout templates with the theme palette and in both light and dark.',
  },
  pluginarch: {
    what: 'An extension is a plugin with a lifecycle: activation, bootstrapping, hooks, settings, updates and uninstall. Its architecture decides whether it can coexist with other extensions.',
    do: 'Guard against double loading, defer work to hooks, namespace everything, and declare HPOS and block compatibility explicitly.',
    bad: 'Running queries at file load slows every request. Global function names collide with other plugins. Uninstall that deletes data without consent is a support incident.',
    check: 'Install alongside a conflicting plugin, activate in either order, and confirm no fatal error and no duplicated hooks.',
  },
  fallback: {
    what: 'This topic sits at the boundary between the provider contract and your own system. It is worth separating because the failure is usually a mismatch between the two, not a bug in either.',
    do: 'Write down the provider guarantee, write down the local assumption, and test the gap. The gap is where the incidents live.',
    bad: 'The usual failure is an assumption that the provider behaves like the last one. Identifiers, status strings, amount units and retry semantics all differ.',
    check: 'Keep one page per provider that records these differences. It is the most-read page during an incident.',
  },
};

// --- code emitters -------------------------------------------------------
function q(v) { return JSON.stringify(v); }
function authLine(p) {
  if (p.omitAuth || !p.auth || p.auth === 'N/A') return '';
  return (p.authHeader || 'Authorization') + ': ' + p.auth;
}
function curl(p, method, url, body, extra) {
  const a = authLine(p);
  let s = 'curl -X ' + method + ' "' + url + '" \\\n';
  if (a) s += '  -H "' + a + '" \\\n';
  s += '  -H "Content-Type: application/json" \\\n';
  if (extra) s += '  -H "' + extra + '" \\\n';
  if (body) s += "  -d '" + body + "'";
  return s.replace(/ \\\n$/, '');
}
function js(p) {
  if (p.kind === 'woo') {
    return 'add_action("plugins_loaded", function () {\n  if (!class_exists("WooCommerce")) {\n    return;\n  }\n  // register the integration once WooCommerce is loaded\n});';
  }
  if (p.kind === 'concept') {
    return '// Ledger invariant: every state change writes one immutable row.\nINSERT INTO payment_event (payment_id, event, amount_minor, created_at)\nVALUES (:id, :event, :amount, now())\nON CONFLICT (payment_id, event, idempotency_key) DO NOTHING;';
  }
  return 'const res = await fetch(process.env.PSP_BASE + "' + (p.createPath || '/payments') + '", {\n  method: "POST",\n  headers: {\n    "Authorization": "Bearer " + process.env.PSP_TOKEN,\n    "Idempotency-Key": key,\n    "Content-Type": "application/json",\n  },\n  body: JSON.stringify({ amount: amountMinor, currency: "' + (p.currency || 'USD') + '" }),\n});\nif (!res.ok) {\n  throw new Error("create failed: " + res.status);\n}';
}

function codeFor(tag, concept, variant, p) {
  const base = p.base || 'https://api.example-psp.test';
  const cur = p.currency || 'USD';
  const setup = variant === 'setup';
  const amount = p.amountExample || 150000;

  switch (tag) {
    case 'auth':
      return setup
        ? 'curl -X POST "' + base + (p.authPath || '/oauth/token') + '" \\\n  -H "Content-Type: application/x-www-form-urlencoded" \\\n  -d "grant_type=client_credentials" \\\n  -d "client_id=$PSP_CLIENT_ID" \\\n  -d "client_secret=$PSP_CLIENT_SECRET"'
        : 'const cached = tokenCache.get(merchantId);\nif (cached && cached.expiresAt - Date.now() > 60_000) {\n  return cached.value;\n}\n// single-flight: one refresh, every other caller awaits the same promise\nif (!inflight) {\n  inflight = refreshToken().finally(() => { inflight = null; });\n}\nreturn inflight;';
    case 'create':
      return setup
        ? curl(p, 'POST', base + (p.createPath || '/payments'), '{"amount":' + amount + ',"currency":"' + cur + '","reference":"ORD-1042","return_url":"https://shop.test/pay/return"}', 'Idempotency-Key: 8f14e45f')
        : 'const existing = await db.payment.findByReference("ORD-1042");\nif (existing) {\n  return existing; // create timed out earlier; do not charge twice\n}\n// only now attempt a new create';
    case 'authorize':
      return setup
        ? curl(p, 'POST', base + (p.capturePath || '/payments/{id}/capture'), '{"amount":' + amount + ',"final":true}')
        : 'switch (providerStatus) {\n  case "authorized": return "authorised";\n  case "captured": return "captured";\n  case "voided": return "voided";\n  case "expired": return "expired";\n  default: return "pending";\n}';
    case 'hosted':
    case 'client':
      return setup
        ? 'POST ' + base + (p.sessionPath || '/checkout/sessions') + '\n{\n  "amount": ' + amount + ',\n  "currency": "' + cur + '",\n  "reference": "ORD-1042",\n  "success_url": "https://shop.test/pay/return",\n  "cancel_url": "https://shop.test/pay/cancel"\n}'
        : '// The browser value is public by design. Never put a secret here.\nconst psp = window.PSPCheckout({ key: window.__PSP_PUBLIC_KEY });\npsp.redirectToCheckout({ sessionId: sessionId });';
    case 'return':
      return setup
        ? 'GET /pay/return?ref=ORD-1042\n\n# Read only the reference. Never trust status, amount or currency\n# from the query string.\nGET ' + base + (p.queryPath || '/payments/ORD-1042')
        : 'const ref = req.query.ref;\nconst local = await orders.findByReference(ref);\nif (!local) return res.status(404).end();\nconst remote = await psp.getPayment(local.providerId);\nawait orders.applyProviderState(local.id, remote.status);\nres.render("payment-result", { state: local.state });';
    case 'webhook':
      return setup
        ? 'POST /webhooks/psp\nContent-Type: application/json\nX-PSP-Signature: t=1764547200,v1=5f2c...\n\n{"id":"evt_8841","type":"payment.succeeded","data":{"id":"pay_5521","amount":' + amount + '}}'
        : 'const raw = req.rawBody; // bytes, before JSON.parse\nif (!verify(raw, req.headers["x-psp-signature"], process.env.PSP_WEBHOOK_SECRET)) {\n  return res.status(401).end();\n}\nconst event = JSON.parse(raw);\nawait queue.push({ id: event.id, payload: event }); // dedupe by id\nres.status(200).end();';
    case 'status':
      return setup
        ? 'GET ' + base + (p.queryPath || '/payments/{id}') + '\n' + authLine(p)
        : '// Reconcile every payment still pending after 15 minutes.\nSELECT id, provider_id, merchant_ref\nFROM payment\nWHERE state = \'pending\'\n  AND created_at < now() - interval \'15 minutes\';';
    case 'reconcile':
      return setup
        ? '-- settlement file row\n-- txn_id, merchant_ref, gross, fee, net, settled_at\nSELECT merchant_ref, provider_id, amount_minor\nFROM payment\nWHERE provider_id = ANY($1);'
        : 'SELECT p.merchant_ref, p.amount_minor, s.gross_minor\nFROM payment p\nFULL OUTER JOIN settlement_row s USING (provider_id)\nWHERE p.provider_id IS NULL OR s.provider_id IS NULL\n   OR p.amount_minor <> s.gross_minor;';
    case 'refund':
      return setup
        ? curl(p, 'POST', base + (p.refundPath || '/payments/{id}/refunds'), '{"amount":' + Math.round(amount / 2) + ',"reason":"customer_request"}', 'Idempotency-Key: rf-1042-1')
        : 'SELECT provider_id, SUM(amount_minor) AS refunded\nFROM refund\nWHERE payment_id = $1 AND state = \'succeeded\'\nGROUP BY provider_id;\n-- refuse when refunded + new_refund > captured';
    case 'settle':
      return setup
        ? '-- one batch, three ledger rows\nINSERT INTO ledger (payment_id, kind, amount_minor) VALUES\n  ($1, \'gross\',    ' + amount + '),\n  ($1, \'fee\',      -4500),\n  ($1, \'net\',      ' + (amount - 4500) + ');'
        : 'SELECT batch_id, SUM(gross_minor), SUM(fee_minor), SUM(net_minor)\nFROM ledger\nWHERE settled_at::date = CURRENT_DATE\nGROUP BY batch_id;';
    case 'idem':
      return setup
        ? 'POST ' + base + (p.createPath || '/payments') + '\nIdempotency-Key: 8f14e45f-ceea-467f-a1d0-1c1b2d3e4f50\n\n# Same key + same body  -> original response\n# Same key + different body -> 409 conflict'
        : 'UPDATE idempotency_key\nSET response_body = $2, status = $3\nWHERE key = $1 AND merchant_id = $4\nRETURNING response_body;';
    case 'errors':
      return setup
        ? '{\n  "error": {\n    "code": "insufficient_funds",\n    "message": "The instrument has insufficient funds.",\n    "decline_code": "51",\n    "retryable": false\n  }\n}'
        : 'const MAP = {\n  insufficient_funds: { msg: "Your bank declined the payment.", retry: false },\n  processing_error:   { msg: "The provider had a problem. Try again.", retry: true },\n  expired_card:       { msg: "That card has expired.", retry: false },\n};\nconst m = MAP[code] || { msg: "Payment failed.", retry: false };';
    case 'recurring':
      return setup
        ? 'POST ' + base + (p.mandatePath || '/mandates') + '\n{"customer":"cus_91","instrument":"tok_visa","interval":"month","amount":' + amount + '}'
        : '-- one charge per billing period, enforced by the key\nINSERT INTO charge (mandate_id, period, idempotency_key, amount_minor)\nVALUES ($1, $2, $3, $4)\nON CONFLICT (mandate_id, period) DO NOTHING;';
    case 'payout':
      return setup
        ? curl(p, 'POST', base + (p.payoutPath || '/transfers'), '{"amount":' + amount + ',"currency":"' + cur + '","destination":"acct_7781","reference":"PAYOUT-2211"}', 'Idempotency-Key: po-2211')
        : 'SELECT reference, COUNT(*) AS n\nFROM transfer\nGROUP BY reference\nHAVING COUNT(*) > 1;\n-- any row here is a duplicate payout incident';
    case 'security':
      return setup
        ? '# Secrets live in the secret manager, never in the repo.\naws secretsmanager get-secret-value \\\n  --secret-id prod/psp/' + (p.key || 'merchant') + ' \\\n  --query SecretString --output text'
        : '// Fail closed: no signature, no processing.\nif (!req.headers["x-psp-signature"]) {\n  return res.status(401).json({ error: "missing signature" });\n}\nif (!timingSafeEqual(expected, received)) {\n  return res.status(401).json({ error: "bad signature" });\n}';
    case 'testing':
      return setup
        ? '# sandbox only\nPSP_BASE=' + base + '\nPSP_MERCHANT=' + (p.merchant || 'sandbox_merchant') + '\nPSP_MODE=sandbox'
        : 'it("maps a decline without retrying", async () => {\n  const res = await handler({ code: "insufficient_funds" });\n  expect(res.retry).toBe(false);\n  expect(res.state).toBe("failed");\n});';
    case 'golive':
      return setup
        ? 'go-live checklist\n  [ ] production credentials rotated\n  [ ] webhook URL reachable over HTTPS\n  [ ] refund path exercised\n  [ ] settlement account verified\n  [ ] support runbook linked'
        : 'SELECT state, COUNT(*)\nFROM payment\nWHERE created_at > now() - interval \'1 hour\'\nGROUP BY state;';
    case 'ops':
      return setup
        ? 'rate(success[5m]) by (provider)\n  /\nrate(attempt[5m]) by (provider)'
        : 'alert: PaymentSuccessRateDrop\n  expr: success_ratio < 0.92\n  for: 10m\n  annotations:\n    runbook: https://wiki.internal/runbooks/psp';
    case 'currency':
      return setup
        ? '{\n  "amount": ' + amount + ',\n  "currency": "' + cur + '",\n  "presentment_currency": "' + cur + '",\n  "settlement_currency": "USD"\n}'
        : '// JPY has zero decimal places: 1500 means 1500 yen, not 15.00\nconst minor = new Intl.NumberFormat("en", {\n  minimumFractionDigits: 0,\n  maximumFractionDigits: 0,\n}).format(amount);';
    case 'limits':
      return setup
        ? 'limits:\n  per_transaction: { min: 1, max: ' + amount + ' }\n  daily: 50000000\n  currency: ' + cur
        : 'if (amountMinor < limits.min || amountMinor > limits.max) {\n  return decline("amount_out_of_range", { retry: false });\n}';
    case 'dispute':
      return setup
        ? 'POST ' + base + (p.disputePath || '/disputes/{id}/evidence') + '\n{"evidence":{"delivery_date":"2026-11-28","tracking":"BD-99120","policy_url":"https://shop.test/refunds"}}'
        : '-- deadline first, always\nSELECT id, due_at, now() AS checked_at,\n       due_at - now() AS remaining\nFROM dispute\nWHERE state = \'needs_response\'\nORDER BY due_at ASC;';
    case 'market':
      return setup
        ? '# capability matrix for one market\nmethod      currency  refund  recurring  settlement\ncard        USD       yes     yes        2 days\nwallet      BDT       yes     no         1 day\nbank        BDT       manual  no         1 day'
        : 'SELECT method, COUNT(*) AS attempts, AVG(amount_minor) AS aov\nFROM payment_attempt\nWHERE created_at > now() - interval \'30 days\'\nGROUP BY method ORDER BY attempts DESC;';
    case 'onboard':
      return setup
        ? 'merchant onboarding package\n  legal_name: Example Commerce Ltd\n  entity:     private_limited\n  bank:       settlement account, same legal name\n  website:    https://shop.test (terms + refund policy)'
        : 'SELECT step, status, updated_at\nFROM onboarding_step\nORDER BY updated_at DESC;';
    case 'env':
      return setup
        ? 'PSP_ENV=sandbox\nPSP_BASE=' + base + '\nPSP_MERCHANT=' + (p.merchant || 'sandbox_merchant') + '\n# production refuses to boot when PSP_ENV=sandbox'
        : 'if (process.env.NODE_ENV === "production" && cfg.env !== "production") {\n  throw new Error("refusing to start: sandbox credentials in production");\n}';
    case 'support':
      return setup
        ? 'GET /admin/payments/ORD-1042\n  state: pending\n  provider: ' + (p.name || 'psp') + '\n  last_event: payment.pending @ 2026-12-01T09:14:02Z'
        : 'SELECT actor, action, at\nFROM audit_log\nWHERE payment_id = $1\nORDER BY at DESC;';
    case 'docs':
      return setup
        ? 'api_version: ' + (p.version || '2026-12-01') + '\nbase_url: ' + base + '\ndocs_read: 2026-12-01\ndeprecation_watch: changelog + status page'
        : 'grep -n "deprecated" CHANGELOG.md | head -20';
    case 'catalog':
      return setup
        ? "// variable product with bounded variations\n$product = new WC_Product_Variable();\n$product->set_name('T-Shirt');\n$product->set_attributes(['pa_size' => ['S','M','L']]);\n$product->save();"
        : "SELECT post_type, COUNT(*) FROM {$wpdb->posts}\nWHERE post_type IN ('product','product_variation')\nGROUP BY post_type;";
    case 'cart':
      return setup
        ? "add_action('woocommerce_before_calculate_totals', function ($cart) {\n  foreach ($cart->get_cart() as $item) {\n    $item['data']->set_price($item['data']->get_price());\n  }\n});"
        : "SELECT session_key, session_expiry\nFROM {$wpdb->prefix}woocommerce_sessions\nWHERE session_expiry < UNIX_TIMESTAMP();";
    case 'checkout':
      return setup
        ? "add_action('woocommerce_checkout_process', function () {\n  if (empty($_POST['billing_phone'])) {\n    wc_add_notice('Phone is required for delivery.', 'error');\n  }\n});"
        : "SELECT status, COUNT(*) FROM {$wpdb->prefix}wc_orders\nWHERE date_created > NOW() - INTERVAL 1 DAY\nGROUP BY status;";
    case 'orders':
      return setup
        ? "$order = wc_get_order($order_id);\n$order->set_status('processing');\n$order->add_order_note('Payment confirmed by webhook.');\n$order->save();"
        : "SELECT id, status, total_amount\nFROM {$wpdb->prefix}wc_orders\nWHERE status = 'pending' AND date_created < NOW() - INTERVAL 1 HOUR;";
    case 'tax':
      return setup
        ? "WC_Tax::get_rates_for_tax_class('reduced-rate');\n// store the rate and the evidence used at the time of sale"
        : "SELECT order_id, tax_total, shipping_tax_total\nFROM {$wpdb->prefix}wc_order_tax_lookup\nWHERE tax_total < 0;";
    case 'shipping':
      return setup
        ? "add_filter('woocommerce_package_rates', function ($rates, $package) {\n  if ($package['destination']['country'] === 'BD') {\n    unset($rates['flat_rate:2']);\n  }\n  return $rates;\n}, 10, 2);"
        : "SELECT zone_id, method_id, instance_id\nFROM {$wpdb->prefix}woocommerce_shipping_zone_methods\nWHERE is_enabled = 0;";
    case 'coupon':
      return setup
        ? "$coupon = new WC_Coupon('SAVE10');\n$coupon->set_amount(10);\n$coupon->set_usage_limit(100);\n$coupon->set_date_expires('2026-12-31');\n$coupon->save();"
        : "SELECT coupon_id, COUNT(*) FROM {$wpdb->prefix}wc_order_coupon_lookup\nGROUP BY coupon_id HAVING COUNT(*) > 1000;";
    case 'inventory':
      return setup
        ? "// conditional update, not read-then-write\nUPDATE {$wpdb->prefix}wc_product_meta_lookup\nSET stock_quantity = stock_quantity - 1\nWHERE product_id = 42 AND stock_quantity > 0;"
        : "SELECT product_id, stock_quantity\nFROM {$wpdb->prefix}wc_product_meta_lookup\nWHERE stock_quantity < 0;";
    case 'hpos':
      return setup
        ? "// declare compatibility in the plugin header\n// WooCommerce HPOS compatible: yes\nadd_action('before_woocommerce_init', function () {\n  \\Automattic\\WooCommerce\\Utilities\\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);\n});"
        : "SELECT COUNT(*) FROM {$wpdb->prefix}wc_orders;\nSELECT COUNT(*) FROM {$wpdb->posts} WHERE post_type = 'shop_order';";
    case 'blocks':
      return setup
        ? "add_action('woocommerce_blocks_payment_method_type_registration', function ($registry) {\n  $registry->register(new MyGatewayBlockMethod());\n});"
        : "// the block checkout calls the Store API; check the order afterwards\nGET /wp-json/wc/store/v1/cart";
    case 'gateway':
      return setup
        ? "class WC_Gateway_Example extends WC_Payment_Gateway {\n  public function __construct() {\n    $this->id = 'example';\n    $this->supports = ['products', 'refunds'];\n  }\n  public function process_payment($order_id) {\n    $order = wc_get_order($order_id);\n    return ['result' => 'success', 'redirect' => $this->get_return_url($order)];\n  }\n}"
        : "SELECT option_name FROM {$wpdb->options}\nWHERE option_name LIKE 'woocommerce_example_%'\n  AND option_value <> '';";
    case 'api':
      return setup
        ? "add_action('rest_api_init', function () {\n  register_rest_route('shop/v1', '/orders', [\n    'methods'  => 'POST',\n    'callback' => 'shop_create_order',\n    'permission_callback' => function () {\n      return current_user_can('edit_shop_orders');\n    },\n  ]);\n});"
        : "curl -i -X POST https://shop.test/wp-json/shop/v1/orders\n# expect 401 without credentials, 403 with a customer account";
    case 'cron':
      return setup
        ? "as_schedule_single_action(time() + 60, 'shop_reconcile_payments', ['date' => '2026-12-01']);"
        : "SELECT status, COUNT(*) FROM {$wpdb->prefix}actionscheduler_actions\nGROUP BY status;";
    case 'template':
      return setup
        ? "// child theme override, versioned against WooCommerce 9.x\n// woocommerce/single-product/price.php"
        : "find . -path '*/woocommerce/*' -name '*.php' | wc -l";
    case 'themejson':
      return setup
        ? "{\n  \"version\": 2,\n  \"settings\": {\n    \"color\": { \"palette\": [{ \"slug\": \"brand\", \"color\": \"var(--brand)\" }] },\n    \"layout\": { \"contentSize\": \"720px\" }\n  }\n}"
        : "// grep templates for hard-coded hex colours\n// grep -rn '#[0-9a-fA-F]\\{6\\}' templates/";
    case 'pluginarch':
      return setup
        ? "add_action('before_woocommerce_init', function () {\n  if (class_exists('\\Automattic\\WooCommerce\\Utilities\\FeaturesUtil')) {\n    \\Automattic\\WooCommerce\\Utilities\\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);\n  }\n});"
        : "grep -rn 'function wc_' includes/ | head\n# namespace every symbol with the plugin prefix";
    default:
      return setup ? js(p) : js(p);
  }
}

module.exports = { ARCH, codeFor: require('./code').codeFor };
