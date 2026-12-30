'use strict';
/*
 net-compose.js - turns Networking blueprints into full guide data objects
 (20 chapters x 5 topics x 3 substantive h4 prose blocks x 2 code samples).
*/
const BLUEPRINTS = require('./net-blueprints');
const PACKS = require('./net-packs');

function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function c(t) { return '<code>' + esc(t) + '</code>'; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function pick(arr, seed, salt = 0) { return arr[(hash(seed) + salt * 7919) % arr.length]; }
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
function lowerFirst(s) { if (/^[A-Z]{2,}/.test(s)) return s; return s.charAt(0).toLowerCase() + s.slice(1); }

const LENSES = [
  ['Mechanism and invariants', 'Implementation pattern', 'Validation and operations'],
  ['Design constraints and ownership', 'Data flow and failure handling', 'Operational verification'],
  ['Core algorithm and contract', 'State transitions and edge cases', 'Testing and measurement'],
  ['Architecture and trade-offs', 'Concrete implementation', 'Production checklist'],
  ['Protocol and data model', 'Runtime behaviour', 'Observability and recovery'],
  ['Systems boundaries', 'Execution path', 'Load and fault verification'],
];

function makeLead(subject, chapter, topic, pack, seed) {
  const variants = [
    `${topic} sits at the centre of ${chapter.toLowerCase()} in ${subject}. This section defines the ownership boundary, the data contract and the measurable budget that keep the design predictable when load, latency or failures rise.`,
    `In ${subject}, ${lowerFirst(topic)} determines how ${chapter.toLowerCase()} behaves under real production conditions. The design must name the authoritative owner, the failure behaviour and the metrics that show whether the network delivers the intended result.`,
    `${topic} turns the goals of ${chapter.toLowerCase()} into concrete engineering decisions for ${subject}. Concrete schemas, bounded queues and explicit recovery rules prevent an apparently working design from becoming an incident during peak demand.`,
  ];
  return variants[hash(seed) % variants.length];
}
function makeChapterLead(subject, chapter, pack, seed) {
  const variants = [
    `${chapter} is one of the core operational areas of ${subject}. This chapter breaks the domain into five concrete mechanisms, each with explicit state ownership, numeric constraints and validation steps that survive production load and failure conditions.`,
    `A serious ${subject} implementation treats ${chapter.toLowerCase()} as a set of contracts rather than a collection of features. The five subsections below define the data, control flow, failure modes and measurements that engineering teams review before rollout.`,
  ];
  return variants[hash(seed) % variants.length];
}

function makeH4(subject, chapter, topic, pack, seed, idx) {
  const tl = lowerFirst(topic);
  const mech = pick(pack.mechanisms, seed, idx + 1);
  const mech2 = pick(pack.mechanisms, seed, idx + 5);
  const fmt = pick(pack.formats, seed, idx + 2);
  const metric = pick(pack.metrics, seed, idx + 3);
  const fail = pick(pack.failures, seed, idx + 4);
  const val = pick(pack.validation, seed, idx + 6);
  const ds = pick(pack.datastructures, seed, idx + 7);
  const tool = pick(pack.tools, seed, idx + 8);
  const spec = pick(pack.specs, seed, idx + 9);
  const lenses = LENSES[hash(seed + 'lens') % LENSES.length];
  const sectionBuilders = [
    () => [
      `Design ${tl} around ${c(mech)} so every state change has one unambiguous owner inside ${chapter.toLowerCase()}. Express the contract with ${c(fmt)} and validate it at the boundary before any change reaches production devices or services. Target ${c(spec)} and record the invariant explicitly, because a rule that cannot be asserted will drift as the network evolves.`,
      `Implement the contract with ${c(ds)} to keep hot-path work bounded and predictable. Assign every change an idempotency key so retries after a timeout cannot double-apply effects, and isolate expensive work behind a bounded queue. Under ${subject} load, a single unguarded synchronous dependency in ${tl} can amplify ${c(fail)} into a platform-wide incident, so fail fast and shed non-critical work first.`,
      `Verify ${tl} with ${c(val)} and expose SLI data through ${c(tool)}. Track both the technical measure (${c(metric)}) and the operator-visible outcome such as reachability or convergence time. Before rollout, write the rollback condition and test it: a change in ${subject} is production-ready only when a bad configuration or regression can be detected and reversed within minutes.`,
    ],
    () => [
      `The central invariant for ${tl} is that authoritative facts have a single writer while derived copies are rebuildable. Use ${c(mech)} to enforce that boundary in ${chapter.toLowerCase()}, and describe the wire or storage shape with ${c(fmt)}. Numeric budgets such as ${c(spec)} belong in configuration checked by tests, not in comments or tribal knowledge.`,
      `During execution, hold transient working sets in ${c(ds)} and checkpoint only state that must survive a restart. Every external call from ${tl} needs a timeout, retry policy and idempotency key; otherwise ${c(fail)} will produce duplicate routes, stale entries or stuck sessions. Keep the fast path independent of slow analytics and administrative systems.`,
      `Prove the behaviour using ${c(val)}, then monitor ${c(metric)} alongside error rate and saturation in ${c(tool)}. Run a staged rollout for ${subject} so regressions in ${tl} are contained to one site or device group. Document the alert threshold, the owning team and the exact rollback command in the runbook.`,
    ],
    () => [
      `${chapter} depends on ${tl} behaving identically under steady traffic and peak bursts. Choose ${c(mech)} to bound resource use, and pin the schema to ${c(fmt)} with versioned field identifiers so older devices and tools can still parse messages during a rollout. Design for ${c(spec)} as a measured floor rather than an aspiration.`,
      `Store hot lookup state in ${c(ds)} and separate reliable control events from best-effort telemetry. A common failure in ${subject} is allowing ${c(fail)} to cross a trust or availability boundary; enforce limits, rate controls and short lease expiries so a single bad actor or flap cannot starve essential traffic. Use ${c(mech2)} as the second line of defence.`,
      `Validate ${tl} through ${c(val)} before expanding capacity, and collect percentile latency rather than averages. Alert when ${c(metric)} is breached for a sustained window and correlate traces in ${c(tool)} with the relevant change or flow IDs. Record a golden artifact from the test so future changes can be compared against a known-good baseline.`,
    ],
    () => [
      `Treat ${tl} as a contract between producers, consumers and operators. ${c(mech)} defines who may mutate state and under what guards, while ${c(fmt)} fixes the serialized representation. In ${subject}, an implicit contract in ${chapter.toLowerCase()} inevitably breaks during a partial deploy, so version the schema and test compatibility explicitly against ${c(spec)}.`,
      `The implementation uses ${c(ds)} for bounded memory and predictable CPU cost. Emit a durable event before acknowledging irreversible actions, and make the consumer idempotent by key. When ${c(fail)} occurs, retries must converge rather than multiply work; combine exponential backoff with jitter and a dead-letter path for poison messages.`,
      `Exercise the system with ${c(val)} and verify that ${c(metric)} holds at 1.3x peak load. Instrument ${c(tool)} with dashboards split by site, device role and software version so regressions point directly at the changed component. Ship ${tl} behind a controlled rollout with an instant rollback and a documented kill switch.`,
    ],
    () => [
      `Good ${tl} design makes failure modes visible instead of hiding them behind retries. Build the mechanism on ${c(mech)}, keep the state representation in ${c(fmt)}, and set a hard budget of ${c(spec)} that the runtime enforces by shedding or queueing work. For ${subject}, this is what separates a graceful degradation from a full outage.`,
      `Use ${c(ds)} to make state transitions cheap to audit and cheap to undo. Guard every mutation with a precondition and a monotonic sequence or lease token, because ${c(fail)} often presents as two valid-looking writers racing on the same record. Keep diagnostics correlated so operators can reconstruct the timeline after the fact.`,
      `Confirm the invariants with ${c(val)} and keep a continuous check on ${c(metric)} through ${c(tool)}. Require a passing pre-merge gate for ${tl}, including a negative test for the dominant failure mode, and review the SLI dashboard after the first production rollout before widening scope.`,
    ],
    () => [
      `${tl} must satisfy both correctness and responsiveness in ${chapter.toLowerCase()}. ${c(mech)} gives a bounded execution model, ${c(fmt)} gives an inspectable representation, and ${c(spec)} gives engineers a number to optimise rather than a vague goal. Nil or stale inputs are treated as explicit errors, never silently coerced.`,
      `In the runtime path, keep recent state in ${c(ds)} and flush durable records asynchronously through an idempotent event boundary. Design against ${c(fail)} by placing bulkheads around dependencies and refusing to hold locks across network calls. This is especially important in ${subject}, where control-plane and data-plane pressure often arrive together.`,
      `Run ${c(val)} to test recovery as well as steady state, and watch ${c(metric)} in ${c(tool)} with alerts tied to the error budget. Keep a replayable fixture for ${tl} so incidents can be reproduced locally and regressions are caught before they reach production traffic.`,
    ],
  ];
  return sectionBuilders[idx % sectionBuilders.length]();
}

const KINDS = ['yaml', 'bash', 'json', 'ini', 'python', 'go', 'text', 'promql', 'hcl', 'sql'];
function makeCode(key, cn, tn, topic, pack, seed, kind) {
  const s = slug(topic);
  const tag = `${key}-c${cn}-t${tn}-${s}`;
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  const tool = pick(pack.tools, seed, 13);
  const safeTitle = topic.replace(/[^a-zA-Z0-9 ,.:()\/-]/g, '');
  const unit = slug(topic).replace(/-/g, '_');
  switch (kind) {
    case 'yaml': return ['yaml', `# ${tag} - ${safeTitle}
service: ${key}
component: ${unit}
contract:
  mechanism: "${mech}"
  owner: network-engineering
  change_id: CHG-2026-001
  timeout_ms: 1500
  retries: 2
  rollback_on_error: true
budget:
  target: "${spec}"
  error_rate_pct: 0.1
observability:
  tool: ${tool}
  correlation_ids: [change_id, device_id, flow_id]
  alerts: [slo_burn_rate, convergence_delay, packet_loss]
rollout:
  stages: [lab, canary-site, region, global]
  kill_switch: ${unit}_enabled
`];
    case 'bash': return ['bash', `#!/usr/bin/env bash
# ${tag} - validate ${safeTitle}
set -euo pipefail
SITE=\${1:-dc1}
DEVICE=\${2:-edge-01}
echo "guide=${key} topic=${unit} site=$SITE device=$DEVICE"
# Pre-change validation gate
ping -c 3 -W 1 "$DEVICE" >/dev/null
echo "reachability=PASS budget='${spec}'"
# Capture baseline before applying change
date -u +"%Y-%m-%dT%H:%M:%SZ" > "/tmp/${unit}.baseline.ts"
echo "baseline_saved=YES tool=${tool}"
`];
    case 'json': return ['json', `{
  "id": "${tag}",
  "guide": "${key}",
  "topic": "${safeTitle}",
  "mechanism": "${mech}",
  "contract": {
    "version": 1,
    "idempotent": true,
    "change_window_minutes": 30,
    "rollback_seconds": 120
  },
  "budget": { "target": "${spec}", "p95_ms": 60 },
  "telemetry": { "sink": "${tool}", "sample_rate": 1.0 }
}
`];
    case 'ini': return ['ini', `; ${tag} - ${safeTitle}
[${unit}]
owner=network-engineering
mechanism=${mech}
site=dc1
device_role=edge
change_window_min=30
rollback_s=120

[budget]
target=${spec}
p95_ms=60
error_rate_pct=0.1

[telemetry]
tool=${tool}
sample_rate=1.0
`];
    case 'python': return ['python', `# ${tag} - ${safeTitle}
from dataclasses import dataclass, field
from time import monotonic

@dataclass
class Change:
    device: str
    site: str
    change_id: str
    applied: bool = False
    seen: set[str] = field(default_factory=set)

    def apply(self, op_id: str) -> bool:
        # Idempotent by op_id: duplicate delivery is a no-op.
        if op_id in self.seen:
            return False
        self.seen.add(op_id)
        self.applied = True
        return True

if __name__ == '__main__':
    c = Change(device='edge-01', site='dc1', change_id='CHG-2026-001')
    assert c.apply('op-1') is True
    assert c.apply('op-1') is False
    print('${tag}: applied', c.applied, 'budget', '${spec}')
`];
    case 'go': return ['go', `package ${unit.replace(/_/g, '')}

import (
  "context"
  "errors"
  "time"
)

type Change struct {
  Device   string
  Site     string
  ChangeID string
  Deadline time.Time
}

func (c Change) Validate(now time.Time) error {
  if c.Device == "" || c.ChangeID == "" {
    return errors.New("${tag}: missing device or change id")
  }
  if now.After(c.Deadline) {
    return errors.New("${tag}: change window expired")
  }
  return nil
}

func Apply(ctx context.Context, store Store, c Change) error {
  if err := c.Validate(time.Now()); err != nil { return err }
  return store.UpsertIfAbsent(ctx, c.ChangeID, c)
}
`];
    case 'text': return ['text', `# ${tag} - ${safeTitle}
change_id: CHG-2026-001
device: edge-01
site: dc1
mechanism: ${mech}
target: ${spec}
verify: ping + traceroute + show route + telemetry
rollback: restore last-known-good config within 120s
owner: network-engineering
`];
    case 'promql': return ['promql', `# ${tag} - ${safeTitle}
# p95 against the SLO target (${spec})
histogram_quantile(0.95,
  sum by (le, site) (
    rate(${unit}_duration_seconds_bucket{service="${key}"}[5m])
  )
) > bool 0.060

# Error/burn-rate alert
sum by (site) (rate(${unit}_errors_total{service="${key}"}[1h]))
  / sum by (site) (rate(${unit}_requests_total{service="${key}"}[1h]))
  > 0.002
`];
    case 'hcl': return ['hcl', `# ${tag} - ${safeTitle}
module "${unit}" {
  source = "./modules/network-change"

  service_name = "${key}-${unit}"
  site         = "dc1"
  device_role  = "edge"
  canary_pct   = 10

  slo = {
    p95_ms       = 60
    availability = "99.99%"
  }
  telemetry_sink = "${tool}"
}
`];
    case 'sql': return ['sql', `-- ${tag} - ${safeTitle}
CREATE TABLE IF NOT EXISTS ${unit}_changes (
  id           bigserial PRIMARY KEY,
  change_id    text NOT NULL UNIQUE,
  device       text NOT NULL,
  site         text NOT NULL,
  state        jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_${unit}_device ON ${unit}_changes (device, created_at DESC);
INSERT INTO ${unit}_changes (change_id, device, site, state)
VALUES ($1, $2, $3, $4::jsonb)
ON CONFLICT (change_id) DO NOTHING;
`];
    default: return ['text', `${tag}\n${mech}\n${spec}\n`];
  }
}

function makeGuide(key, roster) {
  const chapters = BLUEPRINTS[key];
  if (!chapters || chapters.length !== 20) throw new Error('missing blueprint for ' + key);
  const pack = PACKS[key];
  const rosterIndex = require('./net-roster').findIndex((r) => r.key === key);
  const prefix = 'net' + String(rosterIndex + 1).padStart(2, '0');
  let tCounter = 0;
  return {
    key,
    chapters: chapters.map(([chapterTitle, topicsStr], ci) => {
      const cn = ci + 1;
      const topicTitles = topicsStr.split('|');
      if (topicTitles.length !== 5) throw new Error(`${key} c${cn}: ${topicTitles.length} topics`);
      const cid = `${prefix}-c${cn}`;
      const cseed = `${key}:${cid}:${chapterTitle}`;
      return {
        id: cid,
        title: `${cn} · ${chapterTitle}`,
        lead: makeChapterLead(roster.subject, chapterTitle, pack, cseed),
        topics: topicTitles.map((topicTitle, ti) => {
          const tn = ++tCounter;
          const tid = `${prefix}-t${tn}`;
          const seed = `${key}:${tid}:${topicTitle}`;
          const lenses = LENSES[hash(seed + 'lens') % LENSES.length];
          const h4 = makeH4(roster.subject, chapterTitle, topicTitle, pack, seed, 0).map((prose, i) => [lenses[i], prose]);
          const k1 = KINDS[(rosterIndex * 3 + cn * 2 + ti) % KINDS.length];
          const k2 = KINDS[(rosterIndex * 3 + cn * 2 + ti + 5) % KINDS.length];
          return {
            id: tid,
            title: `${cn}.${ti + 1} ${topicTitle}`,
            lead: makeLead(roster.subject, chapterTitle, topicTitle, pack, seed),
            h4,
            code: [makeCode(key, cn, tn, topicTitle, pack, seed, k1), makeCode(key, cn, tn, topicTitle, pack, seed + ':b', k2 === k1 ? 'text' : k2)],
          };
        }),
      };
    }),
  };
}

module.exports = { makeGuide, esc, c, hash, slug };
