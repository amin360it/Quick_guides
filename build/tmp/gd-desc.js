'use strict';
const fs = require('fs');
const p = 'build/newguides/gd-roster.js';
let s = fs.readFileSync(p, 'utf8');
const d = [
'Game development end to end: genres, engines, 2D and 3D pipelines, gameplay systems, multiplayer architecture, live operations and studio workflow at scale.',
'Game engines in depth: scene graphs, ECS, scripting bridges, physics, asset import, build pipelines, profiling and tooling in Godot, Unity and Unreal.',
'2D game development: atlas packing, tilemaps, cameras, collision and physics, skeletal animation, level tools, render order and performance tuning at scale.',
'3D game development: coordinate spaces, forward and deferred rendering, PBR materials, lighting and shadows, shaders, LOD, occlusion and asset pipelines.',
'Single-player game architecture: game loop, state and AI trees, quest graphs, save systems, narrative pacing, determinism and accessibility in practice.',
'Multiplayer networking: client and server authority, state and input replication, prediction, reconciliation, lag compensation, interest management and UDP.',
'Competitive FPS architecture in the Call of Duty style: tick loops, authoritative hit registration, lag compensation, ranked matchmaking and anti-cheat.',
'Persistent open-world multiplayer inspired by GTA Online: world sharding, cell streaming, entity ownership, sessions, missions, economies and persistence.',
'Battle royale at Free Fire scale: 100-player match maths, regional server fleets, match allocation, shrink zones, mobile networking and billion accounts.',
'Offline-first game architecture: durable local saves, atomic checkpoints, deterministic replay, schema migration, offline entitlement and reconnect sync.',
'Global game server infrastructure: centralized control plane, regional clusters, dedicated match fleets, Agones and Open Match, failover and uptime targets.',
'Game data systems at scale: account identity, transactional inventories, durable match results, leaderboards, event pipelines, data ownership and analytics.',
'Game security and anti-cheat engineering: server validation, client integrity, DDoS mitigation, account protection, cheat telemetry and incident response.',
'Running a game studio: specialized engineering teams, milestones and vertical slices, build pipelines, QA, live operations and 24/7 global operations.'
];
let i = 0;
s = s.replace(/description: '[^']+',/g, () => 'description: ' + JSON.stringify(d[i++]) + ',');
if (i !== 14) throw new Error('replaced ' + i);
fs.writeFileSync(p, s);
console.log('updated ' + i);
