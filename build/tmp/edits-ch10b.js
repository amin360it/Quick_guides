// Prose for tech-networking.html, chapter 10b. Every section was a comment-only
// code dump with 13-41 bytes of prose around it. The heading ids and text are
// untouched, so the sidebar, the ch-toc block and the band's topic count stay
// valid; only paragraphs and h4 sub-headings are added.
module.exports = [
  {
    id: 'ch10b-model',
    lead: `<p class="topic-desc">A cache, a routing system and an edge server - and the whole chapter follows from keeping them apart.</p>
    <p>A content delivery network is not one product. It is a cache that stores copies of your responses, a routing layer that decides which copy a given visitor reaches, and an HTTP server that runs close to that visitor and applies your policy before a request ever touches your origin. Every provider sells the three together, and almost every confusing CDN incident is one of them misfiring while the other two behave perfectly.</p>
    <h4 id="ch10b-model-parts">Three parts, three different failures</h4>
    <p>The cache is what makes a CDN fast in the ordinary case: a hit is answered from memory in a few milliseconds and the origin sees nothing at all. Its failure mode is staleness - the right bytes, too old, served to someone who expected today's. The routing layer is what makes a CDN fast for a visitor two continents away. Its failure mode is distance: a perfectly correct response from a point of presence that is not actually near the user. The edge server terminates TLS and evaluates the rules you wrote, so its failure mode is policy: a cache key missing a header, a redirect loop, a rule that matched one path too many.</p>
    <p>Those three do not share a fix, which is why the first diagnostic question is always which one is misbehaving. A low hit rate is a cache problem: read the key, the TTL, and look for a <code>private</code> or <code>no-store</code> that crept in. A high hit rate with slow responses is a routing problem: measure time to first byte from real client locations, never from your laptop. A correct response served to the wrong person is a policy problem, and it lives in the rule set, not in the cache.</p>`,
    tail: `<h4 id="ch10b-model-not">What a CDN is not</h4>
    <p>It is not a guarantee of speed. It is a guarantee that a request <em>may</em> be answered closer to the user, and whether it is depends on the cache key, the TTL and the routing, in that order. A CDN in front of an endpoint that cannot be cached is a proxy with extra hops and one more party that can fail.</p>
    <p>It is not a backup of your origin. When the origin is unreachable and nothing is cached, the CDN has nothing to serve. That is precisely what <code>stale-if-error</code> is for, and it only works for objects that were cached before the outage began.</p>
    <p>And it is not a security boundary, although it is often where security gets enforced. A CDN absorbs volumetric traffic well, but it will not stop an application-layer attack that your cache happily stores and then multiplies. Authentication, authorisation and rate limits remain yours.</p>`
  },
  {
    id: 'ch10b-dns',
    lead: `<p class="topic-desc">The CNAME is the whole mechanism, and the TTL is the dial you turn when you need to move.</p>
    <p>Getting a visitor to the edge is a naming problem rather than a caching one. You point a hostname at the provider with a CNAME, the provider's authoritative DNS answers with an address belonging to a nearby point of presence, and the client connects there. Your origin's address never appears in the answer, which is why resolving your own domain returns an address you do not recognise and have never configured.</p>
    <h4 id="ch10b-dns-chain">Reading the chain</h4>
    <p>Resolve the hostname from two different resolvers before concluding anything. Two different answers are normal and healthy, because each resolver asks from a different place and each gets the nearest edge. An answer that never varies, from every resolver in every region, is the interesting case: it usually means your DNS host flattened the CNAME into an A record, and the provider has lost the ability to route you at all.</p>`,
    tail: `<h4 id="ch10b-dns-ttl">TTL is a migration dial, not a performance setting</h4>
    <p>Resolver caches keep an answer for its TTL, so the TTL is how long a wrong answer can survive your correction. During normal operation a few minutes is plenty. Before a planned migration, lower it to sixty seconds a day in advance, so that every copy of the old value has expired by the time you make the change, then raise it again once the new target has been stable for a week. Lowering it at the moment of the change accomplishes nothing, because resolvers already hold the old answer.</p>
    <p>What DNS cannot give you is fast failover. Even a sixty-second TTL leaves up to a minute of clients sending traffic to the old target, plus the resolvers that ignore TTLs, plus the clients pinned by a long-lived connection. Sub-second failover is a job for anycast, which moves the decision into routing instead of leaving it in caches.</p>`
  },
  {
    id: 'ch10b-anycast',
    lead: `<p class="topic-desc">One address, hundreds of locations, and BGP deciding which one you reach.</p>
    <p>An anycast address is announced from many places at once. Routing performs the selection: every network along the path chooses its own best route to that prefix, and the shortest path for a given network ends at the nearest announcement. Nothing in the protocol knows about latency or geography, only about path length and policy, which is why "nearest" is a good approximation and never a guarantee.</p>`,
    tail: `<h4 id="ch10b-anycast-failover">What anycast buys, and what it does not</h4>
    <p>The operational gift is failover without touching DNS. Withdraw the announcement from one location and the routing table reconverges, usually in seconds, and clients move to the next-best path without a name ever being re-resolved. The cost is that you cannot pin a user to a location: after a routing change or a mobile handover, the same client can reach a different point of presence, which matters if you keep session state at the edge.</p>
    <p>The common mistake is to treat anycast as DDoS protection. It spreads an attack across locations, which raises the cost of saturating any single one, but it also delivers that attack to every location at once. What actually saves you is a scrubbing layer and rate limits in front of the cache; the routing merely decides where the packets land.</p>`
  },
  {
    id: 'ch10b-headers',
    tail: `<h4 id="ch10b-headers-scope">Three scopes, and the one that decides</h4>
    <p>The header appears twice in a cache conversation and the two appearances are unrelated. In a response it tells every cache on the path what may be stored and for how long. In a request it tells the cache what this particular client wants: revalidate, bypass entirely, or accept a stale copy. A cache obeys the tighter of the two, so a browser sending <code>no-cache</code> still misses even when the edge holds a fresh copy.</p>
    <p>The distinction that matters most in practice is <code>max-age</code> against <code>s-maxage</code>. <code>max-age</code> applies to the browser, so it governs whether a repeat visit is instant. <code>s-maxage</code> applies to shared caches only and overrides it there, so it governs how much traffic reaches your origin. A page that should feel fresh on reload but cost one origin request a day wants a short <code>max-age</code> next to a long <code>s-maxage</code>, and that pairing is common enough to be worth memorising.</p>
    <h4 id="ch10b-headers-mistake">The two mistakes that are made constantly</h4>
    <p><code>no-cache</code> is not <code>no-store</code>. The first says "store it, but ask the origin before every reuse", and it is exactly right for HTML that must never be stale. The second says "do not keep this at all", and it is right for a bank statement. Choosing the second when you meant the first throws away every byte of revalidation and cannot be undone at the client.</p>
    <p>The other is <code>immutable</code> without a versioned URL. The directive promises that the bytes behind this URL will never change, so a browser stops asking. If the URL is stable and the content is not, you have told every visitor to keep the old file until the max-age expires, and no amount of purging at the edge reaches the copy already in their profile.</p>`
  },
  {
    id: 'ch10b-key',
    lead: `<p class="topic-desc">The key is what the cache thinks identity means; get it wrong in either direction and you either leak or waste.</p>
    <p>A cache entry is addressed by its key, and the key is a short list: scheme, host, path, query string, and whatever headers a rule adds. Anything not in the key is invisible to the cache, which is what makes the failure modes symmetric. Too little in the key and two different responses share one entry, so one user can be served another's content. Too much in the key and a single response is stored a thousand times, so the hit rate collapses and the origin sees exactly the traffic you bought a CDN to avoid.</p>
    <h4 id="ch10b-key-default">What is in the key by default</h4>
    <p>Every provider agrees that scheme, host, path and the whole query string belong in the key, then diverges on headers: Cloudflare adds nothing unless a Cache Rule says so, CloudFront takes an explicit whitelist, Fastly takes whatever you configure. That divergence is why a cache-key bug found on one provider does not reproduce on another, and why the key is the first thing to read from the provider's own documentation rather than assume from a blog post.</p>`,
    tail: `<h4 id="ch10b-key-strip">Stripping what does not change the body</h4>
    <p>Analytics tags, cache busters and session identifiers in a query string are the most common cause of a hit rate near zero. Every distinct value is a distinct object, so a five-variant tracking parameter turns one cached page into five, and a session identifier turns it into one per user while filling the cache with objects nobody will request again.</p>
    <p>Stripping them takes three coordinated changes, and doing only one leaves a partial fix that is worse than none: normalise the query at the CDN so the key stops varying, normalise it at the origin too so a request that bypasses the CDN still matches, and stop emitting the parameter from the application, because a parameter you cannot control will come back with the next feature. A header or a path segment is usually the better place for a value the application genuinely needs.</p>`
  },
  {
    id: 'ch10b-stale',
    lead: `<p class="topic-desc">Two directives that decide what the cache does at the moment it would otherwise have to wait for your origin.</p>
    <p>Every cache reaches a moment where the object it holds is too old to serve and the origin must be asked. By default that moment is a synchronous request, so the user waits for your origin, and if the origin is down the user waits for a timeout instead. Both stale directives exist to move that request off the critical path, and together they are the cheapest resilience a static site can have.</p>`,
    tail: `<h4 id="ch10b-stale-window">Choosing the window</h4>
    <p>Both directives take a number of seconds, and that number is a promise about how old the content may be when a reader sees it. For documentation or a marketing page, hours are fine. For a price, a stock level or a legally required notice, they are not, and no amount of engineering makes a stale price correct. Decide by asking what a reader would do differently if the value were an hour old; if the answer is "nothing", the window can be long.</p>
    <p>One consequence deserves stating plainly: <code>stale-while-revalidate</code> hides your origin's latency from users but not from your monitoring. An origin that has become slow will look healthy at the edge and unhealthy in your graphs, and both readings are true. Alert on the background refresh as well as on user-facing latency, or you will learn about a degrading origin from a customer.</p>`
  },
  {
    id: 'ch10b-purge',
    lead: `<p class="topic-desc">Two ways to make a cached object stop being served, and only one of them scales.</p>
    <p>Invalidation is the part of caching that no provider has made pleasant. There are exactly two ideas: tell the cache to forget a specific object, or change that object's address so the old entry is never asked for again. Everything else is a variation on those two, and the second one is nearly always the right answer.</p>`,
    tail: `<h4 id="ch10b-purge-hash">Why a content hash beats a purge</h4>
    <p>A versioned filename makes invalidation unnecessary rather than fast. The new build produces a new name, so the new URL is a miss by definition and the old object simply stops being requested. Nothing has to be told anything, no API call can fail, no rate limit applies, and a visitor halfway through a session keeps working against assets that still exist.</p>
    <p>A purge, by contrast, is a call to a third party that may be rate limited, may take a minute to reach every point of presence, and costs money on some plans. That is acceptable for the few cases versioning cannot cover, such as a page that must disappear for legal reasons. It is not acceptable as the mechanism for shipping ordinary content changes, and a purge issued on every save is how a small team discovers its provider's rate limits in production.</p>
    <h4 id="ch10b-purge-tags">Cache tags, when the invalidation has to be surgical</h4>
    <p>Tagging is what makes purge usable at scale. The origin attaches one or more tags to a response - a product identifier, a collection name - and the cache indexes the object under them. A later purge names the tag rather than the URL, so one call invalidates every page that embedded that product without your having to know which pages those are. It is the only invalidation model that survives a page assembled from a dozen fragments.</p>`
  },
  {
    id: 'ch10b-tls',
    lead: `<p class="topic-desc">The certificate moves to the edge, which changes both what you must manage and what your origin is allowed to be.</p>
    <p>When a CDN terminates TLS, the certificate for your hostname lives on the provider rather than on your server. That is usually the point: a managed certificate is issued and renewed automatically, and the origin can sit behind a private network link speaking plain HTTP with no public certificate at all. It also means the origin can no longer tell who connected, since every connection now arrives from the CDN. That is what forwarded headers exist for, and it is why they must be trusted only from the provider's published address ranges.</p>
    <h4 id="ch10b-tls-kinds">Managed, custom, or per-customer</h4>
    <p>A managed certificate is the default: free, renewed automatically, and valid for the hostnames you have proved you control. A custom certificate is for a wildcard, for extended validation, or when policy requires you to hold the private key. A per-customer certificate is the third case, for a platform serving customer-owned domains, and it carries the most operational weight because validation and renewal now depend on people outside your organisation.</p>`,
    tail: `<h4 id="ch10b-tls-hsts">HSTS is a one-way door</h4>
    <p><code>Strict-Transport-Security</code> tells a browser to refuse plain HTTP to your host for the lifetime named in the header, and the preload list goes further by shipping that rule inside the browser itself. That is worth having, and worth reading twice before you send it. A stray subdomain that only ever worked over HTTP, an internal hostname that leaked into public DNS, and a development server on the same parent domain all become unreachable in a browser that has seen the header. Start with a short lifetime, confirm that every subdomain serves TLS, then raise it.</p>
    <p>Send the header at the origin as well as at the edge. The edge covers what passes through it; the origin covers the health check, the direct call from your own office, and the day the CDN configuration is wrong. Those are exactly the requests you cannot afford to have downgraded.</p>`
  },
  {
    id: 'ch10b-tiered',
    lead: `<p class="topic-desc">Why one layer of cache is not enough at scale, and what belongs between the edge and your origin.</p>
    <p>A cache with two hundred locations has two hundred independent chances to miss. When a popular object expires, all two hundred can miss inside the same second, and your origin receives two hundred identical requests for a document it needs twenty milliseconds to build each time. That is the thundering herd, and it is a caching problem that no amount of origin hardware fixes cheaply.</p>`,
    tail: `<h4 id="ch10b-tiered-order">The order in the list below matters</h4>
    <p>Most teams work from the bottom of that list upwards, and it is backwards. Shielding an origin that takes four seconds to answer makes a miss cheap for the edge and still slow for the reader; making the origin answer in fifty milliseconds removes the problem instead of masking it. A long TTL then makes misses rare, so only afterwards is a shield worth configuring, because its job is to make the misses that remain cheap.</p>
    <p>Whatever you decide about caching, the origin should accept traffic only from the CDN. An IP allow-list at the firewall or cloud security group is the highest-value security step available to a CDN-fronted site, and it is routinely skipped because everything works without it. Fetch the provider's ranges automatically rather than typing them, and exempt your health checkers by name - otherwise the day the ranges change you will lock out your own monitoring first.</p>`
  },
  {
    id: 'ch10b-api',
    lead: `<p class="topic-desc">A CDN in front of an API is a cache in front of responses that were probably not designed to be shared.</p>
    <p>Putting a CDN in front of a JSON API is a common reflex and a frequent incident. The cache does exactly what it is told: it stores a <code>GET</code> response and serves it to the next requester, which is correct for a public catalogue and a data leak for anything keyed to a user. The reflex is not wrong, but the work it requires is real, and almost all of it sits in the response headers rather than in the dashboard.</p>`,
    tail: `<h4 id="ch10b-api-headers">Three header rules that prevent most of the incidents</h4>
    <p>First, be explicit about public data instead of relying on a default. A response genuinely identical for everyone can carry <code>public</code> with a short max-age; everything else should say <code>private, no-store</code>. "Not stated" is interpreted differently by different caches, and one of those interpretations is "cacheable".</p>
    <p>Second, never let an error be cached. A 500 held for an hour turns a transient failure into a sustained outage, and a 404 cached for a URL that was created a minute later produces a support ticket that is very hard to diagnose. Errors go out with <code>no-store</code>.</p>
    <p>Third, treat the presence of an <code>Authorization</code> header as a bypass signal in a cache rule rather than as something a cache infers. Some caches refuse to store authenticated responses unless told <code>public</code>, none is obliged to, and the behaviour differs by product and by version.</p>
    <h4 id="ch10b-api-case">When a CDN in front of an API is right</h4>
    <p>Absorbing volumetric attack is the strongest reason, and for any public API it is usually decisive by itself. TLS termination off your own hardware, connection reuse for clients on poor mobile networks, and geographic latency for a read-heavy public endpoint are all genuine benefits. Against them you trade visibility, an extra failure domain, and cache bugs that become data-leak bugs. That trade is worth making deliberately; it is not worth making by adding a CDN and leaving the defaults where they were.</p>`
  },
  {
    id: 'ch10b-privacy',
    lead: `<p class="topic-desc">Where personal data ends up in a cache, and the two misconfigurations that turn caching into a disclosure.</p>
    <p>A CDN processes personal data the moment it serves a request, because a request carries an IP address and the provider writes it to a log. Whether that is a problem is a question of law and contracts rather than of caching, but the technical half is yours: what the edge stores, what it sets on the client, and whether a personalised response can be stored at all.</p>`,
    tail: `<h4 id="ch10b-privacy-leak">The personalised-content leak</h4>
    <p>The most damaging CDN misconfiguration is also the easiest to ship. The origin sets a session cookie and returns <code>Cache-Control: public</code>. The cache stores the rendered page, cookie and all, and the next requester receives it. The cookie does not prevent this: a cookie is an instruction to the client, and a shared cache has no reason to read one. The page looks correct to whoever tests it, because the first request in a session is always a miss.</p>
    <p>Testing it needs a second request from a different identity. Load a page as one user, change something, then load the same URL in a private window as another user and confirm you see the second user's data. If the private window shows the first user's content, that is the leak. Repeat the check after every change to caching rules, because this is the fault that reappears whenever a new route is added by copying a header line from a public page.</p>`
  },
  {
    id: 'ch10b-labs',
    lead: `<p class="topic-desc">Six measurements that turn the rest of this chapter into something you have seen for yourself.</p>
    <p>The labs are ordered by how much they teach per minute. The first three can be run against any public site in a few minutes each, and will tell you more about that site's caching than its own documentation will. The last three need a site you control, because they change behaviour rather than observe it.</p>
    <p>Record what you measure as you go. A CDN configuration is a set of predictions about what a cache will do, and the only way to know whether the predictions hold is to write the number down before the change and read it again after.</p>`
  }
];
