'use strict';
/*
 gd-compose.js - turns the 14 domain blueprints into full guide data objects
 (20 chapters x 5 topics x 3 substantive h4 prose blocks x 2 code samples).
 Prose is built from topic-specific framing plus concrete mechanisms, formats,
 numeric budgets, failure modes and validation procedures from gd-packs.js.
*/
const BLUEPRINTS = require('./gd-blueprints');
const PACKS = require('./gd-packs');

function esc(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function c(t) { return '<code>' + esc(t) + '</code>'; }
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function pick(arr, seed, salt = 0) { return arr[(hash(seed) + salt * 7919) % arr.length]; }
function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}
function lowerFirst(s) {
  if (/^[A-Z]{2,}/.test(s)) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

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
    `${topic} sits at the centre of ${chapter.toLowerCase()} in ${subject}. This section defines the ownership boundary, the data contract and the measurable budget that keep the feature predictable when load, latency or failures rise.`,
    `In ${subject}, ${lowerFirst(topic)} determines how ${chapter.toLowerCase()} behaves under real production conditions. The design must name the authoritative owner, the failure behaviour and the metrics that show whether players experience the intended result.`,
    `${topic} turns the goals of ${chapter.toLowerCase()} into concrete engineering decisions for ${subject}. Concrete schemas, bounded queues and explicit recovery rules prevent an apparently working feature from becoming an incident during peak concurrency.`,
  ];
  return variants[hash(seed) % variants.length];
}

function makeChapterLead(subject, chapter, pack, seed) {
  const variants = [
    `${chapter} is one of the core operational areas of ${subject}. This chapter breaks the domain into five concrete mechanisms, each with explicit state ownership, numeric constraints and validation steps that survive production load and failure conditions.`,
    `A serious ${subject} implementation treats ${chapter.toLowerCase()} as a set of contracts rather than a collection of features. The five subsections below define the data, control flow, failure modes and measurements that engineering teams review before shipping.`,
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
      `Design ${tl} around ${c(mech)} so every state change has one unambiguous owner inside ${chapter.toLowerCase()}. Express the contract with ${c(fmt)} and validate it at the service boundary before any mutation reaches durable storage. Target ${c(spec)} and record the invariant explicitly, because a rule that cannot be asserted will drift as the game evolves.`,
      `Implement the contract with ${c(ds)} to keep hot-path work bounded and predictable. Assign every request an idempotency key so retries after a timeout cannot double-apply effects, and isolate expensive work behind a bounded queue. Under ${subject} load, a single unguarded synchronous dependency in ${tl} can amplify ${c(fail)} into a platform-wide incident, so fail fast and shed non-critical work first.`,
      `Verify ${tl} with ${c(val)} and expose SLI data through ${c(tool)}. Track both the technical measure (${c(metric)}) and the player-visible outcome such as success rate or completion time. Before rollout, write the rollback condition and test it: a feature in ${subject} is production-ready only when a bad configuration or regression can be detected and reversed within minutes.`,
    ],
    () => [
      `The central invariant for ${tl} is that authoritative facts have a single writer while derived copies are rebuildable. Use ${c(mech)} to enforce that boundary in ${chapter.toLowerCase()}, and describe the wire or storage shape with ${c(fmt)}. Numeric budgets such as ${c(spec)} belong in configuration checked by tests, not in comments or tribal knowledge.`,
      `During execution, hold transient working sets in ${c(ds)} and checkpoint only state that must survive a restart. Every external call from ${tl} needs a timeout, retry policy and idempotency key; otherwise ${c(fail)} will produce duplicate rewards, stale sessions or stuck entities. Keep the fast path independent of slow analytics and administrative systems.`,
      `Prove the behaviour using ${c(val)}, then monitor ${c(metric)} alongside error rate and saturation in ${c(tool)}. Run a staged rollout for ${subject} so regressions in ${tl} are contained to one region or cohort. Document the alert threshold, the owning team and the exact rollback command in the service runbook.`,
    ],
    () => [
      `${chapter} depends on ${tl} behaving identically under steady traffic and peak bursts. Choose ${c(mech)} to bound resource use, and pin the schema to ${c(fmt)} with versioned field identifiers so older clients and services can still parse messages during a rollout. Design for ${c(spec)} as a measured floor rather than an aspiration.`,
      `Store hot lookup state in ${c(ds)} and separate reliable events from best-effort updates. A common failure in ${subject} is allowing ${c(fail)} to cross a trust or availability boundary; enforce bulkheads, rate limits and short lease expiries so a single bad actor or regional flap cannot starve essential gameplay. Use ${c(mech2)} as the second line of defence.`,
      `Validate ${tl} through ${c(val)} before expanding capacity, and collect percentile latency rather than averages. Alert when ${c(metric)} is breached for a sustained window and correlate traces in ${c(tool)} with the relevant correlation IDs. Record a golden artifact from the test so future changes can be compared against a known-good baseline.`,
    ],
    () => [
      `Treat ${tl} as a contract between producers, consumers and operators. ${c(mech)} defines who may mutate state and under what guards, while ${c(fmt)} fixes the serialized representation. In ${subject}, an implicit contract in ${chapter.toLowerCase()} inevitably breaks during a partial deploy, so version the schema and test compatibility explicitly against ${c(spec)}.`,
      `The implementation uses ${c(ds)} for bounded memory and predictable CPU cost. Emit a durable event before acknowledging irreversible actions, and make the consumer idempotent by key. When ${c(fail)} occurs, retries must converge rather than multiply work; combine exponential backoff with jitter and a dead-letter path for poison messages.`,
      `Exercise the system with ${c(val)} and verify that ${c(metric)} holds at 1.3x peak concurrency. Instrument ${c(tool)} with dashboards split by region, build version and mode so regressions point directly at the changed component. Ship ${tl} behind a flag with an instant kill switch and a documented rollback.`,
    ],
    () => [
      `Good ${tl} design makes failure modes visible instead of hiding them behind retries. Build the mechanism on ${c(mech)}, keep the state representation in ${c(fmt)}, and set a hard budget of ${c(spec)} that the runtime enforces by shedding or queueing work. For ${subject}, this is what separates a graceful degradation from a full outage.`,
      `Use ${c(ds)} to make state transitions cheap to audit and cheap to undo. Guard every mutation with a precondition and a monotonic sequence or lease token, because ${c(fail)} often presents as two valid-looking writers racing on the same record. Keep diagnostics correlated so operators can reconstruct the timeline after the fact.`,
      `Confirm the invariants with ${c(val)} and keep a continuous check on ${c(metric)} through ${c(tool)}. Require a passing pre-merge gate for ${tl}, including a negative test for the dominant failure mode, and review the SLI dashboard after the first production rollout before lifting feature flags.`,
    ],
    () => [
      `${tl} must satisfy both correctness and responsiveness in ${chapter.toLowerCase()}. ${c(mech)} gives a bounded execution model, ${c(fmt)} gives an inspectable representation, and ${c(spec)} gives engineers a number to optimise rather than a vague goal. Nil or stale inputs are treated as explicit errors, never silently coerced.`,
      `In the runtime path, keep recent state in ${c(ds)} and flush durable records asynchronously through an idempotent event boundary. Design against ${c(fail)} by placing bulkheads around dependencies and refusing to hold locks across network calls. This is especially important in ${subject}, where reconnect storms follow almost every network incident.`,
      `Run ${c(val)} to test recovery as well as steady state, and watch ${c(metric)} in ${c(tool)} with alerts tied to the error budget. Keep a replayable fixture for ${tl} so bug reports can be reproduced locally and regressions are caught before they reach players.`,
    ],
  ];
  return sectionBuilders[idx % sectionBuilders.length]();
}

const KINDS = ['yaml', 'bash', 'json', 'sql', 'go', 'typescript', 'python', 'protobuf', 'promql', 'hcl', 'rust', 'cpp', 'gdscript', 'csharp', 'glsl'];

function makeCode(key, cn, tn, topic, pack, seed, kind) {
  const s = slug(topic);
  const tag = `${key}-c${cn}-t${tn}-${s}`;
  const spec = pick(pack.specs, seed, 11);
  const mech = pick(pack.mechanisms, seed, 12);
  const tool = pick(pack.tools, seed, 13);
  const safeTitle = topic.replace(/[^a-zA-Z0-9 ,.:()-]/g, '');
  const unit = slug(topic).replace(/-/g, '_');

  switch (kind) {
    case 'yaml':
      return ['yaml', `# ${tag} - ${safeTitle}
service: ${key}
component: ${unit}
contract:
  mechanism: "${mech}"
  ownership: authoritative_local
  idempotency_key: request_id
  timeout_ms: 1500
  retries: 3
  backoff: exponential_jitter
budget:
  target: "${spec}"
  p95_ms: 60
  error_rate_pct: 0.1
observability:
  tool: ${tool}
  correlation_ids: [request_id, session_id, match_id]
  alerts: [slo_burn_rate, queue_depth, saturation]
rollout:
  canary_regions: [apac-sg, eu-fra]
  kill_switch: ${unit}_enabled
`];
    case 'bash':
      return ['bash', `#!/usr/bin/env bash
# ${tag} - validate ${safeTitle}
set -euo pipefail
REGION=\${1:-apac}
CONCURRENCY=\${2:-1000000}
PER_MATCH=\${3:-100}
MATCHES=$(( (CONCURRENCY + PER_MATCH - 1) / PER_MATCH ))
SPARE=$(( (MATCHES * 30 + 99) / 100 ))
echo "guide=${key} topic=${unit} region=$REGION"
echo "active_matches=$MATCHES warm_spare=$SPARE provisioned=$((MATCHES + SPARE))"
# Verify every runtime config parses before promotion
find config -name '*.yaml' -print0 | xargs -0 -n1 yq e '. > null'
echo "config_check=PASS budget='${spec}'"
`];
    case 'json':
      return ['json', `{
  "id": "${tag}",
  "guide": "${key}",
  "topic": "${safeTitle}",
  "mechanism": "${mech}",
  "contract": {
    "version": 1,
    "idempotency": "source_event_id",
    "delivery": "at_least_once",
    "timeout_ms": 1500
  },
  "budget": { "target": "${spec}", "p95_ms": 60 },
  "telemetry": { "sink": "${tool}", "sample_rate": 1.0 }
}
`];
    case 'sql':
      return ['sql', `-- ${tag} - ${safeTitle}
CREATE TABLE IF NOT EXISTS ${unit}_state (
  id              bigserial PRIMARY KEY,
  owner_id        bigint NOT NULL,
  region          text NOT NULL,
  source_event_id uuid NOT NULL,
  state           jsonb NOT NULL,
  revision        bigint NOT NULL DEFAULT 1,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, source_event_id)
);
CREATE INDEX IF NOT EXISTS idx_${unit}_owner_rev
  ON ${unit}_state (owner_id, revision DESC);
-- Idempotent upsert: retries never create duplicate rows
INSERT INTO ${unit}_state (owner_id, region, source_event_id, state)
VALUES ($1, $2, $3, $4::jsonb)
ON CONFLICT (owner_id, source_event_id) DO NOTHING;
`];
    case 'go':
      return ['go', `package ${unit.replace(/_/g, '')}

import (
  "context"
  "errors"
  "time"
)

type Contract struct {
  OwnerID  uint64
  Region   string
  EventID  string
  Revision int64
  Deadline time.Time
}

func (c Contract) Validate(now time.Time) error {
  if c.OwnerID == 0 || c.EventID == "" {
    return errors.New("${tag}: missing owner or idempotency key")
  }
  if now.After(c.Deadline) {
    return errors.New("${tag}: lease expired")
  }
  return nil
}

func Apply(ctx context.Context, store Store, c Contract) error {
  if err := c.Validate(time.Now()); err != nil { return err }
  return store.UpsertIfAbsent(ctx, c.EventID, c)
}
`];
    case 'typescript':
      return ['typescript', `// ${tag} - ${safeTitle}
export interface ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}Config {
  readonly ownerId: number;
  readonly region: 'apac' | 'eu' | 'na' | 'sa' | 'mea';
  readonly eventId: string;
  readonly timeoutMs: number;
  readonly retries: number;
}

export function applies(cfg: ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}Config, now: number): boolean {
  return cfg.timeoutMs > 0 && cfg.retries <= 3 && cfg.eventId.length > 0 && now > 0;
}

export const budget = { target: '${spec}', p95Ms: 60 } as const;
`];
    case 'python':
      return ['python', `# ${tag} - ${safeTitle}
from dataclasses import dataclass, field
from time import monotonic

@dataclass
class State:
    owner_id: int
    region: str
    revision: int = 0
    seen_events: set[str] = field(default_factory=set)

    def apply(self, event_id: str, payload: dict) -> bool:
        # Idempotent by event_id: duplicate delivery is a no-op.
        if event_id in self.seen_events:
            return False
        self.seen_events.add(event_id)
        self.revision += 1
        return True

if __name__ == '__main__':
    s = State(owner_id=1001, region='apac')
    assert s.apply('evt-1', {'action': 'grant'}) is True
    assert s.apply('evt-1', {'action': 'grant'}) is False
    print('${tag}: revision', s.revision, 'budget', '${spec}')
`];
    case 'protobuf':
      return ['protobuf', `syntax = "proto3";
package ${key.replace(/-/g, '')}.v1;

// ${tag} - ${safeTitle}
message ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}Request {
  string request_id = 1; // idempotency key
  uint64 owner_id = 2;
  string region = 3;
  int64 issued_unix = 4;
}

message ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}Response {
  string event_id = 1;
  int64 revision = 2;
  bool accepted = 3;
  string reason = 4;
}
`];
    case 'promql':
      return ['promql', `# ${tag} - ${safeTitle}
# p95 duration against the SLO target (${spec})
histogram_quantile(0.95,
  sum by (le, region) (
    rate(${unit}_duration_seconds_bucket{service="${key}"}[5m])
  )
) > bool 0.060

# SLO burn-rate alert: 2% error budget consumed in one hour
sum by (region) (rate(${unit}_errors_total{service="${key}"}[1h]))
  / sum by (region) (rate(${unit}_requests_total{service="${key}"}[1h]))
  > 0.002
`];
    case 'hcl':
      return ['hcl', `# ${tag} - ${safeTitle}
module "${unit}" {
  source = "./modules/regional-service"

  service_name = "${key}-${unit}"
  region       = "ap-${cn}"
  min_replicas = 6
  max_replicas = 60
  warm_spare   = 0.30

  slo = {
    p95_ms       = 60
    availability = "99.99%"
  }
  telemetry_sink = "${tool}"
}
`];
    case 'rust':
      return ['rust', `// ${tag} - ${safeTitle}
#[derive(Debug, Clone)]
pub struct ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())} {
    pub owner_id: u64,
    pub region: String,
    pub event_id: String,
    pub revision: u64,
}

impl ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())} {
    pub fn validate(&self) -> Result<(), &'static str> {
        if self.owner_id == 0 || self.event_id.is_empty() {
            return Err("${tag}: invalid identity or idempotency key");
        }
        Ok(())
    }
}
`];
    case 'cpp':
      return ['cpp', `// ${tag} - ${safeTitle}
#include <cstdint>
#include <string>
#include <unordered_map>

struct ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}State {
    std::uint64_t owner_id = 0;
    std::uint64_t revision = 0;
    std::string region;
};

class ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}Store {
public:
    bool apply(const std::string& event_id, ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}State next) {
        if (!seen_.emplace(event_id, true).second) return false; // idempotent
        states_[next.owner_id] = std::move(next);
        return true;
    }
private:
    std::unordered_map<std::string, bool> seen_;
    std::unordered_map<std::uint64_t, ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}State> states_;
};
`];
    case 'gdscript':
      return ['gdscript', `# ${tag} - ${safeTitle}
extends Node
class_name ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}

@export var max_speed: float = 6.0
@export var acceleration: float = 24.0
@export var tick_hz: int = 60

var _velocity: Vector2 = Vector2.ZERO
var _revision: int = 0

func _physics_process(delta: float) -> void:
    var input_dir := Input.get_vector("left", "right", "up", "down")
    var target := input_dir * max_speed
    _velocity = _velocity.move_toward(target, acceleration * delta)
    _revision += 1
    # Budget: ${spec}

func serialize() -> Dictionary:
    return {"velocity": [_velocity.x, _velocity.y], "revision": _revision}
`];
    case 'csharp':
      return ['csharp', `// ${tag} - ${safeTitle}
using System;
using System.Collections.Generic;

namespace ${key.replace(/-/g, '')}.Gameplay
{
    public sealed class ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}
    {
        private readonly HashSet<string> _events = new HashSet<string>();
        public ulong OwnerId { get; }
        public long Revision { get; private set; }

        public ${unit.replace(/(^|_)([a-z])/g, (_, __, ch) => ch.toUpperCase())}(ulong ownerId) => OwnerId = ownerId;

        public bool Apply(string eventId, Action mutate)
        {
            if (!_events.Add(eventId)) return false; // idempotent replay guard
            mutate();
            Revision++;
            return true;
        }
    }
}
`];
    case 'glsl':
      return ['glsl', `// ${tag} - ${safeTitle}
#version 450 core
layout(location = 0) in vec3 inPosition;
layout(location = 1) in vec2 inUv;
layout(location = 0) out vec2 vUv;

layout(set = 0, binding = 0) uniform Camera {
    mat4 viewProj;
    vec4 params; // x: exposure, y: time, z: quality tier
} uCamera;

void main() {
    vUv = inUv;
    gl_Position = uCamera.viewProj * vec4(inPosition, 1.0);
    // Budget: ${spec}; tier = int(uCamera.params.z)
}
`];
    default:
      return ['text', `${tag} - ${safeTitle}
mechanism: ${mech}
target: ${spec}
owner: ${tool}
regions: apac | eu | na | sa | mea
`];
  }
}

function makeGuide(key, roster) {
  const chapters = BLUEPRINTS[key];
  if (!chapters || chapters.length !== 20) throw new Error('missing blueprint for ' + key);
  const pack = PACKS[key];
  const rosterIndex = require('./gd-roster').findIndex((r) => r.key === key);
  const prefix = 'gd' + String(rosterIndex + 1).padStart(2, '0');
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
          const h4 = makeH4(roster.subject, chapterTitle, topicTitle, pack, seed, 0)
            .map((prose, i) => [lenses[i], prose]);
          const k1 = KINDS[(rosterIndex * 3 + cn * 2 + ti) % KINDS.length];
          const k2 = KINDS[(rosterIndex * 3 + cn * 2 + ti + 7) % KINDS.length];
          return {
            id: tid,
            title: `${cn}.${ti + 1} ${topicTitle}`,
            lead: makeLead(roster.subject, chapterTitle, topicTitle, pack, seed),
            h4,
            code: [makeCode(key, cn, tn, topicTitle, pack, seed, k1),
                   makeCode(key, cn, tn, topicTitle, pack, seed + ':b', k2 === k1 ? 'text' : k2)],
          };
        }),
      };
    }),
  };
}

module.exports = { makeGuide, esc, c, hash, slug };
