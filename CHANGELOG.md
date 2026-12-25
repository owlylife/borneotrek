# BORNEOTREK Changelog

All notable changes to **BorneoTrek** across **Version 4.0 (Trial)**, **Version 3.1**, **Version 3.0**, **Version 2.0**, **Version 1.2**, and **Version 1.0** are documented in this file (newest first).

---

## Version 4.0 (Trial) (2026-12-25)

### Added
- **Nano Banana Multi-Angle Vehicle Assets (`assets/cars/`):** Generated 88 transparent RGBA PNG sprites (`rear.png`, `rear34.png`, `side.png`, `front34.png`) plus `_shadow.png` across all 22 Malaysian vehicles with clean alpha cutouts, uniform studio lighting, zero baked-in text/watermarks, and flat `0px` Metro UI card presentation (`border-radius: 0`).
- **Asset Manifest & Weather-Matched 3D Sprite Rig (`src/data/carAssets.js`, `src/models/vehicles.js`):** Added `ASSET_CAR_*` / `V4_CAR_*` path resolution, asset preloading, road-grounded cylindrical Y-billboarding, and stage weather tinting (`Dusk`, `Morning Mist`, `Tropical Rain`) without harsh V-shaped contrast.
- **Service Park Vehicle Inspection Bay & Build Asset Verification (`src/ui/`, `build.py`):** Added `#sp-car-bay` in Sabah Cup Service Park displaying the player's Nano Banana vehicle sprite and hull integrity status, and added `verify_and_sync_car_assets()` in `build.py` to validate PNG headers and sync `assets/cars/` into `dist/assets/cars/`.

### Improved
- **Unified UI & Race Wiring:** Replaced all Garage dock, Starting Grid (`P2`–`P6`), Multiplayer lobby roster, Sabah Cup Podium, in-race chase/AI, and holographic Ghost visuals with Nano Banana PNG assets while preserving suspension/slope grounding, 10% wrong-answer speed penalty, independent `Auto-Gas` (`ON`/`OFF`) with zero corner auto-steer, mandatory classroom gates, and 6-digit RTDB (`asia-southeast1`) multiplayer.

### Removed
- **Procedural Car Visuals:** Removed `getCarCardThumbSvg` from `src/ui/templates.js`, deleted `src/models/lamps.js`, and removed unused procedural car emblem/plate/decal Canvas generators from `src/world/textures.js`.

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
