'use strict';

module.exports = [
  {
    id: 'gd09-c1',
    title: '1 · Battle Royale Platform at a Billion Accounts',
    lead: 'A billion-account battle royale platform is a global systems problem, not a single game server. This chapter separates registered scale from concurrent load, defines platform boundaries that keep matches fast, and frames the design as publicly documented patterns rather than private game internals.',
    topics: [
      {
        id: 'gd09-t1',
        title: '1.1 Registered Accounts versus Concurrent Players',
        lead: 'Registered accounts measure audience size; concurrent players measure real-time compute, network, and state pressure that the platform must survive.',
        h4: [
          ['Why the two numbers drive different systems',
           'A platform can store one billion account rows in sharded databases while only a fraction are online at once. Concurrency drives match simulation, UDP packet rate, memory residency, and matchmaking throughput. For planning, treat 1,000,000 concurrent players as 10,000 active 100-player matches, not as a database sizing problem. The account system must be durable and global; the match system must be low-latency and regional. Mixing these concerns makes outages cascade from social features into live gameplay.'],
          ['Operational metrics that matter at runtime',
           'Track concurrent connected users, players in matchmaking, players in active matches, and match instances by state. A healthy platform reports <code>ccu</code>, <code>matches_active</code>, allocation latency, and packet loss percentiles per region. Registered totals are useful for capacity planning and storage growth, but they do not explain why a tick loop is late. During a launch event, CCU can jump in minutes while account count barely moves, so autoscaling must key off live load signals.'],
          ['Production checklist',
           'Define separate SLOs: account reads 99.99%, match allocation 99.99%, and per-match recovery policy. Keep authoritative player identity in PostgreSQL or an equivalent transactional store, but keep match state in memory on dedicated servers. Require every dashboard to label numbers as registered, DAU, or CCU. When an incident report says "one million users," force the team to specify which metric failed, because the remediation for login DB saturation is different from match fleet exhaustion.']
        ],
        code: [
          ['bash', `# Capacity sanity check: concurrent players to match instances
set -euo pipefail
ccu=1000000
players_per_match=100
spare_percent=30
active=$((ccu / players_per_match))
with_spare=$((active * (100 + spare_percent) / 100))
echo "ccu=$ccu"
echo "active_matches=$active"
echo "with_\${spare_percent}_percent_spare=$with_spare"
# Expected: active_matches=10000, with_30_percent_spare=13000`],
          ['sql', `-- Account scale is durable storage; CCU is observed telemetry.
CREATE TABLE player_account (
  account_id      BIGINT PRIMARY KEY,
  region_home     TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  status          TEXT NOT NULL CHECK (status IN ('active','banned','deleted'))
);
CREATE TABLE region_ccu_sample (
  sampled_at      TIMESTAMPTZ NOT NULL,
  region          TEXT NOT NULL,
  ccu             INTEGER NOT NULL CHECK (ccu >= 0),
  matches_active  INTEGER NOT NULL CHECK (matches_active >= 0),
  PRIMARY KEY (sampled_at, region)
);`]
        ]
      },
      {
        id: 'gd09-t2',
        title: '1.2 Platform Boundaries and Ownership',
        lead: 'Clear service boundaries prevent account, matchmaking, simulation, and economy systems from failing as one unit.',
        h4: [
          ['Control plane versus data plane',
           'The control plane manages identity, entitlements, matchmaking policy, fleet desired state, and configuration. The data plane runs the actual match simulation on dedicated servers close to players. A control-plane outage should stop new logins or new allocations, but already-running matches should continue until a defined grace period. This boundary is the core availability trick: keep the fast path small, local, and independent from global coordination except at match start and result settlement.'],
          ['Authoritative ownership of state',
           'Each state category needs one owner. Match servers own live player position, hit validation, and zone state. Inventory services own durable item grants. Ranking services own post-match rating changes after validated results. When two systems can mutate the same fact, desync becomes an exploit or a data-loss incident. Use explicit contracts: match server emits an immutable result event; downstream consumers apply idempotent updates keyed by <code>match_id</code> and <code>player_id</code>.'],
          ['Production checklist',
           'Document for every API whether it is latency-critical, durable, or both. Latency-critical simulation traffic uses UDP and stays regional. Durable economy changes use transactional writes and retry-safe events. Forbid game clients from writing inventory or rank directly. Require versioned schemas for match results so replay, analytics, and anti-cheat can evolve independently. A boundary that is only a diagram will erode under deadline pressure unless it is enforced by network policy and service credentials.']
        ],
        code: [
          ['yaml', `# Service ownership map used in reviews and incident routing
services:
  identity:
    owner: platform-auth
    critical_path: login
    store: postgresql
    slo: "99.99%"
  matchmaking:
    owner: platform-match
    critical_path: queue-to-allocate
    store: redis
    slo: "99.99%"
  match-sim:
    owner: game-server
    critical_path: tick-and-replication
    store: in-memory
    slo: "per-region 99.99%"
  economy:
    owner: platform-econ
    critical_path: post-match-settlement
    store: postgresql+kafka
    slo: "99.99%"`],
          ['proto', `syntax = "proto3";
package battle.platform.v1;
message MatchResult {
  string match_id = 1;
  string region = 2;
  int64 started_at_unix_ms = 3;
  int64 ended_at_unix_ms = 4;
  repeated PlayerResult players = 5;
  string build_version = 6;
}
message PlayerResult {
  string player_id = 1;
  int32 placement = 2;
  int32 kills = 3;
  int32 damage = 4;
  bool quit = 5;
}`]
        ]
      },
      {
        id: 'gd09-t3',
        title: '1.3 Public Patterns, Not Private Internals',
        lead: 'The architecture should be explainable using public cloud, Kubernetes, and game-server patterns without guessing proprietary implementation details.',
        h4: [
          ['Use documented building blocks',
           'Publicly documented patterns are enough to design a credible platform: global DNS and DDoS protection, regional Kubernetes clusters, Agones for dedicated game server lifecycle, Open Match for matchmaking, Redis for hot state, PostgreSQL for durable records, Kafka for event delivery, and ClickHouse for analytics. These components are widely described by vendors and open-source communities. Choosing them lets teams hire, test, and operate with known failure modes instead of relying on folklore about a commercial title.'],
          ['What not to claim',
           'Do not claim a specific tick rate, server count, or anti-cheat signal used by any commercial battle royale. Public case studies rarely disclose those values. Instead, state assumptions: 100 players per match, 30% warm spare, 60 Hz or lower simulation depending on device budget, UDP transport, authoritative server. Assumptions can be load-tested; invented internals cannot be validated. This honesty also keeps security reviews focused on your threat model rather than myth.'],
          ['Production checklist',
           'Every design doc should include an "assumption" block with numbers, source category, and validation plan. Mark vendor-specific choices as replaceable interfaces: allocator, matchmaker, queue, telemetry sink. Run game-day exercises against the documented pattern, not against marketing diagrams. When a stakeholder asks "how does Free Fire do it," answer with the public pattern being adopted and the measurement that will prove it works for your traffic shape.']
        ],
        code: [
          ['markdown', `# Architecture assumption record
- pattern: dedicated authoritative match servers
  status: public-pattern
  validation: 72h soak at 100 players/match
- pattern: Agones fleet allocation
  status: public-pattern
  validation: allocate p95 < 200ms at 10k matches
- pattern: regional failover
  status: public-pattern
  validation: zone loss keeps new matches starting
- claim: "same as commercial title X internals"
  status: forbidden
  reason: not publicly verifiable`],
          ['bash', `# Verify the design vocabulary maps to real, documented components.
components=(kubernetes agones open-match redis postgresql kafka clickhouse)
for c in "\${components[@]}"; do
  printf 'component=%s owner=%s\n' "$c" "platform"
done
# The point: every named component has public operational docs.`]
        ]
      },
      {
        id: 'gd09-t4',
        title: '1.4 Latency, Fairness, and Trust',
        lead: 'A global shooter-like platform must balance low ping, fair matchmaking, and server authority so players experience responsiveness without trusting clients.',
        h4: [
          ['Latency budgets shape region choice',
           'Round-trip time dominates perceived hit registration and movement correction. A player routed from South Asia to Europe may have a stable connection but unacceptable gameplay latency. The platform should pick the nearest healthy region whose queue depth and skill pool still allow a fair match. Routing by geography alone is insufficient; measure live RTT and packet loss. A 60 ms median with low jitter is usually preferable to a 35 ms route that drops packets during peak hours.'],
          ['Authoritative server as trust boundary',
           'The client sends inputs and predictions; the server validates movement, hit events, inventory use, and zone damage. This prevents trivial speed, ammo, and position cheats while accepting that reconciliation is visible under loss. Public multiplayer patterns favor authoritative simulation for competitive integrity. The trust model must be explicit in protocol design: every state-changing action carries a server-checked token, match id, and monotonic sequence number.'],
          ['Production checklist',
           'Set per-region latency objectives and expose them in matchmaking. Reject or re-route sessions when RTT exceeds the mode threshold, except in explicit high-latency fallback pools. Log server-side hit decisions with enough context for dispute review without storing sensitive personal data. Keep anti-cheat signals server-derived where possible: impossible velocity, fire rate, and line-of-sight violations are stronger than client self-reports. Fairness is a product feature that depends on network math.']
        ],
        code: [
          ['go', `package routing
type Probe struct { Region string; RTTms int; LossPct float64; QueueMs int }
func SelectRegion(probes []Probe, maxRTT int, maxLoss float64) (string, bool) {
	best := ""; bestScore := int(^uint(0) >> 1)
	for _, p := range probes {
		if p.RTTms > maxRTT || p.LossPct > maxLoss { continue }
		score := p.RTTms + p.QueueMs + int(p.LossPct*100)
		if score < bestScore { bestScore, best = score, p.Region }
	}
	return best, best != ""
}`],
          ['text', `Latency policy (battle royale, mobile-first):
  target_rtt_p50_ms: 60
  target_rtt_p95_ms: 120
  max_packet_loss_pct: 3
  max_matchmaking_wait_s: 30
  fallback:
    action: widen_skill_then_widen_region
    never: trust_client_hit_resolution
  observability:
    - rtt_histogram{region,isp}
    - packet_loss_pct{region}
    - reconciliation_corrections_per_minute{region}`]
        ]
      },
      {
        id: 'gd09-t5',
        title: '1.5 End-to-End Request Flow',
        lead: 'A player press of PLAY crosses identity, matchmaking, allocation, simulation, and settlement systems with strict latency and durability expectations.',
        h4: [
          ['The fast path and the durable path',
           'Login, queue, allocate, and connect form the fast path; they must complete in seconds. Inventory grants, rank updates, analytics, and fraud review form the durable path; they must complete correctly even if delayed. The fast path can use in-memory caches and regional services. The durable path uses idempotent events and transactional storage. Separating them lets a delayed analytics consumer never block a match from starting.'],
          ['Session tokens and match credentials',
           'After authentication, the client receives a short-lived session token. When a match is allocated, it receives a separate match-scoped credential with <code>match_id</code>, server endpoint, expiry, and player slot. This limits blast radius: a leaked match credential cannot mint inventory, and a stolen session token cannot join an arbitrary match without allocation. Credentials should be signed, auditable, and short enough to reduce replay value.'],
          ['Production checklist',
           'Trace a single PLAY request with a correlation id across gateway, matchmaker, allocator, game server, and result consumer. Measure p50/p95 for each hop. Alert when allocation wait exceeds budget or when result settlement lags more than 60 seconds. Store the match credential issuance event for security review. The end-to-end flow is the product: players do not care which microservice is healthy if they cannot enter a match.']
        ],
        code: [
          ['json', `{
  "flow": "play_press",
  "correlation_id": "c0a8-7f2d-4d1a-9f11",
  "steps": [
    {"name":"auth","timeout_ms":500,"durable":false},
    {"name":"enqueue","timeout_ms":200,"durable":false},
    {"name":"matchmake","timeout_ms":5000,"durable":false},
    {"name":"allocate","timeout_ms":2000,"durable":false},
    {"name":"connect","timeout_ms":3000,"durable":false},
    {"name":"settle_result","timeout_ms":30000,"durable":true}
  ],
  "match_credential_ttl_seconds": 300
}`],
          ['bash', `# Observe the PLAY path with a synthetic probe (illustrative).
curl -sS -X POST https://api.example.net/v1/matchmaking/tickets \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"mode":"br_squad","region_hint":"ap-south","party_size":4}' \
  | jq '{ticket_id, state, region, eta_seconds}'
# Alert if p95(queue_to_connect_ms) > 15000 during normal load.`]
        ]
      }
    ]
  },
  {
    id: 'gd09-c2',
    title: '2 · Concurrent Players versus Registered Accounts',
    lead: 'Capacity planning starts by converting player behavior into concurrency, match rate, and state churn. This chapter turns registered-user scale into the measurable CCU and session math needed for fleets, databases, and queues.',
    topics: [
      {
        id: 'gd09-t6',
        title: '2.1 CCU, DAU, and Peak Concurrency',
        lead: 'Daily active users describe reach; peak concurrent users determine whether the live platform stays up during the busiest minute.',
        h4: [
          ['Modeling the peak',
           'A game may have 50 million DAU but only a few million concurrent at peak, depending on session length and timezone. The ratio varies by title and event calendar. For a design target, use explicit peak CCU: 1,000,000 concurrent players means 1,000,000 active sessions at the same instant. Plan fleet size, gateway connections, and matchmaking throughput from peak CCU, then use DAU for storage, rewards, and support load. Never size live match servers from DAU alone.'],
          ['Arrival rate and churn',
           'Concurrency is not static. Players join lobbies, queue, play 8-15 minute matches, and exit. A 1,000,000 CCU platform with 10-minute average match time sees roughly 100,000 match starts per minute in steady state, plus retries and reconnects. This arrival rate stresses matchmaking, allocation, and result settlement. The system must handle bursts above average when an event starts on the hour.'],
          ['Production checklist',
           'Capture per-minute metrics: logins, queue joins, allocations, match starts, match ends, disconnects. Compute CCU as connected sessions with heartbeat age under 30 seconds. Keep separate counters for lobby CCU and in-match CCU because they consume different resources. During events, compare actual arrival rate to model; if queue joins exceed allocation capacity for 60 seconds, enable admission control before game servers saturate.']
        ],
        code: [
          ['python', `# Simple peak/arrival model for planning.
ccu = 1_000_000
avg_match_minutes = 10
players_per_match = 100
matches_active = ccu // players_per_match
match_starts_per_min = matches_active / avg_match_minutes
print(f"ccu={ccu}")
print(f"matches_active={matches_active}")
print(f"match_starts_per_min={match_starts_per_min:.0f}")
# 1,000,000 CCU / 100 = 10,000 active matches
# 10,000 / 10 min = ~1,000 match starts/min steady state`],
          ['sql', `-- Arrival-rate view for operations dashboards.
SELECT
  date_trunc('minute', occurred_at) AS minute_utc,
  count(*) FILTER (WHERE event = 'queue_join') AS queue_joins,
  count(*) FILTER (WHERE event = 'match_start') AS match_starts,
  count(*) FILTER (WHERE event = 'match_end') AS match_ends
FROM match_lifecycle_event
WHERE occurred_at >= now() - interval '30 minutes'
GROUP BY 1
ORDER BY 1 DESC;`]
        ]
      },
      {
        id: 'gd09-t7',
        title: '2.2 Session Lifecycle Accounting',
        lead: 'Every player session consumes connection slots, memory, and state transitions that must be counted from login to final settlement.',
        h4: [
          ['State machine per player',
           'A player moves through offline, authenticated, lobby, queued, allocated, connecting, in_match, reconnecting, and settled states. Each transition emits an event for observability and fraud analysis. The state machine prevents impossible flows, such as settling rewards twice or joining two authoritative matches at once. Keep the source of truth for "currently in match" in a session store with TTL and server ownership metadata.'],
          ['Connection cost is not uniform',
           'An idle lobby connection mostly costs TLS/WebSocket memory and heartbeat traffic. An in-match connection costs UDP packet handling, simulation relevance, anti-cheat checks, and state replication. Plan connection gateways from total CCU, but plan simulation hosts from in-match CCU. A 1,000,000 CCU platform with 70% in match and 30% in lobby/social has very different CPU needs than the reverse.'],
          ['Production checklist',
           'Enforce one active match slot per account unless a mode explicitly allows spectators. Use idempotent transition APIs so retries do not create ghost sessions. Expire stale lobby sessions aggressively; keep reconnect grace for in-match sessions based on mode rules. Audit state transitions with <code>session_id</code>, <code>match_id</code>, and reason codes so support can explain "why was I dropped?" without guessing.']
        ],
        code: [
          ['go', `package session

type State string
const (
	Offline State = "offline"
	Lobby   State = "lobby"
	Queued  State = "queued"
	InMatch State = "in_match"
	Settled State = "settled"
)

var allowed = map[State]map[State]bool{
	Offline: {Lobby: true},
	Lobby:   {Queued: true, Offline: true},
	Queued:  {InMatch: true, Lobby: true},
	InMatch: {Settled: true, Lobby: true},
	Settled: {Lobby: true, Offline: true},
}

func CanTransition(from, to State) bool { return allowed[from][to] }`],
          ['json', `{
  "session_id": "sess_8f3a",
  "player_id": "p_100045",
  "state": "in_match",
  "match_id": "m_ap_20261229_000143",
  "region": "ap-south",
  "server_addr": "10.40.8.12:7777",
  "heartbeat_age_seconds": 2,
  "reconnect_grace_seconds": 120
}`]
        ]
      },
      {
        id: 'gd09-t8',
        title: '2.3 Match Concurrency Math',
        lead: 'The 100-player match assumption converts directly into instance counts, port budgets, and per-region fleet targets.',
        h4: [
          ['From players to instances',
           'With 100 players per match, 1,000,000 concurrent players require 10,000 active instances. Add 30% spare for fast allocation, rolling updates, and node loss: 13,000 instances. If one host safely runs 10 match processes, that is 1,300 game hosts before system overhead and failure-domain spreading. These numbers are planning baselines, not promises; load tests must confirm CPU, memory, and NIC headroom at the target tick rate.'],
          ['Ports, processes, and density',
           'Each match process needs a UDP port or port range, health endpoint, metrics endpoint, and log stream. Density is limited by the noisiest neighbor: one expensive match can steal CPU from others on the same host. Use cgroup limits and reserve headroom. For example, a 16-core host may run 8-12 matches comfortably if simulation is light, but only 4-6 if anti-cheat, replay capture, or heavy physics is enabled.'],
          ['Production checklist',
           'Store capacity as matches-per-host from benchmark, not vendor marketing. Recalculate fleet size when match mode changes from 50 to 100 players. Keep port allocation deterministic and observable. Reserve emergency capacity for reconnect storms and regional failover. The formula <code>instances = ceil(ccu / players_per_match) * (1 + spare)</code> belongs in automation, dashboards, and runbooks so humans do not rederive it during an incident.']
        ],
        code: [
          ['bash', `#!/usr/bin/env bash
set -euo pipefail
ccu=\${1:-1000000}
players=\${2:-100}
spare=\${3:-30}
matches_per_host=\${4:-10}
active=$(( (ccu + players - 1) / players ))
total=$(( active * (100 + spare) / 100 ))
hosts=$(( (total + matches_per_host - 1) / matches_per_host ))
echo "active=$active total_with_spare=$total hosts=$hosts"`],
          ['yaml', `# Capacity planning record
capacity_model:
  ccu_target: 1000000
  players_per_match: 100
  active_matches: 10000
  spare_ratio: 0.30
  total_match_slots: 13000
  benchmark:
    matches_per_host: 10
    host_class: "16 vCPU / 64 GB / 10 Gbps"
    max_cpu_pct_p95: 70
    max_packet_loss_pct_p95: 1
  derived_hosts: 1300`]
        ]
      },
      {
        id: 'gd09-t9',
        title: '2.4 Regional Traffic Distribution',
        lead: 'Global concurrency is never evenly distributed; region plans must follow player population, timezone peaks, and network quality.',
        h4: [
          ['A practical regional split',
           'The source planning split is a useful baseline: APAC 400,000 CCU / 4,000 matches, EU 250,000 / 2,500, NA 200,000 / 2,000, SA 75,000 / 750, MEA 75,000 / 750. This totals 1,000,000 CCU and 10,000 active matches before spare. Each region needs independent capacity, matchmaking, and failure domains. A global control plane can coordinate policy, but it must not become the packet path for match simulation.'],
          ['Timezone peaks and follow-the-sun load',
           'APAC peak may occur while NA is quiet, which reduces simultaneous global fleet pressure but not local pressure. Plan for regional peaks, not only global average. A 30% global spare is not enough if one region has a local holiday surge and another region cannot accept players due to latency. Keep spare capacity per region and a small cross-region overflow policy with strict RTT limits.'],
          ['Production checklist',
           'Store per-region targets in config and review monthly. Track forecast error: predicted CCU versus actual CCU. When error exceeds 15% for two consecutive peaks, rebalance fleet reservations. Expose region saturation in matchmaking so the client can show honest queue times. Never silently route a player across continents just to hide a capacity shortage; that trades queue time for bad gameplay and churn.']
        ],
        code: [
          ['csv', `region,ccu,matches,spare_matches,total_matches
apac,400000,4000,1200,5200
eu,250000,2500,750,3250
na,200000,2000,600,2600
sa,75000,750,225,975
mea,75000,750,225,975
total,1000000,10000,3000,13000`],
          ['sql', `-- Compare planned versus observed regional peak.
SELECT p.region,
       p.ccu_target,
       o.peak_ccu,
       o.peak_ccu - p.ccu_target AS delta_ccu,
       round(100.0 * o.peak_ccu / p.ccu_target, 2) AS pct_of_target
FROM region_capacity_plan p
JOIN region_peak_observed o USING (region)
WHERE o.observed_date = CURRENT_DATE - 1
ORDER BY delta_ccu DESC;`]
        ]
      },
      {
        id: 'gd09-t10',
        title: '2.5 Concurrency Budgets for Non-Match Systems',
        lead: 'Login, party, store, and social systems see the same players as matches do, but their bottlenecks are requests, records, and fan-out.',
        h4: [
          ['Gateway and API concurrency',
           'A million in-match players also generate login refreshes, friend presence, inventory reads, and post-match writes. Gateways must handle connection storms when a region recovers from outage. Use stateless HTTP for control APIs and WebSockets or lightweight push only where needed. Protect the account database with caches for read-heavy profile data and strict write paths for purchases and rank settlement.'],
          ['Event fan-out after match end',
           'When 10,000 matches end around the same time window, each can emit 100 player result records. That is 1,000,000 settlement items per wave, before analytics duplicates. Kafka or an equivalent durable log absorbs this burst so match servers can terminate cleanly. Consumers must be idempotent because retries are normal. The result pipeline is a concurrency system even though it is not real-time gameplay.'],
          ['Production checklist',
           'Set rate limits per account and per IP for non-gameplay APIs. Precompute store catalogs and season configs in CDN/cache. Load test login and result settlement at 3x normal peak for 15 minutes. Keep social presence eventual; never block match start on friend-list freshness. A platform fails just as badly when players can play but cannot claim rewards or reconnect after purchase confirmation.']
        ],
        code: [
          ['yaml', `# Gateway budgets for non-match traffic
rate_limits:
  login_per_ip_per_min: 30
  profile_read_per_account_per_min: 120
  inventory_read_per_account_per_min: 60
  purchase_write_per_account_per_min: 5
cache_ttl_seconds:
  profile: 30
  store_catalog: 300
  season_config: 60
kafka_topics:
  match_results:
    partitions: 128
    replication_factor: 3`],
          ['bash', `# Estimate settlement fan-out from a match-end wave.
matches=10000
players=100
events_per_player=1
total=$((matches * players * events_per_player))
echo "settlement_events=$total"
echo "at_30s_window=$((total / 30))_events_per_second"
# 1,000,000 events over 30s = ~33,333 events/s`]
        ]
      }
    ]
  }
];
