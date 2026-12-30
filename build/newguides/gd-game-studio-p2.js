'use strict';
module.exports = [
  {
    id: 'gd14-c2',
    title: '2 · Pre-Production, Pillars and Vertical Slice',
    lead: 'Pre-production turns a fantasy pitch into testable promises: what the player does every minute, what technology must prove, and which risks can kill the project. This chapter frames pillars, prototypes, and the vertical slice as contracts that gate real production spend.',
    topics: [
      {
        id: 'gd14-t6',
        title: '2.1 Creative pillars and non-negotiables',
        lead: 'Pillars are the few promises the game must keep; they constrain design, tech and content decisions when trade-offs get ugly.',
        h4: [
          ['Defining measurable pillars',
           'A pillar like "fast, fair gunplay" is too vague until you attach numbers: time-to-kill band, input-to-hit feedback under 100 ms perceived, no pay-to-win stat delta. Three to five pillars are enough; more becomes a wishlist. Each pillar should name a player-facing outcome, a measurable proxy and a design veto. When a proposed feature violates a pillar, the veto wins unless the pillar itself is formally revised.'],
          ['Technical pillars alongside creative ones',
           'Live games need technical pillars with equal weight: authoritative server simulation, 99.99% login availability, reconnect within 30 seconds, cross-region party play under 120 ms RTT for matched regions. Writing these next to creative pillars forces early conversations about netcode, server fleet cost and data ownership instead of discovering them in beta when a billion-account identity system is already implied.'],
          ['Pillar drift detection',
           'Pillars rot quietly as content accumulates. Add pillar reviews to milestone gates: show telemetry or playtest evidence that each pillar still holds. If "matches start in under 8 seconds p95" was a pillar but queue times creep to 20 seconds at scale, that is a pillar breach, not a minor tuning issue. Track pillar metrics on the same dashboard as revenue so product pressure cannot silently override them.']
        ],
        code: [
          ['yaml', `# design/pillars.yaml
version: 1
pillars:
  - id: P1
    name: "Fair competitive play"
    player_promise: "Skill decides outcomes, not spend"
    metric: {name: ranked_winrate_pay_delta, target: "<= 1%"}
    veto: "No purchasable stat advantage in ranked modes"
  - id: P2
    name: "Fast re-entry"
    player_promise: "I can get back into a match quickly"
    metric: {name: match_found_p95_s, target: "<= 8"}
    veto: "No feature that adds >2s to matchmaking p95"
  - id: P3
    name: "Always authoritative"
    player_promise: "Hits and inventory are trustworthy"
    metric: {name: desync_reports_per_10k_matches, target: "<= 2"}
    veto: "No client-authoritative damage or inventory"`],
          ['json', `{
  "milestone_gate": "vertical-slice",
  "pillar_review": [
    {"pillar": "P1", "evidence": "loadtest_report_2026-12-20.pdf", "status": "pass"},
    {"pillar": "P2", "evidence": "queue_simulation.csv", "status": "pass"},
    {"pillar": "P3", "evidence": "netcode_audit.md", "status": "risk",
     "note": "client-side hit-reg under 150ms RTT; move to server rewind"}
  ],
  "decision": "conditional_pass",
  "actions": [
    {"owner": "game-server", "task": "server rewind prototype", "due": "2027-01-15"}
  ]
}`]
        ]
      },
      {
        id: 'gd14-t7',
        title: '2.2 Prototyping and kill criteria',
        lead: 'Prototypes answer the riskiest questions cheaply; kill criteria decide in advance what evidence means stop, pivot or proceed.',
        h4: [
          ['Risk-ranked prototype backlog',
           'List unknowns by risk to pillars: netcode feel under 150 ms RTT, 100-player server tick stability, matchmaking fairness at low population, mobile thermal throttling. Build the scariest prototype first, not the prettiest. A two-week throwaway that proves server-authoritative rewind feels bad is worth more than two months of polished menus on a doomed control model.'],
          ['Kill criteria written up front',
           'For each prototype define pass/fail numbers before building: "if p99 tick overrun exceeds 8.3 ms at 100 players on target hardware, the simulation model fails." Pre-committed criteria protect the team from sunk-cost bias. Kill does not mean the company fails; it means this approach failed and the next prototype starts with learned constraints.'],
          ['Evidence format',
           'A prototype review packet includes: hypothesis, method, raw metrics, player/QA observations, cost to productionize, and a recommendation. Keep it short (2-4 pages) but numeric. "Felt okay" is not evidence; "7/10 playtesters reported delayed hit feedback above 120 ms RTT, matching 140 ms input-to-damage timeline" is evidence.']
        ],
        code: [
          ['yaml', `# prototypes/netcode-rewind.yaml
prototype: netcode-rewind
owner: game-server
duration_days: 10
hypothesis: "Server rewind preserves fair hit-reg up to 150ms RTT"
kill_criteria:
  - metric: tick_overrun_p99_ms
    fail_if: "> 8.3"        # 120Hz budget
  - metric: perceived_hit_delay_ms
    fail_if: "> 120"
  - metric: cpu_per_match_core_pct
    fail_if: "> 85"
pass_criteria:
  - metric: hit_reg_accuracy_pct
    pass_if: ">= 98"
  - metric: playtest_fairness_score
    pass_if: ">= 7/10"
decision_meeting: 2027-01-20`],
          ['python', `# prototypes/evaluate.py
def evaluate(metrics: dict, spec: dict) -> str:
    for rule in spec["kill_criteria"]:
        name, expr = rule["metric"], rule["fail_if"]
        val = metrics[name]
        op, threshold = expr.split()
        threshold = float(threshold)
        failed = (op == ">" and val > threshold) or (op == "<" and val < threshold)
        if failed:
            return f"KILL: {name}={val} {expr}"
    for rule in spec["pass_criteria"]:
        name, expr = rule["metric"], rule["pass_if"]
        val = metrics[name]
        op, threshold = expr.split()
        threshold = float(threshold.replace("/10", ""))
        ok = (op == ">=" and val >= threshold) or (op == "<=" and val <= threshold)
        if not ok:
            return f"PIVOT: {name}={val} did not meet {expr}"
    return "PASS: promote to vertical slice"

print(evaluate(
    {"tick_overrun_p99_ms": 6.1, "perceived_hit_delay_ms": 95,
     "cpu_per_match_core_pct": 61, "hit_reg_accuracy_pct": 99.1,
     "playtest_fairness_score": 8},
    {"kill_criteria": [{"metric": "tick_overrun_p99_ms", "fail_if": "> 8.3"}],
     "pass_criteria": [{"metric": "hit_reg_accuracy_pct", "pass_if": ">= 98"}]}
))`]
        ]
      },
      {
        id: 'gd14-t8',
        title: '2.3 Vertical slice definition',
        lead: 'A vertical slice is production-quality in one narrow cut of the game, proving the full pipeline from art to server to telemetry.',
        h4: [
          ['Slice scope and "production quality"',
           'The slice should include one map/level, one core loop, one enemy/mode, shipping-quality UI, networked play, telemetry, and a real build pipeline. "Greybox but fun" is a prototype; a vertical slice proves the team can ship at the bar you intend to keep. For a multiplayer shooter that means one mode, 100 players per match, authoritative server, matchmaking, reconnect, and a store purchase flow in sandbox.'],
          ['End-to-end pipeline proof',
           'The slice must pass through the same path a release will: source control, content build, automated tests, staged deploy, canary, metrics dashboard, crash reporting. If the slice is built with hand-copied files and ad-hoc servers, it proved the game idea but not the studio\'s ability to operate it. The first slice is where you discover that your 2 GB texture import breaks CI on Windows agents.'],
          ['Slice acceptance review',
           'Review the slice against pillars, performance budgets, and operational readiness. Capture a baseline: frame time, server tick cost, memory, build size, build time, crash rate. These baselines become regression thresholds for production. A slice that looks great but takes 90 minutes to build and crashes 2% of sessions is not a green light; it is a backlog of production risks with numbers attached.']
        ],
        code: [
          ['yaml', `# milestones/vertical-slice.yaml
slice: "TDM 8v8 - Harbor map"
must_include:
  - one_map: harbor_v1
  - one_mode: team_deathmatch_8v8
  - authoritative_server: true
  - matchmaking: true
  - reconnect_within_s: 30
  - store_sandbox_purchase: true
  - telemetry_events: [match_start, match_end, purchase, crash]
  - ci_pipeline: green
performance_baselines:
  client_fps_p5: 60
  server_tick_p99_ms: 8.3
  build_time_min: 25
  crash_free_sessions_pct: 99.5
reviewers: [creative-director, tech-director, sre-lead, qa-lead]`],
          ['bash', `#!/usr/bin/env bash
# verify-slice.sh - gate the vertical slice on measurable baselines
set -euo pipefail
REPORT=build/slice-metrics.json

jq -e '.client_fps_p5 >= 60' "$REPORT"
jq -e '.server_tick_p99_ms <= 8.3' "$REPORT"
jq -e '.build_time_min <= 25' "$REPORT"
jq -e '.crash_free_sessions_pct >= 99.5' "$REPORT"
jq -e '.matchmaking_p95_s <= 8' "$REPORT"

echo "vertical slice baselines: PASS"
# record baseline for future regression gates
cp "$REPORT" baselines/vertical-slice-$(date +%F).json`]
        ]
      },
      {
        id: 'gd14-t9',
        title: '2.4 Production planning and content pipelines',
        lead: 'Production is a factory: content must flow from DCC tools to engine to build with predictable cost and measurable throughput.',
        h4: [
          ['Content budget and naming',
           'Define budgets before mass production: triangles per character LOD, texture memory per map, audio seconds per level, max draw calls. Enforce with import validators in CI. Naming conventions (`CH_Hero_Skin01_D`, `SFX_Weapon_Rifle_Fire_01`) are not pedantry; they make automated build steps, localization export and crash-log symbolication possible at scale.'],
          ['DCC-to-engine pipeline',
           'Artists work in DCC tools (Blender/Maya/Substance) but the engine consumes cooked assets. The pipeline needs deterministic import rules, a cooker, and a validation step that fails on missing LODs, oversized textures, or broken references. Cache cooked outputs by content hash so a 20 GB asset library does not rebuild from scratch on every CI run.'],
          ['Throughput tracking',
           'Measure pipeline health: asset import failures per week, average cook time, rework rate, and time from "asset done in DCC" to "playable in build". If cook time grows from 20 to 90 minutes over six months, production velocity silently collapses. Treat the content pipeline as a product owned by a tools engineer, not as a side task.']
        ],
        code: [
          ['python', `# tools/validate_asset.py
import json, sys, pathlib

BUDGETS = {
    "character": {"max_tris_lod0": 60000, "max_texture_mb": 32},
    "weapon":    {"max_tris_lod0": 15000, "max_texture_mb": 8},
}

def validate(manifest_path: str) -> list[str]:
    m = json.loads(pathlib.Path(manifest_path).read_text())
    b = BUDGETS[m["type"]]
    errors = []
    if m["tris_lod0"] > b["max_tris_lod0"]:
        errors.append(f"tris_lod0 {m['tris_lod0']} > {b['max_tris_lod0']}")
    if m["texture_mb"] > b["max_texture_mb"]:
        errors.append(f"texture_mb {m['texture_mb']} > {b['max_texture_mb']}")
    if not m["name"].startswith(("CH_", "WP_", "ENV_")):
        errors.append(f"bad naming: {m['name']}")
    return errors

if __name__ == "__main__":
    errs = validate(sys.argv[1])
    for e in errs: print("ERROR:", e)
    sys.exit(1 if errs else 0)`],
          ['yaml', `# ci/content-validate.yml
name: content-validate
on:
  pull_request:
    paths: ["Assets/**", "Content/**"]
jobs:
  validate:
    runs-on: [self-hosted, windows, gpu]
    steps:
      - uses: actions/checkout@v4
        with: { lfs: true }
      - name: Validate asset budgets
        run: python tools/validate_asset.py Assets/manifest.json
      - name: Cook changed assets
        run: ./tools/cook.sh --changed-only --cache .cook-cache
      - name: Report cook stats
        run: python tools/cook_report.py --out build/cook-stats.json`]
        ]
      },
      {
        id: 'gd14-t10',
        title: '2.5 Risk register and proof points',
        lead: 'A risk register makes uncertainty visible and assignable; proof points convert the scariest risks into dated experiments.',
        h4: [
          ['Risk register structure',
           'Track each risk with id, description, probability (1-5), impact (1-5), owner, mitigation, trigger and status. Review weekly in production council. "Server scalability" is not a risk entry; "match server exceeds 8.3 ms tick p99 at 100 players on 4 vCPU" is. The score (P x I) drives priority, but any risk that threatens a pillar gets escalated regardless of probability.'],
          ['Proof points tied to milestones',
           'Every top risk needs a proof point with a date: a load test, a playtest, a certification dry run. The proof point either retires the risk or promotes it to an active problem with a plan. For the global rollout described in the source, key proof points include: 10k concurrent load test, region failover drill, anti-cheat bypass attempt, and store sandbox purchase under degraded network.'],
          ['Communicating risk upward',
           'Leadership needs a one-page risk heatmap, not a 200-row spreadsheet. Show top 10 risks, trend arrows, and the next proof point. Be explicit about unknowns: "we have not tested 150 ms RTT cross-region party play" is a useful statement. Hiding uncertainty produces confident schedules that explode at alpha.']
        ],
        code: [
          ['yaml', `# risk/register.yaml
risks:
  - id: R-001
    title: "Tick overrun at 100 players"
    probability: 3
    impact: 5
    score: 15
    owner: game-server
    trigger: "p99 tick > 8.3ms in load test"
    mitigation: "profile sim, reduce replication rate, cap actors"
    proof_point: {what: "100-player 30-min soak", due: 2027-01-15}
    status: open
  - id: R-002
    title: "Region failover drops active matches"
    probability: 2
    impact: 5
    score: 10
    owner: sre
    trigger: "any match loss during failover drill"
    mitigation: "match state checkpoint + reconnect token"
    proof_point: {what: "asia-a kill drill", due: 2027-02-01}
    status: open`],
          ['sql', `-- risk register query for the weekly production council
SELECT id, title, probability * impact AS score, owner, status, proof_due
FROM risks
WHERE status IN ('open', 'mitigating')
ORDER BY probability * impact DESC, proof_due ASC
LIMIT 10;

-- stale proof points (no update in 14 days)
SELECT id, title, owner, proof_due
FROM risks
WHERE status = 'open'
  AND proof_due < CURRENT_DATE
  AND updated_at < NOW() - INTERVAL '14 days';`]
        ]
      }
    ]
  },
  {
    id: 'gd14-c3',
    title: '3 · Milestones, Alpha, Beta and Launch',
    lead: 'Milestones turn a roadmap into enforceable gates. Alpha, beta and launch are not marketing labels; each demands specific quality bars, operational readiness and rollback plans so the team knows what "done" means under real player load.',
    topics: [
      {
        id: 'gd14-t11',
        title: '3.1 Milestone definitions and exit criteria',
        lead: 'A milestone without exit criteria is a calendar decoration; criteria must be observable, owned and binary.',
        h4: [
          ['Milestone ladder',
           'A typical ladder: prototype (risk answered), vertical slice (pipeline proven), pre-alpha (feature complete in one mode), alpha (feature complete, content incomplete, internal/closed), beta (content complete, economy tuned, external), release candidate (cert passed, rollback drilled), launch (progressive rollout). Each rung adds confidence, not just content. Skipping alpha to "save time" usually moves alpha bugs into launch where they cost 100x more.'],
          ['Exit criteria as checks',
           'Criteria must be machine-checkable where possible: crash-free sessions >= 99.5%, p95 matchmaking < 8 s, zero sev-1 defects open, store purchase success >= 99.9% in sandbox, all platform cert blockers closed. Subjective criteria ("fun") still need evidence: playtest score >= target. Publish the gate as a checklist that blocks the milestone branch promotion.'],
          ['Gate owners and waivers',
           'Every criterion has an owner who can declare pass/fail. Waivers are allowed but explicit: who approved, what risk is accepted, what follow-up date is set. A silent waiver is how known crashers ship. Keep waiver count as a metric; rising waivers mean the schedule is lying.']
        ],
        code: [
          ['yaml', `# milestones/alpha-gate.yaml
milestone: alpha
date_target: 2027-04-01
exit_criteria:
  - {id: A1, name: "Crash-free sessions", metric: crash_free_pct, op: ">=", value: 99.5, owner: qa}
  - {id: A2, name: "Matchmaking p95", metric: match_found_p95_s, op: "<=", value: 8, owner: backend}
  - {id: A3, name: "Open sev1 defects", metric: sev1_open, op: "==", value: 0, owner: qa}
  - {id: A4, name: "Purchase success sandbox", metric: purchase_success_pct, op: ">=", value: 99.9, owner: backend}
  - {id: A5, name: "Load test 10k concurrent", metric: loadtest_pass, op: "==", value: true, owner: sre}
waiver_policy:
  requires: [owner, director, risk_note, followup_date]
  max_open_waivers: 2`],
          ['python', `# milestones/check_gate.py
import json, operator, sys
OPS = {">=": operator.ge, "<=": operator.le, "==": operator.eq}

def check(gate: dict, metrics: dict) -> int:
    failed = []
    for c in gate["exit_criteria"]:
        actual = metrics[c["metric"]]
        ok = OPS[c["op"]](actual, c["value"])
        status = "PASS" if ok else "FAIL"
        print(f"[{status}] {c['id']} {c['name']}: {actual} {c['op']} {c['value']}")
        if not ok: failed.append(c["id"])
    if failed:
        print(f"GATE BLOCKED: {failed}")
        return 1
    print("GATE PASSED")
    return 0

if __name__ == "__main__":
    gate = json.load(open(sys.argv[1]))
    metrics = json.load(open(sys.argv[2]))
    sys.exit(check(gate, metrics))`]
        ]
      },
      {
        id: 'gd14-t12',
        title: '3.2 Alpha: feature completeness and load proof',
        lead: 'Alpha proves the game is feature-complete enough to test at scale; it is the first time systems meet real concurrency and ugly edge cases.',
        h4: [
          ['Feature complete, not content complete',
           'At alpha every major system exists: matchmaking, friends, store, inventory, progression, anti-cheat hooks, telemetry, reconnect. Content can be placeholder, but flows must be real. A missing reconnect flow at alpha becomes a launch-day disaster when mobile networks drop 5% of sessions. Mark each system as "implemented / stub / missing" on a single board visible to the whole studio.'],
          ['First serious load test',
           'Alpha should include a load test at a meaningful fraction of target: e.g. 10k concurrent players, 1k matches, real matchmaking and result writes. Measure tick overrun, queue depth, DB lock contention, and GC pauses. The source architecture calls out 1M concurrent as the design target; alpha proves the shape works at 1% of that, exposing bottlenecks before content masks them.'],
          ['Alpha exit review',
           'The alpha review covers stability, performance baselines, security findings, and top crash signatures. No sev-1/2 open, crash-free >= 99.5%, and a successful 30-minute soak at target concurrency. Anything waived gets a dated owner. Alpha is also when you dry-run incident command so the team practices before real players arrive.']
        ],
        code: [
          ['bash', `#!/usr/bin/env bash
# loadtest/alpha-soak.sh - 10k concurrent synthetic players
set -euo pipefail
REGION=\${1:?region}
PLAYERS=10000
DURATION_MIN=30

./tools/botswarm launch \
  --region "$REGION" \
  --players "$PLAYERS" \
  --mode tdm_8v8 \
  --duration "\${DURATION_MIN}m" \
  --ramp 5m \
  --out "reports/alpha-soak-\${REGION}.json"

jq -e '.crash_free_pct >= 99.5' "reports/alpha-soak-\${REGION}.json"
jq -e '.match_found_p95_s <= 8' "reports/alpha-soak-\${REGION}.json"
jq -e '.server_tick_p99_ms <= 8.3' "reports/alpha-soak-\${REGION}.json"`],
          ['yaml', `# milestones/alpha-scope.yaml
alpha_scope:
  systems:
    matchmaking: implemented
    reconnect: implemented
    store_sandbox: implemented
    anti_cheat_hooks: implemented
    telemetry_pipeline: implemented
    friends_party: stub        # acceptable at alpha
    ranked_seasons: stub
  load_test:
    concurrent_players: 10000
    duration_min: 30
    regions: [ap-south]
    pass:
      crash_free_pct: 99.5
      tick_p99_ms: 8.3
  blockers:
    sev1_open_max: 0
    sev2_open_max: 5`]
        ]
      },
      {
        id: 'gd14-t13',
        title: '3.3 Beta: scale, economy and live ops rehearsal',
        lead: 'Beta exposes the game to real players and real money paths; it validates scale, economy balance and the studio\'s ability to operate live.',
        h4: [
          ['Closed then open beta',
           'Closed beta limits blast radius (invites, one region) while you validate telemetry, support tooling and server capacity. Open beta stresses acquisition, store, and matchmaking at scale. Gate the move on error rates and support ticket volume, not on a date. If closed beta shows 8% purchase failures on one payment provider, open beta will turn that into a revenue and trust crisis.'],
          ['Economy and progression tuning',
           'Beta is where economy numbers meet humans. Track earn/spend rates, time-to-unlock, payer conversion, refund rate, and inventory inflation. Run economy changes through feature flags and A/B cohorts, never as silent server edits. An over-generous beta faucet that mints currency 3x intended rate will poison the live economy unless you plan a reset and communicate it clearly.'],
          ['Live-ops rehearsal',
           'Run at least one full live event in beta: schedule it, publish it, enable flags, monitor, roll back. Rehearse a hotfix deploy, a store price rollback, and a matchmaking queue throttle. Beta is the last cheap place to learn that your incident commander rota has a 6-hour gap on Sundays.']
        ],
        code: [
          ['yaml', `# liveops/events/beta-double-xp.yaml
event: beta_double_xp_weekend
owner: live-ops
schedule:
  start_utc: "2027-05-10T00:00:00Z"
  end_utc:   "2027-05-12T23:59:59Z"
flag: events.double_xp
rollout:
  - {at: "T-24h", action: "announce", channel: [inbox, social]}
  - {at: "T0", action: "flag_on", cohort: "all"}
  - {at: "T+1h", action: "check", metrics: [match_found_p95_s, purchase_success_pct]}
  - {at: "T+end", action: "flag_off"}
rollback:
  trigger: "crash_free_pct < 99.0 for 10m"
  action: "flag_off + status_page"`],
          ['sql', `-- beta economy health: earn/spend ratio by day
SELECT
  DATE(ts) AS day,
  SUM(CASE WHEN kind = 'earn' THEN amount ELSE 0 END) AS earned,
  SUM(CASE WHEN kind = 'spend' THEN amount ELSE 0 END) AS spent,
  ROUND(SUM(CASE WHEN kind='spend' THEN amount END)::numeric
      / NULLIF(SUM(CASE WHEN kind='earn' THEN amount END),0), 3) AS spend_ratio
FROM economy_ledger
WHERE ts >= CURRENT_DATE - INTERVAL '14 days'
GROUP BY 1
ORDER BY 1;

-- flag suspicious faucet (single account earning > 10x median)
WITH per_user AS (
  SELECT user_id, SUM(amount) AS earned
  FROM economy_ledger WHERE kind='earn'
    AND ts >= NOW() - INTERVAL '24 hours'
  GROUP BY user_id
)
SELECT * FROM per_user
WHERE earned > 10 * (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY earned) FROM per_user);`]
        ]
      },
      {
        id: 'gd14-t14',
        title: '3.4 Release candidates and launch readiness',
        lead: 'A release candidate is a shippable artifact; launch readiness means the studio, not just the build, can survive day one.',
        h4: [
          ['Release candidate discipline',
           'Cut an RC from a release branch, freeze features, and allow only vetted fixes. Every fix requires a defect id, risk note and retest. Version the artifact immutably (build id, commit SHA, content hash). The RC that passes cert and load tests is the one you ship; rebuilding "the same thing" from a moving branch invalidates every test you ran.'],
          ['Launch readiness review',
           'Run a cross-functional go/no-go: engineering (error budgets, on-call staffed), QA (no open launch blockers), SRE (capacity headroom >= 30%, failover drilled), security (no critical findings), live-ops (events scheduled, rollback ready), support (runbooks and macros loaded), legal/compliance (ratings, privacy notices). A single red item with no mitigation blocks launch.'],
          ['Rollback plan',
           'Define rollback before launch: what version to roll back to, how (flag, binary, config), how long it takes, and what data migrations are irreversible. Practice the rollback in staging. "We can roll back" is not a plan; "SRE runs `deploy --version 1.4.2 --region ap-south` and disables flag `ranked_v2`, verified in 7 minutes in drill" is a plan.']
        ],
        code: [
          ['yaml', `# release/rc.yaml
release_candidate:
  version: "1.5.0-rc.3"
  commit: "9f3c2ab"
  content_hash: "sha256:7b1e..."
  branch: "release/1.5"
  freeze: true
  allowed_changes: ["P0 crash", "cert blocker", "sev1 security"]
  signoff:
    qa: pending
    sre: pending
    security: pending
    live_ops: pending
rollback:
  previous_stable: "1.4.2"
  method: "flag + binary"
  max_minutes: 15
  irreversible_migrations: []`],
          ['bash', `#!/usr/bin/env bash
# release/rollback.sh - practiced rollback, not a guess
set -euo pipefail
REGION=\${1:?region}
STABLE=\${2:?stable-version}

echo "disabling risky flags in $REGION"
./tools/flagctl set ranked_v2 off --region "$REGION"
./tools/flagctl set new_matchmaker off --region "$REGION"

echo "rolling back to $STABLE"
./tools/deploy --service game-backend --version "$STABLE" --region "$REGION" --canary 5

echo "watching error budget for 5 minutes"
./tools/slo-watch --service game-backend --region "$REGION" --window 5m --burn-max 1.0
echo "rollback complete"`]
        ]
      },
      {
        id: 'gd14-t15',
        title: '3.5 Launch day war room and metrics',
        lead: 'Launch day is an operations event; a war room with clear roles and prebuilt dashboards turns chaos into controlled response.',
        h4: [
          ['War room structure',
           'Staff a physical/virtual war room for the launch window: incident commander, SRE, backend lead, game-server lead, live-ops, community/comms, support lead. One shared dashboard, one incident channel, one decision log. No side-channel fixes. The IC calls go/no-go on each rollout step; engineers execute runbooks. Rotate IC every 4 hours so judgment stays sharp during a 24-hour launch.'],
          ['Launch dashboard',
           'Show a single screen: concurrent players, match start success, matchmaking p95, crash-free sessions, purchase success, login success, tick p99, error-budget burn, and support ticket rate. Use red/yellow/green thresholds agreed before launch. If you need to debate what "bad" means during launch, you already lost time. Keep a second panel for per-region splits to catch a single-region regression.'],
          ['Comms and player trust',
           'Publish status updates on a fixed cadence (every 30 minutes during incidents, hourly during calm). Admit impact plainly: "players in EU may see slow matchmaking" is better than silence. Pre-write templates for queue delays, rollback, maintenance extension. Player trust erodes faster from silence than from a known issue with a timeline.']
        ],
        code: [
          ['yaml', `# launch/war-room.yaml
launch_window:
  start_utc: "2027-06-01T08:00:00Z"
  ic_rotation_hours: 4
roles:
  - {role: incident_commander, rotation: sre-ic}
  - {role: sre_lead, rotation: sre-primary}
  - {role: backend_lead, rotation: backend-oncall}
  - {role: gameserver_lead, rotation: gs-oncall}
  - {role: live_ops, name: "producer-on-duty"}
  - {role: comms, name: "community-lead"}
  - {role: support, name: "support-lead"}
thresholds:
  crash_free_pct: {green: ">=99.5", yellow: ">=99.0", red: "<99.0"}
  match_found_p95_s: {green: "<=8", yellow: "<=15", red: ">15"}
  purchase_success_pct: {green: ">=99.9", yellow: ">=99.0", red: "<99.0"}`],
          ['json', `{
  "dashboard": "launch-day",
  "refresh_s": 10,
  "panels": [
    {"title": "Concurrent players", "query": "sum(game_ccu{env='prod'})"},
    {"title": "Match start success", "query": "rate(match_start_ok[5m])/rate(match_start_total[5m])"},
    {"title": "Matchmaking p95 (s)", "query": "histogram_quantile(0.95, sum(rate(mm_wait_bucket[5m])) by (le))"},
    {"title": "Crash-free sessions %", "query": "100*(1 - rate(session_crash_total[15m])/rate(session_total[15m]))"},
    {"title": "Purchase success %", "query": "100*rate(purchase_ok[5m])/rate(purchase_total[5m])"},
    {"title": "Login success %", "query": "100*rate(login_ok[5m])/rate(login_total[5m])"},
    {"title": "SLO burn rate (1h)", "query": "slo:burn_rate1h{service='game-backend'}"}
  ]
}`]
        ]
      }
    ]
  }
];
