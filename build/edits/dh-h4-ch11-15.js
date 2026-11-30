// h4 blocks for domains-hosting.html chapters 11-15 (26 sections, 52 h4).
// ch11-shared-reality is skipped: it already carries three meaningful h4.
module.exports = [
  { id: 'ch11-cpanel', html: `<h4 id="ch11-cpanel-editor">Zone editor semantics</h4>
<p>cPanel exposes records as fields rather than raw zone text. Host may be blank for the apex, and a CNAME must not coexist with other records at the same name.</p>
<h4 id="ch11-cpanel-publish">What the editor cannot publish</h4>
<p>Some record types and TTL choices are constrained by validation. Verify the published zone with dig rather than trusting the saved form.</p>
` },
  { id: 'ch11-plesk', html: `<h4 id="ch11-plesk-objects">Object model</h4>
<p>Plesk stores zones per customer or subscription, so a single bad record can block a whole subscription's DNS operations. The CLI mirrors those object boundaries.</p>
<h4 id="ch11-plesk-agree">CLI and GUI agreement</h4>
<p>Changes made through plesk db dns appear in the GUI and in the generated zone. Confirm with a query from outside the panel before calling the change live.</p>
` },
  { id: 'ch11-directadmin', html: `<h4 id="ch11-directadmin-surface">A smaller automation surface</h4>
<p>DirectAdmin ships its own named, CMD_API endpoints and helper scripts under the scripts directory. There is no abstracted object graph to navigate.</p>
<h4 id="ch11-directadmin-ops">Operational consequence</h4>
<p>Fewer managed layers mean fewer hidden transformations, but also fewer built-in guardrails. Validate the zone after every scripted change.</p>
` },
  { id: 'ch11-automation', html: `<h4 id="ch11-automation-uapi">UAPI over HTTPS</h4>
<p>cPanel UAPI endpoints are authenticated with a user and token and return structured results. Calling them over HTTPS keeps credentials off the wire in cleartext.</p>
<h4 id="ch11-automation-idempotent">Idempotence and verification</h4>
<p>Automated panel operations should be safe to repeat and followed by a DNS query. A successful HTTP response is not proof the zone changed.</p>
` },
  { id: 'ch11-risks', html: `<h4 id="ch11-risks-modes">Shared-hosting failure modes</h4>
<p>Deferred updates, PHP version drift and cross-account coupling are the recurring causes of incidents on shared panels. Each has a routine mitigation that must be scheduled.</p>
<h4 id="ch11-risks-routine">Making the mitigations routine</h4>
<p>Enable automatic core updates, track plugin advisories and pin the PHP version per site. Review the risk table quarterly against the account inventory.</p>
` },

  { id: 'ch12-routing', html: `<h4 id="ch12-routing-mx">MX lookup and connection</h4>
<p>The sending MTA resolves the recipient domain MX records, connects to the best available host and negotiates TLS according to its advertisement.</p>
<h4 id="ch12-routing-filter">Where filtering happens</h4>
<p>Spam and policy decisions occur during the SMTP conversation and again in the recipient filter stack. A 250 acceptance is not a guarantee of inbox delivery.</p>
` },
  { id: 'ch12-spf', html: `<h4 id="ch12-spf-mechanisms">Mechanisms and limits</h4>
<p>SPF authorises sending hosts with mechanisms such as include, a and ip4. Ten DNS lookups is the hard limit, and flattening is the usual way to stay inside it.</p>
<h4 id="ch12-spf-read">Reading your own record</h4>
<p>Query the TXT record and inspect each include before adding another. A policy with two providers is easy to misconfigure and silently fails open.</p>
` },
  { id: 'ch12-dkim', html: `<h4 id="ch12-dkim-selectors">Selectors and keys</h4>
<p>DKIM publishes one public key per selector, letting you rotate by adding a selector before removing the old one. The private key never leaves the signing host.</p>
<h4 id="ch12-dkim-scope">Signing scope</h4>
<p>Sign the headers that must survive transit, including From, Subject and Date. A body hash protects content, while unsigned headers can be modified in transit.</p>
` },
  { id: 'ch12-dmarc', html: `<h4 id="ch12-dmarc-rollout">Rollout in stages</h4>
<p>Start with p=none to collect reports, move to quarantine, then reject once every legitimate sender is aligned. Skipping reporting hides the senders you will break.</p>
<h4 id="ch12-dmarc-reports">Acting on reports</h4>
<p>Aggregate reports reveal SPF and DKIM alignment failures from services you forgot. Treat them as an inventory of legitimate senders, not as noise.</p>
` },
  { id: 'ch12-reputation', html: `<h4 id="ch12-reputation-fcrdns">Forward-confirmed reverse DNS</h4>
<p>The sending IP PTR record should resolve back to the hostname that names it. Missing or mismatched PTR records are a common cause of rejection at large receivers.</p>
<h4 id="ch12-reputation-signals">Signals beyond DNS</h4>
<p>Complaint rates, spam-trap hits and list hygiene decide placement once authentication passes. Authentication is the entry ticket, not the destination.</p>
` },

  { id: 'ch13-why', html: `<h4 id="ch13-why-real">Legitimate reasons</h4>
<p>Renewal pricing, better DNSSEC or API support and account consolidation are real reasons to move. A transfer is not a fix for a misconfigured zone.</p>
<h4 id="ch13-why-not">Reasons that are not</h4>
<p>A temporary outage or a single support call rarely justifies the risk. Evaluate over multiple years and check the renewal price, not the introductory one.</p>
` },
  { id: 'ch13-process', html: `<h4 id="ch13-process-eligibility">Eligibility before request</h4>
<p>Check RDAP status, unlock the name and confirm the auth code before requesting a transfer. Most failed transfers fail at one of those three prerequisites.</p>
<h4 id="ch13-process-window">The sixty-day window</h4>
<p>A transfer or a registrant-name change starts a sixty-day lock. Sequence the work so the window does not overlap a planned DNS or hosting change.</p>
` },
  { id: 'ch13-locks', html: `<h4 id="ch13-locks-levels">Three status flags</h4>
<p>ClientTransferProhibited, clientUpdateProhibited and registry-level locks differ in who can release them. Only the registry lock resists a compromised registrar account.</p>
<h4 id="ch13-locks-release">Release procedures</h4>
<p>The registrar lock requires the auth code from your own account; a registry lock requires an out-of-band process. Document both before you need them.</p>
` },
  { id: 'ch13-ns', html: `<h4 id="ch13-ns-independent">DNS is independent</h4>
<p>A transfer changes the registrar, not the nameservers. When DNS is hosted elsewhere and untouched, resolution is unaffected for the whole window.</p>
<h4 id="ch13-ns-change">When nameservers change</h4>
<p>Pre-publish the child zone at the new provider and lower TTLs first. Overlap both NS sets until the old delegation expires from caches.</p>
` },
  { id: 'ch13-post', html: `<h4 id="ch13-post-facts">Verify the observable facts</h4>
<p>Confirm NS and glue are unchanged, the zone is identical and the transfer timestamp appears in RDAP. Each check answers a different failure mode.</p>
<h4 id="ch13-post-close">Close the loop</h4>
<p>Re-enable locks, rotate the auth code and update the inventory. A transfer that is not recorded is a domain nobody knows how to renew.</p>
` },

  { id: 'ch14-threat', html: `<h4 id="ch14-threat-unlocks">What a takeover unlocks</h4>
<p>Control of the domain means control of web, mail, APIs, OAuth callbacks and certificate issuance. It is the highest-value asset because everything else is reachable through it.</p>
<h4 id="ch14-threat-entry">Where the attack enters</h4>
<p>Registrar compromise, weak recovery procedures and DNS changes are the common entry points. The defence must cover all three, not only the DNS layer.</p>
` },
  { id: 'ch14-registry-locks', html: `<h4 id="ch14-registry-locks-levels">Three levels</h4>
<p>Client transfer and update locks are set by the registrar and released with credentials from the account. A registry lock is set at the registry and needs an out-of-band release.</p>
<h4 id="ch14-registry-locks-choose">Choosing the level</h4>
<p>Use a registry lock on revenue-critical names and client locks everywhere else. The strongest lock is useless if the recovery process is undocumented.</p>
` },
  { id: 'ch14-2fa', html: `<h4 id="ch14-2fa-factors">Phishing-resistant factors first</h4>
<p>Hardware security keys resist phishing and SIM swap; TOTP is a reasonable baseline; SMS is a fallback only. Resistance matters more than convenience.</p>
<h4 id="ch14-2fa-recovery">Recovery is part of the control</h4>
<p>Store recovery codes offline and restrict the number of administrators. An account with hardware-key 2FA and a weak email recovery path is still weak.</p>
` },
  { id: 'ch14-dns-hijack', html: `<h4 id="ch14-dns-hijack-detect">Detect changes out of band</h4>
<p>A zone diff against a known-good copy is the most valuable DNS monitoring check. Alerting on the provider console misses a compromised account.</p>
<h4 id="ch14-dns-hijack-cadence">Monitoring cadence</h4>
<p>Poll authoritative servers from an independent network and keep signed copies of the zone. Detection speed, not prevention alone, limits the damage.</p>
` },
  { id: 'ch14-defence', html: `<h4 id="ch14-defence-baseline">Minimum control set</h4>
<p>Registry lock, hardware-key 2FA, separate admin email and monitored DNS form the baseline. Each layer covers a different failure of the others.</p>
<h4 id="ch14-defence-review">Reviewing the checklist</h4>
<p>Audit the controls quarterly against the live account, not against memory. A checklist that is never re-read decays as staff and providers change.</p>
` },

  { id: 'ch15-order', html: `<h4 id="ch15-order-outward">Work outward from authority</h4>
<p>Start at delegation, then authoritative records, then cache, then the client. The browser is last because it hides the layer that actually failed.</p>
<h4 id="ch15-order-commands">One command per layer</h4>
<p>Each row names the question and the tool that answers it. Following the order prevents editing records before knowing whether the zone loads.</p>
` },
  { id: 'ch15-symptom', html: `<h4 id="ch15-symptom-match">Match the symptom to a layer</h4>
<p>NXDOMAIN for every name points at delegation; a failure seen only on one network points at a cache. The index turns a vague report into a first command.</p>
<h4 id="ch15-symptom-refine">Then refine</h4>
<p>Use the first command to narrow the layer, then run the section for that layer. Stop changing configuration until the failing layer is identified.</p>
` },
  { id: 'ch15-authority', html: `<h4 id="ch15-authority-three">Three empty answers</h4>
<p>NXDOMAIN says the name does not exist, NODATA says the name exists without that type, and an empty answer with no SOA says the server is not authoritative.</p>
<h4 id="ch15-authority-flags">Reading the flags</h4>
<p>The authority section and the status line carry the distinction. A single query with comments often settles the case without changing anything.</p>
` },
  { id: 'ch15-servfail', html: `<h4 id="ch15-servfail-validation">Validation failures</h4>
<p>SERVFAIL with DNSSEC usually means a broken chain: expired RRSIGs, a missing DS or a bad clock. The query that fails at one resolver may pass at another.</p>
<h4 id="ch15-servfail-isolate">Isolating the cause</h4>
<p>Compare with +cdflag to bypass validation, then inspect DS and DNSKEY at each level. Repair the chain rather than disabling validation.</p>
` },
  { id: 'ch15-https', html: `<h4 id="ch15-https-negotiation">Negotiation without a browser</h4>
<p>openssl s_client shows the presented certificate, protocol, cipher and verification result. Use -servername so SNI selects the certificate a browser would get.</p>
<h4 id="ch15-https-readings">Common readings</h4>
<p>A hostname mismatch means wrong SANs; an unknown issuer means a missing intermediate; a verification error at one client only means a stale trust store.</p>
` },
  { id: 'ch15-mail', html: `<h4 id="ch15-mail-policy">Policy from DNS</h4>
<p>Check SPF, DKIM and DMARC records as the receiver sees them, including each include. A policy that passes locally can fail after a provider changes its record.</p>
<h4 id="ch15-mail-endtoend">End-to-end delivery</h4>
<p>Send a test message to an external mailbox and inspect the authentication results header. Delivery to your own domain proves little about reputation.</p>
` },
];
