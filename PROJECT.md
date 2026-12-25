# BORNEOTREK — Malaysian Off-Road Educational Rally (Version 4.1)

## Project Root Directory
`/home/russeljunior/.gemini/antigravity/scratch/borneotrek`

*(Serve locally with `python3 -m http.server 8765 --directory /home/russeljunior/.gemini/antigravity/scratch/borneotrek` -> `http://localhost:8765/`, and verify ES modules/CSS with `python3 build.py`.)*

---

## File Structure
```text
/home/russeljunior/.gemini/antigravity/scratch/borneotrek/
├── assets/
│   └── lamps/              # Transparent RGBA PNG headlight/taillight/brake/reverse overlays synced to dist/assets/lamps/
├── build.py                # ES module graph verifier, PNG lamp asset sync, & flat-IIFE bundler -> dist/bundle.js
├── database.rules.json     # Firebase RTDB v3.0 security rules for 6-digit rooms & customPack sync
├── index.html              # Entry HTML loading Tailwind, Three.js r128, Google Fonts, main.css & src/main.js
├── package.json            # Project metadata ("build": "python3 build.py")
├── PROJECT.md              # Project overview & handoff reference
└── src/
    ├── main.js             # Multi-stage loader, weather/rain FX, lamp overlay sync, camera/TV director & MP loop
    ├── audio/
    │   ├── EngineSynth.js  # Zero-sample Web Audio combustion-pulse, rough-gravel crunch & EV/hybrid inverter synth
    │   ├── index.js        # Procedural Web Audio coordinator (surface, nitro, countdown, gates, draft, lobby music)
    │   └── lobbyMusic.js   # Warm <920Hz low-mid procedural Web Audio lobby music loop (LOBBY_MUSIC_*)
    ├── data/
    │   ├── catalog.js      # Track/physics constants, surface zones, srgb() helper & 22-vehicle VEHICLE_CATALOG
    │   ├── changelog.js    # Version 4.1 -> 4.0 -> 3.1 -> 3.0 -> 2.0 -> 1.2 -> 1.0 structured release notes
    │   ├── gatePacks.js    # Mandatory classroom gate packs (Math Jr/Sr, English, BM Sains KSSR, Custom Teacher)
    │   ├── matchmaker.js   # Smart rival matchmaker & Sabah 5-bot animated draft lineup generator
    │   └── stages.js       # 4 Sabah stages (borneo_classic, kundasang_hillclimb, tongod_mud_trail, offroad_forest) & weather presets
    ├── models/
    │   ├── lampOverlays.js # Chassis-attached PNG headlight/taillight/brake/reverse overlay rig (V4_LAMP_*)
    │   ├── lamps.js        # Conformal OEM headlamp & tailbar CanvasTextures across all 22 vehicles
    │   └── vehicles.js     # Procedural Three.js vehicle builder (quality-scaled Extrude/Lathe, DRLs, vented rotors)
    ├── net/
    │   └── multiplayer.js  # Firebase RTDB 6-digit rooms, interpolation, rematch & auto-delete lifecycle
    ├── physics/
    │   ├── ghost.js        # Phase 2 Ghost telemetry (~150ms), PB/import storage, Export/Import & 3D holographic actor
    │   └── racer.js        # Racer entity: durability, pothole/obstacle caps, 3x+ Shockwave Overdrive & AI
    ├── styles/
    │   └── main.css        # Flat 0px Metro motorsport CSS (#0b0f17, #f97316, #06b6d4, Barlow Condensed + Inter)
    ├── ui/
    │   ├── index.js        # UI controller (Garage, Race Setup, Starting Grid, HUD, EXTREME warning & step-down)
    │   ├── leaderboard.js  # Stage-aware Firestore + localStorage global leaderboard store
    │   └── templates.js    # Garage, Race Setup, Starting Grid, HUD, Settings, EXTREME warning & changelog templates
    └── world/
        ├── extremeGraphics.js # 5-tier quality profiles (LOW..EXTREME), DPR/pixel-budget & WebGL capability guards (EXTREME_GFX_*)
        ├── textures.js     # Procedural sRGB surface textures, linear micro-bump/roughness maps, adaptive gate signs & 3D pickups
        └── track.js        # Stage-aware TrackSystem, multi-tier foliage/boulder builder with dispose(), gates & 640-particle pool
```

---

## Version 2.0 Feature Summary

### 1. Modular ES Architecture & Verification Tooling
- Clean ES modules under `src/` with [build.py](file:///home/russeljunior/.gemini/antigravity/scratch/borneotrek/build.py) verifying relative imports/exports, balanced delimiters, unterminated block comments, and CSS braces into `dist/bundle.js` (also syntax-checked with `node --check dist/bundle.js`).

### 2. 22 Malaysian Vehicles, Kid-Friendly Durability & Procedural Models
- **Roster (`src/data/catalog.js`)**: 22 Malaysian vehicles (`[01]`–`[22]`, including `BYD Sealion 7`, `GWM Tank 300`, `Omoda C9`, `Suzuki Jimny`, `Proton S70 RS`, `Honda Civic RS`, `Perodua Traz`, and `Proton X30 1.5 i-HEV`) with boosted durability (`maxHealth` 140–220, `potholeResist` 0.76–0.98) and capped pothole/obstacle HP hits plus `+30 HP` 3D repair gear pickups.
- **Procedural 3D Vehicles (`src/models/vehicles.js`, `src/models/lamps.js`)**: Bezier-extruded bodies, concentric wheel-arch cutouts, grooved `LatheGeometry` tires, bespoke OEM conformal headlamps/lightbars, and flush `MeshPhysicalMaterial` glass.

### 3. Multi-Stage Sabah Rally, Weather Presets & World Disposal
- **3 Sabah Stages (`src/data/stages.js`)**: `borneo_classic` (~5.5 km all-surface loop), `kundasang_hillclimb` (~4.8 km tight highland switchbacks up to 80.5 m), and `tongod_mud_trail` (~5.2 km deep red laterite/clay mud & 4 river crossings).
- **3 Weather Presets**: `dusk`, `morning_mist`, and `tropical_rain` (storm lighting, slick grip multiplier, and quality-scaled diagonal rain streaks on `#fx-canvas`), with full GPU resource cleanup via `worldFeatures.dispose()`.

### 4. Classroom Quiz Gates, Smart Bot Draft & Audio Synth
- **Classroom Gate Packs (`src/data/gatePacks.js`)**: `math_junior`, `math_senior`, `english_grammar`, and `science_y6` with auto-scaling/wrapping 3D lane signs, `+25%` reading lead time on text packs, `0 HP` speed-penalty wrong answers, and post-race Missed Gates review.
- **Animated 5-Bot Draft (`src/data/matchmaker.js`)**: Smart rival matchmaking (`MATCHED` vs `WILDCARD`), Sabah rival tags, manual overrides, and draft audio ticks.
- **Procedural Web Audio (`src/audio/`)**: Discrete 4-stroke combustion pulses, turbo/diesel DSP, and warm clamped EV/Hybrid inverter whine.

### 5. 6-Digit Online Multiplayer & Projector Spectator TV Mode
- **Firebase RTDB (`src/net/multiplayer.js`)**: Auto-generated 6-digit rooms (`100000`–`999999`), AI bot backfill up to 6 cars, 18 Hz state broadcast with snapshot interpolation/dead-reckoning, one instant host rematch, and automatic post-race room deletion.
- **Projector Spectator Broadcast Mode**: Teacher `HOST AS SPECTATOR` option with F1-style clickable standings tower, giant 6-digit room code badge, and `TV AUTO` / `HELI CAM` / `DRIVER CAM` (`1`–`6` hotkeys).

### 6. Version 3.0 Simplistic Metro UI & UX Overhaul (Pass 1)
- **Design System (`index.html`, `src/styles/main.css`)**: Flat `0px` sharp Metro geometry with `Barlow Condensed` display headers/telemetry and `Inter` (`tabular-nums`) UI text over borderless obsidian scrims (`#0b0f17`), Rally Amber-Orange (`#f97316 -> #ea580c`) primary CTAs, and Nitro Cyan (`#06b6d4`) telemetry accents.
- **Garage, Race Setup & Starting Grid (`src/ui/`)**: Single-row horizontal vehicle strip, collapsed floating Leaderboard drawer, inline SVG stage track silhouettes and weather-tinted Metro tiles in Race Setup, and full-width `STARTING GRID` (`P2`–`P6`) car switchers (`◀ [Car Short Name] ▶`).
- **In-Race HUD, Pause, Settings & MP Lobby**: Borderless top-left rank/lap/timer, slim flat Nitro/HP/Fuel bars, minimal top-right Camera (`C`) & Pause (`II`) with utilities moved into Pause, borderless radial SVG RPM/Speed arc, 4s auto-fading key hints, unboxed Settings (`3px` sliders), 2-column Multiplayer Lobby, and clickable `Version 3.0` changelog modal.

### 7. Version 3.0 Phase 2 — Ghost Replay, Shockwave Overdrive & Live Minimap Splits
- **Ghost Replay & "Beat the Teacher" (`src/physics/ghost.js`)**: ~150 ms `{ t, s, lat, yaw }` telemetry, `localStorage` Personal Best per `(stageId, laps)`, `OFF | MY BEST | TEACHER` toggle with inline Export/Import JSON/code, and translucent cyan/amber holographic 3D ghost vehicle with `GHOST` sprite.
- **Shockwave 3x Overdrive & `SCHOLAR` Badge (`src/physics/racer.js`, `src/world/track.js`, `src/ui/leaderboard.js`)**: 3+ consecutive correct gates trigger a 3s `SHOCKWAVE 3X!` overdrive (magenta/amber flames, FOV widen, pothole/mud slowdown immunity), and 100% gate accuracy awards `SCHOLAR` persisted as `scholar: true`.
- **Bottom-Left 2D Minimap & Split Deltas (`src/ui/index.js`, `src/main.js`)**: Spline-sampled (`getTrackPointAt`) minimap with start/finish tick, gate markers, and Player/Rivals/Ghost dots, plus ~2.2s `tabular-nums` split-time deltas at gates and lap sectors.

### 8. Version 3.0 Phase 3 — Sabah Cup, Custom Teacher Packs, Track-Edge Blending & Steep Kundasang
- **Sabah Rally Championship (`src/main.js`, `src/ui/`)**: `SABAH CUP (3-STAGE)` chains `Borneo Classic` (Dusk), `Kundasang Hillclimb` (Morning Mist), and `Tongod Mud Trail` (Tropical Monsoon) with a persistent 6-driver points table (`10, 8, 6, 4, 2, 1` + `+1` `SCHOLAR` bonus), flat Metro `#service-park-overlay` hull repair using gate-accuracy credits, and `#cup-podium-overlay`.
- **Custom Teacher Question Pack (`src/data/gatePacks.js`, `src/net/multiplayer.js`, `src/ui/`)**: `#custom-pack-overlay` modal (`Pack Title`, `6–30` `Question | Correct Answer | Wrong Option` lines, JSON Import/Export/File upload, `localStorage` `custom_teacher` with `math_junior` fallback) + Firebase RTDB `customPack` room metadata sync and auto-cleanup on room close.
- **Track-Edge Blending, 180 m Kundasang & Sky Panorama (`src/world/track.js`, `src/world/textures.js`, `src/physics/`)**: Feathered left/right seam strips and outer fog-blended skirts (`EDGE_BLEND_*`), 180 m `kundasang_hillclimb` switchbacks with 2-pass spline smoothing, grounded gate pillars/wings/props, 4-wheel + nose/tail overhang grounding for cars/ghosts, camera-centered `2048x512` weather sky panorama (`SKY_PANO_*`), and borderless mobile touch steering zones.

### 9. Version 3.1 — Bahasa Melayu Sains KSSR, Kundasang Sub-Base Seal, 10% Wrong-Gate Clamp, Manual Cornering & Lobby Music
- **Bahasa Melayu Sains KSSR Pack (`src/data/gatePacks.js`)**: Localized `science_y6` (`SAINS`) into 32 concise Malaysian KSSR primary Sains questions (*fotosintesis*, *penyerapan air*, *kitar hidup*, *sumber tenaga*, *pengalir & penebat*, *gerhana*, *daya geseran*, *keperluan asas hidupan*) compatible with single-player, Sabah Cup, and 6-digit Firebase RTDB multiplayer rooms.
- **Kundasang Uphill Under-Track Seal (`src/world/track.js`, `src/main.js`)**: Continuous opaque 3D roadbed sub-base hull, curvature-clamped full-depth opaque mountain apron down to `y = -6.8 m` below the valley floor, `0.55 m` tucked road-to-shoulder seam overlap, `DoubleSide` surface materials, and bank-aware uphill camera surface clearance.
- **10% Wrong-Answer Speed Clamp & True Manual Cornering (`src/physics/racer.js`, `src/world/track.js`, `src/ui/`)**: Wrong classroom gate answers drop forward speed to `speed * 0.10` with a `1.5s` reduced-throttle & nitro-lockout `STALL` window (`tabular-nums` HUD readout, zero reverse-gear glitches); normal manual driving removes implicit spline corner auto-turning, wall-repulsion bounce, and centerline stuck-glide while keeping explicit `Auto-Drive` (`Auto: OFF` default) manual-only.
- **Procedural Web Audio Lobby Music (`src/audio/lobbyMusic.js`, `src/audio/index.js`, `src/ui/`)**: Zero-asset `LOBBY_MUSIC_*` warm low-mid pad & mellow arpeggio synth loop with auto-unlock on first user gesture, automatic fade-out when racing starts, and flat Metro Garage/Settings mute & volume persistence in `localStorage`.

### 10. Version 4.0 — Procedural Cars + Chassis-Attached PNG Lamp Overlays & `OFF ROAD` Forest Trail
- **4th Stage `OFF ROAD` (`offroad_forest`) & Super-Rough Gravel (`src/data/stages.js`, `src/world/track.js`, `src/physics/racer.js`)**: 5.0 km Sabah rainforest trail with dynamic `8.4 m`–`15.6 m` corridor widths, grounded mossy boulders, and `offRoadGrip`-scaled `rough_gravel` zones.
- **Procedural 3D Vehicles + PNG Lamp Overlays (`src/models/vehicles.js`, `src/models/lampOverlays.js`, `assets/lamps/*.png`)**: Full sculpted procedural 3D chassis meshes paired with yaw/pitch/roll-tracked transparent PNG headlight flare/beam and taillight/brake/reverse overlays.

### 11. Version 4.1 — `EXTREME` & `ULTRA` Graphics Presets, Flat Metro Warning Strip & Guarded GPU Ceilings
- **5-Tier Quality Selector & Pre-Activation Metro Warning (`src/world/extremeGraphics.js`, `src/ui/`)**: `LOW` / `MEDIUM` / `HIGH` / `ULTRA` / `EXTREME` presets in both Settings and Race Setup (`localStorage` persisted once confirmed), gated by a compact non-blocking flat `0px` Metro warning strip (`#extreme-gfx-warning`) with **Cancel** and **Activate EXTREME**, plus one-click step-down controls back to `ULTRA` or `HIGH` in Settings, Race Setup, Pause, and low-FPS HUD.
- **Maxed Visual Ceilings & Context Safety (`EXTREME_GFX_*`)**: `6,800 m` draw distance, `4096 px` wide-frustum soft shadows, procedural micro-bump & specular roughness terrain maps, multi-tier emergent rainforest crowns, tropical understory ferns, high-subdivision mossy boulders & crushed-shale cobbles across all 4 tracks (especially `OFF ROAD`), finer procedural vehicle subdivision with vented brake rotor hats, and 640-particle multi-plume pools—clamped against hardware DPR/pixel-budget/texture-unit limits with graceful WebGL context-loss step-down recovery.
