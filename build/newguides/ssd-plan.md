# System Design Mastery — master outline (25 chapters)

Source: "Mastering System Design in 21 Days" (Saroj Maurya), used as a syllabus only.
All prose and examples are original, expert-level, 2026-current documentation.

**File:** `system-design-mastery.html`
**Subject / band:** System Design Mastery
**Category:** Architecture & Design (`architecture`, hue 28)

**Fragment rules:** see `agent_scripts/GUIDE-SPEC.md`. Read it before writing.
Only `<section class="chapter">` blocks. Every `h3` gets `data-toc`, 2–4 `h4`
sub-points and ≥1,500 bytes of prose. Code only in canonical
`<div class="codeWrap"><pre><code>…</code></pre></div>` blocks, escaped once.
No `ch-toc`, no `h1`/`main`/`nav`/`footer`, no highlight spans. Ids are
`^[a-z0-9-]+$`, globally unique, prefixed with the chapter id stem.

**Depth target per chapter:** expert audience; explain trade-offs and failure
modes, not definitions. 1–3 code samples per h3 (SQL, Python, JS/TS, YAML,
Java, Go, shell, HTTP, config). Callouts (`tip`/`warn`/`note`) sparingly.

**Numbering:** h3 is `<chapter>.<subtopic>` (0.1, 1.1 … 21.11, 22.1 … 24.4).

---

## 0 · Orientation: The 21-Day Path  (`ch0-orientation`)

Scope: what the guide is, how the three weeks fit together, how to study, the
requirements-first method, and the notation used throughout.

0.1 What System Design Covers
0.2 The Three-Week Map
0.3 The Daily Study Loop
0.4 A Requirements-First Method
0.5 Estimation Notation and Diagram Vocabulary
0.6 Self-Assessment: Where to Start

## 1 · Day 1: What System Design Actually Is  (`ch1-what-is-design`)

Scope: the discipline, the vocabulary and the first estimation habits; why
"design" is choosing among trade-offs under constraints.

1.1 From Feature Idea to System
1.2 Functional Requirements
1.3 Non-Functional Requirements
1.4 Back-of-the-Envelope Estimation
1.5 Scalability, Availability and Reliability
1.6 Consistency, Durability and Cost
1.7 A First Pass: Design a Read-Later Service

## 2 · Day 2: Scalability and Performance  (`ch2-scalability`)

Scope: the scaling toolbox and its limits; performance as a budget, measured in
percentiles.

2.1 Vertical and Horizontal Scaling
2.2 Statelessness and Session State
2.3 Load Balancing Fundamentals
2.4 Caching Fundamentals
2.5 Latency versus Throughput
2.6 Little's Law and Queueing Intuition
2.7 Load Testing: Load, Stress, Soak and Spike

## 3 · Day 3: Databases and Storage  (`ch3-databases`)

Scope: choosing a datastore and operating it at scale; the honest version of
CAP.

3.1 Relational Databases
3.2 NoSQL Families and Their Shapes
3.3 ACID, BASE and Isolation Levels
3.4 CAP and PACELC
3.5 Indexing and Query Plans
3.6 Replication
3.7 Partitioning and Sharding
3.8 Choosing a Datastore

## 4 · Day 4: Networking Essentials  (`ch4-networking`)

Scope: the full request path and every layer where latency or failure enters.

4.1 The Anatomy of a Request
4.2 DNS and Routing
4.3 TCP, UDP and QUIC
4.4 TLS and Certificates
4.5 HTTP/1.1, HTTP/2 and HTTP/3
4.6 Content Delivery Networks
4.7 Reverse Proxies and API Gateways
4.8 Network Failure Modes

## 5 · Day 5: Caching Strategies  (`ch5-caching`)

Scope: cache placement, patterns, invalidation and the three classic failure
modes.

5.1 Where Caches Belong
5.2 Cache Patterns
5.3 Eviction and Admission Policies
5.4 Invalidation
5.5 Stampede, Penetration and Avalanche
5.6 HTTP and CDN Caching
5.7 Measuring Hit Rate and Value

## 6 · Day 6: Message Queues and Event-Driven Design  (`ch6-messaging`)

Scope: decoupling with queues and logs, delivery semantics, and the
event-driven patterns that survive production.

6.1 Why Decouple
6.2 Queue versus Log
6.3 Delivery Semantics and Idempotency
6.4 Consumer Groups and Pub/Sub
6.5 Ordering and Partitions
6.6 Event Sourcing, CQRS and the Outbox
6.7 Retries, Dead Letters and Backpressure

## 7 · Day 7: Review Project - URL Shortener  (`ch7-url-shortener`)

Scope: a complete design walk-through: requirements, estimation, API, key
generation, read path, analytics, abuse and bottlenecks.

7.1 Requirements and Scope
7.2 Capacity Estimation
7.3 API and Data Model
7.4 High-Level Design
7.5 Key Generation
7.6 Caching and the Read Path
7.7 Analytics, Expiry and Abuse
7.8 Bottlenecks and Exercises

## 8 · Day 8: Load Balancing in Depth  (`ch8-load-balancing`)

Scope: L4 vs L7, algorithm behaviour under skew, health checking, session
affinity and global traffic management.

8.1 Layer 4 versus Layer 7
8.2 Algorithms and When Each Fails
8.3 Health Checks and Outlier Ejection
8.4 Sticky Sessions
8.5 Global Traffic Management
8.6 Configuring Nginx and HAProxy

## 9 · Day 9: Distributed Systems Foundations  (`ch9-distributed-basics`)

Scope: failure models, consistency, consensus and the limits that shape every
design.

9.1 Failure Models and the Fallacies
9.2 Consistency Models
9.3 Consensus: Paxos and Raft
9.4 Leader Election and Quorum
9.5 Replication and Split Brain
9.6 Time and Ordering
9.7 Idempotency and the Exactly-Once Illusion

## 10 · Day 10: Microservices Architecture  (`ch10-microservices`)

Scope: when distribution pays for itself, how to find boundaries, and the
operational bill.

10.1 Monolith, Modular Monolith, Microservices
10.2 Finding Service Boundaries
10.3 Synchronous versus Asynchronous Communication
10.4 Service Discovery and Configuration
10.5 Gateways and Backends for Frontends
10.6 Data Ownership and Sagas
10.7 Platform Cost and Anti-Patterns

## 11 · Day 11: Observability and Monitoring  (`ch11-observability`)

Scope: making a distributed system answerable; metrics, logs, traces, SLOs and
actionable alerts.

11.1 The Pillars of Observability
11.2 Metrics That Matter
11.3 Structured Logs
11.4 Distributed Tracing
11.5 SLIs, SLOs, Error Budgets and Alerts
11.6 Dashboards and Runbooks
11.7 Instrumenting with OpenTelemetry

## 12 · Day 12: Security Fundamentals  (`ch12-security`)

Scope: a practitioner's security model for distributed systems, from threat
modelling to service identity.

12.1 Threat Modelling
12.2 Authentication and Sessions
12.3 OAuth 2.0, OIDC and JWT
12.4 Encryption and Key Management
12.5 The OWASP Top 10 in Distributed Systems
12.6 Secrets Management
12.7 Rate Limiting and Abuse Prevention
12.8 Zero Trust and mTLS

## 13 · Day 13: Reliability and Fault Tolerance  (`ch13-reliability`)

Scope: designing for failure that will happen; redundancy, isolation,
degradation, recovery and proof.

13.1 Failure Modes and Domains
13.2 Redundancy and Replication
13.3 Timeouts, Retries and Jitter
13.4 Circuit Breakers and Bulkheads
13.5 Load Shedding and Degradation
13.6 Backup, Disaster Recovery, RPO and RTO
13.7 Chaos Engineering and Game Days

## 14 · Day 14: Review Project - Chat Application  (`ch14-chat`)

Scope: a real-time design end to end: transport, connection fleets, delivery,
storage, groups, encryption and scale.

14.1 Requirements and Estimation
14.2 Transport Choice
14.3 Connection Management at Scale
14.4 Message Delivery and Ordering
14.5 Storage Model
14.6 Groups, Presence and Receipts
14.7 End-to-End Encryption
14.8 Scaling and Failure Modes
14.9 Exercises

## 15 · Day 15: Data-Intensive Systems  (`ch15-data-intensive`)

Scope: analytical systems beside transactional ones; batch, streaming, lakehouse
and pipeline semantics.

15.1 OLTP and OLAP
15.2 Batch and Streaming
15.3 Lambda and Kappa Architectures
15.4 Lake, Warehouse, Lakehouse
15.5 ETL, ELT and Orchestration
15.6 Columnar Formats and Partitioning
15.7 Stream Processing Semantics
15.8 A Worked Pipeline

## 16 · Day 16: Search and Recommendation Engines  (`ch16-search-recs`)

Scope: how search and recommendations are actually built, ranked, evaluated
and operated.

16.1 Anatomy of a Search System
16.2 Inverted Index and BM25
16.3 Operating Elasticsearch and OpenSearch
16.4 Ranking and Evaluation
16.5 Autocomplete
16.6 Recommender Systems
16.7 Features, Feedback Loops and Cold Start

## 17 · Day 17: Designing for Global Scale  (`ch17-global-scale`)

Scope: physics, topology and compliance; what changes when users are on every
continent.

17.1 The Physics of Latency
17.2 Multi-Region Topologies
17.3 Cross-Region Data
17.4 Geo-Routing and Failover
17.5 Residency and Compliance
17.6 Edge Computing
17.7 The Cost of Global

## 18 · Day 18: Cloud-Native Systems and Containers  (`ch18-cloud-native`)

Scope: packaging, orchestrating and provisioning modern workloads, with the
trade-offs of each abstraction.

18.1 Containers versus Virtual Machines
18.2 Image and Build Hygiene
18.3 Kubernetes Architecture
18.4 Workloads and Autoscaling
18.5 Serverless Trade-offs
18.6 Infrastructure as Code
18.7 Managed versus Self-Hosted

## 19 · Day 19: Real-World Case Studies  (`ch19-case-studies`)

Scope: five architectures, what each solved, and what generalises.

19.1 Netflix
19.2 Uber
19.3 WhatsApp
19.4 Instagram
19.5 Google Search
19.6 What Generalises

## 20 · Day 20: The System Design Interview  (`ch20-interview`)

Scope: the interview as a structured design exercise; what is being evaluated
and how to show it.

20.1 The Shape of the Interview
20.2 Clarifying Requirements
20.3 Estimation under Pressure
20.4 API and Data Model
20.5 High-Level Design
20.6 Deep Dives
20.7 Red Flags and the Rubric
20.8 Practice Plan

## 21 · Day 21: Capstone - Scalable E-Commerce Platform  (`ch21-capstone`)

Scope: the full capstone: catalog, cart, checkout, inventory, payments,
fulfilment, flash sales, deployment and SLOs.

21.1 Requirements and Constraints
21.2 Estimation
21.3 Domain Model and Service Map
21.4 Catalog and Search
21.5 Cart and Checkout
21.6 Inventory and Reservations
21.7 Payments
21.8 Order Fulfilment and Events
21.9 Flash Sales and Hot Keys
21.10 Deployment, SLOs and Cost
21.11 Review Rubric

## 22 · Appendix A: The System Design Cheat Sheet  (`ch22-cheatsheet`)

Scope: the numbers and tables to have ready when there is no time to derive
them.

22.1 Units and Powers of Ten
22.2 Latency Numbers
22.3 Availability and Durability Maths
22.4 Estimation Worksheet
22.5 Component Selection Table
22.6 Trade-Off Tables

## 23 · Appendix B: Fifty Practice Problems  (`ch23-practice`)

Scope: a graded problem set with prompts, constraints and a self-grading method.

23.1 Beginner Problems
23.2 Intermediate Problems
23.3 Advanced Problems
23.4 How to Grade an Answer

## 24 · Appendix C: Glossary and Further Reading  (`ch24-glossary`)

Scope: definitions used across the guide and a curated reading list.

24.1 Glossary A–M
24.2 Glossary N–Z
24.3 Reading List
24.4 Keeping Current
