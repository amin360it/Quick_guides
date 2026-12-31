'use strict';
/*
 net-packs.js - concrete domain vocabulary for Networking composition.
*/
const BASE = {
  mechanisms: [
    'longest-prefix match with an explicit default route',
    'a stateful control plane separated from the forwarding plane',
    'idempotent configuration changes with rollback checkpoints',
    'link-state flooding scoped by area and summarized at boundaries',
    'distance-vector updates bounded by split horizon and hold-down timers',
    'policy-based routing evaluated before the global forwarding table',
    '802.1Q VLAN tagging with a controlled native VLAN',
    'Spanning Tree root placement with deterministic port roles',
    'equal-cost multipath hashing over a stable flow key',
    'active/standby first-hop redundancy with preemption policy',
    'stateful firewall inspection with explicit zone directionality',
    'NAT translation with an audited binding table and timeouts',
    'IPsec IKEv2 negotiation with PFS and rekey timers',
    'QoS classification, marking, queuing and policing at trust boundaries',
    'telemetry export with correlation IDs per change and flow',
    'a source-of-truth inventory reconciled against device state',
    'canary rollout by site with automated post-change validation',
    'lease-based address allocation with conflict detection'
  ],
  formats: [
    'YAML intent files checked into version control',
    'JSON device-state snapshots with schema validation',
    'syslog RFC 5424 messages with structured fields',
    'NetFlow v9 / IPFIX templates for flow export',
    'SNMP MIB objects polled at fixed intervals',
    'pcap captures filtered by host, port and protocol',
    'CSV IP plans with subnet, gateway, VLAN and owner columns',
    'INI-style device configuration sections',
    'Jinja2 or text templates rendered per device role',
    'YANG-modeled config exchanged over NETCONF/RESTCONF',
    'RFC 3339 timestamps with change and incident IDs'
  ],
  metrics: [
    'p95 forwarding latency under 10 ms on the LAN path',
    'packet loss below 0.1% during steady state',
    'jitter below 30 ms for voice-class traffic',
    'convergence under 1 s after a single link failure',
    'availability of 99.99% for core routing domains',
    'failover under 3 s for first-hop redundancy',
    'control-plane CPU under 60% at peak route churn',
    'interface utilization below 70% sustained',
    'DHCP lease success rate above 99.9%',
    'DNS resolution p95 under 50 ms for internal zones',
    'change rollback completed within 120 s of failure detection'
  ],
  failures: [
    'an asymmetric route that black-holes return traffic',
    'a routing loop caused by unsafe redistribution',
    'a VLAN mismatch that drops tagged frames silently',
    'a duplicate IP address from overlapping DHCP scopes',
    'MTU blackholing after tunnel encapsulation overhead',
    'an STP topology change storm from an unguarded edge port',
    'NAT exhaustion under bursty outbound connections',
    'a stale ARP or neighbor entry after failover',
    'control-plane overload from route flap or log flooding',
    'an ACL shadowing rule that blocks legitimate traffic',
    'DNS cache poisoning or stale records after migration',
    'BGP session flap from timer mismatch or MTU mismatch'
  ],
  validation: [
    'packet capture and counter delta comparison before/after change',
    'end-to-end ping, traceroute and path MTU verification',
    'routing-table and FIB consistency checks on both peers',
    'failover drill with measured convergence and packet loss',
    'configuration diff review and dry-run against staging devices',
    'synthetic probes for DNS, DHCP, HTTP and VPN reachability',
    'throughput and latency test under representative load',
    'syslog and telemetry review for errors after rollout',
    'negative test confirming bad input is rejected or rolled back'
  ],
  datastructures: [
    'a routing information base (RIB) feeding a forwarding information base (FIB)',
    'a CAM/MAC address table keyed by VLAN and MAC',
    'an ARP/ND neighbor cache with reachable/stale timers',
    'a connection-tracking table for stateful flows',
    'a prefix tree for route and ACL lookup',
    'an adjacency table for L2/L3 next-hop resolution',
    'a time-series metric store keyed by device and interface',
    'an IPAM table mapping prefixes, VLANs, gateways and owners'
  ],
  tools: [
    'tcpdump/Wireshark for packet capture',
    'NetBox as the source of truth for IPAM and inventory',
    'Prometheus and Grafana for metrics and alerting',
    'Ansible for idempotent device configuration',
    'syslog collectors with structured search',
    'NetFlow/IPFIX collectors for traffic analysis',
    'iperf3 for throughput and loss measurement',
    'Batfish for pre-change configuration analysis'
  ],
  specs: [
    '1500-byte MTU (9000 for jumbo frames on storage/DC fabrics)',
    '150 ms one-way latency budget for interactive voice',
    '< 1 s convergence for IGP after link failure',
    '99.99% path availability per service class',
    'BFD timers 300 ms x 3 for fast failure detection',
    '60 s to 300 s DHCP lease for guest, 8-24 h for corporate',
    'OSPF hello/dead 10/40 s (1/4 s on fast links)',
    'BGP keepalive/hold 60/180 s'
  ],
};

function P(overrides) {
  const o = JSON.parse(JSON.stringify(BASE));
  for (const [k,v] of Object.entries(overrides||{})) {
    if (Array.isArray(v)) o[k] = Array.from(new Set([...(o[k]||[]), ...v]));
    else o[k] = v;
  }
  return o;
}

const PACKS = {
  'networking-basics': P({mechanisms:['ARP request/reply resolution on a broadcast domain','DHCP DORA lease allocation with relay agents','DNS recursive resolution with cached TTLs','default-gateway forwarding with ICMP redirect awareness'], formats:['subnet plan CSV with CIDR, mask, gateway, range','dig/nslookup text output and packet captures'], specs:['/24 gives 254 usable hosts; /30 gives 2','IPv4 header 20 bytes min, Ethernet frame 64-1518 bytes']}),
  'ccna': P({mechanisms:['OSPFv2 single-area neighbor adjacency and DR/BDR election','EtherChannel LACP bundle with consistent member config','router-on-a-stick inter-VLAN routing with 802.1Q subinterfaces','standard/extended ACL evaluated top-down with implicit deny'], tools:['Cisco Packet Tracer / CML for labs','Cisco IOS CLI show/debug with disciplined use'], specs:['CCNA exam domain coverage across fundamentals, access, IP connectivity, services, security, automation']}),
  'ccnp': P({mechanisms:['OSPF multi-area design with ABR summarization','EIGRP named mode with feasible successors','BGP policy with route-maps, local-preference and MED','VRF-Lite separation with controlled route leaking','bidirectional forwarding detection for sub-second failure'], specs:['ENCOR/ENARSI objective-aligned design and troubleshooting scenarios']}),
  'cisco': P({mechanisms:['IOS-XE/NX-OS configuration modes with commit/rollback discipline','HSRP/VRRP gateway redundancy with object tracking','SPAN/ERSPAN for selective packet capture','control-plane policing (CoPP) for management protection'], formats:['IOS running/startup config text','NX-OS checkpoint/rollback files'], tools:['Cisco IOS/NX-OS CLI, SCP/TFTP for images/configs']}),
  'mikrotik': P({mechanisms:['RouterOS bridge VLAN filtering with hardware offload awareness','RouterOS firewall filter/mangle/nat chain ordering','simple queues and queue trees with PCQ fairness','WireGuard/IPsec VPN peers managed in RouterOS'], formats:['RouterOS .rsc export scripts','WinBox-safe binary backup files'], tools:['WinBox, RouterOS CLI, The Dude/SNMP monitoring']}),
  'enterprise-network-building': P({mechanisms:['hierarchical core/distribution/access design with L3 boundaries','IPAM-driven addressing plan with summarizable blocks','change-window rollout with pilot site and rollback gate','RACI ownership model for network operations handoff'], formats:['HLD/LLD documents with diagrams and IP plans','cutover runbook and acceptance test checklist'], specs:['dual-homed core, N+1 uplinks, documented RTO/RPO per service']}),
  'cisco-packet-tracer': P({mechanisms:['simulation-mode PDU step-through across OSI layers','lab topology validation against an expected connectivity matrix','incremental config with show-command evidence capture'], tools:['Cisco Packet Tracer simulation and realtime modes','PT activity grader and scenario instructions'], specs:['deterministic lab pass/fail checks for addressing, routing and ACLs']}),
  'network-cabling': P({mechanisms:['structured cabling per TIA-568 channel model','PoE power budget calculation per switch and patch panel','fiber polarity and loss-budget verification','bend-radius and fill-ratio enforcement in pathways'], formats:['cable test certification reports (wiremap, NEXT, loss)','as-built rack elevation and port-mapping sheets'], specs:['Cat6A 100 m channel, multimode OM4 100G to 150 m','PoE+ 30 W per port budget with headroom']}),
  'routing-switching': P({mechanisms:['VLAN segmentation with 802.1Q trunks and pruned allowed lists','RSTP/MSTP convergence with edge-port protection','OSPF area design with route summarization','BGP eBGP/iBGP policy with prefix filtering','VRRP/HSRP first-hop redundancy with interface tracking'], specs:['L2 domain limited to failure boundary; L3 at distribution','ECMP up to N equal-cost paths per platform']}),
  'wireless-networking': P({mechanisms:['802.11 CSMA/CA with roaming via 802.11k/v/r','WPA2/WPA3-Enterprise 802.1X with RADIUS','channel and power planning with non-overlapping reuse','controller-based AP provisioning and RF profiles'], metrics:['RSSI >= -67 dBm for voice, SNR >= 25 dB','roam time under 150 ms for voice clients'], specs:['20/40/80 MHz channel widths per density and band','max 25-30 active clients per high-density AP radio']}),
  'network-security': P({mechanisms:['default-deny zone firewall policy with least privilege','802.1X port-based access control with dynamic VLAN','IPsec site-to-site VPN with strong ciphers and PFS','microsegmentation with east-west policy enforcement','control-plane protection and management-plane ACLs'], formats:['firewall rule base with owner, ticket and expiry','SIEM alert rules mapped to MITRE ATT&CK'], specs:['key rotation every 90 days; MFA for admin access','log retention 90-365 days per policy']}),
  'wan-sdwan': P({mechanisms:['SD-WAN overlay with centralized policy and local breakout','IPsec/DMVPN hub-spoke with dynamic spoke-to-spoke tunnels','application-aware path selection by latency/loss/jitter SLA','QoS shaping to WAN circuit rate with priority queues'], metrics:['voice jitter < 30 ms, loss < 1%, one-way latency < 150 ms','brownout failover within 1-2 s'], specs:['dual underlay (MPLS+Internet) per branch','SLA probe interval 1 s, failover after 3 misses']}),
  'data-center-networking': P({mechanisms:['leaf-spine EVPN/VXLAN fabric with ECMP','anycast gateway on leafs for distributed L3 default','MLAG/vPC for dual-homed server access','ECN/PFC congestion management for lossless storage'], formats:['fabric intent YAML (ASN, VNI, VLAN, VRF mapping)','BGP EVPN route-type records'], specs:['3:1 or 1:1 oversubscription by tier','MTU 9216 on fabric underlay, 9000 on hosts']}),
  'network-operations': P({mechanisms:['SNMP polling and traps with SNMPv3 auth/priv','NetFlow/IPFIX sampling for traffic baselines','alert routing with on-call escalation and deduplication','change management with pre/post checks and rollback','runbook-driven incident triage by symptom class'], formats:['NOC runbook markdown with decision trees','incident postmortem template with timeline and actions'], specs:['MTTD < 5 min, MTTR tracked per severity','config backup daily with 30-90 day retention']}),
'modern-networking': P({mechanisms:['cloud VPC with subnet and route table design','SD-WAN overlay with policy and path selection','zero trust access with identity and device trust','Kubernetes CNI and network policy','streaming telemetry and AIOps correlation'], formats:['Terraform and Ansible automation artifacts','YAML intent files for network configuration'], specs:['latency budget under 50 ms for internal services','99.99% availability for core paths']}),
};

module.exports = PACKS;
