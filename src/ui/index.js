import { TRACK_SAMPLES, VEHICLE_CATALOG } from '../data/catalog.js';
import { SABAH_STAGES, WEATHER_PRESETS, getStageById, getWeatherById } from '../data/stages.js';
import {
    GATE_PACKS,
    normalizeGatePackId,
    CUSTOM_PACK_ID,
    CUSTOM_PACK_MAX_ITEMS,
    CUSTOM_PACK_getSampleStarter,
    CUSTOM_PACK_parseLines,
    CUSTOM_PACK_formatToLines,
    CUSTOM_PACK_exportJson,
    CUSTOM_PACK_parseImportJson,
    CUSTOM_PACK_getLocalPack,
    CUSTOM_PACK_saveLocalPack,
    CUSTOM_PACK_clearLocalPack,
    CUSTOM_PACK_getActivePackSummary
} from '../data/gatePacks.js';
import { generateSmartBotLineup } from '../data/matchmaker.js';
import { ICONS, getUITemplate, getCarCardThumbSvg, uiHexToRgba, changelogRenderReleasesHtml } from './templates.js';
import { leaderboardStore, createCurrentRaceMockupRivals, sanitizeDriverTag } from './leaderboard.js';
import { LOBBY_MUSIC_loadPrefs, LOBBY_MUSIC_savePrefs } from '../audio/lobbyMusic.js';
import { EXTREME_GFX_QUALITY_ORDER, EXTREME_GFX_normalizeQuality } from '../world/extremeGraphics.js';

const SETTINGS_STORAGE_KEY = 'borneotrek_settings_v1';
const OPPONENT_RIVAL_TAGS = Object.freeze([
    'KINABALU_ACE',
    'BORNEO_DUST',
    'TAWAU_TURBO',
    'CROCKER_4X4',
    'KUNDASANG_RS'
]);
const DEFAULT_SETTINGS = Object.freeze({
    soundEnabled: true,
    engineVolume: 1.0,
    envVolume: 1.0,
    lobbyMusicEnabled: true,
    lobbyMusicVolume: 0.65,
    autoGas: true,
    quality: 'medium',
    shadows: true,
    showFps: false
});
const UI_DRAFT_LOCK_TIMES_MS = Object.freeze([450, 675, 900, 1125, 1350]);
const UI3_SPEED_ARC_LEN = 220;
const MINIMAP_SPLINE_SAMPLES = 120;
const MINIMAP_SPLIT_FLASH_MS = 2200;

function MINIMAP_formatSplitDelta(deltaSec) {
    const num = Number(deltaSec);
    if (!Number.isFinite(num)) return '+0.00s';
    const sign = num <= 0 ? '-' : '+';
    return `${sign}${Math.abs(num).toFixed(2)}s`;
}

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

function uiFormatRoomCode(code) {
    const digits = String(code || '').replace(/\D/g, '').slice(0, 6);
    if (digits.length <= 3) return digits || '000 000';
    return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}

function uiGetStageShortLabel(stageId) {
    if (typeof getStageById === 'function') {
        const st = getStageById(stageId);
        if (st && (st.shortName || st.name)) return st.shortName || st.name;
    }
    const found = Array.isArray(SABAH_STAGES) ? SABAH_STAGES.find(s => s.id === stageId) : null;
    if (found) return found.shortName || found.name;
    if (stageId === 'kundasang_hillclimb') return 'KUNDASANG';
    if (stageId === 'tongod_mud_trail') return 'TONGOD MUD';
    if (stageId === 'offroad_forest') return 'OFF ROAD';
    return 'BORNEO LOOP';
}

function uiGetWeatherShortLabel(weatherId) {
    if (typeof getWeatherById === 'function') {
        const w = getWeatherById(weatherId);
        if (w && (w.shortName || w.name)) return w.shortName || w.name;
    }
    const found = Array.isArray(WEATHER_PRESETS) ? WEATHER_PRESETS.find(w => w.id === weatherId) : null;
    if (found) return found.shortName || found.name;
    if (weatherId === 'morning_mist') return 'MIST';
    if (weatherId === 'tropical_rain') return 'RAIN';
    return 'DUSK';
}

function uiGetGatePackShortLabel(packId) {
    const cleanId = normalizeGatePackId(packId);
    const found = Array.isArray(GATE_PACKS) ? GATE_PACKS.find(g => g.id === cleanId) : null;
    if (found) return found.shortLabel || found.label;
    if (cleanId === 'math_senior') return 'MATH SR';
    if (cleanId === 'english_grammar') return 'ENGLISH';
    if (cleanId === 'science_y6') return 'SAINS';
    if (cleanId === 'custom_teacher') return 'CUSTOM';
    return 'MATH JR';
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
        this._finishActiveStandings = null;
        this._submittedCurrentRun = false;
        this._submittedEntryId = null;

        this._leaderboardLapFilter = 'all';
        this._leaderboardStageFilter = 'all';
        this._leaderboardOpen = false;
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
        this._hintsFadeTimer = null;
        this._bannerTimers = new Set();
        this._clearTouchHoldCallbacks = [];
        this._settings = { ...DEFAULT_SETTINGS };
        this._settingsOpen = false;
        this._raceSettingOpen = false;
        this._changelogOpen = false;
        this._customPackOpen = false;
        this._cupModeLaunch = false;
        this._serviceParkOpen = false;
        this._cupPodiumOpen = false;
        this._changelogFilter = 'all';
        this._selectedCarIndex = 0;

        this._selectedStageId = 'borneo_classic';
        this._selectedWeatherId = 'dusk';
        this._selectedGatePackId = 'math_junior';
        this._currentStageId = 'borneo_classic';

        this._opponentLineupOpen = false;
        this._opponentSlots = ['auto', 'auto', 'auto', 'auto', 'auto'];
        this._opponentAutoPreviewIndices = [];
        this._draftTimers = [];
        this._draftEntries = [];
        this._draftLocked = [false, false, false, false, false];
        this._draftSpinStep = 0;

        this._spectatorMode = false;
        this._multiplayerActive = false;
        this._spectatorCamMode = 'auto';
        this._spectatorTargetSlot = 0;
        this._mpLobbyOpen = false;
        this._mpSpectatorHost = false;
        this._mpRoomCode = '';
        this._mpCopyTimer = null;
        this._finishIsSpectator = false;
        this._finishIsMultiplayer = false;
        this._finishCanRematch = false;
        this._missedGatesExpanded = false;
        this._splitDeltaTimer = null;
        this._ghostMode = 'pb';
        this._ghostStatusText = 'No personal best yet';
        this._ghostHasTeacher = false;
        this._ghostCanExport = false;
        this._finishExportTimer = null;
        this._extremeWarningPending = false;
        this._extremeLowFpsHintVisible = false;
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
        ['driver-tag-input', 'opp-driver-input', 'mp-driver-input', 'finish-driver-input'].forEach(id => {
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
            'hud-surface', 'surface-dot', 'hud-math-score', 'hud-gate-streak',
            'hud-split-delta', 'hud-split-label', 'hud-split-val',
            'hud-shockwave-banner', 'hud-shockwave-label', 'hud-shockwave-timer', 'hud-shockwave-fill',
            'minimap-panel', 'hud-speed', 'hud-gear', 'hud-rpm-arc',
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
            'toggle-music-garage', 'garage-music-icon',
            'btn-fullscreen-garage', 'garage-fs-icon', 'btn-fullscreen-hud', 'hud-fs-icon',
            'btn-recover-hud', 'cam-mode-badge',
            'toggle-auto', 'hud-auto-btn', 'auto-label', 'hud-auto-label',
            'laps-label', 'finish-subtitle', 'finish-rank-title',
            'finish-car-pill', 'finish-leaderboard-section',
            'finish-lb-lap-badge', 'finish-standings-note', 'finish-leaderboard-list', 'finish-submit-bar',
            'finish-driver-input', 'btn-submit-score', 'btn-mp-rematch', 'btn-restart-finish', 'btn-garage-finish',
            'finish-missed-gates-section', 'btn-toggle-missed-gates', 'missed-gates-label', 'missed-gates-chevron', 'finish-missed-gates-body',
            'stat-math', 'stat-fuel', 'stat-time', 'stat-speed',
            'stat-best-lap', 'stat-avg-speed', 'stat-lb-rank',
            'cat-count-all', 'cat-count-ute', 'cat-count-suv', 'cat-count-car',
            'toggle-leaderboard', 'leaderboard-panel', 'btn-close-leaderboard',
            'btn-refresh-leaderboard', 'btn-clear-leaderboard', 'driver-tag-input',
            'lb-lap-filters', 'lb-stage-filters', 'leaderboard-list', 'lb-count-badge', 'lb-sync-status',
            'btn-open-race-setting', 'rs-summary-stage', 'rs-summary-weather', 'rs-summary-laps', 'rs-summary-gatepack', 'rs-summary-ghost',
            'race-setting-overlay', 'race-setting-modal-card', 'btn-close-race-setting', 'btn-race-setting-done',
            'race-stage-grid', 'race-weather-grid', 'race-laps-grid', 'race-gatepack-grid',
            'ghost-status-note', 'ghost-mode-group', 'btn-ghost-mode-teacher',
            'btn-ghost-export', 'btn-ghost-import-toggle', 'ghost-io-bar', 'ghost-code-input',
            'btn-ghost-import-apply', 'btn-ghost-copy', 'ghost-io-feedback',
            'finish-scholar-badge', 'btn-finish-export-ghost', 'finish-export-ghost-label',
            'btn-open-multiplayer',
            'btn-touch-toggle', 'touch-steer-zones', 'touch-zone-left', 'touch-zone-right',
            'hud-speed-cluster', 'desktop-key-hints', 'touch-brake',
            'touch-boost', 'touch-boost-bar', 'touch-boost-sub',
            'rotate-overlay', 'btn-lock-landscape',
            'btn-settings-garage', 'btn-settings-hud', 'btn-settings-pause', 'hud-fps-badge', 'hud-extreme-stepdown',
            'extreme-gfx-warning', 'extreme-gfx-warning-strip', 'extreme-gfx-warning-text',
            'btn-extreme-gfx-cancel', 'btn-extreme-gfx-confirm',
            'settings-overlay', 'settings-modal-card', 'btn-close-settings',
            'setting-master-mute', 'setting-engine-vol', 'setting-engine-vol-val',
            'setting-env-vol', 'setting-env-vol-val',
            'setting-lobby-music', 'setting-music-vol', 'setting-music-vol-val',
            'setting-shadows', 'setting-show-fps', 'setting-auto-gas',
            'opponent-overlay', 'opponent-modal-card', 'opp-driver-input', 'opp-gate-packs',
            'opp-player-pill', 'opponent-rows',
            'btn-opponents-back', 'btn-opponents-random', 'btn-opponents-start',
            'multiplayer-overlay', 'multiplayer-modal-card', 'btn-mp-close',
            'mp-driver-input', 'mp-your-car-pill', 'mp-error-banner',
            'mp-setup-view', 'mp-room-view', 'mp-spectator-toggle', 'mp-spectator-state',
            'mp-create-stage', 'mp-create-weather', 'mp-create-gatepack', 'mp-create-laps', 'mp-create-aicount',
            'btn-mp-create', 'mp-join-code-input', 'btn-mp-join',
            'mp-room-code-display', 'btn-mp-copy-code', 'mp-copy-label', 'mp-room-meta',
            'mp-roster-grid', 'btn-mp-leave', 'btn-mp-ready', 'btn-mp-start', 'mp-wait-host-note',
            'spectator-hud', 'spec-stage-label', 'spec-lap-time', 'spec-standings-tower',
            'spec-room-badge', 'spec-room-code', 'spec-cam-bar',
            'app-version-badge', 'changelog-overlay', 'changelog-modal-card',
            'btn-close-changelog', 'changelog-tabs', 'changelog-body',
            'btn-start-sabah-cup', 'hud-cup-badge',
            'opp-modal-title', 'opp-cup-badge',
            'rs-custom-pack-status', 'btn-open-custom-pack-rs',
            'btn-open-custom-pack-mp', 'mp-custom-pack-badge',
            'custom-pack-overlay', 'custom-pack-modal-card', 'custom-pack-count-badge',
            'btn-close-custom-pack', 'custom-pack-title-input', 'custom-pack-lines-input',
            'btn-custom-pack-sample', 'btn-custom-pack-export', 'btn-custom-pack-import-toggle',
            'btn-custom-pack-file', 'custom-pack-file-input', 'btn-custom-pack-clear',
            'custom-pack-json-bar', 'custom-pack-json-input', 'btn-custom-pack-json-apply',
            'btn-custom-pack-json-copy', 'custom-pack-feedback',
            'btn-custom-pack-cancel', 'btn-custom-pack-save',
            'service-park-overlay', 'service-park-modal-card', 'sp-scholar-bonus',
            'sp-stage-subtitle', 'sp-credits-badge', 'sp-standings-list',
            'sp-hull-pct', 'sp-hull-bar', 'sp-gate-note',
            'btn-cup-repair-step', 'btn-cup-repair-max', 'sp-next-stage-label',
            'btn-cup-next-stage', 'btn-cup-abandon',
            'cup-podium-overlay', 'cup-podium-modal-card', 'cup-podium-headline',
            'cup-podium-pts-pill', 'cup-podium-top3', 'cup-podium-standings',
            'btn-cup-replay', 'btn-cup-garage'
        ];
        ids.forEach(id => {
            this.els[id] = document.getElementById(id);
        });

        this._loadSettings();

        if (this.els['minimap-canvas']) {
            this.minimapCtx = this.els['minimap-canvas'].getContext('2d');
        }

        const counts = { all: VEHICLE_CATALOG.length, ute: 0, suv: 0, car: 0 };
        VEHICLE_CATALOG.forEach(v => {
            if (counts[v.cat] !== undefined) counts[v.cat]++;
        });
        if (this.els['cat-count-all']) this.els['cat-count-all'].textContent = String(counts.all);
        if (this.els['cat-count-ute']) this.els['cat-count-ute'].textContent = String(counts.ute);
        if (this.els['cat-count-suv']) this.els['cat-count-suv'].textContent = String(counts.suv);
        if (this.els['cat-count-car']) this.els['cat-count-car'].textContent = String(counts.car);

        this._leaderboardOpen = false;
        this._touchControlsVisible = this._detectTouchDevice();
        this._syncDriverInputs(leaderboardStore.getDriverTag());
        this._recomputeAutoOpponentPreviews();

        this._bindEvents();
        this._bindGlobalListeners();
        this._syncSettingsUI();
        this._applyLeaderboardOpenState();
        this._applyTouchControlsVisibility();
        this.setStageSelection(this._selectedStageId);
        this.setWeatherSelection(this._selectedWeatherId);
        this.setGatePackSelection(this._selectedGatePackId);
        this._refreshCustomPackStatusBadges();
        this.setSpectatorMode(false);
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
                    } catch (_) {}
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
            if (e.code === 'Escape' && !e.repeat) {
                if (this._extremeWarningPending) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.cancelExtremeQualityWarning();
                } else if (this._customPackOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeCustomPackModal();
                } else if (this._changelogOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeChangelog();
                } else if (this._settingsOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeSettings();
                } else if (this._raceSettingOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeRaceSetting();
                } else if (this._mpLobbyOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeMultiplayerLobby();
                }
            }
        });
    }

    _resetKeyHintsFade() {
        if (this._hintsFadeTimer) {
            clearTimeout(this._hintsFadeTimer);
            this._hintsFadeTimer = null;
        }
        if (this.els['desktop-key-hints']) {
            this.els['desktop-key-hints'].classList.remove('ui3-hints-faded');
        }
    }

    _scheduleKeyHintsFade() {
        this._resetKeyHintsFade();
        const hints = this.els['desktop-key-hints'];
        if (!hints || this._touchControlsVisible || this._spectatorMode) return;
        this._hintsFadeTimer = setTimeout(() => {
            this._hintsFadeTimer = null;
            if (this.els['desktop-key-hints']) {
                this.els['desktop-key-hints'].classList.add('ui3-hints-faded');
            }
        }, 4000);
    }

    _resetTransientHudState() {
        this._resetKeyHintsFade();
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
            this.els['nitro-label'].textContent = 'Nitro';
        }
        if (this.els['fuel-row']) {
            this.els['fuel-row'].classList.remove('fuel-low-pulse');
        }
        if (this.els['fuel-label']) {
            this.els['fuel-label'].textContent = 'Fuel';
        }
        if (this.els['hud-rpm-arc']) {
            this.els['hud-rpm-arc'].style.strokeDashoffset = String(UI3_SPEED_ARC_LEN);
            this.els['hud-rpm-arc'].setAttribute('stroke', '#06b6d4');
        }
        if (this.els['hud-time']) {
            this.els['hud-time'].textContent = formatTime(0);
        }
        if (this.els['hud-math-score']) {
            this.els['hud-math-score'].textContent = '0/0';
        }
        if (this.els['hud-gate-streak']) {
            this.els['hud-gate-streak'].classList.add('hidden');
            this.els['hud-gate-streak'].textContent = '1X';
        }
        if (this._splitDeltaTimer) {
            clearTimeout(this._splitDeltaTimer);
            this._splitDeltaTimer = null;
        }
        if (this.els['hud-split-delta']) {
            this.els['hud-split-delta'].classList.add('hidden');
            this.els['hud-split-delta'].classList.remove('flex', 'is-ahead', 'is-behind');
        }
        if (this.els['hud-shockwave-banner']) {
            this.els['hud-shockwave-banner'].classList.add('hidden');
            this.els['hud-shockwave-banner'].classList.remove('flex');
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
        onClick('toggle-music-garage', () => {
            if (cb.onPrepareAudio) {
                try { cb.onPrepareAudio(); } catch (_) {}
            }
            this._settings.lobbyMusicEnabled = !this._settings.lobbyMusicEnabled;
            this._saveSettings();
            this._syncLobbyMusicButtons(this._settings.lobbyMusicEnabled);
            this._emitSettingsChange();
        });
        onClick('toggle-sound-garage', () => cb.onToggleSound && cb.onToggleSound());
        onClick('btn-start-race', () => this.openOpponentLineup({ cupMode: false }));
        onClick('btn-start-sabah-cup', () => this.openOpponentLineup({ cupMode: true }));
        onClick('btn-open-multiplayer', () => this.openMultiplayerLobby());

        onClick('btn-open-custom-pack-rs', () => this.openCustomPackModal());
        onClick('btn-open-custom-pack-mp', () => this.openCustomPackModal());
        onClick('btn-close-custom-pack', () => this.closeCustomPackModal());
        onClick('btn-custom-pack-cancel', () => this.closeCustomPackModal());
        const cpOverlay = this.els['custom-pack-overlay'];
        if (cpOverlay) {
            cpOverlay.addEventListener('click', e => {
                if (e.target === cpOverlay) this.closeCustomPackModal();
            });
            cpOverlay.addEventListener('pointerdown', e => e.stopPropagation());
        }
        const setCpFeedback = (msg, isError = false) => {
            const fb = this.els['custom-pack-feedback'];
            if (!fb) return;
            if (!msg) {
                fb.classList.add('hidden');
                fb.textContent = '';
                return;
            }
            fb.textContent = msg;
            fb.classList.remove('hidden', 'text-rose-400', 'text-emerald-400', 'text-[#22d3ee]');
            fb.classList.add(isError ? 'text-rose-400' : 'text-emerald-400');
        };
        const updateCpLineBadge = () => {
            const ta = this.els['custom-pack-lines-input'];
            const badge = this.els['custom-pack-count-badge'];
            if (!ta || !badge) return;
            const lines = String(ta.value || '').split(/\r?\n/).filter(l => {
                const t = l.trim();
                return t && !t.startsWith('#') && !t.startsWith('//');
            });
            badge.textContent = `${lines.length} / ${CUSTOM_PACK_MAX_ITEMS}`;
        };
        ['custom-pack-title-input', 'custom-pack-lines-input', 'custom-pack-json-input'].forEach(id => {
            const el = this.els[id];
            if (!el) return;
            el.addEventListener('keydown', e => e.stopPropagation());
            el.addEventListener('keyup', e => e.stopPropagation());
            el.addEventListener('pointerdown', e => e.stopPropagation());
        });
        if (this.els['custom-pack-lines-input']) {
            this.els['custom-pack-lines-input'].addEventListener('input', updateCpLineBadge);
        }
        onClick('btn-custom-pack-sample', () => {
            const sample = CUSTOM_PACK_getSampleStarter();
            if (this.els['custom-pack-title-input']) this.els['custom-pack-title-input'].value = sample.title;
            if (this.els['custom-pack-lines-input']) this.els['custom-pack-lines-input'].value = sample.lines;
            updateCpLineBadge();
            setCpFeedback('Loaded 8 sample questions. Edit or click Save & Use Custom Pack.', false);
        });
        onClick('btn-custom-pack-clear', () => {
            if (this.els['custom-pack-title-input']) this.els['custom-pack-title-input'].value = '';
            if (this.els['custom-pack-lines-input']) this.els['custom-pack-lines-input'].value = '';
            if (this.els['custom-pack-json-input']) this.els['custom-pack-json-input'].value = '';
            CUSTOM_PACK_clearLocalPack();
            updateCpLineBadge();
            this._refreshCustomPackStatusBadges();
            setCpFeedback('Cleared custom pack.', false);
        });
        onClick('btn-custom-pack-import-toggle', () => {
            const bar = this.els['custom-pack-json-bar'];
            if (!bar) return;
            const willOpen = bar.classList.contains('hidden');
            bar.classList.toggle('hidden', !willOpen);
            bar.classList.toggle('flex', willOpen);
            if (willOpen && this.els['custom-pack-json-input']) {
                this.els['custom-pack-json-input'].focus();
            }
        });
        onClick('btn-custom-pack-export', () => {
            const title = this.els['custom-pack-title-input'] ? this.els['custom-pack-title-input'].value : '';
            const lines = this.els['custom-pack-lines-input'] ? this.els['custom-pack-lines-input'].value : '';
            const parsed = CUSTOM_PACK_parseLines(title, lines);
            let packToExport = parsed.ok ? parsed.pack : CUSTOM_PACK_getLocalPack();
            if (!packToExport) {
                setCpFeedback(parsed.error || 'Enter 6–30 valid questions first to export JSON.', true);
                return;
            }
            const json = CUSTOM_PACK_exportJson(packToExport);
            const bar = this.els['custom-pack-json-bar'];
            if (bar) {
                bar.classList.remove('hidden');
                bar.classList.add('flex');
            }
            if (this.els['custom-pack-json-input']) {
                this.els['custom-pack-json-input'].value = json;
                this.els['custom-pack-json-input'].select();
            }
            setCpFeedback(`Exported ${packToExport.items.length} questions as JSON (${json.length} bytes). Click Copy to share.`, false);
        });
        onClick('btn-custom-pack-json-copy', () => {
            const inp = this.els['custom-pack-json-input'];
            const txt = inp ? String(inp.value || '').trim() : '';
            if (!txt) {
                setCpFeedback('Nothing to copy yet. Export JSON first.', true);
                return;
            }
            if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(txt).then(() => setCpFeedback('JSON copied to clipboard!', false)).catch(() => {
                    this._fallbackCopyText(txt);
                    setCpFeedback('JSON copied!', false);
                });
            } else {
                this._fallbackCopyText(txt);
                setCpFeedback('JSON copied!', false);
            }
        });
        const applyImportedCustomJson = rawJson => {
            const res = CUSTOM_PACK_parseImportJson(rawJson);
            if (!res.ok) {
                setCpFeedback(res.error || 'Invalid custom pack JSON.', true);
                return;
            }
            if (this.els['custom-pack-title-input']) this.els['custom-pack-title-input'].value = res.pack.title;
            if (this.els['custom-pack-lines-input']) this.els['custom-pack-lines-input'].value = CUSTOM_PACK_formatToLines(res.pack);
            updateCpLineBadge();
            setCpFeedback(`Imported "${res.pack.title}" (${res.pack.items.length} questions). Click Save & Use Custom Pack.`, false);
        };
        onClick('btn-custom-pack-json-apply', () => {
            const inp = this.els['custom-pack-json-input'];
            applyImportedCustomJson(inp ? inp.value : '');
        });
        onClick('btn-custom-pack-file', () => {
            if (this.els['custom-pack-file-input']) {
                this.els['custom-pack-file-input'].value = '';
                this.els['custom-pack-file-input'].click();
            }
        });
        if (this.els['custom-pack-file-input']) {
            this.els['custom-pack-file-input'].addEventListener('change', e => {
                const file = e.target && e.target.files ? e.target.files[0] : null;
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => applyImportedCustomJson(reader.result);
                reader.onerror = () => setCpFeedback('Failed to read JSON file.', true);
                reader.readAsText(file);
            });
        }
        onClick('btn-custom-pack-save', () => {
            const title = this.els['custom-pack-title-input'] ? this.els['custom-pack-title-input'].value : '';
            const lines = this.els['custom-pack-lines-input'] ? this.els['custom-pack-lines-input'].value : '';
            const parsed = CUSTOM_PACK_parseLines(title, lines);
            if (!parsed.ok) {
                setCpFeedback(parsed.error, true);
                return;
            }
            const saved = CUSTOM_PACK_saveLocalPack(parsed.pack);
            if (!saved.ok) {
                setCpFeedback(saved.error || 'Failed to save custom pack.', true);
                return;
            }
            this._refreshCustomPackStatusBadges();
            this.setGatePackSelection(CUSTOM_PACK_ID);
            if (cb.onSelectGatePack) cb.onSelectGatePack(CUSTOM_PACK_ID);
            this.closeCustomPackModal();
        });

        onClick('btn-cup-repair-step', () => cb.onCupRepair && cb.onCupRepair('step'));
        onClick('btn-cup-repair-max', () => cb.onCupRepair && cb.onCupRepair('max'));
        onClick('btn-cup-next-stage', () => cb.onCupNextStage && cb.onCupNextStage());
        onClick('btn-cup-abandon', () => cb.onReturnGarage && cb.onReturnGarage());
        onClick('btn-cup-replay', () => cb.onReplaySabahCup && cb.onReplaySabahCup());
        onClick('btn-cup-garage', () => cb.onReturnGarage && cb.onReturnGarage());

        onClick('btn-open-race-setting', () => this.openRaceSetting());
        onClick('btn-close-race-setting', () => this.closeRaceSetting());
        onClick('btn-race-setting-done', () => this.closeRaceSetting());
        const raceSettingOverlay = this.els['race-setting-overlay'];
        if (raceSettingOverlay) {
            raceSettingOverlay.addEventListener('click', e => {
                if (e.target === raceSettingOverlay) {
                    this.closeRaceSetting();
                }
            });
            raceSettingOverlay.addEventListener('pointerdown', e => e.stopPropagation());
        }

        // Stage, Weather & Laps inside RACE SETTING modal
        const stageGrid = this.els['race-stage-grid'];
        if (stageGrid) {
            stageGrid.querySelectorAll('[data-stage-id]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const sid = btn.dataset.stageId;
                    if (!sid) return;
                    this.setStageSelection(sid);
                    if (cb.onSelectStage) cb.onSelectStage(sid);
                });
            });
        }
        const weatherGrid = this.els['race-weather-grid'];
        if (weatherGrid) {
            weatherGrid.querySelectorAll('[data-weather-id]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const wid = btn.dataset.weatherId;
                    if (!wid) return;
                    this.setWeatherSelection(wid);
                    if (cb.onSelectWeather) cb.onSelectWeather(wid);
                });
            });
        }
        const lapsGrid = this.els['race-laps-grid'];
        if (lapsGrid) {
            lapsGrid.querySelectorAll('[data-race-laps]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const laps = Math.max(1, parseInt(btn.dataset.raceLaps, 10) || 3);
                    this.setLapsLabel(laps);
                    if (cb.onSelectLaps) cb.onSelectLaps(laps);
                });
            });
        }
        const gatePackGrid = this.els['race-gatepack-grid'];
        if (gatePackGrid) {
            gatePackGrid.querySelectorAll('[data-gate-pack]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const gid = btn.dataset.gatePack;
                    if (!gid) return;
                    this.setGatePackSelection(gid);
                    if (cb.onSelectGatePack) cb.onSelectGatePack(gid);
                });
            });
        }

        // Ghost Time-Trial Controls inside RACE SETUP
        const ghostGroup = this.els['ghost-mode-group'];
        if (ghostGroup) {
            ghostGroup.querySelectorAll('[data-ghost-mode]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const mode = btn.dataset.ghostMode;
                    if (!mode) return;
                    if (cb.onGhostModeChange) cb.onGhostModeChange(mode);
                });
            });
        }
        const setGhostFeedback = (msg, isError = false) => {
            const fbEl = this.els['ghost-io-feedback'];
            if (!fbEl) return;
            if (!msg) {
                fbEl.classList.add('hidden');
                fbEl.textContent = '';
                return;
            }
            fbEl.textContent = msg;
            fbEl.classList.remove('hidden', 'text-rose-400', 'text-[#22d3ee]', 'text-emerald-400');
            fbEl.classList.add(isError ? 'text-rose-400' : 'text-emerald-400');
        };
        const openGhostIoBar = (focusInput = false) => {
            const bar = this.els['ghost-io-bar'];
            if (!bar) return;
            bar.classList.remove('hidden');
            bar.classList.add('flex');
            if (focusInput && this.els['ghost-code-input']) {
                this.els['ghost-code-input'].focus();
            }
        };
        onClick('btn-ghost-import-toggle', () => {
            const bar = this.els['ghost-io-bar'];
            if (!bar) return;
            const willOpen = bar.classList.contains('hidden');
            bar.classList.toggle('hidden', !willOpen);
            bar.classList.toggle('flex', willOpen);
            if (willOpen && this.els['ghost-code-input']) {
                this.els['ghost-code-input'].value = '';
                setGhostFeedback('Paste a teacher ghost JSON or BTG3 code and click LOAD.', false);
                this.els['ghost-code-input'].focus();
            }
        });
        onClick('btn-ghost-export', () => {
            if (!cb.onGhostExport) return;
            const res = cb.onGhostExport();
            openGhostIoBar(false);
            if (!res || !res.ok || !res.code) {
                if (this.els['ghost-code-input']) this.els['ghost-code-input'].value = '';
                setGhostFeedback((res && res.error) || 'Finish a single-player run first to export a ghost.', true);
                return;
            }
            if (this.els['ghost-code-input']) {
                this.els['ghost-code-input'].value = res.code;
                this.els['ghost-code-input'].select();
            }
            setGhostFeedback(`Exported ${res.ghost ? res.ghost.driverTag : 'GHOST'} (${res.ghost && res.ghost.samples ? res.ghost.samples.length : 0} pts). Click Copy to share.`, false);
        });
        onClick('btn-ghost-copy', () => {
            const inp = this.els['ghost-code-input'];
            const text = inp ? String(inp.value || '').trim() : '';
            if (!text) {
                setGhostFeedback('Nothing to copy yet. Export a ghost first.', true);
                return;
            }
            if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(text).then(() => {
                    setGhostFeedback('Ghost code copied to clipboard!', false);
                }).catch(() => {
                    this._fallbackCopyText(text);
                    setGhostFeedback('Ghost code copied!', false);
                });
            } else {
                this._fallbackCopyText(text);
                setGhostFeedback('Ghost code copied!', false);
            }
        });
        onClick('btn-ghost-import-apply', () => {
            const inp = this.els['ghost-code-input'];
            const raw = inp ? inp.value : '';
            if (!cb.onGhostImport) return;
            const res = cb.onGhostImport(raw);
            if (!res || !res.ok) {
                setGhostFeedback((res && res.error) || 'Invalid ghost code.', true);
                return;
            }
            setGhostFeedback(`Loaded Teacher Ghost: ${res.ghost.driverTag} (${formatTime(res.ghost.totalTimeMs / 1000)})`, false);
        });
        const ghostInput = this.els['ghost-code-input'];
        if (ghostInput) {
            ghostInput.addEventListener('keydown', e => {
                e.stopPropagation();
                if (e.code === 'Enter') {
                    e.preventDefault();
                    const applyBtn = this.els['btn-ghost-import-apply'];
                    if (applyBtn) applyBtn.click();
                }
            });
            ghostInput.addEventListener('keyup', e => e.stopPropagation());
            ghostInput.addEventListener('pointerdown', e => e.stopPropagation());
        }
        onClick('btn-finish-export-ghost', () => {
            if (!cb.onGhostExport) return;
            const res = cb.onGhostExport();
            if (!res || !res.ok || !res.code) return;
            const lbl = this.els['finish-export-ghost-label'];
            const done = () => {
                if (lbl) {
                    lbl.textContent = 'COPIED ✓';
                    if (this._finishExportTimer) clearTimeout(this._finishExportTimer);
                    this._finishExportTimer = setTimeout(() => {
                        if (lbl) lbl.textContent = 'Export Ghost';
                        this._finishExportTimer = null;
                    }, 1600);
                }
            };
            if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(res.code).then(done).catch(() => {
                    this._fallbackCopyText(res.code);
                    done();
                });
            } else {
                this._fallbackCopyText(res.code);
                done();
            }
        });

        // Gate Pack pills in Bot Draft overlay
        const gatePackPills = this.els['opp-gate-packs'];
        if (gatePackPills) {
            gatePackPills.querySelectorAll('[data-gate-pack]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const gid = btn.dataset.gatePack;
                    if (!gid) return;
                    this.setGatePackSelection(gid);
                    if (cb.onSelectGatePack) cb.onSelectGatePack(gid);
                });
            });
        }

        // Bot Draft modal controls
        onClick('btn-opponents-back', () => this.closeOpponentLineup());
        onClick('btn-opponents-random', () => this._startBotDraft());
        onClick('btn-opponents-start', () => {
            if (this.els['opp-driver-input']) {
                const committed = leaderboardStore.setDriverTag(this.els['opp-driver-input'].value, true);
                this.els['opp-driver-input'].value = committed;
                this._syncDriverInputs(committed, 'opp-driver-input');
            }
            const botEntries = this.getResolvedBotEntries();
            const isCup = Boolean(this._cupModeLaunch);
            this.closeOpponentLineup();
            if (isCup && cb.onStartSabahCup) cb.onStartSabahCup(botEntries);
            else if (cb.onStartRace) cb.onStartRace(botEntries);
        });
        const oppOverlay = this.els['opponent-overlay'];
        if (oppOverlay) {
            oppOverlay.addEventListener('click', e => {
                if (e.target === oppOverlay) {
                    this.closeOpponentLineup();
                }
            });
            oppOverlay.addEventListener('pointerdown', e => e.stopPropagation());
        }

        // Multiplayer Lobby modal controls
        onClick('btn-mp-close', () => this.closeMultiplayerLobby());
        const mpOverlay = this.els['multiplayer-overlay'];
        if (mpOverlay) {
            mpOverlay.addEventListener('click', e => {
                if (e.target === mpOverlay) {
                    this.closeMultiplayerLobby();
                }
            });
            mpOverlay.addEventListener('pointerdown', e => e.stopPropagation());
        }
        onClick('mp-spectator-toggle', () => {
            this._mpSpectatorHost = !this._mpSpectatorHost;
            this._syncMpSpectatorToggle();
        });
        const mpJoinInput = this.els['mp-join-code-input'];
        if (mpJoinInput) {
            mpJoinInput.addEventListener('keydown', e => {
                e.stopPropagation();
                if (e.code === 'Enter') {
                    e.preventDefault();
                    const joinBtn = document.getElementById('btn-mp-join');
                    if (joinBtn) joinBtn.click();
                }
            });
            mpJoinInput.addEventListener('keyup', e => e.stopPropagation());
            mpJoinInput.addEventListener('input', e => {
                const digits = String(e.target.value || '').replace(/\D/g, '').slice(0, 6);
                if (e.target.value !== digits) e.target.value = digits;
            });
        }
        onClick('btn-mp-create', () => {
            this.setMultiplayerError('');
            const driverName = sanitizeDriverTag(
                this.els['mp-driver-input'] ? this.els['mp-driver-input'].value : leaderboardStore.getDriverTag(),
                'HOST_ACE'
            );
            leaderboardStore.setDriverTag(driverName, true);
            this._syncDriverInputs(driverName);
            const stageId = this.els['mp-create-stage'] ? this.els['mp-create-stage'].value : this._selectedStageId;
            const weatherId = this.els['mp-create-weather'] ? this.els['mp-create-weather'].value : this._selectedWeatherId;
            const gatePackId = this.els['mp-create-gatepack'] ? this.els['mp-create-gatepack'].value : this._selectedGatePackId;
            const laps = this.els['mp-create-laps'] ? (parseInt(this.els['mp-create-laps'].value, 10) || this._lastTotalLaps) : this._lastTotalLaps;
            const aiCount = this.els['mp-create-aicount'] ? this.els['mp-create-aicount'].value : 'auto';
            if (cb.onCreateMpRoom) {
                cb.onCreateMpRoom({
                    driverName,
                    spectatorHost: Boolean(this._mpSpectatorHost),
                    stageId,
                    weatherId,
                    gatePackId,
                    laps,
                    aiCount
                });
            }
        });
        onClick('btn-mp-join', () => {
            this.setMultiplayerError('');
            const code = String(this.els['mp-join-code-input'] ? this.els['mp-join-code-input'].value : '').replace(/\D/g, '').slice(0, 6);
            if (!/^[0-9]{6}$/.test(code)) {
                this.setMultiplayerError('ENTER A VALID 6-DIGIT NUMERIC ROOM CODE.');
                if (this.els['mp-join-code-input']) this.els['mp-join-code-input'].focus();
                return;
            }
            const driverName = sanitizeDriverTag(
                this.els['mp-driver-input'] ? this.els['mp-driver-input'].value : leaderboardStore.getDriverTag(),
                'RACER'
            );
            leaderboardStore.setDriverTag(driverName, true);
            this._syncDriverInputs(driverName);
            if (cb.onJoinMpRoom) {
                cb.onJoinMpRoom({ code, driverName });
            }
        });
        onClick('btn-mp-copy-code', () => this._copyMpRoomCode());
        onClick('btn-mp-leave', () => cb.onLeaveMpRoom && cb.onLeaveMpRoom());
        onClick('btn-mp-ready', () => cb.onToggleMpReady && cb.onToggleMpReady());
        onClick('btn-mp-start', () => cb.onStartMpRace && cb.onStartMpRace());

        // Spectator Camera Bar & Clickable Standings Tower (delegated so 60fps updates never drop clicks)
        const specCamBar = this.els['spec-cam-bar'];
        if (specCamBar) {
            specCamBar.querySelectorAll('[data-spec-cam]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const mode = btn.dataset.specCam;
                    if (!mode) return;
                    specCamBar.querySelectorAll('[data-spec-cam]').forEach(b => b.classList.toggle('is-active', b === btn));
                    if (cb.onSpectatorCamMode) cb.onSpectatorCamMode(mode);
                });
            });
        }
        const specTower = this.els['spec-standings-tower'];
        if (specTower) {
            specTower.addEventListener('click', e => {
                const rowBtn = e.target && e.target.closest ? e.target.closest('button[data-spec-slot]') : null;
                if (!rowBtn) return;
                const slotIdx = Number(rowBtn.dataset.specSlot);
                if (Number.isFinite(slotIdx) && cb.onSpectatorSelectSlot) {
                    cb.onSpectatorSelectSlot(slotIdx);
                }
            });
        }

        // Missed Gates Accordion Toggle
        onClick('btn-toggle-missed-gates', () => {
            this._missedGatesExpanded = !this._missedGatesExpanded;
            this._syncMissedGatesAccordion();
        });

        onClick('btn-cam', () => cb.onCycleCam && cb.onCycleCam());
        onClick('btn-recover-hud', () => {
            if (cb.onRecoverTrack) cb.onRecoverTrack();
            const pauseEl = this.els['pause-overlay'];
            if (pauseEl && !pauseEl.classList.contains('hidden') && cb.onResume) {
                cb.onResume();
            }
        });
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
        onClick('btn-mp-rematch', () => cb.onRematchMpRace && cb.onRematchMpRace());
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
        bindDriverInput('opp-driver-input');
        bindDriverInput('mp-driver-input');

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

        const lbStageFilters = this.els['lb-stage-filters'];
        if (lbStageFilters) {
            lbStageFilters.querySelectorAll('.lb-stage-tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    this._leaderboardStageFilter = tab.dataset.lbStage || 'all';
                    lbStageFilters.querySelectorAll('.lb-stage-tab').forEach(t => {
                        t.classList.toggle('active', t === tab);
                    });
                    this.renderLeaderboard();
                });
            });
        }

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

        // Settings Modal Controls (Garage, HUD & Pause)
        onClick('btn-settings-garage', () => this.openSettings());
        onClick('btn-settings-hud', () => this.openSettings());
        onClick('btn-settings-pause', () => this.openSettings());
        onClick('btn-close-settings', () => this.closeSettings());

        // Changelog Modal Controls (Version Badge -> #changelog-overlay)
        onClick('app-version-badge', () => this.openChangelog());
        onClick('btn-close-changelog', () => this.closeChangelog());
        const changelogOverlay = this.els['changelog-overlay'];
        if (changelogOverlay) {
            changelogOverlay.addEventListener('click', e => {
                if (e.target === changelogOverlay) {
                    this.closeChangelog();
                }
            });
            changelogOverlay.addEventListener('pointerdown', e => e.stopPropagation());
        }
        const changelogTabs = this.els['changelog-tabs'];
        if (changelogTabs) {
            changelogTabs.querySelectorAll('[data-cl-version]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const ver = btn.getAttribute('data-cl-version') || 'all';
                    this._changelogFilter = ver;
                    changelogTabs.querySelectorAll('[data-cl-version]').forEach(b => {
                        b.classList.toggle('is-active', b.getAttribute('data-cl-version') === ver);
                    });
                    const body = this.els['changelog-body'];
                    if (body) {
                        body.innerHTML = changelogRenderReleasesHtml(ver);
                        body.scrollTop = 0;
                    }
                });
            });
        }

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

        onClick('setting-lobby-music', () => {
            if (cb.onPrepareAudio) {
                try { cb.onPrepareAudio(); } catch (_) {}
            }
            this._settings.lobbyMusicEnabled = !this._settings.lobbyMusicEnabled;
            this._saveSettings();
            this._syncLobbyMusicButtons(this._settings.lobbyMusicEnabled);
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
        bindVolumeSlider('setting-music-vol', 'lobbyMusicVolume', 'setting-music-vol-val');

        document.querySelectorAll('[data-gfx-quality]').forEach(btn => {
            btn.addEventListener('click', () => {
                const q = EXTREME_GFX_normalizeQuality(btn.dataset.gfxQuality, '');
                if (!EXTREME_GFX_QUALITY_ORDER.includes(q)) return;
                if (q === 'extreme' && this._settings.quality !== 'extreme') {
                    this.openExtremeQualityWarning();
                    return;
                }
                this.cancelExtremeQualityWarning();
                this._applyQualityPresetConfirmed(q);
            });
        });

        onClick('btn-extreme-gfx-cancel', () => {
            this.cancelExtremeQualityWarning();
        });

        onClick('btn-extreme-gfx-confirm', () => {
            this.confirmExtremeQualityActivation();
        });

        const extremeWarnStrip = this.els['extreme-gfx-warning-strip'];
        if (extremeWarnStrip) {
            extremeWarnStrip.addEventListener('pointerdown', e => e.stopPropagation());
        }

        document.querySelectorAll('[data-gfx-stepdown]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                const targetQ = EXTREME_GFX_normalizeQuality(btn.dataset.gfxStepdown, 'high');
                this.cancelExtremeQualityWarning();
                this.setExtremeLowFpsHint(false);
                this._applyQualityPresetConfirmed(targetQ);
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

        onClick('setting-auto-gas', () => cb.onToggleAutoGas && cb.onToggleAutoGas());

        this._clearTouchHoldCallbacks = [];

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
                if (!this._touchControlsVisible || this._spectatorMode) return;
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                if (e.target && e.target.closest && e.target.closest('button, input, a, .hud-quick-actions, .touch-action-btn, #spectator-hud')) {
                    return;
                }
                e.preventDefault();
                const pid = e.pointerId !== undefined ? e.pointerId : 'mouse';
                const side = computeZoneSide(e.clientX);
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

    isRaceSettingOpen() {
        return Boolean(this._raceSettingOpen);
    }

    openRaceSetting() {
        this.closeOpponentLineup();
        this.closeMultiplayerLobby();
        this._refreshCustomPackStatusBadges();
        const overlay = this.els['race-setting-overlay'];
        if (!overlay) return;
        this._raceSettingOpen = true;
        this.setStageSelection(this._selectedStageId);
        this.setWeatherSelection(this._selectedWeatherId);
        this.setLapsLabel(this._lastTotalLaps);
        this.setGatePackSelection(this._selectedGatePackId);
        this._syncSettingsUI();
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
        this.clearTouchInputs();
    }

    closeRaceSetting() {
        if (this._extremeWarningPending) {
            this.cancelExtremeQualityWarning();
        }
        const overlay = this.els['race-setting-overlay'];
        this._raceSettingOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    setStageSelection(stageId) {
        const resolved = (typeof stageId === 'string' && stageId.trim()) ? stageId.trim() : 'borneo_classic';
        this._selectedStageId = resolved;
        const container = this.els['race-stage-grid'];
        if (container) {
            container.querySelectorAll('[data-stage-id]').forEach(btn => {
                const active = btn.dataset.stageId === resolved;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                const chip = btn.querySelector('.rs-selected-chip');
                if (chip) chip.textContent = active ? 'SELECTED' : 'SELECT';
            });
        }
        if (this.els['rs-summary-stage']) {
            this.els['rs-summary-stage'].textContent = uiGetStageShortLabel(resolved);
        }
        if (this.els['mp-create-stage']) {
            this.els['mp-create-stage'].value = resolved;
        }
    }

    setWeatherSelection(weatherId) {
        const resolved = (typeof weatherId === 'string' && weatherId.trim()) ? weatherId.trim() : 'dusk';
        this._selectedWeatherId = resolved;
        const container = this.els['race-weather-grid'];
        if (container) {
            container.querySelectorAll('[data-weather-id]').forEach(btn => {
                const active = btn.dataset.weatherId === resolved;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                const chip = btn.querySelector('.rs-selected-chip');
                if (chip) chip.textContent = active ? 'SELECTED' : 'SELECT';
            });
        }
        if (this.els['rs-summary-weather']) {
            this.els['rs-summary-weather'].textContent = uiGetWeatherShortLabel(resolved);
        }
        if (this.els['mp-create-weather']) {
            this.els['mp-create-weather'].value = resolved;
        }
    }

    setGatePackSelection(packId) {
        const resolved = normalizeGatePackId(packId);
        this._selectedGatePackId = resolved;
        const container = this.els['opp-gate-packs'];
        if (container) {
            container.querySelectorAll('[data-gate-pack]').forEach(btn => {
                btn.classList.toggle('is-active', btn.dataset.gatePack === resolved);
            });
        }
        const raceGateGrid = this.els['race-gatepack-grid'];
        if (raceGateGrid) {
            raceGateGrid.querySelectorAll('[data-gate-pack]').forEach(btn => {
                const active = btn.dataset.gatePack === resolved;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                const chip = btn.querySelector('.rs-selected-chip');
                if (chip) chip.textContent = active ? 'SELECTED' : 'SELECT';
            });
        }
        if (this.els['rs-summary-gatepack']) {
            this.els['rs-summary-gatepack'].textContent = uiGetGatePackShortLabel(resolved);
        }
        if (this.els['mp-create-gatepack']) {
            this.els['mp-create-gatepack'].value = resolved;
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

        const entries = leaderboardStore.getSortedEntries(this._leaderboardLapFilter, this._leaderboardStageFilter);
        if (countEl) {
            countEl.textContent = String(entries.length);
        }

        if (entries.length === 0) {
            const filterNote = this._leaderboardLapFilter === 'all' && this._leaderboardStageFilter === 'all'
                ? 'NO REAL TIMES YET'
                : 'NO TIMES FOR THIS FILTER';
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
            const stageBadge = uiGetStageShortLabel(entry.stageId || 'borneo_classic');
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
                        ${entry.scholar ? '<span class="ui3-scholar-pill shrink-0">SCHOLAR</span>' : ''}
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="font-mono-tech text-[8px] font-bold text-[#ff4d00] border border-[#ff4d00]/35 bg-[#ff4d00]/10 px-1 py-0.5 uppercase">${escapeUIHtml(stageBadge)}</span>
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
        this._selectedCarIndex = Math.max(0, Math.min(VEHICLE_CATALOG.length - 1, Number(selectedCarIndex) || 0));
        this._recomputeAutoOpponentPreviews();
        if (this._opponentLineupOpen) {
            this.renderOpponentLineup();
        }
        const container = this.els['garage-cards'];
        if (!container) return;
        container.innerHTML = '';

        let activeCardEl = null;
        visibleIndices.forEach(idx => {
            const v = VEHICLE_CATALOG[idx];
            if (!v) return;
            const isSelected = idx === selectedCarIndex;
            const numStr = String(v.rosterIndex || (idx + 1)).padStart(2, '0');

            const card = document.createElement('div');
            const driveShort = v.drivetrainShort || (v.drivetrain ? v.drivetrain.split('_')[0] : '4WD');
            card.className = `car-card ${isSelected ? 'selected' : ''} px-2.5 py-1.5 flex flex-col justify-between`;
            card.style.setProperty('--car-grad-a', uiHexToRgba(v.colorHex, 0.24));
            card.style.setProperty('--car-grad-b', uiHexToRgba(v.colorHex, 0.10));
            card.style.setProperty('--car-grad-strong', uiHexToRgba(v.colorHex, 0.38));
            card.innerHTML = `
                <span class="car-accent-top" style="background:${v.colorHex};"></span>
                <div class="flex items-center justify-between gap-1">
                    <span class="car-idx-badge font-mono-tech text-[10px] font-bold text-slate-300">[${numStr}]</span>
                    <span class="text-[10px] font-semibold text-slate-400">${driveShort}</span>
                </div>
                <div class="flex items-center justify-center">
                    ${getCarCardThumbSvg(v)}
                </div>
                <div class="font-display italic text-xs font-extrabold tracking-wide truncate uppercase text-white leading-none">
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

        if (this.els['a8-val-top']) this.els['a8-val-top'].textContent = `${v.topSpeedKmh} km/h`;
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
        if (['COUNTDOWN', 'RACING', 'PAUSED', 'RESULTS', 'MENU'].includes(mode)) {
            this.closeOpponentLineup();
        }
        if (['COUNTDOWN', 'RACING', 'PAUSED', 'RESULTS'].includes(mode)) {
            this.closeMultiplayerLobby();
            this.closeRaceSetting();
            this.closeChangelog();
            this.closeCustomPackModal();
        }
        const show = (el, visible) => {
            if (!el) return;
            el.classList.toggle('hidden', !visible);
            el.classList.toggle('flex', visible);
        };
        show(this.els['menu-overlay'], mode === 'MENU');
        show(this.els['hud-layer'], mode === 'COUNTDOWN' || mode === 'RACING' || mode === 'PAUSED' || mode === 'FINISHED' || mode === 'WRECKED');
        show(this.els['pause-overlay'], mode === 'PAUSED');
        show(this.els['finish-overlay'], mode === 'RESULTS');
        if (mode !== 'SERVICE_PARK') show(this.els['service-park-overlay'], false);
        if (mode !== 'CUP_PODIUM') show(this.els['cup-podium-overlay'], false);
        if (this.els['hud-layer']) {
            this.els['hud-layer'].classList.toggle('hud-driving-active', mode === 'COUNTDOWN' || mode === 'RACING');
        }

        if (mode === 'MENU' || mode === 'COUNTDOWN') {
            this._pendingFinishRun = null;
            this._currentRaceRivals = [];
            this._finishActiveStandings = null;
            this._submittedCurrentRun = false;
            this._submittedEntryId = null;
            this._resetTransientHudState();
            this.clearTouchInputs();
        } else if (mode === 'RACING') {
            this._scheduleKeyHintsFade();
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
            this.setSpectatorMode(false);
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
        if (resolvedPhase === 'go') {
            this._scheduleKeyHintsFade();
        }
        el.classList.add('countdown-anim');
    }

    showMathPopup(questionStr, options = null) {
        if (this._spectatorMode) return;
        const popup = this.els['math-popup'];
        if (!popup) return;
        if (this.els['math-question-text']) this.els['math-question-text'].textContent = questionStr;
        if (Array.isArray(options)) {
            popup.dataset.options = options.map(o => String(o)).join('|');
        } else {
            delete popup.dataset.options;
        }
        this._setBarFill(this.els['math-approach-bar'], 100, 'a8-fill-cyan');
        popup.classList.remove('hidden', 'math-popup-show');
        popup.classList.add('flex');
        void popup.offsetWidth;
        popup.classList.add('math-popup-show');
    }

    showSplitDelta(label, deltaSec, durationMs = MINIMAP_SPLIT_FLASH_MS) {
        if (this._spectatorMode) return;
        const box = this.els['hud-split-delta'];
        const labelEl = this.els['hud-split-label'];
        const valEl = this.els['hud-split-val'];
        if (!box || !valEl) return;

        if (this._splitDeltaTimer) {
            clearTimeout(this._splitDeltaTimer);
            this._splitDeltaTimer = null;
        }

        const isAhead = Number(deltaSec) <= 0;
        if (labelEl) labelEl.textContent = label || 'SPLIT';
        valEl.textContent = MINIMAP_formatSplitDelta(deltaSec);
        valEl.classList.toggle('text-emerald-300', isAhead);
        valEl.classList.toggle('text-rose-300', !isAhead);

        box.classList.remove('hidden', 'is-ahead', 'is-behind');
        box.classList.add('flex', isAhead ? 'is-ahead' : 'is-behind');

        this._splitDeltaTimer = setTimeout(() => {
            this._splitDeltaTimer = null;
            box.classList.add('hidden');
            box.classList.remove('flex', 'is-ahead', 'is-behind');
        }, Math.max(800, Number(durationMs) || MINIMAP_SPLIT_FLASH_MS));
    }

    syncGhostUI({ mode = 'pb', statusText = '', hasTeacher = false, canExport = false } = {}) {
        this._ghostMode = mode;
        this._ghostStatusText = statusText || 'No personal best yet';
        this._ghostHasTeacher = Boolean(hasTeacher);
        this._ghostCanExport = Boolean(canExport);

        const group = this.els['ghost-mode-group'];
        if (group) {
            group.querySelectorAll('[data-ghost-mode]').forEach(btn => {
                const m = btn.dataset.ghostMode;
                const active = m === mode;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
        }
        const teacherBtn = this.els['btn-ghost-mode-teacher'];
        if (teacherBtn) {
            teacherBtn.disabled = !hasTeacher;
            teacherBtn.classList.toggle('opacity-50', !hasTeacher);
        }
        if (this.els['ghost-status-note']) {
            this.els['ghost-status-note'].textContent = this._ghostStatusText;
        }
        if (this.els['rs-summary-ghost']) {
            this.els['rs-summary-ghost'].textContent = mode === 'off'
                ? 'OFF'
                : (mode === 'imported' ? 'TEACHER' : 'MY BEST');
        }
        if (this.els['btn-ghost-export']) {
            this.els['btn-ghost-export'].disabled = !canExport;
            this.els['btn-ghost-export'].classList.toggle('opacity-50', !canExport);
        }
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
        const quality = (typeof src.quality === 'string' && EXTREME_GFX_QUALITY_ORDER.includes(src.quality.toLowerCase()))
            ? src.quality.toLowerCase()
            : DEFAULT_SETTINGS.quality;

        const clampVol = (val, fallback) => {
            const num = Number(val);
            if (!Number.isFinite(num)) return fallback;
            return Math.max(0, Math.min(1, Math.round(num * 100) / 100));
        };

        const musicFallback = LOBBY_MUSIC_loadPrefs();
        return {
            soundEnabled: typeof src.soundEnabled === 'boolean' ? src.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
            engineVolume: clampVol(src.engineVolume, DEFAULT_SETTINGS.engineVolume),
            envVolume: clampVol(src.envVolume, DEFAULT_SETTINGS.envVolume),
            lobbyMusicEnabled: typeof src.lobbyMusicEnabled === 'boolean'
                ? src.lobbyMusicEnabled
                : musicFallback.enabled,
            lobbyMusicVolume: clampVol(
                src.lobbyMusicVolume !== undefined ? src.lobbyMusicVolume : musicFallback.volume,
                DEFAULT_SETTINGS.lobbyMusicVolume
            ),
            autoGas: typeof src.autoGas === 'boolean' ? src.autoGas : DEFAULT_SETTINGS.autoGas,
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
            LOBBY_MUSIC_savePrefs({
                enabled: this._settings.lobbyMusicEnabled,
                volume: this._settings.lobbyMusicVolume
            });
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

    _syncLobbyMusicButtons(enabled) {
        const isOn = Boolean(enabled);
        const svg = isOn ? ICONS.music : ICONS.musicOff;
        if (this.els['garage-music-icon']) this.els['garage-music-icon'].innerHTML = svg;
        if (this.els['toggle-music-garage']) {
            this.els['toggle-music-garage'].classList.toggle('is-active', isOn);
            this.els['toggle-music-garage'].classList.toggle('is-muted', !isOn);
            this.els['toggle-music-garage'].setAttribute('aria-pressed', isOn ? 'true' : 'false');
        }
        const settingBtn = this.els['setting-lobby-music'];
        if (settingBtn) {
            settingBtn.classList.toggle('is-active', isOn);
            settingBtn.classList.toggle('is-muted', !isOn);
            settingBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
            const inner = settingBtn.firstElementChild;
            const html = `${svg}<span>${isOn ? 'ON' : 'OFF'}</span>`;
            if (inner) inner.innerHTML = html;
            else settingBtn.innerHTML = html;
        }
    }

    _syncSettingsUI() {
        const s = this._settings;
        this._syncSoundButtons(s.soundEnabled);
        this._syncLobbyMusicButtons(s.lobbyMusicEnabled);

        const engPct = Math.round(s.engineVolume * 100);
        const envPct = Math.round(s.envVolume * 100);
        const musPct = Math.round((s.lobbyMusicVolume !== undefined ? s.lobbyMusicVolume : 0.65) * 100);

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

        const musSlider = this.els['setting-music-vol'];
        if (musSlider) {
            musSlider.value = String(musPct);
            musSlider.style.setProperty('--range-pct', `${musPct}%`);
        }
        if (this.els['setting-music-vol-val']) {
            this.els['setting-music-vol-val'].textContent = `${musPct}%`;
        }

        document.querySelectorAll('[data-gfx-quality]').forEach(btn => {
            const q = (btn.dataset.gfxQuality || '').toLowerCase();
            const active = q === s.quality;
            const pending = Boolean(this._extremeWarningPending && q === 'extreme' && !active);
            btn.classList.toggle('is-active', active);
            btn.classList.toggle('is-pending', pending);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        const isExtremeActive = s.quality === 'extreme';
        document.querySelectorAll('[data-extreme-stepdown-bar]').forEach(bar => {
            bar.classList.toggle('hidden', !isExtremeActive);
            bar.classList.toggle('flex', isExtremeActive);
        });
        if (!isExtremeActive) {
            this.setExtremeLowFpsHint(false);
        }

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

        this.setAutoGasLabel(s.autoGas);

        if (!s.showFps) {
            this.updateFps(null);
        }
    }

    getSettings() {
        return { ...this._settings };
    }

    /* =====================================================================
       PRE-RACE ANIMATED BOT DRAFT (#opponent-overlay)
       ===================================================================== */
    clearDraftTimers() {
        for (let i = 0; i < this._draftTimers.length; i++) {
            const t = this._draftTimers[i];
            if (!t) continue;
            if (t.type === 'interval') clearInterval(t.id);
            else clearTimeout(t.id);
        }
        this._draftTimers = [];
    }

    _recomputeAutoOpponentPreviews() {
        const len = VEHICLE_CATALOG.length;
        if (len === 0) {
            this._opponentAutoPreviewIndices = [0, 0, 0, 0, 0];
            return;
        }
        const playerIdx = Math.max(0, Math.min(len - 1, Number(this._selectedCarIndex) || 0));
        const used = new Set([playerIdx]);
        for (let i = 0; i < 5; i++) {
            const slot = this._opponentSlots[i];
            if (typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < len) {
                used.add(slot);
            }
        }
        const previews = new Array(5);
        for (let i = 0; i < 5; i++) {
            const slot = this._opponentSlots[i];
            if (typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < len) {
                previews[i] = slot;
                continue;
            }
            const drafted = this._draftEntries[i];
            if (drafted && drafted.spec) {
                const draftedIdx = VEHICLE_CATALOG.findIndex(v => v.id === drafted.spec.id);
                if (draftedIdx >= 0) {
                    previews[i] = draftedIdx;
                    used.add(draftedIdx);
                    continue;
                }
            }
            let candidate = (playerIdx + Math.max(1, Math.round(((i + 1) * len) / 6))) % len;
            for (let step = 0; step < len; step++) {
                const probe = (candidate + step) % len;
                if (!used.has(probe)) {
                    candidate = probe;
                    break;
                }
            }
            used.add(candidate);
            previews[i] = candidate;
        }
        this._opponentAutoPreviewIndices = previews;
    }

    _buildFallbackDraftEntries(playerSpec) {
        const len = VEHICLE_CATALOG.length;
        const playerIdx = Math.max(0, VEHICLE_CATALOG.findIndex(v => v.id === (playerSpec && playerSpec.id)));
        const entries = [];
        for (let i = 0; i < 5; i++) {
            const idx = (playerIdx + i + 1) % Math.max(1, len);
            const spec = VEHICLE_CATALOG[idx] || VEHICLE_CATALOG[0];
            entries.push({
                botIndex: i,
                rivalName: OPPONENT_RIVAL_TAGS[i] || `RIVAL_${i + 1}`,
                spec,
                matchType: i === 4 ? 'outlier' : 'matched',
                candidatePool: [
                    VEHICLE_CATALOG[(idx + 2) % len],
                    VEHICLE_CATALOG[(idx + 4) % len],
                    VEHICLE_CATALOG[(idx + 6) % len],
                    VEHICLE_CATALOG[(idx + 8) % len],
                    spec
                ]
            });
        }
        return entries;
    }

    _startBotDraft() {
        this.clearDraftTimers();
        if (this.callbacks.onPrepareAudio) {
            try { this.callbacks.onPrepareAudio(); } catch (_) {}
        }

        const len = VEHICLE_CATALOG.length;
        const playerIdx = Math.max(0, Math.min(len - 1, Number(this._selectedCarIndex) || 0));
        const playerSpec = VEHICLE_CATALOG[playerIdx] || VEHICLE_CATALOG[0];
        this._opponentSlots = ['auto', 'auto', 'auto', 'auto', 'auto'];

        let lineup = null;
        try {
            if (typeof generateSmartBotLineup === 'function') {
                lineup = generateSmartBotLineup(playerSpec, VEHICLE_CATALOG);
            }
        } catch (_) {
            lineup = null;
        }
        if (!Array.isArray(lineup) || lineup.length !== 5) {
            lineup = this._buildFallbackDraftEntries(playerSpec);
        }

        this._draftEntries = lineup;
        this._draftLocked = [false, false, false, false, false];
        this._draftSpinStep = 0;
        this._recomputeAutoOpponentPreviews();
        this.renderOpponentLineup();

        const spinInterval = setInterval(() => {
            if (!this._opponentLineupOpen) {
                this.clearDraftTimers();
                return;
            }
            this._draftSpinStep++;
            if (this.callbacks.onDraftTick) {
                try { this.callbacks.onDraftTick(this._draftSpinStep); } catch (_) {}
            }
            this._updateDraftCardsVisualState();
        }, 95);
        this._draftTimers.push({ type: 'interval', id: spinInterval });

        UI_DRAFT_LOCK_TIMES_MS.forEach((delayMs, slotIdx) => {
            const tid = setTimeout(() => {
                if (!this._opponentLineupOpen) return;
                if (!this._draftLocked[slotIdx]) {
                    this._draftLocked[slotIdx] = true;
                    const entry = this._draftEntries[slotIdx];
                    const isWildcard = Boolean(entry && entry.matchType === 'outlier');
                    if (this.callbacks.onDraftLock) {
                        try { this.callbacks.onDraftLock(isWildcard); } catch (_) {}
                    }
                }
                if (slotIdx === UI_DRAFT_LOCK_TIMES_MS.length - 1) {
                    this.clearDraftTimers();
                }
                this._updateDraftCardsVisualState();
            }, delayMs);
            this._draftTimers.push({ type: 'timeout', id: tid });
        });
    }

    _updateDraftCardsVisualState() {
        const rowsEl = this.els['opponent-rows'];
        if (!rowsEl) return;
        const len = VEHICLE_CATALOG.length;
        const playerIdx = Math.max(0, Math.min(len - 1, Number(this._selectedCarIndex) || 0));

        for (let i = 0; i < 5; i++) {
            const card = rowsEl.querySelector(`[data-opp-card="${i}"]`);
            if (!card) {
                this.renderOpponentLineup();
                return;
            }
            const slotVal = this._opponentSlots[i];
            const isCustom = typeof slotVal === 'number' && Number.isInteger(slotVal) && slotVal >= 0 && slotVal < len;
            const isLocked = isCustom || Boolean(this._draftLocked[i]);
            const draft = this._draftEntries[i];
            const autoIdx = this._opponentAutoPreviewIndices[i] ?? ((playerIdx + i + 1) % len);
            const activeIdx = isCustom ? slotVal : autoIdx;
            const finalV = VEHICLE_CATALOG[activeIdx] || VEHICLE_CATALOG[0];

            let displayV = finalV;
            if (!isLocked && draft && Array.isArray(draft.candidatePool) && draft.candidatePool.length > 0) {
                const poolIdx = (this._draftSpinStep + i) % draft.candidatePool.length;
                displayV = draft.candidatePool[poolIdx] || finalV;
            }

            const numStr = String(displayV.rosterIndex || 1).padStart(2, '0');
            const driveShort = displayV.drivetrainShort || (displayV.drivetrain ? displayV.drivetrain.split('_')[0] : '4WD');

            let badgeText = 'MATCHED';
            let badgeCls = 'text-[#22d3ee] bg-[#06b6d4]/15';
            card.classList.remove('is-choosing', 'is-custom', 'is-wildcard');
            if (!isLocked) {
                badgeText = 'CHOOSING...';
                badgeCls = 'text-[#22d3ee] bg-[#06b6d4]/22';
                card.classList.add('is-choosing');
            } else if (isCustom) {
                badgeText = 'CUSTOM';
                badgeCls = 'text-[#fb923c] bg-[#f97316]/18';
                card.classList.add('is-custom');
            } else if (draft && draft.matchType === 'outlier') {
                badgeText = 'WILDCARD';
                badgeCls = 'text-[#fbbf24] bg-[#f59e0b]/18';
                card.classList.add('is-wildcard');
            }

            card.style.setProperty('--car-grad-a', uiHexToRgba(displayV.colorHex, 0.25));
            const badgeEl = card.querySelector('[data-opp-badge]');
            if (badgeEl) {
                badgeEl.className = `text-[9px] font-bold px-1.5 py-0.5 shrink-0 ${badgeCls}`;
                badgeEl.textContent = badgeText;
            }
            const thumbEl = card.querySelector('[data-opp-thumb]');
            if (thumbEl) thumbEl.innerHTML = getCarCardThumbSvg(displayV);
            const titleEl = card.querySelector('[data-opp-title]');
            if (titleEl) {
                titleEl.innerHTML = `<span class="font-mono-tech text-[#fb923c]">[${numStr}]</span> ${escapeUIHtml(displayV.shortName || displayV.name)}`;
            }
            const switcherEl = card.querySelector('[data-opp-switcher]');
            if (switcherEl) {
                switcherEl.textContent = displayV.shortName || displayV.name;
            }
            const metaEl = card.querySelector('[data-opp-meta]');
            if (metaEl) metaEl.textContent = `${driveShort} · ${displayV.powerHp || 150} HP`;
        }
    }

    getResolvedBotEntries() {
        const len = VEHICLE_CATALOG.length;
        if (len === 0) return [];
        if (!Array.isArray(this._opponentAutoPreviewIndices) || this._opponentAutoPreviewIndices.length !== 5) {
            this._recomputeAutoOpponentPreviews();
        }
        const entries = [];
        for (let i = 0; i < 5; i++) {
            const slot = this._opponentSlots[i];
            const draft = this._draftEntries[i];
            const isCustom = typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < len;
            let idx = isCustom ? slot : this._opponentAutoPreviewIndices[i];
            if (!Number.isInteger(idx) || idx < 0 || idx >= len) {
                idx = (this._selectedCarIndex + i + 1) % len;
            }
            const spec = VEHICLE_CATALOG[idx] || VEHICLE_CATALOG[0];
            const rivalName = (draft && draft.rivalName) ? draft.rivalName : (OPPONENT_RIVAL_TAGS[i] || `RIVAL_${i + 1}`);
            const matchType = isCustom ? 'custom' : (draft && draft.matchType ? draft.matchType : 'matched');
            entries.push({
                botIndex: i,
                rivalName,
                spec,
                id: spec.id,
                matchType
            });
        }
        return entries;
    }

    getResolvedBotSpecs() {
        return this.getResolvedBotEntries().map(e => e.spec);
    }

    isOpponentLineupOpen() {
        return Boolean(this._opponentLineupOpen);
    }

    openOpponentLineup(opts = {}) {
        this.closeRaceSetting();
        this.closeMultiplayerLobby();
        this._cupModeLaunch = Boolean(opts && opts.cupMode);
        if (this.els['opp-modal-title']) {
            this.els['opp-modal-title'].textContent = this._cupModeLaunch ? 'SABAH CUP GRID' : 'STARTING GRID';
        }
        if (this.els['opp-cup-badge']) {
            this.els['opp-cup-badge'].classList.toggle('hidden', !this._cupModeLaunch);
        }
        const startBtn = this.els['btn-opponents-start'];
        if (startBtn) {
            const inner = startBtn.firstElementChild;
            const html = this._cupModeLaunch
                ? '<span>START SABAH CUP</span><span class="text-xs leading-none">&#9654;</span>'
                : '<span>START RACE</span><span class="text-xs leading-none">&#9654;</span>';
            if (inner) inner.innerHTML = html;
        }
        const overlay = this.els['opponent-overlay'];
        if (!overlay) return;
        this._opponentLineupOpen = true;
        if (this.els['opp-driver-input']) {
            this.els['opp-driver-input'].value = leaderboardStore.getDriverTag();
        }
        this.setGatePackSelection(this._selectedGatePackId);
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
        this.clearTouchInputs();
        this._startBotDraft();
    }

    closeOpponentLineup() {
        this.clearDraftTimers();
        const overlay = this.els['opponent-overlay'];
        this._opponentLineupOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    renderOpponentLineup() {
        const rowsEl = this.els['opponent-rows'];
        const playerPill = this.els['opp-player-pill'];
        const len = VEHICLE_CATALOG.length;
        if (len === 0) return;

        const playerIdx = Math.max(0, Math.min(len - 1, Number(this._selectedCarIndex) || 0));
        const pSpec = VEHICLE_CATALOG[playerIdx];
        if (playerPill && pSpec) {
            const pNum = String(pSpec.rosterIndex || (playerIdx + 1)).padStart(2, '0');
            const pDrive = pSpec.drivetrainShort || (pSpec.drivetrain ? pSpec.drivetrain.split('_')[0] : '4WD');
            const label = `P1 · [${pNum}] ${pSpec.shortName || pSpec.name} · ${pDrive}`;
            const inner = playerPill.firstElementChild;
            if (inner) inner.textContent = label;
            else playerPill.textContent = label;
        }

        if (!rowsEl) return;
        this._recomputeAutoOpponentPreviews();

        const frag = document.createDocumentFragment();
        for (let i = 0; i < 5; i++) {
            const slotVal = this._opponentSlots[i];
            const isCustom = typeof slotVal === 'number' && Number.isInteger(slotVal) && slotVal >= 0 && slotVal < len;
            const isLocked = isCustom || Boolean(this._draftLocked[i]);
            const draft = this._draftEntries[i];
            const autoIdx = this._opponentAutoPreviewIndices[i] ?? ((playerIdx + i + 1) % len);
            const activeIdx = isCustom ? slotVal : autoIdx;
            const finalV = VEHICLE_CATALOG[activeIdx] || VEHICLE_CATALOG[0];

            let displayV = finalV;
            if (!isLocked && draft && Array.isArray(draft.candidatePool) && draft.candidatePool.length > 0) {
                const poolIdx = (this._draftSpinStep + i) % draft.candidatePool.length;
                displayV = draft.candidatePool[poolIdx] || finalV;
            }

            const numStr = String(displayV.rosterIndex || 1).padStart(2, '0');
            const driveShort = displayV.drivetrainShort || (displayV.drivetrain ? displayV.drivetrain.split('_')[0] : '4WD');
            const rivalTag = (draft && draft.rivalName) ? draft.rivalName : (OPPONENT_RIVAL_TAGS[i] || `RIVAL_${i + 1}`);

            let badgeText = 'MATCHED';
            let badgeCls = 'text-[#22d3ee] bg-[#06b6d4]/15';
            let cardStateCls = '';
            if (!isLocked) {
                badgeText = 'CHOOSING...';
                badgeCls = 'text-[#22d3ee] bg-[#06b6d4]/22';
                cardStateCls = 'is-choosing';
            } else if (isCustom) {
                badgeText = 'CUSTOM';
                badgeCls = 'text-[#fb923c] bg-[#f97316]/18';
                cardStateCls = 'is-custom';
            } else if (draft && draft.matchType === 'outlier') {
                badgeText = 'WILDCARD';
                badgeCls = 'text-[#fbbf24] bg-[#f59e0b]/18';
                cardStateCls = 'is-wildcard';
            }

            const card = document.createElement('div');
            card.dataset.oppCard = String(i);
            card.className = `opp-draft-card ${cardStateCls} p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 min-w-0`;
            card.style.setProperty('--car-grad-a', uiHexToRgba(displayV.colorHex, 0.20));
            card.innerHTML = `
                <div class="flex items-center justify-between gap-1">
                    <div class="flex flex-col leading-tight min-w-0">
                        <span class="font-display italic text-xs font-black text-white tracking-wider">P${i + 2}</span>
                        <span class="text-[10px] font-semibold text-[#22d3ee] truncate">${escapeUIHtml(rivalTag)}</span>
                    </div>
                    <span data-opp-badge class="text-[9px] font-bold px-1.5 py-0.5 shrink-0 ${badgeCls}">${badgeText}</span>
                </div>

                <div class="flex flex-col items-center gap-1 py-0.5">
                    <div data-opp-thumb class="w-full flex justify-center">${getCarCardThumbSvg(displayV)}</div>
                    <div class="w-full text-center leading-tight">
                        <div data-opp-title class="font-display italic text-xs font-extrabold text-white truncate uppercase">
                            <span class="font-mono-tech text-[#fb923c]">[${numStr}]</span> ${escapeUIHtml(displayV.shortName || displayV.name)}
                        </div>
                        <div data-opp-meta class="text-[10px] font-medium text-slate-400">
                            ${escapeUIHtml(driveShort)} · ${displayV.powerHp || 150} HP
                        </div>
                    </div>
                </div>

                <div class="ui3-car-switcher w-full">
                    <button type="button" data-opp-prev="${i}" title="Previous Vehicle" aria-label="Previous Opponent Vehicle" class="a8-btn opp-cycle-btn shrink-0">
                        <span>${ICONS.chevLeft}</span>
                    </button>
                    <span data-opp-switcher class="flex-1 min-w-0 truncate text-center font-semibold text-[11px] text-white px-1">${escapeUIHtml(displayV.shortName || displayV.name)}</span>
                    <button type="button" data-opp-next="${i}" title="Next Vehicle" aria-label="Next Opponent Vehicle" class="a8-btn opp-cycle-btn shrink-0">
                        <span>${ICONS.chevRight}</span>
                    </button>
                </div>
            `;

            const prevBtn = card.querySelector(`[data-opp-prev="${i}"]`);
            const nextBtn = card.querySelector(`[data-opp-next="${i}"]`);

            if (prevBtn) {
                prevBtn.addEventListener('click', () => {
                    this._draftLocked[i] = true;
                    this._opponentSlots[i] = (activeIdx - 1 + len) % len;
                    this._recomputeAutoOpponentPreviews();
                    this.renderOpponentLineup();
                });
            }
            if (nextBtn) {
                nextBtn.addEventListener('click', () => {
                    this._draftLocked[i] = true;
                    this._opponentSlots[i] = (activeIdx + 1) % len;
                    this._recomputeAutoOpponentPreviews();
                    this.renderOpponentLineup();
                });
            }

            frag.appendChild(card);
        }

        rowsEl.innerHTML = '';
        rowsEl.appendChild(frag);
    }

    /* =====================================================================
       MULTIPLAYER 6-PLAYER & TEACHER SPECTATOR LOBBY (#multiplayer-overlay)
       ===================================================================== */
    _syncMpSpectatorToggle() {
        const btn = this.els['mp-spectator-toggle'];
        const stateEl = this.els['mp-spectator-state'];
        if (btn) {
            btn.classList.toggle('is-active', this._mpSpectatorHost);
            btn.setAttribute('aria-pressed', this._mpSpectatorHost ? 'true' : 'false');
        }
        if (stateEl) {
            stateEl.textContent = this._mpSpectatorHost ? 'ON (TV)' : 'OFF';
            stateEl.classList.toggle('text-[#00e5ff]', this._mpSpectatorHost);
            stateEl.classList.toggle('text-[#8b9bb4]', !this._mpSpectatorHost);
        }
    }

    _copyMpRoomCode() {
        const rawCode = String(this._mpRoomCode || '').replace(/\D/g, '');
        if (!rawCode) return;
        const doneFeedback = () => {
            if (this.els['mp-copy-label']) {
                this.els['mp-copy-label'].textContent = 'COPIED ✓';
                if (this._mpCopyTimer) clearTimeout(this._mpCopyTimer);
                this._mpCopyTimer = setTimeout(() => {
                    if (this.els['mp-copy-label']) this.els['mp-copy-label'].textContent = 'COPY';
                    this._mpCopyTimer = null;
                }, 1500);
            }
        };
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(rawCode).then(doneFeedback).catch(() => {
                this._fallbackCopyText(rawCode);
                doneFeedback();
            });
        } else {
            this._fallbackCopyText(rawCode);
            doneFeedback();
        }
    }

    _fallbackCopyText(txt) {
        try {
            const ta = document.createElement('textarea');
            ta.value = txt;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        } catch (_) {}
    }

    isMultiplayerLobbyOpen() {
        return Boolean(this._mpLobbyOpen);
    }

    openMultiplayerLobby() {
        this.closeRaceSetting();
        this.closeOpponentLineup();
        this._refreshCustomPackStatusBadges();
        const overlay = this.els['multiplayer-overlay'];
        if (!overlay) return;
        this._mpLobbyOpen = true;
        if (this.els['mp-driver-input']) {
            this.els['mp-driver-input'].value = leaderboardStore.getDriverTag();
        }
        const v = VEHICLE_CATALOG[this._selectedCarIndex] || VEHICLE_CATALOG[0];
        if (this.els['mp-your-car-pill'] && v) {
            const num = String(v.rosterIndex || 1).padStart(2, '0');
            this.els['mp-your-car-pill'].textContent = `RIDE: [${num}] ${v.shortName || v.name}`;
        }
        if (this.els['mp-create-stage']) this.els['mp-create-stage'].value = this._selectedStageId;
        if (this.els['mp-create-weather']) this.els['mp-create-weather'].value = this._selectedWeatherId;
        if (this.els['mp-create-gatepack']) this.els['mp-create-gatepack'].value = this._selectedGatePackId;
        if (this.els['mp-create-laps']) this.els['mp-create-laps'].value = String(this._lastTotalLaps || 3);
        this._syncMpSpectatorToggle();
        this.setMultiplayerError('');
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
        this.clearTouchInputs();
    }

    closeMultiplayerLobby() {
        const overlay = this.els['multiplayer-overlay'];
        this._mpLobbyOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    hideMultiplayerLobby() {
        this.closeMultiplayerLobby();
    }

    setMultiplayerError(msg = '') {
        const el = this.els['mp-error-banner'];
        if (!el) return;
        const text = String(msg || '').trim();
        el.textContent = text;
        el.classList.toggle('hidden', !text);
    }

    updateMultiplayerLobby(lobbyState = null) {
        const setupView = this.els['mp-setup-view'];
        const roomView = this.els['mp-room-view'];
        if (!setupView || !roomView) return;

        const room = lobbyState && lobbyState.roomState ? lobbyState.roomState : lobbyState;
        const rawCode = (lobbyState && (lobbyState.roomCode || lobbyState.code)) || (room && room.code) || '';
        const active = Boolean(room && (!lobbyState || lobbyState.active !== false) && (rawCode || room.hostId));
        if (!active) {
            this._mpRoomCode = '';
            this._refreshCustomPackStatusBadges();
            setupView.classList.remove('hidden');
            setupView.classList.add('grid');
            roomView.classList.add('hidden');
            roomView.classList.remove('flex');
            return;
        }

        setupView.classList.add('hidden');
        setupView.classList.remove('grid');
        roomView.classList.remove('hidden');
        roomView.classList.add('flex');

        const code = String(rawCode).replace(/\D/g, '').slice(0, 6);
        this._mpRoomCode = code;
        if (this.els['mp-room-code-display']) {
            this.els['mp-room-code-display'].textContent = uiFormatRoomCode(code);
        }

        const metaEl = this.els['mp-room-meta'];
        if (metaEl) {
            const gateLabel = (room.gatePackId === 'custom_teacher' && room.customPack && room.customPack.title)
                ? `CUSTOM · ${room.customPack.title}${Array.isArray(room.customPack.items) ? ` (${room.customPack.items.length}Q)` : ''}`
                : uiGetGatePackShortLabel(room.gatePackId);
            const aiCount = Number.isFinite(Number(room.aiCount)) ? Math.max(0, Math.round(Number(room.aiCount))) : 0;
            const pills = [
                `<span class="bg-white/[0.07] px-2 py-0.5">${escapeUIHtml(uiGetStageShortLabel(room.stageId))}</span>`,
                `<span class="bg-white/[0.07] px-2 py-0.5">${escapeUIHtml(uiGetWeatherShortLabel(room.weatherId))}</span>`,
                `<span class="bg-white/[0.07] px-2 py-0.5 text-[#00e5ff]">${escapeUIHtml(gateLabel)}</span>`,
                `<span class="bg-white/[0.07] px-2 py-0.5 text-[#ffb300]">${Number(room.laps) || 3}L</span>`,
                aiCount > 0
                    ? `<span class="bg-white/[0.07] px-2 py-0.5 text-slate-200">AI: ${aiCount}</span>`
                    : `<span class="bg-white/[0.07] px-2 py-0.5 text-slate-400">HUMANS ONLY</span>`
            ];
            if (room.spectatorHost) {
                pills.push('<span class="bg-[#ff4d00]/20 text-[#ff4d00] px-2 py-0.5">PROJECTOR TV HOST</span>');
            }
            metaEl.innerHTML = pills.join('');
        }

        const playersObj = room.players && typeof room.players === 'object' ? room.players : {};
        const localId = (lobbyState && (lobbyState.localPlayerId || lobbyState.playerId)) || '';
        const isHost = typeof (lobbyState && lobbyState.isHost) === 'boolean'
            ? lobbyState.isHost
            : Boolean(localId && room.hostId === localId);
        const isSpectatorHost = Boolean(room.spectatorHost && isHost);

        const entries = Object.entries(playersObj).sort((a, b) => {
            if (a[0] === room.hostId) return -1;
            if (b[0] === room.hostId) return 1;
            return (a[1]?.ts || 0) - (b[1]?.ts || 0);
        });

        const rosterEl = this.els['mp-roster-grid'];
        if (rosterEl) {
            const frag = document.createDocumentFragment();
            for (let i = 0; i < 6; i++) {
                const slot = document.createElement('div');
                const pair = entries[i];
                if (pair) {
                    const [pid, p] = pair;
                    const v = VEHICLE_CATALOG.find(c => c.id === p.carId) || VEHICLE_CATALOG[0];
                    const carNum = String(v.rosterIndex || 1).padStart(2, '0');
                    const isSlotHost = pid === room.hostId;
                    const isYou = localId && pid === localId;
                    const isReady = Boolean(p.ready);
                    slot.className = `mp-roster-slot is-human ${isReady ? 'is-ready' : ''} p-2 flex flex-col gap-1`;
                    slot.innerHTML = `
                        <div class="flex items-center justify-between gap-1">
                            <span class="font-mono-tech text-[9px] font-extrabold text-[#00e5ff]">P${i + 1} · LIVE</span>
                            <div class="flex items-center gap-1">
                                ${isSlotHost ? '<span class="font-mono-tech text-[8px] font-black px-1 py-0.5 bg-[#ff4d00]/20 text-[#ff4d00]">HOST</span>' : ''}
                                ${isYou ? '<span class="font-mono-tech text-[8px] font-black px-1 py-0.5 bg-[#ffb300] text-[#0b0e14]">YOU</span>' : ''}
                                <span class="font-mono-tech text-[8px] font-black px-1 py-0.5 ${isReady ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/[0.07] text-[#8b9bb4]'}">${isReady ? 'READY' : 'WAIT'}</span>
                            </div>
                        </div>
                        <div class="font-mono-tech text-xs font-extrabold text-white truncate">${escapeUIHtml(p.driverName || 'RACER')}</div>
                        <div class="flex items-center gap-1.5 text-[9px] font-mono-tech text-slate-300 truncate">
                            <span class="w-2.5 h-1.5 a8-skew inline-block shrink-0 border border-white/25" style="background:${escapeUIHtml(v.colorHex || '#00e5ff')};"></span>
                            <span class="text-[#ff4d00] font-bold">[${carNum}]</span>
                            <span class="truncate">${escapeUIHtml(v.shortName || v.name)}</span>
                        </div>
                    `;
                } else {
                    const roomAiCount = Number.isFinite(Number(room.aiCount)) ? Math.max(0, Math.round(Number(room.aiCount))) : 0;
                    const showAiSlot = roomAiCount > 0 && (i - entries.length) < roomAiCount;
                    slot.className = 'mp-roster-slot p-2 flex flex-col justify-between gap-1 opacity-75';
                    slot.innerHTML = showAiSlot
                        ? `
                        <div class="flex items-center justify-between gap-1">
                            <span class="font-mono-tech text-[9px] font-bold text-[#8b9bb4]">SLOT ${i + 1}</span>
                            <span class="font-mono-tech text-[8px] font-extrabold px-1 py-0.5 bg-white/[0.07] text-slate-300">AI BOT</span>
                        </div>
                        <div class="font-mono-tech text-[10px] font-bold text-[#8b9bb4]">OPEN SLOT</div>
                        <div class="font-mono-tech text-[8px] text-slate-400">AUTO-FILLED AT START</div>
                    `
                        : `
                        <div class="flex items-center justify-between gap-1">
                            <span class="font-mono-tech text-[9px] font-bold text-[#8b9bb4]">SLOT ${i + 1}</span>
                            <span class="font-mono-tech text-[8px] font-extrabold px-1 py-0.5 bg-white/[0.05] text-slate-500">EMPTY</span>
                        </div>
                        <div class="font-mono-tech text-[10px] font-bold text-slate-500">OPEN SLOT</div>
                        <div class="font-mono-tech text-[8px] text-slate-500">WAITING FOR HUMAN</div>
                    `;
                }
                frag.appendChild(slot);
            }
            rosterEl.innerHTML = '';
            rosterEl.appendChild(frag);
        }

        const readyBtn = this.els['btn-mp-ready'];
        if (readyBtn) {
            readyBtn.classList.toggle('hidden', isSpectatorHost);
            const me = localId ? playersObj[localId] : null;
            const myReady = Boolean(me && me.ready);
            readyBtn.classList.toggle('is-active', myReady);
            const inner = readyBtn.firstElementChild;
            if (inner) inner.textContent = myReady ? 'READY ✓' : 'READY';
        }
        const startBtn = this.els['btn-mp-start'];
        const waitNote = this.els['mp-wait-host-note'];
        if (startBtn) startBtn.classList.toggle('hidden', !isHost);
        if (waitNote) waitNote.classList.toggle('hidden', isHost);
    }

    /* =====================================================================
       PROJECTOR SPECTATOR BROADCAST HUD
       ===================================================================== */
    setMultiplayerActive(active) {
        this._multiplayerActive = Boolean(active);
        const restartPauseBtn = document.getElementById('btn-restart-pause');
        if (restartPauseBtn) {
            restartPauseBtn.classList.toggle('hidden', this._spectatorMode || this._multiplayerActive);
        }
    }

    setSpectatorMode(enabled, roomCode = '') {
        this._spectatorMode = Boolean(enabled);
        if (roomCode) {
            this._mpRoomCode = String(roomCode).replace(/\D/g, '').slice(0, 6);
            if (this.els['spec-room-code']) {
                this.els['spec-room-code'].textContent = uiFormatRoomCode(this._mpRoomCode);
            }
        }
        const hud = this.els['hud-layer'];
        if (hud) {
            hud.classList.toggle('spectator-mode', this._spectatorMode);
        }
        const restartPauseBtn = document.getElementById('btn-restart-pause');
        if (restartPauseBtn) {
            restartPauseBtn.classList.toggle('hidden', this._spectatorMode || this._multiplayerActive);
        }
        if (this.els['btn-touch-toggle']) {
            this.els['btn-touch-toggle'].classList.toggle('hidden', this._spectatorMode);
        }
        if (this.els['btn-recover-hud']) {
            this.els['btn-recover-hud'].classList.toggle('hidden', this._spectatorMode);
        }
        if (this._spectatorMode) {
            this.hideMathPopup();
            this.clearTouchInputs();
        }
    }

    setSpectatorCamMode(mode = 'auto', targetSlot = 0) {
        this._spectatorCamMode = mode || 'auto';
        if (Number.isFinite(Number(targetSlot))) {
            this._spectatorTargetSlot = Number(targetSlot);
        }
        const camBar = this.els['spec-cam-bar'];
        if (camBar) {
            camBar.querySelectorAll('[data-spec-cam]').forEach(btn => {
                btn.classList.toggle('is-active', btn.dataset.specCam === this._spectatorCamMode);
            });
        }
    }

    updateSpectatorHUD({
        racers = [],
        sortedRacers = null,
        focusRacer = null,
        track = null,
        roomCode = '',
        camMode = null,
        focusIndex = null,
        targetSlot = null,
        raceTime = 0,
        totalLaps = 3,
        stageName = ''
    } = {}) {
        if (track && Number.isFinite(track.length) && track.length > 0) {
            this._lastTrackLength = track.length;
        }
        if (track && racers) {
            this.drawMinimap(track, racers);
        }
        if (roomCode) {
            this._mpRoomCode = String(roomCode).replace(/\D/g, '').slice(0, 6);
        }
        if (this.els['spec-room-code']) {
            this.els['spec-room-code'].textContent = uiFormatRoomCode(this._mpRoomCode);
        }
        if (this.els['spec-stage-label']) {
            this.els['spec-stage-label'].textContent = stageName || uiGetStageShortLabel(this._selectedStageId);
        }

        const resolvedCamMode = camMode || this._spectatorCamMode || 'auto';
        this.setSpectatorCamMode(resolvedCamMode, targetSlot !== null ? targetSlot : this._spectatorTargetSlot);

        const rawList = Array.isArray(racers) ? racers : [];
        const ordered = Array.isArray(sortedRacers) && sortedRacers.length > 0
            ? sortedRacers.map(r => ({ r, origIdx: Math.max(0, rawList.indexOf(r)) }))
            : rawList.map((r, origIdx) => ({ r, origIdx })).sort((a, b) => {
                if (a.r.finished && b.r.finished) return (a.r.finishTime || 0) - (b.r.finishTime || 0);
                if (a.r.finished !== b.r.finished) return a.r.finished ? -1 : 1;
                return (b.r.totalDistance || 0) - (a.r.totalDistance || 0);
            });

        const leader = ordered[0]?.r;
        const leaderLap = leader ? Math.max(1, Math.min(totalLaps || 3, leader.currentLap || 1)) : 1;
        if (this.els['spec-lap-time']) {
            this.els['spec-lap-time'].textContent = `LAP ${leaderLap}/${totalLaps || 3} · ${formatTime(raceTime)}`;
        }

        const towerEl = this.els['spec-standings-tower'];
        if (!towerEl) return;

        const resolvedFocusIdx = focusIndex !== null
            ? focusIndex
            : (targetSlot !== null ? targetSlot : this._spectatorTargetSlot);

        while (towerEl.children.length > ordered.length) {
            towerEl.removeChild(towerEl.lastElementChild);
        }
        while (towerEl.children.length < ordered.length) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'spec-tower-row';
            btn.innerHTML = `
                <div class="flex items-center gap-1.5 min-w-0">
                    <span data-spec-rank class="font-display italic text-[10px] font-black text-white w-5 shrink-0">P1</span>
                    <span data-spec-swatch class="w-2 h-2 inline-block shrink-0 border border-white/30"></span>
                    <span data-spec-name class="font-mono-tech text-[10px] font-extrabold text-white truncate max-w-[92px]"></span>
                    <span data-spec-car class="font-mono-tech text-[8px] font-bold text-[#8b9bb4] truncate"></span>
                </div>
                <span data-spec-gap class="font-mono-tech text-[9px] font-extrabold text-slate-200 shrink-0"></span>
            `;
            towerEl.appendChild(btn);
        }

        ordered.forEach(({ r, origIdx }, rankIdx) => {
            const spec = r.spec || VEHICLE_CATALOG[0];
            const carNum = String(spec.rosterIndex || 1).padStart(2, '0');
            const name = r.rivalName || r.driverName || (r.isRemoteHuman ? 'DRIVER' : `BOT ${origIdx + 1}`);
            const isFocused = focusRacer ? (r === focusRacer) : (origIdx === resolvedFocusIdx);

            let gapText = 'LEADER';
            if (rankIdx > 0 && leader) {
                if (r.wrecked) {
                    gapText = 'DNF';
                } else if (r.finished && leader.finished) {
                    gapText = `+${Math.max(0.01, (r.finishTime || 0) - (leader.finishTime || 0)).toFixed(1)}s`;
                } else {
                    const distGap = Math.max(0, (leader.totalDistance || 0) - (r.totalDistance || 0));
                    const refSpeed = Math.max(16, leader.speed || 28);
                    gapText = `+${(distGap / refSpeed).toFixed(1)}s`;
                }
            }

            const btn = towerEl.children[rankIdx];
            if (!btn) return;
            btn.dataset.specSlot = String(origIdx);
            btn.classList.toggle('is-focused', isFocused);
            btn.style.borderLeftColor = spec.colorHex || '#00e5ff';

            const rankEl = btn.querySelector('[data-spec-rank]');
            if (rankEl) {
                rankEl.textContent = `P${rankIdx + 1}`;
                rankEl.classList.toggle('text-[#ffb300]', rankIdx === 0);
                rankEl.classList.toggle('text-white', rankIdx !== 0);
            }
            const swatchEl = btn.querySelector('[data-spec-swatch]');
            if (swatchEl) swatchEl.style.background = spec.colorHex || '#00e5ff';
            const nameEl = btn.querySelector('[data-spec-name]');
            if (nameEl) nameEl.textContent = name;
            const carEl = btn.querySelector('[data-spec-car]');
            if (carEl) carEl.textContent = `[${carNum}] ${spec.shortName || spec.name}`;
            const gapEl = btn.querySelector('[data-spec-gap]');
            if (gapEl) {
                gapEl.textContent = gapText;
                gapEl.classList.toggle('text-[#00e5ff]', rankIdx === 0);
                gapEl.classList.toggle('text-slate-200', rankIdx !== 0);
            }
        });
    }

    isSettingsOpen() {
        return Boolean(this._settingsOpen);
    }

    isChangelogOpen() {
        return Boolean(this._changelogOpen);
    }

    isCustomPackOpen() {
        return Boolean(this._customPackOpen);
    }

    _refreshCustomPackStatusBadges() {
        const sum = CUSTOM_PACK_getActivePackSummary();
        const text = sum ? `${sum.title} (${sum.count}Q)` : 'No custom pack';
        if (this.els['rs-custom-pack-status']) {
            this.els['rs-custom-pack-status'].textContent = text;
            this.els['rs-custom-pack-status'].classList.toggle('text-emerald-300', Boolean(sum));
            this.els['rs-custom-pack-status'].classList.toggle('text-slate-400', !sum);
        }
        if (this.els['mp-custom-pack-badge']) {
            this.els['mp-custom-pack-badge'].textContent = sum ? `${sum.count}Q READY` : 'NOT SET';
            this.els['mp-custom-pack-badge'].classList.toggle('text-emerald-300', Boolean(sum));
            this.els['mp-custom-pack-badge'].classList.toggle('text-slate-400', !sum);
        }
    }

    openCustomPackModal() {
        const overlay = this.els['custom-pack-overlay'];
        if (!overlay) return;
        this._customPackOpen = true;
        const existing = CUSTOM_PACK_getLocalPack();
        const starter = CUSTOM_PACK_getSampleStarter();
        if (this.els['custom-pack-title-input']) {
            this.els['custom-pack-title-input'].value = existing ? existing.title : starter.title;
        }
        if (this.els['custom-pack-lines-input']) {
            this.els['custom-pack-lines-input'].value = existing ? CUSTOM_PACK_formatToLines(existing) : starter.lines;
        }
        if (this.els['custom-pack-count-badge'] && this.els['custom-pack-lines-input']) {
            const count = String(this.els['custom-pack-lines-input'].value || '').split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('#') && !l.trim().startsWith('//')).length;
            this.els['custom-pack-count-badge'].textContent = `${count} / ${CUSTOM_PACK_MAX_ITEMS}`;
        }
        if (this.els['custom-pack-json-bar']) {
            this.els['custom-pack-json-bar'].classList.add('hidden');
            this.els['custom-pack-json-bar'].classList.remove('flex');
        }
        if (this.els['custom-pack-feedback']) {
            this.els['custom-pack-feedback'].classList.add('hidden');
            this.els['custom-pack-feedback'].textContent = '';
        }
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
        this.clearTouchInputs();
    }

    closeCustomPackModal() {
        const overlay = this.els['custom-pack-overlay'];
        this._customPackOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    _renderCupStandingsRows(container, standings) {
        if (!container) return;
        const list = Array.isArray(standings) ? standings : [];
        const frag = document.createDocumentFragment();
        list.forEach((row, idx) => {
            const rank = idx + 1;
            const rankClass = rank === 1 ? 'lb-rank-1' : (rank === 2 ? 'lb-rank-2' : (rank === 3 ? 'lb-rank-3' : 'lb-rank-n'));
            const el = document.createElement('div');
            el.className = `cup-table-grid ${row.isPlayer ? 'finish-lb-row-you' : 'finish-lb-row'} px-2 py-1.5 text-[11px]`;
            const s1 = row.stagePoints && row.stagePoints[0] !== null ? row.stagePoints[0] : '-';
            const s2 = row.stagePoints && row.stagePoints[1] !== null ? row.stagePoints[1] : '-';
            const s3 = row.stagePoints && row.stagePoints[2] !== null ? row.stagePoints[2] : '-';
            el.innerHTML = `
                <div class="flex items-center">
                    <span class="lb-rank-badge ${rankClass} px-1.5 py-0.5 text-[10px] leading-none">#${rank}</span>
                </div>
                <div class="flex items-center gap-1.5 min-w-0">
                    <span class="w-2 h-2 shrink-0" style="background:${escapeUIHtml((row.spec && row.spec.colorHex) || '#06b6d4')};"></span>
                    <span class="font-mono-tech font-bold ${row.isPlayer ? 'text-[#ffd54f]' : 'text-white'} truncate">${escapeUIHtml(row.driverTag)}</span>
                    ${row.isPlayer ? '<span class="badge-you shrink-0">YOU</span>' : ''}
                    ${row.scholarCount > 0 ? '<span class="ui3-scholar-pill shrink-0">SCHOLAR</span>' : ''}
                </div>
                <span class="text-right font-mono-tech text-slate-300">${s1}</span>
                <span class="text-right font-mono-tech text-slate-300">${s2}</span>
                <span class="text-right font-mono-tech text-slate-300">${s3}</span>
                <span class="text-right font-mono-tech font-extrabold text-[#fbbf24]">${row.totalPoints}</span>
            `;
            frag.appendChild(el);
        });
        container.innerHTML = '';
        container.appendChild(frag);
    }

    showServicePark(cupData) {
        const overlay = this.els['service-park-overlay'];
        if (!overlay || !cupData) return;
        this._serviceParkOpen = true;
        this._cupPodiumOpen = false;
        const summary = cupData.lastStageSummary || {};
        if (this.els['sp-stage-subtitle']) {
            this.els['sp-stage-subtitle'].textContent = `STAGE ${summary.stageNum || 1}/3 COMPLETE · ${summary.stageName || 'BORNEO CLASSIC'} · P${summary.playerRank || 1} (+${summary.playerPointsEarned || 0} PTS)`;
        }
        if (this.els['sp-scholar-bonus']) {
            this.els['sp-scholar-bonus'].classList.toggle('hidden', !summary.scholarEarned);
        }
        if (this.els['sp-credits-badge']) {
            this.els['sp-credits-badge'].textContent = `${cupData.repairCredits || 0} CR AVAILABLE`;
        }
        const hull = Math.max(0, Math.min(100, Math.round(cupData.hullHp || 100)));
        if (this.els['sp-hull-pct']) {
            this.els['sp-hull-pct'].textContent = `${hull}%`;
        }
        this._setBarFill(this.els['sp-hull-bar'], hull, hull <= 35 ? 'a8-fill-danger' : 'a8-fill-green');
        if (this.els['sp-gate-note']) {
            this.els['sp-gate-note'].textContent = `Earned +${summary.earnedCredits || 0} repair credits from ${summary.mathCorrect || 0}/${summary.mathTotal || 0} gates (${summary.accPct || 100}%).`;
        }
        const canRepair = (cupData.repairCredits || 0) > 0 && hull < 100;
        if (this.els['btn-cup-repair-step']) {
            this.els['btn-cup-repair-step'].disabled = !canRepair;
            this.els['btn-cup-repair-step'].classList.toggle('opacity-50', !canRepair);
        }
        if (this.els['btn-cup-repair-max']) {
            this.els['btn-cup-repair-max'].disabled = !canRepair;
            this.els['btn-cup-repair-max'].classList.toggle('opacity-50', !canRepair);
        }
        if (this.els['sp-next-stage-label'] && cupData.nextStage) {
            this.els['sp-next-stage-label'].textContent = `STAGE ${cupData.nextStage.stageNum}/3 · ${uiGetStageShortLabel(cupData.nextStage.stageId)} · ${uiGetWeatherShortLabel(cupData.nextStage.weatherId)}`;
        }
        this._renderCupStandingsRows(this.els['sp-standings-list'], cupData.standings);
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
    }

    closeServicePark() {
        const overlay = this.els['service-park-overlay'];
        this._serviceParkOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    showCupPodium(cupData) {
        const overlay = this.els['cup-podium-overlay'];
        if (!overlay || !cupData) return;
        this.closeServicePark();
        this._cupPodiumOpen = true;
        const standings = Array.isArray(cupData.standings) ? cupData.standings : [];
        const playerIdx = standings.findIndex(r => r.isPlayer);
        const playerRank = playerIdx >= 0 ? playerIdx + 1 : 1;
        const playerRow = playerIdx >= 0 ? standings[playerIdx] : standings[0];

        if (this.els['cup-podium-headline']) {
            this.els['cup-podium-headline'].textContent = playerRank === 1
                ? 'SABAH CUP CHAMPION!'
                : `${ordinalRank(playerRank)} OVERALL!`;
        }
        if (this.els['cup-podium-pts-pill'] && playerRow) {
            this.els['cup-podium-pts-pill'].textContent = `${playerRow.totalPoints} PTS${playerRow.scholarCount > 0 ? ` · ${playerRow.scholarCount}× SCHOLAR` : ''}`;
        }

        const top3El = this.els['cup-podium-top3'];
        if (top3El) {
            const podiumOrder = [
                { idx: 1, label: '2ND', cls: 'is-second' },
                { idx: 0, label: '1ST CHAMPION', cls: 'is-first' },
                { idx: 2, label: '3RD', cls: 'is-third' }
            ];
            top3El.innerHTML = podiumOrder.map(slot => {
                const r = standings[slot.idx];
                if (!r) return '<div></div>';
                return `
                    <div class="cup-podium-tile ${slot.cls} p-2.5 flex flex-col items-center text-center gap-1">
                        <span class="font-display italic text-xs font-black tracking-wider text-white uppercase">${slot.label}</span>
                        ${getCarCardThumbSvg(r.spec || VEHICLE_CATALOG[0])}
                        <span class="font-mono-tech text-xs font-extrabold ${r.isPlayer ? 'text-[#fbbf24]' : 'text-white'} truncate w-full">${escapeUIHtml(r.driverTag)}</span>
                        <span class="font-mono-tech text-[11px] font-bold text-[#22d3ee]">${r.totalPoints} PTS</span>
                    </div>
                `;
            }).join('');
        }

        this._renderCupStandingsRows(this.els['cup-podium-standings'], standings);
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
    }

    closeCupPodium() {
        const overlay = this.els['cup-podium-overlay'];
        this._cupPodiumOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    openChangelog() {
        this.closeRaceSetting();
        this.closeOpponentLineup();
        this.closeMultiplayerLobby();
        const overlay = this.els['changelog-overlay'];
        if (!overlay) return;
        this._changelogOpen = true;
        const ver = this._changelogFilter || 'all';
        const tabs = this.els['changelog-tabs'];
        if (tabs) {
            tabs.querySelectorAll('[data-cl-version]').forEach(b => {
                b.classList.toggle('is-active', b.getAttribute('data-cl-version') === ver);
            });
        }
        const body = this.els['changelog-body'];
        if (body) {
            body.innerHTML = changelogRenderReleasesHtml(ver);
            body.scrollTop = 0;
        }
        overlay.classList.remove('hidden');
        overlay.classList.add('flex');
        this.clearTouchInputs();
    }

    closeChangelog() {
        const overlay = this.els['changelog-overlay'];
        this._changelogOpen = false;
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    isExtremeWarningOpen() {
        return Boolean(this._extremeWarningPending);
    }

    openExtremeQualityWarning() {
        this._extremeWarningPending = true;
        const warnEl = this.els['extreme-gfx-warning'];
        if (warnEl) {
            warnEl.classList.remove('hidden');
            warnEl.classList.add('flex');
        }
        this._syncSettingsUI();
    }

    cancelExtremeQualityWarning() {
        if (!this._extremeWarningPending && this.els['extreme-gfx-warning'] && this.els['extreme-gfx-warning'].classList.contains('hidden')) {
            return;
        }
        this._extremeWarningPending = false;
        const warnEl = this.els['extreme-gfx-warning'];
        if (warnEl) {
            warnEl.classList.add('hidden');
            warnEl.classList.remove('flex');
        }
        this._syncSettingsUI();
    }

    confirmExtremeQualityActivation() {
        this._extremeWarningPending = false;
        const warnEl = this.els['extreme-gfx-warning'];
        if (warnEl) {
            warnEl.classList.add('hidden');
            warnEl.classList.remove('flex');
        }
        this._applyQualityPresetConfirmed('extreme');
    }

    _applyQualityPresetConfirmed(quality) {
        const cleanQ = EXTREME_GFX_normalizeQuality(quality, 'medium');
        this._settings.quality = cleanQ;
        this._settings.shadows = cleanQ !== 'low';
        this._saveSettings();
        this._syncSettingsUI();
        this._emitSettingsChange();
    }

    forceStepDownQuality(targetQuality = 'high', reason = '') {
        const cleanQ = EXTREME_GFX_normalizeQuality(targetQuality, 'high');
        this.cancelExtremeQualityWarning();
        this.setExtremeLowFpsHint(false);
        this._applyQualityPresetConfirmed(cleanQ);
        if (reason) {
            this.showEventBanner(reason, 'text-[#fbbf24]', 'border-[#f59e0b]');
        }
    }

    setExtremeLowFpsHint(visible) {
        const show = Boolean(visible && this._settings && this._settings.quality === 'extreme');
        this._extremeLowFpsHintVisible = show;
        const el = this.els['hud-extreme-stepdown'];
        if (el) {
            el.classList.toggle('hidden', !show);
            el.classList.toggle('flex', show);
        }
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
        if (this._extremeWarningPending) {
            this.cancelExtremeQualityWarning();
        }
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
        const isOn = Boolean(autoGas);
        const changed = this._settings.autoGas !== isOn;
        this._settings.autoGas = isOn;
        const txt = isOn ? 'Auto-Gas: ON' : 'Auto-Gas: OFF';
        if (this.els['auto-label']) this.els['auto-label'].textContent = txt;
        if (this.els['hud-auto-label']) this.els['hud-auto-label'].textContent = txt;
        if (this.els['toggle-auto']) {
            this.els['toggle-auto'].classList.toggle('is-active', isOn);
            this.els['toggle-auto'].setAttribute('aria-pressed', isOn ? 'true' : 'false');
        }
        if (this.els['hud-auto-btn']) {
            this.els['hud-auto-btn'].classList.toggle('is-active', isOn);
            this.els['hud-auto-btn'].setAttribute('aria-pressed', isOn ? 'true' : 'false');
        }
        const settingBtn = this.els['setting-auto-gas'];
        if (settingBtn) {
            settingBtn.classList.toggle('is-active', isOn);
            settingBtn.classList.toggle('is-muted', !isOn);
            settingBtn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
            const inner = settingBtn.firstElementChild;
            if (inner) inner.textContent = isOn ? 'ON' : 'OFF';
            else settingBtn.textContent = isOn ? 'ON' : 'OFF';
        }
        if (changed) {
            this._saveSettings();
        }
    }

    setLapsLabel(totalLaps) {
        this._lastTotalLaps = Math.max(1, Number(totalLaps) || 3);
        const lapsGrid = this.els['race-laps-grid'];
        if (lapsGrid) {
            lapsGrid.querySelectorAll('[data-race-laps]').forEach(btn => {
                const active = Number(btn.dataset.raceLaps) === this._lastTotalLaps;
                btn.classList.toggle('is-active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
        }
        if (this.els['rs-summary-laps']) {
            this.els['rs-summary-laps'].textContent = `${this._lastTotalLaps} ${this._lastTotalLaps === 1 ? 'Lap' : 'Laps'}`;
        }
    }

    _syncMissedGatesAccordion() {
        const body = this.els['finish-missed-gates-body'];
        const btn = this.els['btn-toggle-missed-gates'];
        const chev = this.els['missed-gates-chevron'];
        if (body) {
            body.classList.toggle('hidden', !this._missedGatesExpanded);
            body.classList.toggle('flex', this._missedGatesExpanded);
        }
        if (btn) {
            btn.setAttribute('aria-expanded', this._missedGatesExpanded ? 'true' : 'false');
        }
        if (chev) {
            chev.style.transform = this._missedGatesExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
        }
    }

    _buildStandingsFromRacers(racers, laps, raceTime, isSpectator) {
        const list = Array.isArray(racers) ? racers : [];
        const sorted = list.slice().sort((a, b) => {
            if (Boolean(a.wrecked) !== Boolean(b.wrecked)) return a.wrecked ? 1 : -1;
            if (a.finished && b.finished) return (a.finishTime || 0) - (b.finishTime || 0);
            if (a.finished !== b.finished) return a.finished ? -1 : 1;
            return (b.totalDistance || 0) - (a.totalDistance || 0);
        });

        let prevTimeSec = Math.max(0.5, Number(raceTime) || 0);
        return sorted.map((r, idx) => {
            const spec = r.spec || VEHICLE_CATALOG[0];
            const isYou = Boolean(r.isPlayer && !isSpectator);
            const isRemote = Boolean(r.isRemoteHuman);
            const trackLen = (r.track && Number.isFinite(r.track.length) && r.track.length > 0)
                ? r.track.length
                : (this._lastTrackLength || 5500);
            const totalGoalDist = trackLen * Math.max(1, laps);

            let totalTimeSec = null;
            let isProjected = false;
            if (r.finished && Number.isFinite(r.finishTime) && r.finishTime > 0) {
                totalTimeSec = r.finishTime;
                prevTimeSec = Math.max(prevTimeSec, totalTimeSec);
            } else if (!r.wrecked) {
                const done = Math.max(1, Number(r.totalDistance) || 0);
                const rem = Math.max(0, totalGoalDist - done);
                const estSpeed = Math.max(18, (spec.topSpeedKmh / 3.6) * 0.72, done / Math.max(1, raceTime || 1));
                const rawProj = Math.max(raceTime || 0, prevTimeSec + 0.35, (raceTime || 0) + rem / estSpeed);
                totalTimeSec = rawProj;
                prevTimeSec = rawProj;
                isProjected = true;
            }

            const totalTimeMs = totalTimeSec !== null ? Math.round(totalTimeSec * 1000) : Number.MAX_SAFE_INTEGER;
            const bestLapSec = (Number.isFinite(r.bestLapTime) && r.bestLapTime > 0)
                ? r.bestLapTime
                : (totalTimeSec !== null ? totalTimeSec / Math.max(1, laps) : null);
            const bestLapMs = bestLapSec !== null ? Math.round(bestLapSec * 1000) : Number.MAX_SAFE_INTEGER;

            const fallbackName = isYou
                ? leaderboardStore.getDriverTag()
                : (OPPONENT_RIVAL_TAGS[idx] || `RIVAL_${idx + 1}`);
            const driverTag = sanitizeDriverTag(r.driverName || r.rivalName || fallbackName, fallbackName);

            return {
                id: isYou ? 'current_race_player' : `racer_${idx}_${spec.id}`,
                driverTag,
                carId: spec.id,
                carRosterIndex: spec.rosterIndex || 1,
                carName: spec.name,
                carShortName: spec.shortName || spec.name,
                drivetrain: spec.drivetrainShort || (spec.drivetrain ? spec.drivetrain.split('_')[0] : '4WD'),
                colorHex: spec.colorHex || '#8b9bb4',
                laps,
                totalTimeMs,
                bestLapMs,
                totalTimeSec,
                bestLapSec,
                topSpeedKmh: Math.round(r.maxSpeedReached || (spec.topSpeedKmh * 0.9)),
                isYou,
                isLive: isRemote || (isYou && this._finishIsMultiplayer),
                isAIPace: !isYou && !isRemote,
                isWrecked: Boolean(r.wrecked),
                isProjected,
                scholar: Boolean(isYou && r.finished && !r.wrecked && r.perfectGates)
            };
        });
    }

    populateEndStats({
        subtitle,
        title,
        playerRacer,
        racers = null,
        raceTime = 0,
        stageId = null,
        isSpectator = false,
        isMultiplayer = false,
        canRematch = false
    }) {
        const safeRacer = playerRacer || {};
        this._currentStageId = stageId || this._selectedStageId || 'borneo_classic';
        this._finishIsSpectator = Boolean(isSpectator);
        this._finishIsMultiplayer = Boolean(isMultiplayer);
        this._finishCanRematch = Boolean(canRematch);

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

        const isScholar = Boolean(
            !isSpectator
            && playerRacer
            && playerRacer.finished
            && !playerRacer.wrecked
            && playerRacer.perfectGates
        );
        if (this.els['finish-scholar-badge']) {
            this.els['finish-scholar-badge'].classList.toggle('hidden', !isScholar);
        }
        if (this.els['btn-finish-export-ghost']) {
            const showExport = Boolean(!isSpectator && !isMultiplayer && playerRacer && playerRacer.finished && !playerRacer.wrecked);
            this.els['btn-finish-export-ghost'].classList.toggle('hidden', !showExport);
        }
        if (this.els['finish-export-ghost-label']) {
            this.els['finish-export-ghost-label'].textContent = 'Export Ghost';
        }

        if (this.els['finish-subtitle']) this.els['finish-subtitle'].textContent = subtitle || 'BORNEOTREK STAGE COMPLETE';
        if (this.els['finish-rank-title']) this.els['finish-rank-title'].textContent = title || 'RACE COMPLETE';
        if (this.els['stat-math']) this.els['stat-math'].textContent = isSpectator ? 'TV MODE' : `${mathCorrect}/${totalQ} (${acc}%)`;
        if (this.els['stat-fuel']) this.els['stat-fuel'].textContent = isSpectator ? '--' : `${Math.round(safeRacer.fuel || 0)}% (${safeRacer.fuelBottlesCollected || 0})`;
        if (this.els['stat-time']) this.els['stat-time'].textContent = formatTime(finalTime);
        if (this.els['stat-speed']) this.els['stat-speed'].textContent = `${Math.round(safeRacer.maxSpeedReached || 0)} KM/H`;
        if (this.els['stat-best-lap']) this.els['stat-best-lap'].textContent = bestLapSec !== null ? formatTime(bestLapSec) : '--:--.--';
        if (this.els['stat-avg-speed']) this.els['stat-avg-speed'].textContent = `${Math.round(avgSpeedKmh)} KM/H`;

        const spec = safeRacer.spec || VEHICLE_CATALOG[0];
        const carNum = String(spec.rosterIndex || 1).padStart(2, '0');
        const drivetrain = spec.drivetrainShort || (spec.drivetrain ? spec.drivetrain.split('_')[0] : '4WD');
        if (this.els['finish-car-pill']) {
            const inner = this.els['finish-car-pill'].firstElementChild;
            const label = isSpectator
                ? `PROJECTOR BROADCAST · ${uiGetStageShortLabel(this._currentStageId)}`
                : `[${carNum}] ${spec.shortName || spec.name} · ${drivetrain}`;
            if (inner) inner.textContent = label;
            else this.els['finish-car-pill'].textContent = label;
        }

        // Actual active racers standings
        if (Array.isArray(racers) && racers.length > 0) {
            this._finishActiveStandings = this._buildStandingsFromRacers(racers, laps, raceTime, isSpectator);
            this._currentRaceRivals = [];
        } else {
            this._finishActiveStandings = null;
            this._currentRaceRivals = createCurrentRaceMockupRivals(laps, spec.id);
        }

        // Missed Gates Review Accordion
        const missedSec = this.els['finish-missed-gates-section'];
        const missedLabel = this.els['missed-gates-label'];
        const missedBody = this.els['finish-missed-gates-body'];
        const missedGates = (!isSpectator && Array.isArray(safeRacer.gateHistory))
            ? safeRacer.gateHistory.filter(g => g && !g.correct)
            : [];
        this._missedGatesExpanded = false;
        this._syncMissedGatesAccordion();
        if (missedSec && missedBody && missedLabel) {
            if (missedGates.length > 0) {
                missedSec.classList.remove('hidden');
                missedSec.classList.add('flex');
                missedLabel.textContent = `REVIEW MISSED GATES (${missedGates.length})`;
                missedBody.innerHTML = missedGates.map((g, idx) => `
                    <div class="bg-[#0b0e14] border border-white/10 border-l-2 border-l-rose-500 px-2.5 py-1.5 flex flex-col gap-0.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="font-display text-[10px] font-bold text-white">#${idx + 1} · ${escapeUIHtml(g.prompt)}</span>
                            <div class="flex items-center gap-2 font-mono-tech text-[9px] font-extrabold">
                                <span class="text-rose-400">YOURS: ${escapeUIHtml(g.chosen ?? '--')}</span>
                                <span class="text-emerald-400">ANS: ${escapeUIHtml(g.answer)}</span>
                            </div>
                        </div>
                        ${g.explanation ? `<div class="font-mono-tech text-[9px] text-[#8b9bb4]">${escapeUIHtml(g.explanation)}</div>` : ''}
                    </div>
                `).join('');
            } else {
                missedSec.classList.add('hidden');
                missedSec.classList.remove('flex');
                missedBody.innerHTML = '';
            }
        }

        // Submit Bar & Rematch Button visibility
        const submitBar = this.els['finish-submit-bar'];
        const submitBtn = this.els['btn-submit-score'];
        const rematchBtn = this.els['btn-mp-rematch'];
        const restartBtn = this.els['btn-restart-finish'];
        const finishInput = this.els['finish-driver-input'];
        const rankEl = this.els['stat-lb-rank'];

        if (rematchBtn) {
            rematchBtn.classList.toggle('hidden', !(isMultiplayer && canRematch));
        }
        if (restartBtn) {
            restartBtn.classList.toggle('hidden', Boolean(isMultiplayer));
        }

        if (!isSpectator && playerRacer && playerRacer.finished && !playerRacer.wrecked) {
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
                stageId: this._currentStageId,
                laps,
                totalTimeMs,
                bestLapMs,
                totalTimeSec: totalTimeMs / 1000,
                bestLapSec: bestLapMs / 1000,
                topSpeedKmh: Math.min(500, Math.max(0, Math.round(playerRacer.maxSpeedReached || 0))),
                avgSpeedKmh: Math.max(0, Math.round(avgSpeedKmh)),
                rankInRace: this._lastPlayerRank || 1,
                mathCorrect,
                mathTotal: totalQ,
                scholar: isScholar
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
                submitBtn.classList.remove('hidden');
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
                submitBtn.classList.toggle('hidden', isSpectator || (isMultiplayer && canRematch));
                submitBtn.disabled = true;
                const inner = submitBtn.firstElementChild;
                if (inner) inner.innerHTML = `${ICONS.trophy}<span>DNF · UNRANKED</span>`;
            }
            if (rankEl) {
                rankEl.classList.remove('text-[#00e5ff]', 'text-[#ffb300]', 'text-emerald-400');
                rankEl.classList.add('text-rose-400');
                rankEl.textContent = isSpectator ? 'SPECTATOR SUMMARY' : 'DNF · NOT RANKED';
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
            stageId: this._currentStageId,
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
                const updatedList = leaderboardStore.getSortedEntries('all', this._currentStageId);
                const idx = updatedList.findIndex(e => e.id === runId || (recorded.entry.firestoreId && e.firestoreId === recorded.entry.firestoreId));
                const globalLabel = idx >= 0
                    ? `STAGE RANK #${idx + 1}`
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
        const noteEl = this.els['finish-standings-note'];
        if (!listEl) return;

        const laps = this._pendingFinishRun ? this._pendingFinishRun.laps : (this._lastTotalLaps || 3);
        const stageLabel = uiGetStageShortLabel(this._currentStageId);
        if (lapBadgeEl) lapBadgeEl.textContent = `${laps}L · ${stageLabel}`;
        if (noteEl) {
            noteEl.innerHTML = this._finishIsMultiplayer
                ? 'MULTIPLAYER GRID · <span class="text-[#00e5ff] font-bold">LIVE + AI BACKFILL</span>'
                : 'SINGLE-RACE STANDINGS · <span class="text-slate-300 font-bold">PLAYER VS DRAFTED BOTS</span>';
        }

        let rows;
        if (Array.isArray(this._finishActiveStandings) && this._finishActiveStandings.length > 0) {
            const typedTag = (!this._finishIsSpectator && this.els['finish-driver-input'])
                ? sanitizeDriverTag(this.els['finish-driver-input'].value, leaderboardStore.getDriverTag())
                : leaderboardStore.getDriverTag();
            rows = this._finishActiveStandings.map(row => (
                row.isYou ? { ...row, driverTag: typedTag } : { ...row }
            ));
        } else {
            if (!this._currentRaceRivals || this._currentRaceRivals.length === 0) {
                const specId = this._pendingFinishRun ? this._pendingFinishRun.carId : null;
                this._currentRaceRivals = createCurrentRaceMockupRivals(laps, specId);
            }
            rows = this._currentRaceRivals.map(r => ({ ...r, isYou: false, isAIPace: true }));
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
        }

        const playerIdx = rows.findIndex(r => r.isYou);
        if (playerIdx >= 0 && this.els['finish-rank-title'] && !this._finishIsSpectator && (!this._pendingFinishRun || this._pendingFinishRun.laps)) {
            if (this._pendingFinishRun) {
                this.els['finish-rank-title'].textContent = `${ordinalRank(playerIdx + 1)}!`;
            }
        }

        const frag = document.createDocumentFragment();
        rows.forEach((row, idx) => {
            const rank = idx + 1;
            const rankClass = rank === 1 ? 'lb-rank-1' : (rank === 2 ? 'lb-rank-2' : (rank === 3 ? 'lb-rank-3' : 'lb-rank-n'));
            const carNum = String(row.carRosterIndex || 1).padStart(2, '0');
            const rowClass = row.isYou ? 'finish-lb-row-you' : (row.isLive ? 'finish-lb-row' : 'finish-lb-row-ai');

            let badgeHtml = '';
            if (row.isYou) {
                badgeHtml = '<span class="badge-you shrink-0">YOU</span>';
            } else if (row.isLive) {
                badgeHtml = '<span class="font-mono-tech text-[8px] font-black px-1 py-0.5 bg-[#00e5ff]/20 border border-[#00e5ff]/55 text-[#00e5ff] shrink-0">LIVE</span>';
            } else if (row.isAIPace) {
                badgeHtml = '<span class="badge-ai-pace shrink-0">AI</span>';
            }

            const totalLabel = row.isWrecked
                ? 'DNF'
                : (row.totalTimeSec !== null ? `${row.isProjected ? '~' : ''}${formatTime(row.totalTimeSec)}` : '--:--.--');
            const bestLabel = row.bestLapSec !== null ? formatTime(row.bestLapSec) : '--:--.--';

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
                    ${row.scholar ? '<span class="ui3-scholar-pill shrink-0">SCHOLAR</span>' : ''}
                </div>
                <div class="hidden sm:flex items-center gap-1 min-w-0">
                    <span class="w-2 h-1.5 a8-skew inline-block shrink-0 border border-white/20" style="background:${escapeUIHtml(row.colorHex || '#8b9bb4')};"></span>
                    <span class="font-mono-tech text-[9px] font-extrabold text-[#ff4d00] shrink-0">[${carNum}]</span>
                    <span class="font-display text-[9px] font-bold text-slate-200 truncate uppercase">${escapeUIHtml(row.carShortName || row.carName)}</span>
                    <span class="font-mono-tech text-[8px] text-[#8b9bb4] shrink-0">· ${escapeUIHtml(row.drivetrain)}</span>
                </div>
                <div class="text-right font-mono-tech font-extrabold ${row.isYou ? 'text-[#ffb300]' : 'text-[#00e5ff]'}">${totalLabel}</div>
                <div class="text-right font-mono-tech font-bold text-slate-200">${bestLabel}</div>
                <div class="text-right font-mono-tech text-[9px] text-slate-300 hidden sm:block">${row.topSpeedKmh} <span class="text-[#8b9bb4] text-[8px]">KM/H</span></div>
            `;
            frag.appendChild(el);
        });

        listEl.innerHTML = '';
        listEl.appendChild(frag);
    }

    updateHUD({ playerRacer, racers, track, totalLaps, raceTime, playerRank, ghostState = null, gateMarkers = null, cupStageNum = 0 }) {
        if (this.els['hud-cup-badge']) {
            const inCup = Number(cupStageNum) >= 1;
            this.els['hud-cup-badge'].classList.toggle('hidden', !inCup);
            if (inCup) {
                this.els['hud-cup-badge'].textContent = `CUP S${cupStageNum}/3`;
            }
        }
        if (track && Number.isFinite(track.length) && track.length > 0) {
            this._lastTrackLength = track.length;
        }
        if (this._spectatorMode) {
            if (track && racers) {
                this.drawMinimap(track, racers, { ghostState, gateMarkers });
            }
            return;
        }
        if (!playerRacer) return;
        const e = this.els;

        this._lastTotalLaps = Math.max(1, Number(totalLaps) || this._lastTotalLaps || 3);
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
        if (e['desktop-key-hints'] && Number(raceTime) >= 4.0) {
            e['desktop-key-hints'].classList.add('ui3-hints-faded');
        }
        if (e['hud-surface'] && playerRacer.currentSurface) e['hud-surface'].textContent = playerRacer.currentSurface.label;
        if (e['surface-dot'] && playerRacer.currentSurface) e['surface-dot'].style.backgroundColor = playerRacer.currentSurface.dot;

        const totalMath = playerRacer.mathCorrect + playerRacer.mathWrong;
        if (e['hud-math-score']) e['hud-math-score'].textContent = `${playerRacer.mathCorrect}/${totalMath}`;

        const streak = Number(playerRacer.gateStreak) || 0;
        if (e['hud-gate-streak']) {
            e['hud-gate-streak'].classList.toggle('hidden', streak < 1);
            if (streak >= 1) {
                e['hud-gate-streak'].textContent = `${streak}X`;
                e['hud-gate-streak'].classList.toggle('text-[#e879f9]', streak >= 3);
                e['hud-gate-streak'].classList.toggle('text-[#fbbf24]', streak < 3);
            }
        }

        const shockRem = Number(playerRacer.shockwaveTimer) || 0;
        if (e['hud-shockwave-banner']) {
            const showShock = shockRem > 0;
            e['hud-shockwave-banner'].classList.toggle('hidden', !showShock);
            e['hud-shockwave-banner'].classList.toggle('flex', showShock);
            if (showShock) {
                if (e['hud-shockwave-label']) {
                    e['hud-shockwave-label'].textContent = `SHOCKWAVE ${Math.max(3, streak)}X!`;
                }
                if (e['hud-shockwave-timer']) {
                    e['hud-shockwave-timer'].textContent = `IMMUNE · ${shockRem.toFixed(1)}s`;
                }
                if (e['hud-shockwave-fill']) {
                    const pctShock = Math.max(0, Math.min(100, (shockRem / 3.0) * 100));
                    e['hud-shockwave-fill'].style.width = `${pctShock.toFixed(1)}%`;
                }
            }
        }

        const isReversing = playerRacer.speed < -0.5;
        const kmh = Math.round(Math.abs(playerRacer.speed) * 3.6);
        if (e['hud-speed']) e['hud-speed'].textContent = kmh;

        const topKmh = playerRacer.spec.topSpeedKmh;
        const stallRem = Number(playerRacer.gatePenaltyTimer) || 0;
        if (e['hud-rpm-arc']) {
            const speedRatio = Math.max(0, Math.min(1, kmh / Math.max(80, topKmh)));
            e['hud-rpm-arc'].style.strokeDashoffset = (UI3_SPEED_ARC_LEN * (1 - speedRatio)).toFixed(1);
            const arcColor = (stallRem > 0 || speedRatio > 0.90)
                ? '#f43f5e'
                : ((speedRatio > 0.70 || playerRacer.nitroState > 0) ? '#f97316' : '#06b6d4');
            e['hud-rpm-arc'].setAttribute('stroke', arcColor);
        }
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
                ? 'E-Drv'
                : (playerRacer.spec.isHybrid ? 'E-Trq' : (playerRacer.spec.isTurbo ? 'Turbo' : 'VVT'));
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
                e['fuel-label'].textContent = 'Fuel';
                e['fuel-row'].classList.remove('fuel-low-pulse');
            } else {
                this._setBarFill(e['fuel-fill'], fuelPct, 'a8-fill-danger');
                e['fuel-label'].textContent = 'Low!';
                e['fuel-row'].classList.add('fuel-low-pulse');
            }
        }

        const pct = Math.round(playerRacer.nitro);
        if (e['nitro-pct']) e['nitro-pct'].textContent = `${pct}%`;

        if (e['nitro-label'] && e['nitro-fill'] && e['bars-panel'] && e['shockwave-vignette']) {
            if (stallRem > 0) {
                e['nitro-label'].textContent = `STALL · ${stallRem.toFixed(1)}s`;
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-danger');
                e['bars-panel'].classList.remove('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            } else if (playerRacer.nitroState === 2) {
                e['nitro-label'].textContent = 'Shockwave';
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-shockwave');
                e['bars-panel'].classList.add('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '1';
            } else if (pct >= 98) {
                e['nitro-label'].textContent = 'Shockwave Ready';
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-shockwave');
                e['bars-panel'].classList.add('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            } else if (playerRacer.nitroState === 1) {
                e['nitro-label'].textContent = 'Nitro';
                this._setBarFill(e['nitro-fill'], pct, 'a8-fill-orange');
                e['bars-panel'].classList.remove('shockwave-ready');
                e['shockwave-vignette'].style.opacity = '0';
            } else {
                e['nitro-label'].textContent = 'Nitro';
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
            boostBtn.classList.toggle('is-depleted', stallRem > 0 || (playerRacer.nitroState === 0 && pct < 12));
            boostBtn.classList.toggle('is-boosting', stallRem <= 0 && playerRacer.nitroState === 1);
            boostBtn.classList.toggle('is-shockwave', stallRem <= 0 && playerRacer.nitroState === 2);
            boostBtn.classList.toggle('is-shockwave-ready', stallRem <= 0 && playerRacer.nitroState === 0 && pct >= 98);
        }
        if (boostSub) {
            if (stallRem > 0) boostSub.textContent = 'LOCKED';
            else if (playerRacer.nitroState === 2) boostSub.textContent = 'SHOCKWAVE';
            else if (playerRacer.nitroState === 1) boostSub.textContent = 'BOOSTING';
            else if (pct >= 98) boostSub.textContent = 'READY';
            else boostSub.textContent = `${pct}%`;
        }

        this.drawMinimap(track, racers, { ghostState, gateMarkers });
    }

    drawMinimap(track, racers, extras = {}) {
        const minimapCanvas = this.els['minimap-canvas'];
        const minimapCtx = this.minimapCtx;
        if (!minimapCanvas || !minimapCtx || !track) return;

        const w = minimapCanvas.width;
        const h = minimapCanvas.height;
        minimapCtx.clearRect(0, 0, w, h);
        minimapCtx.fillStyle = 'rgba(11, 15, 23, 0.72)';
        minimapCtx.fillRect(0, 0, w, h);

        const pad = 14;
        const spanX = Math.max(1, track.maxX - track.minX);
        const spanZ = Math.max(1, track.maxZ - track.minZ);
        const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
        const offX = (w - spanX * scale) * 0.5;
        const offZ = (h - spanZ * scale) * 0.5;
        const mapX = x => offX + (x - track.minX) * scale;
        const mapZ = z => offZ + (z - track.minZ) * scale;
        const getPt = sVal => (typeof track.getTrackPointAt === 'function'
            ? track.getTrackPointAt(sVal)
            : track.getFrameAt(sVal).pos);

        // 1. Crisp outer track casing using active stage spline
        minimapCtx.beginPath();
        for (let i = 0; i <= MINIMAP_SPLINE_SAMPLES; i++) {
            const sVal = (i / MINIMAP_SPLINE_SAMPLES) * track.length;
            const p = getPt(sVal);
            const px = mapX(p.x);
            const pz = mapZ(p.z);
            if (i === 0) minimapCtx.moveTo(px, pz);
            else minimapCtx.lineTo(px, pz);
        }
        minimapCtx.closePath();
        minimapCtx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        minimapCtx.lineWidth = 6.5;
        minimapCtx.lineJoin = 'round';
        minimapCtx.stroke();

        // 2. Surface-tinted inner spline segments
        minimapCtx.lineWidth = 3.2;
        minimapCtx.lineCap = 'round';
        const segStep = Math.max(1, Math.floor(TRACK_SAMPLES / MINIMAP_SPLINE_SAMPLES));
        for (let i = 0; i < TRACK_SAMPLES; i += segStep) {
            const f0 = track.frames[i];
            const f1 = track.frames[(i + segStep) % TRACK_SAMPLES];
            minimapCtx.beginPath();
            minimapCtx.moveTo(mapX(f0.pos.x), mapZ(f0.pos.z));
            minimapCtx.lineTo(mapX(f1.pos.x), mapZ(f1.pos.z));
            minimapCtx.strokeStyle = f0.surface ? f0.surface.color : '#94a3b8';
            minimapCtx.stroke();
        }

        // 3. Sector ticks (S1, S2)
        [track.length / 3, (track.length * 2) / 3].forEach(secS => {
            const sf = track.getFrameAt(secS);
            const sx = mapX(sf.pos.x);
            const sz = mapZ(sf.pos.z);
            minimapCtx.beginPath();
            minimapCtx.arc(sx, sz, 2.1, 0, Math.PI * 2);
            minimapCtx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            minimapCtx.fill();
        });

        // 4. Start / Finish perpendicular tick at s = 0
        const startFrame = track.getFrameAt(0);
        const sfX = mapX(startFrame.pos.x);
        const sfZ = mapZ(startFrame.pos.z);
        const rx = startFrame.right.x;
        const rz = startFrame.right.z;
        const rLen = Math.hypot(rx, rz) || 1;
        const nx = (rx / rLen) * 6.5;
        const nz = (rz / rLen) * 6.5;
        minimapCtx.beginPath();
        minimapCtx.moveTo(sfX - nx, sfZ - nz);
        minimapCtx.lineTo(sfX + nx, sfZ + nz);
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.lineWidth = 2.6;
        minimapCtx.stroke();

        // 5. Classroom Gate Markers
        const markers = Array.isArray(extras.gateMarkers) && extras.gateMarkers.length > 0
            ? extras.gateMarkers
            : [{ s: Math.min(180, track.length * 0.04), state: 'active' }];
        for (let m = 0; m < markers.length; m++) {
            const gm = markers[m];
            const gp = getPt(gm.s);
            const gx = mapX(gp.x);
            const gz = mapZ(gp.z);
            minimapCtx.fillStyle = gm.state === 'correct'
                ? '#10b981'
                : (gm.state === 'wrong' ? '#f43f5e' : '#fbbf24');
            minimapCtx.fillRect(gx - 2.6, gz - 2.6, 5.2, 5.2);
        }

        // 6. Rivals
        const safeRacers = Array.isArray(racers) ? racers : [];
        let playerRef = null;
        for (let i = safeRacers.length - 1; i >= 0; i--) {
            const r = safeRacers[i];
            if (!r) continue;
            if (r.isPlayer) {
                playerRef = r;
                continue;
            }
            const pos = getPt(r.s);
            minimapCtx.beginPath();
            minimapCtx.arc(mapX(pos.x), mapZ(pos.z), r.isRemoteHuman ? 3.8 : 2.8, 0, Math.PI * 2);
            minimapCtx.fillStyle = r.isRemoteHuman ? '#fbbf24' : '#38bdf8';
            minimapCtx.fill();
        }

        // 7. Active Ghost Dot (Cyan fill + Amber ring)
        const gs = extras.ghostState;
        if (gs && gs.active) {
            const gPos = getPt(gs.s);
            const gx = mapX(gPos.x);
            const gz = mapZ(gPos.z);
            minimapCtx.beginPath();
            minimapCtx.arc(gx, gz, 4.2, 0, Math.PI * 2);
            minimapCtx.fillStyle = gs.isImported ? '#f59e0b' : '#06b6d4';
            minimapCtx.fill();
            minimapCtx.strokeStyle = gs.isImported ? '#06b6d4' : '#fde047';
            minimapCtx.lineWidth = 1.6;
            minimapCtx.stroke();
        }

        // 8. Player Dot on top (Orange fill + White ring)
        if (playerRef) {
            const pPos = getPt(playerRef.s);
            const px = mapX(pPos.x);
            const pz = mapZ(pPos.z);
            minimapCtx.beginPath();
            minimapCtx.arc(px, pz, 4.8, 0, Math.PI * 2);
            minimapCtx.fillStyle = '#f97316';
            minimapCtx.fill();
            minimapCtx.strokeStyle = '#ffffff';
            minimapCtx.lineWidth = 1.8;
            minimapCtx.stroke();
        }
    }
}

export const ui = new BorneoUI();
