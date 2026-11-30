// Prose for package-publishing.html, chapters 10 and 11. Sixteen sections were
// a heading followed by one comment-only sample; the samples are good and stay
// verbatim, the prose around them was missing.
module.exports = [
  {
    id: 'ch10-spectrum',
    lead: `<p class="topic-desc">Every distribution choice sits somewhere between total control and total convenience, and the trade is not reversible once you have users.</p>
    <p>Distribution is not a technical preference. It decides who can install your software, how they find out a new version exists, and what you are obliged to keep running. The spectrum in the sample runs from hosting the bytes yourself to a public registry that resolves your package by name, and each step trades control for reach.</p>
    <h4 id="ch10-spectrum-question">One question decides most of it</h4>
    <p>Does this need to be <em>resolved</em> as a dependency? If another project will list you in its manifest and expect a version solver to pick you, you need a registry, because that is the only channel with metadata a solver can read. If a human downloads one file and runs it, a release page or your own site is enough, and a registry adds ceremony nobody asked for.</p>`,
    tail: `<h4 id="ch10-spectrum-cost">Control is a cost you keep paying</h4>
    <p>Self-hosting looks free because the storage is cheap. What you are buying is a permanent obligation: TLS certificates, retention policy, access control, bandwidth during a launch, and the support burden of an install path only your documentation explains. A public registry takes all of that and hands you rate limits, name disputes and a review queue in exchange.</p>
    <p>Most projects need two channels, not one, and they are usually a registry for the library plus releases for anything executable. More than that is justified by a specific audience (Debian users, Homebrew users), never by the hope of more reach.</p>`
  },
  {
    id: 'ch10-monorepo',
    lead: `<p class="topic-desc">Publishing many packages from one repository is a graph problem, not a scripting problem.</p>
    <p>A monorepo turns one change into a question with several right answers: which packages changed, which packages depend on those, and which of those dependents need a new version even though their own source did not move. Answering it by hand works until the repository has thirty packages, and then it silently stops working because nobody notices the dependent that was missed.</p>`,
    tail: `<h4 id="ch10-monorepo-split">What the tool decides and what you decide</h4>
    <p>The mechanical half is safe to automate: walk the dependency graph, find the changed leaves, compute the publish order, run the registry calls. The judgement half is the version number, because a major bump is a promise to users and a tool cannot know whether a signature change is a breaking change for them.</p>
    <p>That is why the mature tools split the two: Changesets asks a human for an intent per change, then derives every dependent bump from the graph. A tool that guesses the bump will eventually guess a minor on a breaking change, and the cost of that mistake is a broken install for everyone who trusted the range.</p>
    <h4 id="ch10-monorepo-partial">A partial publish is the failure to design for</h4>
    <p>Publishing twenty packages is twenty network calls and the third can fail. Design the release so that re-running it is safe: check whether a version already exists before pushing it, publish leaves before dependents, and treat "already published" as success rather than as an error. A release that cannot be resumed is a release that ends with half the graph at 1.4.2 and the rest at 1.4.1.</p>`
  },
  {
    id: 'ch10-os',
    lead: `<p class="topic-desc">Deb and rpm packages are an answer to a policy question, not a technical one.</p>
    <p>A distribution package exists because somebody else controls the machine. On a corporate Linux desktop a self-updating binary is often blocked outright, and the IT team will install only signed packages from a repository they can audit. On a server fleet, one packaging mechanism for everything is worth more than the best per-tool installer.</p>`,
    tail: `<h4 id="ch10-os-metadata">The metadata is the product</h4>
    <p>Most of the work is not the binary, it is what the package declares. Dependencies determine whether it installs at all on a machine that already has a different library version. The changelog is what a systems administrator reads before approving an upgrade. The copyright file is what a legal review looks at. A package that installs but declares nothing is one that breaks the next distribution upgrade.</p>
    <h4 id="ch10-os-cost">The cost is the tail, not the build</h4>
    <p>Building a deb is an afternoon. Supporting one is years: users on an older distribution expect the package to keep working, which usually means building against an older glibc than your CI defaults to, and backporting security fixes to versions you no longer want to think about. Do it when there is a named audience, and say in the documentation which distributions and versions you actually build for.</p>`
  },
  {
    id: 'ch10-multi',
    lead: `<p class="topic-desc">Several channels is normal. What is not normal is discovering halfway through that only two of them went out.</p>
    <p>Publishing to more than one place is the ordinary shape of a real tool: source to a registry, binaries to release pages, a formula for the package manager, a deb for the fleet. Each channel exists for a distinct audience, and none of them is redundant. The cost is not the extra upload, it is that a release now has several independent chances to half-succeed.</p>`,
    tail: `<h4 id="ch10-multi-partial">Design for the half-finished release</h4>
    <p>Decide the order once and encode it: the package first, then the release page that points at it, then the installers that reference the release. If a step fails, the failure leaves the world at the previous version, which is recoverable, rather than advertising a version that cannot be installed.</p>
    <p>Every step should also be idempotent. A release job that fails on the fourth channel will be re-run, and the first three must not mind. Check for an existing version, skip it, and continue. The alternative is a release process that only works when nothing goes wrong, which is exactly when you do not need it.</p>`
  },
  {
    id: 'ch10-bins',
    lead: `<p class="topic-desc">Binaries are a build matrix, a signature and a checksum, and only the first is fun.</p>
    <p>Shipping an executable means committing to a set of platforms, and the set is smaller than people assume. Four targets cover almost every user: linux-amd64, linux-arm64, darwin-arm64 and windows-amd64. Every additional target is another binary to build, sign, test and explain when it breaks.</p>`,
    tail: `<h4 id="ch10-bins-trust">The checksum is not optional</h4>
    <p>A download from a release page is a file from the internet, and a user has no way to know it is the file you built. Publishing a checksum file and signing it is what turns "download this" into a verifiable claim. It also lets an installer refuse a corrupted or substituted download, which is the difference between a supply-chain incident and an inconvenience.</p>
    <h4 id="ch10-bins-install">Installation is part of the product</h4>
    <p>The matrix is worthless if installing requires reading a wiki. A Homebrew tap, a Scoop bucket, or a one-line install script that fetches the right asset and verifies its checksum is what makes the binaries real. Pick the one that matches your users and keep the manual download page as the fallback for platforms you do not cover.</p>`
  },
  {
    id: 'ch10-oss',
    lead: `<p class="topic-desc">Licensing is a business decision with technical consequences, and only four models survive contact with real users.</p>
    <p>A licence is not a moral statement about openness, it is the rule that decides who may use your work and on what terms. The models in the sample are the ones that have been tested commercially, and each of them puts the boundary in a different place: what the free tier lacks, what counts as commercial use, or which features are reserved.</p>`,
    tail: `<h4 id="ch10-oss-change">Changing a licence is the expensive move</h4>
    <p>A relicensing does not undo the old licence on old versions, so anyone who needs the old terms can fork from the last release under them. The usual outcome is a fork that keeps the community and a company that keeps the trademark, and neither side is wrong. Plan for it before the change, because the reaction to a surprise relicensing is more expensive than the revenue it protects.</p>
    <h4 id="ch10-oss-write">Write down what the boundary means</h4>
    <p>Whatever model you choose, the boundary must be defensible in one sentence a user can repeat: the free version handles production for small teams, or the paid version adds hosted infrastructure. A boundary that shifts with each release, or that the documentation never states, invites the two questions that cost the most: what exactly am I paying for, and can I trust it to stay that way.</p>`
  },
  {
    id: 'ch10-ghreleases',
    lead: `<p class="topic-desc">Release pages are the default for binaries because they are immutable, discoverable and already trusted.</p>
    <p>A release is a named, dated, versioned set of files attached to a tag. That sounds mundane and it is exactly what consumers of an executable need: a URL that is stable, an upload that can never be replaced in place, and a page their colleagues can link to. Most home-grown download pages do one of those three badly.</p>`,
    tail: `<h4 id="ch10-ghreleases-url">Pin the tag, not "latest"</h4>
    <p>Every release also produces a latest-alias URL, which is convenient for a human reading a page and wrong for a script. A download that always fetches latest gives a different byte stream on different days with no version in the filename and no way to correlate a bug report with a build. Installers should resolve a version, then fetch the asset for that version, so a re-run installs the same thing twice.</p>
    <h4 id="ch10-ghreleases-notes">The notes are for the person debugging at two in the morning</h4>
    <p>Generated notes list the merged pull requests, which is close to useless to a consumer. The part that earns the release page is a short, hand-written section: what changed in behaviour, what broke, and what a user has to do. Add that above the generated list and leave the list, because it is the audit trail.</p>`
  },
  {
    id: 'ch10-direct',
    lead: `<p class="topic-desc">Serving the archive from your own site is the simplest channel to build and the most expensive one to keep.</p>
    <p>A directory of tarballs behind a web server is a distribution channel with no dependencies on anyone. It also has no metadata, no version solver, no access control and no uptime guarantee that someone else maintains. What it does have is total control over naming, retention and the download experience.</p>`,
    tail: `<h4 id="ch10-direct-duties">What you inherit when you host it yourself</h4>
    <p>You inherit the availability requirement, the TLS certificate, the bandwidth bill on release day, and the support requests from every network that blocks your host. You also inherit the security obligation: a download page that does not publish checksums asks users to trust whatever the connection gave them.</p>
    <p>The channels are not exclusive. Hosting a tarball is a reasonable fallback for the systems your registry does not cover, particularly in a network that blocks a public registry by policy. Treat it as a fallback with a documented checksum, not as the primary way anyone is told to install.</p>`
  },
  {
    id: 'ch10-selfupdate',
    lead: `<p class="topic-desc">A self-updater is a second release channel, and it runs with the privileges your users gave the first install.</p>
    <p>Building update checking into a tool is attractive: it removes the upgrade step nobody performs. It also means your update code runs on hundreds of machines with whatever rights the tool already has, and that it becomes the shortest path an attacker can take to those machines. The mechanism deserves more thought than the feature list.</p>`,
    tail: `<h4 id="ch10-selfupdate-rules">The rules an updater has to keep</h4>
    <p>Verify before executing: fetch a manifest, check its signature against a key you control, and only then download and run the artefact. Never update over plain HTTP, never accept a manifest without a version, and never let a redirect change the host you are verifying against. If a check fails, keep the installed version and tell the user, because a failed update is survivable and a corrupt one is not.</p>
    <p>Do not elevate silently. An updater that asks for administrator rights to write into a protected location is an updater that trains users to approve a prompt. Stage the new version, apply it on the next launch, and keep the previous binary so a rollback is a file rename rather than a reinstall.</p>
    <h4 id="ch10-selfupdate-rollout">Roll out like a service</h4>
    <p>An update shipped to every client at once leaves you no way to stop a bad build. Percentage rollout, a kill switch in the manifest, and a version floor that can be withdrawn are the three controls that turn an incident into a delay. Without them the only remedy is a new release, which reaches users only if the broken one lets them check for it.</p>`
  },
  {
    id: 'ch11-deprecate',
    lead: `<p class="topic-desc">Deprecation is a communication problem that happens to involve code.</p>
    <p>Removing a feature is easy. What makes it safe is the interval between announcing that it will go and the release where it is gone, and that interval exists for the people who depend on it. Everything else - the warning, the changelog, the migration note - is how the interval is made useful.</p>`,
    tail: `<h4 id="ch11-deprecate-phases">Three phases, in this order</h4>
    <p>Announce in the release notes and the documentation, and warn at runtime only when the call is made, not on import. Then keep it working for at least one minor release, longer for anything a large share of users touch. Only then remove it, and remove it in a major version with a changelog line that names the version it went in and the replacement.</p>
    <p>The exception is a security fix, where the interval is not available. In that case remove or disable immediately, say why in the advisory, and accept the breakage as the smaller of two problems. Users forgive a forced break for a vulnerability; they do not forgive a silent one.</p>`
  },
  {
    id: 'ch11-handover',
    lead: `<p class="topic-desc">Handing a package over is a continuity question, and continuity is mostly a list of things that only the current maintainer can access.</p>
    <p>A package can outlive the interest of the person who started it. When that person moves on, what the next maintainer needs is not the repository, it is the keys: registry ownership, the domain in the README, the CI secrets, the signing key, and the publication rights. A handover that transfers only the code leaves a package nobody can release.</p>`,
    tail: `<h4 id="ch11-handover-transfer">What has to move</h4>
    <p>Registry ownership and publishing rights, in every registry you publish to. The domain and the email address that receive security reports. The CI tokens and the environment secrets that publish. Any signing key or notarisation identity, or the release pipeline stops producing verifiable artefacts. And the trademark, if there is one, because it is the part a fork cannot legally take.</p>
    <h4 id="ch11-handover-write">Write the runbook before you need it</h4>
    <p>The test of a handover is whether a competent stranger can cut a release without asking anything. A short file in the repository that says how to publish, where the credentials live, which accounts must be granted access and what the support expectations are turns a nine-month archaeology project into an afternoon.</p>`
  },
  {
    id: 'ch11-lifecycle',
    lead: `<p class="topic-desc">Maintenance is the period between 1.0 and the release that says it is finished, and it is longer than anyone plans for.</p>
    <p>A package that has users has obligations that have nothing to do with new features: answering the issue that is actually a bug, keeping the dependency ranges installable, and deciding what happens when a transitive dependency is abandoned. A maintenance lifecycle is the plan for those obligations, written down before they become urgent.</p>`,
    tail: `<h4 id="ch11-lifecycle-signals">Signals a user can read</h4>
    <p>Whether a package is maintained is guessed from evidence: recent releases, answered issues, a changelog with dates, a supported-versions table. A package that is stable and quiet looks abandoned, which is why a release that changes nothing but records that it was tested against current dependencies is worth more than it looks.</p>
    <h4 id="ch11-lifecycle-sunset">Sunsetting honestly</h4>
    <p>When the time comes to stop, say so in the README, in the registry description and in a final release. Name the alternative if there is one, and keep answering security reports for a stated period. A package that is quietly abandoned without a notice leaves every downstream user to discover it through an unfixed vulnerability, which is the one outcome a maintainer can always avoid.</p>`
  },
  {
    id: 'ch11-per-ecosystem',
    lead: `<p class="topic-desc">Every registry has its own irreversible rules, and they are discovered at the worst possible moment.</p>
    <p>Publishing is a one-way operation almost everywhere, but the details differ: how long a version can be removed, whether a name can be reused, whether a scope can be transferred, and what happens to installs that already resolved the removed version. Reading those rules before the first publish takes ten minutes and prevents the incident that takes a week.</p>`,
    tail: `<h4 id="ch11-per-ecosystem-bite">The differences that bite</h4>
    <p>Unpublish windows are short or nonexistent, and a removed version usually still resolves for anyone with a lockfile. Name reuse is either blocked forever or granted after a wait, which decides whether a typo in your first release is permanent. Scopes and organisations can be transferred, individual names sometimes cannot. And integrity hashes mean a re-published artefact breaks every existing lockfile even if the code is identical.</p>
    <p>Treat the first publish of a new name as a production change: correct scope, correct licence field, correct repository URL, because those are the fields that are awkward to fix after people have installed it.</p>`
  },
  {
    id: 'ch11-security',
    lead: `<p class="topic-desc">A published package is an attack surface with your name on it, and a report needs somewhere to go.</p>
    <p>The moment a package has users, someone will find a vulnerability in it. What determines the damage is not the bug, it is whether the reporter has a private channel, whether you can ship a fix without announcing the flaw first, and whether the registries let you publish it quietly. A disclosure process is the difference between a coordinated fix and a public exploit.</p>`,
    tail: `<h4 id="ch11-security-channel">The channel comes first</h4>
    <p>A security policy file naming an address, a response expectation and a scope is the whole minimum. Without it, reports arrive as public issues, and a public issue is a disclosure. Registries and hosting platforms also let you register a security contact per package; do that, because it is the address a researcher checks first.</p>
    <h4 id="ch11-security-fix">When the fix is a breaking change</h4>
    <p>Sometimes the safe behaviour is not the compatible one, and the fix has to break an API. Publish the fix, mark the affected versions as vulnerable in the advisory, and give dependent maintainers the smallest possible migration. Announcing the break and the vulnerability in the same advisory is normal and expected; sitting on the fix to avoid the break is how a known flaw stays exploitable for a year.</p>`
  },
  {
    id: 'ch11-funding',
    lead: `<p class="topic-desc">Funding decides how much maintenance is possible, and pretending otherwise is how maintainers burn out quietly.</p>
    <p>The work that keeps a package usable - triage, dependency updates, security fixes, releases - is invisible until it stops. Money does not buy features, it buys the hours in which that invisible work happens. Deciding how the project is funded is therefore a decision about its reliability, not about its roadmap.</p>`,
    tail: `<h4 id="ch11-funding-models">Models that scale past one person</h4>
    <p>Donations fund goodwill, not salaries, and they scale with attention rather than with use. Paid support and hosted services scale with adoption, which is the same thing that creates the support load. Dual licensing scales with commercial use, which is concentrated enough to invoice. Most sustainable projects combine one of those with corporate sponsorship tied to a named maintainer, because a company will pay for continuity it can point at.</p>
    <h4 id="ch11-funding-no">Saying no is part of the model</h4>
    <p>An unfunded project still has to decide what it will not do: no bespoke integrations, no support for an end-of-life runtime, no response to a demand phrased as an entitlement. Writing those limits into the contributing guide is not unfriendliness, it is the only way the funded work keeps happening.</p>`
  },
  {
    id: 'ch11-unpublish',
    lead: `<p class="topic-desc">Unpublishing is rarely possible and always disruptive, so the useful skill is knowing the alternatives.</p>
    <p>Taking a version down feels like the fix for a bad release. It usually is not: installs that already resolved the version keep working from a lockfile, mirrors and proxies keep serving copies, and consumers who pin a range see a resolution failure they cannot explain. The removal creates the incident rather than resolving it.</p>`,
    tail: `<h4 id="ch11-unpublish-alternatives">What to do instead of removing</h4>
    <p>Deprecate the version with a message that names the replacement, so an install warns but still succeeds. Withdraw the distribution tag so a fresh install resolves elsewhere. Publish a fixed version and mark the broken one as vulnerable in the advisory system, which is the record consumers actually check. Each of those leaves the ecosystem consistent while stopping new use of the bad code.</p>
    <h4 id="ch11-unpublish-when">When removal is the right answer</h4>
    <p>Remove when the published artefact contains a secret, or when it is malware, or when it infringes someone else's rights. Those are the cases where a lockfile resolving to the old version is itself the problem. Everything else is a deprecation, and the registry is right to make removal hard.</p>`
  }
];
