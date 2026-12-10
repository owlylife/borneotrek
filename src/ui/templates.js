export function getUITemplate() {
    return `    <div id="shockwave-vignette"></div>
    <div id="impact-flash"></div>

    <!-- =====================================================================
         IN-RACE TELEMETRY HUD OVERLAY
         ===================================================================== -->
    <div id="hud-layer" class="fixed inset-0 z-10 hidden flex-col justify-between p-2.5 sm:p-4 pointer-events-none">

        <!-- TOP TELEMETRY ROW -->
        <div class="w-full flex items-start justify-between gap-2">

            <!-- TOP LEFT: Position, Lap, Timer, Surface & Math Score -->
            <div class="flex flex-col gap-1.5">
                <div class="skew-panel rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 flex items-center gap-3">
                    <div class="unskew flex items-baseline gap-1">
                        <span id="hud-pos" class="font-display text-2xl sm:text-3xl font-black italic text-amber-300">6TH</span>
                        <span class="font-display text-[10px] sm:text-xs font-bold text-slate-400">/6</span>
                    </div>
                    <div class="w-px h-7 bg-white/15"></div>
                    <div class="unskew flex flex-col leading-tight">
                        <span id="hud-lap" class="font-display text-[11px] sm:text-xs font-extrabold text-white tracking-wider">LAP 1/3</span>
                        <span id="hud-time" class="font-display text-[11px] sm:text-xs font-bold text-cyan-300">00:00.0</span>
                    </div>
                </div>

                <!-- Current Surface Indicator & Math Score -->
                <div class="flex items-center gap-1.5 flex-wrap">
                    <div class="skew-panel rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                        <span id="surface-dot" class="unskew w-2 h-2 rounded-full bg-amber-400 inline-block"></span>
                        <span id="hud-surface" class="unskew font-display text-[9px] sm:text-[10px] font-bold tracking-wider text-slate-200">POTHOLE ASPHALT</span>
                    </div>
                    <div class="skew-panel rounded-lg px-2.5 py-1 flex items-center gap-1">
                        <span class="unskew font-display text-[9px] sm:text-[10px] font-bold text-emerald-300">MATH:</span>
                        <span id="hud-math-score" class="unskew font-display text-[9px] sm:text-[10px] font-black text-white">0/0</span>
                    </div>
                </div>
            </div>

            <!-- TOP CENTER: Health Bar, Fuel Bar, Nitro Bar & Speedometer -->
            <div class="flex flex-col items-center gap-1.5 max-w-[46vw] sm:max-w-sm w-full">
                <!-- Health + Fuel + Nitro Triple Telemetry Panel -->
                <div id="bars-panel" class="w-full skew-panel rounded-xl p-1.5 sm:p-2 space-y-1">
                    <!-- Car Health Bar -->
                    <div>
                        <div class="flex items-center justify-between px-1 unskew leading-none mb-0.5">
                            <span class="font-display text-[9px] sm:text-[10px] font-extrabold tracking-widest text-emerald-300">CAR HEALTH</span>
                            <span id="health-pct" class="font-display text-[9px] sm:text-[10px] font-bold text-white">100%</span>
                        </div>
                        <div class="w-full h-2 sm:h-2.5 bg-slate-900/95 rounded-md overflow-hidden border border-white/10">
                            <div id="health-fill" class="h-full transition-all duration-200 rounded-md" style="width: 100%; background: linear-gradient(90deg, #16a34a, #4ade80);"></div>
                        </div>
                    </div>

                    <!-- Fuel Gauge Bar -->
                    <div id="fuel-row" class="rounded-md border border-transparent transition-all">
                        <div class="flex items-center justify-between px-1 unskew leading-none mb-0.5">
                            <span id="fuel-label" class="font-display text-[9px] sm:text-[10px] font-extrabold tracking-widest text-sky-300">FUEL</span>
                            <span id="fuel-pct" class="font-display text-[9px] sm:text-[10px] font-bold text-white">100% • 8.5 L/100km</span>
                        </div>
                        <div class="w-full h-2 sm:h-2.5 bg-slate-900/95 rounded-md overflow-hidden border border-white/10">
                            <div id="fuel-fill" class="h-full transition-all duration-100 rounded-md" style="width: 100%; background: linear-gradient(90deg, #0284c7, #38bdf8);"></div>
                        </div>
                    </div>

                    <!-- Nitro Bar -->
                    <div>
                        <div class="flex items-center justify-between px-1 unskew leading-none mb-0.5">
                            <span id="nitro-label" class="font-display text-[9px] sm:text-[10px] font-extrabold tracking-widest text-amber-300">NITRO</span>
                            <span id="nitro-pct" class="font-display text-[9px] sm:text-[10px] font-bold text-white">40%</span>
                        </div>
                        <div class="w-full h-2 sm:h-2.5 bg-slate-900/95 rounded-md overflow-hidden relative border border-white/10">
                            <div id="nitro-fill" class="h-full transition-all duration-75 rounded-md" style="width: 40%; background: linear-gradient(90deg, #f59e0b, #fbbf24);"></div>
                        </div>
                    </div>
                </div>

                <!-- Speed, Gear & Live Turbo/Boost Spool Indicator -->
                <div class="skew-panel rounded-xl px-4 py-0.5 sm:px-5 sm:py-1 flex items-center gap-3">
                    <div class="unskew flex items-baseline gap-1.5">
                        <span id="hud-speed" class="font-display text-2xl sm:text-4xl font-black italic tracking-tight text-white">0</span>
                        <div class="flex flex-col leading-none">
                            <span class="text-[9px] sm:text-[10px] font-bold text-cyan-400 tracking-widest">KM/H</span>
                            <span id="hud-gear" class="font-display text-[10px] sm:text-xs font-bold text-amber-400">G1</span>
                        </div>
                    </div>
                    <div class="w-px h-7 bg-white/15 hidden sm:block"></div>
                    <div class="unskew hidden sm:flex flex-col w-20">
                        <div class="flex justify-between text-[8px] font-display font-bold tracking-wider">
                            <span id="hud-boost-tag" class="text-orange-300">TURBO</span>
                            <span id="hud-boost-val" class="text-white">0%</span>
                        </div>
                        <div class="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-0.5 border border-white/10">
                            <div id="hud-boost-bar" class="h-full bg-gradient-to-r from-amber-500 to-rose-500" style="width: 0%;"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TOP RIGHT: Minimap & Utility Controls -->
            <div class="flex flex-col items-end gap-1.5">
                <div class="flex items-center gap-1.5 pointer-events-auto">
                    <button id="btn-cam" title="Switch Camera (C)" class="arcade-btn btn-glass rounded-lg px-2.5 py-1.5 text-[10px] sm:text-xs text-cyan-200">
                        <span class="unskew block">CAM</span>
                    </button>
                    <button id="btn-sound" title="Toggle Sound (M)" class="arcade-btn btn-glass rounded-lg px-2.5 py-1.5 text-[10px] sm:text-xs text-white">
                        <span id="sound-icon" class="unskew block">SFX ON</span>
                    </button>
                    <button id="btn-pause" title="Pause (Esc)" class="arcade-btn btn-glass rounded-lg px-2.5 py-1.5 text-[10px] sm:text-xs text-rose-300">
                        <span class="unskew block">II</span>
                    </button>
                </div>

                <!-- Live Track Minimap (Color-coded by Terrain!) -->
                <div class="skew-panel rounded-xl p-1.5 hidden sm:block">
                    <canvas id="minimap-canvas" width="126" height="126" class="unskew block rounded-lg"></canvas>
                </div>
            </div>
        </div>

        <!-- ===================================================================
             CENTER COUNTDOWN + EVENT CALLOUTS (UNOBSTRUCTED WINDSHIELD!)
             =================================================================== -->
        <div class="flex flex-col items-center justify-start flex-1 pointer-events-none relative pt-2">
            <!-- Countdown Number -->
            <div id="countdown-display" class="font-display text-7xl sm:text-9xl font-black italic text-transparent bg-clip-text bg-gradient-to-b from-white via-amber-300 to-orange-500 drop-shadow-[0_6px_30px_rgba(249,115,22,0.75)] hidden mt-6"></div>

            <!-- Dynamic Event Banners (Correct Nitro / Wrong Answer / Pothole / River / Fuel) -->
            <div id="event-banners" class="flex flex-col items-center gap-1.5 mt-1"></div>
        </div>

        <!-- MATH QUESTION POPUP: Docked cleanly at bottom-center BELOW car so 3D gate answer signs are NEVER blocked! -->
        <div class="fixed left-1/2 -translate-x-1/2 bottom-20 md:bottom-3 z-20 pointer-events-none flex justify-center w-auto max-w-[92vw]">
            <div id="math-popup" class="hidden flex-col items-center bg-slate-950/95 border-2 border-amber-400 rounded-2xl px-5 py-2 sm:px-7 sm:py-2.5 shadow-[0_0_32px_rgba(251,191,36,0.6)] backdrop-blur-md">
                <div class="flex items-center gap-3 sm:gap-4">
                    <div class="flex items-center gap-1.5">
                        <span class="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping"></span>
                        <span class="font-display text-[10px] sm:text-xs font-extrabold tracking-[0.16em] text-amber-300 uppercase">SOLVE</span>
                    </div>
                    <div id="math-question-text" class="font-display text-3xl sm:text-4xl font-black text-white tracking-wider drop-shadow-[0_2px_10px_rgba(255,255,255,0.45)]">
                        5 + 5 = ?
                    </div>
                </div>
                <!-- Distance / Approach Progress Bar -->
                <div class="w-48 sm:w-64 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5 border border-white/15">
                    <div id="math-approach-bar" class="h-full bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-500 transition-none" style="width: 100%;"></div>
                </div>
            </div>
        </div>

        <!-- BOTTOM CONTROLS ROW -->
        <div class="w-full flex items-end justify-between gap-2 pb-1">
            <!-- Mobile Touch Left/Right -->
            <div class="flex items-center gap-2 sm:gap-3 pointer-events-auto">
                <button id="touch-left" class="touch-pad-btn rounded-2xl w-16 h-16 md:hidden flex items-center justify-center text-white">
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
                </button>
                <button id="touch-right" class="touch-pad-btn rounded-2xl w-16 h-16 md:hidden flex items-center justify-center text-white">
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>

                <!-- Desktop Controls Legend -->
                <div class="hidden md:flex items-center gap-2 skew-panel rounded-xl px-3.5 py-2 text-xs text-slate-200">
                    <div class="unskew flex items-center gap-3">
                        <span><kbd class="px-1.5 py-0.5 rounded bg-white/15 font-display text-[10px] text-white">WASD / ARROWS</kbd> Steer</span>
                        <span><kbd class="px-1.5 py-0.5 rounded bg-amber-500/30 font-display text-[10px] text-amber-200">SHIFT</kbd> Drift</span>
                        <span><kbd class="px-1.5 py-0.5 rounded bg-fuchsia-500/35 font-display text-[10px] text-fuchsia-200">SPACE</kbd> Nitro</span>
                        <span><kbd class="px-1.5 py-0.5 rounded bg-cyan-500/30 font-display text-[10px] text-cyan-200">C</kbd> Cam</span>
                    </div>
                </div>
            </div>

            <!-- Mobile Touch Action Buttons -->
            <div class="flex items-center gap-2 sm:gap-3 pointer-events-auto md:hidden">
                <button id="touch-drift" class="touch-pad-btn rounded-2xl px-4 h-16 flex flex-col items-center justify-center border-amber-400/60">
                    <span class="font-display text-xs font-black text-amber-300">DRIFT</span>
                </button>
                <button id="touch-nitro" class="touch-pad-btn rounded-2xl px-4 h-16 flex flex-col items-center justify-center border-fuchsia-400/70 bg-fuchsia-950/50">
                    <span class="font-display text-xs font-black text-fuchsia-300">NITRO</span>
                </button>
            </div>

            <!-- Desktop Auto-Gas Toggle -->
            <div class="hidden md:flex items-center gap-2 pointer-events-auto">
                <button id="hud-auto-btn" class="arcade-btn btn-glass rounded-xl px-3.5 py-2 text-xs text-cyan-300">
                    <span id="hud-auto-label" class="unskew block">AUTO-GAS: ON</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         ASPHALT 8-STYLE EVENING SHOWCASE & GARAGE OVERLAY
         ===================================================================== -->
    <div id="menu-overlay" class="fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 pointer-events-none bg-gradient-to-t from-[#080716]/85 via-transparent to-[#0a081c]/75">

        <!-- TOP BAR: Title, Category Tabs & Race Settings -->
        <div class="flex flex-wrap items-center justify-between gap-2.5 pointer-events-auto">
            <div class="flex items-center gap-3">
                <div>
                    <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/50 text-amber-300 text-[10px] font-bold tracking-widest uppercase">
                        <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                        Sabah Evening Rally • 11 Malaysian Rides
                    </div>
                    <h1 class="font-display text-2xl sm:text-4xl font-black italic tracking-tight leading-none mt-1">
                        <span class="text-white">BORNEO</span><span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400">TREK</span>
                    </h1>
                </div>
            </div>

            <!-- Category Filter Tabs -->
            <div class="flex items-center gap-1.5 flex-wrap">
                <button data-cat="all" class="cat-tab active rounded-lg px-3 py-1.5 text-xs font-display font-bold tracking-wider">ALL (11)</button>
                <button data-cat="ute" class="cat-tab rounded-lg px-3 py-1.5 text-xs font-display font-bold tracking-wider text-slate-200">4x4 UTES (5)</button>
                <button data-cat="suv" class="cat-tab rounded-lg px-3 py-1.5 text-xs font-display font-bold tracking-wider text-slate-200">SUVs (3)</button>
                <button data-cat="car" class="cat-tab rounded-lg px-3 py-1.5 text-xs font-display font-bold tracking-wider text-slate-200">ROAD CARS (3)</button>
            </div>

            <!-- Stage Options -->
            <div class="flex items-center gap-2">
                <button id="toggle-laps" class="arcade-btn btn-glass rounded-xl px-3.5 py-2 text-xs text-amber-300">
                    <span id="laps-label" class="unskew block">LAPS: 3</span>
                </button>
                <button id="toggle-auto" class="arcade-btn btn-glass rounded-xl px-3.5 py-2 text-xs text-cyan-300">
                    <span id="auto-label" class="unskew block">AUTO-GAS: ON</span>
                </button>
            </div>
        </div>

        <!-- MIDDLE SHOWCASE STAGE: Unobstructed Live 3D Car Preview (Left) + Asphalt 8 Specs Panel (Right) -->
        <div class="flex-1 flex flex-col md:flex-row items-end md:items-center justify-end md:justify-between gap-3 my-2 min-h-0">
            <!-- Left Open 3D Car Preview Hint -->
            <div class="hidden md:flex flex-col justify-end self-end pb-1">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/65 border border-white/15 text-[11px] font-display tracking-wider text-slate-200 backdrop-blur-md">
                    <svg class="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 0114.93-4M20 12a8 8 0 01-14.93 4"/></svg>
                    DRAG CAR TO SPIN 360°
                </div>
            </div>

            <!-- Asphalt 8-Style Right Specs & Performance Telemetry Card -->
            <div id="selected-car-summary" class="a8-specs-panel rounded-2xl p-4 sm:p-5 w-full md:w-[340px] lg:w-[385px] pointer-events-auto flex flex-col gap-3 max-h-[62vh] md:max-h-full overflow-y-auto garage-scroll">
                <!-- Header: Class Badge, Color Swatch & Name -->
                <div>
                    <div class="flex items-center justify-between gap-2 mb-1">
                        <span id="sel-badge" class="px-2 py-0.5 rounded bg-orange-500/25 border border-orange-400/40 text-orange-300 text-[10px] font-display font-extrabold tracking-widest">4x4 UTE</span>
                        <div class="flex items-center gap-1.5">
                            <span id="sel-color-dot" class="w-3 h-3 rounded-full border border-white/60 inline-block" style="background:#706743;"></span>
                            <span id="sel-color-name" class="text-[10px] font-display font-bold text-slate-300 uppercase">BRONZE OXIDE</span>
                        </div>
                    </div>
                    <h2 id="sel-name" class="font-display text-lg sm:text-xl font-black italic text-white leading-tight tracking-wide">TOYOTA HILUX 2.8 ROGUE</h2>
                    <div id="sel-specs-line" class="text-[11px] font-semibold text-amber-300 mt-0.5">2.8L VNT Turbo Diesel (6AT) • 4WD</div>
                </div>

                <!-- 4 Asphalt 8 Performance Stat Bars -->
                <div class="space-y-2 border-y border-white/10 py-2.5">
                    <div>
                        <div class="flex justify-between text-[11px] font-display font-bold mb-0.5">
                            <span class="text-slate-300">TOP SPEED</span>
                            <span id="a8-val-top" class="text-cyan-300">175 KM/H</span>
                        </div>
                        <div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-white/10">
                            <div id="a8-bar-top" class="spec-bar-fill h-full bg-gradient-to-r from-cyan-500 to-sky-300" style="width: 82%;"></div>
                        </div>
                    </div>
                    <div>
                        <div class="flex justify-between text-[11px] font-display font-bold mb-0.5">
                            <span class="text-slate-300">0–100 ACCEL</span>
                            <span id="a8-val-accel" class="text-amber-300">10.0 s</span>
                        </div>
                        <div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-white/10">
                            <div id="a8-bar-accel" class="spec-bar-fill h-full bg-gradient-to-r from-orange-500 to-amber-300" style="width: 65%;"></div>
                        </div>
                    </div>
                    <div>
                        <div class="flex justify-between text-[11px] font-display font-bold mb-0.5">
                            <span class="text-slate-300">OFF-ROAD GRIP</span>
                            <span id="a8-val-offroad" class="text-emerald-300">96 / 100</span>
                        </div>
                        <div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-white/10">
                            <div id="a8-bar-offroad" class="spec-bar-fill h-full bg-gradient-to-r from-emerald-500 to-lime-300" style="width: 96%;"></div>
                        </div>
                    </div>
                    <div>
                        <div class="flex justify-between text-[11px] font-display font-bold mb-0.5">
                            <span class="text-slate-300">FUEL ECONOMY</span>
                            <span id="a8-val-fuel" class="text-fuchsia-300">8.5 L/100km</span>
                        </div>
                        <div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-white/10">
                            <div id="a8-bar-fuel" class="spec-bar-fill h-full bg-gradient-to-r from-fuchsia-500 to-pink-300" style="width: 52%;"></div>
                        </div>
                    </div>
                </div>

                <!-- 6 Engineering Spec Tiles -->
                <div class="grid grid-cols-3 gap-1.5 text-center">
                    <div class="bg-slate-900/80 border border-white/10 rounded-lg py-1.5 px-1">
                        <div class="text-[9px] text-slate-400 font-bold tracking-wider">POWER</div>
                        <div id="a8-spec-hp" class="font-display text-xs font-extrabold text-white">201 HP</div>
                    </div>
                    <div class="bg-slate-900/80 border border-white/10 rounded-lg py-1.5 px-1">
                        <div class="text-[9px] text-slate-400 font-bold tracking-wider">TORQUE</div>
                        <div id="a8-spec-nm" class="font-display text-xs font-extrabold text-white">500 Nm</div>
                    </div>
                    <div class="bg-slate-900/80 border border-white/10 rounded-lg py-1.5 px-1">
                        <div class="text-[9px] text-slate-400 font-bold tracking-wider">WEIGHT</div>
                        <div id="a8-spec-kg" class="font-display text-xs font-extrabold text-white">2,120 kg</div>
                    </div>
                    <div class="bg-slate-900/80 border border-white/10 rounded-lg py-1.5 px-1">
                        <div class="text-[9px] text-slate-400 font-bold tracking-wider">TANK</div>
                        <div id="a8-spec-tank" class="font-display text-xs font-extrabold text-sky-300">80 L</div>
                    </div>
                    <div class="bg-slate-900/80 border border-white/10 rounded-lg py-1.5 px-1">
                        <div class="text-[9px] text-slate-400 font-bold tracking-wider">TYRES</div>
                        <div id="a8-spec-tyre" class="font-display text-xs font-extrabold text-amber-300">265 mm</div>
                    </div>
                    <div class="bg-slate-900/80 border border-white/10 rounded-lg py-1.5 px-1">
                        <div class="text-[9px] text-slate-400 font-bold tracking-wider">SIZE</div>
                        <div id="a8-spec-size" class="font-display text-[11px] font-extrabold text-slate-200">5.3×1.9m</div>
                    </div>
                </div>

                <!-- Handling Trait Chips + Description -->
                <div id="a8-traits" class="flex flex-wrap gap-1"></div>
                <p id="sel-desc" class="text-slate-300 text-[11px] leading-snug"></p>

                <!-- Prominent Asphalt 8 Launch Race Button -->
                <button id="btn-start-race" class="arcade-btn btn-primary rounded-xl py-3 text-sm sm:text-base text-white w-full mt-0.5">
                    <span class="unskew flex items-center justify-center gap-2">
                        START BORNEOTREK
                        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    </span>
                </button>
            </div>
        </div>

        <!-- BOTTOM BAR: Slim Asphalt 8 Vehicle Carousel Strip (leaves center 3D car 100% unobstructed!) -->
        <div class="flex items-center gap-2 pointer-events-auto">
            <button id="btn-prev-car" title="Previous Car" class="arcade-btn btn-glass rounded-xl px-3 py-3 text-amber-300 shrink-0">
                <span class="unskew block font-display text-sm">&lt;</span>
            </button>
            <div id="garage-cards" class="garage-scroll flex gap-2 overflow-x-auto py-1 flex-1">
                <!-- Dynamically populated compact Asphalt 8 vehicle tiles -->
            </div>
            <button id="btn-next-car" title="Next Car" class="arcade-btn btn-glass rounded-xl px-3 py-3 text-amber-300 shrink-0">
                <span class="unskew block font-display text-sm">&gt;</span>
            </button>
        </div>
    </div>

    <!-- =====================================================================
         PAUSE MODAL OVERLAY
         ===================================================================== -->
    <div id="pause-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
        <div class="skew-panel rounded-3xl p-7 sm:p-8 max-w-md w-full border-white/20">
            <div class="unskew flex flex-col items-center text-center gap-4">
                <h2 class="font-display text-3xl font-black italic text-white">BORNEOTREK PAUSED</h2>
                <div class="flex flex-col w-full gap-3">
                    <button id="btn-resume" class="arcade-btn btn-emerald rounded-xl py-3.5 text-base text-white w-full">
                        <span class="unskew block">RESUME TREK</span>
                    </button>
                    <button id="btn-restart-pause" class="arcade-btn btn-cyan rounded-xl py-3.5 text-base text-white w-full">
                        <span class="unskew block">RESTART STAGE</span>
                    </button>
                    <button id="btn-back-garage" class="arcade-btn btn-glass rounded-xl py-3.5 text-base text-slate-200 w-full">
                        <span class="unskew block">MALAYSIAN GARAGE</span>
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         FINISH / WRECKED / OUT-OF-FUEL RESULTS OVERLAY (INCLUDES MATH & FUEL!)
         ===================================================================== -->
    <div id="finish-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
        <div class="skew-panel rounded-3xl p-6 sm:p-8 max-w-lg w-full border-amber-400/40">
            <div class="unskew flex flex-col items-center text-center">
                <span id="finish-subtitle" class="text-xs font-display tracking-[0.25em] text-emerald-300 uppercase mb-1">BORNEOTREK STAGE COMPLETE</span>
                <h2 id="finish-rank-title" class="font-display text-4xl sm:text-5xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400 mb-5">
                    1ST PLACE!
                </h2>

                <!-- Telemetry + Math Accuracy + Fuel Grid -->
                <div class="grid grid-cols-2 gap-2.5 w-full mb-5">
                    <div class="bg-slate-900/85 border border-white/10 rounded-xl p-3">
                        <div class="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Math Accuracy</div>
                        <div id="stat-math" class="font-display text-xl font-bold text-emerald-400 mt-0.5">0/0 (0%)</div>
                    </div>
                    <div class="bg-slate-900/85 border border-white/10 rounded-xl p-3">
                        <div class="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Fuel Left / Bottles</div>
                        <div id="stat-fuel" class="font-display text-xl font-bold text-sky-400 mt-0.5">100% (0)</div>
                    </div>
                    <div class="bg-slate-900/85 border border-white/10 rounded-xl p-3">
                        <div class="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Race Time</div>
                        <div id="stat-time" class="font-display text-xl font-bold text-white mt-0.5">00:00.0</div>
                    </div>
                    <div class="bg-slate-900/85 border border-white/10 rounded-xl p-3">
                        <div class="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Top Speed</div>
                        <div id="stat-speed" class="font-display text-xl font-bold text-cyan-400 mt-0.5">0 KM/H</div>
                    </div>
                </div>

                <!-- End Actions -->
                <div class="flex flex-col sm:flex-row w-full gap-3">
                    <button id="btn-restart-finish" class="arcade-btn btn-primary rounded-xl py-3.5 text-base text-white flex-1">
                        <span class="unskew block">RACE AGAIN</span>
                    </button>
                    <button id="btn-garage-finish" class="arcade-btn btn-glass rounded-xl py-3.5 text-base text-slate-200 flex-1">
                        <span class="unskew block">MALAYSIAN GARAGE</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
`;
}
