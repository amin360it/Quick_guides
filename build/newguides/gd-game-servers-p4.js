'use strict';

module.exports = [
  {
    id: 'gd11-c16',
    title: '16 · Failure Scenario: AZ or Region Outage',
    lead: 'An Availability Zone or whole region can disappear without warning. This chapter designs AZ-local survival with reserved headroom, cross-region failover with explicit policy gates, and safe client reconnection so recovery does not create a thundering herd that overloads surviving capacity.',
    topics: [
      {
        id: 'gd11-t76',
        title: '16.1 AZ Failure Domains and N-1 Capacity Math',
        lead: 'Surviving an AZ outage requires pre-provisioned headroom, not just replicas. N-1 math decides whether failover is safe or becomes a cascading overload.',
        h4: [
          [
            'Three AZs and independent failure domains',
            'Deploy each production region across three Availability Zones where the provider supports them, with multiple Kubernetes clusters rather than one enormous cluster. Each cluster owns independent game-server fleets and matchmaking capacity so a single control-plane or node-pool fault cannot freeze the whole region. Redundant network connections and separate power or cooling domains make AZ A, B, and C fail independently. Central management must be replicated across independent locations and never hosted on a single physical machine, because a lone control host turns a local outage into a global administration blackout.'
          ],
          [
            'N-1 headroom: the 66.7 percent rule',
            'If one AZ of three normally carries one third of traffic, the two survivors must absorb that third. That is only safe when pre-failure utilization on each surviving AZ is at or below about 66.7 percent, leaving roughly 33.3 percent headroom each (2 x 33.3% ~= 66.7% of regional capacity, equal to the failed 33.3%). At 80 percent pre-failure utilization the same failover demands 120 percent of survivor capacity and triggers cascading failure: queues grow, health checks flap, and autoscalers thrash. Reserve capacity is therefore a reliability requirement, not a cost luxury, and must be enforced by admission limits before the incident.'
          ],
          [
            'Reserved capacity and thundering-herd prevention',
            'Technical failover that lands on saturated survivors is recovery in name only. Keep warm spares sized to the N-1 budget and protect them with admission control that sheds excess load instead of accepting it. When cross-region failover is enabled, compute headroom per target region: receiving 200,000 shifted players requires 2,000 extra 100-player match slots plus 30 percent warm spare (2,600 slots) and matching login/matchmaking throughput. If the target cannot prove that headroom, route only eligible sessions and return a controlled retry-after to the rest, preventing a thundering herd from collapsing two regions at once.'
          ]
        ],
        code: [
          ['python', `# N-1 AZ capacity check: prove survivors can absorb a failed AZ.
from dataclasses import dataclass

@dataclass
class Az:
    name: str
    capacity_matches: int
    active_matches: int
    healthy: bool

def n1_report(azs, spare_pct=0.30):
    healthy = [a for a in azs if a.healthy]
    failed = [a for a in azs if not a.healthy]
    surv_cap = sum(a.capacity_matches for a in healthy)
    surv_active = sum(a.active_matches for a in healthy)
    shifted = sum(a.active_matches for a in failed)
    needed = int((surv_active + shifted) * (1.0 + spare_pct))
    util_after = (surv_active + shifted) / max(surv_cap, 1)
    print(f"survivor_capacity={surv_cap} survivor_active={surv_active} shifted={shifted}")
    print(f"needed_with_{int(spare_pct*100)}pct_spare={needed}")
    print(f"util_after_failover={util_after:.3f} (safe if <= 0.667 for 1-of-3 AZ loss)")
    print(f"VERDICT={'SAFE' if needed <= surv_cap and util_after <= 0.667 else 'OVERLOAD_RISK'}")

azs = [Az("asia-a", 5000, 4000, False), Az("asia-b", 5000, 4000, True), Az("asia-c", 5000, 4000, True)]
n1_report(azs)`],
          ['hcl', `# Terraform: three-AZ node groups with reserved warm-spare capacity.
variable "region" { type = string }
variable "azs"    { type = list(string) } # ["ap-south-1a","ap-south-1b","ap-south-1c"]

resource "aws_autoscaling_group" "gameserver" {
  for_each            = toset(var.azs)
  name                = "gs-\${var.region}-\${each.key}"
  min_size            = 20   # warm spare floor, never scale to zero
  max_size            = 60
  desired_capacity    = 30   # ~66% util target => N-1 headroom
  vpc_zone_identifier = [var.subnet_ids[each.key]]
  health_check_type   = "EC2"
  health_check_grace_period = 120

  tag {
    key                 = "agones.dev/role"
    value               = "gameserver"
    propagate_at_launch = true
  }
  lifecycle {
    create_before_destroy = true
  }
}

output "az_floor_total" {
  value = 20 * length(var.azs) # guaranteed warm slots across AZs
}`]
        ]
      },
      {
        id: 'gd11-t77',
        title: '16.2 In-Region Failover to Surviving AZs',
        lead: 'When one AZ fails but the region survives, traffic must drain and re-route to healthy AZs without overloading them or dropping match state ownership.',
        h4: [
          [
            'Detect, drain, and stop new allocations',
            'Health monitoring detects the failed AZ through missed node heartbeats, failing readiness probes, and rising packet loss. The allocator immediately marks fleets in Asia A as unschedulable and stops assigning new players to them, while Asia B and Asia C continue accepting allocations. Existing matches in the failed AZ lose their host and cannot be magically recreated; the platform records the failed match and affected players. Draining is only for healthy nodes being rotated; a hard-failed AZ is a hard failover where in-flight simulation state on that AZ is lost.'
          ],
          [
            'Routing and load balancer convergence',
            'Global and regional load balancers remove unhealthy targets after consecutive health-check failures, but convergence is not instant: DNS TTLs, anycast route withdrawal, and client connection reuse add seconds to minutes. Keep TTLs short (for example 30 seconds) for login and matchmaking endpoints, and use health-checked weighted records so Asia B and C each receive 50 percent of former Asia A traffic. Connection-draining timeouts must be shorter than the client reconnect budget so new connections never land on dead targets while old ones finish gracefully on healthy nodes.'
          ],
          [
            'Protecting survivors with admission control',
            'Even with N-1 headroom, a reconnect storm can exceed the budget. Apply a token-bucket admission rate at the regional gateway sized to measured match-start and database-write budgets, and return an explicit retry-after when the bucket is empty. Prioritize reconnects carrying a valid reconnect token for still-recoverable sessions over brand-new match requests. This turns an unbounded surge into a controlled queue, keeping p99 allocation latency and database connection counts within safe limits while Asia A is replaced by scaled-out capacity in B and C.'
          ]
        ],
        code: [
          ['bash', `#!/usr/bin/env bash
# In-region AZ failover runbook: cordon failed AZ, shift traffic, verify headroom.
set -euo pipefail
REGION="ap-south-1"
FAILED_AZ="ap-south-1a"
SURVIVORS=("ap-south-1b" "ap-south-1c")
FLEET_NS="game-fleets"

echo "== mark failed AZ unschedulable for new game servers =="
kubectl get nodes -l topology.kubernetes.io/zone="$FAILED_AZ" -o name \
  | xargs -r -I{} kubectl cordon {}

echo "== stop allocating from fleets pinned to failed AZ =="
kubectl -n "$FLEET_NS" patch fleet asia-fleet-a \
  --type merge -p '{"spec":{"scheduling":"Manual","replicas":0}}'

echo "== verify survivor capacity and ready buffers =="
for az in "\${SURVIVORS[@]}"; do
  ready=$(kubectl -n "$FLEET_NS" get gameservers -l "agones.dev/fleet=asia-fleet,zone=$az" \
    -o jsonpath='{range .items[?(@.status.state=="Ready")]}{.metadata.name}{"\\n"}{end}' | wc -l)
  echo "zone=$az ready_servers=$ready"
done

echo "== shift DNS/traffic weight to survivors (50/50) =="
aws route53 change-resource-record-sets --hosted-zone-id "$HZ" --change-batch file://r53-asia-bc-50-50.json
echo "== failover initiated; watch allocator errors and p99 latency =="`],
          ['yaml', `# Kubernetes topology spread + PDB: keep fleets balanced across AZs.
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: game-server-critical
value: 1000000
globalDefault: false
description: "Dedicated game servers outrank batch workloads."
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: gs-fleet-pdb
  namespace: game-fleets
spec:
  maxUnavailable: 1
  selector:
    matchLabels:
      app: game-server
---
apiVersion: agones.dev/v1
kind: Fleet
metadata:
  name: asia-fleet
  namespace: game-fleets
spec:
  replicas: 60
  scheduling: Packed
  template:
    spec:
      ports:
        - name: game
          containerPort: 7777
          protocol: UDP
      template:
        spec:
          priorityClassName: game-server-critical
          topologySpreadConstraints:
            - maxSkew: 1
              topologyKey: topology.kubernetes.io/zone
              whenUnsatisfiable: DoNotSchedule
              labelSelector:
                matchLabels:
                  app: game-server`]
        ]
      },