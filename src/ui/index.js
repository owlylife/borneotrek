import { TRACK_SAMPLES, VEHICLE_CATALOG } from '../data/catalog.js';
import { getUITemplate } from './templates.js';

export function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
}

export function ordinalShort(n) {
    const suf = ['TH', 'ST', 'ND', 'RD', 'TH', 'TH', 'TH'];
    return `${n}${suf[n] || 'TH'}`;
}

export function ordinalRank(n) {
    return `${ordinalShort(n)} PLACE`;
}

class BorneoUI {
    constructor() {
        this.els = {};
        this.callbacks = {};
        this.minimapCtx = null;
    }

    mount(callbacks = {}) {
        this.callbacks = callbacks;
        const root = document.getElementById('ui-root');
        if (root) {
            root.innerHTML = getUITemplate();
        }

        const ids = [
            'shockwave-vignette', 'impact-flash', 'hud-layer', 'menu-overlay',
            'pause-overlay', 'finish-overlay', 'hud-pos', 'hud-lap', 'hud-time',
            'hud-surface', 'surface-dot', 'hud-math-score', 'hud-speed', 'hud-gear',
            'hud-boost-tag', 'hud-boost-val', 'hud-boost-bar', 'health-fill',
            'health-pct', 'fuel-row', 'fuel-label', 'fuel-fill', 'fuel-pct',
            'nitro-fill', 'nitro-pct', 'nitro-label', 'bars-panel',
            'countdown-display', 'event-banners', 'math-popup', 'math-question-text',
            'math-approach-bar', 'minimap-canvas', 'garage-cards', 'sel-badge',
            'sel-color-dot', 'sel-color-name', 'sel-name', 'sel-specs-line',
            'sel-desc', 'a8-val-top', 'a8-bar-top', 'a8-val-accel', 'a8-bar-accel',
            'a8-val-offroad', 'a8-bar-offroad', 'a8-val-fuel', 'a8-bar-fuel',
            'a8-spec-hp', 'a8-spec-nm', 'a8-spec-kg', 'a8-spec-tank',
            'a8-spec-tyre', 'a8-spec-size', 'a8-traits', 'sound-icon',
            'auto-label', 'hud-auto-label', 'laps-label', 'finish-subtitle',
            'finish-rank-title', 'stat-math', 'stat-fuel', 'stat-time', 'stat-speed'
        ];
        ids.forEach(id => {
            this.els[id] = document.getElementById(id);
        });
        if (this.els['minimap-canvas']) {
            this.minimapCtx = this.els['minimap-canvas'].getContext('2d');
        }

        this._bindEvents();
    }

    _bindEvents() {
        const cb = this.callbacks;
        const onClick = (id, fn) => {
            const el = document.getElementById(id);
            if (el && fn) el.addEventListener('click', fn);
        };

        onClick('btn-prev-car', () => cb.onCycleCar && cb.onCycleCar(-1));
        onClick('btn-next-car', () => cb.onCycleCar && cb.onCycleCar(1));
        onClick('toggle-laps', () => cb.onToggleLaps && cb.onToggleLaps());
        onClick('toggle-auto', () => cb.onToggleAutoGas && cb.onToggleAutoGas());
        onClick('hud-auto-btn', () => cb.onToggleAutoGas && cb.onToggleAutoGas());
        onClick('btn-start-race', () => cb.onStartRace && cb.onStartRace());
        onClick('btn-cam', () => cb.onCycleCam && cb.onCycleCam());
        onClick('btn-sound', () => cb.onToggleSound && cb.onToggleSound());
        onClick('btn-pause', () => cb.onPause && cb.onPause());
        onClick('btn-resume', () => cb.onResume && cb.onResume());
        onClick('btn-restart-pause', () => cb.onStartRace && cb.onStartRace());
        onClick('btn-back-garage', () => cb.onReturnGarage && cb.onReturnGarage());
        onClick('btn-restart-finish', () => cb.onStartRace && cb.onStartRace());
        onClick('btn-garage-finish', () => cb.onReturnGarage && cb.onReturnGarage());

        document.querySelectorAll('.cat-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const cat = tab.dataset.cat || 'all';
                document.querySelectorAll('.cat-tab').forEach(t => {
                    t.classList.toggle('active', t === tab);
                });
                if (cb.onSelectCategory) cb.onSelectCategory(cat);
            });
        });

        const bindHoldTouch = (id, key) => {
            const el = document.getElementById(id);
            if (!el) return;
            const start = e => { e.preventDefault(); el.classList.add('active'); cb.onTouchInput && cb.onTouchInput(key, true); };
            const end = e => { e.preventDefault(); el.classList.remove('active'); cb.onTouchInput && cb.onTouchInput(key, false); };
            el.addEventListener('touchstart', start, { passive: false });
            el.addEventListener('touchend', end, { passive: false });
            el.addEventListener('touchcancel', end, { passive: false });
            el.addEventListener('mousedown', start);
            el.addEventListener('mouseup', end);
            el.addEventListener('mouseleave', end);
        };
        bindHoldTouch('touch-left', 'left');
        bindHoldTouch('touch-right', 'right');
        bindHoldTouch('touch-drift', 'drift');

        const btnTouchNitro = document.getElementById('touch-nitro');
        if (btnTouchNitro) {
            const triggerNitro = e => {
                e.preventDefault();
                btnTouchNitro.classList.add('active');
                cb.onActivateNitro && cb.onActivateNitro();
                setTimeout(() => btnTouchNitro.classList.remove('active'), 140);
            };
            btnTouchNitro.addEventListener('touchstart', triggerNitro, { passive: false });
            btnTouchNitro.addEventListener('mousedown', triggerNitro);
        }
    }

    renderGarage(visibleIndices, selectedCarIndex) {
        const container = this.els['garage-cards'];
        if (!container) return;
        container.innerHTML = '';

        let activeCardEl = null;
        visibleIndices.forEach(idx => {
            const v = VEHICLE_CATALOG[idx];
            const badgeColor = v.cat === 'ute'
                ? 'bg-orange-500/25 text-orange-300'
                : (v.cat === 'suv' ? 'bg-rose-500/25 text-rose-300' : 'bg-cyan-500/25 text-cyan-300');

            const card = document.createElement('div');
            card.className = `car-card ${idx === selectedCarIndex ? 'selected' : ''} rounded-xl px-3 py-2 cursor-pointer shrink-0 w-44 sm:w-48`;
            card.innerHTML = `
                <div class="flex items-center justify-between gap-1.5 mb-1">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0" style="background:${v.colorHex};"></span>
                        <span class="font-display text-[11px] font-extrabold italic text-white truncate">${v.name}</span>
                    </div>
                </div>
                <div class="flex items-center justify-between gap-1 text-[9px] font-display font-bold">
                    <span class="px-1.5 py-0.5 rounded ${badgeColor}">${v.badge}</span>
                    <span class="text-cyan-300">${v.topSpeedKmh} KM/H</span>
                </div>
                <div class="flex items-center justify-between text-[9px] text-slate-300 font-semibold mt-1">
                    <span>${v.powerHp} HP • ${v.zeroTo100.toFixed(1)}s</span>
                    <span class="text-amber-300">${v.fuelL100}L/100</span>
                </div>
            `;
            card.addEventListener('click', () => {
                if (this.callbacks.onSelectCar) this.callbacks.onSelectCar(idx);
            });
            container.appendChild(card);
            if (idx === selectedCarIndex) activeCardEl = card;
        });

        if (activeCardEl && activeCardEl.scrollIntoView) {
            activeCardEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
        this.updateGarageSummary(selectedCarIndex);
    }

    updateGarageSummary(selectedCarIndex) {
        const v = VEHICLE_CATALOG[selectedCarIndex];
        if (!v) return;
        const badgeStyle = v.cat === 'ute'
            ? 'px-2 py-0.5 rounded bg-orange-500/25 border border-orange-400/40 text-orange-300 text-[10px] font-display font-extrabold tracking-widest'
            : (v.cat === 'suv'
                ? 'px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/40 text-rose-300 text-[10px] font-display font-extrabold tracking-widest'
                : 'px-2 py-0.5 rounded bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 text-[10px] font-display font-extrabold tracking-widest');

        if (this.els['sel-badge']) {
            this.els['sel-badge'].className = badgeStyle;
            this.els['sel-badge'].textContent = v.badge;
        }
        if (this.els['sel-color-dot']) this.els['sel-color-dot'].style.background = v.colorHex;
        if (this.els['sel-color-name']) this.els['sel-color-name'].textContent = v.colorName;
        if (this.els['sel-name']) this.els['sel-name'].textContent = v.name;
        if (this.els['sel-specs-line']) this.els['sel-specs-line'].textContent = `${v.engineLabel} • ${v.drivetrain.replace(/_/g, ' ')}`;
        if (this.els['sel-desc']) this.els['sel-desc'].textContent = v.desc;

        const topPct = THREE.MathUtils.clamp(((v.topSpeedKmh - 130) / 72) * 100, 22, 100);
        const accelPct = THREE.MathUtils.clamp(((16.2 - v.zeroTo100) / 10.8) * 100, 18, 100);
        if (this.els['a8-val-top']) this.els['a8-val-top'].textContent = `${v.topSpeedKmh} KM/H`;
        if (this.els['a8-bar-top']) this.els['a8-bar-top'].style.width = `${Math.round(topPct)}%`;
        if (this.els['a8-val-accel']) this.els['a8-val-accel'].textContent = `${v.zeroTo100.toFixed(1)} s`;
        if (this.els['a8-bar-accel']) this.els['a8-bar-accel'].style.width = `${Math.round(accelPct)}%`;
        if (this.els['a8-val-offroad']) this.els['a8-val-offroad'].textContent = `${v.uiOffroad} / 100`;
        if (this.els['a8-bar-offroad']) this.els['a8-bar-offroad'].style.width = `${v.uiOffroad}%`;
        if (this.els['a8-val-fuel']) this.els['a8-val-fuel'].textContent = `${v.fuelL100} L/100km`;
        if (this.els['a8-bar-fuel']) this.els['a8-bar-fuel'].style.width = `${v.uiFuel}%`;

        if (this.els['a8-spec-hp']) this.els['a8-spec-hp'].textContent = `${v.powerHp} HP`;
        if (this.els['a8-spec-nm']) this.els['a8-spec-nm'].textContent = `${v.torqueNm} Nm`;
        if (this.els['a8-spec-kg']) this.els['a8-spec-kg'].textContent = `${v.weightKg.toLocaleString()} kg`;
        if (this.els['a8-spec-tank']) this.els['a8-spec-tank'].textContent = `${v.tankL} L`;
        if (this.els['a8-spec-tyre']) this.els['a8-spec-tyre'].textContent = `${v.tyreWidthMm} mm`;
        if (this.els['a8-spec-size']) this.els['a8-spec-size'].textContent = `${(v.dimensionsMm.length / 1000).toFixed(2)}×${(v.dimensionsMm.width / 1000).toFixed(2)}m`;

        if (this.els['a8-traits']) {
            this.els['a8-traits'].innerHTML = '';
            (v.traits || []).slice(0, 4).forEach(tr => {
                const chip = document.createElement('span');
                chip.className = 'px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[9px] font-display font-bold tracking-wider text-slate-200 uppercase';
                chip.textContent = tr.replace(/_/g, ' ');
                this.els['a8-traits'].appendChild(chip);
            });
        }
    }

    setScreen(mode) {
        const show = (el, visible) => {
            if (!el) return;
            el.classList.toggle('hidden', !visible);
            el.classList.toggle('flex', visible);
        };
        show(this.els['menu-overlay'], mode === 'MENU');
        show(this.els['hud-layer'], mode === 'COUNTDOWN' || mode === 'RACING' || mode === 'PAUSED' || mode === 'FINISHED' || mode === 'WRECKED');
        show(this.els['pause-overlay'], mode === 'PAUSED');
        show(this.els['finish-overlay'], mode === 'RESULTS');
        if (mode === 'MENU' || mode === 'COUNTDOWN') {
            if (this.els['shockwave-vignette']) this.els['shockwave-vignette'].style.opacity = '0';
        }
    }

    showResultsModal() {
        if (!this.els['finish-overlay']) return;
        this.els['finish-overlay'].classList.remove('hidden');
        this.els['finish-overlay'].classList.add('flex');
    }

    clearBanners() {
        if (this.els['event-banners']) this.els['event-banners'].innerHTML = '';
    }

    setCountdown(text, visible) {
        const el = this.els['countdown-display'];
        if (!el) return;
        if (!visible) {
            el.classList.add('hidden');
            return;
        }
        el.classList.remove('hidden', 'countdown-anim');
        void el.offsetWidth;
        el.textContent = text;
        el.classList.add('countdown-anim');
    }

    showMathPopup(questionStr) {
        const popup = this.els['math-popup'];
        if (!popup) return;
        if (this.els['math-question-text']) this.els['math-question-text'].textContent = questionStr;
        if (this.els['math-approach-bar']) this.els['math-approach-bar'].style.width = '100%';
        popup.classList.remove('hidden', 'math-popup-show');
        popup.classList.add('flex');
        void popup.offsetWidth;
        popup.classList.add('math-popup-show');
    }

    updateMathApproachBar(ratio) {
        if (this.els['math-approach-bar']) {
            this.els['math-approach-bar'].style.width = `${Math.round(ratio * 100)}%`;
        }
    }

    hideMathPopup() {
        const popup = this.els['math-popup'];
        if (!popup) return;
        popup.classList.add('hidden');
        popup.classList.remove('flex', 'math-popup-show');
    }

    triggerImpactFlash(rgba = 'rgba(239, 68, 68, 0.45)') {
        const el = this.els['impact-flash'];
        if (!el) return;
        el.style.background = `radial-gradient(circle at center, transparent 35%, ${rgba} 100%)`;
        el.style.opacity = '1';
        setTimeout(() => { el.style.opacity = '0'; }, 160);
    }

    showEventBanner(text, textClass = 'text-amber-300', borderClass = 'border-amber-400') {
        const container = this.els['event-banners'];
        if (!container) return;
        const div = document.createElement('div');
        div.className = `skew-panel ${borderClass} border-2 rounded-xl px-4 py-1.5 event-banner-anim`;
        div.innerHTML = `<span class="unskew block font-display text-sm sm:text-xl font-black italic tracking-wider ${textClass}">${text}</span>`;
        container.appendChild(div);
        while (container.children.length > 3) {
            container.removeChild(container.firstChild);
        }
        setTimeout(() => {
            if (div.parentNode) div.parentNode.removeChild(div);
        }, 1550);
    }

    setSoundLabel(enabled) {
        if (this.els['sound-icon']) this.els['sound-icon'].textContent = enabled ? 'SFX ON' : 'SFX OFF';
    }

    setAutoGasLabel(autoGas) {
        const txt = `AUTO-GAS: ${autoGas ? 'ON' : 'OFF'}`;
        if (this.els['auto-label']) this.els['auto-label'].textContent = txt;
        if (this.els['hud-auto-label']) this.els['hud-auto-label'].textContent = txt;
    }

    setLapsLabel(totalLaps) {
        if (this.els['laps-label']) this.els['laps-label'].textContent = `LAPS: ${totalLaps}`;
    }

    populateEndStats({ subtitle, title, playerRacer, raceTime }) {
        const totalQ = playerRacer.mathCorrect + playerRacer.mathWrong;
        const acc = totalQ > 0 ? Math.round((playerRacer.mathCorrect / totalQ) * 100) : 100;
        if (this.els['finish-subtitle']) this.els['finish-subtitle'].textContent = subtitle;
        if (this.els['finish-rank-title']) this.els['finish-rank-title'].textContent = title;
        if (this.els['stat-math']) this.els['stat-math'].textContent = `${playerRacer.mathCorrect}/${totalQ} (${acc}%)`;
        if (this.els['stat-fuel']) this.els['stat-fuel'].textContent = `${Math.round(playerRacer.fuel)}% (${playerRacer.fuelBottlesCollected} Bottles)`;
        if (this.els['stat-time']) this.els['stat-time'].textContent = formatTime(raceTime);
        if (this.els['stat-speed']) this.els['stat-speed'].textContent = `${Math.round(playerRacer.maxSpeedReached)} KM/H`;
    }

    updateHUD({ playerRacer, racers, track, totalLaps, raceTime, playerRank }) {
        if (!playerRacer) return;
        const e = this.els;

        if (e['hud-pos']) e['hud-pos'].textContent = ordinalShort(playerRank);
        if (e['hud-lap']) e['hud-lap'].textContent = `LAP ${Math.min(playerRacer.currentLap, totalLaps)}/${totalLaps}`;
        if (e['hud-time']) e['hud-time'].textContent = formatTime(raceTime);
        if (e['hud-surface']) e['hud-surface'].textContent = playerRacer.currentSurface.label;
        if (e['surface-dot']) e['surface-dot'].style.backgroundColor = playerRacer.currentSurface.dot;
        const totalMath = playerRacer.mathCorrect + playerRacer.mathWrong;
        if (e['hud-math-score']) e['hud-math-score'].textContent = `${playerRacer.mathCorrect}/${totalMath}`;

        const kmh = Math.round(playerRacer.speed * 3.6);
        if (e['hud-speed']) e['hud-speed'].textContent = kmh;
        const topKmh = playerRacer.spec.topSpeedKmh;
        if (e['hud-gear']) {
            if (playerRacer.spec.isHybrid) {
                e['hud-gear'].textContent = kmh > 90 ? 'HYB' : 'EV';
            } else {
                const maxG = playerRacer.spec.gearCount || 6;
                const gIdx = Math.min(maxG, Math.max(1, Math.floor((kmh / (topKmh * 1.02)) * maxG) + 1));
                const gPrefix = playerRacer.spec.transmission.includes('CVT') ? 'D' : 'G';
                e['hud-gear'].textContent = `${gPrefix}${gIdx}`;
            }
        }

        const boostPct = Math.round(playerRacer.boostLevel * 100);
        if (e['hud-boost-tag']) e['hud-boost-tag'].textContent = playerRacer.spec.isHybrid ? 'E-TORQ' : (playerRacer.spec.isTurbo ? 'TURBO' : 'VVT-i');
        if (e['hud-boost-val']) e['hud-boost-val'].textContent = `${boostPct}%`;
        if (e['hud-boost-bar']) {
            e['hud-boost-bar'].style.width = `${boostPct}%`;
            e['hud-boost-bar'].style.background = playerRacer.spec.isHybrid
                ? 'linear-gradient(90deg, #06b6d4, #38bdf8)'
                : (playerRacer.spec.isTurbo
                    ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                    : 'linear-gradient(90deg, #10b981, #34d399)');
        }

        const hp = Math.round(playerRacer.health);
        if (e['health-fill']) {
            e['health-fill'].style.width = `${hp}%`;
            e['health-fill'].style.background = hp > 55
                ? 'linear-gradient(90deg, #16a34a, #4ade80)'
                : (hp > 25 ? 'linear-gradient(90deg, #d97706, #fbbf24)' : 'linear-gradient(90deg, #b91c1c, #f87171)');
        }
        if (e['health-pct']) e['health-pct'].textContent = `${hp}%`;

        const fuelPct = Math.round(playerRacer.fuel);
        if (e['fuel-fill']) e['fuel-fill'].style.width = `${fuelPct}%`;
        if (e['fuel-pct']) e['fuel-pct'].textContent = `${fuelPct}% • ${playerRacer.spec.fuelL100} L/100km`;
        if (e['fuel-fill'] && e['fuel-label'] && e['fuel-row']) {
            if (fuelPct > 40) {
                e['fuel-fill'].style.background = 'linear-gradient(90deg, #0284c7, #38bdf8)';
                e['fuel-label'].textContent = 'FUEL';
                e['fuel-row'].classList.remove('fuel-low-pulse');
            } else if (fuelPct > 20) {
                e['fuel-fill'].style.background = 'linear-gradient(90deg, #d97706, #fbbf24)';
                e['fuel-label'].textContent = 'FUEL';
                e['fuel-row'].classList.remove('fuel-low-pulse');
            } else {
                e['fuel-fill'].style.background = 'linear-gradient(90deg, #b91c1c, #ef4444)';
                e['fuel-label'].textContent = 'LOW FUEL!';
                e['fuel-row'].classList.add('fuel-low-pulse');
            }
        }

        const pct = Math.round(playerRacer.nitro);
        if (e['nitro-fill']) e['nitro-fill'].style.width = `${pct}%`;
        if (e['nitro-pct']) e['nitro-pct'].textContent = `${pct}%`;

        if (e['nitro-label'] && e['nitro-fill'] && e['bars-panel'] && e['shockwave-vignette']) {
            if (playerRacer.nitroState === 2) {
                e['nitro-label'].textContent = 'SHOCKWAVE ACTIVE!';
                e['nitro-fill'].style.background = 'linear-gradient(90deg, #a21caf, #e879f9, #ffffff)';
                e['bars-panel'].classList.add('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '1';
            } else if (pct >= 98) {
                e['nitro-label'].textContent = 'SHOCKWAVE READY [SPACE]';
                e['nitro-fill'].style.background = 'linear-gradient(90deg, #c026d3, #f0abfc)';
                e['bars-panel'].classList.add('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            } else if (playerRacer.nitroState === 1) {
                e['nitro-label'].textContent = 'NITRO BOOST!';
                e['nitro-fill'].style.background = 'linear-gradient(90deg, #0284c7, #38bdf8, #e0f2fe)';
                e['bars-panel'].classList.remove('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            } else {
                e['nitro-label'].textContent = 'NITRO';
                e['nitro-fill'].style.background = 'linear-gradient(90deg, #ea580c, #f59e0b, #fde047)';
                e['bars-panel'].classList.remove('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            }
        }

        this.drawMinimap(track, racers);
    }

    drawMinimap(track, racers) {
        const minimapCanvas = this.els['minimap-canvas'];
        const minimapCtx = this.minimapCtx;
        if (!minimapCanvas || !minimapCtx) return;

        const w = minimapCanvas.width;
        const h = minimapCanvas.height;
        minimapCtx.clearRect(0, 0, w, h);

        const pad = 14;
        const spanX = Math.max(1, track.maxX - track.minX);
        const spanZ = Math.max(1, track.maxZ - track.minZ);
        const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
        const offX = (w - spanX * scale) * 0.5;
        const offZ = (h - spanZ * scale) * 0.5;
        const mapX = x => offX + (x - track.minX) * scale;
        const mapZ = z => offZ + (z - track.minZ) * scale;

        minimapCtx.lineWidth = 4.5;
        for (let i = 0; i < TRACK_SAMPLES; i += 6) {
            const f0 = track.frames[i];
            const f1 = track.frames[(i + 6) % TRACK_SAMPLES];
            minimapCtx.beginPath();
            minimapCtx.moveTo(mapX(f0.pos.x), mapZ(f0.pos.z));
            minimapCtx.lineTo(mapX(f1.pos.x), mapZ(f1.pos.z));
            minimapCtx.strokeStyle = f0.surface.color;
            minimapCtx.stroke();
        }

        for (let i = racers.length - 1; i >= 0; i--) {
            const r = racers[i];
            const pos = track.getFrameAt(r.s).pos;
            minimapCtx.beginPath();
            minimapCtx.arc(mapX(pos.x), mapZ(pos.z), r.isPlayer ? 4.5 : 3, 0, Math.PI * 2);
            minimapCtx.fillStyle = r.isPlayer ? '#FF4D00' : '#F4F1EA';
            minimapCtx.fill();
            if (r.isPlayer) {
                minimapCtx.strokeStyle = '#ffffff';
                minimapCtx.lineWidth = 1.5;
                minimapCtx.stroke();
            }
        }
    }
}

export const ui = new BorneoUI();
