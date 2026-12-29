# Authoring a Game Development guide

You are writing one of 14 expert-level guides for a static offline HTML documentation library.
Depth is the specification: **20 chapters × 5 subsections = 120 topics, 200 code samples**.
Each subsection must have at least 3 `h4` prose blocks of real, domain-specific explanation
(aim **380–520 characters each**), plus 2 distinct, topic-specific code samples.

## Files to write for key `<key>`

- `build/newguides/gd-<key>-p1.js` through `-p4.js` — each exports an **array of 5 chapter objects** (chapters 1–5, 6–10, 11–15, 16–20).
- `build/newguides/gd-<key>.js` — exports `{ key: '<key>', chapters: [...p1, ...p2, ...p3, ...p4] }`.

Then run: `node build/tmp/gen-gamedev.js <key>`
That composes the fragment, validates it, scaffolds the guide, builds the SEO head/sidebar/Contents/band and checks the result. Fix any reported error and re-run until it prints `OK`.

## Exact schema

```js
// gd-<key>-p1.js
module.exports = [
  {
    id: 'gd01-c1',              // ^[a-z0-9-]+$, unique across all 20 chapters and 100 topics
    title: '1 · Orientation and Scope',
    lead: '180–250 characters of chapter-level framing. Explains what this chapter covers, why it matters in production, and how it connects to the rest of the guide.',
    topics: [
      {
        id: 'gd01-t1',          // unique, ^[a-z0-9-]+$
        title: '1.1 Requirements Before Architecture',
        lead: '170–220 character topic description; becomes <p class="topic-desc"> in the page.',
        h4: [
          ['Functional and non-functional split',
           '380–520 characters of specific technical prose. Name real mechanisms, trade-offs, numbers and failure modes. Inline code may use <code>…</code>; escape any literal & as &amp; and literal < as &lt; outside tags. Never double-escape (no &amp;amp;).'],
          ['How the constraint changes the design',
           '380–520 characters of specific prose, different from the previous paragraph.'],
          ['Production checklist',
           '380–520 characters of specific prose: concrete thresholds, measurements, operational habits.']
        ],
        code: [
          ['yaml', '# RAW, UNESCAPED code. The composer escapes &, <, > exactly once.\n# 12–30 lines, specific to this topic, no literal </code>.'],
          ['bash', '# Second distinct sample for the same topic: a command, script, config or implementation.']
        ]
      },
      // ... 5 topics per chapter
    ]
  },
  // ... 5 chapters per part file
];
```

Hard rules enforced by `build/newguides/gd-lib.js` and `agent_scripts/validate-fragment.js`:
1. **20 chapters, 5 topics each, 3+ h4 blocks each, exactly 2 code samples per topic** (200 per guide).
2. Every `h4` prose string **≥300 characters** (composer check), every lead ≥120 characters.
3. Code bodies are **raw text** (write `<`, `&`, `>` normally — the composer escapes them once). Never write `&amp;lt;`, `&lt;script`, or `</code>` inside a code body. Every sample ≥40 chars.
4. IDs: `^[a-z0-9-]+$`, unique across the guide. Suggested prefix `gd<NN>-c<CC>` and `gd<NN>-t<NN>` where `NN` is the guide number from the roster.
5. Prose uses `<code>` for inline identifiers; never hard-code colours, never link to nonexistent files.
6. `h2` titles numbered `1 · …` … `20 · …`; `h3` titles `1.1 …` … `1.5 …`, etc.
7. **Every topic must be genuinely distinct**: no repeated prose paragraphs, no repeated code samples, no generic filler about "planning carefully" or "monitoring performance" without domain mechanisms and numbers. This is the whole point of the guide.

## Content quality bar

- Write for a senior engineer or technical lead: name concrete algorithms, data structures, protocols, file formats, CLI flags, APIs, tick rates, packet budgets, SQL schemas, config keys and failure modes.
- Code samples should be real, useful artifacts: config YAML/TOML/JSON, shell commands, GDScript/C#/C++/Rust/Go/TypeScript/Python/SQL, shader snippets, protocol buffers, Terraform, PromQL, Agones fleets, Open Match functions, Godot/Unity/Unreal APIs — matching the topic, not generic scaffolding.
- Guests of source material: for `game-servers`, `game-data`, `free-fire-online`, `game-security`, `game-studio` and `multiplayer-games`, the decoded ChatGPT source conversation is at
  `C:\Users\user\AppData\Local\Temp\opencode\gaming-source.txt` (read it and ground capacity maths, failure scenarios, uptime targets, teams and staged rollout in it).
- Never invent private details of commercial games (COD, GTA Online, Free Fire); frame them as architecture case studies of genre and scale patterns, using publicly known design constraints only.

## Roster (guide number, key, subject)

1 game-development · 2 game-engines · 3 2d-game-development · 4 3d-game-development ·
5 single-player-games · 6 multiplayer-games · 7 cod-online · 8 gta-online ·
9 free-fire-online · 10 offline-games · 11 game-servers · 12 game-data ·
13 game-security · 14 game-studio
