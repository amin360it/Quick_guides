'use strict';
/*
 xx-packs.js - concrete domain vocabulary for the 16 new guides.
 Each pack supplies mechanisms, formats, metrics, failures, validation,
 datastructures, tools and specs used by xx-compose.js to write substantive,
 subject-specific prose and code samples.
*/
const FAMILY = {
  web: {
    mechanisms: ['semantic markup with landmark regions', 'cascade layers separating tokens, base and components', 'flexible box alignment with intrinsic sizing', 'CSS grid tracks defined by minmax and auto-fit', 'mobile-first media queries with fluid clamp typography', 'progressive enhancement from valid HTML', 'focus-visible outlines with reduced-motion fallbacks', 'component classes composed over local custom properties'],
    formats: ['HTML5 documents with lang and viewport meta', 'SCSS partials compiled to minified CSS', 'design-token maps in JSON', 'component preview pages', 'accessibility checklists and contrast reports'],
    metrics: ['contrast ratio at least 4.5:1 for body text', 'Cumulative Layout Shift below 0.1', 'Largest Contentful Paint under 2.5 s', 'touch targets at least 44 by 44 CSS px', 'no horizontal overflow at 360 px'],
    failures: ['a specificity war caused by !important overrides', 'an unlabelled control that fails keyboard use', 'layout shift from images without dimensions', 'a breakpoint that hides essential navigation', 'low contrast colour chosen by eye'],
    validation: ['HTML validation and axe-core checks', 'keyboard-only walkthrough of every interactive element', 'DevTools responsive inspection at 360, 768 and 1440 px', 'visual snapshot diff on component changes', 'computed contrast audit in both themes'],
    datastructures: ['a token map keyed by semantic role', 'a cascade of base, layout and component layers', 'a breakpoint table with min-width thresholds', 'a class registry deduplicated by responsibility'],
    tools: ['Chrome DevTools Elements and Lighthouse', 'W3C HTML validator and axe', 'Sass CLI with source maps', 'Playwright for responsive visual checks'],
    specs: ['360 px mobile viewport with no horizontal scroll', '44 px minimum interactive target', '4.5:1 body text contrast, 3:1 UI edges', '100 KB budget for compiled CSS'],
  },
  pydata: {
    mechanisms: ['vectorized operations over contiguous buffers', 'explicit dtype and shape contracts at every boundary', 'views sharing memory with copy-on-write awareness', 'broadcasting along aligned trailing axes', 'index alignment keyed by labels rather than position', 'chunked processing with bounded peak memory', 'deterministic seeding through a Generator', 'method chaining with schema assertions'],
    formats: ['Parquet files with typed columns', 'CSV with documented delimiters and null markers', 'NumPy .npy and .npz archives', 'JSON records with explicit units', 'a data dictionary mapping columns to types and owners'],
    metrics: ['peak RSS under 2x the input size', 'vectorized throughput above 1M rows/s for simple transforms', 'zero silent dtype upcasts', '100% of missing values explicitly accounted for', 'reproducible output hash across runs'],
    failures: ['SettingWithCopyWarning hiding a silent no-op', 'an unintended view mutation corrupting the source', 'broadcasting a wrong axis into a giant array', 'target leakage from a future-derived feature', 'float overflow from unchecked integer squares'],
    validation: ['assert shape, dtype and null-count contracts', 'compare against a golden fixture with np.allclose', 'profile memory with tracemalloc or memory_profiler', 'validate joins with cardinality assertions', 'run a deterministic seed replay'],
    datastructures: ['an ndarray with shape, dtype and strides', 'a DataFrame indexed by stable keys', 'a Categorical column for repeated labels', 'a sparse matrix for mostly-zero features', 'a rolling window buffer for time series'],
    tools: ['NumPy, Pandas and SciPy', 'pytest and hypothesis for property tests', 'Parquet and Arrow for columnar IO', 'cProfile and line_profiler for hotspots'],
    specs: ['explicit dtype for every stored column', 'floating tolerance rtol=1e-8, atol=1e-10', 'chunk size 100,000 rows for large files', 'single-seed reproducibility in CI'],
  },
  torch: {
    mechanisms: ['dynamic autograd graph with explicit detach points', 'module parameters registered on the device', 'minibatch iteration with zero_grad before backward', 'mixed precision via autocast and GradScaler', 'deterministic seeding for data loading and init', 'checkpoint selection on validation metric rather than train loss', 'gradient clipping to bound exploding updates'],
    formats: ['state_dict checkpoints with version metadata', 'Dataset and DataLoader pipelines', 'TensorBoard or W&B run logs', 'ONNX or TorchScript exported artifacts'],
    metrics: ['validation loss improving for consecutive epochs', 'GPU utilization above 70% during training', 'batch latency p95 under 50 ms at inference', 'gradient norm below clipping threshold', 'reproducible accuracy within 0.2% across seeds'],
    failures: ['forgetting optimizer.zero_grad and accumulating gradients', 'a tensor silently left on CPU', 'in-place mutation breaking autograd', 'data leakage between train and validation splits', 'OOM from retaining computation graphs during eval'],
    validation: ['overfit one batch to verify the learning loop', 'gradient flow check on every parameter', 'shape assertions inside forward', 'evaluate with torch.inference_mode', 'compare exported model outputs against eager'],
    datastructures: ['a tensor with shape, dtype, device and strides', 'an nn.Module tree of parameters and buffers', 'a Dataset yielding (input, target) pairs', 'an optimizer state keyed by parameter'],
    tools: ['PyTorch, torchvision and torch.utils.data', 'CUDA and nvidia-smi', 'TensorBoard and pytest', 'torch.compile and ONNX Runtime'],
    specs: ['float32 weights with AMP bfloat16 on supported GPUs', 'gradient clip norm 1.0', 'pin_memory=True with num_workers=2..4', 'checkpoint every N epochs plus best validation'],
  },
  genai: {
    mechanisms: ['token-budgeted context assembly', 'grounded retrieval with citation spans', 'schema-validated structured output', 'bounded tool-calling loop with approval gates', 'reranking after hybrid lexical plus vector search', 'regression evaluated against a golden prompt suite', 'input and output guardrails with audit trails'],
    formats: ['versioned prompt templates', 'JSON Schema tool contracts', 'embedding vectors with source metadata', 'trace records with token and cost fields', 'evaluation datasets with expected rubrics'],
    metrics: ['grounded answer faithfulness above 0.9', 'p95 end-to-end latency under 3 s', 'cost per resolved task within budget', 'tool-call success rate above 98%', 'zero PII leakage in logged outputs'],
    failures: ['hallucinated answer unsupported by retrieved context', 'indirect prompt injection in a fetched document', 'chunk boundaries splitting an essential table', 'unbounded agent loop burning tokens', 'silent schema violation downstream'],
    validation: ['run golden-set evaluation before prompt changes', 'assert retrieved sources contain the cited claim', 'test adversarial and empty inputs', 'check token and cost deltas in CI', 'red-team tool permissions with negative cases'],
    datastructures: ['a chunk table with embedding, source and offsets', 'a conversation buffer with role-tagged messages', 'a tool registry keyed by schema name', 'a trace tree of spans and token counts'],
    tools: ['embedding indexes and vector stores', 'structured-output clients and JSON Schema validators', 'prompt evaluation harnesses', 'OpenTelemetry tracing and dashboards'],
    specs: ['max context 8k tokens per request', 'top-k=5 with cosine similarity threshold 0.75', 'tool loop capped at 5 iterations', 'per-request cost alert above $0.05'],
  },
  bi: {
    mechanisms: ['star schema with conformed dimensions', 'query folding pushed to the source', 'filter context propagation through relationships', 'DAX measures evaluated at visual grain', 'incremental refresh with a rolling window', 'row-level security enforced at the dataset', 'named ranges and deterministic keys in sheets'],
    formats: ['Power Query M scripts', 'DAX measure definitions', 'PBIX and deployment pipeline artifacts', 'Google Sheets formulas and Apps Script', 'CSV exports with documented column contracts'],
    metrics: ['report visual load under 3 s', 'refresh completion within the SLA window', 'zero broken relationships or circular dependencies', 'measure totals reconciled to source within 0.01%', 'all charts with accessible labels and contrast'],
    failures: ['many-to-many relationship inflating totals', 'context transition applied in the wrong measure', 'formula referencing a shifting row range', 'gateway credential expiry breaking refresh', 'silent duplicate keys in a dimension'],
    validation: ['reconcile headline measures to raw source totals', 'test RLS by viewing as each role', 'profile DAX with Performance Analyzer', 'audit formulas for #REF and #N/A errors', 'dry-run refresh before publishing'],
    datastructures: ['a fact table with foreign keys and additive measures', 'a dimension table with unique surrogate keys', 'a date table marked as the calendar', 'a pivot cache with grouped fields', 'a lookup map keyed by business ID'],
    tools: ['Power BI Desktop and Service', 'Power Query and DAX Studio', 'Google Sheets QUERY and FILTER', 'Apps Script and GAS logging'],
    specs: ['one row per entity per day in the fact grain', 'dimensions with unique non-null keys', 'refresh window under 30 minutes', 'no implicit measures in certified datasets'],
  },
  foundations: {
    mechanisms: ['invariant stated before the loop', 'divide-and-conquer with an explicit base case', 'amortized cost bounded by potential or resize policy', 'two-pointer and sliding-window state maintenance', 'hash map lookup replacing repeated scans', 'recursion with decreasing subproblem size', 'assertions checked against brute force on small inputs'],
    formats: ['executable Python or JavaScript solutions', 'complexity notes with worst-case bounds', 'test tables covering normal and edge inputs', 'step-by-step trace diagrams', 'property-based test generators'],
    metrics: ['time complexity meets the target bound', 'space usage within the stated budget', 'correct on empty, single and duplicate inputs', 'passes randomized brute-force comparison', 'clear explanation in under five sentences'],
    failures: ['off-by-one bound at the array edge', 'a missing base case causing stack overflow', 'mutating a collection while iterating', 'ignoring duplicate keys in a hash map', 'using recursion where an iterative queue is safer'],
    validation: ['trace by hand on a three-element example', 'run unit tests including empty input', 'compare against a brute-force oracle on random cases', 'measure growth by doubling input size', 'prove the loop invariant inductively'],
    datastructures: ['a contiguous array with index arithmetic', 'a node chain with head and next pointers', 'an adjacency list mapping vertex to neighbours', 'a stack of frames for DFS', 'a min-heap stored in an array'],
    tools: ['Python 3 and pytest', 'JavaScript and Node.js for browser-free runs', 'hypothesis for property testing', 'a debugger or trace printer'],
    specs: ['O(n) time for single-pass scans', 'O(log n) search on sorted data', 'O(1) amortized append', 'explicit handling of empty and null inputs'],
  },
  aws: {
    mechanisms: ['least-privilege IAM policies with role assumption', 'VPC isolation with subnet tiers and controlled egress', 'immutable infrastructure deployed from versioned templates', 'autoscaling on measured demand with health checks', 'encryption at rest via KMS envelopes and in transit via TLS', 'idempotent event handlers with dead-letter queues', 'canary or blue-green rollout with automated rollback'],
    formats: ['CloudFormation or CDK templates', 'Terraform HCL modules and state', 'AWS CLI JSON output', 'boto3 scripts', 'runbooks with exact CLI verification commands'],
    metrics: ['availability of 99.95% for the service', 'p95 API latency under 300 ms', 'zero public S3 buckets in production', 'monthly cost variance below 10% of budget', 'recovery time under 15 minutes for a single-AZ loss'],
    failures: ['an overly broad iam:PassRole granting privilege escalation', 'a public subnet exposing a database', 'missing idempotency causing duplicate order writes', 'S3 bucket policy denying its own KMS key', 'unbounded Lambda concurrency exhausting downstream DB connections'],
    validation: ['IAM Access Analyzer and policy simulator', 'terraform plan and CloudFormation change sets', 'VPC reachability analyzer and flow logs', 'load test with failover drill', 'cost explorer and budget alerts after rollout'],
    datastructures: ['an account and region map for workloads', 'a VPC CIDR and subnet allocation table', 'a tag taxonomy for cost allocation', 'a state file mapping resources to intent', 'an event envelope with idempotency key'],
    tools: ['AWS CLI and Console', 'CDK, CloudFormation and Terraform', 'CloudWatch, CloudTrail and X-Ray', 'boto3 and IAM Access Analyzer'],
    specs: ['at least two Availability Zones for production', 'KMS encryption on all sensitive buckets and volumes', 'mandatory tags: owner, env, cost-center', 'DLQ after 3 delivery attempts'],
  },
  sec: {
    mechanisms: ['default-deny policy with explicit allow lists', 'threat modelling over documented trust boundaries', 'phishing-resistant MFA and short-lived credentials', 'defence in depth across identity, host, network and app', 'structured logging with correlation IDs', 'least privilege with time-bound elevation', 'tested containment and recovery runbooks'],
    formats: ['threat model documents and attack trees', 'policy-as-code rules in YAML or Rego', 'SIEM detection queries', 'incident timelines and postmortems', 'SBOM and signed build attestations'],
    metrics: ['MTTD under 5 minutes for critical alerts', 'MTTR under 60 minutes for contained incidents', 'critical vulnerability remediation within 7 days', 'MFA coverage at 100% for privileged accounts', 'false-positive rate below 10% on paging rules'],
    failures: ['an overly permissive wildcard in a firewall rule', 'shared admin credentials with no rotation', 'log retention too short to reconstruct an incident', 'an unmonitored service account with static keys', 'a backup that is reachable by the same compromised identity'],
    validation: ['tabletop and live containment exercises', 'red-team verification of detection coverage', 'policy lint and negative test suite', 'restore drill from immutable backups', 'audit log completeness review'],
    datastructures: ['an asset and owner inventory', 'a trust-boundary matrix', 'a finding with severity, evidence and ticket', 'a detection rule with MITRE technique mapping', 'an incident timeline with timestamps'],
    tools: ['SIEM and EDR telemetry', 'OSQuery and Sysmon', 'OpenSCAP and CIS benchmarks', 'Wireshark, Sigma and YARA'],
    specs: ['MFA mandatory for all administrative access', '90-day rotation for non-managed secrets', '90-365 day log retention by policy', 'immutable offline backups tested monthly'],
  },
  mobile: {
    mechanisms: ['value semantics with copy-on-write collections', 'optional unwrapping with guard and nil coalescing', 'protocol-oriented composition over inheritance', 'structured concurrency with actors and Sendable', 'SwiftUI unidirectional state flow', 'Codable decoding with explicit error mapping', 'ARC ownership with weak delegates'],
    formats: ['Swift source files and SwiftPM packages', 'SwiftUI views and previews', 'XCTest and Swift Testing suites', 'Codable JSON DTOs', 'App Store metadata and signing config'],
    metrics: ['app launch under 2 s on a mid-range device', '60 fps scrolling with no main-thread blocking', 'zero retain cycles in memory graph', 'unit test coverage above 70% on domain logic', 'crash-free sessions above 99.5%'],
    failures: ['a strong delegate reference creating a retain cycle', 'unsafe state mutation across actor boundaries', 'force-unwrapping an optional from a network response', 'performing network IO on the main actor', 'stale @State duplicated from a source of truth'],
    validation: ['XCTest and Swift Testing unit runs', 'UI tests on key flows', 'Xcode Memory Graph and Instruments Time Profiler', 'accessibility inspector checks', 'TestFlight beta crash triage'],
    datastructures: ['a value-type struct with Codable fields', 'an Identifiable array for list rendering', 'a Task group for structured concurrency', 'an Observable store for shared state', 'a Result or typed Error for async failure'],
    tools: ['Xcode, Swift 6 and SwiftPM', 'SwiftUI, URLSession and SwiftData', 'XCTest and Swift Testing', 'Instruments and TestFlight'],
    specs: ['main-actor isolation for UI state', 'explicit Sendable conformance across tasks', '44 pt minimum tap targets', 'iOS deployment target pinned per release'],
  },
};

function P(family, overrides) {
  const o = JSON.parse(JSON.stringify(FAMILY[family]));
  for (const [k, v] of Object.entries(overrides || {})) {
    if (Array.isArray(v)) o[k] = Array.from(new Set([...(o[k] || []), ...v]));
    else o[k] = v;
  }
  return o;
}

module.exports = {
  'aws': P('aws', {
    mechanisms: ['S3 versioning with object-lock retention', 'Lambda reserved concurrency and provisioned concurrency', 'RDS Multi-AZ synchronous standby'],
    tools: ['IAM Access Analyzer', 'AWS Config'],
    specs: ['budget alarm at 80% and 100% of monthly forecast'],
  }),
  'w3-css': P('web', {
    mechanisms: ['W3.CSS utility classes composed without a build step', 'w3-row and w3-col responsive grid fractions', 'w3-hide-small and w3-hide-medium visibility utilities'],
    tools: ['W3.CSS reference and browser DevTools'],
    specs: ['w3-col based on 12-column responsive fractions'],
  }),
  'intro-to-html-css': P('web', {
    mechanisms: ['semantic HTML landmarks before styling', 'CSS box-sizing: border-box on all elements', 'custom properties for colour and spacing tokens'],
    formats: ['a valid HTML5 document with lang, charset and viewport', 'an external stylesheet linked in head'],
    specs: ['one h1 per page', 'viewport meta present on every page'],
  }),
  'sass': P('web', {
    mechanisms: ['@use module namespaces replacing @import', '@forward exposing a documented public API', 'mixin parameters with defaults and @content hooks'],
    formats: ['SCSS partials compiled to a single CSS bundle', 'source maps mapping compiled rules to partials'],
    specs: ['maximum nesting depth of three levels', 'token maps declared in one _tokens.scss'],
  }),
  'numpy': P('pydata', {
    mechanisms: ['ndarray views sharing base memory', 'broadcasting with explicit np.newaxis', 'ufunc out parameter reusing allocated buffers', 'SeedSequence spawning independent child generators'],
    tools: ['NumPy and pytest', 'np.testing assertions'],
    specs: ['float64 for linear algebra, float32 for large arrays'],
  }),
  'pandas': P('pydata', {
    mechanisms: ['loc label indexing with explicit copy', 'merge validate=m:1 to guard cardinality', 'assign and pipe for chainable transformations', 'Categorical dtype for repeated string labels'],
    tools: ['Pandas, PyArrow and pytest'],
    specs: ['unique non-null index key on joined tables'],
  }),
  'scipy': P('pydata', {
    mechanisms: ['brentq bracketing for guaranteed root convergence', 'CSR sparse storage for matrix solves', 'scipy.optimize.minimize with analytic jac', 'solve_ivp with stiffness-aware method selection'],
    tools: ['SciPy and NumPy', 'pytest with known-answer fixtures'],
    specs: ['solver tolerance 1e-8 with iteration cap 1000'],
  }),
  'data-science': P('pydata', {
    mechanisms: ['preprocessing fitted inside cross-validation folds', 'group-aware splitting to prevent leakage', 'effect size reported beside p-value', 'experiment tracking for data and code versions'],
    formats: ['a data dictionary and problem statement', 'versioned notebooks and reproducible scripts', 'model cards with limitations'],
    specs: ['stratified or grouped splits with fixed seed'],
  }),
  'pytorch': P('torch', {
    mechanisms: ['torch.inference_mode for evaluation', 'optimizer.zero_grad(set_to_none=True)', 'autocast with GradScaler for AMP', 'DDP process groups for multi-GPU runs'],
    specs: ['AMP bfloat16 where supported, fallback float16 with GradScaler'],
  }),
  'gen-ai': P('genai', {
    mechanisms: ['hybrid BM25 plus vector retrieval with reranking', 'JSON Schema constrained decoding', 'citation spans traced back to chunk offsets', 'tool-call allow-list with human approval for writes'],
    specs: ['top-k=5 retrieval and max 5 tool iterations'],
  }),
  'power-bi': P('bi', {
    mechanisms: ['CALCULATE with explicit filter modifiers', 'context transition inside row iterators', 'query folding preserved in Power Query steps', 'incremental refresh partitioned by date'],
    formats: ['PBIX and deployment pipeline artifacts', 'DAX measure documentation with grain and definition'],
    specs: ['marked date table covering all fact dates'],
  }),
  'google-sheets': P('bi', {
    mechanisms: ['XLOOKUP with explicit not-found fallback', 'QUERY with parameterized cell references', 'ARRAYFORMULA with bounded ranges', 'Apps Script triggers with lock service'],
    formats: ['Sheets with named ranges and protected tabs', 'Apps Script bound to the spreadsheet'],
    specs: ['bounded ranges instead of entire-column array scans'],
  }),
  'intro-to-programming': P('foundations', {
    mechanisms: ['guard clauses before main logic', 'accumulator variables initialized before loops', 'assertions documenting expected results'],
    formats: ['small runnable scripts with clear names', 'a test file covering normal and edge inputs'],
    specs: ['meaningful variable names and no magic numbers'],
  }),
  'dsa': P('foundations', {
    mechanisms: ['sliding window shrinking until the invariant holds', 'binary search on a monotonic predicate', 'union-find with path compression and union by rank', 'dynamic programming state defined by subproblem boundary'],
    specs: ['state complexity stated before coding'],
  }),
  'cybersecurity': P('sec', {
    mechanisms: ['default-deny firewall zones', 'phishing-resistant MFA on identity providers', 'Sigma rules mapped to ATT&CK techniques', 'immutable offline backups with restore drills'],
    specs: ['MFA on 100% of privileged paths'],
  }),
  'swift': P('mobile', {
    mechanisms: ['@MainActor isolation for UI-facing state', 'actor for mutable shared state', 'withTaskGroup for structured concurrency', 'weak var for delegate relationships'],
    formats: ['SwiftPM package with test target', 'SwiftUI views with #Preview'],
    specs: ['Swift 6 strict concurrency enabled for new targets'],
  }),
};
