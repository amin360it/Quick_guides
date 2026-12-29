'use strict';

module.exports = [
  {
    id: 'gd03-c1',
    title: '1 · 2D Coordinate Spaces and Pixel Grids',
    lead: '2D games look simple until coordinate conventions disagree. This chapter defines world, view, screen and texture spaces, explains pixel-perfect snapping, and shows how to keep math stable across resolutions, cameras and physics so a sprite lands on the same tile on every device.',
    topics: [
      {
        id: 'gd03-t1',
        title: '1.1 World Space, Screen Space and Local Space',
        lead: 'Every transform bug is a space mismatch. A robust 2D engine names its spaces explicitly and converts through matrices instead of ad-hoc offsets.',
        h4: [
          ['Three spaces, three responsibilities',
           'World space is where gameplay lives: tile coordinates, collider edges and spawn points use the same units so physics and AI agree. Screen space is pixels on the output framebuffer, origin convention chosen once (top-left for UI, bottom-left for some GPU APIs). Local space belongs to a node; a child bullet at <code>(8, 0)</code> inherits the parent ship transform. Mixing them produces the classic bug where a hitbox is correct at zoom 1.0 and wrong at 1.25. Store transforms as a 2D affine matrix (scale, rotation, translation) and convert with one multiply.'],
          ['Conversion and rounding policy',
           'Conversions should be centralized: <code>worldToScreen = view * world</code>, <code>screenToWorld = inverse(view) * screen</code>. The policy decision is when to round. Gameplay math stays in floating-point world units; rounding happens only at the final blit to avoid one-pixel jitter from repeated truncation. For a 16 px tile game at 4x integer scale, a camera at world <code>(10.3, 5.0)</code> snaps to screen pixel <code>(659, 320)</code> after scaling, not before. Document the rule in one module because every system—picking, raycasts, particles—depends on it.'],
          ['Debugging space errors',
           'Render debug overlays in the space they describe: collider outlines in world space transformed by the camera, mouse coordinates shown as both screen and world values, and the camera rect drawn in world units. A cheap diagnostic is a 1 px grid aligned to tile boundaries; if it "swims" during movement, you are rounding in world space. Log the full chain for one entity: local, world, view, screen. When a reported bug says "the cursor is off by 8 pixels at 1440p", the chain usually reveals a missing DPI scale or a double-applied camera offset.']
        ],
        code: [
          ['ts', `// world/screen conversion with a single camera matrix
export type Vec2 = { x: number; y: number };
export type Mat2D = { a: number; b: number; c: number; d: number; tx: number; ty: number };

export function worldToScreen(m: Mat2D, p: Vec2, out: Vec2): Vec2 {
  out.x = m.a * p.x + m.c * p.y + m.tx;
  out.y = m.b * p.x + m.d * p.y + m.ty;
  return out;
}

export function invert(m: Mat2D): Mat2D {
  const det = m.a * m.d - m.b * m.c;
  if (Math.abs(det) < 1e-8) throw new Error("singular camera matrix");
  const inv = 1 / det;
  return {
    a: m.d * inv, b: -m.b * inv, c: -m.c * inv, d: m.a * inv,
    tx: (m.c * m.ty - m.d * m.tx) * inv,
    ty: (m.b * m.tx - m.a * m.ty) * inv,
  };
}

export function screenToWorld(m: Mat2D, p: Vec2, out: Vec2): Vec2 {
  return worldToScreen(invert(m), p, out); // cache inverse per frame
}`],
          ['gdscript', `# Godot 4: inspect the same point across spaces
extends Node2D

@onready var marker: Node2D = $Marker

func _process(_dt: float) -> void:
    var world: Vector2 = marker.global_position
    var screen: Vector2 = get_viewport().get_canvas_transform() * world
    var local: Vector2 = marker.position
    DebugDraw2D.set_text("world", world)
    DebugDraw2D.set_text("screen", screen.round()) # round only for display/blit
    DebugDraw2D.set_text("local", local)
    # Picking: invert the canvas transform, never subtract camera position manually.
    var mouse_world := get_canvas_transform().affine_inverse() * get_viewport().get_mouse_position()
    if Input.is_action_just_pressed("click"):
        print("picked world=", mouse_world.snapped(Vector2(1, 1)))`]
        ]
      },
      {
        id: 'gd03-t2',
        title: '1.2 Pixel-Perfect Coordinates and Snapping',
        lead: 'Pixel art breaks when sub-pixel positions blur sprites. Pixel-perfect rendering defines a unit-to-pixel ratio and snaps at the right stage.',
        h4: [
          ['Define the pixel unit',
           'Pick one authoritative ratio: for example 1 world unit = 16 pixels, art drawn at 16x16 per tile. The camera ortho size is then derived from the target resolution: a 320x180 base at 16 px/unit shows 20x11.25 tiles. Integer scaling (2x, 3x, 4x) preserves crisp edges; non-integer scaling like 2.7x forces either filtering blur or uneven pixel widths. Many shipping pixel games render to a fixed low-res framebuffer (e.g. 480x270) and upscale with nearest-neighbor, adding letterbox bars. This makes every art decision stable and keeps the physics grid aligned with visible pixels.'],
          ['Snap late, not early',
           'Apply snapping to the rendered position, not the simulation position. If a character moves at 60 px/s with dt 0.016 s, the per-frame delta is 0.96 px; truncating early accumulates error and makes motion stutter. Keep <code>position</code> as a float, compute <code>renderPos = floor(position * scale) / scale</code>, and draw there. Godot 4 exposes this as <code>ProjectSettings rendering/2d/snap/snap_2d_transforms_to_pixel</code>; Unity 2D Pixel Perfect Camera snaps the camera and can snap sprite render positions. Verify by recording a slow scroll: motion should be smooth in velocity but each frame should land on whole pixels.'],
          ['Rotation and sub-pixel art exceptions',
           'Rotated pixel art cannot be perfectly pixel-aligned; the choice is to forbid rotation, rotate in high-res then downsample, or accept softened edges. For a 16x16 projectile, rotating the sprite produces shimmer; a common compromise is to draw 8 pre-rotated frames. Sub-pixel text and particle effects can live on a separate layer rendered at output resolution above the snapped pixel layer. Document which layers snap. If the HUD is crisp but the world blurs, the camera is applying a fractional offset to the world layer—log <code>camera.position % (1/scale)</code> and keep it at zero.']
        ],
        code: [
          ['ts', `// Snap render position while keeping simulation float-precise
export interface Actor {
  x: number; y: number;        // simulation (float)
  vx: number; vy: number;
}

export function step(a: Actor, dt: number, gravity = 900): void {
  a.vy += gravity * dt;
  a.x += a.vx * dt;
  a.y += a.vy * dt; // never round here
}

export function renderPos(a: Actor, pixelsPerUnit: number): { x: number; y: number } {
  // Round to the pixel grid at the target scale.
  return {
    x: Math.round(a.x * pixelsPerUnit) / pixelsPerUnit,
    y: Math.round(a.y * pixelsPerUnit) / pixelsPerUnit,
  };
}

// Example: 16 px/unit, position 10.03125 -> renders at 10.0625 (161 px) not 10.0
console.log(renderPos({ x: 10.03125, y: 3.99, vx: 0, vy: 0 }, 16));`],
          ['ini', `; Godot 4 project.godot pixel-perfect baseline
[display]
window/size/viewport_width=480
window/size/viewport_height=270
window/size/window_width_override=1440
window/size/window_height_override=810
window/stretch/mode="viewport"
window/stretch/scale_mode="integer"

[rendering]
textures/canvas_textures/default_texture_filter=0
2d/snap/snap_2d_transforms_to_pixel=true
2d/snap/snap_2d_vertices_to_pixel=true

; Verify: window 1440x810 is exact 3x of 480x270, nearest filter, no blur.`]
        ]
      },
      {
        id: 'gd03-t3',
        title: '1.3 Resolution Independence and Aspect Ratios',
        lead: 'Players run 16:9, 16:10, 21:9 and 4:3 displays. Your layout policy decides what expands: the view, the bars, or the UI safe area.',
        h4: [
          ['Choose a policy per surface',
           'There are four common policies. "Scale to fit" preserves aspect and letterboxes (safe, predictable). "Scale to fill" crops (loses content). "Expand view" shows more world on wider screens (fairness risk in competitive games). "Expand UI only" keeps world view fixed but anchors HUD to edges. For a single-player platformer, expand-view horizontally is pleasant; for a PvP arena it gives wide-screen players information advantage. Decide per layer: world camera may letterbox while UI uses anchor layout. Write the decision down because it affects every level boundary and every HUD element.'],
          ['Reference resolution math',
           'Compute scale as <code>min(screenW / refW, screenH / refH)</code> for fit, or <code>max</code> for fill. With ref 1920x1080 on a 2560x1080 ultrawide, fit gives scale 1.0 and 320 px side bars; fill gives 1.333 and crops top/bottom. Expand-view keeps height 1080 and widens to 2560/1080*1920 = 4551 world units visually wrong, so instead set vertical ortho from height and let horizontal follow aspect: <code>orthoWidth = orthoHeight * aspect</code>. Clamp aspect to a supported range (e.g. 16:9 to 21:9) so level design is not broken by 32:9 monitors.'],
          ['Safe areas and UI anchors',
           'Mobile devices add notches and rounded corners; consoles add title-safe margins. Use a safe-area rectangle from the platform API and anchor interactive controls inside it. Keep gameplay-critical information (health, ammo, timer) within 90% of the screen on TV. For touch controls, minimum target size is 44x44 dp (Apple HIG) or 48x48 dp (Material); on a 720p screen that is roughly 2.5% of width. Test with the extremes: 4:3 tablet, 19.5:9 phone, 21:9 desktop. Automated screenshot tests at three aspect ratios catch most layout regressions before QA.']
        ],
        code: [
          ['ts', `// Compute a letterbox viewport and an expand-view camera width
export interface Viewport { x: number; y: number; w: number; h: number; scale: number; }

export function fitViewport(sw: number, sh: number, rw: number, rh: number): Viewport {
  const scale = Math.min(sw / rw, sh / rh);
  const w = Math.floor(rw * scale);
  const h = Math.floor(rh * scale);
  return { x: Math.floor((sw - w) / 2), y: Math.floor((sh - h) / 2), w, h, scale };
}

export function expandOrthoWidth(orthoHeight: number, sw: number, sh: number,
  minAspect = 16 / 9, maxAspect = 21 / 9): number {
  const aspect = Math.max(minAspect, Math.min(maxAspect, sw / sh));
  return orthoHeight * aspect;
}

console.log(fitViewport(2560, 1080, 1920, 1080)); // bars: x=320,w=1920
console.log(expandOrthoWidth(10, 2560, 1080));    // 21.1 -> clamped to 23.33`],
          ['csharp', `// Unity: expand horizontal view, clamp aspect, keep vertical size stable
using UnityEngine;

[RequireComponent(typeof(Camera))]
public class AspectClampCamera : MonoBehaviour {
    [SerializeField] float targetOrthoHeight = 5.4f; // 10.8 units tall
    [SerializeField] float minAspect = 16f / 9f;
    [SerializeField] float maxAspect = 21f / 9f;

    void LateUpdate() {
        float aspect = (float)Screen.width / Screen.height;
        aspect = Mathf.Clamp(aspect, minAspect, maxAspect);
        var cam = GetComponent<Camera>();
        cam.orthographic = true;
        cam.orthographicSize = targetOrthoHeight; // vertical fixed
        // Horizontal expands naturally with aspect; clamp via viewport rect if needed.
        float target = aspect;
        float window = (float)Screen.width / Screen.height;
        if (window > target) {
            float w = target / window;
            cam.rect = new Rect((1f - w) / 2f, 0f, w, 1f); // pillarbox ultrawide
        } else {
            cam.rect = new Rect(0f, 0f, 1f, 1f);
        }
    }
}`]
        ]
      },
      {
        id: 'gd03-t4',
        title: '1.4 Tile Coordinates and Grid Math',
        lead: 'Tilemaps turn continuous world positions into discrete cells. Correct grid math makes picking, collision and pathfinding agree on which tile a point belongs to.',
        h4: [
          ['Floor, not truncate',
           'Converting world position to tile index must use floor, not integer truncation. Truncation breaks for negative coordinates: <code>int(-0.2)</code> is 0 in C but the point is in tile -1. For a 32 px tile grid, <code>tileX = Math.floor(worldX / 32)</code>. The inverse is <code>worldX = tileX * 32</code> for the tile origin (top-left or bottom-left, match your convention). Store the tile size as a constant in one place; a hard-coded 32 scattered across movement, rendering and spawning becomes a painful migration when art moves to 16 px tiles.'],
          ['Chunk addressing for large maps',
           'A 4096x4096 tile map is 16M cells; you do not keep it all hot. Split into fixed chunks, e.g. 32x32 tiles per chunk. Chunk coordinate is <code>cx = Math.floor(tx / CHUNK)</code>, local index is <code>lx = ((tx % CHUNK) + CHUNK) % CHUNK</code> to handle negatives. This gives O(1) lookup and a natural streaming unit: load chunks within radius R of the camera. A chunk key can be packed as <code>(cx &lt;&lt; 16) ^ (cy &amp; 0xffff)</code> for a hash map. Keep chunk size a power of two so modulo becomes a bit mask.'],
          ['Neighbor queries and edge cases',
           'Gameplay constantly asks for neighbors: 4-way for platformer solids, 8-way for autotiling. Precompute direction tables <code>DIR4 = [[1,0],[-1,0],[0,1],[0,-1]]</code>. When a point lies exactly on a tile edge, define ownership: the convention "edge belongs to the higher index" avoids gaps. For mouse picking, subtract the map origin before dividing; a map drawn at world offset (100, 50) means tile (0,0) is not at world (0,0). Write a round-trip test: for every tile center, <code>worldToTile(tileToWorldCenter(t)) == t</code>. Run it for negative coordinates too.']
        ],
        code: [
          ['ts', `// Tile/grid math with negative-safe chunk addressing
export const TILE = 16;
export const CHUNK = 32; // tiles per chunk side

export function worldToTile(wx: number, wy: number) {
  return { tx: Math.floor(wx / TILE), ty: Math.floor(wy / TILE) };
}
export function tileToWorld(tx: number, ty: number) {
  return { x: tx * TILE, y: ty * TILE };
}
export function tileToChunk(tx: number, ty: number) {
  const mod = (n: number, m: number) => ((n % m) + m) % m;
  return {
    cx: Math.floor(tx / CHUNK), cy: Math.floor(ty / CHUNK),
    lx: mod(tx, CHUNK), ly: mod(ty, CHUNK),
  };
}
export function chunkKey(cx: number, cy: number): number {
  return ((cx & 0xffff) << 16) | (cy & 0xffff);
}
// Round-trip check
for (const [wx, wy] of [[-1, -1], [0, 0], [15.9, 31.9], [-16.1, 0]]) {
  const t = worldToTile(wx, wy); const w = tileToWorld(t.tx, t.ty);
  console.log(wx, wy, "-> tile", t.tx, t.ty, "origin", w.x, w.y);
}`],
          ['gdscript', `# Godot 4 TileMapLayer picking and neighbor scan
extends TileMapLayer

const DIR4 := [Vector2i(1,0), Vector2i(-1,0), Vector2i(0,1), Vector2i(0,-1)]

func tile_at_world(world_pos: Vector2) -> Vector2i:
    return local_to_map(to_local(world_pos))

func is_solid(cell: Vector2i) -> bool:
    var data := get_cell_tile_data(cell)
    return data != null and data.get_custom_data("solid") == true

func solid_neighbors(cell: Vector2i) -> Array[Vector2i]:
    var out: Array[Vector2i] = []
    for d in DIR4:
        var n := cell + d
        if is_solid(n):
            out.append(n)
    return out

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseButton and event.pressed:
        var cell := tile_at_world(get_global_mouse_position())
        print("cell=", cell, "solid=", is_solid(cell), "neighbors=", solid_neighbors(cell).size())`]
        ]
      },
      {
        id: 'gd03-t5',
        title: '1.5 Deterministic Fixed-Point and Float Choices',
        lead: 'Most 2D games use floats safely, but lockstep netcode, replays and some physics edge cases benefit from fixed-point or strict float discipline.',
        h4: [
          ['Where floats go wrong',
           'IEEE 754 floats are deterministic on the same CPU with the same compiler flags, but cross-platform determinism breaks on: x87 80-bit intermediate precision, fused multiply-add differences, <code>-ffast-math</code> reordering, and different <code>sin/cos</code> implementations. For a single-player 2D game this does not matter. For lockstep multiplayer or a replay system that re-simulates inputs, a 0.0001 divergence in a collision normal can desync two clients within minutes. The first decision is therefore: do you need bit-identical simulation across machines? If no, use floats and save the engineering cost.'],
          ['Fixed-point basics',
           'Fixed-point stores real numbers as integers scaled by a constant, e.g. Q16.16 uses 16 bits fraction so 1.0 is <code>1 &lt;&lt; 16</code>. Addition is integer addition; multiply is <code>(a * b) &gt;&gt; 16</code> using a 64-bit intermediate. Range with signed 32-bit Q16.16 is about -32768 to 32767 with 1/65536 precision, enough for a 2D world measured in pixels. You get identical results on every platform and trivial serialization. The cost is manual overflow care, slower division, and no native trig—use lookup tables for sin/cos.'],
          ['A pragmatic middle ground',
           'Many 2D engines keep float rendering but run gameplay logic at a fixed timestep (e.g. 60 Hz, dt = 1/60) with consistent operation order. Store authoritative state as integers where natural: tile coords, hit points, money, frame counters. Use floats for positions but quantize at network boundaries (send position as int16 pixels). Record inputs, not state, for replays; re-simulate at the same fixed dt. This gives reproducible behavior for most cases without a full fixed-point math library. Document the rule: "simulation uses fixed dt; render interpolates between previous and current state."']
        ],
        code: [
          ['ts', `// Minimal Q16.16 fixed-point for deterministic 2D math
const FRAC = 16;
const ONE = 1 << FRAC;

export type Fx = number; // int32 in JS number

export const fxFromInt = (n: number): Fx => (n << FRAC) | 0;
export const fxFromFloat = (f: number): Fx => Math.round(f * ONE) | 0;
export const fxToFloat = (a: Fx): number => a / ONE;
export const fxAdd = (a: Fx, b: Fx): Fx => (a + b) | 0;
export const fxSub = (a: Fx, b: Fx): Fx => (a - b) | 0;
export const fxMul = (a: Fx, b: Fx): Fx => Math.floor((a * b) / ONE) | 0;
export const fxDiv = (a: Fx, b: Fx): Fx => Math.floor((a * ONE) / b) | 0;

// Deterministic movement: 1.5 pixels/frame for 3 frames = 4.5 pixels
let pos: Fx = fxFromInt(10);
const vel: Fx = fxFromFloat(1.5);
for (let i = 0; i < 3; i++) pos = fxAdd(pos, vel);
console.log(fxToFloat(pos)); // 14.5 exactly on every platform`],
          ['csharp', `// Fixed-timestep accumulator: deterministic simulation, smooth render
public sealed class FixedStepLoop {
    public const double Dt = 1.0 / 60.0; // 60 Hz simulation
    private double _acc;
    private double _prevX, _currX;
    private double _x = 10, _vx = 120; // pixels, pixels/sec

    public void Update(double frameDt) {
        _acc += frameDt;
        if (_acc > 0.25) _acc = 0.25; // spiral-of-death cap
        while (_acc >= Dt) {
            _prevX = _x;
            _x += _vx * Dt; // fixed dt only
            _acc -= Dt;
            _currX = _x;
        }
    }

    public double RenderX() {
        double alpha = _acc / Dt; // 0..1 interpolation factor
        return _prevX + (_currX - _prevX) * alpha;
    }
}`]
        ]
      }
    ]
  },
  {
    id: 'gd03-c2',
    title: '2 · Sprites, Atlases and Texture Packing',
    lead: 'Sprites are the visible atoms of a 2D game. This chapter covers image formats, atlas packing, trim and pivot metadata, nine-slice UI sprites, and the runtime loader contract that keeps draw calls low and pixels crisp.',
    topics: [
      {
        id: 'gd03-t6',
        title: '2.1 Sprite Assets and Import Settings',
        lead: 'An import pipeline turns source art into runtime-ready textures with known size, filter mode, premultiplication and metadata.',
        h4: [
          ['Source format versus runtime format',
           'Keep source art in lossless formats: PNG for flat sprites, PSD/Aseprite for layered work. The runtime may use GPU-compressed formats (ASTC/ETC2 on mobile, BC7 on desktop) for large backgrounds, but pixel-art sprites usually stay as RGBA8 because compression artifacts are visible on hard edges. A 256x256 RGBA8 sprite is 256 KB uncompressed; BC7 cuts to 64 KB but smudges 1 px outlines. Establish a rule per asset class: characters/UI = uncompressed atlas, large backgrounds = compressed, normal maps = BC5. Record the rule in the importer config so artists do not guess.'],
          ['Filter and premultiply decisions',
           'Nearest-neighbor filtering preserves pixel art; linear filtering suits high-res art and downscaled assets. Mipmaps help when a sprite is minified (a 512 px icon drawn at 64 px) but blur pixel art if enabled by mistake. Premultiplied alpha prevents dark fringes at transparent edges during linear filtering: store <code>(r*a, g*a, b*a, a)</code> and use a "one, one-minus-src-alpha" blend. Non-premultiplied is simpler for nearest-filter pixel art. Pick one convention for the whole atlas; mixing them produces white or black halos around sprites.'],
          ['Import metadata that must survive',
           'The importer should emit a sidecar record per sprite: source rect, trimmed rect, original size, pivot, pixels-per-unit, and slice borders. Losing pivot information means every animation re-anchor by hand. Losing trim info means collision boxes no longer match the visible frame. A typical pipeline: artist saves <code>hero.aseprite</code>, exporter writes <code>hero.png</code> + <code>hero.json</code>, build packs into atlas and rewrites frame names to stable IDs. The runtime never reads PSD files; it reads only the packed atlas and its manifest.']
        ],
        code: [
          ['json', `{
  "frames": {
    "hero_idle_0": {
      "frame": { "x": 2, "y": 2, "w": 24, "h": 30 },
      "rotated": false,
      "trimmed": true,
      "spriteSourceSize": { "x": 4, "y": 2, "w": 24, "h": 30 },
      "sourceSize": { "w": 32, "h": 32 },
      "pivot": { "x": 0.5, "y": 1.0 },
      "duration": 120
    }
  },
  "meta": {
    "app": "aseprite",
    "image": "hero_atlas.png",
    "size": { "w": 256, "h": 256 },
    "scale": "1",
    "format": "RGBA8888"
  }
}`],
          ['bash', `# TexturePacker CLI: pack sprites into a 2048 atlas with trim and JSON manifest
TexturePacker \\
  --format json-hash \\
  --data ./build/atlas/characters.json \\
  --sheet ./build/atlas/characters.png \\
  --max-size 2048 \\
  --size-constraints POT \\
  --algorithm MaxRects \\
  --trim-sprite-names \\
  --trim-mode Trim \\
  --extrude 1 \\
  --shape-padding 2 \\
  --border-padding 2 \\
  --disable-rotation \\
  ./art/characters/exported/*.png

# --extrude 1 prevents edge bleeding when sampling at texel boundaries.
# --disable-rotation keeps frame math simple for pixel-art pipelines.`]
        ]
      },
      {
        id: 'gd03-t7',
        title: '2.2 Texture Atlases and Draw-Call Reduction',
        lead: 'A GPU draw call has fixed CPU overhead. Atlases group many sprites into one texture so the renderer can batch them.',
        h4: [
          ['Why atlases matter',
           'Each texture switch can force a new draw call or batch break. A scene with 200 sprites from 200 separate PNGs may issue 200 draws; the same sprites in one atlas can render in 1 draw (or a handful when materials differ). On mobile, draw-call overhead is often the CPU bottleneck before fill rate. A practical target is under 100 draw calls for a 2D scene on mid-range phones. Atlases also improve texture cache locality because adjacent sprites share pages. The tradeoff is memory: a half-empty 2048x2048 RGBA8 atlas costs 16 MB even if it holds 2 MB of sprites.'],
          ['Packing strategy',
           'Use MaxRects or Skyline packing for good area use; shelf packing is simpler but wastes more space. Sort sprites by height descending before shelf packing. Disable rotation for pixel art to avoid sampling artifacts. Add 1-2 px padding (extrude/bleed) so bilinear filtering or mip sampling never pulls neighbor pixels. Group sprites by usage: UI atlas, gameplay atlas, biome-specific atlas. Putting menu icons and level enemies in one atlas means the menu keeps level textures resident. Measure atlas occupancy; below 70% usually means you should split or shrink the page.'],
          ['Runtime atlas lookup',
           'The runtime loads the atlas texture once and a manifest mapping sprite name to UV rect and metadata. A draw submits a quad with UVs from the manifest. Hot-reload in development should rebuild only changed atlases; use a content hash in the filename (<code>characters.a1f3c.png</code>) so the browser/GPU cache invalidates correctly. For streamed games, keep atlases per level chunk. Never hard-code UV coordinates in gameplay code—reference sprite IDs so the packer can rearrange freely.']
        ],
        code: [
          ['ts', `// Runtime atlas: resolve sprite id to UVs and draw metadata
export interface Frame {
  x: number; y: number; w: number; h: number;
  srcX: number; srcY: number; srcW: number; srcH: number; // trimmed
  pivotX: number; pivotY: number;
}

export class Atlas {
  constructor(
    public readonly imageW: number,
    public readonly imageH: number,
    public readonly frames: Record<string, Frame>,
  ) {}

  uvs(name: string) {
    const f = this.frames[name];
    if (!f) throw new Error("missing sprite: " + name);
    // UVs in 0..1, top-left origin
    return {
      u0: f.x / this.imageW, v0: f.y / this.imageH,
      u1: (f.x + f.w) / this.imageW, v1: (f.y + f.h) / this.imageH,
      w: f.w, h: f.h, px: f.pivotX, py: f.pivotY,
    };
  }
}

const atlas = new Atlas(256, 256, {
  "hero_idle_0": { x:2,y:2,w:24,h:30, srcX:4,srcY:2,srcW:32,srcH:32, pivotX:16,pivotY:32 }
});
console.log(atlas.uvs("hero_idle_0"));`],
          ['json', `{
  "atlas": {
    "image": "characters.a1f3c9.png",
    "width": 2048,
    "height": 2048,
    "premultipliedAlpha": false,
    "filter": "nearest"
  },
  "sprites": {
    "hero/idle_0": { "x": 2, "y": 2, "w": 24, "h": 30, "ox": 4, "oy": 2, "ow": 32, "oh": 32, "px": 0.5, "py": 1.0 },
    "hero/run_0":  { "x": 30, "y": 2, "w": 26, "h": 29, "ox": 3, "oy": 3, "ow": 32, "oh": 32, "px": 0.5, "py": 1.0 },
    "fx/dust_0":   { "x": 60, "y": 2, "w": 8,  "h": 8,  "ox": 0, "oy": 0, "ow": 8,  "oh": 8,  "px": 0.5, "py": 0.5 }
  },
  "groups": { "gameplay": ["hero/*", "fx/*"], "ui": ["ui/*"] }
}`]
        ]
      },
      {
        id: 'gd03-t8',
        title: '2.3 Trimming, Pivots and Nine-Slice',
        lead: 'Trim removes transparent borders to save atlas space, pivots define origin for rotation and placement, and nine-slice scales UI without stretching corners.',
        h4: [
          ['Trim without breaking logic',
           'A 128x128 source frame with a small character in the middle wastes atlas space. Trimming stores only the non-transparent bounding box plus an offset (<code>spriteSourceSize</code>) back to the original canvas. Rendering must add the offset so the frame still aligns with the character\'s feet. If you forget the offset, the character jitters as different frames have different trim boxes. Collision shapes should be authored against the original size or against a named attachment point, not against the trimmed quad. Automated tests can diff "rendered bounds with trim offset" against "source bounds" for every frame.'],
          ['Pivot conventions',
           'Pivot is the point that stays fixed when rotating or flipping. Platformer characters usually use bottom-center (feet) so they stand on the ground regardless of frame height. Top-down characters often use center. Projectiles may use center or muzzle tip. Store pivot as normalized (0..1) or pixels in source space; be explicit about Y direction. A mismatch between exporter and runtime (one uses top-left origin, other bottom-left) shifts every sprite by its height. Name pivots in the pipeline (<code>foot</code>, <code>center</code>, <code>hand_r</code>) so gameplay code can attach weapons without pixel guessing.'],
          ['Nine-slice for UI panels',
           'Nine-slice splits a sprite into 3x3 regions: corners keep original size, edges stretch along one axis, center stretches both. This lets one 32x32 panel draw as any size without distorted corners. Define four borders: left, right, top, bottom in pixels. For a rounded 16 px corner, borders are 6,6,6,6. The runtime draws 9 quads with mapped UVs. Do not nine-slice pixel art at non-integer scales or corners will blur. Validate that <code>left+right &lt; width</code> and <code>top+bottom &lt; height</code>; bad borders produce negative-sized middle quads.']
        ],
        code: [
          ['ts', `// Nine-slice draw plan (returns 9 destination/UV rects)
export interface Rect { x: number; y: number; w: number; h: number; }
export interface Borders { l: number; r: number; t: number; b: number; }

export function nineSlice(dst: Rect, src: Rect, b: Borders): Array<{ dst: Rect; uv: Rect }> {
  const xs = [0, b.l, dst.w - b.r, dst.w];
  const ys = [0, b.t, dst.h - b.b, dst.h];
  const us = [0, b.l, src.w - b.r, src.w];
  const vs = [0, b.t, src.h - b.b, src.h];
  const out: Array<{ dst: Rect; uv: Rect }> = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      out.push({
        dst: { x: dst.x + xs[col], y: dst.y + ys[row], w: xs[col+1]-xs[col], h: ys[row+1]-ys[row] },
        uv:  { x: src.x + us[col], y: src.y + vs[row], w: us[col+1]-us[col], h: vs[row+1]-vs[row] },
      });
    }
  }
  return out.filter(q => q.dst.w > 0 && q.dst.h > 0);
}
// 32x32 panel drawn at 200x80 keeps 6px corners intact
console.log(nineSlice({x:0,y:0,w:200,h:80},{x:0,y:0,w:32,h:32},{l:6,r:6,t:6,b:6}).length);`],
          ['json', `{
  "name": "ui/panel_wood",
  "frame": { "x": 100, "y": 40, "w": 32, "h": 32 },
  "nineSlice": { "left": 6, "right": 6, "top": 6, "bottom": 6 },
  "pivot": { "x": 0.0, "y": 0.0, "space": "topLeft" },
  "pixelsPerUnit": 16,
  "wrapMode": "clamp",
  "notes": "Draw at integer multiples of 16px for crisp corners; min size 12x12."
}`]
        ]
      },
      {
        id: 'gd03-t9',
        title: '2.4 Sprite Batching and Material Rules',
        lead: 'Batching merges many sprites into one draw. The batch breaks whenever texture, shader, blend mode or render state changes.',
        h4: [
          ['The batch key',
           'A batcher groups quads that share the same GPU state: texture, material/shader, blend mode, scissor, and render target. The key is often a tuple <code>(textureId, shaderId, blend, layer)</code>. Sorting by this key minimizes state changes but can conflict with draw order. For 2D, a common approach is: sort by layer, then by texture within layer. Transparent sprites that must respect back-to-front order cannot be freely re-sorted by texture, so atlas coverage matters more for them. Track batch breaks per frame in a debug counter; spikes after adding a new effect usually mean a stray texture or blend mode.'],
          ['Dynamic vertex buffers',
           'A sprite batcher fills a CPU-side vertex buffer with quad vertices (pos, uv, color) and uploads once per flush. For 10,000 sprites * 4 vertices * 32 bytes, that is 1.28 MB per frame—fine for a dynamic buffer. Use indexed quads (6 indices per sprite, or 4 vertices with a shared index pattern) to reduce vertex count. Map the buffer write-only to avoid GPU sync stalls. On WebGL2, <code>bufferSubData</code> into a pre-allocated buffer outperforms recreating it. Measure upload time; if it exceeds 1 ms, reduce sprite count or split static geometry into a persistent buffer.'],
          ['When batching is not enough',
           'Batching fails when each sprite needs unique shader parameters. Solutions: pack per-sprite data into a second texture (transform/color palette), use instanced rendering with per-instance attributes, or use a texture array. For tinting, multiply vertex color instead of a uniform. For outline thickness per sprite, store it in vertex data. The rule of thumb: if a value varies per sprite but comes from a small set, encode it in vertices; if it varies per material, accept the batch break. Profile on target hardware, not only on desktop.']
        ],
        code: [
          ['ts', `// Minimal CPU-side sprite batch builder
export type Quad = { x:number;y:number;w:number;h:number; u0:number;v0:number;u1:number;v1:number; rgba:number; };

export class SpriteBatch {
  verts: number[] = []; // x,y,u,v,color repeated
  drawCalls = 0;

  push(q: Quad): void {
    const {x,y,w,h,u0,v0,u1,v1,rgba} = q;
    // two triangles: 0-1-2, 2-1-3
    this.verts.push(
      x,   y,   u0,v0,rgba,  x+w, y,   u1,v0,rgba,  x,   y+h, u0,v1,rgba,
      x,   y+h, u0,v1,rgba,  x+w, y,   u1,v0,rgba,  x+w, y+h, u1,v1,rgba,
    );
  }

  flush(upload: (data: Float32Array) => void): void {
    if (this.verts.length === 0) return;
    upload(new Float32Array(this.verts));
    this.drawCalls++;
    this.verts.length = 0;
  }
}

const b = new SpriteBatch();
for (let i=0;i<500;i++) b.push({x:i,y:0,w:16,h:16,u0:0,v0:0,u1:1,v1:1,rgba:0xffffffff});
b.flush((_buf) => {/* gl.bufferSubData(...) */});
console.log("sprites=500 verts=", 500*6, "drawCalls=", b.drawCalls);`],
          ['glsl', `#version 300 es
precision mediump float;
in vec2 v_uv;
in vec4 v_color;
uniform sampler2D u_atlas;
out vec4 outColor;

void main() {
  vec4 tex = texture(u_atlas, v_uv);
  // Vertex color tint: avoids per-sprite uniform changes and batch breaks.
  outColor = tex * v_color;
  if (outColor.a < 0.01) discard; // alpha test for cutout sprites
}

// Batch rule: same atlas + same shader + same blend = one draw.
// Changing u_atlas or blend mode forces flush before next quad.`]
        ]
      },
      {
        id: 'gd03-t10',
        title: '2.5 Aseprite/TexturePacker Pipeline',
        lead: 'A repeatable export pipeline turns art source files into packed atlases with stable IDs, trim data and animation tags.',
        h4: [
          ['Source of truth and exported artifacts',
           'The <code>.aseprite</code> file is the source of truth; PNG sheets and JSON metadata are build artifacts. Never hand-edit generated atlas PNGs because the next export overwrites them. Store sources in <code>art/src/</code> and outputs in <code>build/atlas/</code>. Add outputs to <code>.gitignore</code> if the team regenerates on build, or commit them if you need deterministic builds without the Aseprite CLI. The key is one rule, documented, enforced by CI. A forgotten re-export is the source of "it works on my machine but the sprite is old in the build".'],
          ['Tag-driven animation export',
           'Aseprite tags name frame ranges (idle, run, hit). Export with <code>--list-tags</code> and <code>--format json-array</code> so the manifest includes tag frame ranges and per-frame durations. This removes manual frame counting. Use consistent tag names across characters (<code>idle</code>, <code>run</code>, <code>attack</code>) so gameplay code can request animations generically. Validate at build time: every required tag exists, frame durations are > 0, and no frame exceeds the atlas max size. Fail the build on missing tags rather than discovering at runtime.'],
          ['Build script and cache',
           'A build script should skip unchanged sources. Hash the source file plus exporter version and settings; if the hash matches, reuse the previous output. This keeps iteration fast when only one character changed. In CI, run a clean export and compare against committed manifests when manifests are versioned. Log atlas occupancy and page count. A sudden jump from 1 atlas page to 3 means someone added huge untrimmed frames—catch it in the build log, not in a memory crash on mobile.']
        ],
        code: [
          ['bash', `#!/usr/bin/env bash
set -euo pipefail
SRC=art/src
OUT=build/atlas
mkdir -p "$OUT"

# Export each aseprite file with tags and trimmed frames
for f in "$SRC"/*.aseprite; do
  base=$(basename "$f" .aseprite)
  aseprite -b "$f" \\
    --sheet "$OUT/\${base}.png" \\
    --data "$OUT/\${base}.json" \\
    --format json-array \\
    --list-tags \\
    --list-slices \\
    --trim \\
    --inner-padding 1 \\
    --sheet-pack
  echo "exported $base"
done

# Pack exported sheets into final atlas (deterministic order)
TexturePacker --format json-hash --data "$OUT/game.json" --sheet "$OUT/game.png" \\
  --max-size 2048 --extrude 1 --shape-padding 2 --algorithm MaxRects \\
  --disable-rotation $(ls "$OUT"/*.png | grep -v game.png | sort)`],
          ['json', `{
  "frames": [
    { "filename": "hero 0", "frame": {"x":1,"y":1,"w":24,"h":30}, "duration": 120 },
    { "filename": "hero 1", "frame": {"x":27,"y":1,"w":24,"h":30}, "duration": 120 },
    { "filename": "hero 2", "frame": {"x":53,"y":1,"w":26,"h":29}, "duration": 80 }
  ],
  "meta": { "frameTags": [
    { "name": "idle", "from": 0, "to": 1, "direction": "forward" },
    { "name": "run",  "from": 2, "to": 7, "direction": "forward" },
    { "name": "hit",  "from": 8, "to": 10, "direction": "forward" }
  ], "slices": [
    { "name": "hitbox", "keys": [{ "frame": 0, "bounds": {"x":8,"y":6,"w":16,"h":24} }] }
  ]}
}`]
        ]
      }
    ]
  }
];
