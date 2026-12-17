# BORNEOTREK Changelog

All notable changes to **BorneoTrek** across **Version 3.0**, **Version 2.0**, **Version 1.2**, and **Version 1.0** are documented in this file (newest first).

---

## Version 3.0 (2026-12-17)

### Added
- **Ghost Replay & "Beat the Teacher" Time Trial (Phase 2):** Sampled lightweight `{ t, s, lat, yaw }` telemetry every ~150 ms during single-player runs, persisted Personal Best ghosts per `(stageId, laps)` in `localStorage`, added `OFF` | `MY BEST` | `TEACHER` ghost toggles plus inline Export/Import JSON/code sharing in `RACE SETUP` & Finish screens, and rendered a translucent cyan/amber holographic 3D ghost vehicle with a crisp `GHOST` label.
- **Gate Streak Shockwave Overdrive & `SCHOLAR` Badge (Phase 2):** Added `gateStreak` and `perfectGates` tracking (`1–2x` standard nitro refill; `3x+` triggers a 3-second `SHOCKWAVE 3X!` overdrive with magenta/amber exhaust flames, subtle FOV widen, and pothole/mud slowdown immunity), plus a post-race `SCHOLAR` badge for 100% gate accuracy persisted as `scholar: true` on leaderboard entries.
- **Bottom-Left Live 2D Minimap & Sector Split-Time Deltas (Phase 2):** Moved and upgraded the minimalist 2D track minimap to the bottom-left HUD using `getTrackPointAt` (start/finish tick, gate markers, and Player/Rivals/Ghost moving dots) paired with a ~2.2s `tabular-nums` split-time delta flash (`-0.84s` / `+0.62s`) at classroom gates and lap sectors.
- **Simplistic Flat `0px` Metro Design System (`Barlow Condensed` + `Inter`):** Replaced rounded/bordered boxes with sharp `0px` Metro geometry, typography-driven hierarchy (`tabular-nums` for telemetry), borderless obsidian scrims, Rally Amber-Orange (`#f97316 -> #ea580c`) primary `RACE` CTAs, and Nitro Cyan (`#06b6d4`) telemetry accents.
- **Single-Row Garage Strip & Collapsed Leaderboard Drawer:** Replaced the 2-tier car grid with a single-row scroll-snapping horizontal vehicle strip (`◀`/`▶` arrows), slim flat Event Setup strip, borderless right telemetry scrim, and an unclipped left Leaderboard drawer collapsed by default.
- **Race Setup Track Silhouettes & Weather Tiles:** Added inline SVG track-layout silhouettes projected from stage control points on all 3 Sabah stages, atmospheric gradient tints on weather tiles, clean `1 / 2 / 3 / 5` lap tiles, and the 4 mandatory classroom gate pack tiles without redundant `SELECT`/`SELECTED` chips.
- **Starting Grid (`P2`–`P6`) & Radial SVG Speedometer:** Redesigned Bot Draft into a full-width `STARTING GRID` with non-clipping `◀ [Car Short Name] ▶` rival switchers, and added an inline SVG radial RPM/Speed arc with digital `KM/H` readout and 4-second auto-fading desktop key hints.

### Improved
- **Streamlined In-Race HUD & Pause Utilities:** Simplified top-left telemetry to a borderless position/lap/timer readout, slimmed top-center Nitro/HP/Fuel bars, and moved Audio, Fullscreen, Touch Controls, Reset Car, and Settings into the Pause modal leaving only Camera (`C`) and Pause (`II`) in the top-right HUD.
- **Unboxed Settings & 2-Column Multiplayer Lobby:** Removed nested box-inside-box framing across Settings (thin `3px` rectangular-thumb sliders) and Multiplayer Lobby (clean 2-column Create Room / Join Room layout with subtle vertical divider).

### Fixed
- **Dropdown Clipping & Responsive Overflow:** Replaced narrow `<select>` dropdowns in Starting Grid (which clipped to `DRAFT - [`) with full-width car switchers and verified zero clipping across `1280x720` desktop and `844x390` mobile landscape.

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
