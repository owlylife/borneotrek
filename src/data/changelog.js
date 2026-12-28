// Flat-IIFE safe release changelog data (newest first)
export const CHANGELOG_RELEASES = [
    {
        version: '4.2',
        tag: 'VERSION 4.2',
        date: '2026-12-28',
        title: 'IMPROVE GRAPHICS — PROCEDURAL PBR, PMREM SKY, CONTACT AO, VOLUMETRIC HEADLIGHTS & PRESET GATING',
        badge: 'LATEST',
        accent: '#22d3ee',
        summary: 'Version 4.2 upgrades visual realism across every graphics tier with procedural PBR normal/roughness maps, PMREM sky-dome reflections, soft contact AO, volumetric headlights, foliage rim lighting, dappled canopy shadows, instanced wheel dust/mud/mist plumes, high-speed radial motion blur, and wet-surface reflections with strict per-preset gating and GPU capability guards.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: 'Instanced Wheel Particle Plumes (Dust, Laterite Mud & Mist)',
                        text: 'Added a velocity-aligned instanced billboard particle system (src/world/realismFx.js) with procedural soft-alpha dust, Borneo red-laterite mud splatter, and elongated water-spray/mist textures scaled by wheel slip, offRoadGrip, weather, and HIGH / ULTRA / EXTREME presets (up to 900 particles).'
                    },
                    {
                        lead: 'Speed & Nitro Radial Motion Blur with Subtle Chromatic Fringe',
                        text: 'Added a GLSL ES 1.00 radial motion blur pass with a sharp center deadzone above 118 km/h and during nitro bursts, tiered across HIGH (6 samples), ULTRA (10 samples), and EXTREME (14 samples plus subtle edge chromatic aberration) with dynamic FOV kick.'
                    },
                    {
                        lead: 'Procedural PBR Surfaces, PMREM Sky, Contact AO & Volumetric Lighting',
                        text: 'Added procedural PBR normal/roughness surface detail, PMREM environment reflections, grounded vehicle contact AO, volumetric headlight beams, foliage rim lighting, dappled canopy shadow patterns, and wet-surface IBL/planar reflection modes gated per quality tier.'
                    }
                ]
            },
            {
                kind: 'Improved',
                items: [
                    {
                        lead: 'Strict Preset Gating & WebGL Capability Guards',
                        text: 'Extended EXTREME_GFX_PRESET_PROFILES with explicit v4.2 feature toggles and caps across LOW through EXTREME, lowered micro-map/PBR texture-unit thresholds for broader hardware compatibility, added planar reflection capability probing, and protected contact AO and volumetric beam helpers from unintended shadow-cast overrides.'
                    }
                ]
            }
        ]
    },
    {
        version: '4.1',
        tag: 'VERSION 4.1',
        date: '2026-12-25',
        title: 'EXTREME & ULTRA GRAPHICS PRESETS, METRO WARNING STRIP & MAXED BIOME CEILINGS',
        badge: 'STABLE',
        accent: '#f97316',
        summary: 'Version 4.1 introduces a 5-tier graphics preset system (LOW / MEDIUM / HIGH / ULTRA / EXTREME) across Settings and Race Setup with a compact non-blocking flat Metro pre-activation warning for EXTREME, quick one-click step-down back to ULTRA or HIGH, maxed draw distance, shadows, terrain micro-textures, procedural vehicle subdivision, 640-particle plumes, and lush multi-tier Sabah rainforest foliage & boulders (especially on OFF ROAD) guarded for GPU and WebGL context safety.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: '5-Tier Graphics Quality Selector (LOW / MEDIUM / HIGH / ULTRA / EXTREME)',
                        text: 'Expanded graphics quality selection in both Settings (#settings-overlay) and Race Setup (#race-setting-overlay) with ULTRA and EXTREME presets, persisting confirmed presets cleanly in localStorage.'
                    },
                    {
                        lead: 'Subtle Flat Metro Pre-Activation Warning & One-Click Step-Down',
                        text: 'Added a compact, non-blocking flat 0px Metro warning strip (#extreme-gfx-warning) before activating EXTREME with Cancel and Activate EXTREME actions, plus one-click step-down buttons back to ULTRA or HIGH in Settings, Race Setup, Pause, and an automatic low-FPS HUD strip.'
                    },
                    {
                        lead: 'Maxed Biome Foliage, Boulders, Terrain Micro-Textures & Vehicle Detail (EXTREME_GFX_*)',
                        text: 'Pushed visual ceilings up to 6,800m draw distance, wide-frustum 4096px soft shadows, procedural linear micro-bump & specular roughness terrain maps, multi-tier emergent rainforest crowns, tropical understory ferns, high-subdivision mossy outcrop boulders & crushed-shale cobbles across all 4 tracks (especially OFF ROAD), finer procedural vehicle sculpting with vented brake rotor hats, and 640-particle multi-plume pools.'
                    }
                ]
            },
            {
                kind: 'Improved',
                items: [
                    {
                        lead: 'Guarded DPR, Texture-Unit & WebGL Context-Loss Recovery',
                        text: 'Clamped DPR against device renderbuffer dimensions and 4K framebuffer pixel budgets, guarded micro-bump/roughness maps against fragment texture-unit limits, and added automatic graceful step-down recovery on WebGL context loss or render exceptions.'
                    }
                ]
            }
        ]
    },
    {
        version: '4.0',
        tag: 'VERSION 4.0',
        date: '2026-12-25',
        title: 'PROCEDURAL VEHICLES + PNG LAMP OVERLAYS & OFF ROAD SABAH FOREST TRAIL',
        badge: 'STABLE',
        accent: '#22c55e',
        summary: 'Version 4.0 scraps the experimental cutout car sprites in favor of full procedural 3D chassis vehicles with chassis-attached PNG headlight & taillight overlays, and introduces a 4th stage: OFF ROAD (Borneo Off-Road Trail) with a dense Sabah rainforest biome, dynamic trail widths, boulders, and offRoadGrip-scaled super-rough gravel.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: '4th Stage: OFF ROAD (Borneo Off-Road Trail)',
                        text: 'Added a new 5.0 km Sabah forest circuit (offroad_forest) featuring a dense multi-tier rainforest canopy, grounded roadside boulders, smoothly widening and slimming dynamic trail widths (8.4m tight technical chutes to 15.6m open pockets), and adaptive classroom gates & barriers.'
                    },
                    {
                        lead: 'Super-Rough Gravel Zones (offRoadGrip Scaling)',
                        text: 'Added coarse chunky super-rough gravel sections (rough_gravel) that penalize top speed and traction proportionally to each vehicle\'s offRoadGrip stat, paired with cobble suspension chatter, subtle player camera vibration, and heavy low-mid gravel crunch audio.'
                    },
                    {
                        lead: 'Chassis-Attached PNG Headlight & Taillight Overlays (assets/lamps/)',
                        text: 'Restricted raster PNG assets strictly to transparent headlight flare/beam and taillight/brake/reverse glow overlays (src/models/lampOverlays.js), parented directly to each vehicle\'s chassisGroup so they pitch, roll, yaw, and respond dynamically to weather, braking, and reverse gear.'
                    }
                ]
            },
            {
                kind: 'Changed',
                items: [
                    {
                        lead: 'Restored Procedural 3D Chassis Vehicles & SVG Garage Cards',
                        text: 'Scrapped the experimental billboarded car-cutout pipeline and restored the full sculpted Three.js procedural vehicle meshes, OEM conformal polycarbonate lenses (src/models/lamps.js), and crisp SVG garage thumbnails.'
                    },
                    {
                        lead: '4-Stage Race Setup & Leaderboard Filters',
                        text: 'Expanded Race Setup (#race-stage-grid) to a balanced 4-circuit Metro grid and added the Off Road stage filter tab to the Leaderboard while keeping Sabah Cup (3-Stage), mandatory classroom gates, 10% wrong-answer speed clamp, and independent Auto-Gas ON/OFF intact.'
                    }
                ]
            }
        ]
    },
    {
        version: '3.1',
        tag: 'VERSION 3.1',
        date: '2026-12-21',
        title: 'SAINS KSSR BAHASA MELAYU, KUNDASANG UPHILL SEAL, 10% GATE PENALTY, MANUAL CORNERING & LOBBY MUSIC',
        badge: 'STABLE',
        accent: '#f97316',
        summary: 'Version 3.1 classroom & driving physics upgrade: localized Bahasa Melayu Sains KSSR question pack, full-depth opaque mountain sub-base sealing Kundasang uphill switchbacks, punishing 10% wrong-answer speed clamp with stall/nitro lockout, true unassisted manual cornering (with explicit Auto-Drive toggle), and warm procedural Web Audio lobby music.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: 'Bahasa Melayu Sains KSSR Question Pack (Tahun 4–6)',
                        text: 'Localized the Sains classroom gate bank (science_y6 / SAINS) into concise, natural Bahasa Melayu aligned with Malaysian primary school KSSR Sains terminology (fotosintesis, penyerapan air, kitar hidup, sumber tenaga, pengalir & penebat, gerhana, daya geseran, keperluan asas hidupan) for high-speed single-player and 6-digit RTDB multiplayer legibility.'
                    },
                    {
                        lead: 'Procedural Web Audio Lobby Music (LOBBY_MUSIC_*)',
                        text: 'Added a zero-asset warm low-mid pad & soft arpeggio Web Audio synth loop (< 920 Hz lowpass, click-free gain ramps) that auto-unlocks on the first user gesture, plays across Garage, Race Setup, Bot Draft, Multiplayer Lobby, Service Park, and Cup Podium, fades out when racing begins, and persists flat Metro mute/volume controls in localStorage.'
                    }
                ]
            },
            {
                kind: 'Improved',
                items: [
                    {
                        lead: 'Heavier 10% Wrong-Answer Speed Clamp & Stall Window',
                        text: 'Wrong classroom gate answers now clamp vehicle speed to 10% of current speed (speed * 0.10) paired with a 1.5s reduced-throttle bog & nitro-lockout recovery window, tabular-nums HUD STALL countdown, and descending stall audio cue (0 HP damage, zero reverse-gear glitches).'
                    },
                    {
                        lead: 'True Manual Cornering & Explicit Auto-Drive Toggle',
                        text: 'Disabled implicit spline corner auto-turning, wall-repulsion bounce, and centerline stuck-glide during manual driving so cars run wide and crash/scrape into corners and barriers unless actively steered, while keeping the explicit Auto-Drive toggle user-controlled (never silently re-enabled on spawn or lap start).'
                    }
                ]
            },
            {
                kind: 'Fixed',
                items: [
                    {
                        lead: 'Kundasang Uphill Under-Track Visibility Seal',
                        text: 'Eliminated under-track daylight/void gaps on Kundasang Highland Climb by adding a continuous opaque 3D roadbed sub-base hull, a curvature-clamped full-depth opaque mountain slope apron extending into the valley floor (-6.8m), overlapped road-to-shoulder seams, DoubleSide surface materials, and banked uphill chase-camera surface clearance.'
                    }
                ]
            }
        ]
    },
    {
        version: '3.0',
        tag: 'VERSION 3.0',
        date: '2026-12-18',
        title: 'METRO UI, GHOST TRIAL, SABAH CUP, CUSTOM PACKS & STEEPER KUNDASANG',
        badge: 'MILESTONE',
        accent: '#f97316',
        summary: 'Complete Version 3.0 release: Phase 1 flat 0px Metro motorsport UI, Phase 2 Ghost Replay, 3x+ Shockwave Overdrive, Scholar Badge & 2D Minimap Splits, and Phase 3 Sabah Cup (3-Stage) Championship + Service Park, Custom Teacher Question Pack (with MP RTDB sync), Feathered Track-Edge Blending, 180m Kundasang Hillclimb with Anti-Floating Guardrails, and Sky Panorama Cleanup.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: 'Sabah Rally Championship Mode (3-Stage Cup + Service Park) (Phase 3)',
                        text: 'Added SABAH CUP (3-STAGE) from the Garage chaining Borneo Classic (Dusk), Kundasang Hillclimb (Morning Mist), and Tongod Mud Trail (Tropical Monsoon) with a persistent 6-driver Championship Points Table (10-8-6-4-2-1 + 1 SCHOLAR bonus), a flat Metro Service Park between stages to spend gate-accuracy repair credits on Hull HP, and a Sabah Cup Podium & Final Standings screen.'
                    },
                    {
                        lead: 'Custom Teacher Question Pack Builder & MP RTDB Sync (Phase 3)',
                        text: 'Added #custom-pack-overlay accessible from Race Setup and Multiplayer Host Lobby supporting Pack Title, 6–30 questions in Question | Correct Answer | Wrong Option format, JSON Import/Export/File upload, localStorage persistence as custom_teacher (safe fallback to math_junior), and automatic Firebase RTDB room sync & cleanup.'
                    },
                    {
                        lead: 'Ghost Replay & "Beat the Teacher" Time Trial (Phase 2)',
                        text: 'Recorded { t, s, lat, yaw } telemetry every ~150 ms in single-player, saved Local Personal Best ghosts per (stageId, laps) in localStorage, added OFF | MY BEST | TEACHER toggles with inline Export/Import Ghost JSON/code sharing, and rendered a translucent cyan/amber holographic 3D ghost vehicle with a GHOST label.'
                    },
                    {
                        lead: 'Gate Streak Shockwave Overdrive & SCHOLAR Badge (Phase 2)',
                        text: 'Added gateStreak and perfectGates tracking (1–2x nitro refill; 3x+ triggers a 3s SHOCKWAVE 3X! overdrive with magenta/amber flames, FOV widen, and pothole/mud slowdown immunity), plus a post-race SCHOLAR badge for 100% gate accuracy persisted as scholar: true on leaderboard entries.'
                    },
                    {
                        lead: 'Bottom-Left 2D Spline Minimap & Split-Time Deltas (Phase 2)',
                        text: 'Upgraded the bottom-left 2D track minimap using getTrackPointAt (start/finish tick, gate markers, Player/Rivals/Ghost moving dots) and added a ~2.2s tabular-nums split-time delta flash (-0.84s / +0.62s) when crossing classroom gates and lap sectors.'
                    },
                    {
                        lead: 'Flat 0px Metro Design System & Typography (Phase 1)',
                        text: 'Replaced rounded/bordered cards with sharp 0px Metro geometry, typography-driven hierarchy (bold italic Barlow Condensed display + tabular-nums Inter UI), subtle obsidian scrims, Rally Amber-Orange (#f97316 -> #ea580c) primary CTAs, and Nitro Cyan (#06b6d4) telemetry accents.'
                    },
                    {
                        lead: 'Single-Row Vehicle Strip, SVG Stage Silhouettes & Radial Speedo (Phase 1)',
                        text: 'Redesigned the Garage with a single-row scroll-snapping horizontal vehicle strip, collapsed Leaderboard drawer, inline SVG stage silhouettes, weather-tinted tiles, full-width Starting Grid P2–P6 switchers, and an inline SVG radial RPM/Speed arc.'
                    }
                ]
            },
            {
                kind: 'Improved',
                items: [
                    {
                        lead: 'Smooth Left & Right Track-Edge Blending (Phase 3)',
                        text: 'Added feathered left/right road-to-shoulder seam strips and outer mountain skirts with alphaMap feathering, vertex-color fog blending, and safe valley-floor clearance across all 3 stages and weather presets.'
                    },
                    {
                        lead: 'Steeper 180 m Kundasang Hillclimb Profile (Phase 3)',
                        text: 'Raised Kundasang Highland Climb to a 180 m summit with 14%–18% switchback gradients and 2-pass symmetric vertical spline smoothing across crests and valleys.'
                    },
                    {
                        lead: 'Uncluttered In-Race HUD, Settings & 2-Column MP Lobby (Phase 1)',
                        text: 'Moved Audio, Fullscreen, Touch Controls, Reset Car, and Settings into Pause, removed nested box-inside-box frames across Settings and Multiplayer Lobby, and kept top-right HUD minimal.'
                    }
                ]
            },
            {
                kind: 'Fixed',
                items: [
                    {
                        lead: 'Sky Panorama Cleanup & Mobile Touch Split Line Removal (Phase 3)',
                        text: 'Eliminated the far-plane-clipped black sky circle with a camera-centered 2048x512 panoramic sky dome featuring weather-tailored sky gradients, subtle clouds, and distant mountain silhouettes, and removed the faint center divider line between left/right mobile touch steering zones.'
                    },
                    {
                        lead: 'Anti-Floating Gates & Anti-Clipping Slope Guardrails (Phase 3)',
                        text: 'Extended gate pillars/plinths and exterior wing stanchions into steep embankments, conformed lane approach strips to curved crests, grounded cars/AI/ghosts with 4-wheel + nose/tail overhang sampling, aligned pickups to road normals, and protected chase camera clearance on steep switchbacks.'
                    },
                    {
                        lead: 'Dropdown Clipping & Desktop/Mobile Landscape Overflow (Phase 1)',
                        text: 'Eliminated Starting Grid dropdown truncation via full-width car switchers and tuned responsive rules for zero clipping or overflow at both 1280x720 desktop and 844x390 mobile landscape.'
                    }
                ]
            }
        ]
    },
    {
        version: '2.0',
        tag: 'VERSION 2.0',
        date: '2026-12-17',
        title: 'MULTI-STAGE SABAH RALLY, CLASSROOM GATES & MULTIPLAYER',
        badge: 'MILESTONE',
        accent: '#00e5ff',
        summary: 'Three Sabah stages, live weather presets, mandatory classroom gate packs, 22-car roster with Proton X30 i-HEV, animated 5-bot draft, 6-digit auto-closing multiplayer rooms, and projector spectator TV mode.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: 'Multi-Stage Sabah Rally & Weather',
                        text: 'Added 3 playable tracks (Borneo Classic ~5.5 km loop, Kundasang Hillclimb ~4.8 km highland switchbacks, Tongod Mud Trail ~5.2 km laterite clay & river crossings) and 3 weather presets (Dusk, Morning Mist, Tropical Rain with quality-scaled rain streaks & wet grip scaling).'
                    },
                    {
                        lead: 'Garage RACE SETTING Menu & Mandatory Classroom Gate Packs',
                        text: 'Added bold Garage RACE SETTING modal bundling Stage, Weather, Laps, and Gate Pack (Math Jr, Math Sr, English Grammar, Science Y6) for both Single-Player and Multiplayer, removed the "off" gate bypass, and added a post-race collapsible Review Missed Gates summary.'
                    },
                    {
                        lead: '[22] Proton X30 1.5 i-HEV & 3D Pickups',
                        text: 'Expanded the Malaysian roster to 22 vehicles with Proton X30 1.5 i-HEV (full-width rear LED lightbar & cyan hybrid trim), plus spinning +30 HP 3D repair gear pickups along the track.'
                    },
                    {
                        lead: 'Animated 5-Bot Smart Draft & Real Finish Standings',
                        text: 'Added pre-race animated CHOOSING... 5-bot rival matchmaking (MATCHED vs WILDCARD Sabah tags with manual car overrides) and finish standings showing the actual active racers.'
                    },
                    {
                        lead: '6-Digit Auto-Closing Multiplayer & Projector Spectator Mode',
                        text: 'Added Firebase RTDB (asia-southeast1) 6-digit numeric rooms (100000–999999), AI bot backfill up to 6 racers, 18 Hz snapshot interpolation, 1-rematch support, automatic post-race room deletion, and Teacher HOST AS SPECTATOR broadcast HUD (TV AUTO, HELI CAM, DRIVER CAM, clickable standings tower, and 1–6 hotkeys).'
                    }
                ]
            },
            {
                kind: 'Improved',
                items: [
                    {
                        lead: '3D Mesh, Headlight & Card Polish',
                        text: 'Added 3D Bi-LED projector & fang DRL headlights on [02] Isuzu D-Max X-Terrain, boosted kid-friendly vehicle durability (maxHealth 140–220 & capped pothole/obstacle HP hits), and refreshed Garage car cards with diagonal gradient SVG side-profile thumbnails.'
                    },
                    {
                        lead: 'EV & Hybrid Inverter Acoustics',
                        text: 'Lowered EV/Hybrid inverter whine pitch in EngineSynth for a warmer, less fatiguing cabin and race tone.'
                    },
                    {
                        lead: 'Classroom Gate Readability',
                        text: 'Added auto-scaling/wrapping 3D lane gate signs and +25% reading lead time on text-heavy English Grammar and Science Y6 gate packs.'
                    }
                ]
            },
            {
                kind: 'Fixed',
                items: [
                    {
                        lead: 'Rear Window & Side Glass Clipping Across Archetypes',
                        text: 'Matched cabinPlanTaper between cabins, windshields, and tumblehome side windows across SUVs, hatchbacks, sedans, pickups, and boxy 4x4s; straightened rear cabin backlight profiles with +0.056m glass clearance, increased side glass/pillar clearance, and added polygonOffset (-2, -2) to glassMat.'
                    },
                    {
                        lead: 'v2.0 Audit Visual & State Guards',
                        text: 'Fixed weather lighting when Shadows are toggled OFF, Kundasang Hillclimb summit skirt drop, stage-switch GPU/background resource leaks via worldFeatures.dispose(), multiplayer rematch stale-packet race conditions, multiplayer pause restart guard, lobby state reset on garage exit, and immediate HUD hide on finish/wreck.'
                    }
                ]
            }
        ]
    },
    {
        version: '1.2',
        tag: 'VERSION 1.2',
        date: '2026-12-13',
        title: 'SETTINGS PANEL, 21-CAR ROSTER, AUDIO DSP & ONLINE LEADERBOARD',
        badge: 'MILESTONE',
        accent: '#ffb300',
        summary: 'Expanded roster to 21 Malaysian vehicles, added Firebase Firestore online leaderboard, Asphalt 8 touch controls, 3-2-1 cinematic start, turbo/surface audio DSP, ground-slope physics fix, and live Graphics & Audio Settings.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: '21-Car Malaysian Roster Expansion',
                        text: 'Expanded the garage from 11 launch models to 21 homologated Malaysian vehicles across 4x4 Pickups, Boxy 4x4s, SUVs/EVs, Hatchbacks, and Sport Sedans (including BYD Sealion 7, GWM Tank 300 HEV, Omoda C9 PHEV, Suzuki Jimny 5-Door, Proton S70 RS, Honda Civic RS, and Perodua Traz).'
                    },
                    {
                        lead: 'Graphics & Audio Settings Modal',
                        text: 'Added live Settings panel accessible from Garage, Race HUD, and Pause with Master Sound toggle, Engine and Environment/SFX volume sliders, Quality Preset (LOW / MEDIUM / HIGH), Sun Shadows toggle, and HUD FPS counter.'
                    },
                    {
                        lead: 'Firebase Firestore Leaderboard & Driver Tags',
                        text: 'Added cloud-synced Firestore online leaderboard with localStorage fallback, driver tag input, lap filters, and real-only post-race standings scoped to the current race.'
                    },
                    {
                        lead: '3-2-1 Cinematic Start, Spectators & Fullscreen Toggle',
                        text: 'Added sweeping 3-2-1 countdown camera, selective roadside rally spectators, and Garage/HUD fullscreen toggle with mobile pseudo-fullscreen fallback.'
                    }
                ]
            },
            {
                kind: 'Improved',
                items: [
                    {
                        lead: 'Asphalt 8 Tap-to-Steer & Forced-Landscape Mobile Controls',
                        text: 'Replaced drift with crisp tap-to-steer split-screen left/right steering zones paired with Boost and Brake pedals plus portrait-to-landscape guard for mobile play.'
                    },
                    {
                        lead: 'Turbo Acoustics & Surface Audio DSP',
                        text: 'Refined turbo spool, blow-off valve (BOV) chirp, asphalt/dirt/gravel/river tire noise, and collision/pothole impact SFX.'
                    }
                ]
            },
            {
                kind: 'Fixed',
                items: [
                    {
                        lead: 'Ground-Clipping & Opera Mobile Rendering',
                        text: 'Fixed chassis ground-clipping with grounded road-slope pitch/roll physics and resolved Opera Mobile WebGL/canvas sizing and touch-control issues.'
                    }
                ]
            }
        ]
    },
    {
        version: '1.0',
        tag: 'VERSION 1.0',
        date: '2026-12-10',
        title: 'BASELINE BORNEOTREK 3D OFF-ROAD RALLY & MATH GATES',
        badge: 'LAUNCH',
        accent: '#ff4d00',
        summary: 'Initial modular Three.js r128 WebGL Sabah off-road rally foundation with quick-addition math gates, procedural Malaysian 3D vehicles, combustion engine synth, and single-bundle build pipeline.',
        sections: [
            {
                kind: 'Added',
                items: [
                    {
                        lead: 'Modular Three.js r128 Rally Engine',
                        text: 'Built core 3D WebGL track renderer, camera rig, nitro boost, durability/fuel loop, and Borneo Classic ~5.5 km all-surface Sabah loop (tarmac, gravel, laterite dirt, river crossings, and potholes).'
                    },
                    {
                        lead: 'Quick-Addition Math Gate Arcade Loop',
                        text: 'Added 3D overhead lane math gates where correct answers award speed/nitro rewards and wrong answers slow the racer without instant knockout.'
                    },
                    {
                        lead: 'Initial 11 Malaysian Vehicles & Procedural Audio',
                        text: 'Created procedural ExtrudeGeometry + LatheGeometry 3D vehicle meshes for 11 launch Malaysian cars/pickups and zero-sample Web Audio combustion EngineSynth.'
                    },
                    {
                        lead: 'Zero-Dependency Build Verifier',
                        text: 'Added build.py ES module graph verifier, delimiter/block-comment checker, and flat-IIFE dist/bundle.js bundler.'
                    }
                ]
            }
        ]
    }
];
