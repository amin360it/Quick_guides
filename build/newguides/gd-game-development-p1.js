'use strict';
module.exports = [
  {
    id: 'gd01-c1',
    title: '1 · Orientation and Discipline Map',
    lead: 'Maps the runtime, tools, content and online services that together make a game product. Establishes frame budgets, determinism rules, cross-discipline contracts and prototype kill criteria before engine or genre choices lock the team in.',
    topics: [
      {
        id: 'gd01-t1',
        title: '1.1 Runtime, Tools and Services as Separate Products',
        lead: 'A shipped game is four software products welded together: the player runtime, the content toolchain, the online backend and the live-operations console. Treating them as one monolith slows every team down.',
        h4: [
          ['Three clocks govern every codebase',
           "The client runtime runs on frame time at 60 Hz (16.67 ms) or 120 Hz (8.33 ms); a dedicated match server advances a fixed simulation tick at 20, 30 or 64 Hz; offline build tools run on wall-clock minutes and are bounded by disk I/O and asset cooking throughput. Conflating these clocks is a classic junior mistake: running pathfinding, economy validation or analytics uploads inside a per-frame render loop starves frame budget, while running client prediction on an unbounded wall clock breaks determinism. Keep separate entry points and separate timing loops for each artifact."],
          ['Failure domains and blast radii',
           "A crash in an editor import script wastes a designer ten minutes; a deadlock in the client render thread loses a player session; a bad inventory transaction can corrupt ten million accounts. Isolate these blast radii deliberately. Content cookers should run out-of-process on source assets, never inside the game process holding player state. Backend services must tolerate the game server being unresponsive without blocking match simulation, using bounded queues and timeouts of 500 to 2,000 ms on non-critical calls."],
          ['Ownership boundaries in repository layout',
           "Organise repositories around deployable boundaries and ownership, not vague layers named utils or common. A practical split keeps engine and platform code in runtime/, game-specific rules in gameplay/, shared schemas in protocols/, asset importers and exporters in tools/, and server services in services/. Shared libraries should carry semantic versions and compatibility tests so a gameplay programmer changing a buff formula cannot silently break a dedicated server built from the same commit."]
        ],
        code: [
          ['json', `{
  "product": "skyline-arena",
  "artifacts": {
    "client_runtime": {
      "targets": ["windows-x64", "android-arm64", "linux-x64"],
      "frame_budget_ms": 16.67,
      "fixed_tick_hz": 60,
      "ownership": "client-team"
    },
    "dedicated_server": {
      "binary": "arena-server",
      "tick_hz": 30,
      "transport": "udp",
      "max_players_per_process": 100,
      "ownership": "game-server-team"
    },
    "content_pipeline": {
      "sources": ["fbx", "png", "wav", "csv"],
      "cooked_formats": ["astc6x6", "bc7", "bank-v3"],
      "ownership": "tools-team"
    },
    "control_plane": {
      "services": ["login", "matchmaking", "inventory", "remote-config"],
      "slo_availability": 0.9999,
      "ownership": "platform-team"
    }
  }
}`],
          ['bash', `#!/usr/bin/env bash
set -euo pipefail

ROOT="skyline-arena"
dirs=(
  runtime/platform runtime/render runtime/audio
  gameplay/combat gameplay/inventory gameplay/ai
  protocols/protos protocols/json-schema
  tools/cooker tools/importers tools/validators
  services/login services/matchmaking services/inventory
  content/source content/config
  deploy/terraform deploy/agones deploy/ci
  tests/unit tests/replay tests/load
)

for d in "\${dirs[@]}"; do
  mkdir -p "$ROOT/$d"
done

cat > "$ROOT/protocols/VERSION" <<'EOF'
1.0.0
EOF

printf '%s\\n' 'runtime/** @client-team' 'gameplay/** @gameplay-team' \\
  'protocols/** @networking-team @backend-team' \\
  'services/** @backend-team' 'deploy/** @sre-team' > "$ROOT/CODEOWNERS"

find "$ROOT" -maxdepth 2 -type d | sort
ls -la "$ROOT/CODEOWNERS" "$ROOT/protocols/VERSION"
`]
        ]
      },
      {
        id: 'gd01-t2',
        title: '1.2 Frame Budgets and the Meaning of Milliseconds',
        lead: 'Frame rate targets are hard real-time budgets, not averages. Understanding 16.67 ms, fixed simulation steps and input-to-photon delay prevents stutter that frame-rate counters hide.',
        h4: [
          ['Frame arithmetic is non-linear',
           "Halving frame time doubles FPS, which hides how expensive a single spike is. At 60 Hz the entire budget is 16.67 ms; at 120 Hz it is 8.33 ms. A system taking 4 ms looks cheap in a 120 FPS average, yet consumes 24% of a 120 Hz budget on its own. Measure frame-time distributions, specifically p95 and p99 frame time plus the 1% low rate, because a 60 FPS average containing twelve 60 ms hitches per minute reads as constant stutter to players."],
          ['Fixed simulation, interpolated render',
           "Gameplay physics, collision and network ticks should advance at a fixed dt such as 1/60 s or 1/30 s so movement distance and jump arcs do not change on fast or slow machines. Render frames run whenever the GPU and display are ready, interpolating between the previous and current simulation state with alpha = accumulator / dt. Clamp frame delta to roughly 250 ms and cap catch-up iterations at five per frame to avoid the spiral of death where slow frames trigger more physics steps that make frames slower still."],
          ['Input-to-photon latency chain',
           "Responsiveness is the sum of stages, not just game logic: mouse polling at 125 Hz adds up to 8 ms before sampling (1000 Hz reduces that to 1 ms), OS input queueing adds 1 to 4 ms, engine input sampling waits until the next frame boundary, simulation plus render takes one to two frames, and display scan-out plus pixel response takes another 4 to 16 ms. Triple-buffered VSync queues alone can add 30 to 50 ms; using a bounded render-ahead queue of one frame or adaptive sync keeps the pipeline shallow."]
        ],
        code: [
          ['cpp', `#include <chrono>
#include <algorithm>
#include <iostream>

struct Simulation {
    double position = 0.0;
    double velocity = 4.0;
    void step(double dt) {
        position += velocity * dt;
        velocity += 0.5 * dt; // deterministic fixed-rate acceleration
    }
};

int main() {
    constexpr double kDt = 1.0 / 60.0;
    constexpr double kMaxFrameDelta = 0.25; // never spiral past 250 ms
    constexpr int kMaxSubSteps = 5;

    Simulation sim, previous;
    double accumulator = 0.0;
    using clock = std::chrono::steady_clock;
    auto last = clock::now();

    for (int frame = 0; frame < 600; ++frame) {
        const auto now = clock::now();
        double frameDelta = std::chrono::duration<double>(now - last).count();
        last = now;
        frameDelta = std::clamp(frameDelta, 0.0, kMaxFrameDelta);
        accumulator += frameDelta;

        int steps = 0;
        while (accumulator >= kDt && steps < kMaxSubSteps) {
            previous = sim;
            sim.step(kDt);
            accumulator -= kDt;
            ++steps;
        }
        if (steps == kMaxSubSteps) accumulator = 0.0; // drop excess backlog

        const double alpha = accumulator / kDt;
        const double renderPos = previous.position
            + (sim.position - previous.position) * alpha;
        (void)renderPos;
    }
    std::cout << "final sim position: " << sim.position << "\\n";
}
`],
          ['python', `#!/usr/bin/env python3
"""Break a frame-time budget into CPU/GPU stages and flag percentiles."""
import json
import math
import statistics
import sys

BUDGETS = {
    "pc_60hz": {"target_ms": 16.67, "cpu_sim": 4.0, "cpu_render": 3.5, "gpu": 11.5},
    "mobile_30hz": {"target_ms": 33.33, "cpu_sim": 8.0, "cpu_render": 7.0, "gpu": 24.0},
}

def percentile(sorted_vals, p):
    idx = min(len(sorted_vals) - 1, max(0, math.ceil(p / 100.0 * len(sorted_vals)) - 1))
    return sorted_vals[idx]

def analyse(samples_ms, target_ms):
    vals = sorted(samples_ms)
    n = len(vals)
    hitches = sum(1 for v in vals if v > target_ms * 1.5)
    return {
        "frames": n,
        "mean_ms": round(statistics.fmean(vals), 3),
        "p50_ms": round(percentile(vals, 50), 3),
        "p95_ms": round(percentile(vals, 95), 3),
        "p99_ms": round(percentile(vals, 99), 3),
        "worst_ms": round(vals[-1], 3),
        "over_budget_pct": round(100.0 * sum(v > target_ms for v in vals) / n, 2),
        "hitch_pct": round(100.0 * hitches / n, 3),
    }

if __name__ == "__main__":
    raw = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else [16.6] * 200 + [48.0] * 5
    for name, b in BUDGETS.items():
        print(name, json.dumps(analyse(raw, b["target_ms"])))
`]
        ]
      },
      {
        id: 'gd01-t3',
        title: '1.3 Determinism, Floating Point and Replays',
        lead: 'Replays, lockstep multiplayer and regression tests depend on identical simulation results across runs. Floating-point non-associativity and unordered iteration are the two quiet killers.',
        h4: [
          ['Why identical inputs diverge',
           "IEEE 754 arithmetic is not associative: (a + b) + c differs from a + (b + c) by one ULP, and thousands of ticks amplify that into divergent positions. Compilers make it worse under fast-math flags such as -ffast-math or MSVC /fp:fast, which reorder operations and fuse multiply-add instructions differently per target. Multi-threaded jobs that write results into a shared array in completion order also inject run-to-run randomness even on one machine."],
          ['Fixed point and seeded PRNG',
           "Deterministic simulations use either fixed-point integers (Q16.16 gives roughly 4.3 billion range? No, 32-bit signed Q16.16 spans -32768 to 32767 with 1/65536 resolution) or carefully constrained floating point compiled with strict flags (/fp:strict, -ffp-contract=off), stable entity IDs iterated in sorted order, and zero SIMD width assumptions. Replace rand() and engine global random generators with an explicit counter-based PRNG such as PCG32 or xoshiro256** seeded per match, and never seed from wall-clock time inside replayable logic."],
          ['Rolling state hashes catch drift early',
           "Hash a canonical subset of simulation state every tick: sorted entity IDs, integer positions, velocities, health values and PRNG state. Compare client replay hashes against server hashes in CI. The first mismatching tick tells you exactly which system diverged, whereas comparing end-of-match scores only tells you the match diverged somewhere. Keep non-simulation values like particles, camera shake and UI animations out of the deterministic world state so cosmetic code can stay platform-native."]
        ],
        code: [
          ['cpp', `#include <cstdint>
#include <cmath>
#include <vector>
#include <algorithm>
#include <stdexcept>

// Signed Q16.16 fixed-point number
struct Fixed {
    int32_t raw;
    static Fixed fromInt(int32_t v) { return Fixed{int32_t(uint32_t(v) << 16)}; }
    Fixed operator+(Fixed o) const { return Fixed{int32_t(uint32_t(raw) + uint32_t(o.raw))}; }
    Fixed operator-(Fixed o) const { return Fixed{int32_t(uint32_t(raw) - uint32_t(o.raw))}; }
    Fixed operator*(Fixed o) const {
        return Fixed{int32_t((int64_t(raw) * int64_t(o.raw)) >> 16)};
    }
};

struct Pcg32 {
    uint64_t state, inc;
    explicit Pcg32(uint64_t seed, uint64_t seq = 1) : inc((seq << 1u) | 1u) {
        state = 0u; next(); state += seed; next();
    }
    uint32_t next() {
        uint64_t old = state;
        state = old * 6364136223846793005ULL + inc;
        uint32_t xorshifted = uint32_t(((old >> 18u) ^ old) >> 27u);
        uint32_t rot = uint32_t(old >> 59u);
        return (xorshifted >> rot) | (xorshifted << ((-rot) & 31));
    }
    Fixed nextAngle() { // uniform in [-pi, pi] approximated at Q16.16
        int32_t span = 411775; // 6.28318 * 65536
        return Fixed{int32_t(next() % uint32_t(span)) - span / 2};
    }
};

struct Body { uint32_t id; Fixed x, vx; };

void stepWorld(std::vector<Body>& bodies, Fixed accel, Pcg32& rng) {
    std::sort(bodies.begin(), bodies.end(), [](const Body& a, const Body& b) {
        return a.id < b.id; // never rely on hash-map iteration order
    });
    for (auto& b : bodies) {
        b.vx = b.vx + accel;
        b.x = b.x + b.vx;
        Fixed jitter = Fixed{b.vx.raw == 0 ? 0 : (int32_t(rng.next() & 0xFF) - 128) >> 4};
        b.vx = b.vx + jitter;
    }
}
`],
          ['python', `#!/usr/bin/env python3
"""Verify that two runs of a deterministic command stream produce identical tick hashes."""
import hashlib
import json
import struct
import sys

def fnv1a_64(data: bytes) -> int:
    h = 0xCBF29CE484222325
    for byte in data:
        h ^= byte
        h = (h * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    return h

def simulate(inputs, ticks):
    pos = {1: 0, 2: 10000}
    vel = {1: 0, 2: 0}
    hashes = []
    for tick in range(ticks):
        tick_inputs = inputs.get(str(tick), {})
        for eid in sorted(pos):
            cmd = tick_inputs.get(str(eid), 0)
            vel[eid] = max(-12000, min(12000, vel[eid] + cmd * 25))
            pos[eid] += vel[eid] >> 4
        packed = bytearray()
        for eid in sorted(pos):
            packed += struct.pack(">ii", eid, pos[eid])
        hashes.append(f"{fnv1a_64(bytes(packed)):016x}")
    return hashes

if __name__ == "__main__":
    stream = {"0": {"1": 10, "2": -5}, "7": {"1": -3}, "19": {"2": 8}}
    a = simulate(stream, 64)
    b = simulate(json.loads(json.dumps(stream)), 64)
    mismatch = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), None)
    print(f"first mismatch tick: {mismatch}, final hash: {a[-1]}")
    sys.exit(0 if mismatch is None else 1)
`]
        ]
      },
      {
        id: 'gd01-t4',
        title: '1.4 Discipline Map and Interface Contracts',
        lead: 'Game teams mix crafts with incompatible workflows: designers iterate hourly in spreadsheets, artists in DCC tools, engineers in compiled code. Contracts keep those loops from colliding.',
        h4: [
          ['Who touches which boundary',
           "Gameplay engineers own rules like damage formulas and cooldowns inside the simulation; engine engineers own rendering, physics integration, memory and platform layers; tools engineers build importers, validators and editors; technical artists bridge shaders, rigs and performance budgets; backend engineers own accounts, inventories and matchmaking outside the simulation. Problems start when a level designer edits a C++ movement constant or a gameplay programmer hand-edits binary .uasset or .prefab YAML merge conflicts."],
          ['Data contracts as team APIs',
           "Every cross-discipline exchange needs a versioned schema and a validation command that runs in under ten seconds locally. Designers edit CSV or JSON item tables validated against JSON Schema with min/max bounds and referential integrity checks; artists export FBX with unit scale 1.0 and Y-up or Z-up documented per DCC preset; animators deliver state tags and notify events at named frames. If a contract can be broken silently, a developer will eventually ship it broken at 2 AM before a milestone."],
          ['Decision records prevent re-litigating',
           "Record irreversible or expensive decisions in short Architecture Decision Records: context, options considered, chosen option, consequences and measurable review trigger. Store them in docs/adr/ numbered sequentially. When a new lead questions why movement runs at 30 Hz instead of 60 Hz on mobile, an ADR showing CPU tick measurements at 78 ms on a Snapdragon 695 tier device settles the argument with data rather than opinion and states the exact load condition that would justify revisiting it."]
        ],
        code: [
          ['yaml', `# Cross-discipline contract registry (contracts.yaml)
contracts:
  - name: item-catalog
    producer: systems-design
    consumers: [gameplay-client, game-server, backend-inventory]
    format: json
    schema: protocols/json-schema/item.schema.json
    ci_check: python3 tools/validators/validate_items.py content/config/items.json
    invariants:
      - "item_id matches ^[a-z0-9_]+$"
      - "max_stack between 1 and 999"
      - "sell_price must not exceed buy_price without an explicit arbitrage flag"
  - name: character-rig
    producer: character-art
    consumers: [gameplay-animation, cinematics]
    format: gltf2
    unit_scale: 1.0
    bone_budget_max: 128
    ci_check: python3 tools/validators/check_rig.py --max-bones 128
  - name: combat-events
    producer: gameplay-client
    consumers: [analytics-pipeline, replay-viewer]
    format: protobuf
    compatibility: BACKWARD_TRANSITIVE
    schema: protocols/protos/combat_events.proto
`],
          ['bash', `#!/usr/bin/env bash
# Create a numbered ADR skeleton and link it into the index.
set -euo pipefail

TITLE="\${1:-Adopt fixed 30 Hz server simulation tick}"
SLUG=$(echo "$TITLE" | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-' | sed 's/^-//;s/-$//')
DIR="docs/adr"
mkdir -p "$DIR"
NEXT=$(find "$DIR" -maxdepth 1 -name '[0-9][0-9][0-9][0-9]-*.md' | wc -l)
NUM=$(printf '%04d' $((NEXT + 1)))
FILE="$DIR/$NUM-$SLUG.md"

cat > "$FILE" <<EOF
# ADR $NUM: $TITLE

- Status: Proposed
- Date: $(date -u +%Y-%m-%d)

## Context
What forces make this decision necessary now? Include measured numbers.

## Decision
What we are choosing, stated in one unambiguous paragraph.

## Alternatives considered
Option B and why it lost; option C and its cost.

## Consequences
Positive, negative and follow-up work.

## Review trigger
Metric or load threshold that would reopen this decision.
EOF

touch "$DIR/README.md"
echo "- [$NUM. $TITLE]($NUM-$SLUG.md)" >> "$DIR/README.md"
echo "Wrote $FILE"
`]
        ]
      },
      {
        id: 'gd01-t5',
        title: '1.5 Prototyping, Greyboxing and Kill Criteria',
        lead: 'A prototype exists to answer one risky question cheaply. Greybox geometry, scripted metrics overlays and pre-agreed kill criteria stop teams polishing ideas that should die.',
        h4: [
          ['One hypothesis per prototype',
           "A good prototype statement fits one sentence with a falsifiable number: players can clear a three-enemy room using parry and dodge in under 25 seconds after five minutes of practice, with 70% correctly identifying why they were hit. Do not build inventory, shops, accounts or settings menus for that test. Hard-code spawns, use primitive meshes or solid-colour sprites and reuse debug drawing, because everything you polish becomes emotional baggage that biases the kill decision."],
          ['Measure behaviour, not compliments',
           "Friends and internal reviewers suffer politeness bias. Instrument the build to log time-to-first-input, attempts per room, deaths by damage source, camera rotation velocity and quit points. Run at least 10 to 15 external sessions watching silently rather than explaining controls aloud; every time a developer verbally rescues a tester, you have measured your tutorial voice, not your game. Capture input recordings so designers can replay exact moments of confusion without guessing."],
          ['Pre-commit to kill criteria',
           "Write pass, iterate and kill thresholds before building the prototype. For example: pass if median completion time drops by 30% between attempt one and attempt three and at least 8 of 12 testers volunteer one more run unprompted; kill if fewer than 4 of 12 choose to continue after controls are explained. Time-box prototypes to two to four weeks. A cancelled prototype with clean metrics is a cheaper success than a six-month feature nobody wants."]
        ],
        code: [
          ['yaml', `# prototype-plan.yaml - time-boxed experiment contract
experiment:
  id: proto-parry-01
  hypothesis: "Parry timing window of 180 ms creates readable skill expression"
  duration_days: 14
  excluded_systems: [inventory, economy, accounts, cosmetics, settings_ui]
  build_metrics_overlay:
    sample_hz: 10
    fields:
      - room_attempt_index
      - damage_taken_by_source
      - parry_attempts
      - parry_successes
      - time_to_clear_seconds
  session_protocol:
    external_testers: 12
    developer_talking_allowed: false
    practice_minutes: 5
    measured_attempts: 5
  decision_thresholds:
    pass:
      median_attempt3_vs_attempt1_time_drop_pct: 30
      unprompted_replay_count_min: 8
    iterate_once:
      median_time_drop_pct_min: 15
      max_iterations_allowed: 1
    kill:
      unprompted_replay_count_below: 4
`],
          ['gdscript', `extends CanvasLayer
# Greybox prototype metrics HUD - drops into any Godot 4 test scene.

var _start_ms := 0
var _attempts := 0
var _parry_attempts := 0
var _parry_hits := 0
var _damage_by_source := {}
var _log_path := "user://prototype_metrics.jsonl"

func _ready() -> void:
    _start_ms = Time.get_ticks_msec()
    set_process(true)

func record_attempt_cleared() -> float:
    _attempts += 1
    var seconds := (Time.get_ticks_msec() - _start_ms) / 1000.0
    _append_event("attempt_cleared", {"attempt": _attempts, "seconds": snappedf(seconds, 0.01)})
    _start_ms = Time.get_ticks_msec()
    return seconds

func record_parry(success: bool) -> void:
    _parry_attempts += 1
    if success:
        _parry_hits += 1

func record_damage(source: String, amount: float) -> void:
    _damage_by_source[source] = _damage_by_source.get(source, 0.0) + amount

func _process(_delta: float) -> void:
    pass

func _unhandled_input(event: InputEvent) -> void:
    if event.is_action_pressed("debug_dump_metrics"):
        var rate := 0.0 if _parry_attempts == 0 else float(_parry_hits) / _parry_attempts
        _append_event("snapshot", {"parry_rate": snappedf(rate, 0.001), "damage": _damage_by_source})

func _append_event(kind: String, payload: Dictionary) -> void:
    var f := FileAccess.open(_log_path, FileAccess.READ_WRITE)
    if f == null:
        f = FileAccess.open(_log_path, FileAccess.WRITE)
    f.seek_end()
    f.store_line(JSON.stringify({"kind": kind, "t_ms": Time.get_ticks_msec(), "data": payload}))
    f.close()
`]
        ]
      }
    ]
  },
  {
    id: 'gd01-c2',
    title: '2 · Genres, Loops and Player Motivation',
    lead: 'Connects genre conventions and player psychology to concrete engineering constraints. Covers moment-to-moment, session and meta loops, genre-specific tick and entity budgets, progression curves and onboarding funnels.',
    topics: [
      {
        id: 'gd01-t6',
        title: '2.1 Moment, Session and Meta Loops',
        lead: 'Games retain players through nested loops operating on three clocks: seconds of tactile action, a five-to-twenty-minute session arc and weeks of meta progression. Each loop can fail differently.',
        h4: [
          ['Three nested engagement clocks',
           "The core action loop repeats every 5 to 30 seconds: perceive threat or opportunity, make a decision, execute input, receive audiovisual and mechanical feedback. The session loop spans 5 to 25 minutes: queue or spawn, navigate escalating encounters, face a climax and extract a result. The meta loop spans days to months: spend rewards on unlocks, chase a build or rank tier and re-enter with a new goal. A game can have a superb moment loop and still bleed players because session goals never resolve or meta choices do not matter."],
          ['Where loops leak motivation',
           "Friction between loops kills momentum: a two-minute unskippable victory screen breaks a 20-second retry loop, and ten minutes of inventory sorting after a ten-minute raid breaks a session loop. Measure loop closure time explicitly. In a roguelite, death-to-next-run should stay under 5 seconds; in a competitive shooter, death-to-respawn or match-end-to-requeue should stay under 20 seconds. Every non-interactive transition inside the loop is a candidate for compression or removal."],
          ['Instrumenting loop state transitions',
           "Log named loop events with a session_id and monotonic timestamp rather than vague screen views. For the action loop, log encounter_started and encounter_resolved with outcome and duration; for session, log queue_entered, match_started, match_ended and requeue_within_60s; for meta, log reward_spent on an unlocked item within 24 hours. The strongest health signal for a meta loop is not currency earned, it is the percentage of earned currency that converts into a meaningful build choice instead of accumulating unspent in a warehouse."]
        ],
        code: [
          ['json', `{
  "loops": {
    "moment": {
      "period_seconds": 18,
      "states": ["perceive", "decide", "act", "feedback"],
      "feedback_latency_budget_ms": 100,
      "required_events": ["encounter_started", "encounter_resolved"]
    },
    "session": {
      "target_minutes": 18,
      "states": ["lobby", "drop", "midgame", "climax", "results"],
      "max_results_to_requeue_seconds": 20,
      "required_events": ["queue_entered", "match_started", "match_ended", "requeue"]
    },
    "meta": {
      "horizon_days": 28,
      "states": ["earn", "compare_builds", "unlock", "equip", "re_enter"],
      "currency_velocity_target_per_week": 0.8,
      "required_events": ["currency_granted", "unlock_purchased", "loadout_equipped"]
    }
  },
  "friction_budgets": {
    "boot_to_playable_seconds": 45,
    "death_to_retry_seconds": 5,
    "match_end_to_next_queue_seconds": 20
  }
}`],
          ['python', `#!/usr/bin/env python3
"""Simulate nested loop closures from synthetic telemetry event streams."""
import statistics
from collections import defaultdict

def pair_durations(events, start_name, end_name):
    open_at = {}
    durations = []
    for ts, player, ev in sorted(events, key=lambda e: e[0]):
        if ev == start_name:
            open_at[player] = ts
        elif ev == end_name and player in open_at:
            durations.append(ts - open_at.pop(player))
    return durations

def summarise(name, durations, budget_s):
    if not durations:
        return {"loop": name, "samples": 0}
    med = statistics.median(durations)
    over = sum(1 for d in durations if d > budget_s) / len(durations)
    return {"loop": name, "samples": len(durations), "median_s": round(med, 2),
            "over_budget_pct": round(over * 100, 1), "budget_s": budget_s}

events = []
for p in range(500):
    t = 1000.0
    for run in range(6):
        events.append((t, p, "encounter_started"))
        dur = 16 + ((p * 7 + run * 13) % 9)
        t += dur
        events.append((t, p, "encounter_resolved"))
        t += 3.0 + (p % 4)

m = pair_durations(events, "encounter_started", "encounter_resolved")
print(summarise("moment", m, budget_s=25))
print("unclosed_starts_remaining_check_done")
`]
        ]
      },
      {
        id: 'gd01-t7',
        title: '2.2 Genre Physics: Shooters, RTS, Battle Royale and MMOs',
        lead: 'Genre labels imply hard network, CPU and memory constraints. A 64-tick tactical shooter and a 10-tick 200-player battle royale cannot share the same replication and simulation budget.',
        h4: [
          ['Tick rate and entity count trade-offs',
           "Competitive 5v5 shooters run authoritative ticks at 64 Hz or 128 Hz with 10 players and strict hit-registration rewind, prioritising low input latency over entity count. Battle royale matches of 100 players typically simulate at 20 to 30 Hz because per-tick CPU scales with entity pairs, zone checks and interest management. RTS lockstep simulations run 10 to 20 ticks per second deterministically for hundreds or thousands of units, sending inputs rather than state, so a 16-tick stall for one slow client stalls everyone without turn management."],
          ['Persistence shapes the data tier',
           "Session-based shooters store almost nothing during play and write one match result per player on completion, making 100,000 concurrent matches cheap for PostgreSQL plus queues. Persistent open-world games like MMOs mutate inventories, quest flags and world objects continuously, requiring world sharding or cell partitioning, ownership transfer between servers and write-behind persistence with conflict rules. Autobattlers and turn-based card games tolerate seconds of latency and can run combat resolution as stateless functions over JSON snapshots."],
          ['Genre hybrids multiply constraints',
           "Combining extraction-shooter persistence with 64 Hz shooter netcode forces the server to reconcile high-frequency hit detection against items that must never be duplicated on disconnect or crash. Similarly, adding building destruction to a 100-player battle royale turns static collision and static navmeshes into dynamic queries, often multiplying physics broadphase and pathfinding cost by 3x to 10x in contested areas. Write down the non-negotiable genre invariants first and let them dictate tick rate, state ownership and database write volume."]
        ],
        code: [
          ['yaml', `# Genre engineering constraint profiles - starting budgets, validate by profiling
genre_profiles:
  tactical_fps_5v5:
    players_per_match: 10
    server_tick_hz: 64
    snapshot_rate_hz: 64
    lag_compensation_window_ms: 250
    target_rtt_ms: 50
    server_p99_tick_budget_ms: 12
    per_player_egress_kbps: 96
  battle_royale_100:
    players_per_match: 100
    server_tick_hz: 20
    snapshot_rate_hz: 20
    lag_compensation_window_ms: 200
    interest_cell_meters: 100
    max_full_detail_entities_per_client: 64
    server_p99_tick_budget_ms: 38
    per_player_egress_kbps: 64
  rts_lockstep:
    players_per_match: 8
    simulation_tick_hz: 15
    input_delay_ticks: 3
    determinism_required: true
    max_simulated_units: 4000
    checksum_every_ticks: 15
  persistent_mmo:
    world_model: sharded_cells
    cell_tick_hz: 10
    entity_migration: handoff_with_leases
    persistence: write_behind_2s_plus_wal
`],
          ['python', `#!/usr/bin/env python3
"""Estimate bandwidth and tick load for a genre profile to catch impossible budgets early."""
import math

def estimate(p):
    hz = p["snapshot_rate_hz"]
    players = p["players_per_match"]
    entity_bits = p.get("bits_per_relevant_entity", 220)
    max_vis = p.get("max_full_detail_entities_per_client", players - 1)
    relevant = min(max_vis, players - 1)
    overhead_bits = 64 * 8  # header + acks + reliability (~64 bytes)
    bps_per_client = hz * (relevant * entity_bits + overhead_bits)
    kbps_egress = bps_per_client * players / 1000.0
    tick_budget_ms = p["server_p99_tick_budget_ms"]
    ms_per_player = tick_budget_ms / max(1, players)
    return {
        "genre": p["name"],
        "egress_mbps_per_instance": round(kbps_egress / 1000.0, 2),
        "kbps_per_client": round(bps_per_client / 1000.0, 1),
        "ms_cpu_budget_per_player_per_tick": round(ms_per_player, 3),
    }

profiles = [
    {"name": "tactical_fps_5v5", "players_per_match": 10, "snapshot_rate_hz": 64,
     "bits_per_relevant_entity": 260, "server_p99_tick_budget_ms": 12},
    {"name": "battle_royale_100", "players_per_match": 100, "snapshot_rate_hz": 20,
     "bits_per_relevant_entity": 180, "max_full_detail_entities_per_client": 64,
     "server_p99_tick_budget_ms": 38},
]
for pr in profiles:
    print(estimate(pr))
`]
        ]
      },
      {
        id: 'gd01-t8',
        title: '2.3 Self-Determination Theory and Flow Calibration',
        lead: 'Motivation is designable and measurable. Self-Determination Theory explains why players stay; flow theory explains why encounters feel tense rather than unfair or trivial.',
        h4: [
          ['Autonomy, competence and relatedness',
           "Self-Determination Theory identifies three intrinsic needs. Autonomy means meaningful choices with trade-offs rather than a single optimal upgrade path; competence means clear feedback linking effort to mastery, visible skill ceilings and learnable enemy patterns; relatedness means cooperation, shared goals and social recognition. Extrinsic rewards like daily login streaks can crowd out intrinsic play: when rewards stop, players who played only for the streak leave immediately."],
          ['The flow channel is narrow',
           "Flow occurs when perceived challenge matches perceived skill. Challenge rising faster than skill produces anxiety and rage-quits; skill rising faster than challenge produces boredom. Games manage this through difficulty curves, encounter modifiers and adaptive matchmaking. Measure skill from behaviour (accuracy, dodge rate, decision latency under pressure) rather than self-report. Onboarding bots that secretly play worse teach players false timing cues that break later against real opponents."],
          ['Dynamic difficulty without patronising',
           "Hidden rubber-banding that visibly cheats, such as enemies suddenly ignoring reload timers or bullets curving into cover, destroys perceived fairness and therefore competence. Prefer transparent adaptive levers: director pacing that adjusts spawn timing and resource drops within fixed combat rules, optional assist modes clearly labelled, or matchmaking MMR updates using Elo/Glicko-style ratings that converge over 15 to 30 games. Keep any adaptive damage scaling within narrow bands like ±10% and never alter it mid-duel."]
        ],
        code: [
          ['python', `#!/usr/bin/env python3
"""Track player skill with an Elo-style rating and map performance to flow bands."""
import math

def expected_score(rating, opponent_rating):
    return 1.0 / (1.0 + 10 ** ((opponent_rating - rating) / 400.0))

def update_rating(rating, opponent_rating, score, games_played):
    # Higher K for placement matches, lower K once settled
    k = 64 if games_played < 10 else 24
    return rating + k * (score - expected_score(rating, opponent_rating))

def flow_band(challenge_rating, skill_rating, width=160):
    diff = challenge_rating - skill_rating
    if diff > width:
        return "anxiety"
    if diff < -width:
        return "boredom"
    return "flow"

if __name__ == "__main__":
    rating = 1200.0
    bands = []
    encounters = [(1220, 1.0), (1300, 0.0), (1310, 1.0), (1450, 0.0), (1180, 1.0), (1190, 1.0)]
    for i, (diff, outcome) in enumerate(encounters, 1):
        rating = update_rating(rating, diff, outcome, i - 1)
        band = flow_band(diff, rating)
        bands.append((i, round(rating), band))
    print(bands)
`],
          ['json', `{
  "flow_calibration": {
    "mmr": {
      "initial_rating": 1200,
      "placement_matches": 10,
      "k_placement": 64,
      "k_standard": 24,
      "uncertainty_glicko_rd_initial": 350,
      "uncertainty_floor": 50
    },
    "challenge_bands_mmr_delta": {
      "boredom_threshold": -160,
      "flow_target_min": -90,
      "flow_target_max": 90,
      "anxiety_threshold": 160
    },
    "director_levers": {
      "allowed": ["spawn_interval_scale", "resource_drop_weight", "patrol_group_size"],
      "forbidden": ["enemy_max_hp_mid_fight", "player_damage_taken_mult_mid_fight"],
      "spawn_interval_scale_range": [0.85, 1.2]
    },
    "fairness_telemetry": {
      "deaths_within_3s_of_spawn_flag": true,
      "unavoidable_damage_combo_window_ms": 350,
      "offender_repetition_threshold": 3
    }
  }
}`]
        ]
      },
      {
        id: 'gd01-t9',
        title: '2.4 Progression Curves, Economy Sources and Sinks',
        lead: 'Progression curves govern perceived pace; economy sources and sinks govern long-term value. Bad curve maths creates either grind walls or hyperinflated currencies within weeks.',
        h4: [
          ['XP curves versus power curves',
           "Level thresholds commonly follow a quadratic or power curve such as xp(n) = round(base * n^1.5), which stretches late levels without exploding linearly. Keep combat power growth much flatter than XP cost: if player power doubles every ten levels while XP cost quadruples, high-level players trivialise all old content and new players face insurmountable stat gaps in PvP. Use horizontal progression, side-grades and build variety for veterans instead of uncapped vertical stats."],
          ['Faucets, sinks and currency velocity',
           "Every currency needs explicit sources (faucets) and sinks, tracked separately: soft currency from quests versus shop sinks like crafting, repairs and respec fees. If sources exceed sinks over weeks, prices in player markets rise and new players cannot afford starter upgrades. A healthy economy tracks currency velocity (share of circulating supply spent per week) and median balance percentiles, not just mean balance, because a tiny fraction of billionaires skews the mean while median players stay poor."],
          ['Pity timers and reward schedules',
           "Pure independent drop rolls with 1% probability leave 36.6% of players dry after 100 pulls ((1 - 0.01)^100 = 0.366), producing betrayal stories that spread faster than good reviews. Add hard pity at a published cap (for example guaranteed rare item by pull 90, soft pity ramp starting at 74) and store pity counters server-side in the transactional ledger. Variable-ratio schedules drive engagement but must respect spending caps, local gambling regulations and probability disclosure laws in jurisdictions such as China, Belgium and the Netherlands."]
        ],
        code: [
          ['python', `#!/usr/bin/env python3
"""Generate an XP threshold table and check time-to-level pacing."""
import json

BASE = 100
EXPONENT = 1.5
XP_PER_MINUTE_EARLY = 120
XP_PER_MINUTE_LATE = 300

def cumulative_xp(level, base=BASE, exp=EXPONENT):
    if level <= 1:
        return 0
    return int(round(base * ((level - 1) ** exp)))

def marginal_xp(level):
    return cumulative_xp(level + 1) - cumulative_xp(level)

if __name__ == "__main__":
    rows = []
    for lvl in [1, 2, 5, 10, 20, 30, 50]:
        cost = marginal_xp(lvl)
        rate = XP_PER_MINUTE_EARLY if lvl < 15 else XP_PER_MINUTE_LATE
        rows.append({
            "level": lvl,
            "cumulative_xp": cumulative_xp(lvl),
            "next_level_cost": cost,
            "minutes_at_typical_rate": round(cost / rate, 2),
        })
    print(json.dumps(rows, indent=2))
`],
          ['sql', `-- Daily faucet/sink balance per currency, excluding internal admin adjustments
WITH ledger_daily AS (
    SELECT
        currency_code,
        occurred_at::date AS day,
        reason_code,
        SUM(amount) AS net_amount,
        SUM(amount) FILTER (WHERE amount > 0) AS granted,
        SUM(-amount) FILTER (WHERE amount < 0) AS spent
    FROM currency_ledger
    WHERE occurred_at >= CURRENT_DATE - INTERVAL '30 days'
      AND reason_code <> 'admin_grant_unclassified'
    GROUP BY currency_code, occurred_at::date, reason_code
)
SELECT
    currency_code,
    day,
    SUM(granted) AS total_source,
    SUM(spent) AS total_sink,
    ROUND(SUM(spent) / NULLIF(SUM(granted), 0), 3) AS sink_to_source_ratio,
    SUM(net_amount) AS net_inflation
FROM ledger_daily
GROUP BY currency_code, day
ORDER BY day DESC, currency_code;
`]
        ]
      },
      {
        id: 'gd01-t10',
        title: '2.5 Onboarding Funnels and First-Session Retention',
        lead: 'Most player loss happens before minute ten. A measured onboarding funnel reveals whether players bounce on downloads, shaders, account creation, tutorials or the first real defeat.',
        h4: [
          ['First ten minutes are a sequence of drops',
           "Break first-session flow into timed milestones: install finished, first launch, shader compilation or first-playable scene ready, account or guest sign-in done, movement tutorial done, first combat encounter resolved, first reward equipped and second session activity started. Compute both conversion percentage between adjacent steps and median time spent between them. A 92% step conversion with a 4-minute median gap is a pacing problem; a 55% conversion on one step is a blocking defect or confused design."],
          ['Teach through constrained play',
           "Players retain mechanics they discover by doing, not paragraphs of modal text. Introduce one verb at a time in a safe space where its use is immediately rewarded: place a gap that requires jumping, put the jump prompt next to the gap and never explain crafting until the player picks up two craftable materials. Keep time to first meaningful input under 15 seconds and time to first fun (the first deliberate skill expression) under 90 seconds. Offer skip options for returning players detected via account flags."],
          ['Cohort retention needs honest denominators',
           "Define Day-N retention explicitly: among new users who first played on date D, what fraction had a qualifying play session on calendar date D+N (or in a rolling 24-hour window)? Never mix timezones across regions silently; bucket by a fixed reporting timezone like UTC or by player local date consistently. Segment by acquisition channel, country, device tier and FTUE completion, because a tutorial crash on low-RAM Android phones depresses Day-1 retention long before it shows up as a bug ticket."]
        ],
        code: [
          ['json', `{
  "ftue_steps": [
    {"id": "boot_done", "max_target_seconds": 45, "skippable": false},
    {"id": "move_learned", "verb": "move_and_sprint", "min_actions": 12, "max_target_seconds": 90},
    {"id": "jump_learned", "verb": "jump", "obstacle_meters": 2.4, "max_target_seconds": 120},
    {"id": "attack_learned", "verb": "light_attack", "target_dummies": 2, "max_target_seconds": 180},
    {"id": "dodge_learned", "verb": "dodge", "telegraphed_swings": 3, "max_target_seconds": 270},
    {"id": "first_reward_equipped", "item_id": "wpn_starter_upg_01", "max_target_seconds": 480}
  ],
  "telemetry": {
    "step_started_event": "ftue_step_started",
    "step_completed_event": "ftue_step_completed",
    "abort_event": "ftue_step_abandoned",
    "required_properties": ["step_id", "session_id", "device_tier", "install_source", "country"]
  },
  "skip_rules": {
    "returning_account_can_skip": true,
    "failed_attempts_before_optional_hint": 3
  }
}`],
          ['sql', `-- Day-1 and Day-7 retention for recent install cohorts, UTC-bucketed
WITH installs AS (
    SELECT player_id, MIN((server_ts AT TIME ZONE 'UTC')::date) AS install_date
    FROM player_sessions
    GROUP BY player_id
),
active_days AS (
    SELECT DISTINCT player_id, (server_ts AT TIME ZONE 'UTC')::date AS active_date
    FROM player_sessions
    WHERE session_duration_seconds >= 60
)
SELECT
    i.install_date,
    COUNT(DISTINCT i.player_id) AS cohort_size,
    ROUND(100.0 * COUNT(DISTINCT d1.player_id) / COUNT(DISTINCT i.player_id), 2) AS d1_retention_pct,
    ROUND(100.0 * COUNT(DISTINCT d7.player_id) / COUNT(DISTINCT i.player_id), 2) AS d7_retention_pct
FROM installs i
LEFT JOIN active_days d1
  ON d1.player_id = i.player_id AND d1.active_date = i.install_date + 1
LEFT JOIN active_days d7
  ON d7.player_id = i.player_id AND d7.active_date = i.install_date + 7
WHERE i.install_date BETWEEN CURRENT_DATE - 21 AND CURRENT_DATE - 7
GROUP BY i.install_date
ORDER BY i.install_date;
`]
        ]
      }
    ]
  }
  // __MORE__
];
