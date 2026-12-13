import { TRACK_SAMPLES, VEHICLE_CATALOG } from '../data/catalog.js';
import { ICONS, getUITemplate } from './templates.js';
import { leaderboardStore, createCurrentRaceMockupRivals, sanitizeDriverTag } from './leaderboard.js';

const SETTINGS_STORAGE_KEY = 'borneotrek_settings_v1';
const DEFAULT_SETTINGS = Object.freeze({
    soundEnabled: true,
    engineVolume: 1.0,
    envVolume: 1.0,
    quality: 'medium',
    shadows: true,
    showFps: false
});

export function formatTime(sec) {
    const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
    const totalCs = Math.floor(safe * 100 + 1e-6);
    const m = Math.floor(totalCs / 6000);
    const s = Math.floor((totalCs % 6000) / 100);
    const cs = totalCs % 100;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function ordinalShort(n) {
    const num = Math.max(1, Math.floor(Number(n) || 1));
    const mod100 = num % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${num}TH`;
    const mod10 = num % 10;
    if (mod10 === 1) return `${num}ST`;
    if (mod10 === 2) return `${num}ND`;
    if (mod10 === 3) return `${num}RD`;
    return `${num}TH`;
}

export function ordinalRank(n) {
    return `${ordinalShort(n)} PLACE`;
}

function escapeUIHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\x22/g, '&quot;')
        .replace(/\x27/g, '&#39;');
}

class BorneoUI {
    constructor() {
        this.els = {};
        this.callbacks = {};
        this.minimapCtx = null;

        this._lastTotalLaps = 3;
        this._lastTrackLength = 0;
        this._lastPlayerRank = 1;
        this._pendingFinishRun = null;
        this._currentRaceRivals = [];
        this._submittedCurrentRun = false;
        this._submittedEntryId = null;

        this._leaderboardLapFilter = 'all';
        this._leaderboardOpen = true;
        this._touchControlsVisible = false;
        this._steerPointers = new Map();
        this._pseudoFullscreen = false;
        this._wasNativeFullscreen = false;
        this._lastFsGestureTs = 0;
        this._lastFsStateKey = null;
        this._fsRequestSeq = 0;
        this._nativeFsVerifyTimer = null;
        this._globalListenersBound = false;
        this._unsubLeaderboard = null;
        this._impactTimer = null;
        this._touchNitroTimer = null;
        this._bannerTimers = new Set();
        this._clearTouchHoldCallbacks = [];
        this._settings = { ...DEFAULT_SETTINGS };
        this._settingsOpen = false;
    }

    _detectTouchDevice() {
        if (typeof window === 'undefined') return false;
        const hasCoarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
        const hasTouch = 'ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
        return Boolean(hasCoarse || (hasTouch && window.innerWidth <= 1180));
    }

    _applyTouchControlsVisibility() {
        const hud = this.els['hud-layer'];
        const btn = this.els['btn-touch-toggle'];
        const hints = this.els['desktop-key-hints'];
        if (hud) {
            hud.classList.toggle('touch-controls-visible', this._touchControlsVisible);
        }
        if (btn) {
            btn.classList.toggle('is-active', this._touchControlsVisible);
        }
        if (hints) {
            hints.classList.toggle('md:hidden', this._touchControlsVisible);
        }
        if (this.callbacks.onTouchModeChange) {
            this.callbacks.onTouchModeChange(this._touchControlsVisible);
        }
    }

    _syncDriverInputs(val, exceptId = null) {
        ['home-driver-input', 'driver-tag-input', 'finish-driver-input'].forEach(id => {
            if (id !== exceptId && this.els[id]) {
                this.els[id].value = val;
            }
        });
    }

    mount(callbacks = {}) {
        this.callbacks = callbacks;
        const root = document.getElementById('ui-root');
        if (root) {
            root.innerHTML = getUITemplate();
        }

        const ids = [
            'shockwave-vignette', 'impact-flash', 'hud-layer', 'menu-overlay',
            'pause-overlay', 'finish-overlay', 'hud-pos', 'hud-total-racers', 'hud-lap', 'hud-time',
            'hud-surface', 'surface-dot', 'hud-math-score', 'hud-speed', 'hud-gear',
            'hud-boost-tag', 'hud-boost-val', 'hud-boost-bar', 'health-fill',
            'health-pct', 'fuel-row', 'fuel-label', 'fuel-fill', 'fuel-pct',
            'nitro-fill', 'nitro-pct', 'nitro-label', 'bars-panel',
            'countdown-display', 'countdown-num', 'countdown-sub',
            'event-banners', 'math-popup', 'math-question-text',
            'math-approach-bar', 'minimap-canvas', 'garage-cards',
            'sel-chassis-idx', 'sel-color-dot', 'sel-drivetrain', 'sel-power-tag',
            'sel-name', 'a8-val-top', 'a8-bar-top', 'a8-val-accel', 'a8-bar-accel',
            'a8-val-road', 'a8-bar-road', 'a8-val-offroad', 'a8-bar-offroad',
            'a8-val-power', 'a8-bar-power',
            'sound-icon', 'garage-sound-icon', 'btn-sound', 'toggle-sound-garage',
            'btn-fullscreen-garage', 'garage-fs-icon', 'btn-fullscreen-hud', 'hud-fs-icon',
            'btn-recover-hud', 'cam-mode-badge',
            'toggle-auto', 'hud-auto-btn', 'auto-label', 'hud-auto-label',
            'laps-label', 'finish-subtitle', 'finish-rank-title',
            'finish-sync-status', 'finish-car-pill', 'finish-leaderboard-section',
            'finish-lb-lap-badge', 'finish-leaderboard-list', 'finish-submit-bar',
            'finish-driver-input', 'btn-submit-score',
            'stat-math', 'stat-fuel', 'stat-time', 'stat-speed',
            'stat-best-lap', 'stat-avg-speed', 'stat-lb-rank',
            'cat-count-all', 'cat-count-ute', 'cat-count-suv', 'cat-count-car',
            'toggle-leaderboard', 'leaderboard-panel', 'btn-close-leaderboard',
            'btn-refresh-leaderboard', 'btn-clear-leaderboard', 'driver-tag-input',
            'home-driver-input',
            'lb-lap-filters', 'leaderboard-list', 'lb-count-badge', 'lb-sync-status',
            'btn-touch-toggle', 'touch-steer-zones', 'touch-zone-left', 'touch-zone-right',
            'hud-speed-cluster', 'desktop-key-hints', 'touch-brake',
            'touch-boost', 'touch-boost-bar', 'touch-boost-sub',
            'rotate-overlay', 'btn-lock-landscape',
            'btn-settings-garage', 'btn-settings-hud', 'hud-fps-badge',
            'settings-overlay', 'settings-modal-card', 'btn-close-settings',
            'setting-master-mute', 'setting-engine-vol', 'setting-engine-vol-val',
            'setting-env-vol', 'setting-env-vol-val',
            'setting-shadows', 'setting-show-fps'
        ];
        ids.forEach(id => {
            this.els[id] = document.getElementById(id);
        });

        this._loadSettings();

        if (this.els['minimap-canvas']) {
            this.minimapCtx = this.els['minimap-canvas'].getContext('2d');
        }

        // Populate live category counts from VEHICLE_CATALOG
        const counts = { all: VEHICLE_CATALOG.length, ute: 0, suv: 0, car: 0 };
        VEHICLE_CATALOG.forEach(v => {
            if (counts[v.cat] !== undefined) counts[v.cat]++;
        });
        if (this.els['cat-count-all']) this.els['cat-count-all'].textContent = String(counts.all);
        if (this.els['cat-count-ute']) this.els['cat-count-ute'].textContent = String(counts.ute);
        if (this.els['cat-count-suv']) this.els['cat-count-suv'].textContent = String(counts.suv);
        if (this.els['cat-count-car']) this.els['cat-count-car'].textContent = String(counts.car);

        this._leaderboardOpen = typeof window !== 'undefined' ? window.innerWidth >= 768 : true;
        this._touchControlsVisible = this._detectTouchDevice();
        this._syncDriverInputs(leaderboardStore.getDriverTag());

        this._bindEvents();
        this._bindGlobalListeners();
        this._syncSettingsUI();
        this._applyLeaderboardOpenState();
        this._applyTouchControlsVisibility();
        this.setFullscreenState(this.isFullscreenActive());
        this._emitSettingsChange();
        if (this._unsubLeaderboard) {
            this._unsubLeaderboard();
        }
        this._unsubLeaderboard = leaderboardStore.subscribe(() => {
            this.renderLeaderboard();
        });
        this.renderLeaderboard();
        leaderboardStore.syncFromCloud();
    }

    _setBarFill(el, pct, fillClass = null) {
        if (!el) return;
        const clamped = Math.max(0, Math.min(100, pct));
        el.style.width = `${clamped.toFixed(1)}%`;
        if (fillClass) {
            el.classList.remove('a8-fill-cyan', 'a8-fill-orange', 'a8-fill-green', 'a8-fill-amber', 'a8-fill-danger', 'a8-fill-shockwave');
            el.classList.add(fillClass);
        }
    }

    _applyLeaderboardOpenState() {
        const panel = this.els['leaderboard-panel'];
        const btn = this.els['toggle-leaderboard'];
        if (panel) {
            panel.classList.toggle('hidden', !this._leaderboardOpen);
            panel.classList.toggle('flex', this._leaderboardOpen);
        }
        if (btn) {
            btn.classList.toggle('is-active', this._leaderboardOpen);
        }
    }

    _clearTouchPadStates() {
        this._clearTouchHoldCallbacks.forEach(fn => fn());
        ['touch-zone-left', 'touch-zone-right', 'touch-brake', 'touch-boost'].forEach(id => {
            if (this.els[id]) this.els[id].classList.remove('active');
        });
    }

    clearTouchInputs() {
        this._clearTouchPadStates();
        if (this.callbacks.onResetTouchInputs) {
            this.callbacks.onResetTouchInputs();
        }
    }

    _getNativeFullscreenElement() {
        if (typeof document === 'undefined') return null;
        return (
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement ||
            null
        );
    }

    _isNativeFullscreenEnabled() {
        if (typeof document === 'undefined') return false;
        const flags = [
            document.fullscreenEnabled,
            document.webkitFullscreenEnabled,
            document.mozFullScreenEnabled,
            document.msFullscreenEnabled
        ];
        if (flags.some(v => v === true)) return true;
        if (flags.some(v => v === false)) return false;
        const root = document.documentElement;
        return Boolean(
            root && (
                typeof root.requestFullscreen === 'function' ||
                typeof root.webkitRequestFullscreen === 'function' ||
                typeof root.mozRequestFullScreen === 'function' ||
                typeof root.msRequestFullscreen === 'function'
            )
        );
    }

    isFullscreenActive() {
        return Boolean(this._getNativeFullscreenElement() || this._pseudoFullscreen);
    }

    _notifyFullscreenChange(active, mode = null) {
        const isActive = Boolean(active);
        const resolvedMode = mode || (this._getNativeFullscreenElement() ? 'native' : (this._pseudoFullscreen ? 'pseudo' : 'none'));
        this.setFullscreenState(isActive);
        const key = `${isActive}:${resolvedMode}`;
        if (this._lastFsStateKey === key) return;
        this._lastFsStateKey = key;
        if (this.callbacks.onFullscreenChange) {
            try { this.callbacks.onFullscreenChange(isActive); } catch (_) {}
        }
        try {
            window.dispatchEvent(new CustomEvent('borneotrek:fullscreenchange', {
                detail: { active: isActive, mode: resolvedMode }
            }));
        } catch (_) {}
        try {
            window.dispatchEvent(new Event('resize'));
        } catch (_) {}
    }

    _activatePseudoFullscreen() {
        if (this._nativeFsVerifyTimer) {
            clearTimeout(this._nativeFsVerifyTimer);
            this._nativeFsVerifyTimer = null;
        }
        this._pseudoFullscreen = true;
        if (document.documentElement) document.documentElement.classList.add('pseudo-fullscreen');
        if (document.body) document.body.classList.add('pseudo-fullscreen');
        try { window.scrollTo(0, 1); } catch (_) {}
        try {
            if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.lock === 'function') {
                const lockRes = screen.orientation.lock('landscape');
                if (lockRes && typeof lockRes.catch === 'function') lockRes.catch(() => {});
            }
        } catch (_) {}
        this._notifyFullscreenChange(true, 'pseudo');
    }

    _deactivatePseudoFullscreen() {
        const wasPseudo = this._pseudoFullscreen;
        this._pseudoFullscreen = false;
        if (document.documentElement) document.documentElement.classList.remove('pseudo-fullscreen');
        if (document.body) document.body.classList.remove('pseudo-fullscreen');
        return wasPseudo;
    }

    enterFullscreen() {
        if (this.isFullscreenActive()) {
            this.setFullscreenState(true);
            return true;
        }

        if (this._nativeFsVerifyTimer) {
            clearTimeout(this._nativeFsVerifyTimer);
            this._nativeFsVerifyTimer = null;
        }
        const reqSeq = ++this._fsRequestSeq;

        let nativeAttempted = false;
        let nativePromise = null;

        if (this._isNativeFullscreenEnabled()) {
            const targets = [
                document.documentElement,
                document.getElementById('game-container'),
                document.getElementById('game-canvas')
            ].filter(Boolean);
            const methods = ['requestFullscreen', 'webkitRequestFullscreen', 'mozRequestFullScreen', 'msRequestFullscreen'];

            for (let t = 0; t < targets.length && !nativeAttempted; t++) {
                const el = targets[t];
                for (let m = 0; m < methods.length; m++) {
                    const fnName = methods[m];
                    if (typeof el[fnName] !== 'function') continue;
                    try {
                        let res;
                        if (fnName === 'requestFullscreen') {
                            try {
                                res = el[fnName]({ navigationUI: 'hide' });
                            } catch (_) {
                                res = el[fnName]();
                            }
                        } else {
                            res = el[fnName]();
                        }
                        nativeAttempted = true;
                        if (res && typeof res.then === 'function') {
                            nativePromise = res;
                        }
                        break;
                    } catch (_) {
                        // Try next fallback target or prefixed method
                    }
                }
            }
        }

        if (!nativeAttempted) {
            this._activatePseudoFullscreen();
            return true;
        }

        this._nativeFsVerifyTimer = setTimeout(() => {
            this._nativeFsVerifyTimer = null;
            if (reqSeq !== this._fsRequestSeq) return;
            if (this._getNativeFullscreenElement()) {
                this._wasNativeFullscreen = true;
                this._deactivatePseudoFullscreen();
                this._notifyFullscreenChange(true, 'native');
            } else if (!this._pseudoFullscreen) {
                this._activatePseudoFullscreen();
            }
        }, 160);

        if (nativePromise) {
            nativePromise.then(() => {
                if (this._nativeFsVerifyTimer) {
                    clearTimeout(this._nativeFsVerifyTimer);
                    this._nativeFsVerifyTimer = null;
                }
                if (reqSeq !== this._fsRequestSeq) return;
                if (this._getNativeFullscreenElement()) {
                    this._wasNativeFullscreen = true;
                    this._deactivatePseudoFullscreen();
                    this._notifyFullscreenChange(true, 'native');
                } else if (!this._pseudoFullscreen) {
                    this._activatePseudoFullscreen();
                }
            }).catch(() => {
                if (this._nativeFsVerifyTimer) {
                    clearTimeout(this._nativeFsVerifyTimer);
                    this._nativeFsVerifyTimer = null;
                }
                if (reqSeq !== this._fsRequestSeq) return;
                if (!this._pseudoFullscreen) {
                    this._activatePseudoFullscreen();
                }
            });
        }
        return true;
    }

    exitFullscreen() {
        this._fsRequestSeq++;
        if (this._nativeFsVerifyTimer) {
            clearTimeout(this._nativeFsVerifyTimer);
            this._nativeFsVerifyTimer = null;
        }
        const wasPseudo = this._deactivatePseudoFullscreen();
        const nativeEl = this._getNativeFullscreenElement();

        if (nativeEl) {
            const exitMethods = ['exitFullscreen', 'webkitExitFullscreen', 'mozCancelFullScreen', 'msExitFullscreen'];
            let exitPromise = null;
            let exited = false;
            for (let i = 0; i < exitMethods.length; i++) {
                const fnName = exitMethods[i];
                if (typeof document[fnName] !== 'function') continue;
                try {
                    const res = document[fnName]();
                    exited = true;
                    if (res && typeof res.then === 'function') {
                        exitPromise = res;
                    }
                    break;
                } catch (_) {}
            }
            if (exitPromise) {
                exitPromise.then(() => {
                    this._wasNativeFullscreen = false;
                    this._notifyFullscreenChange(false, 'none');
                }).catch(() => {
                    this._wasNativeFullscreen = false;
                    this._notifyFullscreenChange(false, 'none');
                });
            } else if (!exited) {
                this._wasNativeFullscreen = false;
                this._notifyFullscreenChange(false, 'none');
            }
        } else if (wasPseudo) {
            this._notifyFullscreenChange(false, 'none');
        } else {
            this._notifyFullscreenChange(false, 'none');
        }
    }

    toggleFullscreen() {
        if (this.isFullscreenActive()) {
            this.exitFullscreen();
        } else {
            this.enterFullscreen();
        }
    }

    _bindGlobalListeners() {
        if (this._globalListenersBound) return;
        this._globalListenersBound = true;

        const handleFsChange = () => {
            const nativeEl = this._getNativeFullscreenElement();
            if (nativeEl) {
                if (this._nativeFsVerifyTimer) {
                    clearTimeout(this._nativeFsVerifyTimer);
                    this._nativeFsVerifyTimer = null;
                }
                this._wasNativeFullscreen = true;
                this._deactivatePseudoFullscreen();
                this._notifyFullscreenChange(true, 'native');
            } else if (this._wasNativeFullscreen) {
                this._wasNativeFullscreen = false;
                this._deactivatePseudoFullscreen();
                this._notifyFullscreenChange(false, 'none');
            } else if (!this._pseudoFullscreen) {
                this._notifyFullscreenChange(false, 'none');
            }
        };

        ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
            document.addEventListener(evt, handleFsChange);
        });

        window.addEventListener('blur', () => this.clearTouchInputs());
        window.addEventListener('pagehide', () => this.clearTouchInputs());
        window.addEventListener('touchcancel', () => this.clearTouchInputs());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.clearTouchInputs();
        });
        window.addEventListener('keydown', e => {
            if (e.code === 'Escape' && !e.repeat && this._settingsOpen) {
                e.preventDefault();
                e.stopPropagation();
                this.closeSettings();
            }
        });
    }

    _resetTransientHudState() {
        if (this._impactTimer) {
            clearTimeout(this._impactTimer);
            this._impactTimer = null;
        }
        if (this._touchNitroTimer) {
            clearTimeout(this._touchNitroTimer);
            this._touchNitroTimer = null;
        }
        if (this.els['impact-flash']) {
            this.els['impact-flash'].style.opacity = '0';
        }
        if (this.els['shockwave-vignette']) {
            this.els['shockwave-vignette'].style.opacity = '0';
        }
        if (this.els['bars-panel']) {
            this.els['bars-panel'].classList.remove('shockwave-ready');
        }
        if (this.els['nitro-label']) {
            this.els['nitro-label'].textContent = 'NITRO';
        }
        if (this.els['fuel-row']) {
            this.els['fuel-row'].classList.remove('fuel-low-pulse');
        }
        if (this.els['fuel-label']) {
            this.els['fuel-label'].textContent = 'FUEL';
        }
        if (this.els['hud-time']) {
            this.els['hud-time'].textContent = formatTime(0);
        }
        if (this.els['hud-math-score']) {
            this.els['hud-math-score'].textContent = '0/0';
        }
        if (this.els['hud-lap']) {
            this.els['hud-lap'].textContent = `LAP 1/${this._lastTotalLaps}`;
        }
        this._clearTouchPadStates();
        this.hideMathPopup();
        this.setCountdown('', false);
        this.clearBanners();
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
        onClick('toggle-sound-garage', () => cb.onToggleSound && cb.onToggleSound());
        onClick('btn-start-race', () => cb.onStartRace && cb.onStartRace());
        onClick('btn-cam', () => cb.onCycleCam && cb.onCycleCam());
        onClick('btn-recover-hud', () => cb.onRecoverTrack && cb.onRecoverTrack());
        onClick('btn-sound', () => cb.onToggleSound && cb.onToggleSound());

        const bindFullscreenButton = (id) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('touchend', () => {
                this._lastFsGestureTs = Date.now();
                this.toggleFullscreen();
            }, { passive: true });
            el.addEventListener('click', () => {
                if (Date.now() - this._lastFsGestureTs < 420) return;
                this.toggleFullscreen();
            });
        };
        bindFullscreenButton('btn-fullscreen-garage');
        bindFullscreenButton('btn-fullscreen-hud');
        onClick('btn-pause', () => cb.onPause && cb.onPause());
        onClick('btn-resume', () => cb.onResume && cb.onResume());
        onClick('btn-restart-pause', () => cb.onStartRace && cb.onStartRace());
        onClick('btn-back-garage', () => cb.onReturnGarage && cb.onReturnGarage());
        onClick('btn-restart-finish', () => cb.onStartRace && cb.onStartRace());
        onClick('btn-garage-finish', () => cb.onReturnGarage && cb.onReturnGarage());
        onClick('btn-submit-score', () => this._handleSubmitFinishScore());

        const finishTagInput = this.els['finish-driver-input'];
        if (finishTagInput) {
            finishTagInput.addEventListener('keydown', e => {
                e.stopPropagation();
                if (e.code === 'Enter') {
                    e.preventDefault();
                    this._handleSubmitFinishScore();
                }
            });
            finishTagInput.addEventListener('keyup', e => e.stopPropagation());
            finishTagInput.addEventListener('input', e => {
                const sanitized = leaderboardStore.setDriverTag(e.target.value, false);
                if (e.target.value !== sanitized) {
                    e.target.value = sanitized;
                }
                this._syncDriverInputs(sanitized, 'finish-driver-input');
                this.renderFinishLeaderboard();
            });
            const commitFinishTag = e => {
                const committed = leaderboardStore.setDriverTag(e.target.value, true);
                e.target.value = committed;
                this._syncDriverInputs(committed, 'finish-driver-input');
                this.renderFinishLeaderboard();
            };
            finishTagInput.addEventListener('change', commitFinishTag);
            finishTagInput.addEventListener('blur', commitFinishTag);
        }

        // Leaderboard toggle, close, clear, lap filter & Driver Tag input
        onClick('toggle-leaderboard', () => {
            this._leaderboardOpen = !this._leaderboardOpen;
            this._applyLeaderboardOpenState();
        });
        onClick('btn-close-leaderboard', () => {
            this._leaderboardOpen = false;
            this._applyLeaderboardOpenState();
        });
        onClick('btn-refresh-leaderboard', () => {
            leaderboardStore.syncFromCloud();
        });
        onClick('btn-clear-leaderboard', () => {
            leaderboardStore.clear();
            this.renderLeaderboard();
        });

        const bindDriverInput = (id) => {
            const inputEl = this.els[id];
            if (!inputEl) return;
            inputEl.addEventListener('keydown', e => e.stopPropagation());
            inputEl.addEventListener('keyup', e => e.stopPropagation());
            inputEl.addEventListener('input', e => {
                const sanitized = leaderboardStore.setDriverTag(e.target.value, false);
                if (e.target.value !== sanitized) {
                    e.target.value = sanitized;
                }
                this._syncDriverInputs(sanitized, id);
            });
            const commitTag = e => {
                const committed = leaderboardStore.setDriverTag(e.target.value, true);
                e.target.value = committed;
                this._syncDriverInputs(committed, id);
                this.renderLeaderboard();
            };
            inputEl.addEventListener('change', commitTag);
            inputEl.addEventListener('blur', commitTag);
        };
        bindDriverInput('driver-tag-input');
        bindDriverInput('home-driver-input');

        const lbFilters = this.els['lb-lap-filters'];
        if (lbFilters) {
            lbFilters.querySelectorAll('.lb-tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    this._leaderboardLapFilter = tab.dataset.lbLaps || 'all';
                    lbFilters.querySelectorAll('.lb-tab').forEach(t => {
                        t.classList.toggle('active', t === tab);
                    });
                    this.renderLeaderboard();
                });
            });
        }

        // Mouse-wheel horizontal scroll on the 21-car strip
        const strip = this.els['garage-cards'];
        if (strip) {
            strip.addEventListener('wheel', e => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.preventDefault();
                    strip.scrollLeft += e.deltaY * 1.4;
                }
            }, { passive: false });
        }

        document.querySelectorAll('.cat-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const cat = tab.dataset.cat || 'all';
                document.querySelectorAll('.cat-tab').forEach(t => {
                    t.classList.toggle('active', t === tab);
                });
                if (cb.onSelectCategory) cb.onSelectCategory(cat);
            });
        });

        onClick('btn-touch-toggle', () => {
            this._touchControlsVisible = !this._touchControlsVisible;
            if (!this._touchControlsVisible) {
                this.clearTouchInputs();
            }
            this._applyTouchControlsVisibility();
        });
        onClick('btn-lock-landscape', () => {
            cb.onRequestLandscapeLock && cb.onRequestLandscapeLock();
        });

        // Settings Modal Controls (Garage & HUD Gear Buttons, Close, Backdrop, Audio & Graphics)
        onClick('btn-settings-garage', () => this.openSettings());
        onClick('btn-settings-hud', () => this.openSettings());
        onClick('btn-close-settings', () => this.closeSettings());

        const settingsOverlay = this.els['settings-overlay'];
        if (settingsOverlay) {
            settingsOverlay.addEventListener('click', e => {
                if (e.target === settingsOverlay) {
                    this.closeSettings();
                }
            });
            settingsOverlay.addEventListener('pointerdown', e => e.stopPropagation());
        }

        onClick('setting-master-mute', () => {
            this._settings.soundEnabled = !this._settings.soundEnabled;
            this._saveSettings();
            this._syncSoundButtons(this._settings.soundEnabled);
            this._emitSettingsChange();
        });

        const bindVolumeSlider = (id, key, valId) => {
            const slider = this.els[id];
            if (!slider) return;
            const updateFromSlider = () => {
                const pct = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
                slider.style.setProperty('--range-pct', `${pct}%`);
                if (this.els[valId]) this.els[valId].textContent = `${pct}%`;
                this._settings[key] = pct / 100;
                this._saveSettings();
                this._emitSettingsChange();
            };
            slider.addEventListener('input', updateFromSlider);
            slider.addEventListener('change', updateFromSlider);
            slider.addEventListener('keydown', e => {
                if (e.code === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeSettings();
                    return;
                }
                e.stopPropagation();
            });
            slider.addEventListener('keyup', e => e.stopPropagation());
            slider.addEventListener('pointerdown', e => e.stopPropagation());
        };
        bindVolumeSlider('setting-engine-vol', 'engineVolume', 'setting-engine-vol-val');
        bindVolumeSlider('setting-env-vol', 'envVolume', 'setting-env-vol-val');

        document.querySelectorAll('[data-gfx-quality]').forEach(btn => {
            btn.addEventListener('click', () => {
                const q = btn.dataset.gfxQuality;
                if (!['low', 'medium', 'high'].includes(q)) return;
                this._settings.quality = q;
                this._settings.shadows = q !== 'low';
                this._saveSettings();
                this._syncSettingsUI();
                this._emitSettingsChange();
            });
        });

        onClick('setting-shadows', () => {
            this._settings.shadows = !this._settings.shadows;
            this._saveSettings();
            this._syncSettingsUI();
            this._emitSettingsChange();
        });

        onClick('setting-show-fps', () => {
            this._settings.showFps = !this._settings.showFps;
            this._saveSettings();
            this._syncSettingsUI();
            this._emitSettingsChange();
        });

        this._clearTouchHoldCallbacks = [];

        // Asphalt 8 Half-Screen Multi-Touch Tap Steering
        const zonesEl = this.els['touch-steer-zones'];
        const zoneLeftEl = this.els['touch-zone-left'];
        const zoneRightEl = this.els['touch-zone-right'];
        if (zonesEl) {
            let curLeft = false;
            let curRight = false;
            const syncSteerFromPointers = () => {
                let nextLeft = false;
                let nextRight = false;
                if (this._steerPointers.size > 0) {
                    let latestSide = null;
                    for (const side of this._steerPointers.values()) {
                        latestSide = side;
                    }
                    nextLeft = latestSide === 'left';
                    nextRight = latestSide === 'right';
                }
                if (zoneLeftEl) zoneLeftEl.classList.toggle('active', nextLeft);
                if (zoneRightEl) zoneRightEl.classList.toggle('active', nextRight);
                if (curLeft !== nextLeft) {
                    curLeft = nextLeft;
                    cb.onTouchInput && cb.onTouchInput('left', nextLeft);
                }
                if (curRight !== nextRight) {
                    curRight = nextRight;
                    cb.onTouchInput && cb.onTouchInput('right', nextRight);
                }
            };

            const computeZoneSide = clientX => {
                const rect = zonesEl.getBoundingClientRect();
                const midX = rect.left + rect.width * 0.5;
                return clientX < midX ? 'left' : 'right';
            };

            zonesEl.addEventListener('pointerdown', e => {
                if (!this._touchControlsVisible) return;
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                if (e.target && e.target.closest && e.target.closest('button, input, a, .hud-quick-actions, .touch-action-btn')) {
                    return;
                }
                e.preventDefault();
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                const side = computeZoneSide(e.clientX);
                // Re-insert so most-recently pressed pointer takes priority on counter-steer overlap
                this._steerPointers.delete(pid);
                this._steerPointers.set(pid, side);
                if (e.pointerId !== undefined && zonesEl.setPointerCapture) {
                    try { zonesEl.setPointerCapture(e.pointerId); } catch (_) {}
                }
                syncSteerFromPointers();
            }, { passive: false });

            zonesEl.addEventListener('pointermove', e => {
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                if (!this._steerPointers.has(pid)) return;
                const rect = zonesEl.getBoundingClientRect();
                const midX = rect.left + rect.width * 0.5;
                const curSide = this._steerPointers.get(pid);
                if (curSide === 'left' && e.clientX > midX + 20) {
                    this._steerPointers.set(pid, 'right');
                    syncSteerFromPointers();
                } else if (curSide === 'right' && e.clientX < midX - 20) {
                    this._steerPointers.set(pid, 'left');
                    syncSteerFromPointers();
                }
            });

            const onZoneUp = e => {
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                if (!this._steerPointers.has(pid)) return;
                this._steerPointers.delete(pid);
                syncSteerFromPointers();
            };

            zonesEl.addEventListener('pointerup', onZoneUp);
            zonesEl.addEventListener('pointercancel', onZoneUp);
            zonesEl.addEventListener('lostpointercapture', onZoneUp);
            zonesEl.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
            zonesEl.addEventListener('contextmenu', e => e.preventDefault());

            this._clearTouchHoldCallbacks.push(() => {
                this._steerPointers.clear();
                syncSteerFromPointers();
            });
        }

        // Bottom-Left BRAKE Button (isolated pointer tracking so it never cancels steering)
        const brakeEl = this.els['touch-brake'];
        if (brakeEl) {
            const activeBrakePointers = new Set();
            let brakeDown = false;
            const setBrakeActive = on => {
                brakeEl.classList.toggle('active', on);
                if (brakeDown !== on) {
                    brakeDown = on;
                    cb.onTouchInput && cb.onTouchInput('down', on);
                }
            };
            const onBrakeDown = e => {
                e.preventDefault();
                e.stopPropagation();
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                activeBrakePointers.add(pid);
                if (e.pointerId !== undefined && brakeEl.setPointerCapture) {
                    try { brakeEl.setPointerCapture(e.pointerId); } catch (_) {}
                }
                setBrakeActive(true);
            };
            const onBrakeUp = e => {
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                activeBrakePointers.delete(pid);
                if (activeBrakePointers.size === 0) setBrakeActive(false);
            };
            brakeEl.addEventListener('pointerdown', onBrakeDown, { passive: false });
            brakeEl.addEventListener('pointerup', onBrakeUp);
            brakeEl.addEventListener('pointercancel', onBrakeUp);
            brakeEl.addEventListener('lostpointercapture', onBrakeUp);
            brakeEl.addEventListener('touchstart', e => {
                e.preventDefault();
                e.stopPropagation();
            }, { passive: false });
            brakeEl.addEventListener('contextmenu', e => e.preventDefault());

            this._clearTouchHoldCallbacks.push(() => {
                activeBrakePointers.clear();
                setBrakeActive(false);
            });
        }

        // Bottom-Right BOOST / NITRO Button (isolated pointer tracking so it never cancels steering)
        const boostEl = this.els['touch-boost'];
        if (boostEl) {
            const activeBoostPointers = new Set();
            const onBoostDown = e => {
                e.preventDefault();
                e.stopPropagation();
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                activeBoostPointers.add(pid);
                if (e.pointerId !== undefined && boostEl.setPointerCapture) {
                    try { boostEl.setPointerCapture(e.pointerId); } catch (_) {}
                }
                boostEl.classList.add('active');
                cb.onActivateNitro && cb.onActivateNitro();
            };
            const onBoostUp = e => {
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                activeBoostPointers.delete(pid);
                if (activeBoostPointers.size === 0) {
                    boostEl.classList.remove('active');
                }
            };
            boostEl.addEventListener('pointerdown', onBoostDown, { passive: false });
            boostEl.addEventListener('pointerup', onBoostUp);
            boostEl.addEventListener('pointercancel', onBoostUp);
            boostEl.addEventListener('lostpointercapture', onBoostUp);
            boostEl.addEventListener('touchstart', e => {
                e.preventDefault();
                e.stopPropagation();
            }, { passive: false });
            boostEl.addEventListener('contextmenu', e => e.preventDefault());

            this._clearTouchHoldCallbacks.push(() => {
                activeBoostPointers.clear();
                boostEl.classList.remove('active');
            });
        }
    }

    _applySyncPill(el) {
        if (!el) return;
        const st = leaderboardStore.syncStatus;
        el.classList.remove('lb-status-online', 'lb-status-syncing', 'lb-status-offline');
        if (st === 'online') {
            el.textContent = 'ONLINE';
            el.classList.add('lb-status-online');
        } else if (st === 'syncing') {
            el.textContent = 'SYNC';
            el.classList.add('lb-status-syncing');
        } else {
            el.textContent = 'LOCAL';
            el.classList.add('lb-status-offline');
        }
    }

    _updateLeaderboardSyncBadge() {
        this._applySyncPill(this.els['lb-sync-status']);
    }

    renderLeaderboard() {
        this._updateLeaderboardSyncBadge();
        const listEl = this.els['leaderboard-list'];
        const countEl = this.els['lb-count-badge'];
        if (!listEl) return;

        const entries = leaderboardStore.getSortedEntries(this._leaderboardLapFilter);
        if (countEl) {
            countEl.textContent = String(entries.length);
        }

        if (entries.length === 0) {
            const filterNote = this._leaderboardLapFilter === 'all'
                ? 'NO REAL TIMES YET'
                : `NO ${this._leaderboardLapFilter}L TIMES YET`;
            listEl.innerHTML = `
                <div class="border border-white/10 bg-[#0b0e14]/70 p-4 text-center flex flex-col items-center gap-2 my-auto">
                    <span class="text-[#ffb300] opacity-80">${ICONS.trophy}</span>
                    <div class="font-display text-[11px] font-bold tracking-wider text-slate-200 uppercase">${filterNote}</div>
                    <p class="font-mono-tech text-[10px] text-[#8b9bb4] leading-relaxed">
                        FINISH A RACE AND SUBMIT YOUR RUN TO CLAIM #1 ON THE BORNEOTREK LEADERBOARD.
                    </p>
                </div>
            `;
            return;
        }

        const frag = document.createDocumentFragment();
        entries.forEach((entry, idx) => {
            const rank = idx + 1;
            const rankClass = rank === 1 ? 'lb-rank-1' : (rank === 2 ? 'lb-rank-2' : (rank === 3 ? 'lb-rank-3' : 'lb-rank-n'));
            const isLatest = leaderboardStore.lastAddedId && entry.id === leaderboardStore.lastAddedId;
            const carNum = String(entry.carRosterIndex || 1).padStart(2, '0');
            const dateStr = leaderboardStore.formatTimestamp(entry.timestamp);
            const avgHtml = entry.avgSpeedKmh > 0
                ? `<span>AVG <strong class="text-slate-200">${entry.avgSpeedKmh}</strong></span>`
                : '';
            const srcDotColor = entry.source === 'cloud'
                ? 'bg-[#00e5ff]'
                : (entry.isSeed ? 'bg-slate-400' : 'bg-[#ffb300]');
            const srcTitle = entry.source === 'cloud'
                ? 'Synced with Firestore'
                : (entry.isSeed ? 'Demo benchmark' : 'Cached locally');

            const row = document.createElement('div');
            row.className = `lb-entry ${isLatest ? 'lb-entry-latest' : ''} px-2.5 py-2 flex flex-col gap-1.5`;
            row.style.borderLeftColor = isLatest ? '#ff4d00' : (entry.colorHex || '#00e5ff');
            row.innerHTML = `
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="lb-rank-badge ${rankClass} px-1.5 py-0.5 text-[10px] leading-none shrink-0">
                            <span class="a8-unskew inline-block">#${rank}</span>
                        </span>
                        <span class="w-1.5 h-1.5 rounded-full ${srcDotColor} shrink-0" title="${srcTitle}"></span>
                        <span class="font-mono-tech text-[11px] font-extrabold text-white truncate">${escapeUIHtml(entry.driverTag)}</span>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="font-mono-tech text-xs font-extrabold text-[#00e5ff]">${formatTime(entry.totalTimeSec)}</span>
                    </div>
                </div>

                <div class="flex items-center justify-between gap-2 text-[10px]">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="w-2.5 h-1.5 a8-skew inline-block shrink-0 border border-white/25" style="background:${escapeUIHtml(entry.colorHex)};"></span>
                        <span class="font-mono-tech text-[9px] font-extrabold text-[#ff4d00] shrink-0">[${carNum}]</span>
                        <span class="font-display text-[10px] font-bold text-slate-200 truncate uppercase">${escapeUIHtml(entry.carName)}</span>
                    </div>
                    <span class="font-mono-tech text-[8px] font-bold text-slate-300 bg-white/5 border border-white/10 px-1 py-0.5 shrink-0">${escapeUIHtml(entry.carBadge)} · ${escapeUIHtml(entry.drivetrain)}</span>
                </div>

                <div class="flex items-center justify-between gap-1.5 font-mono-tech text-[9px] text-[#8b9bb4] border-t border-white/5 pt-1">
                    <span class="text-slate-300">BEST <strong class="text-white">${formatTime(entry.bestLapSec)}</strong></span>
                    <span>TOP <strong class="text-slate-200">${entry.topSpeedKmh}</strong> KM/H</span>
                    ${avgHtml}
                    <span class="text-[#ffb300] font-bold">${entry.laps}L</span>
                    <span class="hidden sm:inline text-[#8b9bb4]/80">${dateStr}</span>
                </div>
            `;
            frag.appendChild(row);
        });

        listEl.innerHTML = '';
        listEl.appendChild(frag);
    }

    renderGarage(visibleIndices, selectedCarIndex) {
        const container = this.els['garage-cards'];
        if (!container) return;
        container.innerHTML = '';

        let activeCardEl = null;
        visibleIndices.forEach(idx => {
            const v = VEHICLE_CATALOG[idx];
            if (!v) return;
            const isSelected = idx === selectedCarIndex;
            const numStr = String(v.rosterIndex || (idx + 1)).padStart(2, '0');
            const catIcon = ICONS[v.cat] || ICONS.car;

            const card = document.createElement('div');
            const driveShort = v.drivetrainShort || (v.drivetrain ? v.drivetrain.split('_')[0] : '4WD');
            card.className = `car-card ${isSelected ? 'selected' : ''} px-3 py-2 h-[62px] sm:h-[68px] flex flex-col justify-between`;
            card.innerHTML = `
                <span class="car-accent-top" style="background:${v.colorHex};"></span>
                <div class="a8-unskew flex items-center justify-between gap-1.5 pt-0.5">
                    <span class="car-idx-badge font-mono-tech text-[10px] font-extrabold text-[#8b9bb4]">[${numStr}]</span>
                    <div class="flex items-center gap-1.5">
                        <span class="font-mono-tech text-[9px] font-bold text-[#8b9bb4]/90">${driveShort}</span>
                        <span class="car-cat-icon text-[#8b9bb4] scale-95">${catIcon}</span>
                    </div>
                </div>
                <div class="a8-unskew font-display italic text-[11px] sm:text-xs font-black tracking-wide truncate uppercase text-white">
                    ${v.shortName || v.name}
                </div>
            `;
            card.addEventListener('click', () => {
                if (this.callbacks.onSelectCar) this.callbacks.onSelectCar(idx);
            });
            container.appendChild(card);
            if (isSelected) activeCardEl = card;
        });

        if (activeCardEl) {
            const targetLeft = activeCardEl.offsetLeft - Math.max(0, (container.clientWidth - activeCardEl.offsetWidth) * 0.5);
            if (typeof container.scrollTo === 'function') {
                container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
            } else {
                container.scrollLeft = Math.max(0, targetLeft);
            }
        }
        this.updateGarageSummary(selectedCarIndex);
    }

    updateGarageSummary(selectedCarIndex) {
        const v = VEHICLE_CATALOG[selectedCarIndex];
        if (!v) return;

        const numStr = String(v.rosterIndex || (selectedCarIndex + 1)).padStart(2, '0');
        const driveBadge = v.drivetrainShort || (v.drivetrain ? v.drivetrain.replace(/_/g, ' ') : '4WD');

        if (this.els['sel-chassis-idx']) this.els['sel-chassis-idx'].textContent = `#${numStr}`;
        if (this.els['sel-color-dot']) this.els['sel-color-dot'].style.background = v.colorHex;
        if (this.els['sel-name']) this.els['sel-name'].textContent = v.name;

        if (this.els['sel-drivetrain']) {
            const inner = this.els['sel-drivetrain'].firstElementChild;
            if (inner) inner.textContent = driveBadge;
            else this.els['sel-drivetrain'].textContent = driveBadge;
        }

        if (this.els['sel-power-tag']) {
            const tagEl = this.els['sel-power-tag'];
            const tagInner = tagEl.firstElementChild;
            if (v.isEV) {
                tagEl.classList.remove('hidden');
                if (tagInner) tagInner.textContent = 'EV';
            } else if (v.isHybrid) {
                tagEl.classList.remove('hidden');
                if (tagInner) tagInner.textContent = v.category && v.category.includes('phev') ? 'PHEV' : 'HEV';
            } else {
                tagEl.classList.add('hidden');
            }
        }

        const topPct = THREE.MathUtils.clamp(((v.topSpeedKmh - 135) / 85) * 100, 18, 100);
        const accelPct = THREE.MathUtils.clamp(((15.5 - v.zeroTo100) / 11.3) * 100, 16, 100);
        const roadPct = THREE.MathUtils.clamp(v.uiRoad || 60, 15, 100);
        const offroadPct = THREE.MathUtils.clamp(v.uiOffroad || 50, 15, 100);
        const powerPct = THREE.MathUtils.clamp(((v.powerHp / 530) * 0.55 + (v.torqueNm / 700) * 0.45) * 100, 15, 100);

        if (this.els['a8-val-top']) this.els['a8-val-top'].textContent = `${v.topSpeedKmh} KM/H`;
        this._setBarFill(this.els['a8-bar-top'], topPct);

        if (this.els['a8-val-accel']) this.els['a8-val-accel'].textContent = `${v.zeroTo100.toFixed(1)}s`;
        this._setBarFill(this.els['a8-bar-accel'], accelPct);

        if (this.els['a8-val-road']) this.els['a8-val-road'].textContent = `${v.uiRoad}`;
        this._setBarFill(this.els['a8-bar-road'], roadPct);

        if (this.els['a8-val-offroad']) this.els['a8-val-offroad'].textContent = `${v.uiOffroad}`;
        this._setBarFill(this.els['a8-bar-offroad'], offroadPct);

        if (this.els['a8-val-power']) this.els['a8-val-power'].textContent = `${v.powerHp} HP · ${v.torqueNm} Nm`;
        this._setBarFill(this.els['a8-bar-power'], powerPct);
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
        if (this.els['hud-layer']) {
            this.els['hud-layer'].classList.toggle('hud-driving-active', mode === 'COUNTDOWN' || mode === 'RACING');
        }

        if (mode === 'MENU' || mode === 'COUNTDOWN') {
            this._pendingFinishRun = null;
            this._currentRaceRivals = [];
            this._submittedCurrentRun = false;
            this._submittedEntryId = null;
            this._resetTransientHudState();
            this.clearTouchInputs();
        } else if (mode === 'PAUSED') {
            this.clearTouchInputs();
        } else if (mode === 'FINISHED' || mode === 'WRECKED' || mode === 'RESULTS') {
            this.clearTouchInputs();
            this.hideMathPopup();
            this.setCountdown('', false);
            if (this.els['shockwave-vignette']) this.els['shockwave-vignette'].style.opacity = '0';
            if (this.els['bars-panel']) this.els['bars-panel'].classList.remove('shockwave-ready');
        }

        if (mode === 'MENU') {
            this._applyLeaderboardOpenState();
            this.renderLeaderboard();
            leaderboardStore.syncFromCloud();
        }
    }

    showResultsModal() {
        if (!this.els['finish-overlay']) return;
        this.els['finish-overlay'].classList.remove('hidden');
        this.els['finish-overlay'].classList.add('flex');
        this.renderFinishLeaderboard();
    }

    clearBanners() {
        this._bannerTimers.forEach(t => clearTimeout(t));
        this._bannerTimers.clear();
        if (this.els['event-banners']) this.els['event-banners'].innerHTML = '';
    }

    setRotateOverlayVisible(visible) {
        const el = this.els['rotate-overlay'];
        if (!el) return;
        el.classList.toggle('hidden', !visible);
        el.classList.toggle('flex', Boolean(visible));
        if (visible) this.clearTouchInputs();
    }

    setCountdown(text, visible, phase = null) {
        const el = this.els['countdown-display'];
        const numEl = this.els['countdown-num'];
        const subEl = this.els['countdown-sub'];
        if (!el) return;
        const phaseClasses = ['countdown-3', 'countdown-2', 'countdown-1', 'countdown-go'];
        if (!visible) {
            el.classList.add('hidden');
            el.classList.remove('flex', 'countdown-anim', ...phaseClasses);
            if (numEl) numEl.textContent = '';
            return;
        }
        el.classList.remove('hidden', 'countdown-anim', ...phaseClasses);
        el.classList.add('flex');
        void el.offsetWidth;
        if (numEl) numEl.textContent = text;
        else el.textContent = text;
        if (subEl) {
            subEl.textContent = text === 'GO!' ? 'LAUNCH!' : (text === '1' ? 'FULL THROTTLE' : 'ENGINES READY');
        }
        const resolvedPhase = phase || (text === 'GO!' ? 'go' : String(text));
        if (['3', '2', '1', 'go'].includes(resolvedPhase)) {
            el.classList.add(`countdown-${resolvedPhase}`);
        }
        el.classList.add('countdown-anim');
    }

    showMathPopup(questionStr) {
        const popup = this.els['math-popup'];
        if (!popup) return;
        if (this.els['math-question-text']) this.els['math-question-text'].textContent = questionStr;
        this._setBarFill(this.els['math-approach-bar'], 100, 'a8-fill-cyan');
        popup.classList.remove('hidden', 'math-popup-show');
        popup.classList.add('flex');
        void popup.offsetWidth;
        popup.classList.add('math-popup-show');
    }

    updateMathApproachBar(ratio) {
        const pct = Math.round(ratio * 100);
        const cls = pct <= 35 ? 'a8-fill-orange' : 'a8-fill-cyan';
        this._setBarFill(this.els['math-approach-bar'], pct, cls);
    }

    hideMathPopup() {
        const popup = this.els['math-popup'];
        if (!popup) return;
        popup.classList.add('hidden');
        popup.classList.remove('flex', 'math-popup-show');
    }

    triggerImpactFlash(rgba = 'rgba(255, 77, 0, 0.38)') {
        const el = this.els['impact-flash'];
        if (!el) return;
        if (this._impactTimer) clearTimeout(this._impactTimer);
        el.style.background = rgba;
        el.style.opacity = '1';
        this._impactTimer = setTimeout(() => {
            el.style.opacity = '0';
            this._impactTimer = null;
        }, 140);
    }

    showEventBanner(text, textClass = 'text-[#00e5ff]', borderClass = 'border-[#00e5ff]') {
        const container = this.els['event-banners'];
        if (!container) return;
        const div = document.createElement('div');
        div.className = `a8-panel border-l-4 ${borderClass} px-4 py-1.5 flex items-center gap-2 event-banner-anim`;
        div.innerHTML = `
            <span class="a8-unskew block font-display italic text-xs sm:text-base font-black tracking-wider ${textClass} uppercase">${text}</span>
        `;
        container.appendChild(div);
        while (container.children.length > 3) {
            container.removeChild(container.firstChild);
        }
        const tid = setTimeout(() => {
            this._bannerTimers.delete(tid);
            if (div.parentNode) div.parentNode.removeChild(div);
        }, 1550);
        this._bannerTimers.add(tid);
    }

    setCameraLabel(mode) {
        const badge = this.els['cam-mode-badge'];
        if (!badge) return;
        const labels = ['CHASE', 'NEAR', 'HOOD'];
        let text = 'CHASE';
        if (typeof mode === 'number' && Number.isFinite(mode)) {
            text = labels[((Math.floor(mode) % labels.length) + labels.length) % labels.length];
        } else if (typeof mode === 'string' && mode.trim()) {
            text = mode.trim().toUpperCase();
        }
        badge.textContent = text;
    }

    _sanitizeSettings(raw) {
        const src = raw && typeof raw === 'object' ? raw : {};
        const quality = (typeof src.quality === 'string' && ['low', 'medium', 'high'].includes(src.quality))
            ? src.quality
            : DEFAULT_SETTINGS.quality;

        const clampVol = (val, fallback) => {
            const num = Number(val);
            if (!Number.isFinite(num)) return fallback;
            return Math.max(0, Math.min(1, Math.round(num * 100) / 100));
        };

        return {
            soundEnabled: typeof src.soundEnabled === 'boolean' ? src.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
            engineVolume: clampVol(src.engineVolume, DEFAULT_SETTINGS.engineVolume),
            envVolume: clampVol(src.envVolume, DEFAULT_SETTINGS.envVolume),
            quality,
            shadows: typeof src.shadows === 'boolean' ? src.shadows : (quality !== 'low'),
            showFps: typeof src.showFps === 'boolean' ? src.showFps : DEFAULT_SETTINGS.showFps
        };
    }

    _loadSettings() {
        let parsed = null;
        try {
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
                if (raw) {
                    parsed = JSON.parse(raw);
                }
            }
        } catch (_) {
            parsed = null;
        }
        this._settings = this._sanitizeSettings(parsed);
        return this._settings;
    }

    _saveSettings() {
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this._settings));
            }
        } catch (_) {}
    }

    _emitSettingsChange() {
        if (this.callbacks && typeof this.callbacks.onSettingsChange === 'function') {
            this.callbacks.onSettingsChange(this.getSettings());
        }
    }

    _syncSoundButtons(enabled) {
        const isOn = Boolean(enabled);
        const svg = isOn ? ICONS.soundOn : ICONS.soundOff;
        if (this.els['sound-icon']) this.els['sound-icon'].innerHTML = svg;
        if (this.els['garage-sound-icon']) this.els['garage-sound-icon'].innerHTML = svg;
        if (this.els['btn-sound']) this.els['btn-sound'].classList.toggle('is-muted', !isOn);
        if (this.els['toggle-sound-garage']) this.els['toggle-sound-garage'].classList.toggle('is-muted', !isOn);

        const muteBtn = this.els['setting-master-mute'];
        if (muteBtn) {
            muteBtn.classList.toggle('is-active', isOn);
            muteBtn.classList.toggle('is-muted', !isOn);
            muteBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
            const inner = muteBtn.firstElementChild;
            const html = `${svg}<span>${isOn ? 'ON' : 'OFF'}</span>`;
            if (inner) inner.innerHTML = html;
            else muteBtn.innerHTML = html;
        }
    }

    _syncSettingsUI() {
        const s = this._settings;
        this._syncSoundButtons(s.soundEnabled);

        const engPct = Math.round(s.engineVolume * 100);
        const envPct = Math.round(s.envVolume * 100);

        const engSlider = this.els['setting-engine-vol'];
        if (engSlider) {
            engSlider.value = String(engPct);
            engSlider.style.setProperty('--range-pct', `${engPct}%`);
        }
        if (this.els['setting-engine-vol-val']) {
            this.els['setting-engine-vol-val'].textContent = `${engPct}%`;
        }

        const envSlider = this.els['setting-env-vol'];
        if (envSlider) {
            envSlider.value = String(envPct);
            envSlider.style.setProperty('--range-pct', `${envPct}%`);
        }
        if (this.els['setting-env-vol-val']) {
            this.els['setting-env-vol-val'].textContent = `${envPct}%`;
        }

        document.querySelectorAll('[data-gfx-quality]').forEach(btn => {
            const active = (btn.dataset.gfxQuality || '') === s.quality;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        const shadowsBtn = this.els['setting-shadows'];
        if (shadowsBtn) {
            shadowsBtn.classList.toggle('is-active', s.shadows);
            shadowsBtn.classList.toggle('is-muted', !s.shadows);
            shadowsBtn.setAttribute('aria-pressed', s.shadows ? 'true' : 'false');
            const inner = shadowsBtn.firstElementChild;
            if (inner) inner.textContent = s.shadows ? 'ON' : 'OFF';
            else shadowsBtn.textContent = s.shadows ? 'ON' : 'OFF';
        }

        const fpsBtn = this.els['setting-show-fps'];
        if (fpsBtn) {
            fpsBtn.classList.toggle('is-active', s.showFps);
            fpsBtn.classList.toggle('is-muted', !s.showFps);
            fpsBtn.setAttribute('aria-pressed', s.showFps ? 'true' : 'false');
            const inner = fpsBtn.firstElementChild;
            if (inner) inner.textContent = s.showFps ? 'ON' : 'OFF';
            else fpsBtn.textContent = s.showFps ? 'ON' : 'OFF';
        }

        if (!s.showFps) {
            this.updateFps(null);
        }
    }

    getSettings() {
        return { ...this._settings };
    }

    isSettingsOpen() {
        return Boolean(this._settingsOpen);
    }

    openSettings() {
        const overlay = this.els['settings-overlay'];
        if (!overlay) return;
        const wasOpen = this._settingsOpen;
        this._settingsOpen = true;
        this._syncSettingsUI();
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
        this.clearTouchInputs();
        if (!wasOpen && this.callbacks && typeof this.callbacks.onSettingsOpen === 'function') {
            this.callbacks.onSettingsOpen();
        }
    }

    closeSettings() {
        const overlay = this.els['settings-overlay'];
        const wasOpen = this._settingsOpen;
        this._settingsOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
        if (wasOpen && this.callbacks && typeof this.callbacks.onSettingsClose === 'function') {
            this.callbacks.onSettingsClose();
        }
    }

    updateFps(fps) {
        const badge = this.els['hud-fps-badge'];
        if (!badge) return;
        const show = Boolean(this._settings && this._settings.showFps)
            && typeof fps === 'number'
            && Number.isFinite(fps);
        badge.classList.toggle('hidden', !show);
        if (show) {
            const rounded = Math.max(0, Math.round(fps));
            const label = `${rounded} FPS`;
            const inner = badge.firstElementChild;
            if (inner) inner.textContent = label;
            else badge.textContent = label;
            badge.classList.toggle('is-fps-low', rounded < 30);
            badge.classList.toggle('is-fps-mid', rounded >= 30 && rounded < 50);
        }
    }

    setSoundLabel(enabled) {
        const isOn = Boolean(enabled);
        const changed = this._settings.soundEnabled !== isOn;
        this._settings.soundEnabled = isOn;
        this._syncSoundButtons(isOn);
        if (changed) {
            this._saveSettings();
        }
    }

    setFullscreenState(isFullscreen) {
        const active = Boolean(isFullscreen);
        const svg = active ? ICONS.fullscreenExit : ICONS.fullscreenEnter;
        const title = active ? 'Exit Fullscreen (F)' : 'Fullscreen (F)';
        if (this.els['garage-fs-icon']) this.els['garage-fs-icon'].innerHTML = svg;
        if (this.els['hud-fs-icon']) this.els['hud-fs-icon'].innerHTML = svg;
        if (this.els['btn-fullscreen-garage']) {
            this.els['btn-fullscreen-garage'].classList.toggle('is-active', active);
            this.els['btn-fullscreen-garage'].title = title;
        }
        if (this.els['btn-fullscreen-hud']) {
            this.els['btn-fullscreen-hud'].classList.toggle('is-active', active);
            this.els['btn-fullscreen-hud'].title = title;
        }
    }

    setAutoGasLabel(autoGas) {
        const txt = autoGas ? 'AUTO' : 'MAN';
        if (this.els['auto-label']) this.els['auto-label'].textContent = txt;
        if (this.els['hud-auto-label']) this.els['hud-auto-label'].textContent = txt;
        if (this.els['toggle-auto']) this.els['toggle-auto'].classList.toggle('is-active', autoGas);
        if (this.els['hud-auto-btn']) this.els['hud-auto-btn'].classList.toggle('is-active', autoGas);
    }

    setLapsLabel(totalLaps) {
        this._lastTotalLaps = Math.max(1, Number(totalLaps) || 3);
        if (this.els['laps-label']) this.els['laps-label'].textContent = `${this._lastTotalLaps}L`;
    }

    populateEndStats({ subtitle, title, playerRacer, raceTime }) {
        const safeRacer = playerRacer || {};
        const mathCorrect = Number(safeRacer.mathCorrect) || 0;
        const mathWrong = Number(safeRacer.mathWrong) || 0;
        const totalQ = mathCorrect + mathWrong;
        const acc = totalQ > 0 ? Math.round((mathCorrect / totalQ) * 100) : 100;

        const laps = Math.max(1, Number(safeRacer.completedLaps || safeRacer.totalLapsTarget) || this._lastTotalLaps || 3);
        const finalTime = (Number.isFinite(safeRacer.finishTime) && safeRacer.finishTime > 0)
            ? safeRacer.finishTime
            : Math.max(0, Number(raceTime) || 0);
        const trackLength = (safeRacer.track && Number.isFinite(safeRacer.track.length) && safeRacer.track.length > 0)
            ? safeRacer.track.length
            : this._lastTrackLength;

        const bestLapSec = (Number.isFinite(safeRacer.bestLapTime) && safeRacer.bestLapTime > 0)
            ? safeRacer.bestLapTime
            : (safeRacer.finished ? (finalTime / Math.max(1, laps)) : null);

        const avgSpeedKmh = (Number.isFinite(safeRacer.avgSpeedKmh) && safeRacer.avgSpeedKmh > 0)
            ? safeRacer.avgSpeedKmh
            : (safeRacer.finished && trackLength > 0
                ? ((trackLength * laps) / Math.max(0.1, finalTime)) * 3.6
                : (Number.isFinite(safeRacer.totalDistance) && safeRacer.totalDistance > 0 && finalTime > 0.1
                    ? (safeRacer.totalDistance / Math.max(0.1, finalTime)) * 3.6
                    : 0));

        if (this.els['finish-subtitle']) this.els['finish-subtitle'].textContent = subtitle;
        if (this.els['finish-rank-title']) this.els['finish-rank-title'].textContent = title;
        if (this.els['stat-math']) this.els['stat-math'].textContent = `${mathCorrect}/${totalQ} (${acc}%)`;
        if (this.els['stat-fuel']) this.els['stat-fuel'].textContent = `${Math.round(safeRacer.fuel || 0)}% (${safeRacer.fuelBottlesCollected || 0})`;
        if (this.els['stat-time']) this.els['stat-time'].textContent = formatTime(finalTime);
        if (this.els['stat-speed']) this.els['stat-speed'].textContent = `${Math.round(safeRacer.maxSpeedReached || 0)} KM/H`;
        if (this.els['stat-best-lap']) this.els['stat-best-lap'].textContent = bestLapSec !== null ? formatTime(bestLapSec) : '--:--.--';
        if (this.els['stat-avg-speed']) this.els['stat-avg-speed'].textContent = `${Math.round(avgSpeedKmh)} KM/H`;

        const spec = safeRacer.spec || VEHICLE_CATALOG[0];
        const carNum = String(spec.rosterIndex || 1).padStart(2, '0');
        const drivetrain = spec.drivetrainShort || (spec.drivetrain ? spec.drivetrain.split('_')[0] : '4WD');
        if (this.els['finish-car-pill']) {
            const inner = this.els['finish-car-pill'].firstElementChild;
            const label = `[${carNum}] ${spec.shortName || spec.name} · ${drivetrain}`;
            if (inner) inner.textContent = label;
            else this.els['finish-car-pill'].textContent = label;
        }

        const submitBar = this.els['finish-submit-bar'];
        const submitBtn = this.els['btn-submit-score'];
        const finishInput = this.els['finish-driver-input'];
        const rankEl = this.els['stat-lb-rank'];

        this._currentRaceRivals = createCurrentRaceMockupRivals(laps, spec.id);

        if (playerRacer && playerRacer.finished) {
            const bestSec = bestLapSec !== null ? bestLapSec : (finalTime / Math.max(1, laps));
            const totalTimeMs = Math.round(finalTime * 1000);
            const bestLapMs = Math.max(1, Math.min(totalTimeMs, Math.round(bestSec * 1000)));
            this._pendingFinishRun = {
                carId: spec.id,
                carRosterIndex: spec.rosterIndex,
                carName: spec.name,
                carShortName: spec.shortName || spec.name,
                carBadge: spec.badge || 'RALLY',
                drivetrain,
                colorHex: spec.colorHex || '#ff4d00',
                laps,
                totalTimeMs,
                bestLapMs,
                totalTimeSec: totalTimeMs / 1000,
                bestLapSec: bestLapMs / 1000,
                topSpeedKmh: Math.min(500, Math.max(0, Math.round(playerRacer.maxSpeedReached || 0))),
                avgSpeedKmh: Math.max(0, Math.round(avgSpeedKmh)),
                rankInRace: this._lastPlayerRank || 1,
                mathCorrect,
                mathTotal: totalQ
            };
            this._submittedCurrentRun = false;
            this._submittedEntryId = null;

            if (submitBar) {
                submitBar.classList.remove('hidden');
                submitBar.classList.add('flex');
            }
            if (finishInput) {
                finishInput.disabled = false;
                finishInput.value = leaderboardStore.getDriverTag();
            }
            if (submitBtn) {
                submitBtn.disabled = false;
                const inner = submitBtn.firstElementChild;
                if (inner) inner.innerHTML = `${ICONS.trophy}<span>SUBMIT SCORE TO GLOBAL LEADERBOARD</span>`;
            }
            if (rankEl) {
                rankEl.classList.remove('text-rose-400', 'text-[#00e5ff]', 'text-emerald-400');
                rankEl.classList.add('text-[#ffb300]');
                rankEl.textContent = 'READY TO SUBMIT';
            }
        } else {
            this._pendingFinishRun = null;
            this._submittedCurrentRun = false;
            this._submittedEntryId = null;
            if (submitBar) {
                submitBar.classList.add('hidden');
                submitBar.classList.remove('flex');
            }
            if (submitBtn) {
                submitBtn.disabled = true;
                const inner = submitBtn.firstElementChild;
                if (inner) inner.innerHTML = `${ICONS.trophy}<span>DNF · UNRANKED</span>`;
            }
            if (rankEl) {
                rankEl.classList.remove('text-[#00e5ff]', 'text-[#ffb300]', 'text-emerald-400');
                rankEl.classList.add('text-rose-400');
                rankEl.textContent = 'DNF · NOT RANKED';
            }
        }

        this.renderFinishLeaderboard();
    }

    _handleSubmitFinishScore() {
        if (!this._pendingFinishRun || this._submittedCurrentRun) return;

        const finishInput = this.els['finish-driver-input'];
        const submitBtn = this.els['btn-submit-score'];
        const rankEl = this.els['stat-lb-rank'];

        const rawName = finishInput ? finishInput.value : leaderboardStore.getDriverTag();
        const cleanedPreview = sanitizeDriverTag(rawName, '');
        if (!cleanedPreview) {
            if (finishInput) finishInput.focus();
            if (rankEl) {
                rankEl.classList.remove('text-[#00e5ff]', 'text-[#ffb300]', 'text-emerald-400');
                rankEl.classList.add('text-rose-400');
                rankEl.textContent = 'ENTER DRIVER NAME (1-20 CHARS)';
            }
            return;
        }

        const committedTag = leaderboardStore.setDriverTag(cleanedPreview, true);
        if (finishInput) finishInput.value = committedTag;
        this._syncDriverInputs(committedTag, 'finish-driver-input');

        if (submitBtn) {
            submitBtn.disabled = true;
            const inner = submitBtn.firstElementChild;
            if (inner) inner.innerHTML = `${ICONS.trophy}<span>SAVING...</span>`;
        }
        if (rankEl) {
            rankEl.classList.remove('text-rose-400', 'text-[#ffb300]');
            rankEl.classList.add('text-[#00e5ff]');
            rankEl.textContent = 'SUBMITTING TO GLOBAL...';
        }

        const recorded = leaderboardStore.recordRun({
            ...this._pendingFinishRun,
            driverName: committedTag,
            driverTag: committedTag
        });

        if (!recorded || recorded.error || !recorded.entry) {
            if (submitBtn) {
                submitBtn.disabled = false;
                const inner = submitBtn.firstElementChild;
                if (inner) inner.innerHTML = `${ICONS.trophy}<span>SUBMIT SCORE TO GLOBAL LEADERBOARD</span>`;
            }
            if (rankEl) {
                rankEl.classList.remove('text-[#00e5ff]', 'text-[#ffb300]');
                rankEl.classList.add('text-rose-400');
                rankEl.textContent = (recorded && recorded.error) ? recorded.error.toUpperCase() : 'INVALID SCORE';
            }
            return;
        }

        this._submittedCurrentRun = true;
        this._submittedEntryId = recorded.entry.id;
        if (finishInput) finishInput.disabled = true;
        if (submitBtn) {
            const inner = submitBtn.firstElementChild;
            if (inner) inner.innerHTML = `${ICONS.trophy}<span>SAVED ✓</span>`;
        }

        const laps = this._pendingFinishRun.laps;
        if (rankEl) {
            rankEl.classList.remove('text-rose-400', 'text-[#ffb300]');
            rankEl.classList.add('text-[#00e5ff]');
            rankEl.textContent = recorded.overallRank
                ? `GLOBAL RANK #${recorded.overallRank} · SAVED`
                : 'SAVED LOCALLY';
        }

        this.renderLeaderboard();
        this.renderFinishLeaderboard();

        const runId = recorded.entry.id;
        if (recorded.cloudPromise && typeof recorded.cloudPromise.then === 'function') {
            recorded.cloudPromise.then(res => {
                if (!this._submittedCurrentRun || this._submittedEntryId !== runId) return;
                const updatedList = leaderboardStore.getSortedEntries('all');
                const idx = updatedList.findIndex(e => e.id === runId || (recorded.entry.firestoreId && e.firestoreId === recorded.entry.firestoreId));
                const globalLabel = idx >= 0
                    ? `GLOBAL RANK #${idx + 1}`
                    : `GLOBAL RANK #${recorded.overallRank || 1}`;
                if (submitBtn) {
                    const inner = submitBtn.firstElementChild;
                    if (inner) inner.innerHTML = `${ICONS.trophy}<span>${res && res.ok ? 'SUBMITTED TO GLOBAL ✓' : 'SAVED LOCALLY ✓'}</span>`;
                }
                if (rankEl) {
                    rankEl.classList.remove('text-rose-400', 'text-[#ffb300]');
                    rankEl.classList.add(res && res.ok ? 'text-emerald-400' : 'text-[#00e5ff]');
                    rankEl.textContent = res && res.ok
                        ? `${globalLabel} · CLOUD SYNCED`
                        : `${globalLabel} · SAVED LOCALLY (OFFLINE)`;
                }
            }).catch(() => {});
        }
    }

    renderFinishLeaderboard() {
        const listEl = this.els['finish-leaderboard-list'];
        const lapBadgeEl = this.els['finish-lb-lap-badge'];
        if (!listEl) return;

        const laps = this._pendingFinishRun ? this._pendingFinishRun.laps : (this._lastTotalLaps || 3);
        if (lapBadgeEl) lapBadgeEl.textContent = `${laps}L RACE`;

        // Current-race-only participants: 7 mockup AI rivals + the player (zero Firestore / past runs!)
        if (!this._currentRaceRivals || this._currentRaceRivals.length === 0) {
            const specId = this._pendingFinishRun ? this._pendingFinishRun.carId : null;
            this._currentRaceRivals = createCurrentRaceMockupRivals(laps, specId);
        }

        const rows = this._currentRaceRivals.map(r => ({ ...r, isYou: false, isAIPace: true }));

        if (this._pendingFinishRun) {
            const typedTag = this.els['finish-driver-input']
                ? sanitizeDriverTag(this.els['finish-driver-input'].value, leaderboardStore.getDriverTag())
                : leaderboardStore.getDriverTag();
            rows.push({
                ...this._pendingFinishRun,
                id: 'current_race_player',
                driverTag: typedTag,
                isYou: true,
                isAIPace: false
            });
        }

        rows.sort((a, b) => {
            if (a.totalTimeMs !== b.totalTimeMs) return a.totalTimeMs - b.totalTimeMs;
            return (a.bestLapMs || 0) - (b.bestLapMs || 0);
        });

        const playerIdx = rows.findIndex(r => r.isYou);
        if (playerIdx >= 0 && this.els['finish-rank-title']) {
            this.els['finish-rank-title'].textContent = `${ordinalRank(playerIdx + 1)}!`;
        }

        const frag = document.createDocumentFragment();
        rows.forEach((row, idx) => {
            const rank = idx + 1;
            const rankClass = rank === 1 ? 'lb-rank-1' : (rank === 2 ? 'lb-rank-2' : (rank === 3 ? 'lb-rank-3' : 'lb-rank-n'));
            const carNum = String(row.carRosterIndex || 1).padStart(2, '0');
            const rowClass = row.isYou ? 'finish-lb-row-you' : 'finish-lb-row-ai';

            let badgeHtml = '';
            if (row.isYou) {
                badgeHtml = '<span class="badge-you shrink-0">YOU</span>';
            } else if (row.isAIPace) {
                badgeHtml = '<span class="badge-ai-pace shrink-0">AI</span>';
            }

            const el = document.createElement('div');
            el.className = `finish-lb-grid ${rowClass} px-2 py-1.5 text-[10px]`;
            el.innerHTML = `
                <div class="flex items-center">
                    <span class="lb-rank-badge ${rankClass} px-1.5 py-0.5 text-[9px] leading-none">
                        <span class="a8-unskew inline-block">#${rank}</span>
                    </span>
                </div>
                <div class="flex items-center gap-1 min-w-0">
                    <span class="font-mono-tech font-extrabold ${row.isYou ? 'text-[#ffd54f]' : 'text-slate-200'} truncate">${escapeUIHtml(row.driverTag)}</span>
                    ${badgeHtml}
                </div>
                <div class="hidden sm:flex items-center gap-1 min-w-0">
                    <span class="w-2 h-1.5 a8-skew inline-block shrink-0 border border-white/20" style="background:${escapeUIHtml(row.colorHex || '#8b9bb4')};"></span>
                    <span class="font-mono-tech text-[9px] font-extrabold text-[#ff4d00] shrink-0">[${carNum}]</span>
                    <span class="font-display text-[9px] font-bold text-slate-200 truncate uppercase">${escapeUIHtml(row.carShortName || row.carName)}</span>
                    <span class="font-mono-tech text-[8px] text-[#8b9bb4] shrink-0">· ${escapeUIHtml(row.drivetrain)}</span>
                </div>
                <div class="text-right font-mono-tech font-extrabold ${row.isYou ? 'text-[#ffb300]' : 'text-[#00e5ff]'}">${formatTime(row.totalTimeSec)}</div>
                <div class="text-right font-mono-tech font-bold text-slate-200">${formatTime(row.bestLapSec)}</div>
                <div class="text-right font-mono-tech text-[9px] text-slate-300 hidden sm:block">${row.topSpeedKmh} <span class="text-[#8b9bb4] text-[8px]">KM/H</span></div>
            `;
            frag.appendChild(el);
        });

        listEl.innerHTML = '';
        listEl.appendChild(frag);
    }

    updateHUD({ playerRacer, racers, track, totalLaps, raceTime, playerRank }) {
        if (!playerRacer) return;
        const e = this.els;

        this._lastTotalLaps = Math.max(1, Number(totalLaps) || this._lastTotalLaps || 3);
        if (track && Number.isFinite(track.length) && track.length > 0) {
            this._lastTrackLength = track.length;
        }
        this._lastPlayerRank = Math.max(1, Number(playerRank) || 1);

        if (e['hud-pos']) e['hud-pos'].textContent = ordinalShort(this._lastPlayerRank);
        if (e['hud-total-racers'] && racers && racers.length) {
            e['hud-total-racers'].textContent = `/${racers.length}`;
        }
        if (e['hud-lap']) {
            const curLap = Math.max(1, Math.min(playerRacer.currentLap || 1, this._lastTotalLaps));
            e['hud-lap'].textContent = `LAP ${curLap}/${this._lastTotalLaps}`;
        }
        if (e['hud-time']) e['hud-time'].textContent = formatTime(raceTime);
        if (e['hud-surface'] && playerRacer.currentSurface) e['hud-surface'].textContent = playerRacer.currentSurface.label;
        if (e['surface-dot'] && playerRacer.currentSurface) e['surface-dot'].style.backgroundColor = playerRacer.currentSurface.dot;

        const totalMath = playerRacer.mathCorrect + playerRacer.mathWrong;
        if (e['hud-math-score']) e['hud-math-score'].textContent = `${playerRacer.mathCorrect}/${totalMath}`;

        const isReversing = playerRacer.speed < -0.5;
        const kmh = Math.round(Math.abs(playerRacer.speed) * 3.6);
        if (e['hud-speed']) e['hud-speed'].textContent = kmh;

        const topKmh = playerRacer.spec.topSpeedKmh;
        if (e['hud-gear']) {
            if (isReversing) {
                e['hud-gear'].textContent = 'R';
            } else if (playerRacer.spec.isEV) {
                e['hud-gear'].textContent = 'EV';
            } else if (playerRacer.spec.isHybrid) {
                e['hud-gear'].textContent = kmh > 90 ? 'HYB' : 'EV';
            } else {
                const maxG = playerRacer.spec.gearCount || 6;
                const gIdx = Math.min(maxG, Math.max(1, Math.floor((kmh / (topKmh * 1.02)) * maxG) + 1));
                const gPrefix = playerRacer.spec.transmission && playerRacer.spec.transmission.includes('CVT') ? 'D' : 'G';
                e['hud-gear'].textContent = `${gPrefix}${gIdx}`;
            }
        }

        const boostPct = Math.round(playerRacer.boostLevel * 100);
        if (e['hud-boost-tag']) {
            e['hud-boost-tag'].textContent = playerRacer.spec.isEV
                ? 'E-DRV'
                : (playerRacer.spec.isHybrid ? 'E-TRQ' : (playerRacer.spec.isTurbo ? 'TURBO' : 'VVT'));
        }
        if (e['hud-boost-val']) e['hud-boost-val'].textContent = `${boostPct}%`;
        this._setBarFill(e['hud-boost-bar'], boostPct, playerRacer.spec.isEV ? 'a8-fill-cyan' : 'a8-fill-orange');

        const hp = Math.round(playerRacer.health);
        this._setBarFill(e['health-fill'], hp, hp <= 30 ? 'a8-fill-danger' : 'a8-fill-green');
        if (e['health-pct']) e['health-pct'].textContent = `${hp}%`;

        const fuelPct = Math.round(playerRacer.fuel);
        if (e['fuel-pct']) e['fuel-pct'].textContent = `${fuelPct}%`;
        if (e['fuel-fill'] && e['fuel-label'] && e['fuel-row']) {
            if (fuelPct > 22) {
                this._setBarFill(e['fuel-fill'], fuelPct, 'a8-fill-amber');
                e['fuel-label'].textContent = 'FUEL';
                e['fuel-row'].classList.remove('fuel-low-pulse');
            } else {
                this._setBarFill(e['fuel-fill'], fuelPct, 'a8-fill-danger');
                e['fuel-label'].textContent = 'LOW!';
                e['fuel-row'].classList.add('fuel-low-pulse');
            }
        }

        const pct = Math.round(playerRacer.nitro);
        if (e['nitro-pct']) e['nitro-pct'].textContent = `${pct}%`;

        if (e['nitro-label'] && e['nitro-fill'] && e['bars-panel'] && e['shockwave-vignette']) {
            if (playerRacer.nitroState === 2) {
                e['nitro-label'].textContent = 'SHOCKWAVE';
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-shockwave');
                e['bars-panel'].classList.add('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '1';
            } else if (pct >= 98) {
                e['nitro-label'].textContent = 'SHOCKWAVE READY';
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-shockwave');
                e['bars-panel'].classList.add('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            } else if (playerRacer.nitroState === 1) {
                e['nitro-label'].textContent = 'NITRO';
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-orange');
                e['bars-panel'].classList.remove('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            } else {
                e['nitro-label'].textContent = 'NITRO';
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-cyan');
                e['bars-panel'].classList.remove('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            }
        }

        const boostBtn = e['touch-boost'];
        const boostBar = e['touch-boost-bar'];
        const boostSub = e['touch-boost-sub'];
        if (boostBar) {
            boostBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
        }
        if (boostBtn) {
            boostBtn.classList.toggle('is-depleted', playerRacer.nitroState === 0 && pct < 12);
            boostBtn.classList.toggle('is-boosting', playerRacer.nitroState === 1);
            boostBtn.classList.toggle('is-shockwave', playerRacer.nitroState === 2);
            boostBtn.classList.toggle('is-shockwave-ready', playerRacer.nitroState === 0 && pct >= 98);
        }
        if (boostSub) {
            if (playerRacer.nitroState === 2) boostSub.textContent = 'SHOCKWAVE';
            else if (playerRacer.nitroState === 1) boostSub.textContent = 'BOOSTING';
            else if (pct >= 98) boostSub.textContent = 'READY';
            else boostSub.textContent = `${pct}%`;
        }

        this.drawMinimap(track, racers);
    }

    drawMinimap(track, racers) {
        const minimapCanvas = this.els['minimap-canvas'];
        const minimapCtx = this.minimapCtx;
        if (!minimapCanvas || !minimapCtx) return;

        const w = minimapCanvas.width;
        const h = minimapCanvas.height;
        minimapCtx.fillStyle = '#0b0e14';
        minimapCtx.fillRect(0, 0, w, h);

        minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        minimapCtx.lineWidth = 1;
        minimapCtx.beginPath();
        minimapCtx.moveTo(w * 0.5, 0); minimapCtx.lineTo(w * 0.5, h);
        minimapCtx.moveTo(0, h * 0.5); minimapCtx.lineTo(w, h * 0.5);
        minimapCtx.stroke();

        const pad = 12;
        const spanX = Math.max(1, track.maxX - track.minX);
        const spanZ = Math.max(1, track.maxZ - track.minZ);
        const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
        const offX = (w - spanX * scale) * 0.5;
        const offZ = (h - spanZ * scale) * 0.5;
        const mapX = x => offX + (x - track.minX) * scale;
        const mapZ = z => offZ + (z - track.minZ) * scale;

        minimapCtx.lineWidth = 3.5;
        minimapCtx.lineCap = 'round';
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
            const px = mapX(pos.x);
            const pz = mapZ(pos.z);
            minimapCtx.beginPath();
            minimapCtx.arc(px, pz, r.isPlayer ? 4.2 : 2.6, 0, Math.PI * 2);
            minimapCtx.fillStyle = r.isPlayer ? '#ff4d00' : '#00e5ff';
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
