'use strict';

module.exports = [
  {
    id: 'gd13-c1',
    title: '1 · Threat Model for Online Games',
    lead: 'A credible game security programme starts from an explicit model of assets, adversaries and trust boundaries rather than a shopping list of anti-cheat products. This chapter maps the match-to-control-plane path, applies STRIDE to the match lifecycle and turns abuse of economy and ranking into measurable acceptance criteria.',
    topics: [
      {
        id: 'gd13-t1',
        title: '1.1 Assets, Adversaries and Attack Surfaces',
        lead: 'Enumerate what an attacker actually wants before choosing controls: match outcome integrity, scarce virtual currency, account access and platform availability. Each asset has a different adversary, payoff horizon and acceptable loss rate.',
        h4: [
          ['Classifying the crown jewels',
           'Separate assets by blast radius and recoverability. Match outcome state lives for minutes in an authoritative game-server process, while the double-entry economy ledger and account credentials persist for years and cannot be silently rewritten. Ranking and leaderboards are derived assets: corrupting them destroys competitive trust even when no currency moves. Classify each asset with an owner, an integrity target, an availability target drawn from the platform SLOs (99.99% for login, matchmaking and inventory) and an explicit maximum tolerable loss per incident.'],
          ['An adversary model with economic incentives',
           'Model adversaries by capability and payoff, not by stereotype. A casual cheater buys a public tool for a few dollars and targets match fairness; a gold-farming ring automates hundreds of accounts to extract currency; a credential-stuffing operator replays breached password dumps against the login gateway; a DDoS extortionist sells outage threats around a tournament. Each one attacks a different surface, so a single perimeter product cannot cover them. Assign each adversary a budget, a time horizon and the control family that raises their cost above their expected revenue.'],
          ['Mapping surfaces across the global topology',
           'Draw the attack surface over the hybrid architecture: regional login gateways, matchmaking queues, UDP match servers, Envoy API gateway, central identity and inventory services, the Kafka event bus and the central administration control plane. Billion-account scale means the identity and account surface is permanently exposed, while the 10,000 match instances of a one-million-concurrent peak are ephemeral and numerous. Record which surfaces are reachable pre-authentication, which require a session token and which are admin-only, then verify the map against actual ingress rules.'],
        ],
        code: [
          ['yaml', `# asset-register.yaml — security classification of game assets
assets:
  - id: match_simulation_state
    owner: game-server-team
    lifetime: 15m
    integrity: authoritative_server_only
    availability_slo: "99.99%"
    max_tolerable_loss: single_match_abort
  - id: economy_ledger
    owner: backend-engineering
    lifetime: permanent
    integrity: double_entry_serializable
    availability_slo: "99.99%"
    rpo: 0
  - id: account_credentials
    owner: identity-team
    lifetime: account_life
    integrity: argon2id_plus_mfa
    availability_slo: "99.99%"
  - id: ranking_leaderboard
    owner: game-data
    lifetime: seasonal
    integrity: replay_verifiable
  - id: control_plane_config
    owner: security-engineering
    lifetime: permanent
    integrity: signed_gitops_only
    availability_slo: "99.95%"`],
          ['sql', `-- Surface inventory used to drive automated attack-surface review
CREATE TABLE security_asset (
  asset_id        text PRIMARY KEY,
  owner_team      text NOT NULL,
  trust_zone      text NOT NULL CHECK (trust_zone IN ('client','edge','regional','central','admin')),
  pre_auth_reach  boolean NOT NULL,
  slo_target      numeric(6,4) NOT NULL,
  rpo_seconds     integer NOT NULL DEFAULT 0,
  reviewed_at     timestamptz NOT NULL DEFAULT now()
);
SELECT asset_id, trust_zone, pre_auth_reach, slo_target
FROM security_asset
WHERE pre_auth_reach AND trust_zone <> 'edge'
ORDER BY slo_target DESC;`],
        ],
      },
      {
        id: 'gd13-t2',
        title: '1.2 Trust Boundaries from Client to Control Plane',
        lead: 'Every protocol hop crosses a trust boundary where the receiver must re-establish identity, authority and freshness. Explicitly define what each hop is allowed to assert so a compromised client or regional node cannot forge central decisions.',
        h4: [
          ['The five boundaries that matter',
           'A player request crosses client to regional gateway, regional gateway to central identity, match client to dedicated game server, game server to the result pipeline and control plane to every fleet. The client is untrusted at every boundary; the game server is authoritative only inside its own match; central services own accounts, currency and permissions. Where the source architecture recommends hybrid processing, regional nodes handle local reads and simulation traffic while central services own identity, purchases and global policy, and must remain authoritative on those matters even during a regional partition.'],
          ['Credentials that shrink with each hop',
           'Do not forward a player bearer token deep into the mesh or reuse one long-lived credential across boundaries. Issue a short-lived signed match ticket at allocation time, scoped to a single session ID, server address and expiry of roughly 60 seconds, and have the game server verify the signature and claims before admitting the UDP connection. Central service calls use workload mTLS identity with a separate audience, so stealing a client token never grants service-to-service access and a compromised game server cannot mint inventory.'],
          ['Fail-closed policy for central services',
           'The control plane should degrade gracefully for existing regional traffic using its last valid signed configuration, but must fail closed for privilege changes, account bans and purchases. If account-status updates cannot be delivered to a region, the region keeps serving sessions from a bounded cache with a maximum staleness of 30 seconds while routing high-risk actions to the central authority. Document this split in a boundary matrix and test it by severing the regional link during load tests, not only in design reviews.'],
        ],
        code: [
          ['typescript', `// Boundary contract enforced at every regional ingress handler
export type Audience = 'match' | 'api' | 'admin' | 'mesh';
export interface TicketClaims {
  sub: string;      // player id
  aud: Audience;
  match: string;    // allocated session id
  srv: string;      // assigned game-server address
  iat: number;
  exp: number;      // <= 60s for match tickets
  ver: number;      // client build number
}
export function assertBoundary(claims: TicketClaims, expected: Audience, now: number): void {
  if (claims.aud !== expected) throw new Error('audience_mismatch');
  if (!claims.sub || !claims.exp || claims.exp <= now) throw new Error('expired_ticket');
  if (claims.exp - claims.iat > 90) throw new Error('ticket_lifetime_exceeded');
}`],
          ['yaml', `# Boundary policy consumed by regional gateways
boundaries:
  client_to_gateway:
    auth: bearer_jwt_rs256
    max_ttl_seconds: 900
    rate_limit: 120rps_per_account
  gateway_to_match_server:
    auth: ed25519_match_ticket
    max_ttl_seconds: 60
    binds: [player_id, session_id, server_addr]
  game_server_to_result_bridge:
    auth: mtls_workload_identity
    idempotency: required
  control_plane_to_region:
    auth: signed_config_bundle
    max_config_staleness_seconds: 30
    on_partition: last_valid_config_for_reads_only`],
        ],
      },
      {
        id: 'gd13-t3',
        title: '1.3 STRIDE Applied to Match Lifecycle',
        lead: 'Walk STRIDE across allocation, join, play, result submission and reset. Mapping threats to concrete lifecycle steps reveals spoofing and tampering risks that generic checklists miss, especially around idempotent result reporting.',
        h4: [
          ['Spoofing and tampering during allocation',
           'Spoofing appears when an attacker impersonates a matchmaker or a player at join: without a signed allocation ticket, a client can connect to an arbitrary game server or inject itself into a match. Tampering covers altered input packets, manipulated client build numbers and forged result payloads. Bind the ticket to the session, require the game server to attest its build and isolate each match process so that memory from one match never leaks into the next. Log every rejected ticket with the reason code for later correlation.'],
          ['Repudiation, information disclosure and denial',
           'Repudiation matters when a player disputes a ban or a lost purchase: durable, append-only match events with a request ID and server identity make outcomes auditable. Information disclosure includes leaking another player position through an over-broad state snapshot or exposing internal server addresses in error text. Denial of service targets both the login gateway and individual matches through packet floods or deliberate disconnect loops. Emit structured audit events at allocation, join, result and enforcement with tamper-evident sequence numbers.'],
          ['Elevation of privilege across services',
           'Elevation is the risk that a match server or a regional API node obtains inventory-write privileges it never needs. Enforce least-privilege workload identities so the game-server role can publish a result event to a dedicated topic but cannot call the ledger service directly. Keep the central admin control plane on a separate identity provider with hardware-backed MFA, and gate destructive operations behind dual approval. Review the STRIDE matrix whenever a new game mode or service is added.'],
        ],
        code: [
          ['sql', `-- Append-only lifecycle audit with tamper-evident chaining
CREATE TABLE match_lifecycle_audit (
  seq            bigserial PRIMARY KEY,
  match_id       uuid NOT NULL,
  step           text NOT NULL CHECK (step IN ('allocate','join','start','result','reset','enforce')),
  actor_type     text NOT NULL,
  actor_id       text NOT NULL,
  region         text NOT NULL,
  build_version  text NOT NULL,
  prev_hash      bytea NOT NULL,
  event_hash     bytea NOT NULL,
  payload        jsonb NOT NULL,
  occurred_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON match_lifecycle_audit (match_id, seq);
CREATE INDEX ON match_lifecycle_audit (actor_id, occurred_at DESC);`],
          ['go', `// STRIDE-tagged audit emission at each authoritative lifecycle step
type LifecycleStep string

const (
	StepAllocate LifecycleStep = "allocate"
	StepJoin     LifecycleStep = "join"
	StepResult   LifecycleStep = "result"
)

type AuditEvent struct {
	MatchID   string            \`json:"match_id"\`
	Step      LifecycleStep     \`json:"step"\`
	ActorID   string            \`json:"actor_id"\`
	Region    string            \`json:"region"\`
	PrevHash  [32]byte          \`json:"prev_hash"\`
	Payload   map[string]string \`json:"payload"\`
}

func (a *AuditEvent) Chain(prev [32]byte) [32]byte {
	a.PrevHash = prev
	digest := sha256.Sum256([]byte(a.MatchID + string(a.Step) + a.ActorID))
	return digest
}`],
        ],
      },
      {
        id: 'gd13-t4',
        title: '1.4 Abuse Cases: Economy, Ranking and Reputation',
        lead: 'Fraudulent behaviour is often rational within the game economy even when it breaks the rules. Write abuse cases as adversarial user stories with monetary impact, then derive invariants that make the exploit unprofitable or impossible.',
        h4: [
          ['Economy extraction and duplication',
           'Write abuse cases for currency duplication, negative-balance race conditions, item cloning through concurrent trades and minting via a refund loop. Assign each a maximum extractable value per account per day and a global circuit breaker on abnormal issuance. An exploit that grants 10,000 units to one account is an account incident; the same exploit amplified across 5,000 bot accounts in ten minutes is an economy collapse requiring a full ledger reconciliation. Model both per-account and aggregate velocity limits before launch.'],
          ['Ranking, matchmaking and reputation gaming',
           'Rank abuse includes deliberate throwing to derank, win-trading in arranged queues and boosting an account by a paid operator. Reputation systems such as reports, votes and crafting ratings are equally gameable when a single actor can vote many times. Rate-limit reports per reporter per day, weight reports by historical precision and discount bursts that arrive within one match window. Track rank transition distributions per region and flag cohorts whose win rate diverges sharply from their predicted skill band.'],
          ['Turning abuse cases into testable invariants',
           'Each abuse case must produce at least one machine-checkable invariant and one alert. Examples include total currency conserved across every transfer, inventory quantity never negative, one result accepted per player per match and no account gaining rank points faster than a physical match cadence allows. Run these invariants continuously against the production ledger with a reconciliation job, and replay them in staging against adversarial load profiles before every economy patch.'],
        ],
        code: [
          ['yaml', `# abuse-cases.yaml — structured abuse stories with measurable impact
- id: AB-001
  name: concurrent_item_transfer_duplication
  asset: inventory
  adversary: automated_ring
  max_value_per_account_day: 5000
  global_issuance_breaker: "+15% over 10m baseline"
  invariants:
    - "sum(ledger_entries) = 0 for every transfer pair"
    - "quantity_on_hand >= 0 at all serializable commits"
- id: AB-002
  name: ranked_win_trading
  asset: ranking
  adversary: boosting_ring
  detection: "reciprocal match graph + rank delta outlier"
  invariant: "rank_points_delta <= max_for_match_duration"
- id: AB-003
  name: report_bombing
  asset: reputation
  detection: "reporter_entropy > 3.0 sigma per hour"
  mitigation: "weight_by_reporter_precision"`],
          ['sql', `-- Continuous invariant check: unbalanced transfers and negative stock
SELECT a.asset_id, a.player_id, SUM(a.delta) AS balance
FROM ledger_entries a
GROUP BY a.asset_id, a.player_id
HAVING SUM(a.delta) < 0;

SELECT transfer_group, COUNT(DISTINCT direction) AS directions,
       SUM(CASE WHEN direction = 'debit' THEN -amount ELSE amount END) AS net
FROM ledger_entries
WHERE entry_type = 'transfer'
GROUP BY transfer_group
HAVING SUM(CASE WHEN direction = 'debit' THEN -amount ELSE amount END) <> 0;`],
        ],
      },
      {
        id: 'gd13-t5',
        title: '1.5 Risk Scoring and Security Acceptance Criteria',
        lead: 'Translate the threat model into release gates that engineering can actually pass: quantitative residual risk, concrete control tests and documented exceptions with expiry dates. This keeps security from becoming an unbounded veto at launch.',
        h4: [
          ['A repeatable residual-risk formula',
           'Score each threat by likelihood on a 1–5 scale, impact on a 1–5 scale and existing control coverage, then compute residual risk as likelihood times impact times uncovered fraction. Ranking manipulation of a competitive mode may score 20 while a cosmetic profile-field defacement scores 2, so remediation effort follows player harm rather than audit fashion. Re-score at each milestone because a staged rollout from 1,000 concurrent players to one million changes both exposure and adversary attention dramatically.'],
          ['Release gates tied to observable evidence',
           'Require evidence rather than sign-off opinions: fuzz results for the ingress parser, a rehearsed key-rotation run, a ledger invariant job with zero violations over 72 hours of staging load, and a DDoS scrubbing drill at 1.5 times peak expected packets per second. Set quantitative gates such as no critical finding open, no unauthenticated path to an inventory write and every security alert owned by an on-call rota. Automate the collection so a release cannot quietly skip a gate.'],
          ['Time-boxed exceptions and ownership',
           'When a control cannot ship in time, record a written exception with the residual risk score, compensating control, owner and expiry date no longer than one release cycle. A temporary lack of hardware-backed MFA on an internal admin tool might be compensated by IP allow-listing and dual approval, but must not become permanent configuration. Review the exception register in the weekly security meeting and alert on expired items through the same pipeline that carries production incidents.'],
        ],
        code: [
          ['yaml', `# release-gates.yaml — enforced by the CI security stage
gates:
  - id: SEC-01
    description: "no critical or high unmitigated findings"
    condition: "critical_open == 0 && high_open == 0"
  - id: SEC-02
    description: "ledger invariants clean over 72h staging soak"
    condition: "ledger_violations_72h == 0"
  - id: SEC-03
    description: "packet parser fuzz corpus 500k iterations"
    condition: "fuzz_iterations >= 500000 && crashes == 0"
  - id: SEC-04
    description: "edge scrubbing drill at 1.5x peak pps"
    condition: "drill_pps >= 1.5 * peak_pps && login_slo >= 99.99"
exception_policy:
  max_age_days: 30
  requires: [owner_team, compensating_control, residual_score, expiry_date]`],
          ['typescript', `// Residual risk computation used by the release gate service
export interface Threat {
  id: string;
  likelihood: number; // 1..5
  impact: number;     // 1..5
  coverage: number;   // 0..1 control effectiveness
  exceptionExpiry?: string;
}
export function residualScore(t: Threat): number {
  if (t.likelihood < 1 || t.likelihood > 5 || t.impact < 1 || t.impact > 5) {
    throw new Error('invalid_threat_scale');
  }
  return Math.round(t.likelihood * t.impact * (1 - t.coverage) * 100) / 100;
}
export function blocksRelease(threats: Threat[]): string[] {
  return threats.filter(t => residualScore(t) >= 12).map(t => t.id);
}`],
        ],
      },
    ],
  },
  {
    id: 'gd13-c2',
    title: '2 · Server Authority as the Security Boundary',
    lead: 'The authoritative dedicated server is the only component that can establish match truth. This chapter covers input-only clients, server-side action validation, protocol anti-trust, reconciliation and the determinism limits that keep rollback safe.',
    topics: [
      {
        id: 'gd13-t2-1',
        title: '2.1 Authoritative Simulation and Input-Only Clients',
        lead: 'Design the network protocol so clients transmit intent, never outcomes. Position, hit confirmation, loot grants and match result are computed inside the game-server process and broadcast as authoritative snapshots.',
        h4: [
          ['Intent messages instead of state claims',
           'An input packet carries a sequence number, a tick stamp and a compact bitmask of intent such as move vector, fire and reload; it never carries a computed hit, a new position or an inventory delta. On a 30 Hz simulation tick, a 20 Hz client input stream with redundant resends tolerates moderate packet loss without letting the client dictate state. Keep every mutation of authoritative state behind a server function that validates range, cooldown and line of sight before applying it.'],
          ['Snapshot fan-out and interest management',
           'Broadcasting full world state to 100 players in a battle-royale match multiplies bandwidth and gives clients data they should not have. Use cell-based interest management so each client receives only entities inside its relevance radius, and compress snapshots with delta encoding against the last acknowledged tick. This is both a performance control and a security control: hiding unrevealed opponents in fog of war must be enforced server-side, not by a client renderer that can be patched out.'],
          ['Server tick budget as a security property',
           'A flooded or malicious input stream that forces expensive validation can stall the simulation for everyone in the match. Cap input messages per connection per tick, bound the validation work per packet and shed duplicate sequence numbers in O(1) using a ring buffer. Measure p99 tick time against a hard budget, for example 20 ms for a 30 Hz simulation, and shed or disconnect clients that repeatedly push the server over budget.'],
        ],
        code: [
          ['rust', `// Authoritative tick loop: clients supply intent, server owns state
pub struct InputFrame {
    pub seq: u32,
    pub tick: u32,
    pub axes: i8,      // quantized intent, never a position
    pub buttons: u16,
}
pub struct PlayerState {
    pub x: f32, pub z: f32, pub hp: u16, pub last_fire_tick: u32,
}
pub fn step(s: &mut PlayerState, inp: &InputFrame, tick: u32) -> bool {
    if inp.tick != tick || inp.seq == 0 { return false; }
    let speed = 6.2; // metres per second, server constant
    s.x += (inp.axes as f32 / 127.0) * speed / 30.0;
    if (inp.buttons & 1) != 0 && tick.saturating_sub(s.last_fire_tick) >= 9 {
        s.last_fire_tick = tick;
        return true; // server authorizes the shot
    }
    false
}`],
          ['go', `// Per-connection input budget enforced before simulation
type InputLimiter struct {
	tokens   float64
	last     time.Time
	rate     float64 // packets per second
	burst    float64
	lastSeq  uint32
}
func (l *InputLimiter) Allow(now time.Time, seq uint32) bool {
	elapsed := now.Sub(l.last).Seconds()
	l.last = now
	l.tokens = min(l.burst, l.tokens+elapsed*l.rate)
	if l.tokens < 1.0 || seq == l.lastSeq { return false }
	l.tokens--
	l.lastSeq = seq
	return true
}`],
        ],
      },
      {
        id: 'gd13-t2-2',
        title: '2.2 Server-Side Validation of Actions and Cooldowns',
        lead: 'Every gameplay action is a state transition that must be legal in the server current tick. Validate cooldowns, range, ammunition, line of sight and inventory before mutating state, and emit a reason code on rejection.',
        h4: [
          ['A single gate for every state transition',
           'Route ability casts, reloads, item use and purchases through one command dispatcher that checks authentication, session state, cooldown expiry, resource cost and world geometry in a fixed order. Returning specific rejection codes such as COOLDOWN_ACTIVE or OUT_OF_RANGE makes telemetry actionable without exposing internal thresholds to the client. Never accept a client-supplied damage value or loot table index; look up the weapon definition from a versioned server data pack keyed to the match build.'],
          ['Monotonic clocks and replay-safe cooldowns',
           'Use simulation tick counters rather than wall-clock timestamps for cooldowns so that pause, lag compensation and replay verification agree on legality. Store the last accepted tick for each ability slot and reject any action whose tick is not strictly greater and whose delta is below the authored minimum. For lag compensation, bound rewind to a fixed window such as 150 ms and validate the shot against the target position at that historical tick, never against arbitrary client-chosen time.'],
          ['Rejection telemetry as a detection feed',
           'Count rejections per player per minute by reason code and feed abnormal rates into the detection pipeline. A modest number of OUT_OF_RANGE events is normal on a lossy mobile uplink, but a sustained pattern of hundreds of COOLDOWN_ACTIVE rejections plus impossible turn rates is a strong signal. Emit a bounded sample of rejected payloads for forensic review while keeping aggregate counters in Redis so validation itself cannot become a memory exhaustion vector.'],
        ],
        code: [
          ['typescript', `// Server command dispatcher: one ordered validation gate
export type RejectCode = 'COOLDOWN_ACTIVE' | 'OUT_OF_RANGE' | 'NO_AMMO' | 'NOT_ALIVE';
export interface CastCommand { playerId: string; abilityId: string; targetX: number; targetZ: number; tick: number; }
export function validateCast(cmd: CastCommand, state: PlayerState, def: AbilityDef): RejectCode | null {
  if (!state.alive) return 'NOT_ALIVE';
  const last = state.cooldownTicks[cmd.abilityId] ?? -9999;
  if (cmd.tick - last < def.cooldownTicks) return 'COOLDOWN_ACTIVE';
  if (state.ammo[cmd.abilityId] < def.ammoCost) return 'NO_AMMO';
  const dist = Math.hypot(cmd.targetX - state.x, cmd.targetZ - state.z);
  if (dist > def.maxRangeMetres) return 'OUT_OF_RANGE';
  return null;
}`],
          ['sql', `-- Rejection counters aggregated for the detection feature store
CREATE TABLE action_rejections_1m (
  window_start  timestamptz NOT NULL,
  player_id     text NOT NULL,
  match_id      uuid NOT NULL,
  reason        text NOT NULL,
  reject_count  integer NOT NULL,
  PRIMARY KEY (window_start, player_id, match_id, reason)
);
SELECT player_id, reason, SUM(reject_count) AS total
FROM action_rejections_1m
WHERE window_start > now() - interval '10 minutes'
GROUP BY player_id, reason
HAVING SUM(reject_count) > 40
ORDER BY total DESC LIMIT 100;`],
        ],
      },
      {
        id: 'gd13-t2-3',
        title: '2.3 Anti-Trust in Protocol Design',
        lead: 'A protocol that lets the client choose its own truth will eventually be broken. Structure wire formats, data packs and result messages so missing or forged fields are rejected rather than defaulted.',
        h4: [
          ['Remove client-authoritative fields entirely',
           'Audit the protobuf or flatbuffer schema for fields named damage, gold, xp, killCount or position that travel from client to server. Delete them rather than validating and ignoring them; an unused field is a future exploit when someone wires it into a new mode. Version the schema with strict unknown-field rejection on the ingress path where compatible, and keep a generated schema diff in CI so a well-meaning gameplay patch cannot reintroduce client authority.'],
          ['Canonical data packs and version binding',
           'Weapon stats, drop rates and ability costs must come from a signed server data pack whose hash is bound to the match allocation ticket. If clients cache a local copy for prediction, treat it as a hint only and recompute all authoritative values from the server pack. Include the pack hash in the match result event so downstream analytics and dispute review know exactly which ruleset produced an outcome.'],
          ['Fail-closed parsing and schema evolution',
           'Malformed frames are a cheap way to probe parser behaviour and trigger crashes. Enforce a maximum frame size, bounded array lengths and explicit enum ranges before decoding; discard any frame that fails with a reason counter rather than a process panic. When adding a new mode, extend the schema additively on the server first, deploy servers, then clients, and keep a minimum supported client build gate at allocation so old clients never negotiate a weaker rule set.'],
        ],
        code: [
          ['yaml', `# protocol-policy.yaml — schema governance for client-to-server frames
protocol:
  name: match_input_v4
  encoding: flatbuffers
  max_frame_bytes: 512
  max_repeat_fields: 1
  allowed_client_to_server:
    - input_frame
    - ack_snapshot
    - client_report
    - ping_probe
  forbidden_client_fields:
    - damage
    - position
    - inventory_delta
    - currency
    - match_result
  on_decode_error: drop_and_increment_counter
  min_client_build: 4820
  data_pack_binding: sha256_of_signed_ruleset`],
          ['rust', `// Strict frame guard before any decoder runs
pub const MAX_FRAME_BYTES: usize = 512;

pub enum FrameError { TooLarge, Empty, BadMagic }

pub fn guard_frame(buf: &[u8]) -> Result<&[u8], FrameError> {
    if buf.len() > MAX_FRAME_BYTES { return Err(FrameError::TooLarge); }
    if buf.len() < 4 { return Err(FrameError::Empty); }
    if &buf[0..4] != b"GIN4" { return Err(FrameError::BadMagic); }
    Ok(&buf[4..])
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_oversized_and_forged_frames() {
        assert!(matches!(guard_frame(&[0u8; 513]), Err(FrameError::TooLarge)));
        assert!(matches!(guard_frame(b"BAD1xxxx"), Err(FrameError::BadMagic)));
    }
}`],
        ],
      },
      {
        id: 'gd13-t2-4',
        title: '2.4 Reconciliation Without Client Trust',
        lead: 'Client prediction smooths latency but must never define truth. Reconcile predicted state against authoritative snapshots with bounded correction and log persistent divergence as a diagnostic and security signal.',
        h4: [
          ['Prediction as a rendering convenience',
           'The client may simulate its own movement locally for responsiveness, stamped with the last acknowledged input sequence. When an authoritative snapshot arrives, the client discards predictions older than the acknowledged sequence and replays unacknowledged inputs on top of the server state. Apply a smoothed correction threshold so a 2 cm drift is interpolated invisibly while a 3 metre teleport is snapped immediately; never let the client submit its predicted position as an input field.'],
          ['Measuring divergence as a telemetry channel',
           'Emit a bounded client-side metric of correction magnitude and frequency, signed with the session key and forwarded through the telemetry collector. A player whose corrections are consistently near zero across hundreds of ticks is behaving like the server model, while a client that suppresses corrections or reports wildly inconsistent acknowledgements warrants investigation. Aggregate these metrics to detect a broken build rollout, since a bad prediction formula can affect an entire region at once.'],
          ['Lag compensation with a hard rewind window',
           'Hit validation may rewind authoritative hitboxes by up to 120 ms to compensate for uplink delay, computed from a smoothed round-trip estimate that is clamped and monotone filtered. Reject rewind requests beyond the window and cap the number of historical ticks retained in the ring buffer to bound memory per match. Record the requested rewind delta in the shot event so replay verification can check whether an abnormal lag pattern coincided with impossible accuracy.'],
        ],
        code: [
          ['typescript', `// Client reconciliation against authoritative snapshots
export interface Snapshot { tick: number; ackSeq: number; x: number; z: number; }
export function reconcile(auth: Snapshot, pending: InputFrame[], predict: (p: InputFrame, x: number, z: number) => [number, number]): [number, number, number] {
  let x = auth.x, z = auth.z;
  for (const inp of pending) {
    if (inp.seq <= auth.ackSeq) continue;
    [x, z] = predict(inp, x, z);
  }
  const correction = Math.hypot(x - auth.x, z - auth.z);
  return [x, z, correction];
}`],
          ['go', `// Bounded lag-compensation rewind buffer
type History struct { ticks []WorldTick; head int; cap int }
func NewHistory(capacity int) *History { return &History{ticks: make([]WorldTick, capacity), cap: capacity} }
func (h *History) Push(t WorldTick) { h.ticks[h.head%h.cap] = t; h.head++ }
func (h *History) At(tick uint32, maxRewind uint32, now uint32) (WorldTick, bool) {
	if now > tick || now-tick > maxRewind { return WorldTick{}, false }
	idx := (int(tick) % h.cap)
	if tick+uint32(h.cap) < now { return WorldTick{}, false }
	return h.ticks[idx], true
}`],
        ],
      },
      {
        id: 'gd13-t2-5',
        title: '2.5 Determinism Boundaries and Rollback Safety',
        lead: 'Cross-platform bit-exact simulation is expensive and fragile. Decide where determinism is genuinely required, isolate nondeterministic subsystems and make rollback a bounded, explicitly tested operation.',
        h4: [
          ['Determinism only where it buys integrity',
           'Full lockstep determinism across x86, ARM and mobile GPUs rarely survives compiler and library changes, so require it only for the subsystems that need replay verification such as projectile trajectories and damage resolution. Use fixed-point arithmetic or integers in centimetres for positions, a deterministic PRNG seeded per match with per-entity sub-streams, and an explicit tick ordering for entity iteration. Keep rendering, audio and particle effects outside the deterministic core so cosmetic patches never invalidate a replay.'],
          ['Isolating the nondeterministic edges',
           'System clock reads, hash-map iteration order, floating-point transcendental functions and allocator-dependent ordering are the classic divergence sources. Replace them with tick counters, ordered vectors, lookup tables and a seeded PRNG stream per entity, then run a nightly cross-architecture replay test on representative match traces. Pin compiler flags and math library versions for the simulation target; a compiler upgrade that changes fused multiply-add behaviour is a release event, not a silent CI change.'],
          ['Rollback limits and state reset guarantees',
           'When reconciliation or a rewind check needs to roll back, bound the number of ticks to the lag-compensation window and keep a checkpoint every 30 ticks so recomputation stays under the tick budget. On match end, reset the process state from a clean template rather than reusing player-specific memory, and run a health probe before returning the Agones GameServer to Ready. A leaked inventory or stale ban flag between matches is a cross-player security defect, not merely a gameplay bug.'],
        ],
        code: [
          ['cpp', `// Fixed-point deterministic simulation helpers (1/1024 m units)
using Fixed = int64_t;
static constexpr Fixed kScale = 1024;
inline Fixed to_fixed(float v) { return static_cast<Fixed>(v * 1024.0f); }
inline Fixed mul_fixed(Fixed a, Fixed b) { return (a * b) / kScale; }

struct SeededRng {
  uint64_t state;
  explicit SeededRng(uint64_t seed) : state(seed ? seed : 1) {}
  uint32_t next() {
    state ^= state << 13; state ^= state >> 7; state ^= state << 17;
    return static_cast<uint32_t>(state >> 32);
  }
};`],
          ['yaml', `# determinism-ci.yaml — nightly cross-architecture replay check
matrix:
  arch: [amd64, arm64]
  os: [ubuntu-22.04,windows-2022]
  compiler: [gcc-12,clang-15,msvc-194]
steps:
  - fetch_replay_corpus: "s3://replays-nightly/corpus-v4.tar.zst"
  - run: "sim_replay --verify-hash --ticks 0..5400 --strict-ordering"
  - threshold:
      max_divergent_ticks: 0
      max_tick_p99_ms: 20
  - on_failure: "block_release && page:game-server-team"`],
        ],
      },
    ],
  },
  {
    id: 'gd13-c3',
    title: '3 · Client Integrity and Binary Hardening',
    lead: 'Even with an authoritative server, client integrity raises the cost of automated abuse and protects player devices. This chapter covers signing, platform attestation, binary hygiene, tamper detection and version pinning without relying on obscurity.',
    topics: [
      {
        id: 'gd13-t3-1',
        title: '3.1 Build Attestation and Code Signing',
        lead: 'Cryptographically sign every release artifact and verify the signature both at install time and in the login handshake, so altered builds cannot obtain a normal match session.',
        h4: [
          ['A reproducible signing chain',
           'Build binaries in ephemeral CI runners from tagged commits, produce a signed manifest containing the artifact hash, build number, data-pack hash and signing key ID, and store signatures in a transparency log. Keep the release signing key in a KMS or HSM with short-lived credentials; a private key copied onto a build agent undermines every downstream check. Verify the manifest at the login gateway and bind the verified build number into the session token.'],
          ['Attestation at login rather than trust in the client',
           'A client can always claim a build number, so treat the claimed version as an input to be corroborated. Send a nonce from the login gateway, have the client sign it with a platform-backed key where available and compare the resulting build hash against the signed release manifest. Reject unknown builds for ranked and economy-bearing modes while allowing a narrow, explicitly labelled training queue for development builds to reduce leakage of unreleased mechanics.'],
          ['Handling key compromise and rollback',
           'If a signing key is suspected of compromise, revoke its key ID in the central control plane and push a blocklist to all regional gateways within the 30-second config staleness budget. Maintain a minimum accepted build number so an attacker cannot replay a previously valid older binary with a known weakness. Sign the revocation bundle itself so a regional node cannot be tricked into accepting an unsigned downgrade of the blocklist.'],
        ],
        code: [
          ['yaml', `# release-manifest.yaml — produced by CI and signed with Ed25519
artifact: game-client
version: 4.2.1183
commit: 9f3c2a1d7e0b4c55
artifact_sha256: 7c1e...9a42
data_pack_sha256: 2b8f...c110
signing_key_id: rel-2026-q4
built_at: "2026-12-20T09:14:00Z"
minimum_accepted_build: 4820
blocked_key_ids: [rel-2023-q1]
signature: "MEUCIQDf..."`],
          ['bash', `# Verify the signed release manifest before publishing to CDN
cosign verify-blob \
  --key "kms://release-ed25519/rel-2026-q4" \
  --signature release-manifest.sig \
  release-manifest.yaml
sha256sum -c release-manifest.sha256
aws s3 cp release-manifest.yaml s3://game-releases/manifests/4.2.1183.yaml \
  --content-type application/yaml --cache-control "max-age=60"`],
        ],
      },
      {
        id: 'gd13-t3-2',
        title: '3.2 Mobile Store Integrity and Play Integrity / App Attest',
        lead: 'Mobile platforms provide hardware-backed installation and environment attestation. Use Play Integrity on Android and DeviceCheck or App Attest on iOS as risk signals bound to a server nonce, never as standalone gates.',
        h4: [
          ['Nonce-bound attestation flow',
           'The login service issues a single-use cryptographic nonce with a 60-second expiry, and the client passes it into the platform attestation API. The server verifies the returned token against the platform endpoint, checks the package name, signing certificate digest and app integrity verdict, then binds the nonce to the session request. Without the server-issued nonce, a recorded valid token from another device can be replayed indefinitely, which defeats the entire control.'],
          ['Interpreting verdicts as graded signals',
           'Treat MEETS_STRONG_INTEGRITY or a valid App Attest assertion as a positive signal that lowers login friction, rather than an absolute allow or deny. Emulators, sideloads and older devices without hardware support produce weaker verdicts for legitimate reasons, especially across emerging markets. Route weak verdicts to step-up verification, tighter velocity limits and ranked-mode restrictions while measuring the false-positive rate by device model and country before tightening any threshold.'],
          ['Availability coupling to platform APIs',
           'Platform verification endpoints are an external dependency on the critical login path, so cache successful verdicts per installation ID with a bounded TTL such as 24 hours and define a fail-open or degraded mode when the platform API is unreachable. Degraded mode should raise risk scores and reduce high-value privileges instead of blocking all logins, preserving the 99.99% login availability objective while keeping anti-abuse controls active during an upstream outage.'],
        ],
        code: [
          ['typescript', `// Android Play Integrity verdict verification bound to a server nonce
export async function verifyIntegrity(token: string, nonce: string, pkg: string): Promise<number> {
  const body = new URLSearchParams({ integrityToken: token, requestTime: String(Date.now()) });
  const res = await fetch(PLAY_INTEGRITY_URL, { method: 'POST', body });
  if (!res.ok) throw new Error('integrity_api_unavailable');
  const v = await res.json() as { tokenResponse: { parseError: number; appIntegrity: any; deviceIntegrity: { deviceRecognitionVerdict: string[] } } };
  if (v.tokenResponse.parseError !== 0) return 0.85;
  if (v.tokenResponse.appIntegrity.packageName !== pkg) return 0.95;
  return v.tokenResponse.deviceIntegrity.deviceRecognitionVerdict.includes('MEETS_STRONG_INTEGRITY') ? 0.05 : 0.4;
}`],
          ['yaml', `# Attestation policy by platform and action
attestation:
  nonce_ttl_seconds: 60
  verdict_cache_ttl_hours: 24
  upstream_timeout_ms: 800
  upstream_failure_action: degrade_risk_score_plus_0.25
  actions:
    login: { require_strong: false, min_score: 0.0 }
    ranked_match: { require_strong: false, min_score: 0.35 }
    purchase: { require_strong: false, min_score: 0.45 }
    high_value_transfer: { require_strong: true }`],
        ],
      },
      {
        id: 'gd13-t3-3',
        title: '3.3 Binary Hardening and Symbol Hygiene',
        lead: 'Hardening raises the engineering cost of client instrumentation and limits crash information leakage. Apply compiler and linker protections while keeping enough integrity telemetry to debug production faults.',
        h4: [
          ['Compiler and linker baseline',
           'Enable PIE, stack canaries, RELRO with immediate binding, control-flow integrity where the toolchain supports it and LTO for the native simulation and networking modules. Strip export tables of internal symbol names in release builds and map crash addresses through a private symbol server rather than shipping debug symbols in the artifact. Keep a separate unstripped build in restricted storage keyed by the exact artifact hash so incident responders can symbolicate a production crash without exposing internals.'],
          ['Protecting in-memory secrets and integrity checks',
           'Avoid embedding long-lived API keys or symmetric secrets in the client binary; any shipped secret is public. Short-lived session tokens should live in OS-protected storage, with memory pages locked where supported and wiped on logout, though OS paging and process inspection remain outside the client control. Periodic integrity self-checks of critical code sections can detect crude on-disk patching, but their result is a low-trust signal that must be corroborated server-side by behaviour and attestation.'],
          ['Crash telemetry without leaking exploit detail',
           'Crash dumps often contain stacks, memory fragments and player tokens, so scrub credentials before upload and restrict access to a small debugging group. Use minidumps with address-space layout randomization enabled and sample crash collection so a crash-storm during an attack does not saturate the ingestion pipeline. Track crash-rate deltas per build and region; a sudden spike on one build number may indicate a failed client update or an active exploitation attempt.'],
        ],
        code: [
          ['bash', `# CMake release hardening flags for native client modules
cmake -S . -B build-release -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_CXX_FLAGS="-fPIC -fstack-protector-strong -D_FORTIFY_SOURCE=3 -flto" \
  -DCMAKE_EXE_LINKER_FLAGS="-Wl,-z,relro,-z,now -Wl,-z,noexecstack -pie" \
  -DCMAKE_INTERPROCEDURAL_OPTIMIZATION=ON
cmake --build build-release --parallel 8
strip --strip-unneeded build-release/bin/game-client
objdump -p build-release/bin/game-client | grep -E 'RELRO|NX|CANARY'`],
          ['yaml', `# crash-upload-policy.yaml
crash_upload:
  minidump_only: true
  redact_fields: [authorization, session_token, refresh_token, payment_token]
  sample_rate_per_build: 0.10
  spike_sample_rate: 1.00
  spike_condition: "crash_rate_5m > 3 * crash_rate_1d"
  symbol_server: "s3://private-symbols/builds/"
  access_role: "role://sre-crash-investigator"
  retention_days: 90`],
        ],
      },
      {
        id: 'gd13-t3-4',
        title: '3.4 Asset and Config Tamper Detection',
        lead: 'Clients cache cosmetics, maps and feature flags locally. Verify each bundle against a signed manifest before use, and make server-side entitlement the final authority for any asset that affects gameplay.',
        h4: [
          ['Signed content bundles and Merkle checks',
           'Publish asset bundles with a signed manifest listing per-file SHA-256 digests and a total bundle root, stored separately from the bundle itself on the CDN. The client verifies the manifest signature using an embedded public key and checks each file digest before mounting it, removing any partial download whose hash fails. Pin the root key in the binary and support key rotation through a signed key-set document so a single leaked bundle key can be retired without forcing all clients to upgrade.'],
          ['Client config is never a security decision',
           'Remote configuration such as feature flags, matchmaking tuning and anti-cheat thresholds is convenient for live operations, but a config value must never authorize a reward, disable validation or raise a rate limit. Sign config bundles with the same release key chain, enforce a maximum staleness and keep security-sensitive policy in the central control plane. Log the config version in every session and telemetry event so an incident can be correlated with a specific rollout.'],
          ['Detecting tampering without punishing false positives',
           'A failed local hash check can come from a corrupted download or an unstable mobile connection as easily as from tampering. Retry the download from an alternate CDN edge twice, then report the failure with the expected and observed bundle root to the telemetry service. Escalate to enforcement only when tamper reports coincide with server-side behavioural signals, keeping storage and bandwidth overhead bounded by reporting one aggregated digest per session.'],
        ],
        code: [
          ['yaml', `# signed asset manifest served alongside bundles
bundle_id: cosmetics-s4-v12
root_sha256: 4a90...e2c1
key_id: asset-2026-q4
files:
  - path: skins/common.pak
    sha256: 11ab...77cc
    size_bytes: 18432000
  - path: maps/season4.pak
    sha256: 98de...02f1
    size_bytes: 41267200
signature_algorithm: Ed25519
signature: "MEUCIQDO..."`],
          ['rust', `// Verify bundle files against a signed manifest root
use sha2::{Digest, Sha256};
pub fn digest_file(bytes: &[u8]) -> [u8; 32] {
    let mut h = Sha256::new();
    h.update(bytes);
    h.finalize().into()
}
pub fn verify_entries(entries: &[(&str, [u8; 32])], loaded: &[u8]) -> Result<(), &'static str> {
    let mut root = Sha256::new();
    for (name, expected) in entries {
        if digest_file(loaded) != *expected { return Err("bundle_digest_mismatch"); }
        root.update(name.as_bytes());
        root.update(expected);
    }
    let _computed_root: [u8; 32] = root.finalize().into();
    Ok(())
}`],
        ],
      },
      {
        id: 'gd13-t3-5',
        title: '3.5 Client Update Channels and Version Pinning',
        lead: 'A mixed fleet of client builds creates protocol skew and lets old, vulnerable versions linger. Pin minimum builds at the gateway, stage rollout by region and keep active matches unaffected by deployments.',
        h4: [
          ['Staged rollout with compatibility gates',
           'Release through canary, regional ring and global rings, watching crash rate, login failure, rejection counters and telemetry divergence at each step. Keep server fleets version-compatible for at least two client minor versions so a player mid-match is never forcibly disconnected by a deployment. On the next login after a hard compatibility cutoff, return a structured update-required response with the minimum build and download URL rather than a generic authentication error.'],
          ['Session tokens bound to the client build',
           'Embed the attested build number and data-pack hash as claims in the access token and check them at regional gateways and match allocation. A token stolen from an outdated or altered client cannot be swapped onto a newer, more privileged client to bypass a version gate. When a critical client flaw is found, raise the minimum build in the signed control-plane config and let the 30-second propagation budget retire vulnerable sessions quickly.'],
          ['Forced upgrade without self-inflicted outage',
           'Emergency cutoffs should be targeted: block the vulnerable build from ranked queues, economy transfers and high-value purchases first, then from all matches once adoption of the fixed build passes a threshold such as 85% of concurrent players. Monitor concurrent-session counts by build in real time so the cutoff does not strand a large cohort in progress. Publish an explicit end-of-life date for older builds and automate the removal of their compatibility shims.'],
        ],
        code: [
          ['typescript', `// Version gate evaluated at login and match allocation
export interface VersionPolicy { minRanked: number; minAll: number; blocked: Set<number>; }
export function checkClientBuild(build: number, mode: string, policy: VersionPolicy): 'ok' | 'update_required' | 'blocked' {
  if (policy.blocked.has(build)) return 'blocked';
  if (build < policy.minAll) return 'update_required';
  if (mode === 'ranked' && build < policy.minRanked) return 'update_required';
  return 'ok';
}
export function adoptionRate(active: { build: number }[], target: number): number {
  if (!active.length) return 0;
  return active.filter(p => p.build >= target).length / active.length;
}`],
          ['yaml', `# Rollout rings and emergency cutoff policy
rollout:
  rings: [canary_1pct, apac_10pct, eu_25pct, global_100pct]
  promote_when:
    login_error_rate_delta: "< 0.1pp"
    crash_rate_delta: "< 0.2pp"
    tick_p99_ms: "< 20"
  compatibility_window_client_versions: 2
emergency_cutoff:
  ranked_min_build: 4820
  global_min_build: 4815
  require_adoption_for_global_cutoff: 0.85
  config_propagation_budget_seconds: 30`],
        ],
      },
    ],
  },
  {
    id: 'gd13-c4',
    title: '4 · Anti-Cheat Telemetry and Signals',
    lead: 'Detection quality is bounded by signal quality. This chapter defines the event schema, input-timing statistics, economy and network signals, and the integrity of the telemetry transport itself.',
    topics: [
      {
        id: 'gd13-t4-1',
        title: '4.1 Telemetry Taxonomy and Event Schema',
        lead: 'Standardise security-relevant events across game servers, gateways and backend services with stable field names, explicit units and a common identity so correlation actually works.',
        h4: [
          ['A common event envelope across fleets',
           'Every producer emits the same envelope: event name, schema version, event time from a synchronised monotonic clock, player ID, session ID, match ID, region, server build and data-pack hash. Use protobuf for wire efficiency on match servers and land the events in Kafka topics partitioned by player ID so all signals for one account preserve order. Avoid free-form string payloads for numeric measurements; typed fields make downstream PromQL and SQL checks reliable.'],
          ['Separating behavioral, economic and integrity events',
           'Behavioral events describe actions such as shot fired, damage dealt, movement sample and input rejection. Economic events record balance changes, mint, transfer and purchase with a ledger entry ID. Integrity events cover attestation verdicts, build mismatches, bundle hash failures and disconnect reasons. Keeping the three streams distinct makes retention and access control practical: raw movement samples may be retained for days, while ledger-linked evidence must be preserved for the life of an appeal.'],
          ['Cardinality discipline and ingestion budgets',
           'At one million concurrent players producing even ten events per second, the pipeline faces roughly ten million events per second at peak, so avoid high-cardinality labels such as raw IP or full payload in metric names. Emit aggregates for dashboards and detailed records only for sampled or risk-flagged sessions. Set per-server ingestion backpressure and drop non-security telemetry first, never enforcement or ledger events, when Kafka lag exceeds an agreed threshold.'],
        ],
        code: [
          ['yaml', `# telemetry-event.yaml — canonical envelope
event_envelope:
  schema_version: 4
  required_fields: [event_name, occurred_at_ms, player_id, session_id, region, build_version]
  optional_fields: [match_id, server_id, data_pack_sha256, ledger_entry_id, reason_code]
  time_source: "clock_gettime(CLOCK_MONOTONIC_RAW) synced via PTP/NTP"
  transport: "protobuf over mTLS to regional Kafka bridge"
  partition_key: player_id
topics:
  - match.behavior.v4      { retention_days: 14,  compact: false }
  - economy.ledger.v4      { retention_days: 3650, compact: true }
  - client.integrity.v4    { retention_days: 180, compact: false }
  - enforcement.decision.v4 { retention_days: 3650, compact: false }`],
          ['sql', `-- Query joining behavioral and integrity signals for one match
SELECT b.player_id,
       count(*) FILTER (WHERE b.event_name = 'shot_fired') AS shots,
       count(*) FILTER (WHERE b.event_name = 'action_rejected') AS rejections,
       max(i.risk_score) AS max_integrity_risk
FROM match_behavior_v4 b
LEFT JOIN client_integrity_v4 i
  ON i.player_id = b.player_id AND i.session_id = b.session_id
WHERE b.match_id = $1
GROUP BY b.player_id
ORDER BY rejections DESC;`],
        ],
      },
      {
        id: 'gd13-t4-2',
        title: '4.2 Input Timing and Statistical Signals',
        lead: 'Human input has bounded reaction times, variance and motor continuity. Compute server-side timing features from accepted input frames to flag automation without storing an invasive recording of every keystroke.',
        h4: [
          ['Reaction-time distributions and jitter',
           'Measure the interval between a server-emitted visual event and the first accepted input addressing it, across hundreds of events per match. Human responses cluster with a lower bound near 100 ms and substantial variance, while scripted automation produces a tight distribution with suspiciously low jitter. Compare against per-weapon and per-mode baselines because network latency shifts the absolute value; use the spread and the lower-tail count rather than a single global threshold.'],
          ['Aim path continuity and snap detection',
           'From authoritative aim updates, derive angular velocity, acceleration and the number of discrete direction changes per second. Legitimate flick shots exist, so score the joint probability of an instantaneous direction change combined with a hit on a distant target and a history of similar events. Compute features over fixed tick windows to keep the computation O(1) per input, and store only the derived features and a short hash of the window rather than full raw traces for every player.'],
          ['Calibration against network conditions',
           'Packet loss and jitter distort timing features, especially on mobile networks, which is why correlation with the network-quality signal is mandatory before scoring. Maintain per-region feature baselines and require a minimum sample count, for example 200 eligible events, before emitting a high-confidence signal. Test every threshold against a labelled cohort of volunteer players across device tiers to quantify false positives before enabling automated enforcement.'],
        ],
        code: [
          ['rust', `// Online Welford statistics for reaction-time features
pub struct RunningStats { n: u64, mean: f64, m2: f64 }
impl RunningStats {
    pub fn push(&mut self, x: f64) {
        self.n += 1;
        let d = x - self.mean;
        self.mean += d / self.n as f64;
        self.m2 += d * (x - self.mean);
    }
    pub fn stddev(&self) -> f64 {
        if self.n < 2 { return 0.0; }
        (self.m2 / (self.n - 1) as f64).sqrt()
    }
    pub fn sub_120ms_count(&self, samples: &[u64]) -> usize {
        samples.iter().filter(|&&ms| ms < 120).count()
    }
}`],
          ['yaml', `# Feature thresholds are per-mode and require a minimum sample size
features:
  reaction_time_ms:
    min_samples: 200
    baseline_source: "volunteer_cohort_by_region_30d"
    flag_when: "sub_120ms_fraction > 0.15 AND stddev_ms < 18"
  aim_angular_velocity:
    window_ticks: 15
    flag_when: "snap_count_per_100_shots > p99.9_baseline * 2"
  calibration:
    require_network_quality: true
    max_loss_pct: 4.0
    shadow_mode_days: 14`],
        ],
      },
      {
        id: 'gd13-t4-3',
        title: '4.3 Economy and Progression Anomaly Features',
        lead: 'Currency and item flows reveal automation and exploits more reliably than aim statistics. Build velocity, graph and balance-distribution features from the ledger itself.',
        h4: [
          ['Velocity and burst features from ledger events',
           'Compute per-account mint, burn, trade and marketplace listing rates over 1-minute, 1-hour and 24-hour windows. A legitimate whale can spend heavily, but a bot ring typically shows near-identical inter-event intervals, a narrow set of counterparties and synchronized bursts across many accounts. Track the entropy of trade counterparties and the Gini coefficient of item flow per cohort to detect concentration that a per-account threshold would miss.'],
          ['Graph features for mule networks',
           'Represent transfers as a directed graph weighted by value and recipient overlap, then flag dense components, short chains that converge on a single cash-out account and cycles that return an item to its origin. Run lightweight graph features incrementally in a streaming job and schedule deeper periodic community detection on the last 24 hours of edges. Freeze only the suspicious outbound leg first so a false positive does not wipe out a legitimate player inventory.'],
          ['Progression cadence and session morphology',
           'Cross-check XP gained against maximum possible earnings in the elapsed match time, and compare session length, queue wait and disconnect patterns against the regional cohort. Accounts that earn the theoretical maximum every match for weeks while never varying equipment or route are candidates for review. Keep these features advisory: a highly skilled player can legitimately sit near the ceiling, so require corroboration from economy or integrity signals before enforcement.'],
        ],
        code: [
          ['sql', `-- 24h economy velocity and counterparty concentration features
WITH per_player AS (
  SELECT payer_id AS player_id, counterparty_id, SUM(amount) AS vol, COUNT(*) AS n
  FROM economy_transfer_v4
  WHERE occurred_at > now() - interval '24 hours'
  GROUP BY payer_id, counterparty_id
)
SELECT player_id,
       SUM(vol) AS total_volume,
       COUNT(*) AS distinct_counterparties,
       MAX(vol) / NULLIF(SUM(vol), 0) AS top_counterparty_share,
       SUM(n) AS transfer_count
FROM per_player
GROUP BY player_id
HAVING SUM(vol) > 250000 AND MAX(vol) / NULLIF(SUM(vol), 0) > 0.85;`],
          ['typescript', `// Inter-event interval regularity score for automated economy traffic
export function intervalRegularity(epochMs: number[]): number {
  if (epochMs.length < 8) return 0;
  const gaps: number[] = [];
  for (let i = 1; i < epochMs.length; i++) gaps.push(epochMs[i] - epochMs[i - 1]);
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  if (mean <= 0) return 0;
  const variance = gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length;
  return 1 - Math.min(1, Math.sqrt(variance) / mean); // 1.0 = perfectly periodic
}`],
        ],
      },
      {
        id: 'gd13-t4-4',
        title: '4.4 Network Path Telemetry and Latency Truthfulness',
        lead: 'Network measurements ground timing features and expose proxy or relay abuse. Collect server-observed RTT, jitter and connection path features rather than trusting client-reported ping.',
        h4: [
          ['Server-measured latency and loss',
           'Measure round-trip time from the sequence acknowledgements on the authoritative input stream and maintain an exponentially weighted moving average plus a p95 over 30-second windows. Compare the server-observed RTT with the client-advertised ping in its telemetry payload; a persistent gap beyond a tolerance such as 40 ms indicates a manipulated client metric or an intervening proxy. Use only server-measured values in detection features and in matchmaking latency gates.'],
          ['Connection identity and route stability',
           'Record the observed source IP prefix, ASN, country estimate and handshake RTT at the edge, recognising that mobile carriers change NAT addresses mid-session. Legitimate connection migration produces a bounded change in RTT and a plausible ASN transition, whereas rapid switching across unrelated ASNs or exit-node prefixes every few minutes is a relay signal. Hash IP addresses with a rotating daily salt before long-term storage to support privacy goals while preserving short-window correlation.'],
          ['Using network features to avoid false bans',
           'High jitter and loss inflate reaction-time measurements and cause missed input acknowledgements that look like abnormal behavior. Tag every scoring window with its network-quality class and suppress high-severity behavioral rules when loss exceeds 4% or jitter exceeds 60 ms for a sustained interval. This single guard prevents the largest class of false positives on congested mobile networks and keeps enforcement credible in emerging regions.'],
        ],
        code: [
          ['go', `// EWMA RTT and jitter from server-side input acknowledgements
type LinkStats struct {
	RttEwmaMs float64
	JitterMs  float64
	LossPct   float64
	seed      bool
}
func (s *LinkStats) Observe(sampleMs float64, lost bool) {
	if !s.seed { s.RttEwmaMs = sampleMs; s.seed = true }
	delta := sampleMs - s.RttEwmaMs
	s.RttEwmaMs += 0.125 * delta
	s.JitterMs += 0.125 * (abs(delta) - s.JitterMs)
	if lost { s.LossPct = s.LossPct*0.95 + 5 } else { s.LossPct *= 0.95 }
}
func (s *LinkStats) QualityClass() string {
	if s.LossPct > 4.0 || s.JitterMs > 60 { return "degraded" }
	return "healthy"
}`],
          ['yaml', `# Correlation guards applied before behavioral scoring
network_guards:
  degraded_loss_pct: 4.0
  degraded_jitter_ms: 60.0
  min_degraded_interval_seconds: 20
  advertised_vs_observed_rtt_tolerance_ms: 40
  suppress_high_severity_rules_when_degraded: true
  ip_hash: "HMAC-SHA256(ip, daily_salt)"
  daily_salt_rotation: "00:00 UTC"`],
        ],
      },
      {
        id: 'gd13-t4-5',
        title: '4.5 Telemetry Transport, Sampling and Integrity',
        lead: 'Telemetry that can be dropped, delayed or forged is worse than no telemetry. Authenticate producers, bound local buffers, prioritise security events and sign evidence that may later support an appeal.',
        h4: [
          ['Authenticated producers and bounded buffers',
           'Match servers and gateways authenticate to the regional telemetry bridge with mTLS workload identity, and each event carries a monotonic producer sequence number so gaps are measurable. Buffer events in a bounded ring queue on the game server; when the bridge is unavailable, evict cosmetic diagnostics first and preserve integrity and enforcement events up to a fixed cap. Alert on producer sequence gaps rather than only on broker lag, because a silently dropped event stream produces confident but wrong decisions.'],
          ['Sampling without destroying evidence',
           'Full-rate behavioral telemetry at peak concurrency is expensive, so sample routine movement features at a low rate while keeping 100% of rejections, integrity failures, purchases and any session whose risk score exceeds a review threshold. Record the sampling rate in each aggregate so downstream statistical models do not mistake a sampling change for a player behavior change. Increase sampling automatically for cohorts under investigation and for replay-verified tournaments.'],
          ['Tamper-evident evidence for appeals',
           'Hash-chain the enforcement-relevant feature windows per player and sign the batch digest with a key held in the KMS, storing the signature alongside the decision record. This lets an appeals reviewer confirm that the evidence used to ban an account was produced by an authentic server and not altered after the fact. Retain raw replay references for the duration of the appeal window, and purge expired raw samples on schedule to honour data-minimisation commitments.'],
        ],
        code: [
          ['yaml', `# Telemetry producer priorities and backpressure policy
producer:
  mtls_identity: "spiffe://game/prod/match-server"
  ring_buffer_capacity: 8192
  flush_interval_ms: 250
  backpressure_order_evict: [cosmetic, movement_sample, feature_aggregate, integrity, enforcement]
  sequence_gap_alert_threshold: 3
sampling:
  default_behavior_rate: 0.05
  risk_score_above: 0.6  -> 1.0
  tournament_matches: 1.0
  include_sampling_rate_in_aggregates: true`],
          ['typescript', `// Hash-chained evidence batch signed before enforcement action
import { createHash } from 'crypto';
export interface EvidenceRecord { playerId: string; featureHash: string; prevHash: string; batchHash: string; }
export function chainEvidence(records: EvidenceRecord[], prev: string): string {
  let cursor = prev;
  for (const r of records) {
    r.prevHash = cursor;
    cursor = createHash('sha256')
      .update(cursor + '|' + r.playerId + '|' + r.featureHash)
      .digest('hex');
  }
  return cursor;
}`],
        ],
      },
    ],
  },
  {
    id: 'gd13-c5',
    title: '5 · Detection Pipelines and False Positives',
    lead: 'A detector is a product with a false-positive cost, not a model in isolation. This chapter covers streaming feature computation, calibrated thresholds, label hygiene, shadow-mode evaluation and evidence packaging for reviewers.',
    topics: [
      {
        id: 'gd13-t5-1',
        title: '5.1 Streaming Feature Store and Rule Engines',
        lead: 'Combine deterministic invariant checks with stateful streaming features so obvious violations are caught immediately and subtle patterns accumulate over multiple matches.',
        h4: [
          ['Hot path versus feature path',
           'Split detection into a hot path that runs inside the game server for hard invariant violations such as impossible speed or cooldown breaches, and a streaming feature path that aggregates events in Flink or a materialised Redis store over 1-minute to 7-day windows. The hot path can apply a temporary match-level restriction within one tick, while the streaming path produces risk scores and enforcement recommendations. Keeping them separate ensures a feature-store outage never disables basic server validation.'],
          ['Deterministic rules before statistical models',
           'Start with explicit rules for unambiguous violations: currency conservation failures, duplicate result submissions, actions rejected thousands of times in one minute and attestation failures with corroborating behavioral signals. Rules are auditable by appeals staff and cheap to run, so they handle the high-confidence tail while models address the ambiguous middle. Express each rule with a stable rule ID, a version and a documented false-positive rate measured on the most recent labelled cohort.'],
          ['Feature freshness and point-in-time correctness',
           'Training data must be assembled with point-in-time joins so a model never sees a feature computed from events after the decision timestamp, a classic source of offline accuracy that collapses in production. Attach a feature-timestamp and watermark to every scored record and fail closed to a conservative score when the feature store is stale beyond 60 seconds. Monitor feature distributions for drift after every gameplay patch, since a weapon rebalance changes the meaning of yesterday’s thresholds.'],
        ],
        code: [
          ['yaml', `# Detection rule definition with explicit evaluation windows
rules:
  - id: R-HARD-004
    tier: hot_path
    description: "server-side impossible displacement"
    window: "1 tick"
    condition: "displacement_m > max_speed_mps / 30 * 2.5"
    action: clamp_and_log
  - id: R-STREAM-012
    tier: streaming
    description: "coordinated rejection spike with weak attestation"
    window: "10m"
    condition: "rejections > 120 AND integrity_risk > 0.6 AND network_quality == healthy"
    action: queue_for_review
  - id: R-ECON-021
    tier: streaming
    description: "single counterparty concentration in transfer graph"
    window: "24h"
    condition: "top_counterparty_share > 0.85 AND total_volume > 250000"
    action: freeze_outbound_and_review`],
          ['sql', `-- Point-in-time feature assembly for a labelled training cohort
SELECT l.player_id, l.label,
       f.rejections_10m, f.attestation_risk, f.mean_rtt_ms,
       f.counterparty_entropy_24h
FROM enforcement_labels l
JOIN LATERAL (
  SELECT * FROM player_features_1m pf
  WHERE pf.player_id = l.player_id
    AND pf.window_start <= l.label_time
  ORDER BY pf.window_start DESC LIMIT 1
) f ON true
WHERE l.label_time > now() - interval '90 days';`],
        ],
      },
      {
        id: 'gd13-t5-2',
        title: '5.2 Statistical Baselines and Threshold Calibration',
        lead: 'Thresholds are a budget allocation decision: choose them from an explicit false-positive target and review capacity rather than by eyeballing a histogram.',
        h4: [
          ['Calibrating to a false-positive budget',
           'Decide the maximum acceptable false-ban rate, for example one in 10,000 enforcement actions or 0.01%, and derive the score cutoff from a held-out labelled cohort that reflects regional device and network diversity. Compute precision, recall and the false-positive rate per region and device tier; a threshold that is safe on wired European broadband may wrongly flag 1% of players on congested mobile networks in South Asia. Publish the calibration date and cohort size with every rule version.'],
          ['Distribution shift after content updates',
           'A new map, weapon or matchmaking rule changes the underlying behavior distributions overnight. Freeze automated cutoffs for 48 hours after a major gameplay patch, run the detector in shadow mode, and compare feature quantiles against the prior release. Alert when a feature’s p99 moves by more than 25% or when the daily positive rate doubles without a corresponding enforcement campaign, then recalibrate before re-enabling automatic actions.'],
          ['Combining weak signals without overfitting',
           'Independent weak signals can be combined with a conservative Bayesian or logistic score, but only after checking conditional dependence; two aim features derived from the same input stream are not independent evidence. Cap the contribution of any single feature family, require at least two distinct families such as input timing plus economy or integrity, and keep a human review tier for the ambiguous score band between the auto-block cutoff and the auto-clear cutoff.'],
        ],
        code: [
          ['typescript', `// Precision/recall sweep to pick a threshold under a false-positive budget
export interface EvalRow { score: number; positive: boolean; }
export function calibrate(rows: EvalRow[], maxFpr: number) {
  const pos = rows.filter(r => r.positive).length;
  const neg = rows.length - pos;
  let best = { threshold: 1, recall: 0, fpr: 0 };
  for (const threshold of Array.from({ length: 101 }, (_, i) => i / 100)) {
    const tp = rows.filter(r => r.score >= threshold && r.positive).length;
    const fp = rows.filter(r => r.score >= threshold && !r.positive).length;
    const fpr = fp / Math.max(1, neg);
    if (fpr <= maxFpr && tp / Math.max(1, pos) > best.recall) {
      best = { threshold, recall: tp / Math.max(1, pos), fpr };
    }
  }
  return best;
}`],
          ['promql', `# Alert on feature distribution drift after a gameplay release
(
  histogram_quantile(0.99,
    sum by (le, region) (rate(game_reaction_time_ms_bucket{job="match-server"}[10m]))
  )
  /
  histogram_quantile(0.99,
    sum by (le, region) (rate(game_reaction_time_ms_bucket{job="match-server"}[7d] offset 1d))
  )
) > 1.25`],
        ],
      },
      {
        id: 'gd13-t5-3',
        title: '5.3 Supervised Models and Label Hygiene',
        lead: 'Models trained on noisy enforcement labels inherit yesterday’s biases at scale. Build a label pipeline grounded in confirmed evidence, audit class balance and keep a challenger model in shadow mode.',
        h4: [
          ['Positive labels that are actually verified',
           'Use confirmed replay violations, signed cheat-tool detections with corroborating behavior and adjudicated ban appeals as positive labels; never use a raw automated ban as ground truth, which creates a feedback loop that amplifies early mistakes. Negative labels should include high-skill legitimate players and degraded-network sessions, not just random accounts, so the model learns the hard boundary. Record label provenance and confidence so ambiguous cases are excluded from training.'],
          ['Temporal splits and leakage prevention',
           'Split training and validation by time and by account, never randomly across rows from the same session or match, since adjacent events are nearly identical and inflate validation scores. Evaluate on a forward-in-time window that includes a gameplay patch and a holiday traffic surge to test robustness. Track recall at the fixed false-positive budget rather than area under the curve, because the operating point is what players experience.'],
          ['Shadow deployment and rollback',
           'Deploy a challenger model in shadow mode for at least two weeks, logging its decisions alongside the champion without affecting players, and compare disagreement cohorts manually. Promote only when recall improves at equal or lower false-positive rate across every region with sufficient traffic. Version the model artifact, feature schema and training data snapshot together, and keep the previous model ready for immediate rollback if the positive rate spikes after promotion.'],
        ],
        code: [
          ['yaml', `# Model registry entry with provenance and promotion gates
model:
  name: behavior-risk-v7
  algorithm: gradient_boosted_trees
  feature_schema: v4.3
  training_window: "2026-06-01..2026-11-30"
  label_sources: [replay_confirmed, appeal_upheld, manual_review]
  excluded_labels: [unconfirmed_auto_ban]
  split: "temporal_30d_holdout_by_account"
  promotion_gates:
    shadow_days: 14
    fpr_max: 0.0001
    recall_delta_min: 0.02
    per_region_fpr_parity: true
  rollback_to: behavior-risk-v6`],
          ['sql', `-- Build a verified-label dataset with provenance filtering
CREATE MATERIALIZED VIEW ml_verified_labels AS
SELECT d.player_id, d.decided_at, d.risk_score,
       CASE WHEN e.verdict IN ('upheld','replay_confirmed') THEN 1 ELSE 0 END AS label,
       e.verdict
FROM enforcement_decisions d
JOIN appeal_verdicts e ON e.decision_id = d.decision_id
WHERE e.verdict IN ('upheld','replay_confirmed','overturned');
CREATE UNIQUE INDEX ON ml_verified_labels (player_id, decided_at);`],
        ],
      },
      {
        id: 'gd13-t5-4',
        title: '5.4 False-Positive Budgets and Shadow Mode',
        lead: 'False bans damage player trust more than undetected cheating damages a single match. Operationalise an explicit error budget, shadow-mode rollouts and automatic rollback triggers.',
        h4: [
          ['An error budget shared with support',
           'Set a quarterly false-positive budget as a count and a rate, for example at most 0.01% of bans overturned on appeal, and allocate it per rule and per region. When a rule consumes more than half its budget in a week, automatically demote it to review-only and alert the detection owner. Track support ticket volume and appeal overturn rate as first-class production metrics alongside detection recall, because they are the closest proxy for player-perceived fairness.'],
          ['Shadow mode before any automated enforcement',
           'Every new rule or model runs in shadow mode for at least 14 days, writing proposed decisions to the decision ledger without applying restrictions. Compare the proposed cohort against confirmed cases and against a manual sample of flagged accounts stratified by region and device. Promote only when the measured overturn rate is within budget and reviewers agree with the evidence packaging; keep the shadow decision log for later audit.'],
          ['Automatic kill switches and graceful degradation',
           'Expose a signed control-plane kill switch per rule that propagates to all scoring services within the 30-second config budget, plus automatic suspension when appeal overturns exceed a threshold in a rolling hour. When a detector is disabled, fall back to conservative deterministic rules rather than opening the floodgates, and preserve all events so the incident can be reconstructed. Rehearse the kill switch quarterly as part of game-day drills.'],
        ],
        code: [
          ['yaml', `# Detection error budget and automatic demotion policy
error_budget:
  quarterly_max_overturn_rate: 0.0001
  weekly_alert_at_fraction: 0.5
  automatic_demote_at_fraction: 1.0
  demote_action: "review_only"
  min_shadow_days: 14
  auto_suspend:
    condition: "overturned_1h >= 5 AND overturn_rate_1h > 0.02"
    action: "disable_rule_and_page_detection_oncall"
kill_switch:
  source: "signed_control_plane_config"
  propagation_budget_seconds: 30
  fallback: "deterministic_invariants_only"`],
          ['promql', `# Page when appeal overturns approach the detector error budget
(
  sum(increase(appeal_overturned_total{rule!=""}[1h]))
  /
  clamp_min(sum(increase(enforcement_ban_total{rule!=""}[1h])), 1)
) > 0.0001`],
        ],
      },
      {
        id: 'gd13-t5-5',
        title: '5.5 Explainability and Case Construction',
        lead: 'An enforcement action without an explainable evidence package cannot survive an appeal or a regulatory inquiry. Build reviewer-facing cases from the same artifacts the detector used.',
        h4: [
          ['Top-contributing features and human-readable facts',
           'Store the feature vector, rule versions and top contributing factors with every decision so a reviewer can see why an account was flagged without exposing detection thresholds to players. Translate numeric features into concrete facts such as 47 rejected shots over 10 minutes on a healthy 32 ms link, paired with a weak attestation verdict. Avoid telling the accused which specific threshold tripped, since publishing exact cutoffs enables adaptation.'],
          ['Bundling replay and ledger references',
           'Attach the match IDs, tick ranges and replay object keys for the highest-scoring matches plus links to relevant ledger entry IDs. Reviewers should be able to open a replay at the exact tick of the suspicious event and verify the authoritative state rather than trusting a score. Cap the bundle to the five most informative matches to keep review time under a few minutes per case, and record the reviewer’s decision and rationale in the same append-only decision store.'],
          ['Consistency across reviewers and jurisdictions',
           'Use a calibrated review rubric with a clear escalation tier for ambiguous cases, and sample 5% of confirmed bans for secondary review to measure inter-reviewer agreement. Localise player notices without changing the underlying criteria, and ensure reviewers follow the same privacy rules for viewing personal data in every region. Feed every overturn back into the label pipeline so the detector learns from its mistakes automatically.'],
        ],
        code: [
          ['typescript', `// Case package assembled from decision evidence for the review console
export interface DetectionCase {
  decisionId: string;
  playerId: string;
  rules: { id: string; version: number; score: number }[];
  topFactors: { name: string; value: number; percentile: number }[];
  replayRefs: { matchId: string; tickFrom: number; tickTo: number; objectKey: string }[];
  evidenceChainHash: string;
}
export function summarizeCase(c: DetectionCase): string {
  const factors = c.topFactors.slice(0, 3)
    .map(f => \`\${f.name}=\${f.value.toFixed(2)} (p\${Math.round(f.percentile * 100)})\`).join(', ');
  return \`\${c.decisionId}: \${c.rules.map(r => r.id).join('+')} | \${factors}\`;
}`],
          ['sql', `-- Fetch a complete evidence bundle for one appeal case
SELECT d.decision_id, d.player_id, d.score, d.rule_ids, d.evidence_chain_hash,
       f.factor_name, f.factor_value, f.percentile,
       r.match_id, r.tick_from, r.tick_to, r.replay_object_key
FROM enforcement_decisions d
JOIN decision_factors f ON f.decision_id = d.decision_id
JOIN decision_replay_refs r ON r.decision_id = d.decision_id
WHERE d.decision_id = $1
ORDER BY f.contribution DESC, r.score DESC
LIMIT 30;`],
        ],
      },
    ],
  },
];
