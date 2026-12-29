'use strict';

module.exports = [
  {
    id: 'gd08-c1',
    title: '1 · Persistent Open-World Constraints',
    lead: 'A persistent open world must keep one shared fiction coherent for thousands of concurrent players while every frame, packet and database write has a hard budget. This chapter frames the architectural constraints that shape a GTA Online-style world: simulation budgets, consistency limits, persistence boundaries and the trade-offs that make a living city possible.',
    topics: [
      {
        id: 'gd08-t1',
        title: '1.1 The Shared-World Budget Envelope',
        lead: 'Every persistent world runs inside CPU, memory, bandwidth and latency envelopes. Making those envelopes explicit prevents designs that look plausible in a prototype but collapse under live concurrency.',
        h4: [
          ['Frame and tick budgets',
           'A server-side world simulation typically reserves a fixed tick budget, for example 16.6 ms for 60 Hz or 50 ms for 20 Hz authority updates, and every system must fit inside it. Physics broadphase, AI schedules, replication packing and script callbacks all compete for the same slice. When the budget overruns, the engine does not become "a bit slower"; it accumulates debt that shows up as rubber-banding, delayed RPCs and desynced vehicle states. Budgeting therefore starts with a per-system ceiling measured in milliseconds, not a vague target of "fast enough".'],
          ['Bandwidth as a first-class constraint',
           'A shard carrying 30 players with 64 nearby dynamic entities each can easily produce 2,000 state candidates per tick. At 20 Hz and 48 bytes per delta, that is 1.92 MB/s before headers if sent naively. Real designs cap per-client outbound bandwidth (often 64-160 Kbit/s for gameplay deltas) and force prioritization. The constraint means the world model must decide what a player does not need to know this tick, which is an architectural decision, not an optimization pass at the end.'],
          ['Operational checklist for budgets',
           'Production teams track p95 and p99 tick time, packet bytes per client per second, and heap growth per 10-minute window. A healthy shard keeps simulation under 70% of tick budget so spikes from explosions or dense traffic do not cascade. Alert when p99 tick exceeds 80% for 60 seconds or when outbound bytes per player exceed the configured cap by 10%. These thresholds turn "performance" into enforceable contracts between gameplay, networking and live operations.']
        ],
        code: [
          ['go', `package budget

import "time"

type TickBudget struct {
    Name       string
    Ceiling    time.Duration
    Samples    []time.Duration
}

func (b *TickBudget) Record(d time.Duration) { b.Samples = append(b.Samples, d) }

func (b *TickBudget) P99() time.Duration {
    if len(b.Samples) == 0 { return 0 }
    // Copy and select for p99; omitted sort for brevity in sample.
    worst := b.Samples[0]
    for _, d := range b.Samples { if d > worst { worst = d } }
    return worst
}

func (b *TickBudget) OverBudget() bool {
    return b.P99() > (b.Ceiling * 80 / 100) // alert at 80% of ceiling
}

func Example() TickBudget {
    return TickBudget{Name: "world-sim", Ceiling: 50 * time.Millisecond}
}`],
          ['yaml', `# shard-budget.yaml - per-shard runtime envelope
shard:
  tick_hz: 20
  tick_ceiling_ms: 50
  alert_p99_pct_of_ceiling: 80
  max_players: 30
  max_dynamic_entities: 1200
network:
  max_outbound_kbps_per_client: 128
  max_inbound_kbps_per_client: 64
  delta_snapshot_hz: 20
  interest_radius_m: 250
memory:
  soft_limit_mb: 3072
  hard_limit_mb: 4096
  gc_pause_budget_ms: 5
telemetry:
  emit_interval_s: 10
  retain_days: 14`]
        ]
      },
      {
        id: 'gd08-t2',
        title: '1.2 Consistency Models for a Living City',
        lead: 'A shared city cannot be strongly consistent everywhere without sacrificing responsiveness. The art is choosing which facts require agreement and which can be eventually consistent.',
        h4: [
          ['Authoritative facts versus cosmetic facts',
           'Money balances, inventory ownership and mission completion must be authoritative and serializable per player account; two clients must never both spend the same $50,000. By contrast, a pedestrian's exact sidewalk position or a puddle splash is cosmetic and can diverge briefly between clients. Classifying each fact into "must agree" and "may drift" drives protocol design: authoritative facts flow through validated server transactions, cosmetic facts flow through best-effort replication with interpolation.'],
          ['Staleness windows and player perception',
           'Eventual consistency is acceptable only within a bounded staleness window that players do not perceive as unfair. For example, a world-event billboard can lag 2-5 seconds across shards, but a vehicle explosion that kills a player must be resolved within one tick and acknowledged within 150 ms round trip. Defining a maximum staleness per data class (ledger: 0 ms, session roster: 500 ms, world event state: 5 s) gives engineers a testable contract.'],
          ['Conflict policy as product decision',
           'When two observers disagree, the system needs a deterministic rule: server wins, owner wins, or last-writer with a causal token wins. For a GTA-style world, the server-authoritative simulation wins on physics outcomes, while the owning client may propose inputs. Recording the rule per entity type in configuration avoids ad hoc fixes. The table below is a typical policy map used during incident review and load testing.']
        ],
        code: [
          ['json', `{
  "consistency_policy": {
    "player_wallet": { "mode": "serializable", "staleness_ms": 0, "authority": "ledger_service" },
    "inventory_item": { "mode": "serializable", "staleness_ms": 0, "authority": "ledger_service" },
    "vehicle_transform": { "mode": "server_authoritative", "staleness_ms": 100, "authority": "shard_sim" },
    "pedestrian_state": { "mode": "eventual", "staleness_ms": 1000, "authority": "shard_sim" },
    "world_event_phase": { "mode": "eventual", "staleness_ms": 5000, "authority": "event_service" },
    "session_roster": { "mode": "bounded_staleness", "staleness_ms": 500, "authority": "session_service" }
  },
  "conflict_rule": {
    "physics_outcome": "server_wins",
    "player_input": "owner_proposes_server_applies",
    "chat_message": "causal_order_by_server_ts"
  }
}`],
          ['sql', `-- Authoritative ledger facts: serializable per account.
CREATE TABLE wallet_ledger (
  entry_id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id    BIGINT NOT NULL,
  shard_id      TEXT NOT NULL,
  delta_cents   BIGINT NOT NULL,
  balance_after BIGINT NOT NULL,
  reason_code   TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_wallet_account_time ON wallet_ledger(account_id, created_at DESC);

-- Invariant check used by audits: no negative balances.
ALTER TABLE wallet_ledger
  ADD CONSTRAINT chk_balance_non_negative CHECK (balance_after >= 0);`]
        ]
      },
      {
        id: 'gd08-t3',
        title: '1.3 Persistence Boundaries and Save Semantics',
        lead: 'Not every simulated fact deserves durable storage. Defining persistence boundaries keeps the write path small, recoverable and cheap enough to run at global scale.',
        h4: [
          ['Durable, volatile and derived state',
           'Durable state survives shard crashes and player reconnects: character rank, owned vehicles, wallet balance, mission unlocks. Volatile state exists only while a shard runs: current traffic light phase, a thrown grenade's fuse, ambient NPC pathing. Derived state can be recomputed: leaderboard position, matchmaking rating bucket. Mixing these categories causes either data loss (durable treated as volatile) or runaway storage cost (volatile written every tick). A clear boundary table per field is a required design artifact.'],
          ['Save frequency and write amplification',
           'If 500,000 concurrent players each trigger a 2 KB character save every 30 seconds, the system ingests about 33 MB/s of save traffic, or 2.9 TB/day, before replication. Batching, dirty-flagging and checkpoint intervals reduce amplification. A practical pattern is: immediate write for monetary transactions, 30-60 s checkpoint for position and loadout, and end-of-session flush for stats. The save policy must be explicit because reconnect expectations depend on it.'],
          ['Recovery point objective for player progress',
           'Players tolerate losing a few seconds of position but not a purchased vehicle. That maps to different RPOs: <code>RPO=0</code> for purchases and wallet debits, <code>RPO=60s</code> for location checkpoints, <code>RPO=session</code> for ephemeral free-roam props. Documenting RPO per category lets the storage team pick the right mechanism (synchronous commit, async journal, in-memory only) and lets QA write meaningful failure tests.']
        ],
        code: [
          ['typescript', `type PersistenceClass = 'durable' | 'volatile' | 'derived';

interface SavePolicy {
  field: string;
  klass: PersistenceClass;
  rpoSeconds: number;      // 0 = synchronous
  checkpointSeconds: number | null;
}

export const characterSavePolicy: SavePolicy[] = [
  { field: 'wallet_cents', klass: 'durable', rpoSeconds: 0, checkpointSeconds: null },
  { field: 'owned_vehicle_ids', klass: 'durable', rpoSeconds: 0, checkpointSeconds: null },
  { field: 'world_position', klass: 'durable', rpoSeconds: 60, checkpointSeconds: 30 },
  { field: 'active_weapon_slot', klass: 'durable', rpoSeconds: 60, checkpointSeconds: 30 },
  { field: 'current_wanted_level', klass: 'volatile', rpoSeconds: 0, checkpointSeconds: null },
  { field: 'leaderboard_rank', klass: 'derived', rpoSeconds: 300, checkpointSeconds: 300 },
];

export function mustSyncWrite(p: SavePolicy): boolean {
  return p.klass === 'durable' && p.rpoSeconds === 0;
}`],
          ['yaml', `# save-policy.yaml
character:
  durable:
    - { field: wallet_cents, rpo_s: 0, write: sync }
    - { field: owned_vehicle_ids, rpo_s: 0, write: sync }
    - { field: rank_xp, rpo_s: 5, write: async_journal }
    - { field: position_xyz, rpo_s: 60, write: checkpoint }
  volatile:
    - { field: wanted_level, persist: false }
    - { field: ambient_weather_seed, persist: false }
  derived:
    - { field: leaderboard_rank, recompute_from: stats_table }
flush:
  on_session_end: true
  on_purchase: true
  checkpoint_interval_s: 30`]
        ]
      },
      {
        id: 'gd08-t4',
        title: '1.4 Determinism, Authority and Fairness',
        lead: 'Open-world games mix physics, vehicles and player input in ways that are hard to make bit-deterministic. Authority boundaries must therefore be chosen to preserve fairness without requiring impossible determinism.',
        h4: [
          ['Why full determinism is unrealistic here',
           'Lockstep determinism works for small RTS simulations with fixed-point math and identical inputs. A GTA-style world has floating-point physics, variable vehicle collisions, streaming NPCs and player-driven chaos; reproducing an identical frame across platforms is not a realistic goal. The practical alternative is server authority over outcomes that matter (damage, position validation, mission state) combined with client-side prediction for responsiveness. Accepting this early avoids wasting years chasing bit-identical replays of an inherently chaotic sandbox.'],
          ['Server-authoritative outcomes',
           'The server owns the canonical transform for vehicles and players in contested situations, applies damage rules, and rejects impossible moves. Clients send input intents (throttle, steering, fire request) rather than final positions. A typical rule is: accept client position if within 3 m of predicted server position and velocity delta under 15 m/s per tick; otherwise snap and log. This keeps fairness enforceable while allowing smooth local prediction.'],
          ['Fairness under variable latency',
           'Players connect with 20 ms fiber and 180 ms mobile RTT to the same shard. Fairness does not mean identical experience; it means identical rules. The server timestamps inputs, clamps maximum input lead to 150 ms, and applies the same hit-validation window to all. Publishing these numbers in the design doc lets gameplay, netcode and anti-cheat teams reason about the same envelope. Monitoring p95 RTT per shard also informs placement decisions covered in later chapters.']
        ],
        code: [
          ['cpp', `struct InputIntent {
    uint32_t player_id;
    uint64_t client_tick;
    float steer;      // -1..1
    float throttle;   // -1..1
    bool  handbrake;
};

struct ValidationResult { bool accepted; float position_error_m; };

ValidationResult ValidateMove(const Vec3& client_pos,
                              const Vec3& server_pred_pos,
                              float speed_delta_mps) {
    const float max_pos_error_m = 3.0f;
    const float max_speed_delta = 15.0f;
    float err = Distance(client_pos, server_pred_pos);
    if (err > max_pos_error_m || speed_delta_mps > max_speed_delta) {
        return {false, err};
    }
    return {true, err};
}

// Server applies input only after validation; never trust client-authored position.`],
          ['go', `package authority

import "time"

type FairnessWindow struct {
    MaxInputLead   time.Duration
    MaxRTT         time.Duration
    HitWindow      time.Duration
}

func DefaultFairness() FairnessWindow {
    return FairnessWindow{
        MaxInputLead: 150 * time.Millisecond,
        MaxRTT:       250 * time.Millisecond,
        HitWindow:    120 * time.Millisecond,
    }
}

func (w FairnessWindow) AcceptInput(serverNow, clientSent time.Time, rtt time.Duration) bool {
    if rtt > w.MaxRTT {
        return false
    }
    lead := serverNow.Sub(clientSent)
    return lead >= 0 && lead <= w.MaxInputLead
}`]
        ]
      },
      {
        id: 'gd08-t5',
        title: '1.5 Constraint-Driven Architecture Decisions',
        lead: 'Good open-world architecture is the sum of explicit constraint decisions. This topic turns the previous constraints into a repeatable decision record that guides implementation.',
        h4: [
          ['Decision records for hot-path rules',
           'Every contested rule—tick rate, max players per shard, ownership timeout, save RPO—should live in a small Architecture Decision Record. The record states the constraint, the chosen number, the alternatives rejected and the metric that will falsify it. For example: "30 players per free-roam shard chosen over 60 because p99 tick exceeded 42 ms at 45 players in soak test." This prevents folklore from replacing measurement when the team scales.'],
          ['Separating control plane and data plane',
           'The control plane decides where players go, which shard version runs, and when to drain a region. The data plane runs the actual simulation and replication. Mixing them couples a matchmaking outage to live gameplay. A healthy GTA-style platform keeps control-plane decisions durable and auditable, while data-plane shards can continue serving existing sessions on last-known-good configuration for at least 15 minutes during control-plane impairment.'],
          ['Reviewing constraints at launch milestones',
           'Constraints drift as content grows: a new vehicle class adds physics cost, a new event adds entities, a new region adds latency. Each milestone should rerun the budget envelope: measure tick p99, bytes per player, save rate and shard crash rate under representative load. A release gate that blocks when tick p99 > 80% of budget catches regressions before they become live incidents. This discipline is what keeps a living world operable for years.']
        ],
        code: [
          ['json', `{
  "adr_id": "ADR-0087",
  "title": "Free-roam shard player cap",
  "status": "accepted",
  "context": "Soak test with 60 players showed p99 tick 61 ms on 50 ms ceiling.",
  "decision": "Cap free-roam shard at 30 players, soft target 28.",
  "alternatives": ["Raise tick ceiling to 75 ms", "Split simulation across two processes"],
  "consequences": [
    "More shards required per region (cost +12%)",
    "Lower interaction density per shard",
    "p99 tick measured at 31 ms under 30-player load"
  ],
  "review_metric": "world_sim.tick_p99_ms",
  "review_threshold": 40
}`],
          ['promql', `# Alert when a shard breaches the 80% tick-budget gate for 5 minutes.
(
  histogram_quantile(0.99,
    sum by (le, region, shard_id) (rate(world_tick_duration_seconds_bucket[5m]))
  ) > 0.040
)
and on(region)
  (shard_player_count > 5)

# Per-player outbound bandwidth cap breach (128 kbps = 16000 bytes/s).
sum by (region, shard_id) (rate(net_out_bytes_total[1m]))
  / clamp_min(sum by (region, shard_id) (shard_player_count), 1)
> 16000`]
        ]
      }
    ]
  },
  {
    id: 'gd08-c2',
    title: '2 · World Sharding and Session Topology',
    lead: 'A persistent city is too large and too busy to run as one simulation. Sharding splits the population into bounded simulation instances while the session topology keeps those instances discoverable, joinable and fair. This chapter explains shard models, placement and lifecycle.',
    topics: [
      {
        id: 'gd08-t6',
        title: '2.1 Shard Models and Player Caps',
        lead: 'The shard model defines how many players share one authoritative simulation and what isolation means. The cap is a product and performance contract, not just a configuration value.',
        h4: [
          ['Free-roam shard sizing',
           'A GTA-style free-roam shard commonly targets 20-32 players. The cap is bounded by entity density, vehicle physics and replication cost. At 30 players, each player may observe 15-25 others plus 60-120 vehicles and props in interest range; replication work grows with both population and nearby entity count. A hard cap of 30 with a soft admission target of 28 leaves headroom for invites and reconnects without crossing the tick-budget cliff.'],
          ['Isolation versus social density',
           'Smaller shards reduce chaos and CPU cost but make the world feel empty. Larger shards increase social encounters but amplify griefing, network load and non-deterministic physics interactions. Designers often split by mode: 30-player free roam, 2-16 player missions, 1-4 player private sessions. The topology must make these modes interoperable so friends can transition without losing identity or inventory state.'],
          ['Admission control and backpressure',
           'When a region hits capacity, the system should queue or redirect rather than overload shards. Admission control checks shard health, tick headroom and player count before issuing a join token. If every shard in <code>eu-west</code> is above 90% CPU, new joins spill to <code>eu-central</code> with a latency warning, or into a queue with an estimated wait. Backpressure protects simulation quality for players already inside.']
        ],
        code: [
          ['go', `package shard

type ShardKind string

const (
    FreeRoam ShardKind = "free_roam"
    Mission  ShardKind = "mission"
    Private  ShardKind = "private"
)

type ShardPolicy struct {
    Kind        ShardKind
    SoftCap     int
    HardCap     int
    MaxTickP99  int // milliseconds
}

var Policies = map[ShardKind]ShardPolicy{
    FreeRoam: {Kind: FreeRoam, SoftCap: 28, HardCap: 30, MaxTickP99: 40},
    Mission:  {Kind: Mission,  SoftCap: 4,  HardCap: 16, MaxTickP99: 35},
    Private:  {Kind: Private,  SoftCap: 1,  HardCap: 4,  MaxTickP99: 35},
}

func CanAdmit(p ShardPolicy, currentPlayers int, tickP99ms int) bool {
    return currentPlayers < p.HardCap && tickP99ms <= p.MaxTickP99
}`],
          ['yaml', `# shard-policies.yaml
policies:
  free_roam:
    soft_cap: 28
    hard_cap: 30
    reserve_slots: 2
    max_tick_p99_ms: 40
  mission:
    soft_cap: 4
    hard_cap: 16
    reserve_slots: 1
    max_tick_p99_ms: 35
  private:
    soft_cap: 1
    hard_cap: 4
    reserve_slots: 0
    max_tick_p99_ms: 35
admission:
  deny_when_cpu_pct_over: 90
  deny_when_tick_p99_over_ms: 45
  spillover_latency_warn_ms: 80`]
        ]
      },
      {
        id: 'gd08-t7',
        title: '2.2 Matchmaking into Persistent Shards',
        lead: 'Placing a player into a shard is a constrained assignment problem. The system balances latency, friend grouping, language, skill and capacity while keeping join time under a few seconds.',
        h4: [
          ['Placement constraints and scoring',
           'A placement service scores candidate shards using weighted constraints: RTT under 80 ms (+3), friend already present (+5), same language (+1), shard headroom (+2), recent grief reports (-4). The highest scoring shard that passes hard constraints wins. Hard constraints include region eligibility, version match, anti-cheat status and hard cap. A deterministic scoring function makes placement explainable during incidents when players report "why was I put in this lobby?"'],
          ['Join tokens and race safety',
           'The gap between "shard has room" and "player connected" creates races. Two placement decisions can target the last slot simultaneously. The fix is a short-lived join token issued by the session service: it reserves one slot for 30 seconds and is consumed atomically on connect. If the token expires, the slot returns to the pool. This keeps admission idempotent and prevents overfilling under bursty login storms.'],
          ['Fast path for reconnects',
           'A reconnect within 60 seconds should prefer the previous shard if it is still healthy and the player slot reservation exists. This preserves social context and avoids item duplication from cross-shard handoff. The reconnect path skips full matchmaking and uses a stored <code>last_shard_id</code> plus a reconnect token. If the shard is gone, the player falls back to normal placement with a state restore from durable storage.']
        ],
        code: [
          ['typescript', `interface Candidate { shardId: string; rttMs: number; players: number; hardCap: number; friends: number; griefScore: number; }
interface Weights { rtt: number; friend: number; headroom: number; grief: number; }

export function scoreShard(c: Candidate, w: Weights): number {
  if (c.rttMs > 120 || c.players >= c.hardCap) return -Infinity;
  const headroom = (c.hardCap - c.players) / c.hardCap;
  return (c.rttMs < 80 ? w.rtt : 0)
       + (c.friends * w.friend)
       + (headroom * w.headroom)
       - (c.griefScore * w.grief);
}

export function pickBest(cands: Candidate[], w: Weights): string | null {
  let best: Candidate | null = null;
  let bestScore = -Infinity;
  for (const c of cands) {
    const s = scoreShard(c, w);
    if (s > bestScore) { bestScore = s; best = c; }
  }
  return best ? best.shardId : null;
}`],
          ['sql', `-- Short-lived join reservation prevents double-fill races.
CREATE TABLE shard_join_tokens (
  token         UUID PRIMARY KEY,
  account_id    BIGINT NOT NULL,
  shard_id      TEXT NOT NULL,
  issued_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL,
  consumed_at   TIMESTAMPTZ,
  state         TEXT NOT NULL CHECK (state IN ('issued','consumed','expired'))
);

CREATE UNIQUE INDEX idx_one_active_token_per_account
  ON shard_join_tokens(account_id) WHERE state = 'issued';

-- Consume atomically; returns 1 row on success.
UPDATE shard_join_tokens
SET state = 'consumed', consumed_at = now()
WHERE token = $1 AND state = 'issued' AND expires_at > now();`]
        ]
      },
      {
        id: 'gd08-t8',
        title: '2.3 Session Lifecycle and Draining',
        lead: 'Shards are cattle, not pets. They must start, warm, serve, drain and terminate under orchestration control without corrupting player state.',
        h4: [
          ['Warm pools and cold starts',
           'Creating a game process, loading map data and warming script VM can take 20-90 seconds. If players wait that long during a surge, they churn. A warm pool keeps ready shard processes preloaded with the current map build and configuration. For a 10,000-shard fleet, keeping 5% warm reserve means 500 idle-but-ready processes; the cost is far lower than player-visible join failures during peak.'],
          ['Graceful drain for deploys',
           'When rolling a new build, the orchestrator marks selected shards as <code>draining</code>. Draining shards stop accepting new joins but continue serving current players until a deadline or natural emptiness. A typical policy is: stop new joins immediately, send in-game migration prompt after 10 minutes, force handoff after 30 minutes. This avoids dropping players mid-mission while still allowing fleet turnover.'],
          ['Health gates and automatic replacement',
           'A shard is healthy only if it passes process liveness, tick-rate health and game-level readiness. A process can be alive but stuck in a 2-second tick loop; liveness alone would miss it. Health gates combine: process up, tick p99 under 60 ms, no deadlock watchdog trip, last player snapshot under 10 s old. Failed gates remove the shard from placement and trigger a replacement from the warm pool.']
        ],
        code: [
          ['yaml', `# shard-lifecycle.yaml
lifecycle:
  states: [booting, warming, ready, active, draining, terminating, dead]
  warm_pool_pct: 5
  max_boot_seconds: 120
  drain:
    stop_new_joins: immediate
    migrate_prompt_after_min: 10
    force_handoff_after_min: 30
health_gate:
  tick_p99_ms_max: 60
  snapshot_age_s_max: 10
  watchdog_trip: false
  min_heartbeat_interval_s: 5
orchestrator:
  replace_unhealthy_after_s: 30
  max_concurrent_restarts_per_region: 50`],
          ['go', `package lifecycle

type State string

const (
    Booting State = "booting"
    Warming State = "warming"
    Ready   State = "ready"
    Active  State = "active"
    Draining State = "draining"
    Dead    State = "dead"
)

type Health struct {
    ProcessUp      bool
    TickP99Ms      int
    SnapshotAgeSec int
    WatchdogTripped bool
}

func (h Health) Pass() bool {
    return h.ProcessUp && !h.WatchdogTripped && h.TickP99Ms <= 60 && h.SnapshotAgeSec <= 10
}

func NextState(cur State, h Health, draining bool) State {
    if !h.ProcessUp { return Dead }
    if draining && cur == Active { return Draining }
    if cur == Warming && h.Pass() { return Ready }
    return cur
}`]
        ]
      },
      {
        id: 'gd08-t9',
        title: '2.4 Social Graph and Party Placement',
        lead: 'Players arrive as friends, crews and parties. The topology must respect social intent without breaking capacity and latency rules.',
        h4: [
          ['Party as an atomic placement unit',
           'A four-player party should land in the same shard whenever hard constraints allow. Treating the party as an atomic unit avoids the frustrating outcome where three friends join and the fourth is spilled elsewhere. The placement service reserves <code>N</code> slots via one token group. If no shard has four slots within latency bounds, the system either splits with explicit consent or queues the party briefly. The rule must be visible in UX and logs.'],
          ['Friend follow and merge pressure',
           'Friend-follow features create thundering herds: a popular streamer causes 200 followers to target one shard. The system must cap follow-driven joins per shard per minute and offer "join same region/session type" as a fallback instead of exact shard. Without this limit, social features become an accidental denial-of-service vector against shard stability.'],
          ['Social constraints in scoring',
           'Social weight should never override hard safety constraints. A friend bonus of +5 cannot justify placing a player at 220 ms RTT or into a draining shard. The scoring function separates hard filters (version, cap, RTT limit, anti-cheat) from soft preferences (friends, language, recent teammates). This separation is easy to audit and prevents a single bug from turning social preference into a rules bypass.']
        ],
        code: [
          ['typescript', `type Party = { partyId: string; members: string[]; leaderRegion: string };

export function canPlaceParty(shard: { freeSlots: number; rttMs: number; draining: boolean }, p: Party): boolean {
  if (shard.draining) return false;
  if (shard.rttMs > 120) return false;
  return shard.freeSlots >= p.members.length;
}

export function placementMode(p: Party): 'atomic' | 'split_with_consent' {
  // Parties of 4 or less are atomic; larger groups require explicit split.
  return p.members.length <= 4 ? 'atomic' : 'split_with_consent';
}`],
          ['json', `{
  "follow_join_policy": {
    "max_follow_joins_per_shard_per_min": 6,
    "fallback": "same_region_same_mode",
    "streamer_shard_visibility": "friends_only",
    "queue_message": "That session is full. Joining a nearby session in the same region."
  },
  "party_policy": {
    "atomic_up_to_size": 4,
    "reserve_timeout_s": 30,
    "split_requires_leader_confirm": true
  }
}`]
        ]
      },
      {
        id: 'gd08-t10',
        title: '2.5 Shard Discovery and Directory Services',
        lead: 'Players and services need a fast, consistent view of which shards exist, where they run and whether they are joinable. The directory is small but critical.',
        h4: [
          ['Directory as read-optimized control data',
           'Shard directory records are tiny (IDs, region, endpoint, state, cap, build version) but heavily read by matchmaking, reconnects and admin tools. Store them in a strongly consistent control store and cache read views in every region for 1-5 seconds. Writes are rare (state changes, drains, replacements) compared to reads. This profile fits a primary control database plus regional read caches.'],
          ['Endpoint indirection',
           'Clients should never hardcode shard IPs. The directory returns a short-lived connect endpoint or gateway token that resolves to the current shard host. Indirection allows shard migration, host replacement and IP rotation without patching clients. It also supports DDoS mitigation by moving exposed endpoints behind regional gateways.'],
          ['Stale directory entries and fencing',
           'A stale directory entry can send players to a dead shard. Every directory record carries a lease and generation number. A shard must renew its lease every 5 seconds; missing three renewals marks it suspect. Placement ignores suspect or draining entries. Generation numbers prevent an old shard process from re-registering after a replacement has taken over.']
        ],
        code: [
          ['sql', `CREATE TABLE shard_directory (
  shard_id      TEXT PRIMARY KEY,
  region        TEXT NOT NULL,
  kind          TEXT NOT NULL,
  build_version TEXT NOT NULL,
  endpoint      TEXT NOT NULL,
  state         TEXT NOT NULL,
  soft_cap      INT NOT NULL,
  hard_cap      INT NOT NULL,
  generation    BIGINT NOT NULL,
  lease_expires_at TIMESTAMPTZ NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_shard_dir_region_state ON shard_directory(region, state, lease_expires_at);`],
          ['go', `package directory

import "time"

type Record struct {
    ShardID      string
    Region       string
    State        string
    Generation   int64
    LeaseExpires time.Time
}

func (r Record) Joinable(now time.Time) bool {
    if r.State != "ready" && r.State != "active" {
        return false
    }
    return now.Before(r.LeaseExpires)
}

func (r Record) ShouldFence(old Record) bool {
    // Reject stale process re-registration.
    return r.ShardID == old.ShardID && r.Generation < old.Generation
}`]
        ]
      }
    ]
  },
  {
    id: 'gd08-c3',
    title: '3 · Streaming Cells and Asset Budgets',
    lead: 'An open world is too large to load at once. The map is partitioned into streamable cells whose assets, scripts and entities fit within memory and IO budgets. This chapter covers spatial partitioning, streaming priorities and budget enforcement.',
    topics: [
      {
        id: 'gd08-t11',
        title: '3.1 Spatial Partitioning and Cell Graphs',
        lead: 'Cells are the unit of streaming and interest management. Their size and adjacency rules determine both performance and visible pop-in.',
        h4: [
          ['Choosing cell size',
           'A dense urban block may use 128 m x 128 m cells, while rural areas can use 256 m or 512 m. Smaller cells reduce over-streaming but increase cell-boundary crossings and management overhead. A vehicle moving at 60 m/s crosses a 128 m cell in about 2.1 seconds, which sets the minimum lookahead time for streaming. Cell size is therefore derived from maximum traversal speed, IO latency and memory budget, not picked arbitrarily.'],
          ['Adjacency and lookahead rings',
           'The client or server keeps the current cell plus one or two rings of adjacent cells warm. At 128 m cells and 60 m/s movement, a 2-ring lookahead gives roughly 4 seconds of buffer. The ring count increases for fast aircraft and decreases for interiors. The adjacency graph is precomputed and versioned with map data so runtime traversal is O(1) table lookup rather than geometric search.'],
          ['Cell metadata and versioning',
           'Each cell record stores bounds, asset bundle IDs, script hooks, collision LODs and a content version hash. When a live update changes a billboard or prop, only affected cell versions change. This allows delta downloads and cache invalidation at cell granularity. Versioning also lets the server reject clients whose critical cell pack is too old for the current session.']
        ],
        code: [
          ['cpp', `struct CellId { int32_t x; int32_t y; };

struct CellMeta {
    CellId id;
    float  size_m;
    uint32_t asset_bundle;
    uint32_t collision_lod;
    uint64_t content_hash;
};

CellId CellForPosition(float x, float y, float cell_size_m) {
    return { static_cast<int32_t>(floor(x / cell_size_m)),
             static_cast<int32_t>(floor(y / cell_size_m)) };
}

bool NeedsLookahead(CellId cur, CellId next) {
    // Precomputed adjacency ring would be used in production.
    int dx = abs(cur.x - next.x);
    int dy = abs(cur.y - next.y);
    return (dx + dy) > 0;
}`],
          ['json', `{
  "cell": {
    "id": "12_44",
    "size_m": 128,
    "bounds": {"min_x": 1536, "min_y": 5632, "max_x": 1664, "max_y": 5760},
    "asset_bundle": "city_downtown_12_44_v27",
    "collision_lod": "lod1",
    "script_hooks": ["atm_spawn", "traffic_node_12_44"],
    "content_hash": "9f0ac4b2d1",
    "neighbors": ["11_43","12_43","13_43","11_44","13_44","11_45","12_45","13_45"]
  }
}`]
        ]
      },
      {
        id: 'gd08-t12',
        title: '3.2 Streaming Priority and Hysteresis',
        lead: 'Streaming systems fail when they thrash. Priorities and hysteresis keep load and unload decisions stable under fast movement and camera swings.',
        h4: [
          ['Priority score inputs',
           'A streaming request is scored by distance, view direction, movement velocity, gameplay importance and whether the asset is currently occluding player interaction. A mission-critical door 60 m away outranks a decorative sign 20 m behind the camera. Scores are recalculated on cell crossings and major camera cuts. The budgeted loader then admits requests in descending score until IO or memory limits are hit.'],
          ['Hysteresis prevents pop-in loops',
           'Without hysteresis, an entity at the load radius boundary loads and unloads every frame as distance jitter crosses the threshold. Use separate load and unload distances, for example load at 140 m and unload at 180 m. The 40 m gap absorbs movement noise. The same rule applies to LOD transitions and script activation. Hysteresis is cheap and eliminates a large class of visual and simulation churn.'],
          ['IO bandwidth budgeting',
           'Disk and network streaming share a finite IO budget. On a client, a 100 MB/s SSD budget may allocate 60 MB/s to map bundles, 20 MB/s to textures, 10 MB/s to audio and 10 MB/s reserve. Over-committing IO causes hitching that players interpret as network lag. The loader should expose queue depth and per-class bytes/sec so engineers can see when streaming, not simulation, is the bottleneck.']
        ],
        code: [
          ['typescript', `interface StreamCandidate {
  id: string;
  distanceM: number;
  inView: boolean;
  missionCritical: boolean;
  loaded: boolean;
}

export function streamScore(c: StreamCandidate): number {
  let s = Math.max(0, 200 - c.distanceM);
  if (c.inView) s += 50;
  if (c.missionCritical) s += 200;
  return s;
}

export function shouldLoad(c: StreamCandidate): boolean {
  return !c.loaded && c.distanceM < 140;
}

export function shouldUnload(c: StreamCandidate): boolean {
  // Hysteresis gap: load < 140, unload > 180.
  return c.loaded && c.distanceM > 180 && !c.missionCritical;
}`],
          ['yaml', `# streaming-budget.yaml
streaming:
  io_budget_mb_s: 100
  classes:
    map_bundles: { budget_mb_s: 60, priority: 100 }
    textures:    { budget_mb_s: 20, priority: 80 }
    audio:       { budget_mb_s: 10, priority: 60 }
    reserve:     { budget_mb_s: 10, priority: 10 }
  hysteresis_m:
    load: 140
    unload: 180
  max_concurrent_reads: 8
  max_decode_ms_per_frame: 3`]
        ]
      },
      {
        id: 'gd08-t13',
        title: '3.3 Entity Density and Population Control',
        lead: 'A city feels alive because of density, but density is the enemy of tick budget. Population control makes density appear high where it matters and low where it does not.',
        h4: [
          ['Ambient population budgets',
           'An urban cell might allow 20 ambient pedestrians and 12 ambient vehicles, while a highway cell allows 4 pedestrians and 24 vehicles. These are hard budgets enforced by the population manager, not artistic wishes. When a player enters a dense area, the manager spawns up to budget using pooled entities and despawns out-of-range entities first. Budgeting by cell type keeps worst-case density predictable.'],
          ['Per-player perceived density',
           'Players care about what they can see, not global totals. The server can maintain high local density around each player while keeping global counts bounded by not simulating empty distant cells. In a 30-player shard, 30 x 20 pedestrians would be 600 if unique; with shared cells and overlap, the real number may be 250-350. Overlap-aware population accounting prevents accidental double-spawning in crowded hotspots.'],
          ['Mission overrides and caps',
           'A mission may require a convoy of 6 vehicles in a normally quiet cell. Mission overrides temporarily raise the cell cap and reserve slots so ambient population does not consume them. Overrides carry a timeout and owner; if the mission ends or owner disconnects, caps revert. This prevents leaked overrides from permanently inflating entity counts after scripted content fails.']
        ],
        code: [
          ['go', `package population

type CellBudget struct {
    MaxPeds     int
    MaxVehicles int
}

var Budgets = map[string]CellBudget{
    "urban":   {MaxPeds: 20, MaxVehicles: 12},
    "highway": {MaxPeds: 4,  MaxVehicles: 24},
    "rural":   {MaxPeds: 6,  MaxVehicles: 6},
}

type CellState struct {
    Kind     string
    Peds     int
    Vehicles int
    Override *CellBudget
}

func (c *CellState) Budget() CellBudget {
    if c.Override != nil { return *c.Override }
    return Budgets[c.Kind]
}

func (c *CellState) CanSpawnPed() bool { return c.Peds < c.Budget().MaxPeds }`],
          ['sql', `-- Track live population per shard cell for audits and leak detection.
CREATE TABLE cell_population (
  shard_id    TEXT NOT NULL,
  cell_x      INT NOT NULL,
  cell_y      INT NOT NULL,
  kind        TEXT NOT NULL,
  peds        INT NOT NULL DEFAULT 0,
  vehicles    INT NOT NULL DEFAULT 0,
  mission_override BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (shard_id, cell_x, cell_y)
);

-- Alert query: cells over budget.
SELECT shard_id, cell_x, cell_y, peds, vehicles
FROM cell_population
WHERE (kind = 'urban' AND (peds > 20 OR vehicles > 12))
   OR (kind = 'highway' AND (peds > 4 OR vehicles > 24));`]
        ]
      },
      {
        id: 'gd08-t14',
        title: '3.4 Level of Detail and Simulation LOD',
        lead: 'Rendering LOD reduces triangles; simulation LOD reduces CPU. Both are needed when hundreds of entities exist around active players.',
        h4: [
          ['Simulation tiers by distance',
           'A nearby vehicle may run full physics at 60 Hz, a mid-range vehicle at 10 Hz with simplified collision, and a far vehicle as a kinematic breadcrumb updated at 2 Hz. The tier is selected by distance to the nearest player and by gameplay relevance. This can cut vehicle simulation cost by 50-70% in dense scenes without affecting what players can actually perceive or interact with.'],
          ['Transition stability',
           'LOD transitions must preserve continuity. When a vehicle upgrades from kinematic to full physics, the server seeds the physics body with the last known velocity and heading rather than zero. Downgrades snapshot state before dropping detail. Unstable transitions create visible jumps and exploit opportunities, especially around collisions and weapon fire.'],
          ['Authoritative LOD selection',
           'In a server-authoritative model, the server chooses simulation LOD; clients may choose render LOD independently. A client can render a far vehicle at low detail but still receive authoritative updates at the server's chosen rate. Keeping simulation LOD authoritative prevents clients from forcing expensive server simulation by claiming special view conditions.']
        ],
        code: [
          ['cpp', `enum class SimLOD { Full60, Mid10, Far2, Dormant };

SimLOD SelectVehicleLOD(float nearestPlayerM, bool missionCritical) {
    if (missionCritical && nearestPlayerM < 300.0f) return SimLOD::Full60;
    if (nearestPlayerM < 80.0f)  return SimLOD::Full60;
    if (nearestPlayerM < 220.0f) return SimLOD::Mid10;
    if (nearestPlayerM < 500.0f) return SimLOD::Far2;
    return SimLOD::Dormant;
}

int TickDivisor(SimLOD lod) {
    switch (lod) {
        case SimLOD::Full60: return 1;
        case SimLOD::Mid10:  return 6;  // 60/6 = 10 Hz
        case SimLOD::Far2:   return 30; // 60/30 = 2 Hz
        default:             return 0;
    }
}`],
          ['yaml', `# sim-lod.yaml
vehicle_lod:
  full_60hz: { max_distance_m: 80, physics: full, collision: full }
  mid_10hz:  { max_distance_m: 220, physics: simplified, collision: swept }
  far_2hz:   { max_distance_m: 500, physics: kinematic, collision: none }
  dormant:   { max_distance_m: 99999, physics: none, collision: none }
promotion:
  mission_critical_radius_m: 300
  hysteresis_m: 20
  seed_velocity_on_promote: true`]
        ]
      },
      {
        id: 'gd08-t15',
        title: '3.5 Asset Budgets and Content Versioning',
        lead: 'Every prop, texture and script has a memory and IO price. Asset budgets make content growth sustainable across years of live updates.',
        h4: [
          ['Memory budgets by asset class',
           'A shard process may budget 1.5 GB for world geometry, 512 MB for vehicles, 256 MB for peds, 256 MB for scripts and 512 MB for transient gameplay entities. Budgets are enforced at build and load time. When a content update pushes vehicle textures over budget, the build fails rather than silently increasing crash risk in production. This turns memory management into a release gate.'],
          ['Bundle versioning and compatibility',
           'Asset bundles carry semantic content versions and a compatibility range. A shard running map bundle <code>city_v27</code> rejects clients below <code>city_v26</code> for critical collision assets but may allow cosmetic lag for non-critical decals. The manifest is signed and distributed through CDN. Version checks happen at join and at cell stream boundaries to avoid mid-session collision mismatches.'],
          ['Measuring real cost in production',
           'Lab budgets are guesses until measured. Telemetry should report peak RSS, texture pool usage, bundle load latency and stream hitch count per device class and shard build. If PS4-class clients show 95th percentile hitch > 100 ms in downtown cells, the next content drop must cut or rebalance those cells. Budget governance is continuous because new content keeps arriving.']
        ],
        code: [
          ['json', `{
  "asset_budget_mb": {
    "world_geometry": 1536,
    "vehicles": 512,
    "peds": 256,
    "scripts": 256,
    "transient_gameplay": 512
  },
  "bundle_manifest": {
    "city_downtown_12_44": {
      "version": "v27",
      "min_client_version": "v26",
      "size_mb": 48,
      "hash": "sha256:9f0ac4b2d1..."
    }
  }
}`],
          ['promql', `# Streaming hitch rate by cell type (hitches > 100ms).
sum by (region, cell_kind) (rate(stream_hitch_over_100ms_total[10m]))
/
clamp_min(sum by (region, cell_kind) (rate(stream_cell_enter_total[10m])), 1)

# Asset memory budget breach.
max by (shard_id) (process_resident_memory_bytes) > 4e9`]
        ]
      }
    ]
  },
