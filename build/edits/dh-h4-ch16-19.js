// h4 blocks for domains-hosting.html chapters 16-19 (21 sections, 42 h4).
module.exports = [
  { id: 'ch16-model', html: `<h4 id="ch16-model-centres">Four cost centres</h4>
<p>Registration, DNS, hosting and certificates are separately priced and separately renewed. Hidden components include premium names, egress and per-record charges.</p>
<h4 id="ch16-model-surprises">Where surprises hide</h4>
<p>Renewal multipliers and add-ons, not the base price, drive most bills. Inventory every line item before comparing providers.</p>
` },
  { id: 'ch16-traps', html: `<h4 id="ch16-traps-mechanisms">Mechanisms that raise the bill</h4>
<p>Introductory pricing, silent auto-renewal and premium-name reclassification all change the price without a clear notice. Each trap has a specific avoidance step.</p>
<h4 id="ch16-traps-calendar">Calendar discipline</h4>
<p>Record expiry dates and set reminders ahead of renewal. The cheapest domain is the one you renew deliberately.</p>
` },
  { id: 'ch16-tco', html: `<h4 id="ch16-tco-labour">Labour is a cost</h4>
<p>Migration effort, renewal failures and incident time do not appear on an invoice but dominate the total. Quantify them in engineer hours.</p>
<h4 id="ch16-tco-risk">Risk has a price</h4>
<p>A domain lost through a lapse costs more than years of careful renewal. Include that asymmetry in the comparison.</p>
` },
  { id: 'ch16-budget', html: `<h4 id="ch16-budget-inventory">Inventory as code</h4>
<p>Keep every domain with registrar, expiry and renewal price in a versioned file. A forecast built from memory misses domains until they lapse.</p>
<h4 id="ch16-budget-increases">Forecasting increases</h4>
<p>Budget a registry rise per cycle and model the renewal price, not the first-year price. A multi-year view shows the real cost of a transfer.</p>
` },
  { id: 'ch16-controls', html: `<h4 id="ch16-controls-reconcile">Reconcile the invoice</h4>
<p>Compare the billed total against the expected renewals from the inventory. A mismatch is either an untracked domain or an unexpected price change.</p>
<h4 id="ch16-controls-both">Prevent both failure modes</h4>
<p>Overpayment and lapse come from the same missing inventory. One reconciliation step catches both.</p>
` },

  { id: 'ch17-plan', html: `<h4 id="ch17-plan-inventory">Build the dependency inventory</h4>
<p>Nameservers, DNS records, certificates, databases and cron jobs must all be listed before provisioning. TXT records and CAAs are the usual omissions.</p>
<h4 id="ch17-plan-acceptance">Acceptance before action</h4>
<p>Each dependency needs a test that proves it works on the target. A migration without acceptance criteria cannot be declared complete.</p>
` },
  { id: 'ch17-stage', html: `<h4 id="ch17-stage-target">Prove the destination first</h4>
<p>Provision the target, restore data and run the application before touching DNS. Staging removes the source from the critical path.</p>
<h4 id="ch17-stage-tests">Acceptance tests</h4>
<p>An HTTP response, a login and a query result are cheap proofs that the stack is intact. Automate them so they can be rerun at cutover.</p>
` },
  { id: 'ch17-rehearse', html: `<h4 id="ch17-rehearse-bulk">Bulk then incremental</h4>
<p>Copy the bulk of the data ahead of time, then take a final delta at cutover. The second copy is small, which keeps the freeze short.</p>
<h4 id="ch17-rehearse-verify">Verify the copy</h4>
<p>Checksums and row counts turn a transfer into evidence. An unverified copy is only a hope that the restore will work.</p>
` },
  { id: 'ch17-cutover', html: `<h4 id="ch17-cutover-ttl">TTL discipline</h4>
<p>Lower record TTLs to a minute or two and wait out the old TTL before switching. The wait is what makes rollback possible.</p>
<h4 id="ch17-cutover-order">Ordered sequence</h4>
<p>Provision, verify, switch DNS and observe, in that order. Every earlier step is a precondition for the next.</p>
` },
  { id: 'ch17-validate', html: `<h4 id="ch17-validate-outside">Check from outside</h4>
<p>Query several public resolvers and fetch the site through the CDN. Internal checks pass even when delegation is wrong.</p>
<h4 id="ch17-validate-before">Before retiring the source</h4>
<p>Confirm mail, TLS and application behaviour from external vantages. Keep the source warm until every check has passed twice.</p>
` },
  { id: 'ch17-decommission', html: `<h4 id="ch17-decommission-evidence">Retire with evidence</h4>
<p>Keep logs, zone copies and the cutover record after the source is removed. They are what an incident review will ask for.</p>
<h4 id="ch17-decommission-credentials">Revoke credentials</h4>
<p>Revoke the old certificate and remove access from the source host. A forgotten credential is a path back into the retired environment.</p>
` },

  { id: 'ch18-model', html: `<h4 id="ch18-model-octets">DNS carries octets</h4>
<p>An internationalised name is stored as its Punycode ASCII labels with the xn-- prefix. The Unicode form exists only in the user interface.</p>
<h4 id="ch18-model-one">One representation end to end</h4>
<p>Decide where conversion happens and keep it in one place. Mixed forms break certificate SANs, logs and allowlists.</p>
` },
  { id: 'ch18-punycode', html: `<h4 id="ch18-punycode-ascii">Convert to ASCII</h4>
<p>Use the standard library IDNA codec rather than a hand-rolled encoder. Validation rules differ between versions and implementations.</p>
<h4 id="ch18-punycode-display">Convert back for display</h4>
<p>Show the Unicode form to users but store the ASCII form. Converting in the wrong direction is the source of most IDN bugs.</p>
` },
  { id: 'ch18-scripts', html: `<h4 id="ch18-scripts-homograph">Homograph risk</h4>
<p>Characters from different scripts can render identically, so a domain can visually impersonate another. Registration rules reduce but do not remove the risk.</p>
<h4 id="ch18-scripts-handling">Handling rules</h4>
<p>Normalise, constrain scripts per registry policy and show the decoded form beside Punycode in security-sensitive contexts.</p>
` },
  { id: 'ch18-handling', html: `<h4 id="ch18-handling-library">Library support</h4>
<p>Frameworks expose IDN conversion through the intl extension or an equivalent. Verify the extension is present, because a silent fallback produces the wrong domain.</p>
<h4 id="ch18-handling-fail">Fail closed</h4>
<p>When conversion is unavailable, reject the input instead of storing an unconverted name. A rejected signup is cheaper than a misdirected message.</p>
` },
  { id: 'ch18-operations', html: `<h4 id="ch18-operations-sans">Certificates and SANs</h4>
<p>Certificate SANs use the Punycode form. Requesting a certificate for the Unicode string fails validation or produces a name nobody visits.</p>
<h4 id="ch18-operations-logs">Logging and monitoring</h4>
<p>Log the ASCII form so searches and alerts work across clients. Monitor both representations during a rollout.</p>
` },

  { id: 'ch19-daily', html: `<h4 id="ch19-daily-continuous">Continuous checks</h4>
<p>Certificate expiry, availability and resolution are checked from external vantages on a schedule. Anything that needs a human every day will eventually be skipped.</p>
<h4 id="ch19-daily-action">Action on failure</h4>
<p>Each row defines a threshold and a response. A check without an owner is a notification nobody acts on.</p>
` },
  { id: 'ch19-weekly', html: `<h4 id="ch19-weekly-slow">Slow changes, large consequences</h4>
<p>Inventory drift, pending security updates and certificate lifecycles change slowly enough for a weekly review. They matter enough to be seen by a person.</p>
<h4 id="ch19-weekly-reality">Compare against reality</h4>
<p>Reconcile the registrar and DNS providers against the inventory. Drift found here is cheaper than drift found during an incident.</p>
` },
  { id: 'ch19-quarterly', html: `<h4 id="ch19-quarterly-deep">Deep verification</h4>
<p>Account audits, lock verification and recovery exercises need more time than a weekly pass. They prove the controls still work.</p>
<h4 id="ch19-quarterly-recovery">Exercise recovery</h4>
<p>Restore a backup and use a recovery code in a controlled test. An untested recovery path is an assumption.</p>
` },
  { id: 'ch19-annual', html: `<h4 id="ch19-annual-strategy">Strategy and contracts</h4>
<p>Renewal prices, TLD strategy and registrar terms deserve a yearly review. Price rises compound quietly across a portfolio.</p>
<h4 id="ch19-annual-horizon">Long-horizon risk</h4>
<p>Defensive registrations and exit plans belong in the annual pass. They are too slow-moving for a weekly checklist.</p>
` },
  { id: 'ch19-escalation', html: `<h4 id="ch19-escalation-first">First responder by class</h4>
<p>Resolution failures go to the DNS provider; account lockouts go to the infrastructure owner. The table removes the guess from the first ten minutes.</p>
<h4 id="ch19-escalation-paths">Escalation paths</h4>
<p>Each class has a second stop: registrar, registry or provider support. Record the contacts and the order before an incident.</p>
` },
];
