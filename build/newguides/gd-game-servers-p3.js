'use strict';

module.exports = [
  {
    id: 'gd11-c11',
    title: '11 · Network Protocols, UDP and Routing',
    lead: 'Gameplay runs over UDP from authoritative C++, Rust, or Go processes on Linux, while login and control traffic use HTTPS or persistent WSS through Envoy gateways. This chapter defines the wire envelope, sequencing, MTU budget, NAT rebinding, version gates, and regional routing.',
    topics: [
      {
        id: 'gd11-t51',
        title: '11.1 UDP Envelope, Sequence Numbers and Acknowledgement',
        lead: 'A compact binary envelope carries sequence numbers, acknowledgement bitmasks, and delta state over unreliable UDP so the authoritative simulation can drop stale inputs without blocking the tick loop.',
        h4: [
          ['Fixed-header envelope and channel separation',
           'Every datagram begins with a 12-byte header: magic byte, protocol version, channel id, 32-bit monotonically increasing sequence, 32-bit acknowledgement bitmask, and a 16-bit payload length. Separate channels carry reliable ordered events, unreliable input samples, and snapshot deltas so a lost firing event never stalls 20 Hz movement. The game server decodes into a preallocated arena rather than allocating per packet, keeping garbage collection and heap fragmentation out of the tick path. A CRC32C trailer rejects corrupted frames before they reach simulation code.'],
          ['Sequence windows, duplicate suppression and spoof denial',
           'The receiver keeps a sliding window of 64 sequence numbers per peer and a bitset of already processed inputs. Packets older than the window are dropped immediately; duplicates within the window are acknowledged again without re-simulation. Input commands carry a client tick stamp, so the server can interpolate or discard commands that arrive after their deadline. Rejecting sequences far ahead of the current tick prevents a malicious client from burning CPU on wild lookahead allocations. Each accepted command advances the peer highest-sequence value and clears stale slots of the ring buffer.'],
          ['Acknowledgement bitmasks and retransmission budget',
           'Reliable channel frames are retained in a bounded send ring for at most 600 ms or 32 slots, whichever comes first. The receiver acknowledgement field reports the highest contiguous sequence plus a 32-bit mask of later arrivals, which lets the sender repair isolated gaps without a full selective-ack table. Retransmissions use exponential backoff capped at 120 ms and are dropped once their payload expires, because a 500 ms old hit confirmation is worse than no confirmation. Track retransmit ratio per region; sustained values above 5 percent usually indicate route loss rather than simulation bugs.']
        ],
        code: [
          ['protobuf', `syntax = "proto3";
package game.net.v1;

message UdpEnvelope {
  uint32 sequence = 1;
  uint32 ack = 2;
  uint32 ack_bits = 3;
  uint64 client_tick = 4;
  oneof payload {
    InputBatch input = 5;
    SnapshotDelta delta = 6;
    ReliableEvent event = 7;
  }
}

message InputBatch {
  uint32 move_flags = 1;
  int32 yaw_milli = 2;
  int32 pitch_milli = 3;
  uint32 fire_flags = 4;
}

message ReliableEvent {
  uint64 event_id = 1;
  uint32 weapon_id = 2;
  uint32 target_entity = 3;
}`],
          ['cpp', `#include <array>
#include <cstdint>

class SeqWindow {
 public:
  static constexpr uint32_t kSize = 64;
  bool accept(uint32_t seq) {
    const uint32_t diff = seq - highest_;
    if (diff >= kSize) return false;          // too old or far ahead
    const uint32_t slot = seq & (kSize - 1);
    if (seen_[slot] && seq_at_[slot] == seq) return false;
    seen_[slot] = true;
    seq_at_[slot] = seq;
    if (diff < kSize / 2 && seq > highest_) highest_ = seq;
    return true;
  }
  uint32_t ack() const { return highest_; }
  uint32_t ackBits() const {
    uint32_t bits = 0;
    for (uint32_t i = 1; i < 32; ++i) {
      const uint32_t s = (highest_ - i) & (kSize - 1);
      if (seen_[s] && seq_at_[s] == highest_ - i) bits |= (1u << (i - 1));
    }
    return bits;
  }
 private:
  uint32_t highest_ = 0;
  std::array<bool, kSize> seen_{};
  std::array<uint32_t, kSize> seq_at_{};
};`]
        ]
      },
      {
        id: 'gd11-t52',
        title: '11.2 MTU Budget, Fragmentation and Delta Compression',
        lead: 'UDP datagrams above the path MTU trigger IP fragmentation and multiply loss, so the codec must size frames against a probed ceiling and pack only the state changes each tick actually requires.',
        h4: [
          ['Path MTU discovery and safe payload ceiling',
           'Start from a 1200-byte conservative payload ceiling and raise it only when full-size probes receive acknowledgements without fragmentation. Set the DF bit on probe datagrams so intermediate routers return ICMP fragmentation-needed rather than silently splitting packets. For a 20 Hz authoritative match, reserve 40 bytes for IP, UDP, and envelope headers, leaving about 1160 bytes of compressed payload. If a player sends inputs at 30 Hz with 20-byte commands, the uplink stays near 600 bit/s per client, well inside typical mobile NAT and LTE budgets.'],
          ['Delta snapshots and variable-length integer encoding',
           'A full world snapshot rarely fits in one datagram once a match holds dozens of players, projectiles, and loot entities. Encode snapshots as a base frame plus delta frames using zigzag varints for position deltas in centimetres and quantized 16-bit angles, which cuts a typical entity update to 10 to 14 bytes. Send full state every 2 seconds or on explicit resynchronisation, and send deltas every tick with a base snapshot id. If the client reports a missing base or its delta ring overflows, request an immediate keyframe instead of trying to reconstruct state.'],
          ['Application-level fragmentation and loss amplification',
           'When a reliable event such as a match-start roster exceeds the payload ceiling, split it into indexed chunks of at most 1100 bytes with a generation id and total chunk count. Reassemble into a bounded per-peer buffer and discard generations older than 3 seconds so a late retransmission cannot corrupt the next roster. Never rely on IP fragmentation: losing one 1500-byte fragment drops the entire datagram, and fragment floods are a common amplification vector. Track bytes per second and chunks per event in telemetry to catch schema bloat before it pushes tick traffic over the MTU.']
        ],
        code: [
          ['rust', `const SAFE_MTU: usize = 1200;
const HEADER_BYTES: usize = 40;

pub fn encode_varint(mut value: u64, out: &mut Vec<u8>) {
    while value >= 0x80 {
        out.push((value as u8) | 0x80);
        value >>= 7;
    }
    out.push(value as u8);
}

pub fn zigzag(value: i32) -> u64 {
    ((value << 1) ^ (value >> 31)) as u32 as u64
}

pub struct MtuProber {
    confirmed: usize,
    in_flight: Option<(u32, usize)>,
}

impl MtuProber {
    pub fn new() -> Self { Self { confirmed: SAFE_MTU, in_flight: None } }
    pub fn payload_limit(&self) -> usize { self.confirmed - HEADER_BYTES }
    pub fn on_ack(&mut self, probe_id: u32, size: usize) {
        if self.in_flight == Some((probe_id, size)) {
            self.confirmed = self.confirmed.max(size + HEADER_BYTES).min(1400);
            self.in_flight = None;
        }
    }
    pub fn on_timeout(&mut self) { self.in_flight = None; }
}`],
          ['cpp', `#include <algorithm>
#include <array>
#include <cstdint>
#include <vector>

struct ChunkHeader { uint32_t generation; uint16_t total; uint16_t index; };

class ChunkAssembler {
 public:
  static constexpr size_t kMaxChunks = 16;
  void offer(uint32_t generation, uint16_t total, uint16_t index,
             const uint8_t* data, size_t len) {
    if (total == 0 || total > kMaxChunks || index >= total) return;
    if (generation != generation_) {
      generation_ = generation;
      total_ = total;
      received_.fill(false);
      bytes_.clear();
      count_ = 0;
    }
    if (total != total_) return;
    const size_t offset = static_cast<size_t>(index) * 1100;
    if (offset + len > bytes_.size()) bytes_.resize(offset + len);
    std::copy(data, data + len, bytes_.begin() + offset);
    if (!received_[index]) { received_[index] = true; ++count_; }
  }
  bool complete() const { return count_ == total_ && total_ > 0; }
  const std::vector<uint8_t>& bytes() const { return bytes_; }
 private:
  uint32_t generation_ = 0;
  uint16_t total_ = 0;
  uint16_t count_ = 0;
  std::array<bool, kMaxChunks> received_{};
  std::vector<uint8_t> bytes_;
};`]
        ]
      },
      {
        id: 'gd11-t53',
        title: '11.3 Go UDP Session Loop, Deadlines and NAT Rebinding',
        lead: 'A Go match process shares one socket across hundreds of peers; deadlines, peer eviction, and NAT rebinding keep that loop responsive when mobile clients change addresses mid-match.',
        h4: [
          ['Single-socket event loop and read deadlines',
           'Reading from one net.UDPConn with a 5 ms deadline gives the simulation loop deterministic control over tick cadence without spawning a goroutine per packet. A reusable 64 KB read buffer avoids per-datagram heap churn, and the peer lookup maps a 128-bit connection token to an index in a dense session array. Idle peers whose last acknowledged input is older than 10 seconds are evicted, releasing their slot for reconnection. Batch parsing up to 256 datagrams per tick, then run the authoritative simulation once so packet floods cannot starve tick advancement.'],
          ['NAT rebinding and connection-token authentication',
           'Mobile networks frequently remap the client source port or public IP during a match. Accept a source-address change only when the datagram carries the connection token issued at allocation, plus a monotonically increasing sequence that beats the last accepted value. Rebind the peer address in place and reset the path probe state, but do not reset simulation state or clear the pending reliable-send window. If two different addresses present the same token simultaneously, keep the one with the higher sequence and timestamp to avoid an attacker hijacking the active session.'],
          ['Backpressure, admission control and socket errors',
           'Set the socket receive buffer with SO_RCVBUF to around 4 MB and monitor the kernel UDP receive-buffer error counter; sustained increments mean the tick loop is slower than ingress. When the pending input queue for a peer exceeds 8 frames, coalesce movement commands and drop nonessential cosmetics instead of growing memory. Treat ECONNREFUSED from ICMP port unreachable as a peer-loss signal for that address only, and log it with the allocation id. A bounded session table with explicit admission failure prevents a burst of reconnect attempts from crashing the entire match server.']
        ],
        code: [
          ['go', `const (
    maxSessions = 100
    readTimeout = 5 * time.Millisecond
    idleTimeout = 10 * time.Second
)

func (s *SessionLoop) Serve(ctx context.Context, conn *net.UDPConn) error {
    buf := make([]byte, 65535)
    for ctx.Err() == nil {
        _ = conn.SetReadDeadline(time.Now().Add(readTimeout))
        n, addr, err := conn.ReadFromUDP(buf)
        if err != nil {
            s.tick()
            if ne, ok := err.(net.Error); ok && ne.Timeout() {
                continue
            }
            return fmt.Errorf("udp read: %w", err)
        }
        peer := s.lookup(decodeToken(buf[:n]))
        if peer == nil || !peer.accept(decodeSequence(buf[:n])) {
            s.metrics.Inc("rejected_datagram")
            continue
        }
        if addr.String() != peer.address.String() {
            peer.rebind(addr)
        }
        peer.enqueue(buf[:n])
        s.tick()
    }
    return nil
}`],
          ['bash', `#!/usr/bin/env bash
set -euo pipefail
pid="\${1:?usage: udp-check.sh <gameserver-pid>}"
# Raise receive buffers before the first packet arrives.
sysctl -w net.core.rmem_max=8388608
sysctl -w net.core.rmem_default=4194304
ss -ulpn | grep -E "pid=\${pid}" || true
# Kernel drops are the signal that the tick loop is falling behind.
grep -E "RcvbufErrors|InErrors|NoPorts" /proc/net/udp || true
echo "--- per-process socket limits ---"
prlimit --pid "$pid" --nofile
echo "--- ICMP and fragment counters ---"
netstat -su | grep -Ei "fragments|receive buffer errors|datagrams received"`]
        ]
      },
      {
        id: 'gd11-t54',
        title: '11.4 Protocol Version Negotiation and Server Compatibility',
        lead: 'Every handshake negotiates a protocol version and feature bitmask before gameplay starts, so a new client build joins a compatible fleet without breaking matches already in progress.',
        h4: [
          ['Handshake over WSS before the first UDP packet',
           'The client authenticates through the regional login gateway over HTTPS or WSS, then sends a ClientHello containing build id, protocol major and minor versions, and supported feature flags. The gateway consults the compatibility matrix and returns accept, update-required, or incompatible. Only after acceptance does allocation issue a match-scoped ticket and the UDP endpoint. Rejecting an old build at login is cheaper than letting it connect to a match server whose snapshot schema it cannot decode, which would surface as a mid-match desync or a crashed client.'],
          ['Wire schema evolution and protobuf field discipline',
           'Reserve field numbers 100 to 199 for version-negotiated extensions and never reuse a removed field number. Additive fields are safe for minor versions: old clients ignore unknown fields, while new servers default them to zero. Changing a unit from milliseconds to ticks or reordering an enum requires a protocol major bump and a separate Agones Fleet. Encode the major version in the first datagram header byte so the server can reject mismatched UDP traffic in one branch before allocating any per-peer session memory or starting a simulation tick.'],
          ['Graceful deprecation and mixed-version fleets',
           'During a rollout, keep the previous Fleet warm while the new Fleet takes canary allocations, and pin each match to the build version chosen at allocation time. Set a sunset deadline two weeks out for the old protocol and emit a client update prompt whenever its allocation share falls below 10 percent. Track incompatible-login rate by client build; a spike after a CDN patch lands usually means a stale cache served an old binary. Never push a server-only schema change that invalidates active matches, because a forced disconnect during a ranked match destroys player trust.']
        ],
        code: [
          ['protobuf', `syntax = "proto3";
package game.handshake.v1;

message ClientHello {
  string build_id = 1;
  uint32 protocol_major = 2;
  uint32 protocol_minor = 3;
  uint64 feature_flags = 4;
  string region_hint = 5;
}

message ServerHello {
  enum Result { ACCEPT = 0; UPDATE_REQUIRED = 1; INCOMPATIBLE = 2; }
  Result result = 1;
  uint32 protocol_major = 2;
  uint32 protocol_minor = 3;
  string min_client_build = 4;
  uint32 tick_rate_hz = 5;
}`],
          ['go', `type Compatibility struct {
    MinClientBuild string
    Major          uint32
    MinMinor       uint32
    MaxMinor       uint32
}

func Negotiate(hello *pb.ClientHello, matrix map[string]Compatibility) *pb.ServerHello {
    rule, ok := matrix[hello.GetRegionHint()]
    if !ok {
        return &pb.ServerHello{Result: pb.ServerHello_INCOMPATIBLE}
    }
    if hello.GetProtocolMajor() != rule.Major {
        return &pb.ServerHello{
            Result: pb.ServerHello_UPDATE_REQUIRED,
            MinClientBuild: rule.MinClientBuild,
        }
    }
    if hello.GetProtocolMinor() < rule.MinMinor ||
        hello.GetProtocolMinor() > rule.MaxMinor {
        return &pb.ServerHello{Result: pb.ServerHello_UPDATE_REQUIRED}
    }
    if compareBuild(hello.GetBuildId(), rule.MinClientBuild) < 0 {
        return &pb.ServerHello{
            Result: pb.ServerHello_UPDATE_REQUIRED,
            MinClientBuild: rule.MinClientBuild,
        }
    }
    return &pb.ServerHello{
        Result: pb.ServerHello_ACCEPT,
        ProtocolMajor: rule.Major,
        ProtocolMinor: rule.MinMinor,
        TickRateHz: 20,
    }
}`]
        ]
      },
      {
        id: 'gd11-t55',
        title: '11.5 Regional Routing, Latency Probing and Relay Failover',
        lead: 'Routing chooses the nearest healthy regional cluster using measured RTT and loss, then falls back across zones or regions without stranding players in a dead datacenter.',
        h4: [
          ['Global DNS, anycast and region scoring',
           'Global traffic management resolves the login endpoint using health-checked latency-based DNS or anycast, with a TTL of 30 to 60 seconds so a failed region drains quickly. The client then probes candidate regional gateways over HTTPS and reports a small matrix of RTT and loss samples before matchmaking. Score each region as median RTT plus a 3x jitter penalty and a hard reject above 180 ms, because a nominally close region with congested peering is worse than a farther one with clean transit. Keep region selection sticky within a session so reconnect traffic lands on the same control-plane shard.'],
          ['Zone failure and spare-capacity reservation',
           'When an entire availability zone disappears, global routing must redirect players to surviving zones, but technical failover fails if those zones have no spare match slots. Reserve roughly 30 percent warm capacity per region, split across at least three zones, and pre-warm game-server processes before a surge rather than creating them after players press PLAY. Use per-zone allocation limits so a failover surge cannot exhaust all Ready servers in one zone. Cross-region failover is a deliberate policy switch: it changes latency and sometimes data residency, so it needs explicit eligibility rules and a visible player notice.'],
          ['Relay fallback for difficult last-mile routes',
           'Some ISP pairs route UDP poorly even when HTTPS to the same region looks healthy. When sustained UDP loss exceeds 8 percent for 10 seconds, offer a regional relay that encapsulates game datagrams over a TCP or WSS tunnel to a well-peered edge point of presence. Relays add 15 to 40 ms of latency but recover playable matches instead of dropping them. Enforce a strict per-player relay bandwidth cap and terminate relay sessions when the direct route recovers for 30 consecutive seconds. Never route authoritative simulation through the central control plane; relays are regional data-plane components.']
        ],
        code: [
          ['go', `type RegionSample struct {
    Name        string
    MedianRttMs float64
    JitterMs    float64
    LossPct     float64
    Healthy     bool
}

func ScoreRegions(samples []RegionSample) (string, error) {
    best := ""
    bestScore := math.Inf(1)
    for _, s := range samples {
        if !s.Healthy || s.MedianRttMs > 180 || s.LossPct > 3.0 {
            continue
        }
        score := s.MedianRttMs + 3*s.JitterMs + 25*s.LossPct
        if score < bestScore {
            bestScore = score
            best = s.Name
        }
    }
    if best == "" {
        return "", errors.New("no eligible region")
    }
    return best, nil
}`],
          ['json', `{
  "ttl_seconds": 45,
  "max_rtt_ms": 180,
  "max_udp_loss_pct": 3.0,
  "warm_spare_pct": 30,
  "min_zones_per_region": 3,
  "relay": {
    "trigger_loss_pct": 8.0,
    "trigger_window_s": 10,
    "recovery_window_s": 30,
    "per_player_kbps_cap": 160
  },
  "zones": {
    "ap-south": ["ap-south-1a", "ap-south-1b", "ap-south-1c"],
    "eu-west": ["eu-west-1a", "eu-west-1b", "eu-west-1c"]
  }
}`]
        ]
      }
    ]
  },
  {
    id: 'gd11-c12',
    title: '12 · Backing Services: PostgreSQL, Redis, Kafka',
    lead: 'Match state stays in game-server memory, but durable player facts live in backing services with distinct consistency guarantees. This chapter defines PostgreSQL ownership, connection admission under surges, Redis caching and ephemeral state, and the Kafka pipeline that settles results.',
    topics: [
      {
        id: 'gd11-t56',
        title: '12.1 Authoritative PostgreSQL Schema and Result Transactions',
        lead: 'Accounts, ledger entries, and match results need transactional durability; schema constraints and an outbox table turn every authoritative state change into an idempotent, replayable fact.',
        h4: [
          ['Ownership, primary keys and separation from match state',
           'PostgreSQL holds accounts, entitlements, balances, and settled match history; it never stores per-tick positions or projectile state. Give each table a BIGINT identity key plus an external idempotency unique index, and partition <code>match_result</code> by month so retention and vacuum stay bounded. Store currency amounts as integer minor units rather than floats, and keep an append-only <code>wallet_ledger</code> with a constraint forbidding negative balances. Replicated read replicas serve profile reads, but authoritative writes go to one owning primary with explicit data ownership and conflict rules.'],
          ['Transactional result settlement with outbox insert',
           'When a durable match result arrives, open one transaction that inserts into <code>match_result</code> with <code>ON CONFLICT (match_id, player_id) DO NOTHING</code>, updates XP and ranking, and appends the same event to <code>outbox_event</code>. If the insert affected zero rows, the result was already applied and the transaction commits without double-granting rewards. Lock the player wallet row with <code>SELECT FOR UPDATE</code> in a fixed key order to avoid deadlocks between concurrent purchases and rewards. The outbox row commits atomically with the state change, so a relay can publish to Kafka without two-phase commit.'],
          ['Backups, WAL archiving and tested failover',
           'Enable WAL archiving to object storage in a separate failure domain and verify point-in-time recovery every week by restoring to a scratch instance and checking checksums. Keep synchronous standby replicas in the primary region for near-zero RPO on account and purchase records, and asynchronous cross-region standbys for disaster recovery with documented RPO. Do not enable multi-region writes until each shard has a single authoritative owner and conflict-resolution rules are written down. Rehearse failover with a runbook that promotes a standby, fences the old primary, and records measured RTO.']
        ],
        code: [
          ['sql', `CREATE TABLE player_account (
  account_id     BIGINT PRIMARY KEY,
  status         TEXT NOT NULL CHECK (status IN ('active','disabled','deleted')),
  authz_version  BIGINT NOT NULL DEFAULT 1,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE match_result (
  match_id       UUID NOT NULL,
  player_id      BIGINT NOT NULL REFERENCES player_account(account_id),
  placement      SMALLINT NOT NULL CHECK (placement BETWEEN 1 AND 100),
  kills          INTEGER NOT NULL CHECK (kills >= 0),
  xp_awarded     INTEGER NOT NULL CHECK (xp_awarded >= 0),
  settled_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, player_id)
) PARTITION BY RANGE (settled_at);

CREATE TABLE outbox_event (
  event_id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aggregate_key  TEXT NOT NULL,
  event_type     TEXT NOT NULL,
  payload        JSONB NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at   TIMESTAMPTZ
);
CREATE INDEX outbox_unpublished_idx ON outbox_event (created_at)
  WHERE published_at IS NULL;`],
          ['sql', `BEGIN;
SELECT pg_advisory_xact_lock(hashtext('settle:' || $1::text));

WITH ins AS (
  INSERT INTO match_result (match_id, player_id, placement, kills, xp_awarded)
  VALUES ($1, $2, $3, $4, $5)
  ON CONFLICT (match_id, player_id) DO NOTHING
  RETURNING match_id, player_id, xp_awarded
), reward AS (
  UPDATE player_account a
  SET xp = a.xp + ins.xp_awarded
  FROM ins WHERE a.account_id = ins.player_id
  RETURNING ins.player_id
), outbox AS (
  INSERT INTO outbox_event (aggregate_key, event_type, payload)
  SELECT match_id::text || ':' || player_id::text, 'match.settled',
         jsonb_build_object('match_id', match_id, 'player_id', player_id,
                            'placement', $3, 'xp_awarded', xp_awarded)
  FROM ins
  RETURNING event_id
)
SELECT count(*) AS applied FROM ins;
COMMIT;`]
        ]
      },
      {
        id: 'gd11-t57',
        title: '12.2 PgBouncer, Bounded Pools and Connection Admission',
        lead: 'A 10 million player surge can exhaust PostgreSQL connection slots before CPU saturates, so every service sits behind PgBouncer with bounded pools, queues, and explicit backpressure.',
        h4: [
          ['Transaction pooling and per-user limits',
           'Run PgBouncer in transaction pooling mode for stateless API services, with <code>pool_mode = transaction</code>, <code>default_pool_size = 40</code>, and <code>max_client_conn = 5000</code> per pooler instance. Set <code>server_reset_query = DISCARD ALL</code> so session-level settings cannot leak between transactions. Give each service its own database user and <code>max_user_connections</code> budget, which makes a runaway analytics query visible and containable. Never use transaction pooling for LISTEN/NOTIFY or temporary tables; route those workloads to a dedicated session-pooled pooler.'],
          ['Admission queues, deadlines and backpressure',
           'Configure <code>max_waiting_clients</code> and a 2 second <code>query_wait_timeout</code> so requests fail fast instead of piling up in a socket queue that later turns into a global retry storm. Application pools use bounded semaphore acquisition with jittered retry and a context deadline shorter than the Envoy gateway timeout. During a surge, shed noncritical reads such as cosmetic leaderboards before shedding login or purchase writes. Monitor <code>pg_stat_activity</code> wait event types, and treat rising <code>ClientQueryWait</code> counts as the leading indicator of database saturation.'],
          ['Replica lag, pooling topology and health checks',
           'Place a local PgBouncer sidecar or DaemonSet in each regional cluster to keep TCP handshakes short, but point authoritative write pools at the owning primary with TLS verified. Load-balance read replicas by observed replication lag, evicting any replica more than 500 ms behind when serving profile or entitlement reads. Remember that a replicated database does not make every region see the same data instantly; reads after a write may be stale unless routed to the primary or gated on LSN. Export pooler wait time and active-server counts to Prometheus with alerts before <code>max_user_connections</code> is reached.']
        ],
        code: [
          ['bash', `cat > /etc/pgbouncer/pgbouncer.ini <<'EOF'
[databases]
game = host=pg-primary.game.svc port=5432 dbname=game
game_ro = host=pg-replica.game.svc port=5432 dbname=game

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
pool_mode = transaction
max_client_conn = 5000
default_pool_size = 40
max_user_connections = 120
reserve_pool_size = 10
query_wait_timeout = 2
server_reset_query = DISCARD ALL
admin_users = pgbouncer_admin
stats_period = 15
EOF`],
          ['sql', `SELECT
  usename,
  application_name,
  wait_event_type,
  wait_event,
  state,
  count(*) AS sessions,
  max(now() - query_start) AS longest_query
FROM pg_stat_activity
WHERE datname = 'game'
GROUP BY 1, 2, 3, 4, 5
ORDER BY sessions DESC;

-- Replication lag must be measured before a replica serves reads.
SELECT client_addr, state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), sent_lsn) AS send_lag_bytes,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_lag_bytes
FROM pg_stat_replication;`]
        ]
      },
      {
        id: 'gd11-t58',
        title: '12.3 Redis Cache-Aside, Singleflight and Session Store',
        lead: 'Redis absorbs profile reads and holds temporary session data, but cache misses under a launch surge must be coalesced so thousands of requests do not stampede PostgreSQL.',
        h4: [
          ['Cache-aside with TTL jitter and singleflight',
           'Read the profile key <code>profile:v1:{account_id}</code> from Redis first; on a miss, acquire a singleflight group keyed by account id so only one goroutine queries PostgreSQL and populates the value. Add a random TTL between 180 and 240 seconds to prevent synchronized expiration of millions of player profiles. Encode a version in the key so an account disable or entitlement change can invalidate precisely without a risky global FLUSHDB. On database errors, serve a bounded stale value with a <code>stale_until</code> timestamp rather than failing every login.'],
          ['Atomic temporary session and ticket consumption',
           'Store ephemeral login sessions in Redis with a TTL of 30 minutes and sliding refresh on active gateway traffic, never in the account database. Use a Lua script for compare-and-swap state transitions so two concurrent PLAY requests cannot consume the same match ticket or double-count a queued player. Keys carry <code>session:{id}</code>, <code>ticket:{nonce}</code>, and <code>match:{id}:players</code> with explicit EXPIRE values tied to match duration plus a 5 minute grace window. Treat Redis as ephemeral: if a shard fails, active games continue because match servers hold authoritative connection tokens locally.'],
          ['Failure modes, memory limits and cluster topology',
           'Set <code>maxmemory-policy = volatile-ttl</code> or <code>allkeys-lru</code> with a hard memory ceiling at 70 percent of host RAM to avoid OOM kills during fork-based snapshots. Keep session keys and leaderboard ZSETs in separate key prefixes or clusters so a large sort operation cannot evict active login sessions. Configure AOF with <code>appendfsync everysec</code> only where session durability matters; most caches can run without persistence as long as the database is authoritative. Alert on evicted_keys, blocked_clients, and Lua script latency above 5 ms.']
        ],
        code: [
          ['go', `func (r *ProfileRepo) Get(ctx context.Context, id int64) (*Profile, error) {
    key := fmt.Sprintf("profile:v1:%d", id)
    if raw, err := r.redis.Get(ctx, key).Bytes(); err == nil {
        var p Profile
        if json.Unmarshal(raw, &p) == nil {
            return &p, nil
        }
    } else if err != redis.Nil {
        return nil, fmt.Errorf("redis get: %w", err)
    }
    v, err, _ := r.group.Do(key, func() (interface{}, error) {
        p, err := r.db.FetchProfile(ctx, id)
        if err != nil {
            return nil, err
        }
        raw, _ := json.Marshal(p)
        ttl := 180*time.Second + time.Duration(rand.Intn(60))*time.Second
        _ = r.redis.Set(ctx, key, raw, ttl).Err()
        return p, nil
    })
    if err != nil {
        return nil, err
    }
    return v.(*Profile), nil
}`],
          ['bash', `#!/usr/bin/env bash
set -euo pipefail
RCLI="redis-cli -h redis-session.game.svc -p 6379 --tls"
# Confirm TTLs are bounded; a missing expire on a session key is an incident.
"$RCLI" --scan --pattern 'session:*' | head -n 20 | while read -r k; do
  ttl=$("$RCLI" TTL "$k")
  if [ "$ttl" -lt 0 ]; then echo "NO_TTL $k"; fi
done
echo "--- hot keys and latency ---"
"$RCLI" --latency-history -i 5
echo "--- memory and eviction ---"
"$RCLI" INFO memory | grep -E "used_memory_human|maxmemory_human|evicted_keys"
"$RCLI" SLOWLOG GET 5`]
        ]
      },
      {
        id: 'gd11-t59',
        title: '12.4 Redis Leaderboards and Ephemeral Matchmaking State',
        lead: 'Ranked ladders and matchmaking queues need sub-millisecond ordering and expiry, while permanent history belongs in a distributed database or analytical store.',
        h4: [
          ['Sorted sets, score encoding and top-N queries',
           'Store season ladders in a Redis ZSET keyed by <code>ladder:season:42</code>, with rating scaled to an integer and tie-breaking by earlier achievement time encoded in the low bits of the score. Top-N reads use <code>ZREVRANGE WITHSCORES</code> in under a millisecond, and a player rank uses <code>ZREVRANK</code>. Once the ladder exceeds tens of millions of members, shard by rating band or region and merge the per-shard top 100 at read time. Persist final season snapshots to PostgreSQL or ClickHouse so a Redis restart never destroys official rankings.'],
          ['Atomic season rollover and cleanup scripts',
           'Season rollover runs as a Lua script that freezes writes on the active key, copies final ranks into an archive key with a 30 day TTL, and atomically switches the alias <code>ladder:active</code> to the new season key. Use <code>ZREMRANGEBYSCORE</code> or bounded batch deletions rather than dropping a huge ZSET in one call, because synchronous deletion blocks the Redis event loop for seconds. Decay inactive players with a scheduled score adjustment instead of removing them outright, so returning players keep a placement history. Verify the archived member count before expiring the previous season key.'],
          ['Queue state, tickets and deduplication',
           'Open Match backends keep temporary ticket attributes and player queue membership in Redis with TTLs matched to the maximum wait time of 120 seconds, plus a 15 second cancellation grace period. Index tickets by mode, skill band, and region using sets so the matchmaking function can intersect candidates without scanning every queued player. Deduplicate by <code>account_id</code> with a Lua check-and-set before inserting a ticket, preventing double-clicks from creating two simultaneous matches. Emit queue depth and age percentiles to Prometheus; rising p95 age is the earliest signal that the fleet needs warm spare slots.']
        ],
        code: [
          ['bash', `RCLI="redis-cli -h redis-rank.game.svc -p 6379 --tls"
# Atomic rating update with monotonic tie-break and bounded top-N cleanup.
"$RCLI" EVAL '
local key = KEYS[1]
local member = ARGV[1]
local rating = tonumber(ARGV[2])
local cutoff = tonumber(ARGV[3])
local prev = tonumber(redis.call("ZSCORE", key, member)) or 0
local score = rating + (10000000 - tonumber(ARGV[4])) / 10000000.0
if score > prev then redis.call("ZADD", key, score, member) end
local removed = redis.call("ZREMRANGEBYRANK", key, 0, -cutoff - 1)
return {score, removed}
' 1 ladder:season:42 12345 2480 50000 100000
"$RCLI" ZREVRANGE ladder:season:42 0 9 WITHSCORES
"$RCLI" ZCARD ladder:season:42`],
          ['bash', `#!/usr/bin/env bash
set -euo pipefail
RCLI="redis-cli -h redis-rank.game.svc -p 6379 --tls"
season="\${1:?usage: close-season.sh <season_id>}"
# Freeze writes, archive final standings, then point the alias at next season.
"$RCLI" EVAL '
local src = KEYS[1]
local dst = KEYS[2]
if redis.call("EXISTS", dst) == 1 then return 0 end
local n = redis.call("ZCARD", src)
redis.call("ZUNIONSTORE", dst, 1, src)
redis.call("EXPIRE", dst, 2592000)
return n
' 2 "ladder:season:\${season}" "ladder:archive:\${season}"
"$RCLI" RENAME "ladder:active" "ladder:season:\${season}:frozen"
"$RCLI" SET "ladder:active" "ladder:season:$((season + 1))"`]
        ]
      },
      {
        id: 'gd11-t60',
        title: '12.5 Kafka Durable Events, Outbox Relay and Idempotent Consumers',
        lead: 'Match results, purchases, and account status changes travel through Kafka so downstream services apply them at their own pace without losing durable facts during a spike.',
        h4: [
          ['Idempotent producer and partitioning by aggregate',
           'Configure the Go Sarama or franz-go producer with <code>EnableIdempotence=true</code>, <code>acks=all</code>, <code>max.in.flight.requests.per.connection=5</code>, and retries enabled with a high retry ceiling. Partition match result topics by <code>match_id</code> so all events for one match land in order, and partition account events by <code>account_id</code> so revocations and entitlement grants serialize per player. Set <code>min.insync.replicas=2</code> on a replication factor 3 topic to survive one broker loss without acknowledging un-replicated writes. Never treat a producer callback alone as durable settlement.'],
          ['Transactional outbox relay with at-least-once delivery',
           'A relay polls <code>outbox_event WHERE published_at IS NULL ORDER BY created_at LIMIT 200 FOR UPDATE SKIP LOCKED</code>, publishes each row to Kafka with the <code>event_id</code> as the message key, and stamps <code>published_at</code> only after the broker acknowledgement. Multiple relay replicas run concurrently without collision because <code>SKIP LOCKED</code> assigns disjoint rows. Records can be published twice if the process dies after the broker accept but before the timestamp commit, which is why consumers must deduplicate. Keep outbox rows for 7 days for replay and alert on oldest unpublished age above 30 seconds.'],
          ['Idempotent SQL consumers and replay safety',
           'Every consumer wraps message handling and the deduplication insert in one PostgreSQL transaction: insert <code>event_id</code> into <code>processed_event</code> with <code>ON CONFLICT DO NOTHING</code>, and skip business updates when zero rows were inserted. Commit the Kafka offset only after the database transaction commits, so a crash between the two produces a duplicate that the dedupe table absorbs. Store the event schema version in the payload and keep consumers backward-compatible for at least two releases. Replaying a topic from offset zero against a fresh group should converge to identical XP, inventory, and ranking totals.']
        ],
        code: [
          ['go', `cfg := sarama.NewConfig()
cfg.Producer.Idempotent = true
cfg.Producer.RequiredAcks = sarama.WaitForAll
cfg.Producer.Retry.Max = 1000000
cfg.Producer.Return.Successes = true
cfg.Producer.MaxMessageBytes = 1 << 20
cfg.Net.MaxOpenRequests = 5
cfg.Version = sarama.V3_5_0_0

topic := "game.match.result.v1"
msg := &sarama.ProducerMessage{
    Topic: topic,
    Key:   sarama.StringEncoder(matchID),
    Value: sarama.ByteEncoder(payload),
    Headers: []sarama.RecordHeader{
        {Key: []byte("schema_version"), Value: []byte("1")},
        {Key: []byte("event_id"), Value: []byte(outboxID)},
    },
}
if _, _, err := producer.SendMessage(msg); err != nil {
    return fmt.Errorf("publish match result: %w", err)
}`],
          ['sql', `-- Relay claim: concurrent replicas take disjoint outbox rows.
SELECT event_id, aggregate_key, event_type, payload
FROM outbox_event
WHERE published_at IS NULL
ORDER BY created_at
LIMIT 200
FOR UPDATE SKIP LOCKED;

-- Consumer dedupe table and transactional application.
CREATE TABLE processed_event (
  event_id   BIGINT PRIMARY KEY,
  topic      TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

BEGIN;
INSERT INTO processed_event (event_id, topic)
VALUES ($1, 'game.match.result.v1')
ON CONFLICT (event_id) DO NOTHING;
-- If rowcount is 1, apply XP and rewards; otherwise skip the duplicate.
COMMIT;`]
        ]
      }
    ]
  }
];
