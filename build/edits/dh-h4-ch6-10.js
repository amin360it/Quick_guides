// h4 blocks for domains-hosting.html chapters 6-10 (28 sections, 56 h4).
module.exports = [
  { id: 'ch6-provider', html: `<h4 id="ch6-provider-models">Three ways to host a zone</h4>
<p>Registrar, host and dedicated DNS provider are three distinct operators of the same zone file. The operator determines who can change records and whether DNS fails along with another service.</p>
<h4 id="ch6-provider-tradeoffs">Reading the trade-off column</h4>
<p>Convenience is bought at the cost of a shared failure domain. A dedicated provider adds an API and independent nameservers, which is why it is the default for anything that must survive a hosting migration.</p>
` },
  { id: 'ch6-selection', html: `<h4 id="ch6-selection-tests">Tests, not feature lists</h4>
<p>Evaluate a provider with a real zone: export it, import it and query the result. The table turns each marketing claim into a command whose output either passes or fails.</p>
<h4 id="ch6-selection-failure">Failure domains and terms</h4>
<p>Anycast footprint, DNSSEC automation and data-residency terms show up only under load or during an incident. Check them before the zone is committed, not after.</p>
` },
  { id: 'ch6-secondary', html: `<h4 id="ch6-secondary-real">What counts as a second server</h4>
<p>A second NS record pointing at the same provider is not redundancy. The secondary must be configured as a secondary of the zone, with AXFR or IXFR transfer rights and a shared TSIG key.</p>
<h4 id="ch6-secondary-transfer">Transfer and notification</h4>
<p>The SOA serial, allow-transfer and also-notify settings are the whole contract between primary and secondary. Restrict transfers by key and source address before exposing the zone.</p>
` },
  { id: 'ch6-anycast', html: `<h4 id="ch6-anycast-buys">What anycast buys</h4>
<p>Anycast announces one address from many sites, so clients reach a nearby server and lose only a local site at a time. Latency and single-location resilience improve without any change to the records.</p>
<h4 id="ch6-anycast-limits">What anycast cannot buy</h4>
<p>All nameservers at one provider share a control plane and a software stack. Provider-wide failures are correlated, so real diversity means nameservers at different operators.</p>
` },
  { id: 'ch6-split', html: `<h4 id="ch6-split-delegation">Delegating a subtree</h4>
<p>A delegation gives the child zone its own NS set and its own change-control boundary. It is the right tool when a vendor or service needs DNS that the parent team must not touch.</p>
<h4 id="ch6-split-glue">Glue and parent-zone rules</h4>
<p>Glue for the child nameservers belongs in the parent zone and is not inherited from elsewhere. A nameserver inside the delegated subtree cannot serve as its own parent.</p>
` },

  { id: 'ch7-comparison', html: `<h4 id="ch7-comparison-isolation">The isolation axis</h4>
<p>Models differ mainly in what a bad neighbour or a bad deploy can affect. Shared hosting isolates at the process level; a VPS isolates at the VM level; containers isolate the artefact, not the operator duties.</p>
<h4 id="ch7-comparison-cost">Cost is not just the invoice</h4>
<p>A lower monthly price can be offset by operational work the model transfers back to you. Read the table as a division of responsibility before comparing prices.</p>
` },
  { id: 'ch7-shared', html: `<h4 id="ch7-shared-limits">Hard limits of a shared kernel</h4>
<p>CPU seconds, concurrent processes and inodes are enforced per account, and the limits are usually invisible until traffic spikes. Measure against the published limits before choosing the model.</p>
<h4 id="ch7-shared-at-limit">What happens at the limit</h4>
<p>Exceeding a limit produces 503 responses, queueing or suspension rather than a clear error. A shared plan is only safe when the workload peak sits well inside the quota.</p>
` },
  { id: 'ch7-vps', html: `<h4 id="ch7-vps-root">What root access gives you</h4>
<p>A VPS provides dedicated scheduling, memory and a filesystem, so you own the entire stack above the hypervisor. That freedom includes patching, backups, TLS and failure recovery.</p>
<h4 id="ch7-vps-boundary">The shared boundary</h4>
<p>The provider owns the hypervisor, physical network and storage array. Guest-level monitoring cannot see those layers, so provider status and host metrics remain part of the runbook.</p>
` },
  { id: 'ch7-managed', html: `<h4 id="ch7-managed-owned">What the platform owns</h4>
<p>Managed and PaaS platforms take the base image, security patching, web server and certificate lifecycle off your hands. The application, its configuration and its data remain yours.</p>
<h4 id="ch7-managed-remains">What remains yours</h4>
<p>Environment variables, deploy hooks, database connections and observability are still your responsibility. Delegating the OS reduces surface area, not accountability.</p>
` },
  { id: 'ch7-cloud', html: `<h4 id="ch7-cloud-burden">Control versus burden</h4>
<p>IaaS leaves you running machines; containers make the artefact portable but add orchestration, secrets and rollout strategy. Each step toward flexibility moves work back into your team.</p>
<h4 id="ch7-cloud-boundary">Choosing the boundary</h4>
<p>Pick the smallest platform that satisfies the workload constraints. A flat site rarely needs a cluster, and a stateful service rarely benefits from an ephemeral one.</p>
` },
  { id: 'ch7-sizing', html: `<h4 id="ch7-sizing-measured">Match measured properties</h4>
<p>Request rate, content volatility and latency tolerance determine the fit better than a feature list. Measure them before provisioning, then revisit after a real traffic cycle.</p>
<h4 id="ch7-sizing-edge">When the edge does the work</h4>
<p>Static and cacheable content is served cheaply from object storage plus a CDN. Origin capacity matters only for the uncached fraction, which is the number to size for.</p>
` },

  { id: 'ch8-name-based', html: `<h4 id="ch8-name-based-host">The Host header as a routing key</h4>
<p>HTTP/1.1 and later carry the requested hostname in every request, so one listener can serve many sites. The server chooses a block by matching that header against server_name or ServerName.</p>
<h4 id="ch8-name-based-order">Matching rules and precedence</h4>
<p>Exact names, wildcards and the default block are tried in a defined order. An unexpected match is almost always a wildcard or a default catching a name you forgot to configure.</p>
` },
  { id: 'ch8-nginx', html: `<h4 id="ch8-nginx-redirect">Canonical host and redirect</h4>
<p>The first block redirects the bare domain and forces HTTPS before any application logic runs. Keeping the redirect at the edge avoids duplicate content and inconsistent cookies.</p>
<h4 id="ch8-nginx-tls">Certificate and proxy settings</h4>
<p>The TLS block names the certificate, protocols and the upstream. Proxy headers preserve scheme, host and client address so generated links and rate limits remain correct.</p>
` },
  { id: 'ch8-apache', html: `<h4 id="ch8-apache-vhost">The httpd equivalent</h4>
<p>Apache expresses the same routing with VirtualHost blocks and ServerName plus ServerAlias. The plain-HTTP vhost exists only to redirect; the TLS vhost carries the real configuration.</p>
<h4 id="ch8-apache-consistency">Keeping both servers consistent</h4>
<p>When nginx and httpd sit behind each other, only one should terminate TLS and set forwarded headers. Duplicate redirects or two certificate layers make failures hard to trace.</p>
` },
  { id: 'ch8-proxy', html: `<h4 id="ch8-proxy-upstream">Choosing an upstream</h4>
<p>The upstream pool defines members, a balancing method and failure detection. least_conn and max_fails keep traffic away from a server that is already failing.</p>
<h4 id="ch8-proxy-headers">Preserving client identity</h4>
<p>Proxy headers carry the original host, scheme and address to the application. Without them the app sees the proxy as every client, breaking logs, rate limits and absolute URLs.</p>
` },
  { id: 'ch8-default', html: `<h4 id="ch8-default-why">Why a default block exists</h4>
<p>The first block for a listen address receives requests whose Host matches nothing. Without an explicit catch-all, an arbitrary hostname can reach your site and be indexed.</p>
<h4 id="ch8-default-safe">A safe catch-all</h4>
<p>Return a fixed error or an empty response from the default block. It also gives scanners and misconfigured clients a deterministic answer.</p>
` },
  { id: 'ch8-tls-sni', html: `<h4 id="ch8-tls-sni-select">Certificate selection during the handshake</h4>
<p>SNI carries the hostname in the ClientHello, before the HTTP request exists. The server uses it to select which certificate to present on a shared address.</p>
<h4 id="ch8-tls-sni-missing">When SNI is missing</h4>
<p>Clients without SNI receive the default certificate and fail verification for every other name. Multi-domain certificates and explicit defaults are the two mitigation paths.</p>
` },

  { id: 'ch9-protocol', html: `<h4 id="ch9-protocol-refuse">Refuse the broken versions</h4>
<p>SSL 2.0, SSL 3.0, TLS 1.0 and TLS 1.1 are broken or deprecated and must not be enabled for compatibility. A modern policy permits TLS 1.2 and 1.3 with authenticated ciphers.</p>
<h4 id="ch9-protocol-ciphers">Cipher policy as configuration</h4>
<p>Prefer AES-GCM and ChaCha20-Poly1305 with forward secrecy. Cipher order and protocol limits belong in configuration so they can be audited and rolled out together.</p>
` },
  { id: 'ch9-cert-anatomy', html: `<h4 id="ch9-cert-anatomy-fields">Issuer, subject and validity</h4>
<p>The certificate binds a subject name to a public key and is signed by an issuer. Check the subject, SAN list and validity window before the file is deployed.</p>
<h4 id="ch9-cert-anatomy-extensions">Extensions that decide acceptance</h4>
<p>Key usage, extended key usage and the authority information extension determine whether clients accept the chain. Most failures are missing SANs or an incomplete chain, not a bad key.</p>
` },
  { id: 'ch9-acme', html: `<h4 id="ch9-acme-proof">Proof of control</h4>
<p>ACME issues certificates only after the client proves it controls the requested names. HTTP-01, DNS-01 and TLS-ALPN-01 differ in where the proof is published and which wildcard names they support.</p>
<h4 id="ch9-acme-account">Account keys and challenges</h4>
<p>The account key authorises issuance and should be protected like a credential. Choose the challenge that matches your exposure: DNS-01 for wildcards, HTTP-01 when port 80 is already served.</p>
` },
  { id: 'ch9-certs', html: `<h4 id="ch9-certs-certbot">certbot in webroot mode</h4>
<p>certbot obtains and installs certificates while leaving the web server in place. Webroot mode writes a temporary challenge file into a served directory and needs no port binding.</p>
<h4 id="ch9-certs-caddy">Caddy automatic issuance</h4>
<p>Caddy requests and renews certificates as part of serving a site. It removes a separate cron job but makes the storage location and ACME account state part of the deployment.</p>
` },
  { id: 'ch9-renewal', html: `<h4 id="ch9-renewal-dryrun">Dry-run before production</h4>
<p>A renewal that has never been exercised is a latent outage. Run the renew command in dry-run mode and confirm the deploy hook reloads the server.</p>
<h4 id="ch9-renewal-timers">Timers and alerting</h4>
<p>Verify the systemd timer or cron entry is active and alert on certificate expiry from an external vantage. Renewal success without a reload still leaves the old certificate in memory.</p>
` },
  { id: 'ch9-chains', html: `<h4 id="ch9-chains-whole">Send the whole chain</h4>
<p>A server must send the leaf plus every intermediate up to a trust anchor. Browsers that cached an intermediate hide the defect; fresh clients do not.</p>
<h4 id="ch9-chains-stapling">Stapling and verification</h4>
<p>OCSP stapling lets the server deliver revocation status with the handshake. Verify the presented chain from an external client, not from the machine that cached it.</p>
` },

  { id: 'ch10-h2', html: `<h4 id="ch10-h2-framing">Multiplexing and HPACK</h4>
<p>HTTP/2 carries concurrent streams over one connection using binary frames and compressed headers. The gain is largest on high-latency links with many small assets.</p>
<h4 id="ch10-h2-operations">Operational obligations</h4>
<p>One connection concentrates traffic, so tuning and flow-control settings matter more. TLS is effectively required by browsers, and header compression changes how observability tools are configured.</p>
` },
  { id: 'ch10-h3', html: `<h4 id="ch10-h3-quic">QUIC over UDP</h4>
<p>HTTP/3 runs on QUIC, which implements its own reliable transport and per-stream loss recovery over UDP. A lost packet stalls only the affected stream.</p>
<h4 id="ch10-h3-firewall">Firewall assumptions</h4>
<p>UDP port 443 must be permitted and middleboxes must not assume TCP semantics. Connection migration means a client address can change without a new handshake.</p>
` },
  { id: 'ch10-cdn', html: `<h4 id="ch10-cdn-moves">What moves to the edge</h4>
<p>TLS termination, caching, compression and DDoS absorption move to the CDN. Application logic, databases and authoritative state stay at the origin.</p>
<h4 id="ch10-cdn-origin">What the origin must change</h4>
<p>The origin must accept traffic from the edge, preserve client addresses and avoid generating cacheable responses per request. CORS, cookies and cache keys need review.</p>
` },
  { id: 'ch10-edge', html: `<h4 id="ch10-edge-two">Two independent handshakes</h4>
<p>Client to edge and edge to origin are separate TLS sessions with separate certificates and policies. A valid edge certificate does not validate the origin leg.</p>
<h4 id="ch10-edge-verify">Verifying both legs</h4>
<p>Test the external hostname and the origin connection independently. Authenticated origin pulls and a pinned CA keep the second leg from being a blind spot.</p>
` },
  { id: 'ch10-origin', html: `<h4 id="ch10-origin-hide">Hide the origin address</h4>
<p>Serving only through the edge removes the origin from direct reach and lets the CDN absorb volumetric attacks. Direct IP access should be blocked at the host firewall.</p>
<h4 id="ch10-origin-identity">Restore client identity</h4>
<p>Forwarded headers reconstruct the visitor address for logs, rate limiting and geo rules. Trust them only from the edge, or a client can spoof them.</p>
` },
];
