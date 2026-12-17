// Flat-IIFE safe release changelog data (newest first)
export const CHANGELOG_RELEASES = [
    {
        version: '3.0',
        tag: 'VERSION 3.0',
        date: '2026-12-17',
        title: 'SIMPLISTIC METRO UI, GHOST TIME TRIAL & SHOCKWAVE OVERDRIVE',
        badge: 'LATEST',
        accent: '#f97316',
        summary: 'Phase 1 flat 0px Metro motorsport UI overhaul plus Phase 2 Ghost Replay ("Beat the Teacher"), 3x+ Gate Streak Shockwave Overdrive, 100% Scholar Badge, Bottom-Left 2D Spline Minimap, and Sector Split-Time Deltas.',
        sections: [
            {
                kind: 'Added',
                items: [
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
                        lead: 'Flat 0px Metro Design System & Typography',
                        text: 'Replaced rounded/bordered cards with sharp 0px Metro geometry, typography-driven hierarchy (bold italic Barlow Condensed display + tabular-nums Inter UI), subtle obsidian scrims, Rally Amber-Orange (#f97316 -> #ea580c) primary CTAs, and Nitro Cyan (#06b6d4) telemetry accents.'
                    },
                    {
                        lead: 'Single-Row Vehicle Strip & Collapsed Leaderboard Drawer',
                        text: 'Redesigned the Garage with a single-row scroll-snapping horizontal vehicle strip (◀/▶ navigation arrows), slim flat Event Setup strip, borderless right telemetry scrim, and an unclipped left Leaderboard drawer collapsed by default.'
                    },
                    {
                        lead: 'SVG Stage Silhouettes & Atmospheric Weather Tiles',
                        text: 'Added normalized inline SVG track-layout silhouettes on all 3 Sabah stage tiles, atmospheric gradient tints on weather tiles, clean 1/2/3/5 lap tiles, and 4 mandatory gate pack tiles without redundant select chips.'
                    },
                    {
                        lead: 'Starting Grid P2–P6 Switcher & Radial SVG Speedometer',
                        text: 'Upgraded Bot Draft to a full-width Starting Grid (P2–P6) with non-clipping ◀ [Car Short Name] ▶ vehicle switchers, and added an inline SVG radial RPM/Speed arc with digital KM/H readout and 4-second auto-fading driving hints.'
                    }
                ]
            },
            {
                kind: 'Improved',
                items: [
                    {
                        lead: 'Uncluttered In-Race HUD & Pause Utilities',
                        text: 'Moved Audio, Fullscreen, Touch Controls, Reset Car, and Settings into the Pause modal so the top-right HUD keeps only Camera (C) and Pause (II), alongside a borderless top-left position/lap/timer readout and slim flat Nitro/HP/Fuel bars.'
                    },
                    {
                        lead: 'Unboxed Settings & 2-Column Multiplayer Lobby',
                        text: 'Removed nested box-inside-box frames across Settings (thin 3px rectangular-thumb sliders) and Multiplayer Lobby (clean 2-column Create Room / Join Room layout with subtle vertical divider).'
                    }
                ]
            },
            {
                kind: 'Fixed',
                items: [
                    {
                        lead: 'Dropdown Clipping & Desktop/Mobile Landscape Overflow',
                        text: 'Eliminated Starting Grid dropdown truncation ("DRAFT - [") via full-width car switchers and tuned responsive rules for zero clipping or overflow at both 1280x720 desktop and 844x390 mobile landscape.'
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
