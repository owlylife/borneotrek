# BORNEOTREK Changelog

All notable changes to **BorneoTrek** across **Version 4.1**, **Version 4.0**, **Version 3.1**, **Version 3.0**, **Version 2.0**, **Version 1.2**, and **Version 1.0** are documented in this file (newest first).

---

## Version 4.1 (2026-12-25)

### Added
- **5-Tier Quality Selector (`LOW` / `MEDIUM` / `HIGH` / `ULTRA` / `EXTREME`) (`src/world/extremeGraphics.js`, `src/ui/templates.js`, `src/ui/index.js`):** Expanded the graphics quality selector in both **Settings** and **Race Setup** with **`ULTRA`** and **`EXTREME`** presets, persisted in `localStorage` once confirmed.
- **Subtle Flat Metro Pre-Activation Warning & One-Click Step-Down (`src/ui/templates.js`, `src/ui/index.js`, `src/styles/main.css`):** Selecting **`EXTREME`** first reveals a compact, non-blocking flat `0px` Metro warning strip (`#extreme-gfx-warning`, zero rounded cards, zero SaaS gradients, zero heavy scrim) with **Cancel** (keeps current preset untouched) and **Activate EXTREME** (applies and persists immediately), paired with one-click step-down controls back to **`ULTRA`** or **`HIGH`** in Settings, Race Setup, Pause, and an automatic low-FPS HUD strip.
- **Maxed Visual Ceilings Across All 4 Tracks (`src/world/extremeGraphics.js`, `src/world/track.js`, `src/world/textures.js`, `src/models/vehicles.js`, `src/models/lampOverlays.js`):** Pushed draw distance (`6,800 m`), fog clarity, wide-frustum `4096 px` soft shadows, procedural linear micro-bump & specular roughness terrain textures (`rough_gravel`, `gravel`, `dirt`, `asphalt`, `rock`), 640-particle multi-plume pools, higher-subdivision procedural vehicles (`curveSegments: 28`, 44-segment grooved tires, vented brake rotor hats), and dense multi-tier rainforest canopy crowns, tropical understory ferns, mossy outcrop boulders, and crushed-shale cobbles across all 4 circuits (especially **`OFF ROAD`**).

### Improved
- **Guarded DPR, Texture-Unit & WebGL Context-Loss Safety (`src/world/extremeGraphics.js`, `src/world/track.js`, `src/main.js`):** Clamped DPR against device `MAX_RENDERBUFFER_SIZE` / `MAX_TEXTURE_SIZE` and 4K framebuffer pixel budgets, gated secondary micro-bump and roughness maps on hardware fragment texture-unit headroom, and added graceful automatic step-down recovery on WebGL render errors or context loss/restoration.

---

## Version 4.0 (2026-12-25)

### Added
- **4th Stage — `OFF ROAD` (`offroad_forest` / Borneo Off-Road Trail) (`src/data/stages.js`, `src/world/track.js`, `src/world/textures.js`):** Added a 5.0 km Sabah forest circuit with a dense multi-tier rainforest tree canopy, grounded roadside mossy boulders placed safely outside the driving corridor, smoothly widening and slimming dynamic trail widths (`8.4 m` technical chutes to `15.6 m` open pockets), and dynamically scaled classroom gates & wing barriers.
- **Super-Rough Gravel Zones (`offRoadGrip` Scaling) (`src/physics/racer.js`, `src/audio/EngineSynth.js`):** Added chunky `rough_gravel` zones that heavily bog down low-`uiOffroad` road cars while letting high-`uiOffroad` 4x4/rally trucks retain strong momentum, paired with multi-frequency cobble suspension chatter, subtle player camera vibration, and coarse gravel crunch acoustics.
- **Chassis-Attached PNG Headlight & Taillight Overlays (`assets/lamps/*.png`, `src/models/lampOverlays.js`, `build.py`):** Restricted raster PNG usage strictly to clean transparent headlight flare/beam and taillight/brake/reverse glow overlays parented directly to each vehicle's `chassisGroup` so they rotate, pitch, roll, and bounce with the car and modulate smoothly with weather, braking, and reverse gear.

### Changed
- **Scrapped Nano Banana Car Cutouts & Restored Procedural 3D Vehicles (`src/models/vehicles.js`, `src/models/lamps.js`, `src/ui/templates.js`):** Reverted the experimental Nano Banana billboarded car-sprite trial and restored full procedural Three.js chassis sculpting, OEM polycarbonate optical lenses, and SVG garage thumbnails.
- **4-Circuit Race Setup & Leaderboard (`src/ui/templates.js`, `src/ui/index.js`):** Updated Race Setup to a 2x2 4-circuit Metro grid and added `Off Road` to the Leaderboard stage filters while preserving `SABAH CUP (3-STAGE)`, mandatory classroom gates (no `"off"`), 10% wrong-answer speed clamp, and independent `Auto-Gas` (`ON`/`OFF`).

---

## Version 3.1 (2026-12-21)

### Added
- **Bahasa Melayu Sains KSSR Question Pack (`src/data/gatePacks.js`):** Rewrote and expanded the Sains classroom gate bank (`science_y6` / `SAINS`) into concise, natural **Bahasa Melayu** aligned with Malaysian KSSR primary school Sains terminology (*fotosintesis*, *penyerapan air*, *kitar hidup*, *sumber tenaga*, *pengalir & penebat*, *gerhana*, *daya geseran*, *keperluan asas hidupan*) while preserving high-speed 3D sign legibility, `custom_teacher`, and 6-digit Firebase RTDB room compatibility.
- **Procedural Web Audio Lobby Music (`src/audio/lobbyMusic.js`, `LOBBY_MUSIC_*`):** Added a lightweight zero-asset procedural Web Audio lobby music loop (warm `< 920 Hz` low-mid twilight pads, soft sub-bass, and mellow arpeggio with click-free exponential/target gain ramps) that auto-unlocks on the first user gesture, plays across Garage, Race Setup, Bot Draft, Multiplayer Lobby, Service Park, and Sabah Cup Podium, smoothly fades out and pauses during active racing or mute, and includes flat `0px` Metro toggle + volume slider controls persisted in `localStorage`.

### Improved
- **Heavier 10% Wrong-Answer Speed Clamp & Stall Lockout (`src/physics/racer.js`, `src/world/track.js`, `src/ui/index.js`):** Upgraded wrong classroom gate answers to clamp speed to **10% of current forward speed** (`speed * 0.10`) paired with a `1.5s` reduced-throttle engine-bog and nitro-lockout recovery window, `tabular-nums` HUD `STALL` countdown feedback, and descending stall SFX—without `NaN`, reverse-gear glitches on steep climbs, or breaking `gateStreak` resets.
- **True Manual Cornering & Explicit Auto-Drive Toggle (`src/physics/racer.js`, `src/main.js`, `src/ui/`):** Removed implicit spline corner auto-turning, wall-repulsion inward bounce, early gate-verge funneling, and automatic centerline stuck-glide during normal manual driving so unsteered cars run wide along their tangent and crash/scrape into outer corners, boulders, or barriers; kept the explicit **Auto-Drive** toggle (`Auto: OFF` default) active only when manually enabled by the user.

### Fixed
- **Kundasang Uphill Under-Track Visibility Fix (`src/world/track.js`, `src/main.js`):** Closed all under-track visibility gaps when driving uphill on `kundasang_hillclimb` by adding a continuous opaque 3D roadbed sub-base foundation hull, a curvature-clamped full-depth opaque mountain apron anchored into the valley floor (`y = -6.8 m`), overlapped road-to-shoulder seams (`0.55 m` tuck eliminating curved chord-sag slits), `DoubleSide` surface materials, and lateral/bank-aware uphill chase-camera clearance while keeping all anti-floating/anti-clipping guardrails intact.

---

## Version 3.0 (2026-12-18)

### Added
- **Sabah Rally Championship Mode (3-Stage Cup + Service Park) (Phase 3):** Added `SABAH CUP (3-STAGE)` from the Garage chaining Stage 1 `Borneo Classic` (Golden Dusk), Stage 2 `Kundasang Hillclimb` (Morning Mist), and Stage 3 `Tongod Mud Trail` (Tropical Monsoon) with a persistent 6-driver Championship Points Table (`10, 8, 6, 4, 2, 1` + `+1` `SCHOLAR` bonus), a flat Metro Service Park between stages to spend gate-accuracy repair credits on Hull HP, and a Sabah Cup Podium & Final Standings screen.
- **Custom Teacher Question Pack Builder & MP Room Sync (Phase 3):** Added `#custom-pack-overlay` accessible from Race Setup and Multiplayer Host Lobby supporting `Pack Title`, `6–30` questions in `Question | Correct Answer | Wrong Option` format, JSON Import/Export/File upload, `localStorage` persistence as `custom_teacher` (safe fallback to `math_junior`), and automatic Firebase RTDB room sync & cleanup when the room closes.
- **Ghost Replay & "Beat the Teacher" Time Trial (Phase 2):** Sampled lightweight `{ t, s, lat, yaw }` telemetry every ~150 ms during single-player runs, persisted Personal Best ghosts per `(stageId, laps)` in `localStorage`, added `OFF` | `MY BEST` | `TEACHER` ghost toggles plus inline Export/Import JSON/code sharing in `RACE SETUP` & Finish screens, and rendered a translucent cyan/amber holographic 3D ghost vehicle with a crisp `GHOST` label.
- **Gate Streak Shockwave Overdrive & `SCHOLAR` Badge (Phase 2):** Added `gateStreak` and `perfectGates` tracking (`1–2x` standard nitro refill; `3x+` triggers a 3-second `SHOCKWAVE 3X!` overdrive with magenta/amber exhaust flames, subtle FOV widen, and pothole/mud slowdown immunity), plus a post-race `SCHOLAR` badge for 100% gate accuracy persisted as `scholar: true` on leaderboard entries.
- **Bottom-Left Live 2D Minimap & Sector Split-Time Deltas (Phase 2):** Moved and upgraded the minimalist 2D track minimap to the bottom-left HUD using `getTrackPointAt` (start/finish tick, gate markers, and Player/Rivals/Ghost moving dots) paired with a ~2.2s `tabular-nums` split-time delta flash (`-0.84s` / `+0.62s`) at classroom gates and lap sectors.
- **Simplistic Flat `0px` Metro Design System (`Barlow Condensed` + `Inter`) (Phase 1):** Replaced rounded/bordered boxes with sharp `0px` Metro geometry, typography-driven hierarchy (`tabular-nums` for telemetry), borderless obsidian scrims, Rally Amber-Orange (`#f97316 -> #ea580c`) primary `RACE` CTAs, and Nitro Cyan (`#06b6d4`) telemetry accents.
- **Single-Row Garage Strip, Race Setup SVGs & Starting Grid (Phase 1):** Replaced the 2-tier car grid with a single-row scroll-snapping horizontal vehicle strip (`◀`/`▶` arrows), collapsed Leaderboard drawer, inline SVG stage silhouettes, weather-tinted tiles, full-width `STARTING GRID` (`P2`–`P6`) car switchers, and an inline SVG radial RPM/Speed arc.

### Improved
- **Smooth Left & Right Track-Edge Blending (Phase 3):** Extended feathered left/right road-to-shoulder seam strips and outer mountain skirts with `alphaMap` feathering, vertex-color fog blending, and safe valley-floor clearance across all 3 stages and weather presets.
- **Steeper 180 m Kundasang Hillclimb Profile (Phase 3):** Raised `Kundasang Highland Climb` to a 180 m summit with 14%–18% switchback gradients and 2-pass symmetric vertical spline smoothing across crests and valleys.
- **Streamlined In-Race HUD, Settings & 2-Column MP Lobby (Phase 1):** Moved Audio, Fullscreen, Touch Controls, Reset Car, and Settings into the Pause modal leaving only Camera (`C`) and Pause (`II`) in the top-right HUD, and removed nested box-inside-box framing across Settings and Multiplayer Lobby.

### Fixed
- **Sky Panorama Cleanup & Mobile Touch Split Line Removal (Phase 3):** Replaced the far-plane-clipped black background circle with a camera-centered `2048x512` panoramic sky dome featuring weather-tailored sky gradients, subtle clouds, and minimal distant mountain silhouettes, and removed the faint center divider line between left/right mobile touch steering zones.
- **Anti-Floating Gates & Anti-Clipping Slope Guardrails (Phase 3):** Extended gate pillars/plinths and exterior wing stanchions into steep embankments, conformed lane approach strips to curved crests, grounded cars/AI/ghosts with 4-wheel + nose/tail overhang sampling, aligned pickups to road normals, and protected chase camera clearance on steep switchbacks.
- **Dropdown Clipping & Responsive Overflow (Phase 1):** Replaced narrow `<select>` dropdowns in Starting Grid with full-width car switchers and verified zero clipping across `1280x720` desktop and `844x390` mobile landscape.

---

## Version 2.0 (2026-12-17)

### Added
- **Multi-Stage Sabah Rally & Weather:** Added 3 playable stages (`Borneo Classic` ~5.5 km all-surface loop, `Kundasang Hillclimb` ~4.8 km highland switchbacks, and `Tongod Mud Trail` ~5.2 km deep laterite clay & 4 river crossings) and 3 weather presets (`Dusk`, `Morning Mist`, and `Tropical Rain` with quality-scaled diagonal rain streaks and wet surface grip scaling).
- **Garage `RACE SETTING` Menu & Mandatory Classroom Gate Packs:** Added a bold Garage `RACE SETTING` modal bundling Stage, Weather, Laps, and Classroom Gate Packs (`Math Jr`, `Math Sr`, `English Grammar`, and `Science Y6`) for both Single-Player and Multiplayer, removed the `"off"` / no-gate bypass option, and added a post-race collapsible `Review Missed Gates` summary.
- **`[22] Proton X30 1.5 i-HEV` & 3D Repair Pickups:** Expanded the roster to 22 Malaysian vehicles with Proton X30 1.5 i-HEV (full-width rear LED lightbar and cyan hybrid trim) and added spinning `+30 HP` 3D repair gear pickups along the track.
- **Animated 5-Bot Smart Draft & Real Finish Standings:** Added pre-race animated `CHOOSING...` 5-bot rival matchmaking (`MATCHED` vs `WILDCARD` Sabah rivals with manual car overrides) and finish standings displaying the actual active racers.
- **6-Digit Auto-Closing Multiplayer & Projector Spectator Mode:** Added Firebase RTDB (`asia-southeast1`) 6-digit numeric rooms (`100000`–`999999`), AI bot backfill up to 6 racers, 18 Hz snapshot interpolation/dead-reckoning, 1-rematch support, automatic post-race room deletion, and Teacher `HOST AS SPECTATOR` broadcast HUD (`TV AUTO`, `HELI CAM`, `DRIVER CAM`, clickable F1-style standings tower, and `1`–`6` camera hotkeys).

### Improved
- **3D Mesh, Headlight & Garage Card Polish:** Added 3D Bi-LED projector and fang DRL headlights on `[02] Isuzu D-Max X-Terrain`, boosted kid-friendly vehicle durability (`maxHealth` 140–220 with capped pothole/obstacle HP hits), and updated Garage car cards with diagonal gradient SVG side-profile thumbnails.
- **EV & Hybrid Inverter Acoustics:** Lowered EV/Hybrid inverter whine pitch in `EngineSynth` for a warmer, less fatiguing sound profile.
- **Classroom Gate Readability:** Added auto-scaling and text-wrapping 3D overhead lane signs with `+25%` reading lead time on text-heavy `English Grammar` and `Science Y6` gate packs.

### Fixed
- **Rear Window & Side Glass Clipping Across Archetypes:** Matched `cabinPlanTaper` across cabins, windshields, and tumblehome side windows for SUVs, hatchbacks, sedans, pickups, and boxy 4x4s; straightened curved rear cabin backlights with `+0.056m` glass clearance, increased side-window and pillar/trim outward clearances (`+0.016m` / `+0.022m`), and added `polygonOffset` (`-2, -2`) on `glassMat` to eliminate z-fighting.
- **Version 2.0 Audit Stability & Visual Fixes:** Fixed weather lighting when Shadows are toggled OFF, `Kundasang Hillclimb` summit skirt drop, stage-switch GPU/background resource leaks via `worldFeatures.dispose()`, multiplayer rematch stale-packet race conditions, multiplayer pause restart guard, lobby state reset on garage exit, and immediate HUD hide on finish/wreck.

---

## Version 1.2 (2026-12-13)

### Added
- **21-Car Malaysian Roster Expansion:** Expanded the Garage lineup from 11 launch vehicles to 21 Malaysian models across 4x4 Pickups, Boxy 4x4s, SUVs/EVs, Hatchbacks, and Sport Sedans (including `BYD Sealion 7`, `GWM Tank 300 HEV`, `Omoda C9 PHEV`, `Suzuki Jimny 5-Door`, `Proton S70 RS`, `Honda Civic RS`, and `Perodua Traz`).
- **Graphics & Audio Settings Modal:** Added a live Settings modal accessible from Garage, Race HUD, and Pause with Master Sound toggle (`M`), Engine and Environment/SFX volume sliders, Quality Preset (`LOW` / `MEDIUM` / `HIGH`), Sun Shadows toggle, and HUD FPS counter.
- **Firebase Firestore Online Leaderboard & Driver Tags:** Added Firestore online leaderboard sync with `localStorage` fallback, driver tag input, lap filters, and real-only post-race standings showing current-race finishers.
- **3-2-1 Cinematic Start, Spectators & Fullscreen Toggle:** Added sweeping 3-2-1 countdown camera, selective roadside rally spectators, and Garage/HUD fullscreen toggle (`F`) with mobile pseudo-fullscreen fallback.

### Improved
- **Asphalt 8 Tap-to-Steer & Forced-Landscape Mobile Controls:** Replaced drift with responsive split-screen tap-to-steer zones plus Boost and Brake touch pedals and a portrait-to-landscape guard on smartphones.
- **Turbo Acoustics & Surface Audio DSP:** Refined turbo spool, blow-off valve (BOV) chirp, asphalt/dirt/gravel/river surface noise, and collision/pothole impact SFX.

### Fixed
- **Ground-Clipping & Opera Mobile Rendering:** Fixed chassis ground-clipping with grounded road-slope pitch/roll physics and resolved Opera Mobile WebGL/canvas sizing and touch-control issues.

---

## Version 1.0 (2026-12-10)

### Added
- **Baseline BorneoTrek 3D Off-Road Rally Engine:** Launched the modular Three.js r128 WebGL racing engine with `Borneo Classic` (~5.5 km all-surface Sabah loop), nitro boost, durability/fuel management, and checkpoint/lap timing.
- **Quick-Addition Math Gates:** Added 3D overhead lane math gates where correct answers boost speed and nitro while wrong answers apply a non-lethal speed penalty.
- **Initial 11 Malaysian Vehicles & Procedural Audio:** Created procedural `ExtrudeGeometry` and `LatheGeometry` 3D vehicle meshes for 11 launch Malaysian vehicles and zero-sample Web Audio combustion `EngineSynth`.
- **Single-Bundle Build Pipeline:** Added `build.py` ES module graph verifier, delimiter/block-comment checker, and flat-IIFE `dist/bundle.js` generator.
