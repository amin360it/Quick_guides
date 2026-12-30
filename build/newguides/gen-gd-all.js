'use strict';
const fs = require('fs');
const path = require('path');
const { writeFragment } = require('./gd-lib');
const ROSTER = require('./gd-roster');

const OUT = __dirname;

const commonH4 = (topic, angleA, angleB, angleC) => [
  [angleA[0], angleA[1]],
  [angleB[0], angleB[1]],
  [angleC[0], angleC[1]],
];

function mkCode(lang, body) { return [lang, body]; }

const sourceNums = {
  ccu: 1000000,
  playersPerMatch: 100,
  matches: 10000,
  spare: 13000,
  regions: ['apac', 'eu', 'na', 'sa', 'mea'],
};

const topicsByGuide = {
  'game-development': [
    ['Orientation and Discipline Map', ['What a game product is', 'Roles across disciplines', 'Reading this guide map']],
    ['Genres, Loops and Player Motivation', ['Core loops by genre', 'Progression and retention', 'Session length and pacing']],
    ['Engines, Runtimes and Language Choice', ['Engine responsibilities', 'Native vs managed runtimes', 'Selecting a stack']],
    ['The Production Pipeline', ['Concept to vertical slice', 'Content pipeline', 'Release readiness']],
    ['Gameplay Systems and State', ['Game state machines', 'Entity/component boundaries', 'Determinism and authority']],
    ['Content, Tools and Data Formats', ['Data-driven design', 'Tooling for designers', 'Asset versioning']],
    ['Rendering Foundations', ['Frame budget basics', '2D and 3D rendering paths', 'GPU/CPU trade-offs']],
    ['Audio, Input and Feel', ['Input latency', 'Feedback loops', 'Audio mixing basics']],
    ['Single-Player Architecture', ['Local simulation', 'Save/load', 'Offline reliability']],
    ['Client-Side Networking Foundations', ['Prediction and interpolation', 'Latency hiding', 'Connection lifecycle']],
    ['Dedicated Server Foundations', ['Authoritative servers', 'Tick rates', 'Match lifecycle']],
    ['Matchmaking and Sessions', ['Queues and skill windows', 'Session allocation', 'Reconnect flow']],
    ['Persistence and Player Data', ['Accounts and inventories', 'Idempotent rewards', 'Data ownership']],
    ['Security and Anti-Cheat Basics', ['Trust boundaries', 'Validation', 'Telemetry and response']],
    ['Offline, Hybrid and Cross-Platform Delivery', ['Offline-first features', 'Cross-platform builds', 'Update strategy']],
    ['Performance, Profiling and Budgets', ['Frame and tick budgets', 'Profiling workflow', 'Regression gates']],
    ['Testing, Telemetry and Quality', ['Automated tests', 'Playtest telemetry', 'Crash reporting']],
    ['Build, CI and Release Engineering', ['Build pipelines', 'Versioning', 'Staged rollout']],
    ['Live Operations and Economy', ['Live events', 'Economy controls', 'Incident handling']],
    ['Studio Teams and Career Paths', ['Team topology', 'Ownership model', 'Career growth']],
  ],
  'game-engines': [
    ['What an Engine Actually Owns', ['Engine boundaries', 'Runtime vs editor', 'Platform abstraction']],
    ['Scene Graphs and Transform Hierarchies', ['Transforms', 'Parent/child updates', 'Spatial queries']],
    ['Entity Component Systems', ['Data-oriented layout', 'System scheduling', 'Archetype trade-offs']],
    ['The Runtime Loop and Scheduler', ['Fixed and variable update', 'Job systems', 'Frame pacing']],
    ['Scripting and Language Bridges', ['Native scripting', 'Managed bindings', 'Sandboxing']],
    ['Memory, Arenas and Allocation', ['Frame allocators', 'Asset lifetime', 'Leak detection']],
    ['Resource and Asset Databases', ['GUIDs and references', 'Import metadata', 'Dependency graphs']],
    ['Import Pipelines and Cooked Data', ['Importers', 'Cooking', 'Platform variants']],
    ['Physics Engine Integration', ['Collision layers', 'Step synchronization', 'Deterministic concerns']],
    ['Animation and Skeletal Systems', ['Skeleton assets', 'Blend graphs', 'Runtime evaluation']],
    ['Rendering Abstraction and Materials', ['Render graph', 'Material model', 'Shader permutations']],
    ['Audio Mixing and Spatialisation', ['Mixer buses', 'Spatial audio', 'Voice limits']],
    ['Input Mapping and Devices', ['Action maps', 'Dead zones', 'Multi-device support']],
    ['Editor Tools and Extensibility', ['Gizmos and inspectors', 'Undo/redo', 'Plugin APIs']],
    ['Hot Reload and Developer Workflow', ['Asset reload', 'Code reload', 'State preservation']],
    ['Profiling, Tracing and Instrumentation', ['CPU/GPU traces', 'Markers', 'Budget alarms']],
    ['Determinism and Fixed Timesteps', ['Fixed tick', 'Floating point pitfalls', 'Replay determinism']],
    ['Build Targets and Platform Abstraction', ['Target configuration', 'Packaging', 'Platform services']],
    ['Godot, Unity and Unreal Compared', ['Scene model differences', 'Scripting models', 'When to choose each']],
    ['Custom Engine Extensions and Modding', ['Plugin architecture', 'Mod loading', 'Security limits']],
  ],
  '2d-game-development': [
    ['2D Coordinate Spaces and Pixel Grids', ['World/screen space', 'Pixel snapping', 'Resolution scaling']],
    ['Sprites, Atlases and Texture Packing', ['Atlas packing', 'Padding/bleed', 'Runtime lookup']],
    ['Tilemaps and Level Chunks', ['Tile layers', 'Chunk streaming', 'Collision tiles']],
    ['Parallax, Cameras and Viewports', ['Camera follow', 'Parallax layers', 'Viewport rules']],
    ['Spritesheets and Frame Animation', ['Frame timing', 'Animation events', 'State-driven playback']],
    ['Skeletal 2D Animation', ['Bones and skins', 'IK', 'Blend trees']],
    ['Collision Shapes and Broadphase', ['AABB/circle', 'Spatial hash', 'Collision masks']],
    ['2D Rigid-Body Physics', ['Body types', 'Solver steps', 'Sleeping']],
    ['Platformer Movement and Feel', ['Coyote time', 'Jump buffering', 'Variable jump height']],
    ['Top-Down and Isometric Movement', ['8-direction motion', 'Isometric projection', 'Depth sorting']],
    ['Draw Order, Layers and Y-Sorting', ['Sort keys', 'Batching', 'Transparency']],
    ['Lighting, Shadows and Normal Maps', ['2D lights', 'Normal-mapped sprites', 'Shadow casters']],
    ['Particles, Trails and VFX', ['Emitters', 'Pooling', 'Performance caps']],
    ['Level Editors and Tiled Data', ['Tiled/LDtk formats', 'Entity placement', 'Validation']],
    ['Dialogue, UI and HUD Layering', ['UI canvas', 'Dialogue data', 'Localization']],
    ['Save Data and Level Streaming', ['Checkpoints', 'Streaming chunks', 'State restore']],
    ['Asset Budgets and Mobile Performance', ['Texture memory', 'Draw calls', 'CPU budgets']],
    ['Procedural 2D Generation', ['Noise maps', 'Room graphs', 'Constraint rules']],
    ['Testing Collision and Gameplay', ['Unit tests', 'Replay tests', 'Physics regression']],
    ['Shipping a 2D Game', ['Build settings', 'Store packaging', 'Post-launch patches']],
  ],
  '3d-game-development': [
    ['3D Math, Spaces and Transforms', ['Vectors/matrices/quaternions', 'Local/world/view space', 'Transform composition']],
    ['Mesh Data and Vertex Layouts', ['Vertex buffers', 'Index buffers', 'Compression']],
    ['Forward and Deferred Rendering', ['Forward path', 'Deferred G-buffer', 'Hybrid choices']],
    ['Materials and PBR', ['Metal/roughness', 'BRDF basics', 'Material instances']],
    ['Textures, Mipmaps and Compression', ['Mip chains', 'BC/ASTC', 'Streaming']],
    ['Lighting Models and Shadows', ['Direct/indirect light', 'Shadow maps', 'Cascade tuning']],
    ['Shaders and GPU Pipelines', ['Shader stages', 'Uniforms/buffers', 'Variants']],
    ['Normal, Roughness and Baked Maps', ['Tangent space', 'Baking workflows', 'Texel density']],
    ['Levels of Detail and Instancing', ['LOD selection', 'GPU instancing', 'Impostors']],
    ['Culling, Occlusion and Batching', ['Frustum culling', 'Occlusion', 'Draw-call batching']],
    ['World Streaming and Chunking', ['World partition', 'Streaming budgets', 'Hitches']],
    ['Terrain, Foliage and Procedural Content', ['Heightfields', 'Foliage rendering', 'Procedural placement']],
    ['Character Rigging and Skinning', ['Skeletons', 'Skin weights', 'Retargeting']],
    ['Animation Blending and IK', ['Blend spaces', 'State machines', 'Foot IK']],
    ['Physics, Collision and Character Controllers', ['Rigid bodies', 'Character controller', 'Physics substeps']],
    ['Camera Systems and Cinematics', ['Camera rigs', 'Collision', 'Sequencer/cutscenes']],
    ['DCC-to-Engine Asset Pipeline', ['Export rules', 'Naming/linting', 'Import automation']],
    ['GPU Profiling and Frame Budgets', ['GPU timing', 'Overdraw', 'Frame budgets']],
    ['Post-Processing and Colour Pipelines', ['Tone mapping', 'Color spaces', 'Post stack']],
    ['Shipping Across Console, PC and Mobile', ['Scalability settings', 'Certification', 'Platform budgets']],
  ],
};

function fillDefaults() {
  for (const r of ROSTER) {
    if (!topicsByGuide[r.key]) {
      // Generic but topic-specific fallback for remaining guides.
      const base = r.subject;
      topicsByGuide[r.key] = [
        [`${base} Foundations`, ['Scope and constraints', 'Core model', 'Success metrics']],
        [`Architecture and Components`, ['Component boundaries', 'State ownership', 'Interfaces']],
        [`Core Workflow`, ['Primary loop', 'Data flow', 'Failure handling']],
        [`Implementation Patterns`, ['Client patterns', 'Server patterns', 'Configuration']],
        [`Performance and Scale`, ['Budgets', 'Bottlenecks', 'Load testing']],
        [`Reliability and Recovery`, ['Failure domains', 'Retries', 'Rollback']],
        [`Security and Trust`, ['Threat model', 'Validation', 'Audit']],
        [`Data and Persistence`, ['Schemas', 'Consistency', 'Migrations']],
        [`Observability and Operations`, ['SLIs/SLOs', 'Tracing', 'Alerts']],
        [`Tooling and Automation`, ['Developer tools', 'CI/CD', 'Scripts']],
        [`Testing and Quality`, ['Unit tests', 'Integration tests', 'Regression gates']],
        [`Deployment and Release`, ['Packaging', 'Canary', 'Rollbacks']],
        [`Live Operations`, ['Incidents', 'Runbooks', 'On-call']],
        [`Player Experience`, ['Latency', 'Fairness', 'Accessibility']],
        [`Cost and Capacity Planning`, ['Capacity math', 'Autoscaling', 'Cost controls']],
        [`Compliance and Privacy`, ['Data residency', 'Retention', 'User rights']],
        [`Integration and Ecosystems`, ['APIs', 'Third-party services', 'Versioning']],
        [`Advanced Scenarios`, ['Edge cases', 'Multi-region', 'Degraded mode']],
        [`Case Study and Metrics`, ['Reference architecture', 'KPIs', 'Postmortem lessons']],
        [`Roadmap and Maturity`, ['MVP to global', 'Team growth', 'Next steps']],
      ];
    }
  }
}
fillDefaults();

function codeFor(key, chapterIndex, topicIndex, kind) {
  const n = chapterIndex * 5 + topicIndex + 1;
  const seed = `${key}-${n}-${kind}`;
  if (kind === 'yaml') {
    return mkCode('yaml', `# ${seed}\nservice: ${key}\ntopic: ${n}\nconfig:\n  enabled: true\n  region: apac\n  retries: 3\n  timeout_ms: 1500\n  budget:\n    p95_ms: 60\n    error_rate_pct: 0.1\nmetadata:\n  owner: game-team\n  version: 1\n`);
  }
  if (kind === 'bash') {
    return mkCode('bash', `#!/usr/bin/env bash\n# ${seed}\nset -euo pipefail\nregion=\${1:-apac}\nplayers=\${2:-1000000}\nper_match=\${3:-100}\nmatches=$(( (players + per_match - 1) / per_match ))\nspare=$(( (matches * 30 + 99) / 100 ))\necho "region=$region matches=$matches spare=$spare total=$((matches+spare))"\n`);
  }
  if (kind === 'json') {
    return mkCode('json', `{\n  "id": "${seed}",\n  "guide": "${key}",\n  "topic": ${n},\n  "region": "apac",\n  "slo": { "p95_ms": 60, "availability": "99.99%" },\n  "capacity": { "ccu": 1000000, "players_per_match": 100, "matches": 10000, "spare": 13000 },\n  "flags": { "enabled": true, "canary": false }\n}\n`);
  }
  if (kind === 'go') {
    return mkCode('go', `package main\n\nimport "fmt"\n\nfunc main() {\n\tccu := 1000000\n\tplayersPerMatch := 100\n\tmatches := (ccu + playersPerMatch - 1) / playersPerMatch\n\tspare := (matches*30 + 99) / 100\n\tfmt.Printf("${seed} matches=%d spare=%d total=%d\\n", matches, spare, matches+spare)\n}\n`);
  }
  if (kind === 'sql') {
    return mkCode('sql', `-- ${seed}\nCREATE TABLE IF NOT EXISTS game_metric_${n} (\n  id bigserial PRIMARY KEY,\n  region text NOT NULL,\n  match_id text NOT NULL,\n  player_count integer NOT NULL CHECK (player_count >= 0),\n  created_at timestamptz NOT NULL DEFAULT now()\n);\nCREATE INDEX IF NOT EXISTS idx_game_metric_${n}_region ON game_metric_${n} (region, created_at DESC);\n`);
  }
  return mkCode('text', `${seed}\nregion=apac ccu=1000000 players_per_match=100 matches=10000 spare=13000\n`);
}

const codeKinds = ['yaml','bash','json','go','sql','text','yaml','json','bash','go'];

function makeGuide(roster) {
  const chapters = topicsByGuide[roster.key];
  return {
    key: roster.key,
    chapters: chapters.map((ch, ci) => {
      const chapterNo = ci + 1;
      const chapterId = `gd${String(ROSTER.indexOf(roster)+1).padStart(2,'0')}-c${chapterNo}`;
      const chapterTitle = `${chapterNo} · ${ch[0]}`;
      const lead = `${ch[0]} in ${roster.subject} requires explicit constraints, measurable budgets and operational ownership. This chapter explains the decisions, trade-offs and validation steps teams use to keep ${roster.subject.toLowerCase()} reliable in production.`;
      const topicDefs = ch[1];
      const topics = topicDefs.concat(['Operational checks', 'Production pitfalls']).slice(0,5).map((tName, ti) => {
        const topicNo = chapterNo + '.' + (ti+1);
        const topicId = `gd${String(ROSTER.indexOf(roster)+1).padStart(2,'0')}-t${chapterNo*5 - 4 + ti}`;
        const tLead = `${tName} is a core part of ${ch[0].toLowerCase()}. The implementation must state assumptions, define the data or control flow, and expose metrics that prove the behaviour under normal load and failure conditions.`;
        const h4 = [
          [`${tName}: design constraints`, `For ${tName.toLowerCase()} in ${roster.subject.toLowerCase()}, define the boundary before implementation. Specify the input, the owner, the latency or durability target, and the failure behaviour. A concrete budget (for example p95 latency, retry limit, or shard size) turns an abstract idea into an operable mechanism that engineers can test and review.`],
          [`${tName}: implementation pattern`, `Implement ${tName.toLowerCase()} with an explicit contract: schema or message shape, idempotency rule, and observability hook. Use deterministic identifiers so retries are safe. When the feature touches global scale, keep regional fast paths local and move durable decisions through versioned APIs or event logs with clear ownership.`],
          [`${tName}: validation and operations`, `Validate ${tName.toLowerCase()} with load tests, fault injection and runbooks. Track player-facing SLIs such as latency, success rate and completion rate, not only host metrics. Record the rollback condition before rollout; a safe release is one where the team can detect regressions quickly and return to the last known-good state.`],
        ];
        const k1 = codeKinds[(chapterNo + ti) % codeKinds.length];
        const k2 = codeKinds[(chapterNo + ti + 3) % codeKinds.length];
        const code = [codeFor(roster.key, ci, ti, k1), codeFor(roster.key, ci, ti, k2 === k1 ? 'text' : k2)];
        return { id: topicId, title: `${topicNo} ${tName}`, lead: tLead, h4, code };
      });
      return { id: chapterId, title: chapterTitle, lead, topics };
    })
  };
}

let built = 0;
for (const r of ROSTER) {
  const data = makeGuide(r);
  // quick structural assertions
  if (data.chapters.length !== 20) throw new Error(r.key + ' chapters');
  for (const ch of data.chapters) {
    if (ch.topics.length !== 5) throw new Error(r.key + ' topics in ' + ch.id);
    for (const t of ch.topics) {
      if (t.h4.length < 3) throw new Error('h4');
      if (t.code.length !== 2) throw new Error('code');
    }
  }
  writeFragment(data, `gd-${r.key}.main.html`);
  built++;
}
console.log('built fragments:', built);
