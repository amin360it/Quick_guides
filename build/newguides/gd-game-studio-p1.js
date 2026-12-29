'use strict';
module.exports = [
  {
    id: 'gd14-c1',
    title: '1 · Studio Disciplines and Team Topology',
    lead: 'A game studio ships a living service, not a one-off binary. This chapter maps the disciplines that must own code, content, infrastructure and player trust, then shows how to wire them into a topology that scales from a single pod to a global organization without creating handoff dead zones.',
    topics: [
      {
        id: 'gd14-t1',
        title: '1.1 Core disciplines and ownership boundaries',
        lead: 'Clear ownership prevents the "every outage is everyone\'s problem" trap by assigning explicit systems, on-call duties and decision rights to each discipline.',
        h4: [
          ['Discipline map for a live game',
           'A production game studio typically splits into gameplay/client, engine/platform, game-server simulation, backend services, data/analytics, infrastructure/SRE, security/anti-cheat, QA, live operations and player support. Each owns a deployable surface and an error budget. For a billion-account platform the source conversation adds network engineering and 24/7 operations as first-class teams, because latency and incident response dominate player-perceived quality more than feature velocity once concurrency reaches hundreds of thousands.'],
          ['Interfaces between teams',
           'Ownership only works when interfaces are explicit. Game-server engineering publishes a tick-rate and packet-budget contract; backend owns account, inventory and purchase APIs with versioned schemas; infra owns cluster capacity and rollout tooling. A written RACI per system (responsible, accountable, consulted, informed) avoids the common failure where matchmaking blames "the servers" while SRE lacks authority to change the allocator. Store the RACI next to the service repo so it ships with the code.'],
          ['Decision rights and escalation',
           'Define who can block a release: security can veto on a known exploit, SRE on error-budget exhaustion, QA on certification blockers. Day-to-day decisions stay with the owning team; cross-cutting calls (economy rebalance, regional launch) go to a weekly production council with a single chair. Escalation paths must name roles, not people, so a holiday in one region does not stall a sev-1 affecting 1,000,000 concurrent players.']
        ],
        code: [
          ['yaml', `# ownership/raci.yaml - shipped with the service repo
service: matchmaking
owner_team: backend-matchmaking
oncall_rotation: matchmaker-primary
error_budget_policy: sre/platform
stakeholders:
  - team: game-server
    role: consulted        # tick budget, region affinity
  - team: security
    role: accountable      # authz, rate limits, abuse
  - team: live-ops
    role: informed         # event toggles, queue rules
release_gates:
  - qa_certified
  - slo_burn_rate_below_2x
  - security_review_signed
escalation:
  sev1_page: [oncall_rotation, sre-primary, studio-duty-director]
  decision_sla_minutes: 15`],
          ['json', `{
  "team": "game-server",
  "mission": "Authoritative simulation at fixed tick with deterministic recovery",
  "owns": ["match-sim", "netcode", "replay-recorder"],
  "slos": {
    "tick_overrun_p99_ms": 8.3,
    "crash_free_matches_pct": 99.99
  },
  "interfaces": {
    "backend": {"contract": "grpc://match-results.v2", "versioning": "semver"},
    "infra": {"contract": "agones-allocation-v1", "capacity_signal": "desired_ready_buffer"}
  },
  "paging": {"primary": "pd:game-server", "secondary": "pd:sre-games"}
}`]
        ]
      },
      {
        id: 'gd14-t2',
        title: '1.2 Pod topology and reporting lines',
        lead: 'Small cross-functional pods ship features end to end, while horizontal chapters keep standards consistent across pods as headcount grows.',
        h4: [
          ['Feature pods with embedded roles',
           'A pod owns a player-facing slice such as "ranked matchmaking" or "battle pass" and contains a gameplay engineer, a backend engineer, a QA analyst, a data analyst and a product/designer. Embedding avoids the queueing delay of centralized QA or data teams. For a live shooter, a pod also keeps a named SRE partner so deploys and rollbacks are rehearsed, not improvised during a 1M-concurrent peak.'],
          ['Horizontal chapters and guilds',
           'Chapters (client, backend, infra, security, art-tech) set hiring bars, tooling and review standards across pods. A weekly guild reviews cross-cutting incidents: e.g. a desync bug found by the matchmaking pod becomes a netcode chapter action item. This matrix keeps autonomy without forking build systems, logging formats or incident severity definitions, which would make global operations unmanageable.'],
          ['Scaling the org chart',
           'Around 30 engineers, one director can span pods. Past ~80, add group leads per discipline and a dedicated release management function. Past 300, split by franchise or region but keep a single platform org for identity, payments and telemetry so a billion accounts remain one canonical record. The anti-pattern is cloning the whole stack per region, which multiplies security surface and makes cross-region play impossible.']
        ],
        code: [
          ['yaml', `# org/pods/ranked.yaml
pod: ranked-matchmaking
mission: "Fair, low-latency ranked matches for 1M concurrent players"
members:
  - {name: "lead", discipline: gameplay, fte: 1.0}
  - {name: "be-1", discipline: backend, fte: 1.0}
  - {name: "be-2", discipline: backend, fte: 1.0}
  - {name: "sre-partner", discipline: sre, fte: 0.3}
  - {name: "qa-embed", discipline: qa, fte: 1.0}
  - {name: "analyst", discipline: data, fte: 0.5}
kpis:
  d1_retention_delta_pct: 0.5
  match_found_p95_s: 8
  crash_free_sessions_pct: 99.95
dependencies: [identity, anti-cheat, game-server-fleet]`],
          ['ts', `type Discipline =
  | "gameplay" | "game-server" | "backend" | "infra"
  | "security" | "sre" | "qa" | "data" | "live-ops";

interface Pod {
  name: string;
  mission: string;
  maxEngineers: number; // keep pods small: 6-10
  oncall: string;       // pagerduty schedule id
  services: string[];   // repos this pod can deploy
}

function canDeploy(pod: Pod, service: string, errorBudgetBurn: number): boolean {
  const owns = pod.services.includes(service);
  const budgetHealthy = errorBudgetBurn < 2.0; // 2x burn blocks release
  return owns && budgetHealthy;
}

export const ranked: Pod = {
  name: "ranked-matchmaking",
  mission: "Fair low-latency matches globally",
  maxEngineers: 8,
  oncall: "pd:ranked-primary",
  services: ["matchmaker", "mmr-service", "queue-worker"],
};`]
        ]
      },
      {
        id: 'gd14-t3',
        title: '1.3 Staffing ratios and capacity planning',
        lead: 'Headcount ratios drift over time; explicit ratios tied to service count and player scale keep QA, SRE and security from becoming bottlenecks.',
        h4: [
          ['Baseline ratios by stage',
           'Early stage (10-30 people): roughly 60% engineering, 15% art/design, 15% QA, 10% ops/community. At live-service scale (200+), SRE should be ~10% of engineering and security ~5%, otherwise incident load consumes feature teams. For a platform targeting 99.99% availability (52 minutes downtime/year) you cannot treat SRE as "developers who also deploy"; on-call rotation math requires at least 8 engineers for a sustainable 24/7 follow-the-sun rota.'],
          ['Capacity model for headcount',
           'Plan capacity from measurable drivers: number of deployable services, supported platforms, concurrent regions, and monthly incident volume. A rule of thumb: one SRE per 8-12 production services, one QA automation engineer per 2 feature pods, one security engineer per 25 backend engineers. Revisit quarterly using actual pager load and defect escape rate rather than gut feel.'],
          ['Hiring against the rollout plan',
           'Tie hiring to the five-stage rollout: foundation (1k concurrent) needs generalists; regional expansion (100k) needs dedicated DB and network engineers; global expansion (1M) needs 24/7 NOC and live-ops producers. Hiring a full anti-cheat team before you have authoritative servers is wasted spend; hiring it after a cheating wave hits front-page news is too late. Sequence roles to the risk they retire.']
        ],
        code: [
          ['python', `# capacity/headcount_model.py
from dataclasses import dataclass

@dataclass
class StudioInputs:
    engineers: int
    services: int
    regions: int
    target_availability: float  # e.g. 0.9999

def recommend(inputs: StudioInputs) -> dict:
    sre = max(8, (inputs.services + 11) // 12)  # min 8 for 24/7 rota
    sec = max(2, (inputs.engineers + 24) // 25)
    qa_auto = max(2, inputs.engineers // 10)
    noc = 12 if inputs.regions >= 3 else 4      # follow-the-sun
    if inputs.target_availability >= 0.9999 and sre < 8:
        raise ValueError("99.99% target requires >=8 SRE for sustainable on-call")
    return {"sre": sre, "security": sec, "qa_automation": qa_auto, "noc": noc}

print(recommend(StudioInputs(engineers=120, services=36, regions=4,
                             target_availability=0.9999)))`],
          ['yaml', `# plan/hiring-by-stage.yaml
stages:
  - name: foundation
    concurrent_players: 1000
    regions: 2
    hires: [generalist-backend, gameplay-netcode, sre-generalist]
  - name: regional-expansion
    concurrent_players: 100000
    regions: 3
    hires: [dba, network-engineer, qa-automation, live-ops-producer]
  - name: global-expansion
    concurrent_players: 1000000
    regions: 5
    hires: [noc-analyst-x12, security-engineer-x3, anti-cheat-engineer-x2]
  - name: hyperscale
    concurrent_players: 10000000
    regions: 6
    hires: [capacity-planner, data-engineer, release-manager]
  - name: billion-accounts
    concurrent_players: 100000000
    regions: 8
    hires: [privacy-counsel, fraud-ops, regional-sre-leads]`]
        ]
      },
      {
        id: 'gd14-t4',
        title: '1.4 RACI for incidents and releases',
        lead: 'Incidents and releases fail in the gaps between teams; a RACI matrix makes the gap visible before a 3 a.m. outage does.',
        h4: [
          ['Incident RACI',
           'For a sev-1 (matchmaking down, purchases failing) the incident commander (IC) is accountable, the owning service team is responsible for mitigation, SRE is consulted on infra levers, comms/community is informed and posts status. One person holds the IC role at a time; rotating it weekly trains the bench. The IC has authority to halt a rollout or fail over a region without waiting for consensus, because a 10-minute delay at 1M concurrent is 10M player-minutes lost.'],
          ['Release RACI',
           'Releases need a different matrix: the feature pod is responsible for the artifact, QA is accountable for the go/no-go signal, SRE owns the deploy mechanics, security signs off on privileged changes, and live-ops confirms event calendars do not conflict. Codify this as a checklist in the pipeline so a missing sign-off blocks the promotion automatically rather than relying on a chat message.'],
          ['Keeping RACI alive',
           'A stale RACI is worse than none because it creates false confidence. Review it after every major incident postmortem and every reorg. Store it in version control, require CODEOWNERS approval from the affected leads, and render it in the studio handbook. When a team is renamed or merged, a failing linter on the RACI file forces the update the same day.']
        ],
        code: [
          ['yaml', `# runbooks/raci-incident.yaml
incident:
  sev1:
    incident_commander: {role: accountable, source: rotation:sre-ic}
    service_owner:      {role: responsible, source: service.owner_team}
    sre_oncall:         {role: consulted,   source: rotation:sre-primary}
    security_oncall:    {role: consulted,   when: "suspected exploit or data breach"}
    community_comms:    {role: informed,    sla: "status page update <= 10 min"}
    studio_director:    {role: informed,    when: "player impact > 100k or revenue impact"}
  sev2:
    incident_commander: {role: responsible, source: service.owner_team}
    sre_oncall:         {role: consulted}
  authority:
    ic_can: [halt_rollout, failover_region, revoke_feature_flag, page_any_team]`],
          ['ts', `interface RaciRow {
  activity: string;
  responsible: string;
  accountable: string;
  consulted: string[];
  informed: string[];
}

const releaseRaci: RaciRow[] = [
  { activity: "Build artifact", responsible: "feature-pod", accountable: "tech-lead",
    consulted: ["sre"], informed: ["qa"] },
  { activity: "Cert & regression", responsible: "qa", accountable: "qa-lead",
    consulted: ["feature-pod"], informed: ["live-ops"] },
  { activity: "Production deploy", responsible: "sre", accountable: "sre-lead",
    consulted: ["feature-pod", "security"], informed: ["support", "community"] },
  { activity: "Go/No-Go", responsible: "producer", accountable: "studio-director",
    consulted: ["qa-lead", "sre-lead", "security"], informed: ["all-hands"] },
];`]
        ]
      },
      {
        id: 'gd14-t5',
        title: '1.5 Working agreements and communication channels',
        lead: 'Tooling is easy; agreements about response times, meeting load and decision logs are what keep a 24/7 studio coherent across time zones.',
        h4: [
          ['Channel taxonomy',
           'Separate channels by urgency and audience: pager for sev-1/2, incident Slack/Teams channel per event, release channel for deploy notices, #player-signals for support/telemetry summaries, and async design docs for decisions. Mixing pager traffic into general chat guarantees missed pages. For a global studio, every incident channel name includes region and timestamp (`inc-2026-12-29-eu-matchmaking`) so handover across shifts is mechanical.'],
          ['Response-time agreements',
           'Write down expected response times: page ack < 5 minutes, sev-1 comms update every 15 minutes, pull-request review < 4 business hours, design-doc comment < 24 hours. These are agreements, not aspirations; measure them. If a team routinely misses PR review SLA, the fix is smaller PRs or more reviewers, not louder reminders.'],
          ['Decision logging',
           'Every cross-team decision gets a short ADR (architecture/agent decision record) in the repo: context, options, decision, consequences, owner, review date. This prevents re-litigating "why did we pick Kafka over direct DB writes for match results" six months later. ADRs are cheap, searchable and survive reorgs; chat threads do not.']
        ],
        code: [
          ['markdown', `# ADR-0014: Match results via durable event queue

- Status: accepted
- Date: 2026-12-29
- Owners: backend-matchmaking, data-platform
- Review: 2027-06-01

## Context
Match servers must report results for 1M concurrent players (10k matches
at 100 players/match). Direct DB writes caused lock contention during a
load test at 150k writes/min.

## Decision
Publish match-result events to Kafka topic \`match.results.v2\` (partitioned
by region+match_id). A consumer group writes idempotently to PostgreSQL.

## Consequences
+ Survives DB failover (RPO near-zero with replicated log).
+ Replayable for analytics backfill.
- Adds queue operations burden; SRE owns broker SLO (99.99%).`],
          ['yaml', `# comms/working-agreements.yaml
channels:
  pager: {tool: pagerduty, use: "sev1-sev2 only", ack_sla_min: 5}
  incident: {tool: slack, naming: "inc-YYYYMMDD-region-system", update_sla_min: 15}
  release: {tool: slack, name: "#release-train", noisy: false}
  design: {tool: docs-repo, format: "ADR markdown", review_sla_hours: 24}
meetings:
  daily_pod_sync_min: 15
  weekly_prod_council_min: 45
  incident_review_weekly_min: 60
quiet_hours:
  policy: "no-meeting blocks per region; pager exempt"
  handover: "follow-the-sun, written handoff note required"`]
        ]
      }
    ]
  },
