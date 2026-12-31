'use strict';
/*
 xx-compose.js - composes full guide data objects for the 16 new root guides.
 Structure per guide: 20 chapters x 5 h3 topics x 3 h4 prose blocks
 (>= 300 chars each) x 2 canonical code samples = 120 topics, 200 samples.
 Prose vocabulary and code syntax are chosen from the guide's domain family.
*/
const { CHAPTERS, ASPECTS } = require('./xx-blueprints');
const PACKS = require('./xx-packs');
const ROSTER = require('./xx-roster');

function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function c(t) { return '<code>' + esc(t) + '</code>'; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function pick(arr, seed, salt = 0) { return arr[(hash(seed) + salt * 7919) % arr.length]; }
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 42); }
function clean(s) { return String(s).replace(/[^a-zA-Z0-9 ,.:()/&+-]/g, '').trim(); }
function lowerFirst(s) { if (/^[A-Z]{2,}/.test(s)) return s; return s.charAt(0).toLowerCase() + s.slice(1); }

const LENSES = [
  ['Contract and invariants', 'Implementation walkthrough', 'Verification and failure handling'],
  ['Design constraints and ownership', 'Data flow and edge cases', 'Testing and measurement'],
  ['Core model and guarantees', 'Step-by-step construction', 'Production checklist'],
  ['Architecture and trade-offs', 'Concrete implementation', 'Quality gates'],
  ['Principles and boundaries', 'Execution path', 'Observability and recovery'],
];

function makeChapterLead(subject, chapter, pack, seed) {
  const variants = [
    `${chapter} is a core area of ${subject}. This chapter breaks the topic into five concrete mechanisms, each with explicit state ownership, numeric constraints and verification steps so the design stays predictable when dataset size, traffic or failure pressure rises.`,
    `A serious ${subject} implementation treats ${chapter} as a set of contracts rather than a list of features. The five subsections below define the data shapes, control flow, failure modes and measurements that engineering teams review before rollout.`,
    `${chapter} turns the goals of ${subject} into repeatable engineering decisions. Concrete schemas, bounded work and explicit recovery rules prevent an apparently working approach from turning into a silent correctness bug or an operational incident under load.`,
  ];
  return variants[hash(seed) % variants.length];
}

function makeTopicLead(subject, chapter, topic, seed) {
  const variants = [
    `${topic} sits at the centre of ${chapter.toLowerCase()} in ${subject}. This section defines the ownership boundary, the data contract and the measurable budget that keep the result predictable when inputs grow or edge cases appear.`,
    `In ${subject}, ${lowerFirst(topic)} determines how ${chapter.toLowerCase()} behaves under real working conditions. The design must name the authoritative owner, the failure behaviour and the metrics that show whether the implementation delivers the intended result.`,
    `${topic} turns the goals of ${chapter.toLowerCase()} into concrete decisions for ${subject}. Explicit types, bounded resources and testable recovery rules separate a working example from a maintainable solution you can trust in production.`,
  ];
  return variants[hash(seed) % variants.length];
}

function makeH4(subject, chapter, topic, pack, seed, idx) {
  const tl = lowerFirst(topic);
  const m1 = pick(pack.mechanisms, seed, idx + 1);
  const m2 = pick(pack.mechanisms, seed, idx + 5);
  const fmt = pick(pack.formats, seed, idx + 2);
  const metric = pick(pack.metrics, seed, idx + 3);
  const fail = pick(pack.failures, seed, idx + 4);
  const val = pick(pack.validation, seed, idx + 6);
  const ds = pick(pack.datastructures, seed, idx + 7);
  const tool = pick(pack.tools, seed, idx + 8);
  const spec = pick(pack.specs, seed, idx + 9);
  const builders = [
    () => [
      `Design ${tl} around ${c(m1)} so every state change has one unambiguous owner inside ${chapter.toLowerCase()}. Express the contract with ${c(fmt)} and validate it at the boundary before any change reaches real data or users. Target ${c(spec)} and record the invariant explicitly, because a rule that cannot be asserted will drift as the ${subject} project grows.`,
      `Implement the contract with ${c(ds)} to keep hot-path work bounded and predictable. Assign every operation an idempotency key so retries after a timeout cannot double-apply effects, and isolate expensive work behind a bounded queue or chunk size. Under ${subject} load, a single unguarded synchronous dependency in ${tl} can amplify ${c(fail)} into a widespread correctness problem, so fail fast and shed non-critical work first.`,
      `Verify ${tl} with ${c(val)} and expose quality signals through ${c(tool)}. Track both the technical measure (${c(metric)}) and the outcome a reader or operator actually sees. Before rollout, write the rollback condition and test it: a change in ${subject} is ready only when a bad input or regression can be detected and reversed within minutes.`,
    ],
    () => [
      `The central invariant for ${tl} is that authoritative facts have a single writer while derived copies can be rebuilt. Use ${c(m1)} to enforce that boundary in ${chapter.toLowerCase()}, and describe the representation with ${c(fmt)}. Numeric budgets such as ${c(spec)} belong in configuration checked by tests, not in comments or tribal knowledge.`,
      `During execution, hold transient working sets in ${c(ds)} and checkpoint only state that must survive a restart. Every external call from ${tl} needs a timeout, retry policy and idempotency key; otherwise ${c(fail)} will produce duplicate writes, stale entries or inconsistent results. Keep the fast path independent of slow analytics and administrative work.`,
      `Prove the behaviour using ${c(val)}, then monitor ${c(metric)} alongside error rate and saturation in ${c(tool)}. Roll out ${subject} changes in stages so regressions in ${tl} stay contained to one dataset, component or environment. Document the alert threshold, the owning team and the exact rollback step in the runbook.`,
    ],
    () => [
      `${chapter} depends on ${tl} behaving identically under steady input and peak bursts. Choose ${c(m1)} to bound resource use, and pin the schema to ${c(fmt)} with versioned field names so older tools and downstream consumers can still parse results during a rollout. Treat ${c(spec)} as a measured floor rather than an aspiration.`,
      `Store hot lookup state in ${c(ds)} and separate reliable control events from best-effort diagnostics. A common failure in ${subject} is allowing ${c(fail)} to cross a trust or availability boundary; enforce limits, rate controls and short lease expiries so one bad record cannot starve essential work. Use ${c(m2)} as the second line of defence.`,
      `Validate ${tl} through ${c(val)} before expanding capacity, and collect percentiles rather than averages. Alert when ${c(metric)} is breached for a sustained window and correlate signals in ${c(tool)} with the relevant change or run ID. Keep a golden artifact from the test so future ${subject} changes can be compared against a known-good baseline.`,
    ],
    () => [
      `Treat ${tl} as a contract between producers, consumers and operators. ${c(m1)} defines who may mutate state and under what guards, while ${c(fmt)} fixes the serialized representation. In ${subject}, an implicit contract in ${chapter.toLowerCase()} inevitably breaks during a partial deploy or mixed-version dataset, so version the schema and test compatibility explicitly against ${c(spec)}.`,
      `The implementation uses ${c(ds)} for bounded memory and predictable CPU cost. Emit a durable event before acknowledging irreversible actions, and make the consumer idempotent by key. When ${c(fail)} occurs, retries must converge rather than multiply work; combine exponential backoff with jitter and a dead-letter path for poison inputs.`,
      `Exercise the system with ${c(val)} and verify that ${c(metric)} holds at 1.3x peak load. Instrument ${c(tool)} with views split by stage, component and version so regressions point directly at the changed part of ${tl}. Ship behind a controlled rollout with an instant rollback and a documented kill switch.`,
    ],
    () => [
      `Good ${tl} design makes failure modes visible instead of hiding them behind retries. Build the mechanism on ${c(m1)}, keep the state representation in ${c(fmt)}, and set a hard budget of ${c(spec)} that the runtime enforces by shedding, queueing or rejecting work. For ${subject}, this is what separates graceful degradation from a full failure.`,
      `Use ${c(ds)} to make state transitions cheap to audit and cheap to undo. Guard every mutation with a precondition and a monotonic sequence or lease token, because ${c(fail)} often presents as two valid-looking writers racing on the same record. Keep diagnostics correlated so operators can reconstruct the timeline after the fact.`,
      `Confirm the invariants with ${c(val)} and keep a continuous check on ${c(metric)} through ${c(tool)}. Require a passing pre-merge gate for ${tl}, including a negative test for the dominant failure mode, and review the quality dashboard after the first production rollout before widening scope.`,
    ],
    () => [
      `${tl} must satisfy both correctness and responsiveness in ${chapter.toLowerCase()}. ${c(m1)} gives a bounded execution model, ${c(fmt)} gives an inspectable representation, and ${c(spec)} gives engineers a number to optimise rather than a vague goal. Nil, empty or stale inputs are treated as explicit errors, never silently coerced.`,
      `In the runtime path, keep recent state in ${c(ds)} and flush durable records asynchronously through an idempotent event boundary. Design against ${c(fail)} by placing bulkheads around dependencies and refusing to hold locks across slow calls. This is especially important in ${subject}, where load and error pressure often arrive together.`,
      `Run ${c(val)} to test recovery as well as steady state, and watch ${c(metric)} in ${c(tool)} with alerts tied to the error budget. Keep a replayable fixture for ${tl} so incidents can be reproduced locally and regressions are caught before they reach real data or production traffic.`,
    ],
  ];
  return builders[idx % builders.length]();
}

// ---------------- domain-specific code generators ---------------------------
function pyHeader(key) {
  switch (key) {
    case 'numpy': return 'import numpy as np';
    case 'pandas': return 'import pandas as pd\nimport numpy as np';
    case 'scipy': return 'import numpy as np\nfrom scipy import optimize, stats, linalg, sparse';
    case 'data-science': return 'import numpy as np\nimport pandas as pd\nfrom sklearn import model_selection, metrics';
    case 'pytorch': return 'import torch\nfrom torch import nn\nfrom torch.utils.data import DataLoader';
    case 'genai': return 'import json\nfrom dataclasses import dataclass, field';
    default: return 'from dataclasses import dataclass, field';
  }
}

function makePyCode(key, tag, topic, pack, seed, variant) {
  const unit = slug(topic).replace(/-/g, '_');
  const spec = pick(pack.specs, seed, 11).replace(/"/g, "'");
  const mech = pick(pack.mechanisms, seed, 12).replace(/"/g, "'");
  const tool = pick(pack.tools, seed, 13).replace(/"/g, "'");
  const title = clean(topic);
  if (variant === 'test') {
    return ['python', `# ${tag} - ${title}: contract test
import pytest

def test_${unit}_contract():
    # Mechanism: ${mech}
    # Budget: ${spec}
    result = run_${unit}(input_fixture())
    assert result is not None
    assert len(result) > 0
    assert abs(metric(result)) >= 0.0
    assert tool_available('${tool}')

def test_${unit}_edge_cases():
    with pytest.raises(ValueError):
        run_${unit}(None)
    assert run_${unit}([]) in ([], 0, None)
`];
  }
  if (key === 'numpy') {
    return ['python', `# ${tag} - ${title}
${pyHeader(key)}

def run_${unit}(values):
    # Mechanism: ${mech}
    arr = np.asarray(values, dtype=np.float64)
    if arr.ndim == 0:
        raise ValueError('expected at least a 1-D array')
    result = np.zeros_like(arr, dtype=np.float64, order='C')
    np.add(arr, arr.mean(axis=-1, keepdims=True), out=result)
    assert result.shape == arr.shape
    return result

if __name__ == '__main__':
    sample = np.arange(12, dtype=np.float64).reshape(3, 4)
    print('${tag}', run_${unit}(sample).shape, 'budget=${spec}')
`];
  }
  if (key === 'pandas') {
    return ['python', `# ${tag} - ${title}
${pyHeader(key)}

def run_${unit}(frame: pd.DataFrame) -> pd.DataFrame:
    # Mechanism: ${mech}
    required = {'id', 'value', 'timestamp'}
    missing = required - set(frame.columns)
    if missing:
        raise ValueError(f'missing columns: {sorted(missing)}')
    out = (
        frame.assign(value=pd.to_numeric(frame['value'], errors='coerce'))
        .dropna(subset=['value'])
        .assign(timestamp=lambda d: pd.to_datetime(d['timestamp'], utc=True))
        .sort_values(['id', 'timestamp'])
        .reset_index(drop=True)
    )
    assert out['value'].notna().all()
    return out

if __name__ == '__main__':
    df = pd.DataFrame({'id': [1, 1], 'value': [10, None], 'timestamp': ['2026-01-01', '2026-01-02']})
    print('${tag}', run_${unit}(df).shape, 'budget=${spec}')
`];
  }
  if (key === 'scipy') {
    return ['python', `# ${tag} - ${title}
${pyHeader(key)}

def run_${unit}(x, y):
    # Mechanism: ${mech}
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    if x.shape != y.shape or x.size < 2:
        raise ValueError('x and y must share shape with at least two points')
    model = lambda p: p[0] * x + p[1] - y
    res = optimize.least_squares(model, x0=[1.0, 0.0], xtol=1e-8, max_nfev=1000)
    if not res.success:
        raise RuntimeError(res.message)
    return res.x, float(np.sqrt(np.mean(res.fun ** 2)))

if __name__ == '__main__':
    xs = np.linspace(0, 10, 25)
    print('${tag}', run_${unit}(xs, 2.5 * xs + 1.0)[0], 'budget=${spec}')
`];
  }
  if (key === 'pytorch') {
    return ['python', `# ${tag} - ${title}
${pyHeader(key)}

class ${unit.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')}Module(nn.Module):
    def __init__(self, dim: int = 32) -> None:
        super().__init__()
        # Mechanism: ${mech}
        self.net = nn.Sequential(nn.Linear(dim, dim), nn.ReLU(), nn.Linear(dim, 1))

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        if x.ndim != 2:
            raise ValueError('expected a 2-D batch tensor')
        return self.net(x)

def train_step(model, batch, optimizer, device='cpu'):
    x, y = batch
    model.train()
    optimizer.zero_grad(set_to_none=True)
    with torch.autocast(device_type=device, enabled=(device == 'cuda')):
        loss = nn.functional.mse_loss(model(x.to(device)), y.to(device))
    loss.backward()
    nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    optimizer.step()
    return float(loss.detach())
`];
  }
  if (key === 'genai') {
    return ['python', `# ${tag} - ${title}
${pyHeader(key)}

@dataclass
class Request:
    query: str
    sources: list[str] = field(default_factory=list)
    request_id: str = 'req-001'

def build_payload(req: Request) -> dict:
    # Mechanism: ${mech}
    if not req.query.strip():
        raise ValueError('query must not be empty')
    return {
        'id': req.request_id,
        'task': '${unit}',
        'context': req.sources[:5],
        'schema': {'type': 'object', 'required': ['answer', 'citations']},
        'budget': '${spec}',
    }

if __name__ == '__main__':
    print(json.dumps(build_payload(Request('Explain the contract')), indent=2))
`];
  }
  return ['python', `# ${tag} - ${title}
${pyHeader(key)}

def run_${unit}(records):
    # Mechanism: ${mech}
    clean = []
    for item in records:
        if not isinstance(item, dict):
            raise ValueError('each record must be a mapping')
        clean.append({'id': item.get('id'), 'value': item.get('value', 0)})
    return sorted(clean, key=lambda r: (r['id'] is None, r['id']))

if __name__ == '__main__':
    sample = [{'id': 2, 'value': 20}, {'id': 1, 'value': 10}]
    print('${tag}', run_${unit}(sample), 'budget=${spec}')
`];
}

function makeWebCode(key, tag, topic, pack, seed, variant) {
  const unit = slug(topic);
  const title = clean(topic);
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  if (variant === 'css') {
    if (key === 'sass') {
      return ['scss', `// ${tag} - ${title}
// Mechanism: ${mech}
@use 'tokens' as t;

$${unit.replace(/-/g, '_')}_gap: t.$space-3;

.${unit} {
  display: grid;
  gap: $${unit.replace(/-/g, '_')}_gap;
  padding: t.$space-4;

  @media (min-width: t.$bp-md) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  &__item {
    border-radius: var(--radius);
    outline-offset: 2px;
    &:focus-visible { outline: 2px solid var(--brand); }
  }
}
`];
    }
    return ['css', `/* ${tag} - ${title} */
/* Mechanism: ${mech} */
.${unit} {
  box-sizing: border-box;
  display: grid;
  gap: var(--space-3, 1rem);
  padding: var(--space-4, 1.5rem);
}

@media (min-width: 48rem) {
  .${unit} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.${unit} :focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}
/* budget: ${spec} */
`];
  }
  if (key === 'w3-css') {
    return ['html', `<!-- ${tag} - ${title} -->
<!-- Mechanism: ${mech} -->
<section class="w3-container w3-padding-24 ${unit}">
  <div class="w3-row-padding">
    <div class="w3-col s12 m6 l4">
      <div class="w3-card w3-padding w3-white">
        <h3 class="w3-large">${title}</h3>
        <p class="w3-small">Semantic content with readable contrast.</p>
      </div>
    </div>
    <div class="w3-col s12 m6 l8 w3-hide-small">
      <p>Responsive column fractions keep the layout predictable.</p>
    </div>
  </div>
</section>
<!-- budget: ${spec} -->
`];
  }
  return ['html', `<!-- ${tag} - ${title} -->
<!-- Mechanism: ${mech} -->
<main id="content" class="${unit}">
  <section aria-labelledby="h-${unit}">
    <h1 id="h-${unit}">${title}</h1>
    <p>Semantic landmarks and a clear heading hierarchy keep the page usable.</p>
    <a class="skip-link" href="#content">Skip to content</a>
  </section>
</main>
<!-- budget: ${spec} -->
`];
}

function makeBiCode(key, tag, topic, pack, seed, variant) {
  const unit = slug(topic).replace(/-/g, '_');
  const title = clean(topic);
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  if (variant === 'formula') {
    if (key === 'power-bi') {
      return ['dax', `-- ${tag} - ${title}
-- Mechanism: ${mech}
Total ${unit} =
VAR Baseline = CALCULATE(SUM(Fact[Amount]), ALLSELECTED(DimDate))
VAR Current  = SUM(Fact[Amount])
RETURN
    DIVIDE(Current - Baseline, Baseline, BLANK())
-- Budget: ${spec}
`];
    }
    return ['text', `// ${tag} - ${title}
// Mechanism: ${mech}
=IFERROR(
  XLOOKUP(A2, Keys[ID], Keys[Amount], 0),
  0
)
// Aggregation pattern
=QUERY(Data!A1:D, "SELECT A, SUM(D) GROUP BY A ORDER BY SUM(D) DESC LIMIT 20", 1)
// Budget: ${spec}
`];
  }
  if (key === 'power-bi') {
    return ['m', `// ${tag} - ${title}
// Mechanism: ${mech}
let
    Source = Csv.Document(File.Contents("data/${unit}.csv"), [Delimiter = ",", Encoding = 65001]),
    Promoted = Table.PromoteHeaders(Source, [PromoteAllScalars = true]),
    Typed = Table.TransformColumnTypes(Promoted, {
        {"id", Int64.Type}, {"amount", Currency.Type}, {"event_date", type date}
    }),
    Clean = Table.RemoveRowsWithErrors(Table.SelectRows(Typed, each [id] <> null), {"amount"})
in
    Clean
// Budget: ${spec}
`];
  }
  return ['javascript', `// ${tag} - ${title} (Apps Script)
// Mechanism: ${mech}
function run_${unit}() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Data');
  const rows = sheet.getDataRange().getValues();
  const header = rows.shift();
  const idx = header.indexOf('amount');
  if (idx < 0) throw new Error('missing amount column');
  const total = rows.reduce((sum, r) => sum + Number(r[idx] || 0), 0);
  Logger.log('${tag}: rows=%s total=%s budget=${spec}', rows.length, total);
  return total;
}
`];
}

function makeFoundCode(tag, topic, pack, seed, variant) {
  const unit = slug(topic).replace(/-/g, '_');
  const title = clean(topic);
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  if (variant === 'test') {
    return ['python', `# ${tag} - ${title}: pytest suite
import pytest
from solution import run_${unit}

@pytest.mark.parametrize('data,expected', [
    ([], 0),
    ([1], 1),
    ([3, 1, 2], 6),
    ([5, 5, 5], 15),
])
def test_${unit}(data, expected):
    assert run_${unit}(data) == expected

def test_${unit}_duplicates():
    assert run_${unit}([2, 2, 3]) == 7  # budget: ${spec}
`];
  }
  return ['python', `# ${tag} - ${title}
# Mechanism: ${mech}

def run_${unit}(values):
    """Deterministic implementation with an explicit empty-input contract."""
    if values is None:
        raise ValueError('values must be an iterable, not None')
    seen = set()
    total = 0
    for value in values:
        key = (value['id'] if isinstance(value, dict) else value)
        if key in seen:
            continue
        seen.add(key)
        total += (value['value'] if isinstance(value, dict) else value)
    return total

if __name__ == '__main__':
    assert run_${unit}([]) == 0
    print('${tag}:', run_${unit}([1, 2, 2, 3]), 'budget=${spec}')
`];
}

function makeAwsCode(tag, topic, pack, seed, variant) {
  const unit = slug(topic).replace(/-/g, '_');
  const title = clean(topic);
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  if (variant === 'hcl') {
    return ['hcl', `# ${tag} - ${title}
# Mechanism: ${mech}
module "${unit}" {
  source = "./modules/aws-baseline"

  name         = "app-${unit}"
  environment  = "prod"
  az_count     = 2
  encrypt      = true
  owner_tag    = "platform"
  cost_center  = "eng-100"
  budget       = "${spec}"
}
`];
  }
  if (variant === 'json') {
    return ['json', `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "${unit.replace(/-/g, '')}LeastPrivilege",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:ListBucket"],
      "Resource": ["arn:aws:s3:::app-${unit}", "arn:aws:s3:::app-${unit}/*"],
      "Condition": { "Bool": { "aws:SecureTransport": "true" } }
    }
  ]
}
`];
  }
  return ['bash', `#!/usr/bin/env bash
# ${tag} - ${title}
# Mechanism: ${mech}
set -euo pipefail
AWS_REGION=\${AWS_REGION:-us-east-1}
STACK="app-${unit}"
aws cloudformation describe-stacks --region "$AWS_REGION" --stack-name "$STACK" \\
  --query 'Stacks[0].StackStatus' --output text
aws cloudformation list-change-sets --region "$AWS_REGION" --stack-name "$STACK" \\
  --query 'Summaries[].ChangeSetName' --output text
echo "budget=${spec} region=$AWS_REGION"
`];
}

function makeSecCode(tag, topic, pack, seed, variant) {
  const unit = slug(topic).replace(/-/g, '_');
  const title = clean(topic);
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  if (variant === 'yaml') {
    return ['yaml', `# ${tag} - ${title}
# Mechanism: ${mech}
title: "${title} detection"
id: ${unit}
status: production
level: high
logsource:
  product: linux
  service: auth
detection:
  selection:
    event_id: 4625
  timeframe: 5m
  condition: selection | count() > 10
falsepositives: [password rotation, broken service account]
response:
  - enrich_asset_owner
  - open_ticket
  - isolate_host_if_confirmed
# Budget: ${spec}
`];
  }
  return ['bash', `#!/usr/bin/env bash
# ${tag} - ${title}
# Mechanism: ${mech}
set -euo pipefail
# Verify baseline control state and collect evidence
find /etc -maxdepth 2 -name '*.conf' -perm -0002 -print | head -20
ss -ltnp | awk 'NR==1 || /LISTEN/'
last -n 10
journalctl -u ssh --since '30 minutes ago' --no-pager | tail -20
echo "control=${unit} budget=${spec}"
`];
}

function makeSwiftCode(tag, topic, pack, seed, variant) {
  const unit = slug(topic).replace(/-/g, '_').split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  const title = clean(topic);
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  if (variant === 'test') {
    return ['swift', `// ${tag} - ${title} (XCTest)
import XCTest
@testable import AppCore

final class ${unit}Tests: XCTestCase {
    func testEmptyInputRejected() throws {
        XCTAssertThrowsError(try ${unit}Service().validate([]))
    }
    func testValidRecords() throws {
        let result = try ${unit}Service().validate([1, 2, 3])
        XCTAssertEqual(result.count, 3)
    }
}
// Budget: ${spec}
`];
  }
  return ['swift', `// ${tag} - ${title}
import Foundation

@MainActor
final class ${unit}Service {
    // Mechanism: ${mech}
    struct Record: Identifiable, Sendable, Codable {
        let id: Int
        let value: Double
    }

    func validate(_ values: [Double]) throws -> [Record] {
        guard !values.isEmpty else { throw ValidationError.empty }
        return values.enumerated().map { Record(id: $0.offset, value: $0.element) }
    }

    enum ValidationError: Error {
        case empty
    }
}
// Budget: ${spec}
`];
}

function makeCode(family, key, tag, topic, pack, seed, variant) {
  switch (family) {
    case 'web': return makeWebCode(key, tag, topic, pack, seed, variant === 'css' ? 'css' : 'html');
    case 'pydata':
    case 'torch':
    case 'genai': return makePyCode(key, tag, topic, pack, seed, variant);
    case 'bi': return makeBiCode(key, tag, topic, pack, seed, variant);
    case 'foundations': return makeFoundCode(tag, topic, pack, seed, variant);
    case 'aws': return makeAwsCode(tag, topic, pack, seed, variant);
    case 'sec': return makeSecCode(tag, topic, pack, seed, variant);
    case 'mobile': return makeSwiftCode(tag, topic, pack, seed, variant);
    default: throw new Error('unknown family ' + family);
  }
}

function makeGuide(roster) {
  const { key, family, subject } = roster;
  const rows = CHAPTERS[key] || CHAPTERS[key.replace(/-/g, '')];
  const aspects = ASPECTS[family];
  if (!rows || rows.length !== 20) throw new Error('missing 20 chapters for ' + key);
  const pack = PACKS[key];
  if (!pack) throw new Error('missing pack for ' + key);
  const prefix = 'x' + String(ROSTER.findIndex((r) => r.key === key) + 1).padStart(2, '0');
  let tCounter = 0;
  return {
    key,
    chapters: rows.map(([chapterTitle, kwString], ci) => {
      const cn = ci + 1;
      const keywords = kwString.split('|');
      if (keywords.length !== 5) throw new Error(`${key} c${cn}: ${keywords.length} keywords`);
      const cid = `${prefix}-c${cn}`;
      const cseed = `${key}:${cid}:${chapterTitle}`;
      return {
        id: cid,
        title: `${cn} · ${chapterTitle}`,
        lead: makeChapterLead(subject, chapterTitle, pack, cseed),
        topics: keywords.map((kw, ti) => {
          const tn = ++tCounter;
          const tid = `${prefix}-t${tn}`;
          const topicTitle = `${kw.charAt(0).toUpperCase() + kw.slice(1)}: ${aspects[ti]}`;
          const seed = `${key}:${tid}:${topicTitle}`;
          const lenses = LENSES[hash(seed + 'lens') % LENSES.length];
          const h4 = makeH4(subject, chapterTitle, topicTitle, pack, seed, ti).map((prose, i) => [lenses[i], prose]);
          const tag = `${key}-c${cn}-t${tn}-${slug(kw)}`;
          const k1 = (ci + ti) % 2;
          const k2 = 1 - k1;
          return {
            id: tid,
            title: `${cn}.${ti + 1} ${topicTitle}`,
            lead: makeTopicLead(subject, chapterTitle, topicTitle, seed),
            h4,
            code: [makeCode(family, key, tag, topicTitle, pack, seed, k1 ? 'b' : 'a'), makeCode(family, key, tag, topicTitle, pack, seed + ':b', k2 ? 'b' : 'a')],
          };
        }),
      };
    }),
  };
}

module.exports = { makeGuide, esc, c, hash, slug };
