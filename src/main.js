import { VEHICLE_CATALOG, srgb } from './data/catalog.js';
import { SABAH_STAGES, WEATHER_PRESETS, getStageById, getWeatherById } from './data/stages.js';
import {
    GATE_PACKS,
    normalizeGatePackId,
    CUSTOM_PACK_setRemoteRoomPack,
    CUSTOM_PACK_clearRemoteRoomPack,
    CUSTOM_PACK_buildRoomPayload
} from './data/gatePacks.js';
import { multiplayerSession } from './net/multiplayer.js';
import { audio } from './audio/index.js';
import { setMaxTextureAnisotropy } from './world/textures.js';
import {
    EXTREME_GFX_normalizeQuality,
    EXTREME_GFX_getProfile,
    EXTREME_GFX_probeCapabilities,
    EXTREME_GFX_computeSafeDpr,
    EXTREME_GFX_setActiveQuality,
    EXTREME_GFX_getVehicleDetailConfig,
    EXTREME_GFX_applyVehicleQualityToRoot
} from './world/extremeGraphics.js';
import {
    REALISM_PBR_createWeatherEnvMap,
    REALISM_PBR_disposeEnvCache,
    REALISM_PBR_applyToneAndColorGrade,
    REALISM_PBR_attachColorGrade,
    REALISM_PBR_WetPlanarReflector
} from './world/realismPbr.js';
import {
    REALISM_LIGHT_updateVehicleContactAO,
    REALISM_LIGHT_updateCanopyShadow,
    REALISM_LIGHT_updateFoliageRim
} from './world/realismLighting.js';
import {
    REALISM_FX_WheelParticlePool,
    REALISM_FX_computeSpeedEffect,
    REALISM_FX_RadialBlurPass
} from './world/realismFx.js';
import { V4_LAMP_updateOverlayRig } from './models/lampOverlays.js';
import { TrackSystem, buildBorneoWorld, MathGateSystem, ParticleSystem } from './world/track.js';
import { Racer } from './physics/racer.js';
import {
    GHOST_store,
    GHOST_Recorder,
    GHOST_Actor,
    GHOST_interpolateTimeAtDistance,
    GHOST_exportPayloadString
} from './physics/ghost.js';
import { ui, ordinalRank, formatTime } from './ui/index.js';
import { leaderboardStore } from './ui/leaderboard.js';

function showBootFallbackOverlay(title, message) {
    const host = document.getElementById('game-container') || document.body;
    if (!host) return;
    const existing = document.getElementById('boot-fallback-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'boot-fallback-overlay';
    overlay.style.cssText = [
        'position:absolute',
        'inset:0',
        'z-index:9999',
        'display:flex',
        'flex-direction:column',
        'align-items:center',
        'justify-content:center',
        'padding:24px',
        'text-align:center',
        'background:radial-gradient(circle at center, #1b1442 0%, #070a24 100%)',
        'color:#f8fafc',
        'font-family:system-ui, -apple-system, sans-serif'
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
        'max-width:420px',
        'padding:24px',
        'border-radius:16px',
        'border:1px solid rgba(255,255,255,0.18)',
        'background:rgba(15,23,42,0.88)',
        'box-shadow:0 20px 50px rgba(0,0,0,0.55)'
    ].join(';');

    const h2 = document.createElement('h2');
    h2.textContent = title;
    h2.style.cssText = 'margin:0 0 10px;font-size:20px;font-weight:800;letter-spacing:0.04em;color:#fbbf24;';

    const p = document.createElement('p');
    p.textContent = message;
    p.style.cssText = 'margin:0 0 18px;font-size:14px;line-height:1.5;color:#cbd5e1;';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'RELOAD PAGE';
    btn.style.cssText = [
        'padding:10px 20px',
        'border:none',
        'border-radius:10px',
        'background:#f97316',
        'color:#ffffff',
        'font-weight:700',
        'font-size:14px',
        'cursor:pointer'
    ].join(';');
    btn.addEventListener('click', () => window.location.reload());

    card.appendChild(h2);
    card.appendChild(p);
    card.appendChild(btn);
    overlay.appendChild(card);
    host.appendChild(overlay);
}

const isTouchDevice = () => (typeof window !== 'undefined')
    && ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
        || 'ontouchstart' in window
        || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));

const isOperaMobile = () => {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isOperaUA = /OPR|Opera/i.test(ua);
    return isOperaUA && (isTouchDevice() || /Mobi|Android/i.test(ua));
};

function replaceCanvasElement(oldCanvas) {
    if (!oldCanvas) return null;
    const fresh = oldCanvas.cloneNode(false);
    if (oldCanvas.parentNode) {
        oldCanvas.parentNode.replaceChild(fresh, oldCanvas);
    }
    return fresh;
}

function createSafeWebGLRenderer(initialCanvas, isMobile) {
    let activeCanvas = initialCanvas;
    const attempts = [
        canvas => new THREE.WebGLRenderer({
            canvas,
            antialias: !isMobile,
            powerPreference: 'high-performance',
            alpha: false,
            depth: true,
            stencil: false
        }),
        canvas => new THREE.WebGLRenderer({
            canvas,
            antialias: false,
            powerPreference: 'default',
            precision: 'mediump',
            alpha: false,
            depth: true,
            stencil: false,
            failIfMajorPerformanceCaveat: false
        }),
        canvas => {
            const ctxOpts = {
                alpha: false,
                depth: true,
                stencil: false,
                antialias: false,
                preserveDrawingBuffer: false,
                failIfMajorPerformanceCaveat: false
            };
            const context = canvas.getContext('webgl2', ctxOpts)
                || canvas.getContext('webgl', ctxOpts)
                || canvas.getContext('experimental-webgl', ctxOpts);
            if (!context) throw new Error('WebGL context unavailable');
            return new THREE.WebGLRenderer({
                canvas,
                context,
                antialias: false,
                precision: 'mediump'
            });
        }
    ];

    for (let i = 0; i < attempts.length; i++) {
        if (i > 0) {
            activeCanvas = replaceCanvasElement(activeCanvas);
            if (!activeCanvas) break;
        }
        try {
            const r = attempts[i](activeCanvas);
            const gl = r && typeof r.getContext === 'function' ? r.getContext() : null;
            if (r && gl) {
                return { renderer: r, canvas: activeCanvas };
            }
            if (r && typeof r.dispose === 'function') r.dispose();
        } catch (_) {
            // Fall through to next WebGL configuration
        }
    }
    return null;
}

function bootBorneoTrek() {
    const gameContainer = document.getElementById('game-container');
    const initialCanvas = document.getElementById('game-canvas');
    const fxCanvas = document.getElementById('fx-canvas');
    const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;

    if (!initialCanvas) {
        showBootFallbackOverlay('Canvas Missing', 'Unable to locate the game canvas element. Please reload the page.');
        return;
    }

    const isTouch = isTouchDevice();
    const isMobile = isTouch || isOperaMobile();

    const rendererBundle = createSafeWebGLRenderer(initialCanvas, isMobile);
    if (!rendererBundle) {
        showBootFallbackOverlay(
            'WebGL Unavailable',
            'Your browser or device could not initialize 3D WebGL graphics. Try enabling hardware acceleration or opening in Chrome/Safari.'
        );
        return;
    }

    const { renderer, canvas: gameCanvas } = rendererBundle;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = isTouch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

    const maxAniso = (renderer.capabilities && typeof renderer.capabilities.getMaxAnisotropy === 'function')
        ? renderer.capabilities.getMaxAnisotropy()
        : 4;
    setMaxTextureAnisotropy(maxAniso);

    let webglContextLost = false;
    let firstFrameChecked = false;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(srgb(0x211638).getHex(), 0.00225);

    // Procedural PMREMGenerator sky-dome environment reflection map (updated dynamically per weather)
    const canUseEnvMap = Boolean(
        renderer.capabilities && (
            renderer.capabilities.isWebGL2
            || (renderer.extensions && renderer.extensions.get('EXT_shader_texture_lod'))
        )
    );
    function refreshWeatherEnvironment(weatherCfg) {
        if (!canUseEnvMap) {
            scene.environment = null;
            return;
        }
        try {
            const envTex = REALISM_PBR_createWeatherEnvMap(renderer, weatherCfg);
            scene.environment = envTex || null;
        } catch (_) {
            scene.environment = null;
        }
    }
    scene.environment = null;

    function getSafeViewportSize() {
        let w = 0;
        let h = 0;
        let containerZero = false;
        if (gameContainer) {
            const rect = gameContainer.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                w = rect.width;
                h = rect.height;
            } else {
                containerZero = true;
            }
        }
        if (w <= 0 || h <= 0) {
            const vv = window.visualViewport;
            if (vv && vv.width > 0 && vv.height > 0) {
                w = vv.width;
                h = vv.height;
            }
        }
        if (w <= 0 || h <= 0) {
            const docEl = document.documentElement;
            if (docEl && docEl.clientWidth > 0 && docEl.clientHeight > 0) {
                w = docEl.clientWidth;
                h = docEl.clientHeight;
            }
        }
        if (w <= 0 || h <= 0) {
            w = window.innerWidth || 0;
            h = window.innerHeight || 0;
        }
        return {
            width: Math.max(1, Math.round(Number.isFinite(w) ? w : 1)),
            height: Math.max(1, Math.round(Number.isFinite(h) ? h : 1)),
            containerZero
        };
    }

    const initViewport = getSafeViewportSize();
    const camera = new THREE.PerspectiveCamera(66, initViewport.width / initViewport.height, 0.65, 3400);

    const hemiLight = new THREE.HemisphereLight(srgb(0xa78bfa), srgb(0x166534), 0.95);
    hemiLight.userData.lightRole = 'hemi';
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(srgb(0xffa45b), 1.95);
    sunLight.userData.lightRole = 'sun';
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = isTouch ? 1024 : 2048;
    sunLight.shadow.mapSize.height = isTouch ? 1024 : 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 260;
    const d = 68;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0012;
    sunLight.shadow.normalBias = 0.065;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const fillLight = new THREE.DirectionalLight(srgb(0x818cf8), 0.58);
    fillLight.userData.lightRole = 'fill';
    fillLight.position.set(-180, 75, 220);
    scene.add(fillLight);

    const garageKeyLight = new THREE.PointLight(srgb(0xfff1dc), 2.1, 24, 1.35);
    scene.add(garageKeyLight);
    const garageRimLight = new THREE.PointLight(srgb(0xff944d), 1.5, 22, 1.4);
    scene.add(garageRimLight);

    // Application State
    let gameState = 'MENU';
    let selectedCarIndex = 0;
    let activeCategory = 'all';
    const lapChoices = [1, 2, 3, 5];
    let lapChoiceIdx = 2;
    let totalLaps = lapChoices[lapChoiceIdx];
    let autoGas = true;
    let touchModeActive = isTouch;
    let cameraMode = 0;
    const COUNTDOWN_DURATION = 3.2;
    let countdownTimer = 0;
    let lastCountNum = 4;
    let goHideTimer = null;
    let resultsModalTimer = null;
    let orientationBlocked = false;
    let raceTime = 0;
    let camShake = 0;
    let showcaseAngle = 0.58;
    let isDraggingShowcase = false;
    let dragLastX = 0;

    let racers = [];
    let playerRacer = null;
    let currentBotEntries = null;

    let currentStageId = SABAH_STAGES[0] ? SABAH_STAGES[0].id : 'borneo_classic';
    let currentWeatherId = WEATHER_PRESETS[0] ? WEATHER_PRESETS[0].id : 'dusk';
    let currentGatePackId = GATE_PACKS[0] ? GATE_PACKS[0].id : 'math_junior';
    let currentStageCfg = getStageById(currentStageId);
    let currentWeatherCfg = getWeatherById(currentWeatherId);

    // Multiplayer & Projector Spectator Broadcast state
    let mpRoomUnsub = null;
    let lastMpStartAt = 0;
    let mpBroadcastAccum = 0;
    let mpFinishedSent = false;
    let mpHostFinishWaitTimer = 0;
    let mpRoomClosedForRace = false;
    let mpSlotMap = new Map();
    const mpAiSlotMap = new Map();
    let mpAiBroadcastAccum = 0;
    let mpAutoAiFill = true;
    let mpRequestedAiCount = 5;
    let isSpectatorMode = false;
    let spectatorCamMode = 'auto'; // 'auto' | 'heli' | 'driver'
    let spectatorTargetSlot = 0;
    let spectatorAutoLockTimer = 0;
    let spectatorAutoFocusRacer = null;
    let spectatorFinishLeaderTime = null;
    let lastSpectatorAudioSpecId = null;

    let activeSettings = {
        soundEnabled: true,
        engineVolume: 1.0,
        envVolume: 1.0,
        lobbyMusicEnabled: true,
        lobbyMusicVolume: 0.65,
        autoGas: true,
        quality: 'medium',
        shadows: true,
        showFps: false
    };
    let activeDprCap = isTouch ? 1.5 : 2;
    let preSettingsState = null;
    let pausedBySettings = false;
    let fpsAccumMs = 0;
    let fpsFrames = 0;
    let fpsSmoothed = 60;
    let extremeLowFpsAccumSec = 0;
    let degradeOnContextRestore = false;

    const camPosSmooth = new THREE.Vector3();
    const camLookSmooth = new THREE.Vector3();

    const speedLines = Array.from({ length: 38 }, () => ({
        angle: Math.random() * Math.PI * 2,
        dist: 0.35 + Math.random() * 0.6,
        len: 32 + Math.random() * 80,
        speed: 1.2 + Math.random() * 1.8
    }));

    const rainDrops = Array.from({ length: 200 }, () => ({
        x: Math.random() * 1.2,
        y: Math.random(),
        len: 16 + Math.random() * 22,
        speed: 1.55 + Math.random() * 1.1,
        alpha: 0.16 + Math.random() * 0.24
    }));

    const keyInput = { up: false, down: false, left: false, right: false };
    const touchInput = { down: false, left: false, right: false };
    const input = { up: false, down: false, left: false, right: false, autoGas: true };

    function syncCombinedInput() {
        input.up = Boolean(keyInput.up);
        input.down = Boolean(keyInput.down || touchInput.down);
        input.left = Boolean(keyInput.left || touchInput.left);
        input.right = Boolean(keyInput.right || touchInput.right);
        input.autoGas = Boolean(autoGas);
    }

    function resetAllInputs() {
        keyInput.up = false;
        keyInput.down = false;
        keyInput.left = false;
        keyInput.right = false;
        touchInput.down = false;
        touchInput.left = false;
        touchInput.right = false;
        syncCombinedInput();
        if (typeof ui.clearTouchInputs === 'function') {
            ui.clearTouchInputs();
        }
    }

    function clearRaceTimers() {
        if (goHideTimer) {
            clearTimeout(goHideTimer);
            goHideTimer = null;
        }
        if (resultsModalTimer) {
            clearTimeout(resultsModalTimer);
            resultsModalTimer = null;
        }
    }

    function triggerCameraShake(amount) {
        camShake = Math.max(camShake, amount);
    }

    const ghostRecorder = new GHOST_Recorder();
    const ghostActor = new GHOST_Actor();
    let lapGateMarkers = [];
    let lastTrackedLap = 1;
    let nextSectorIdx = 1;

    const CUP_SCHEDULE = [
        { stageNum: 1, stageId: 'borneo_classic', weatherId: 'dusk' },
        { stageNum: 2, stageId: 'kundasang_hillclimb', weatherId: 'morning_mist' },
        { stageNum: 3, stageId: 'tongod_mud_trail', weatherId: 'tropical_rain' }
    ];
    const CUP_POINTS_BY_RANK = [10, 8, 6, 4, 2, 1];
    const CUP_SCHOLAR_BONUS_PTS = 1;
    const CUP_REPAIR_HP_PER_CREDIT = 15;

    let cupState = {
        active: false,
        stageIdx: 0,
        lapsPerStage: 3,
        hullHp: 100,
        stageStartHp: 100,
        repairCredits: 0,
        lastEarnedCredits: 0,
        lastStageSummary: null,
        entrants: []
    };

    function getSortedCupStandings() {
        return cupState.entrants.slice().sort((a, b) => {
            if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
            if (b.scholarCount !== a.scholarCount) return b.scholarCount - a.scholarCount;
            if (a.bestRank !== b.bestRank) return a.bestRank - b.bestRank;
            return a.totalTimeSec - b.totalTimeSec;
        });
    }

    function buildCupPayload() {
        const nextIdx = cupState.stageIdx + 1;
        return {
            stageIdx: cupState.stageIdx,
            hullHp: cupState.hullHp,
            repairCredits: cupState.repairCredits,
            lastStageSummary: cupState.lastStageSummary,
            nextStage: nextIdx < CUP_SCHEDULE.length ? CUP_SCHEDULE[nextIdx] : null,
            standings: getSortedCupStandings()
        };
    }

    function launchCurrentCupStage() {
        const leg = CUP_SCHEDULE[cupState.stageIdx] || CUP_SCHEDULE[0];
        if (multiplayerSession.isActive()) {
            unbindMpRoomUpdates();
            multiplayerSession.leaveRoom().catch(() => {});
        }
        CUSTOM_PACK_clearRemoteRoomPack();
        isSpectatorMode = false;
        lastMpStartAt = 0;
        if (typeof ui.setMultiplayerActive === 'function') ui.setMultiplayerActive(false);
        if (typeof ui.setSpectatorMode === 'function') ui.setSpectatorMode(false);
        if (typeof ui.closeServicePark === 'function') ui.closeServicePark();
        if (typeof ui.closeCupPodium === 'function') ui.closeCupPodium();

        totalLaps = Math.max(1, Number(cupState.lapsPerStage) || 3);
        if (typeof ui.setLapsLabel === 'function') ui.setLapsLabel(totalLaps);

        loadStage(leg.stageId, leg.weatherId, { skipRebuildRacers: true });
        audio.init();
        if (typeof audio.setLobbyContextActive === 'function') {
            audio.setLobbyContextActive(false);
        }
        applyAllSettings(activeSettings);
        tryLockLandscape();
        clearRaceTimers();
        resetAllInputs();
        pausedBySettings = false;
        preSettingsState = null;
        gameState = 'COUNTDOWN';

        const botEntries = cupState.entrants
            .filter(e => !e.isPlayer)
            .map(e => ({ spec: e.spec, rivalName: e.driverTag }));
        currentBotEntries = resolveBotEntriesList(botEntries);
        rebuildRacers(currentBotEntries);
        if (playerRacer) {
            playerRacer.health = Math.max(10, Math.min(100, Number(cupState.hullHp) || 100));
            cupState.stageStartHp = playerRacer.health;
        }
        resetPickups();
        mathGates.reset();
        if (typeof mathGates.setGatePack === 'function') {
            mathGates.setGatePack(currentGatePackId);
        }
        ui.clearBanners();
        raceTime = 0;
        lapGateMarkers = [];
        lastTrackedLap = 1;
        nextSectorIdx = 1;
        if (playerRacer) {
            ghostRecorder.start({
                stageId: currentStageId,
                laps: totalLaps,
                carId: playerRacer.spec.id,
                driverTag: leaderboardStore.getDriverTag()
            });
        }
        const activeCupGhost = GHOST_store.getActiveGhost(currentStageId, totalLaps);
        if (activeCupGhost) {
            ghostActor.mountGhost(scene, activeCupGhost);
            ghostActor.update(0, 0, track, true);
        } else {
            ghostActor.dispose(scene);
        }
        countdownTimer = COUNTDOWN_DURATION;
        lastCountNum = 4;
        gameCanvas.style.cursor = 'default';
        ui.setScreen('COUNTDOWN');
    }

    function startSabahCup(selectedBotEntries = null) {
        const playerSpec = VEHICLE_CATALOG[selectedCarIndex] || VEHICLE_CATALOG[0];
        const botEntries = (Array.isArray(selectedBotEntries) && selectedBotEntries.length === 5)
            ? resolveBotEntriesList(selectedBotEntries)
            : resolveBotEntriesList(buildBalancedAutoBotSpecs(selectedCarIndex));
        currentBotEntries = botEntries;

        const playerTag = leaderboardStore.getDriverTag();
        const entrants = [
            {
                id: 'cup_player',
                isPlayer: true,
                driverTag: playerTag,
                spec: playerSpec,
                stagePoints: [null, null, null],
                stageRanks: [null, null, null],
                totalPoints: 0,
                scholarCount: 0,
                bestRank: 6,
                totalTimeSec: 0
            },
            ...botEntries.map((b, idx) => ({
                id: `cup_bot_${idx}`,
                isPlayer: false,
                driverTag: b.rivalName || `RIVAL_${idx + 1}`,
                spec: b.spec,
                stagePoints: [null, null, null],
                stageRanks: [null, null, null],
                totalPoints: 0,
                scholarCount: 0,
                bestRank: 6,
                totalTimeSec: 0
            }))
        ];

        cupState = {
            active: true,
            stageIdx: 0,
            lapsPerStage: totalLaps,
            hullHp: 100,
            stageStartHp: 100,
            repairCredits: 0,
            lastEarnedCredits: 0,
            lastStageSummary: null,
            entrants
        };
        launchCurrentCupStage();
    }

    function finalizeCupStage(playerFailed = false) {
        const sIdx = cupState.stageIdx;
        const ranked = getSortedRacers();
        if (playerFailed && playerRacer) {
            const idx = ranked.indexOf(playerRacer);
            if (idx >= 0) {
                ranked.splice(idx, 1);
                ranked.push(playerRacer);
            }
        }

        const botEntrants = cupState.entrants.filter(e => !e.isPlayer);
        const usedEntrants = new Set();
        let playerRank = 6;
        let playerPointsEarned = 0;
        let scholarEarned = false;

        ranked.forEach((r, rankIdx) => {
            const pts = CUP_POINTS_BY_RANK[rankIdx] || 1;
            const rankNum = rankIdx + 1;
            let entrant = null;
            if (r.isPlayer) {
                entrant = cupState.entrants.find(e => e.isPlayer);
                playerRank = rankNum;
            } else {
                entrant = botEntrants.find(e => !usedEntrants.has(e) && e.driverTag === r.rivalName)
                    || botEntrants.find(e => !usedEntrants.has(e));
                if (entrant) usedEntrants.add(entrant);
            }
            if (!entrant) return;

            let bonus = 0;
            if (r.isPlayer && !playerFailed && r.finished && !r.wrecked && r.perfectGates) {
                bonus = CUP_SCHOLAR_BONUS_PTS;
                scholarEarned = true;
                entrant.scholarCount++;
            }
            const earned = pts + bonus;
            if (r.isPlayer) playerPointsEarned = earned;

            entrant.stagePoints[sIdx] = earned;
            entrant.stageRanks[sIdx] = rankNum;
            entrant.totalPoints += earned;
            entrant.bestRank = Math.min(entrant.bestRank, rankNum);
            const stageDur = (r.finished && Number.isFinite(r.finishTime) && r.finishTime > 0)
                ? r.finishTime
                : Math.max(raceTime, 10) + rankIdx * 2.5;
            entrant.totalTimeSec += stageDur;
        });

        const mathCorrect = playerRacer ? (Number(playerRacer.mathCorrect) || 0) : 0;
        const mathWrong = playerRacer ? (Number(playerRacer.mathWrong) || 0) : 0;
        const mathTotal = mathCorrect + mathWrong;
        const accPct = mathTotal > 0 ? Math.round((mathCorrect / mathTotal) * 100) : 100;
        const earnedCredits = Math.max(1, mathCorrect) + (mathTotal > 0 && accPct >= 80 ? 2 : 0) + (scholarEarned ? 2 : 0);

        cupState.repairCredits += earnedCredits;
        cupState.lastEarnedCredits = earnedCredits;
        cupState.hullHp = playerFailed
            ? 25
            : Math.max(1, Math.min(100, Math.round(playerRacer ? playerRacer.health : 100)));

        const leg = CUP_SCHEDULE[sIdx] || CUP_SCHEDULE[0];
        const stCfg = getStageById(leg.stageId);
        cupState.lastStageSummary = {
            stageNum: leg.stageNum,
            stageId: leg.stageId,
            stageName: stCfg ? stCfg.shortName : leg.stageId,
            playerRank,
            playerPointsEarned,
            scholarEarned,
            earnedCredits,
            mathCorrect,
            mathTotal,
            accPct
        };

        if (resultsModalTimer) clearTimeout(resultsModalTimer);
        resultsModalTimer = setTimeout(() => {
            resultsModalTimer = null;
            audio.muteContinuous();
            if (typeof audio.setLobbyContextActive === 'function') {
                audio.setLobbyContextActive(!orientationBlocked);
            }
            if (sIdx < CUP_SCHEDULE.length - 1) {
                ui.showServicePark(buildCupPayload());
            } else {
                cupState.active = false;
                ui.showCupPodium(buildCupPayload());
            }
        }, 850);
    }

    function repairCupHull(mode = 'step') {
        if (!cupState.active || cupState.repairCredits <= 0 || cupState.hullHp >= 100) return;
        if (mode === 'max') {
            const needed = Math.ceil((100 - cupState.hullHp) / CUP_REPAIR_HP_PER_CREDIT);
            const spend = Math.min(cupState.repairCredits, Math.max(1, needed));
            cupState.repairCredits -= spend;
            cupState.hullHp = Math.min(100, cupState.hullHp + spend * CUP_REPAIR_HP_PER_CREDIT);
        } else {
            cupState.repairCredits -= 1;
            cupState.hullHp = Math.min(100, cupState.hullHp + CUP_REPAIR_HP_PER_CREDIT);
        }
        audio.playPickup();
        ui.showServicePark(buildCupPayload());
    }

    function advanceCupNextStage() {
        if (!cupState.active) return;
        if (cupState.stageIdx < CUP_SCHEDULE.length - 1) {
            cupState.stageIdx++;
            launchCurrentCupStage();
        }
    }

    function syncGhostUIFromStore() {
        if (typeof ui.syncGhostUI !== 'function') return;
        const mode = GHOST_store.getMode();
        const pb = GHOST_store.getPersonalBest(currentStageId, totalLaps);
        const teacher = GHOST_store.getImportedGhost();
        const exportable = GHOST_store.getExportableGhost(currentStageId, totalLaps);

        let statusText = 'No personal best for this stage/laps yet';
        if (mode === 'off') {
            statusText = 'Ghost replay disabled';
        } else if (mode === 'imported' && teacher) {
            const matchText = (teacher.stageId === currentStageId && teacher.laps === totalLaps)
                ? 'Active'
                : `${teacher.stageId} · ${teacher.laps}L`;
            statusText = `Teacher: ${teacher.driverTag} · ${formatTime(teacher.totalTimeMs / 1000)} (${matchText})`;
        } else if (pb) {
            statusText = `My Best: ${formatTime(pb.totalTimeMs / 1000)} (${pb.driverTag})`;
        } else if (teacher) {
            statusText = `Teacher ready: ${teacher.driverTag} · ${formatTime(teacher.totalTimeMs / 1000)}`;
        }

        ui.syncGhostUI({
            mode,
            statusText,
            hasTeacher: Boolean(teacher),
            canExport: Boolean(exportable)
        });
    }

    function triggerSplitDeltaAtDistance(crossingDist, label) {
        if (isSpectatorMode || multiplayerSession.isActive() || gameState !== 'RACING' || !playerRacer) return;
        if (!Number.isFinite(crossingDist) || crossingDist <= 0) return;

        let refTime = null;
        let tag = 'BEST';
        const activeGhost = GHOST_store.getActiveGhost(currentStageId, totalLaps);
        if (activeGhost) {
            const t = GHOST_interpolateTimeAtDistance(activeGhost, crossingDist);
            if (Number.isFinite(t)) {
                refTime = t;
                tag = activeGhost.isImported ? 'TEACHER' : 'GHOST';
            }
        }
        if (refTime === null) {
            const pb = GHOST_store.getPersonalBest(currentStageId, totalLaps)
                || GHOST_store.getAnyStageBestForDistance(currentStageId, crossingDist);
            if (pb) {
                const t = GHOST_interpolateTimeAtDistance(pb, crossingDist);
                if (Number.isFinite(t)) {
                    refTime = t;
                    tag = 'BEST';
                }
            }
        }
        if (refTime === null) {
            const rivals = racers.filter(r => r && !r.isPlayer && !r.wrecked);
            if (rivals.length > 0) {
                rivals.sort((a, b) => b.totalDistance - a.totalDistance);
                const lead = rivals[0];
                const leadSpeed = Math.max(18, lead.speed || 26);
                const estLeadAtDist = raceTime - (lead.totalDistance - crossingDist) / leadSpeed;
                if (Number.isFinite(estLeadAtDist) && estLeadAtDist > 0.2) {
                    refTime = estLeadAtDist;
                    tag = 'PACE';
                }
            }
        }
        if (refTime !== null && typeof ui.showSplitDelta === 'function') {
            ui.showSplitDelta(`${label} · ${tag}`, raceTime - refTime);
        }
    }

    const lifecycleHooks = {
        triggerCameraShake,
        onPlayerFinished: () => onPlayerFinished(),
        onPlayerWrecked: () => onPlayerWrecked(),
        onPlayerOutOfFuel: () => onPlayerOutOfFuel(),
        onGateCrossed: info => {
            if (!info) return;
            lapGateMarkers.push({ s: info.wrappedS, state: info.isCorrect ? 'correct' : 'wrong' });
            triggerSplitDeltaAtDistance(info.gateDistance, `G${info.gateNumber || lapGateMarkers.length}`);
        }
    };

    let track = new TrackSystem(currentStageCfg);
    let worldFeatures = buildBorneoWorld(scene, track, currentStageCfg, currentWeatherCfg);
    const particles = new ParticleSystem(scene, 640);
    const planarReflector = new REALISM_PBR_WetPlanarReflector(512);
    const wheelParticlePool = new REALISM_FX_WheelParticlePool(scene, 320);
    const radialBlurPass = new REALISM_FX_RadialBlurPass(initViewport.width, initViewport.height);
    particles.wheelPool = wheelParticlePool;
    particles.wheelParticlesEnabled = false;
    particles.spawnWheelPlume = opts => wheelParticlePool.spawnWheelPlume(opts);
    let lastSpeedFx = { blurStrength: 0, fovKick: 0, samples: 0, chromatic: 0 };
    let planarReflectActive = false;
    let iblWetActive = false;
    const mathGates = new MathGateSystem(scene, track, lifecycleHooks);

    function applyVehicleRealismMaterials(racer) {
        if (!racer || !racer.visual || !racer.visual.root) return;
        const seen = new Set();
        racer.visual.root.traverse(obj => {
            if (!obj || !obj.isMesh || !obj.material) return;
            if (obj.userData && (obj.userData.isContactAO || obj.userData.isVolumetricBeam)) return;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (let i = 0; i < mats.length; i++) {
                const m = mats[i];
                if (!m || seen.has(m)) continue;
                seen.add(m);
                if (m.userData && m.userData.shared) continue;
                if (m.map && m.emissiveMap) continue;
                if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
                    REALISM_PBR_attachColorGrade(m);
                }
            }
        });
    }

    refreshWeatherEnvironment(currentWeatherCfg);

    function applyWeatherLighting(weatherCfg) {
        if (!weatherCfg) return;
        if (hemiLight) {
            if (weatherCfg.hemiSky !== undefined) hemiLight.color.copy(srgb(weatherCfg.hemiSky));
            if (weatherCfg.hemiGround !== undefined) hemiLight.groundColor.copy(srgb(weatherCfg.hemiGround));
            if (Number.isFinite(weatherCfg.hemiIntensity)) hemiLight.intensity = weatherCfg.hemiIntensity;
        }
        if (sunLight) {
            if (weatherCfg.sunColor !== undefined) sunLight.color.copy(srgb(weatherCfg.sunColor));
            if (Number.isFinite(weatherCfg.sunIntensity)) sunLight.intensity = weatherCfg.sunIntensity;
        }
        if (fillLight) {
            if (weatherCfg.fillColor !== undefined) fillLight.color.copy(srgb(weatherCfg.fillColor));
            if (Number.isFinite(weatherCfg.fillIntensity)) fillLight.intensity = weatherCfg.fillIntensity;
        }
        if (scene.fog && weatherCfg.fogColor !== undefined) {
            scene.fog.color.copy(srgb(weatherCfg.fogColor));
        }
    }

    function applyAllSettings(settings = {}) {
        const prevSound = activeSettings.soundEnabled;
        const prevDetailTier = EXTREME_GFX_getVehicleDetailConfig().tier;
        activeSettings = {
            ...activeSettings,
            ...(settings && typeof settings === 'object' ? settings : {})
        };
        activeSettings.quality = EXTREME_GFX_normalizeQuality(activeSettings.quality, 'medium');
        activeSettings.soundEnabled = Boolean(activeSettings.soundEnabled);
        activeSettings.autoGas = settings.autoGas !== undefined ? Boolean(settings.autoGas) : Boolean(activeSettings.autoGas);
        activeSettings.shadows = Boolean(activeSettings.shadows);
        activeSettings.showFps = Boolean(activeSettings.showFps);
        autoGas = activeSettings.autoGas;
        syncCombinedInput();

        EXTREME_GFX_setActiveQuality(activeSettings.quality);
        const prof = EXTREME_GFX_getProfile(activeSettings.quality);
        const nextDetailTier = EXTREME_GFX_getVehicleDetailConfig().tier;
        if (activeSettings.quality !== 'extreme') {
            extremeLowFpsAccumSec = 0;
            if (typeof ui.setExtremeLowFpsHint === 'function') {
                ui.setExtremeLowFpsHint(false);
            }
        }

        if (typeof audio.applyAudioSettings === 'function') {
            audio.applyAudioSettings({
                ...activeSettings,
                engineVolume: isSpectatorMode ? activeSettings.engineVolume * 0.42 : activeSettings.engineVolume,
                envVolume: isSpectatorMode ? activeSettings.envVolume * 0.48 : activeSettings.envVolume
            });
        } else if (typeof audio.setEnabled === 'function') {
            audio.setEnabled(activeSettings.soundEnabled);
        }

        if (particles && typeof particles.setQuality === 'function') {
            particles.setQuality(activeSettings.quality);
        }
        wheelParticlePool.setQuality(activeSettings.quality);
        particles.wheelParticlesEnabled = Boolean(prof.wheelParticlesEnabled);

        if (prof.planarReflectRes > 0) {
            planarReflector.setResolution(isTouchDevice() ? Math.min(384, prof.planarReflectRes) : prof.planarReflectRes);
        }

        const vpNow = getSafeViewportSize();
        const caps = EXTREME_GFX_probeCapabilities(renderer, isTouchDevice());
        if (worldFeatures && typeof worldFeatures.applyGraphicsSettings === 'function') {
            const gfxResult = worldFeatures.applyGraphicsSettings(activeSettings, {
                renderer,
                camera,
                scene,
                hemiLight,
                sunLight,
                fillLight,
                planarReflector,
                skipToneExposure: true,
                isTouch: isTouchDevice(),
                viewportWidth: vpNow.width,
                viewportHeight: vpNow.height
            });
            if (gfxResult && Number.isFinite(gfxResult.dprCap)) {
                activeDprCap = gfxResult.dprCap;
            }
        }

        REALISM_PBR_applyToneAndColorGrade(renderer, currentWeatherId, activeSettings.quality, prof.exposureOffset || 0);
        REALISM_LIGHT_updateCanopyShadow({
            timeSec: performance.now() * 0.001,
            stageId: currentStageId,
            weatherId: currentWeatherId,
            enabled: Boolean(prof.dappledCanopyEnabled),
            strengthMult: prof.dappledCanopyStrength || 0
        });

        if (gameState === 'MENU' && prevDetailTier !== nextDetailTier && racers.length > 0) {
            rebuildRacers(currentBotEntries);
        } else {
            for (let i = 0; i < racers.length; i++) {
                const r = racers[i];
                if (r && r.visual && r.visual.root) {
                    EXTREME_GFX_applyVehicleQualityToRoot(
                        r.visual.root,
                        Boolean(r.isPlayer),
                        activeSettings.shadows,
                        activeSettings.quality,
                        caps.maxAnisotropy
                    );
                }
            }
        }

        if (typeof ui.setSoundLabel === 'function' && activeSettings.soundEnabled !== prevSound) {
            ui.setSoundLabel(activeSettings.soundEnabled);
        }

        if (!activeSettings.showFps && typeof ui.updateFps === 'function') {
            ui.updateFps(null);
        }
    }

    function loadStage(stageId, weatherId, opts = {}) {
        const nextStageCfg = getStageById(stageId || currentStageId);
        const nextWeatherCfg = getWeatherById(weatherId || currentWeatherId);
        currentStageId = nextStageCfg.id;
        currentWeatherId = nextWeatherCfg.id;
        currentStageCfg = nextStageCfg;
        currentWeatherCfg = nextWeatherCfg;

        if (worldFeatures && typeof worldFeatures.dispose === 'function') {
            worldFeatures.dispose();
        }
        track = new TrackSystem(currentStageCfg);
        worldFeatures = buildBorneoWorld(scene, track, currentStageCfg, currentWeatherCfg);
        refreshWeatherEnvironment(currentWeatherCfg);
        applyWeatherLighting(currentWeatherCfg);
        if (typeof mathGates.setTrack === 'function') {
            mathGates.setTrack(track);
        }
        if (typeof mathGates.setGatePack === 'function') {
            mathGates.setGatePack(currentGatePackId);
        }
        applyAllSettings(activeSettings);

        if (!opts.skipRebuildRacers) {
            ghostActor.dispose(scene);
            rebuildRacers(currentBotEntries);
        }
        if (typeof ui.setStageSelection === 'function') {
            ui.setStageSelection(currentStageId);
        }
        if (typeof ui.setWeatherSelection === 'function') {
            ui.setWeatherSelection(currentWeatherId);
        }
        syncGhostUIFromStore();
    }

    applyWeatherLighting(currentWeatherCfg);
    if (typeof mathGates.setGatePack === 'function') {
        mathGates.setGatePack(currentGatePackId);
    }

    function getVisibleCarIndices() {
        const list = [];
        VEHICLE_CATALOG.forEach((v, idx) => {
            if (activeCategory === 'all' || v.cat === activeCategory) list.push(idx);
        });
        return list;
    }

    function refreshGarageUI() {
        const visible = getVisibleCarIndices();
        if (visible.length > 0 && !visible.includes(selectedCarIndex)) {
            selectedCarIndex = visible[0];
            if (playerRacer) {
                currentBotEntries = null;
                rebuildRacers();
            }
        }
        ui.renderGarage(visible, selectedCarIndex);
    }

    function cycleGarageCar(dir) {
        const visible = getVisibleCarIndices();
        if (!visible.length) return;
        const curPos = visible.indexOf(selectedCarIndex);
        const nextPos = curPos === -1 ? 0 : (curPos + dir + visible.length) % visible.length;
        selectedCarIndex = visible[nextPos];
        currentBotEntries = null;
        refreshGarageUI();
        rebuildRacers();
        if (multiplayerSession.isActive() && !multiplayerSession.isSpectatorHost() && VEHICLE_CATALOG[selectedCarIndex]) {
            multiplayerSession.updateLobbyCar(VEHICLE_CATALOG[selectedCarIndex].id).catch(() => {});
        }
    }

    function disposeRacerVisual(root) {
        if (!root) return;
        const disposedGeos = new Set();
        const disposedMats = new Set();
        root.traverse(obj => {
            if (obj.geometry && !disposedGeos.has(obj.geometry)) {
                disposedGeos.add(obj.geometry);
                obj.geometry.dispose();
            }
            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (let i = 0; i < mats.length; i++) {
                    const m = mats[i];
                    if (m && !disposedMats.has(m)) {
                        disposedMats.add(m);
                        // Preserve shared cached lamp materials from src/models/lamps.js
                        if ((m.userData && m.userData.shared) || (m.map && m.emissiveMap)) {
                            continue;
                        }
                        if (m.userData && m.userData.isNameplateMap && m.map) {
                            m.map.dispose();
                        }
                        m.dispose();
                    }
                }
            }
        });
    }

    function buildBalancedAutoBotSpecs(playerIdx) {
        const total = VEHICLE_CATALOG.length;
        const safePlayerIdx = Number.isInteger(playerIdx) && playerIdx >= 0 && playerIdx < total
            ? playerIdx
            : selectedCarIndex;
        const usedIndices = new Set([safePlayerIdx]);
        const picks = [];

        for (let i = 0; i < 5; i++) {
            const spreadOffset = Math.max(1, Math.floor(((i + 1) * total) / 6));
            let candidate = (safePlayerIdx + spreadOffset) % total;
            let guard = 0;
            while (usedIndices.has(candidate) && guard < total) {
                candidate = (candidate + 1) % total;
                guard++;
            }
            usedIndices.add(candidate);
            picks.push(VEHICLE_CATALOG[candidate] || VEHICLE_CATALOG[0]);
        }
        return picks;
    }

    function resolveSingleSpec(rawSpec, fallbackSpec) {
        if (typeof rawSpec === 'number' && Number.isInteger(rawSpec) && rawSpec >= 0 && rawSpec < VEHICLE_CATALOG.length) {
            return VEHICLE_CATALOG[rawSpec];
        }
        if (typeof rawSpec === 'string') {
            const byId = VEHICLE_CATALOG.find(v => v.id === rawSpec);
            if (byId) return byId;
        }
        if (rawSpec && typeof rawSpec === 'object') {
            if (typeof rawSpec.id === 'string') {
                const byId = VEHICLE_CATALOG.find(v => v.id === rawSpec.id);
                if (byId) return byId;
            }
            if (VEHICLE_CATALOG.includes(rawSpec)) {
                return rawSpec;
            }
        }
        return fallbackSpec || VEHICLE_CATALOG[0];
    }

    function resolveBotEntriesList(rawEntries) {
        const fallbackSpecs = buildBalancedAutoBotSpecs(selectedCarIndex);
        if (!Array.isArray(rawEntries) || rawEntries.length !== 5) {
            return fallbackSpecs.map((spec, idx) => ({
                spec,
                rivalName: `SABAH RIVAL ${idx + 1}`
            }));
        }
        return rawEntries.map((entry, idx) => {
            const rawSpec = (entry && typeof entry === 'object' && entry.spec) ? entry.spec : entry;
            const spec = resolveSingleSpec(rawSpec, fallbackSpecs[idx]);
            const rivalName = (entry && typeof entry === 'object' && typeof entry.rivalName === 'string')
                ? entry.rivalName.trim()
                : '';
            return { spec, rivalName };
        });
    }

    function clearAllRacers() {
        racers.forEach(r => {
            if (r && r.visual && r.visual.root) {
                disposeRacerVisual(r.visual.root);
                scene.remove(r.visual.root);
            }
        });
        racers = [];
        mpSlotMap.clear();
        mpAiSlotMap.clear();
        wheelParticlePool.clear();
        playerRacer = null;
        spectatorAutoFocusRacer = null;
    }

    function rebuildRacers(botEntriesOverride = null) {
        clearAllRacers();

        const playerSpec = VEHICLE_CATALOG[selectedCarIndex] || VEHICLE_CATALOG[0];
        playerRacer = new Racer(scene, track, playerSpec, true, 5, 1.0, lifecycleHooks);
        applyVehicleRealismMaterials(playerRacer);
        audio.setVehicle(playerSpec);
        racers.push(playerRacer);

        const rawEntries = (Array.isArray(botEntriesOverride) && botEntriesOverride.length === 5)
            ? botEntriesOverride
            : ((Array.isArray(currentBotEntries) && currentBotEntries.length === 5)
                ? currentBotEntries
                : buildBalancedAutoBotSpecs(selectedCarIndex));
        const botEntries = resolveBotEntriesList(rawEntries);

        const skills = [0.97, 0.94, 0.91, 0.89, 0.86];
        botEntries.slice(0, 5).forEach((entry, i) => {
            const r = new Racer(scene, track, entry.spec, false, i, skills[i], lifecycleHooks);
            applyVehicleRealismMaterials(r);
            r.rivalName = entry.rivalName || '';
            r.visual.root.visible = (gameState !== 'MENU');
            racers.push(r);
        });

        const startPos = track.toWorld(playerRacer.s, playerRacer.lateral, 3.8);
        const sf = track.getFrameAt(playerRacer.s);
        camPosSmooth.copy(startPos).addScaledVector(sf.tangent, -11);
        camLookSmooth.copy(startPos).addScaledVector(sf.tangent, 16);
    }

    function resolveCarCollisions() {
        for (let i = 0; i < racers.length; i++) {
            const a = racers[i];
            for (let j = i + 1; j < racers.length; j++) {
                const b = racers[j];
                const isHumanA = a.isPlayer || a.isRemoteHuman;
                const isHumanB = b.isPlayer || b.isRemoteHuman;
                if (isHumanA && isHumanB) {
                    // Soft-ghost pass-through between human cars: no solid lateral bounce or damage
                    continue;
                }
                const isRemoteA = a.isRemoteHuman || a.isRemoteAi;
                const isRemoteB = b.isRemoteHuman || b.isRemoteAi;
                if (isRemoteA && isRemoteB) {
                    continue;
                }

                const ds = a.totalDistance - b.totalDistance;
                const dLat = a.lateral - b.lateral;
                const minLen = a.halfLength + b.halfLength + 0.15;
                const minWid = a.halfWidth + b.halfWidth + 0.18;

                if (Math.abs(ds) < minLen && Math.abs(dLat) < minWid) {
                    const push = dLat >= 0 ? 1 : -1;
                    const overlap = (minWid + 0.06) - Math.abs(dLat);

                    if (isRemoteA && !isRemoteB) {
                        b.lateral -= push * overlap * 1.05;
                        b.lateralVel -= push * 6;
                        continue;
                    }
                    if (isRemoteB && !isRemoteA) {
                        a.lateral += push * overlap * 1.05;
                        a.lateralVel += push * 6;
                        continue;
                    }

                    const totalMass = a.spec.weightKg + b.spec.weightKg;
                    const shareA = b.spec.weightKg / totalMass;
                    const shareB = a.spec.weightKg / totalMass;
                    a.lateral += push * overlap * shareA * 1.05;
                    b.lateral -= push * overlap * shareB * 1.05;
                    a.lateralVel += push * 9 * shareA;
                    b.lateralVel -= push * 9 * shareB;

                    if (a.isPlayer || b.isPlayer) {
                        const relSpeed = Math.hypot(a.speed - b.speed, a.lateralVel - b.lateralVel);
                        audio.playImpact(THREE.MathUtils.clamp(0.22 + relSpeed / 22, 0.22, 0.92), 'car');
                        triggerCameraShake(0.24);
                    }
                }
            }
        }
        for (let i = 0; i < racers.length; i++) {
            if (!racers[i].isRemoteHuman && !racers[i].isRemoteAi) {
                racers[i].resolveObstacleCollisions(worldFeatures, mathGates, particles);
                racers[i].syncVisual(0);
            }
        }
    }

    function getSortedRacers() {
        return racers.slice().sort((a, b) => {
            if (a.finished && b.finished) return a.finishTime - b.finishTime;
            if (a.finished !== b.finished) return a.finished ? -1 : 1;
            return b.totalDistance - a.totalDistance;
        });
    }

    function getSpectatorFocusRacer(dt = 0) {
        if (!racers.length) return null;
        if (spectatorCamMode === 'driver') {
            const idx = Math.max(0, Math.min(racers.length - 1, spectatorTargetSlot));
            return racers[idx] || racers[0];
        }
        const ranked = getSortedRacers();
        spectatorAutoLockTimer -= dt;
        if (!spectatorAutoFocusRacer || !racers.includes(spectatorAutoFocusRacer) || spectatorAutoLockTimer <= 0) {
            const top4 = ranked.slice(0, Math.min(4, ranked.length));
            let bestRacer = top4[0] || ranked[0];
            let smallestGap = Infinity;
            for (let i = 0; i < top4.length - 1; i++) {
                const gap = Math.abs(top4[i].totalDistance - top4[i + 1].totalDistance);
                if (gap < smallestGap) {
                    smallestGap = gap;
                    bestRacer = gap < 45 ? top4[i + 1] : top4[0];
                }
            }
            spectatorAutoFocusRacer = bestRacer;
            spectatorAutoLockTimer = 6.0;
        }
        return spectatorAutoFocusRacer || ranked[0];
    }

    function getPlayerRank() {
        if (!playerRacer) return 1;
        let rank = 1;
        for (let i = 0; i < racers.length; i++) {
            const r = racers[i];
            if (r === playerRacer) continue;
            if (playerRacer.finished && r.finished) {
                if (r.finishTime < playerRacer.finishTime) rank++;
            } else if (r.finished && !playerRacer.finished) {
                rank++;
            } else if (r.totalDistance > playerRacer.totalDistance) {
                rank++;
            }
        }
        return rank;
    }

    function drawSpeedLines(dt, focusRacer = playerRacer) {
        if (!fxCtx || !fxCanvas) return;
        const w = fxCanvas.width;
        const h = fxCanvas.height;
        fxCtx.clearRect(0, 0, w, h);

        if (currentWeatherCfg && currentWeatherCfg.rainEnabled) {
            const rainProf = EXTREME_GFX_getProfile(activeSettings.quality);
            const dropCount = Math.min(rainDrops.length, Math.round(120 * rainProf.rainScale));
            fxCtx.lineCap = 'round';
            fxCtx.lineWidth = 1.2;
            for (let i = 0; i < dropCount; i++) {
                const drop = rainDrops[i];
                drop.y += dt * drop.speed;
                drop.x -= dt * drop.speed * 0.22;
                if (drop.y > 1.05) {
                    drop.y = -0.05;
                    drop.x = Math.random() * 1.2;
                }
                if (drop.x < -0.1) {
                    drop.x += 1.2;
                }
                const x1 = drop.x * w;
                const y1 = drop.y * h;
                const x2 = x1 - drop.len * 0.24;
                const y2 = y1 + drop.len;
                fxCtx.strokeStyle = `rgba(186, 230, 253, ${drop.alpha})`;
                fxCtx.beginPath();
                fxCtx.moveTo(x1, y1);
                fxCtx.lineTo(x2, y2);
                fxCtx.stroke();
            }
        }

        if ((gameState !== 'RACING' && gameState !== 'FINISHED') || !focusRacer) return;
        if (isSpectatorMode && spectatorCamMode === 'heli') return;

        const speedRatio = THREE.MathUtils.clamp((focusRacer.speed - 34) / 26, 0, 1);
        if (speedRatio <= 0.02 && focusRacer.nitroState === 0) return;

        const intensity = Math.max(speedRatio, focusRacer.nitroState === 2 ? 1.0 : (focusRacer.nitroState === 1 ? 0.65 : 0));
        const cx = w * 0.5, cy = h * 0.5, maxR = Math.hypot(cx, cy);

        fxCtx.lineCap = 'round';
        for (let i = 0; i < speedLines.length; i++) {
            const sl = speedLines[i];
            sl.dist += dt * sl.speed * (1.2 + intensity * 2.4);
            if (sl.dist > 1.05) {
                sl.dist = 0.28 + Math.random() * 0.25;
                sl.angle = Math.random() * Math.PI * 2;
            }
            const r1 = sl.dist * maxR;
            const r2 = r1 + sl.len * (0.5 + intensity * 1.25);

            fxCtx.strokeStyle = focusRacer.nitroState === 2
                ? `rgba(232, 121, 249, ${0.4 * intensity})`
                : (focusRacer.nitroState === 1
                    ? `rgba(56, 189, 248, ${0.35 * intensity})`
                    : `rgba(255, 255, 255, ${0.2 * intensity})`);
            fxCtx.lineWidth = focusRacer.nitroState === 2 ? 2.5 : 1.5;
            fxCtx.beginPath();
            fxCtx.moveTo(cx + Math.cos(sl.angle) * r1, cy + Math.sin(sl.angle) * r1);
            fxCtx.lineTo(cx + Math.cos(sl.angle) * r2, cy + Math.sin(sl.angle) * r2);
            fxCtx.stroke();
        }
    }

    function resetPickups() {
        worldFeatures.nitroPickups.forEach(p => { p.cooldown = 0; p.mesh.visible = true; });
        worldFeatures.fuelPickups.forEach(fp => { fp.cooldown = 0; fp.mesh.visible = true; });
    }

    function tryLockLandscape() {
        try {
            if (isTouchDevice()) {
                if (typeof ui.enterFullscreen === 'function') {
                    ui.enterFullscreen();
                } else {
                    const root = document.documentElement;
                    const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
                    if (root && !fsEl) {
                        const req = root.requestFullscreen || root.webkitRequestFullscreen || root.mozRequestFullScreen || root.msRequestFullscreen;
                        if (typeof req === 'function') {
                            const res = req.call(root);
                            if (res && typeof res.catch === 'function') res.catch(() => {});
                        }
                    }
                }
            }
            if (screen && screen.orientation && typeof screen.orientation.lock === 'function') {
                screen.orientation.lock('landscape').catch(() => {});
            }
        } catch (_) {}
    }

    let isHandlingResize = false;
    function checkOrientationLock() {
        const { width: w, height: h } = getSafeViewportSize();
        const mobilePortrait = isTouchDevice() && w < 1024 && h > w;
        if (mobilePortrait !== orientationBlocked) {
            orientationBlocked = mobilePortrait;
            ui.setRotateOverlayVisible(orientationBlocked);
            if (orientationBlocked) {
                audio.muteContinuous();
                if (typeof audio.setLobbyContextActive === 'function') {
                    audio.setLobbyContextActive(false);
                }
                resetAllInputs();
            } else {
                lastFrameTime = performance.now();
                if (!isHandlingResize) {
                    handleResize();
                } else {
                    setTimeout(handleResize, 60);
                }
                const inCupOverlay = Boolean(
                    (document.getElementById('service-park-overlay') && !document.getElementById('service-park-overlay').classList.contains('hidden'))
                    || (document.getElementById('cup-podium-overlay') && !document.getElementById('cup-podium-overlay').classList.contains('hidden'))
                );
                if (typeof audio.setLobbyContextActive === 'function') {
                    audio.setLobbyContextActive(gameState === 'MENU' || inCupOverlay);
                }
                if (gameState === 'RACING' || gameState === 'COUNTDOWN' || gameState === 'MENU' || inCupOverlay) {
                    audio.resume();
                }
            }
        }
    }

    function unbindMpRoomUpdates() {
        if (typeof mpRoomUnsub === 'function') {
            mpRoomUnsub();
            mpRoomUnsub = null;
        }
    }

    function bindMpRoomUpdates() {
        unbindMpRoomUpdates();
        mpRoomUnsub = multiplayerSession.onRoomUpdate(roomState => {
            if (!roomState) {
                unbindMpRoomUpdates();
                lastMpStartAt = 0;
                if (gameState === 'MENU') {
                    CUSTOM_PACK_clearRemoteRoomPack();
                }
                if (typeof ui.setMultiplayerActive === 'function') {
                    ui.setMultiplayerActive(false);
                }
                if (typeof ui.updateMultiplayerLobby === 'function') {
                    ui.updateMultiplayerLobby(null);
                }
                if (gameState === 'MENU' && typeof ui.setMultiplayerError === 'function') {
                    ui.setMultiplayerError('Room closed by host');
                } else if (gameState === 'RACING' || gameState === 'COUNTDOWN') {
                    mpAiSlotMap.forEach(r => {
                        if (r) r.isRemoteAi = false;
                    });
                    mpAiSlotMap.clear();
                    ui.showEventBanner('HOST CLOSED ROOM · FINISHING SOLO', 'text-amber-300', 'border-amber-400');
                }
                return;
            }

            if (Number.isFinite(roomState.laps) && roomState.laps >= 1 && roomState.laps !== totalLaps) {
                totalLaps = roomState.laps;
                if (typeof ui.setLapsLabel === 'function') ui.setLapsLabel(totalLaps);
            }
            if (roomState.gatePackId) {
                if (roomState.gatePackId === 'custom_teacher' && roomState.customPack) {
                    CUSTOM_PACK_setRemoteRoomPack(roomState.customPack);
                } else {
                    CUSTOM_PACK_clearRemoteRoomPack();
                }
                const nextPack = normalizeGatePackId(roomState.gatePackId);
                if (nextPack !== currentGatePackId) {
                    currentGatePackId = nextPack;
                    if (typeof mathGates.setGatePack === 'function') mathGates.setGatePack(currentGatePackId);
                    if (typeof ui.setGatePackSelection === 'function') ui.setGatePackSelection(currentGatePackId);
                }
            }

            if (gameState === 'MENU' && ((roomState.stageId && roomState.stageId !== currentStageId) || (roomState.weatherId && roomState.weatherId !== currentWeatherId))) {
                loadStage(roomState.stageId || currentStageId, roomState.weatherId || currentWeatherId);
            }

            if (typeof ui.updateMultiplayerLobby === 'function') {
                const pid = multiplayerSession.getPlayerId();
                ui.updateMultiplayerLobby({
                    roomState,
                    code: multiplayerSession.getRoomCode(),
                    roomCode: multiplayerSession.getRoomCode(),
                    playerId: pid,
                    localPlayerId: pid,
                    isHost: multiplayerSession.isHost(),
                    isSpectatorHost: multiplayerSession.isSpectatorHost()
                });
            }

            if (roomState.status === 'racing' && Number.isFinite(roomState.startAt) && roomState.startAt > lastMpStartAt) {
                const isRematch = lastMpStartAt > 0;
                lastMpStartAt = roomState.startAt;
                if (isRematch && !multiplayerSession.isSpectatorHost() && !multiplayerSession.isHost() && typeof multiplayerSession.resetLocalPlayerForRematch === 'function') {
                    multiplayerSession.resetLocalPlayerForRematch().catch(() => {});
                }
                startMultiplayerRace(roomState);
            }
        });
    }

    function buildMpAiRoster(roomState) {
        const playersMap = (roomState && roomState.players && typeof roomState.players === 'object')
            ? roomState.players
            : {};
        const playerIds = Object.keys(playersMap);
        const humanCount = playerIds.length;
        const targetCount = mpAutoAiFill
            ? Math.max(0, 6 - humanCount)
            : (Number.isFinite(Number(roomState && roomState.aiCount))
                ? Math.max(0, Math.min(12, Math.round(Number(roomState.aiCount))))
                : Math.max(0, Math.min(12, mpRequestedAiCount)));

        if (targetCount <= 0) return [];

        const usedCarIds = new Set();
        playerIds.forEach(pid => {
            const p = playersMap[pid];
            if (p && p.carId) usedCarIds.add(p.carId);
        });

        const fallbackSpecs = VEHICLE_CATALOG.filter(v => !usedCarIds.has(v.id));
        const roster = [];
        for (let b = 0; b < targetCount; b++) {
            const pool = fallbackSpecs.length > 0 ? fallbackSpecs : VEHICLE_CATALOG;
            const botSpec = pool[(b * 3) % pool.length] || VEHICLE_CATALOG[b % VEHICLE_CATALOG.length];
            usedCarIds.add(botSpec.id);
            roster.push({
                botId: `ai_${b + 1}`,
                driverName: `AI BOT ${b + 1}`,
                carId: botSpec.id
            });
        }
        return roster;
    }

    function startMultiplayerRace(roomState) {
        if (!roomState) return;
        if ((roomState.stageId && roomState.stageId !== currentStageId) || (roomState.weatherId && roomState.weatherId !== currentWeatherId)) {
            loadStage(roomState.stageId || currentStageId, roomState.weatherId || currentWeatherId, { skipRebuildRacers: true });
        }
        if (roomState.gatePackId === 'custom_teacher' && roomState.customPack) {
            CUSTOM_PACK_setRemoteRoomPack(roomState.customPack);
        } else {
            CUSTOM_PACK_clearRemoteRoomPack();
        }
        currentGatePackId = normalizeGatePackId(roomState.gatePackId || currentGatePackId);
        if (typeof mathGates.setGatePack === 'function') mathGates.setGatePack(currentGatePackId);
        totalLaps = Math.max(1, Number(roomState.laps) || totalLaps);

        audio.init();
        if (typeof audio.setLobbyContextActive === 'function') {
            audio.setLobbyContextActive(false);
        }
        if (!multiplayerSession.isSpectatorHost()) {
            tryLockLandscape();
        }
        clearRaceTimers();
        resetAllInputs();
        pausedBySettings = false;
        preSettingsState = null;

        clearAllRacers();
        ghostActor.dispose(scene);
        lapGateMarkers = [];
        lastTrackedLap = 1;
        nextSectorIdx = 1;
        isSpectatorMode = Boolean(multiplayerSession.isSpectatorHost());
        spectatorCamMode = 'auto';
        spectatorTargetSlot = 0;
        spectatorAutoLockTimer = 0;
        spectatorAutoFocusRacer = null;
        spectatorFinishLeaderTime = null;
        lastSpectatorAudioSpecId = null;

        const playersMap = (roomState.players && typeof roomState.players === 'object') ? roomState.players : {};
        const playerIds = Object.keys(playersMap).sort().slice(0, 6);
        const usedCarIds = new Set();

        playerIds.forEach((pid, idx) => {
            const pData = playersMap[pid] || {};
            const spec = VEHICLE_CATALOG.find(v => v.id === pData.carId) || VEHICLE_CATALOG[0];
            usedCarIds.add(spec.id);
            const isLocal = !isSpectatorMode && pid === multiplayerSession.getPlayerId();
            const r = new Racer(scene, track, spec, isLocal, idx, 1.0, lifecycleHooks);
            applyVehicleRealismMaterials(r);
            r.rivalName = String(pData.driverName || `RACER ${idx + 1}`).trim();
            if (isLocal) {
                playerRacer = r;
                r.isRemoteHuman = false;
                audio.setVehicle(spec);
            } else {
                r.isRemoteHuman = true;
                r.setDriverNameplate(r.rivalName);
                mpSlotMap.set(pid, r);
            }
            r.visual.root.visible = true;
            racers.push(r);
        });

        // Host-authoritative AI backfill synced via RTDB aiPlayers
        const botSkills = [0.97, 0.94, 0.91, 0.89, 0.86, 0.84];
        const aiMap = (roomState.aiPlayers && typeof roomState.aiPlayers === 'object') ? roomState.aiPlayers : {};
        const botIds = Object.keys(aiMap).sort();
        const isHostClient = multiplayerSession.isHost();
        for (let b = 0; b < botIds.length; b++) {
            const botId = botIds[b];
            const botData = aiMap[botId] || {};
            const botSpec = VEHICLE_CATALOG.find(v => v.id === botData.carId) || VEHICLE_CATALOG[b % VEHICLE_CATALOG.length];
            const gridIdx = racers.length;
            const botRacer = new Racer(scene, track, botSpec, false, gridIdx, botSkills[b % botSkills.length], lifecycleHooks);
            applyVehicleRealismMaterials(botRacer);
            botRacer.rivalName = String(botData.driverName || `AI BOT ${b + 1}`).trim();
            botRacer.isRemoteHuman = false;
            botRacer.isRemoteAi = !isHostClient;
            botRacer.setDriverNameplate(botRacer.rivalName);
            botRacer.visual.root.visible = true;
            mpAiSlotMap.set(botId, botRacer);
            racers.push(botRacer);
        }

        const focusInit = playerRacer || racers[0];
        if (focusInit) {
            const startPos = track.toWorld(focusInit.s, focusInit.lateral, 3.8);
            const sf = track.getFrameAt(focusInit.s);
            camPosSmooth.copy(startPos).addScaledVector(sf.tangent, -11);
            camLookSmooth.copy(startPos).addScaledVector(sf.tangent, 16);
            if (isSpectatorMode) {
                audio.setVehicle(focusInit.spec);
                lastSpectatorAudioSpecId = focusInit.spec.id;
            }
        }

        applyAllSettings(activeSettings);
        resetPickups();
        mathGates.reset();
        ui.clearBanners();
        raceTime = 0;
        mpBroadcastAccum = 0;
        mpAiBroadcastAccum = 0;
        mpFinishedSent = false;
        mpHostFinishWaitTimer = 0;
        mpRoomClosedForRace = false;

        const remainingMs = Math.max(0, Number(roomState.startAt) - Date.now());
        countdownTimer = Math.min(COUNTDOWN_DURATION, Math.max(0.15, remainingMs / 1000));
        lastCountNum = 4;
        gameState = 'COUNTDOWN';
        gameCanvas.style.cursor = 'default';

        if (typeof ui.setMultiplayerActive === 'function') {
            ui.setMultiplayerActive(true);
        }
        if (typeof ui.setSpectatorMode === 'function') {
            ui.setSpectatorMode(isSpectatorMode, multiplayerSession.getRoomCode());
        }
        ui.setScreen('COUNTDOWN');
    }

    function startRace(selectedBotEntries = null) {
        if (cupState.active && !selectedBotEntries) {
            cupState.hullHp = cupState.stageStartHp;
            launchCurrentCupStage();
            return;
        }
        cupState.active = false;
        CUSTOM_PACK_clearRemoteRoomPack();
        if (multiplayerSession.isActive()) {
            unbindMpRoomUpdates();
            multiplayerSession.leaveRoom().catch(() => {});
        }
        if (typeof ui.updateMultiplayerLobby === 'function') {
            ui.updateMultiplayerLobby(null);
        }
        isSpectatorMode = false;
        lastMpStartAt = 0;
        if (typeof ui.setMultiplayerActive === 'function') {
            ui.setMultiplayerActive(false);
        }
        if (typeof ui.setSpectatorMode === 'function') {
            ui.setSpectatorMode(false);
        }

        if (Array.isArray(selectedBotEntries) && selectedBotEntries.length === 5) {
            currentBotEntries = resolveBotEntriesList(selectedBotEntries);
        } else if (!Array.isArray(currentBotEntries) || currentBotEntries.length !== 5) {
            currentBotEntries = resolveBotEntriesList(buildBalancedAutoBotSpecs(selectedCarIndex));
        }
        audio.init();
        if (typeof audio.setLobbyContextActive === 'function') {
            audio.setLobbyContextActive(false);
        }
        applyAllSettings(activeSettings);
        tryLockLandscape();
        clearRaceTimers();
        resetAllInputs();
        pausedBySettings = false;
        preSettingsState = null;
        gameState = 'COUNTDOWN';
        rebuildRacers(currentBotEntries);
        resetPickups();
        mathGates.reset();
        if (typeof mathGates.setGatePack === 'function') {
            mathGates.setGatePack(currentGatePackId);
        }
        ui.clearBanners();
        raceTime = 0;
        lapGateMarkers = [];
        lastTrackedLap = 1;
        nextSectorIdx = 1;
        if (playerRacer) {
            ghostRecorder.start({
                stageId: currentStageId,
                laps: totalLaps,
                carId: playerRacer.spec.id,
                driverTag: leaderboardStore.getDriverTag()
            });
        }
        const activeGhost = GHOST_store.getActiveGhost(currentStageId, totalLaps);
        if (activeGhost) {
            ghostActor.mountGhost(scene, activeGhost);
            ghostActor.update(0, 0, track, true);
        } else {
            ghostActor.dispose(scene);
        }
        countdownTimer = COUNTDOWN_DURATION;
        lastCountNum = 4;
        gameCanvas.style.cursor = 'default';
        ui.setScreen('COUNTDOWN');
    }

    function pauseRace() {
        if (gameState !== 'RACING') return;
        pausedBySettings = false;
        preSettingsState = null;
        gameState = 'PAUSED';
        resetAllInputs();
        if (!multiplayerSession.isActive()) {
            audio.muteContinuous();
        }
        ui.setScreen('PAUSED');
    }

    function resumeRace() {
        if (gameState !== 'PAUSED') return;
        pausedBySettings = false;
        preSettingsState = null;
        audio.resume();
        gameState = 'RACING';
        ui.setScreen('RACING');
    }

    function returnToGarage() {
        clearRaceTimers();
        resetAllInputs();
        pausedBySettings = false;
        preSettingsState = null;
        isSpectatorMode = false;
        lastMpStartAt = 0;
        spectatorFinishLeaderTime = null;
        lastSpectatorAudioSpecId = null;
        cupState.active = false;
        CUSTOM_PACK_clearRemoteRoomPack();
        if (typeof ui.closeServicePark === 'function') ui.closeServicePark();
        if (typeof ui.closeCupPodium === 'function') ui.closeCupPodium();

        if (multiplayerSession.isActive()) {
            unbindMpRoomUpdates();
            multiplayerSession.leaveRoom().catch(() => {});
        }
        if (typeof ui.updateMultiplayerLobby === 'function') {
            ui.updateMultiplayerLobby(null);
        }
        if (typeof ui.setMultiplayerActive === 'function') {
            ui.setMultiplayerActive(false);
        }
        if (typeof ui.setSpectatorMode === 'function') {
            ui.setSpectatorMode(false);
        }

        gameState = 'MENU';
        gameCanvas.style.cursor = 'grab';
        audio.muteContinuous();
        if (typeof audio.setLobbyContextActive === 'function') {
            audio.setLobbyContextActive(!orientationBlocked);
        }
        applyAllSettings(activeSettings);
        mathGates.reset();
        ghostActor.dispose(scene);
        lapGateMarkers = [];
        rebuildRacers();
        syncGhostUIFromStore();
        ui.setScreen('MENU');
    }

    function broadcastFinishedIfMp() {
        if (!multiplayerSession.isActive() || isSpectatorMode || !playerRacer || mpFinishedSent) return;
        mpFinishedSent = true;
        multiplayerSession.broadcastState({
            s: playerRacer.totalDistance,
            lateral: playerRacer.lateral,
            speed: playerRacer.speed,
            yaw: playerRacer.steerInput,
            nitroState: playerRacer.nitroState,
            lap: playerRacer.currentLap,
            finished: true,
            finishTime: playerRacer.finishTime || raceTime
        });
    }

    function onSpectatorRaceFinished() {
        if (!isSpectatorMode || (gameState !== 'RACING' && gameState !== 'PAUSED')) return;
        gameState = 'FINISHED';
        ui.setScreen('FINISHED');
        resetAllInputs();
        mathGates.reset();
        audio.playCountdown(true);

        if (multiplayerSession.isActive() && multiplayerSession.isHost() && !mpRoomClosedForRace) {
            mpRoomClosedForRace = true;
            multiplayerSession.closeRoomAfterRace(false);
        }

        const ranked = getSortedRacers();
        const winner = ranked[0];
        const winName = winner ? (winner.rivalName || winner.spec.shortName) : 'STAGE COMPLETE';
        ui.populateEndStats({
            subtitle: 'PROJECTOR BROADCAST COMPLETE',
            title: winner ? `${winName} WINS!` : 'STAGE COMPLETE!',
            playerRacer: null,
            racers: ranked,
            raceTime,
            stageId: currentStageId,
            isSpectator: true,
            isMultiplayer: multiplayerSession.isActive(),
            canRematch: multiplayerSession.canRematch()
        });
        if (resultsModalTimer) clearTimeout(resultsModalTimer);
        resultsModalTimer = setTimeout(() => {
            resultsModalTimer = null;
            if (gameState === 'FINISHED') ui.showResultsModal();
        }, 850);
    }

    function onPlayerFinished() {
        if (gameState !== 'RACING') return;
        gameState = 'FINISHED';
        ui.setScreen('FINISHED');
        resetAllInputs();
        mathGates.reset();
        audio.playCountdown(true);
        broadcastFinishedIfMp();

        if (!multiplayerSession.isActive() && !isSpectatorMode && playerRacer && !playerRacer.wrecked) {
            const finalSec = (Number.isFinite(playerRacer.finishTime) && playerRacer.finishTime > 0)
                ? playerRacer.finishTime
                : raceTime;
            ghostRecorder.recordSample(finalSec, playerRacer, true);
            const totalTimeMs = Math.max(1000, Math.round(finalSec * 1000));
            const bestLapMs = (Number.isFinite(playerRacer.bestLapTime) && playerRacer.bestLapTime > 0)
                ? Math.min(totalTimeMs, Math.round(playerRacer.bestLapTime * 1000))
                : Math.round(totalTimeMs / Math.max(1, totalLaps));
            const finalized = ghostRecorder.finalize({
                totalTimeMs,
                bestLapMs,
                driverTag: leaderboardStore.getDriverTag()
            });
            if (finalized) {
                GHOST_store.saveIfPersonalBest(finalized);
                syncGhostUIFromStore();
            }
        }

        if (multiplayerSession.isActive() && multiplayerSession.isHost() && !mpRoomClosedForRace) {
            const remoteHumans = racers.filter(r => r.isRemoteHuman);
            const allRemotesDone = remoteHumans.length === 0 || remoteHumans.every(r => r.finished);
            if (allRemotesDone) {
                mpRoomClosedForRace = true;
                multiplayerSession.closeRoomAfterRace(false);
            }
        }

        if (cupState.active) {
            finalizeCupStage(false);
            return;
        }

        ui.populateEndStats({
            subtitle: 'BORNEOTREK STAGE COMPLETE',
            title: `${ordinalRank(getPlayerRank())}!`,
            playerRacer,
            racers: getSortedRacers(),
            raceTime,
            stageId: currentStageId,
            isSpectator: false,
            isMultiplayer: multiplayerSession.isActive(),
            canRematch: multiplayerSession.canRematch()
        });
        if (resultsModalTimer) clearTimeout(resultsModalTimer);
        resultsModalTimer = setTimeout(() => {
            resultsModalTimer = null;
            if (gameState === 'FINISHED') ui.showResultsModal();
        }, 850);
    }

    function onPlayerWrecked() {
        if (gameState !== 'RACING') return;
        gameState = 'WRECKED';
        ui.setScreen('WRECKED');
        if (playerRacer) playerRacer.wrecked = true;
        resetAllInputs();
        mathGates.reset();
        audio.muteContinuous();
        if (multiplayerSession.isActive() && playerRacer) {
            playerRacer.finished = true;
            playerRacer.finishTime = raceTime;
            broadcastFinishedIfMp();
            if (multiplayerSession.isHost() && !mpRoomClosedForRace) {
                const remoteHumans = racers.filter(r => r.isRemoteHuman);
                const allRemotesDone = remoteHumans.length === 0 || remoteHumans.every(r => r.finished);
                if (allRemotesDone) {
                    mpRoomClosedForRace = true;
                    multiplayerSession.closeRoomAfterRace(false);
                }
            }
        }
        if (cupState.active) {
            finalizeCupStage(true);
            return;
        }
        ui.populateEndStats({
            subtitle: 'CAR HEALTH REACHED 0%',
            title: 'ENGINE WRECKED!',
            playerRacer,
            racers: getSortedRacers(),
            raceTime,
            stageId: currentStageId,
            isSpectator: false,
            isMultiplayer: multiplayerSession.isActive(),
            canRematch: multiplayerSession.canRematch()
        });
        if (resultsModalTimer) clearTimeout(resultsModalTimer);
        resultsModalTimer = setTimeout(() => {
            resultsModalTimer = null;
            if (gameState === 'WRECKED') ui.showResultsModal();
        }, 700);
    }

    function onPlayerOutOfFuel() {
        if (gameState !== 'RACING') return;
        gameState = 'WRECKED';
        ui.setScreen('WRECKED');
        if (playerRacer) playerRacer.wrecked = true;
        resetAllInputs();
        mathGates.reset();
        audio.muteContinuous();
        if (multiplayerSession.isActive() && playerRacer) {
            playerRacer.finished = true;
            playerRacer.finishTime = raceTime;
            broadcastFinishedIfMp();
            if (multiplayerSession.isHost() && !mpRoomClosedForRace) {
                const remoteHumans = racers.filter(r => r.isRemoteHuman);
                const allRemotesDone = remoteHumans.length === 0 || remoteHumans.every(r => r.finished);
                if (allRemotesDone) {
                    mpRoomClosedForRace = true;
                    multiplayerSession.closeRoomAfterRace(false);
                }
            }
        }
        if (cupState.active) {
            finalizeCupStage(true);
            return;
        }
        ui.populateEndStats({
            subtitle: 'TANK EMPTY — COLLECT FUEL BOTTLES!',
            title: 'OUT OF FUEL!',
            playerRacer,
            racers: getSortedRacers(),
            raceTime,
            stageId: currentStageId,
            isSpectator: false,
            isMultiplayer: multiplayerSession.isActive(),
            canRematch: multiplayerSession.canRematch()
        });
        if (resultsModalTimer) clearTimeout(resultsModalTimer);
        resultsModalTimer = setTimeout(() => {
            resultsModalTimer = null;
            if (gameState === 'WRECKED') ui.showResultsModal();
        }, 700);
    }

    function updateCamera(dt, focusRacer = playerRacer) {
        const targetRacer = focusRacer || playerRacer || racers[0];
        if (!targetRacer) return;
        const carWorld = targetRacer.visual.root.position;
        const f = track.getFrameAt(targetRacer.s);

        sunLight.position.set(carWorld.x + 82, carWorld.y + 44, carWorld.z - 98);
        sunLight.target.position.copy(carWorld);
        sunLight.target.updateMatrixWorld();

        if (gameState === 'MENU') {
            if (!isDraggingShowcase) showcaseAngle += dt * 0.34;
            const isWide = getSafeViewportSize().width >= 768;
            const radius = isWide ? 8.2 : 8.6;
            const camX = carWorld.x + Math.sin(showcaseAngle) * radius;
            const camY = carWorld.y + (isWide ? 2.05 : 2.35) + Math.sin(showcaseAngle * 0.5) * 0.14;
            const camZ = carWorld.z + Math.cos(showcaseAngle) * radius;
            camera.position.set(camX, camY, camZ);

            const lookTarget = new THREE.Vector3(carWorld.x, carWorld.y + 0.96, carWorld.z);
            if (isWide) {
                const viewDir = lookTarget.clone().sub(camera.position).normalize();
                const camRight = new THREE.Vector3().crossVectors(viewDir, new THREE.Vector3(0, 1, 0)).normalize();
                lookTarget.addScaledVector(camRight, 1.0);
            }
            camera.up.set(0, 1, 0);
            camera.lookAt(lookTarget);
            camera.fov = THREE.MathUtils.lerp(camera.fov, 46, dt * 4);
            camera.updateProjectionMatrix();

            garageKeyLight.intensity = 2.1;
            garageKeyLight.position.set(camX + (carWorld.x - camX) * 0.25, carWorld.y + 3.8, camZ + (carWorld.z - camZ) * 0.25);
            garageRimLight.intensity = 1.6;
            garageRimLight.position.set(carWorld.x - Math.sin(showcaseAngle) * 5.2, carWorld.y + 2.8, carWorld.z - Math.cos(showcaseAngle) * 5.2);
            lastSpeedFx = { blurStrength: 0, fovKick: 0, samples: 0, chromatic: 0 };
            return;
        }

        garageKeyLight.intensity = 0;
        garageRimLight.intensity = 0;

        if (gameState === 'COUNTDOWN') {
            lastSpeedFx = { blurStrength: 0, fovKick: 0, samples: 0, chromatic: 0 };
            const rawT = THREE.MathUtils.clamp(1 - countdownTimer / COUNTDOWN_DURATION, 0, 1);
            const easedT = rawT * rawT * (3 - 2 * rawT);
            const angle = THREE.MathUtils.lerp(0.58, Math.PI, easedT);
            const radius = THREE.MathUtils.lerp(6.4, 8.6, easedT);
            const height = THREE.MathUtils.lerp(1.55, 2.7, easedT);

            const orbitPos = carWorld.clone()
                .addScaledVector(f.tangent, Math.cos(angle) * radius)
                .addScaledVector(f.right, Math.sin(angle) * radius)
                .addScaledVector(f.up, height);
            const orbitLook = carWorld.clone()
                .addScaledVector(f.tangent, THREE.MathUtils.lerp(0.6, 12.0, easedT))
                .addScaledVector(f.up, THREE.MathUtils.lerp(0.95, 1.65, easedT));

            let backDist = 9.2, heightDist = 3.6, lookAhead = 25;
            if (cameraMode === 1) { backDist = 6.8; heightDist = 2.4; lookAhead = 30; }
            else if (cameraMode === 2) { backDist = -0.2; heightDist = 1.9; lookAhead = 38; }

            const chasePos = carWorld.clone()
                .addScaledVector(f.tangent, -backDist)
                .addScaledVector(f.up, heightDist);
            const chaseLook = carWorld.clone()
                .addScaledVector(f.tangent, lookAhead)
                .addScaledVector(f.up, cameraMode === 2 ? 1.5 : 1.9);

            const blend = THREE.MathUtils.smoothstep(rawT, 0.68, 1.0);
            camPosSmooth.lerpVectors(orbitPos, chasePos, blend);
            camLookSmooth.lerpVectors(orbitLook, chaseLook, blend);

            camera.position.copy(camPosSmooth);
            const cdBack = track.getFrameAt(targetRacer.s - 7);
            const cdFwd = track.getFrameAt(targetRacer.s + 7);
            const minCamY = Math.max(carWorld.y, cdBack.pos.y, cdFwd.pos.y) + 1.25;
            if (camera.position.y < minCamY) camera.position.y = minCamY;
            camera.up.lerp(f.up, Math.min(1, dt * 8));
            camera.lookAt(camLookSmooth);

            const targetFov = THREE.MathUtils.lerp(48, cameraMode === 2 ? 74 : 62, blend);
            camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 8));
            camera.updateProjectionMatrix();
            return;
        }

        if (isSpectatorMode && spectatorCamMode === 'heli') {
            lastSpeedFx = { blurStrength: 0, fovKick: 0, samples: 0, chromatic: 0 };
            const desiredPos = carWorld.clone()
                .addScaledVector(f.tangent, -24)
                .addScaledVector(f.right, 14)
                .addScaledVector(f.up, 22);
            const desiredLook = carWorld.clone()
                .addScaledVector(f.tangent, 18)
                .addScaledVector(f.up, 1.0);
            camPosSmooth.lerp(desiredPos, Math.min(1, dt * 5));
            camLookSmooth.lerp(desiredLook, Math.min(1, dt * 7));
            camera.position.copy(camPosSmooth);
            const minHeliY = carWorld.y + 12.0;
            if (camera.position.y < minHeliY) camera.position.y = minHeliY;
            camera.up.set(0, 1, 0);
            camera.fov = THREE.MathUtils.lerp(camera.fov, 54, Math.min(1, dt * 4));
            camera.updateProjectionMatrix();
            camera.lookAt(camLookSmooth);
            return;
        }

        const speedNorm = THREE.MathUtils.clamp(targetRacer.speed / 55, 0, 1.25);
        const effCamMode = isSpectatorMode ? 0 : cameraMode;
        const speedFx = REALISM_FX_computeSpeedEffect(
            targetRacer.speed,
            targetRacer.nitroState,
            targetRacer.shockwaveTimer,
            activeSettings.quality
        );
        lastSpeedFx = speedFx;
        const boostFovAdd = (targetRacer.shockwaveTimer > 0)
            ? 13
            : (targetRacer.nitroState === 2 ? 11 : (targetRacer.nitroState === 1 ? 7 : 0));
        const targetFov = Math.min(
            96,
            (effCamMode === 2 ? 74 : 62)
                + speedNorm * 14
                + boostFovAdd
                + (speedFx.fovKick || 0)
        );
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 6));
        camera.updateProjectionMatrix();

        let backDist = 9.2, heightDist = 3.6, lookAhead = 25;
        if (effCamMode === 1) { backDist = 6.8; heightDist = 2.4; lookAhead = 30; }
        else if (effCamMode === 2) { backDist = -0.2; heightDist = 1.9; lookAhead = 38; }

        if (effCamMode !== 2) {
            backDist += (targetRacer.nitroState === 2 ? 1.6 : (targetRacer.nitroState === 1 ? 0.8 : 0));
        }

        const desiredPos = carWorld.clone()
            .addScaledVector(f.tangent, -backDist)
            .addScaledVector(f.up, heightDist)
            .addScaledVector(f.right, targetRacer.steerInput * (effCamMode === 2 ? 0 : 0.9));

        const desiredLook = carWorld.clone()
            .addScaledVector(f.tangent, lookAhead)
            .addScaledVector(f.up, effCamMode === 2 ? 1.5 : 1.9);

        if (effCamMode === 2) {
            camPosSmooth.copy(desiredPos);
            camLookSmooth.copy(desiredLook);
        } else {
            camPosSmooth.lerp(desiredPos, Math.min(1, dt * (isSpectatorMode ? 6.5 : 11)));
            camLookSmooth.lerp(desiredLook, Math.min(1, dt * (isSpectatorMode ? 8.5 : 14)));
        }

        camera.position.copy(camPosSmooth);
        const sampleCamSurfaceY = sOff => {
            const cf = track.getFrameAt(targetRacer.s + sOff);
            const rx = camera.position.x - cf.pos.x;
            const rz = camera.position.z - cf.pos.z;
            const projLat = THREE.MathUtils.clamp(rx * cf.right.x + rz * cf.right.z, -17.2, 17.2);
            const dropY = track.getSurfaceOffsetY(projLat);
            const bankEdgeLift = Math.abs(cf.right.y) * 12.0;
            return Math.max(
                cf.pos.y + cf.right.y * projLat + cf.up.y * dropY,
                cf.pos.y + bankEdgeLift * 0.55
            );
        };
        const minSurfaceBeneathCam = Math.max(
            sampleCamSurfaceY(-backDist * 1.45),
            sampleCamSurfaceY(-backDist * 1.05),
            sampleCamSurfaceY(-backDist * 0.65),
            sampleCamSurfaceY(-backDist * 0.30),
            carWorld.y - 0.25
        );
        const minCamY = minSurfaceBeneathCam + (effCamMode === 2 ? 1.42 : (effCamMode === 1 ? 1.95 : 2.25));
        if (camPosSmooth.y < minCamY) camPosSmooth.y = minCamY;
        if (camera.position.y < minCamY) camera.position.y = minCamY;
        if (!isSpectatorMode && (camShake > 0.005 || targetRacer.nitroState === 2)) {
            const mag = camShake * 0.42 + (targetRacer.nitroState === 2 ? 0.06 : 0);
            camera.position.x += (Math.random() - 0.5) * mag;
            camera.position.y += (Math.random() - 0.5) * mag;
            camShake = Math.max(0, camShake - dt * 2.5);
        }

        camera.up.lerp(f.up, Math.min(1, dt * 6));
        camera.lookAt(camLookSmooth);
    }

    function degradeExtremeGraphicsOnError(reason = 'GPU limit reached — stepped down to HIGH') {
        const curQ = EXTREME_GFX_normalizeQuality(activeSettings.quality, 'medium');
        const fallbackQ = (curQ === 'extreme' || curQ === 'ultra') ? 'high' : 'low';
        if (typeof ui.forceStepDownQuality === 'function') {
            ui.forceStepDownQuality(fallbackQ, reason);
        } else {
            applyAllSettings({ ...activeSettings, quality: fallbackQ, shadows: fallbackQ !== 'low' });
        }
    }

    function renderSceneSafely(focusRacerRef = null) {
        if (webglContextLost) return;
        const prof = EXTREME_GFX_getProfile(activeSettings.quality);
        const caps = EXTREME_GFX_probeCapabilities(renderer, isTouchDevice());
        const isRain = currentWeatherId === 'tropical_rain';
        const wantedPlanar = isRain && prof.wetReflectionsMode === 'planar';
        const wantedIbl = isRain && (prof.wetReflectionsMode === 'ibl' || prof.wetReflectionsMode === 'planar');
        planarReflectActive = Boolean(wantedPlanar && caps.canUsePlanarReflections !== false);
        iblWetActive = Boolean(wantedIbl);

        const targetForY = focusRacerRef || playerRacer || racers[0];
        const planeY = (targetForY && Number.isFinite(targetForY.worldY))
            ? targetForY.worldY
            : ((targetForY && targetForY.visual && targetForY.visual.root) ? targetForY.visual.root.position.y : 0);

        const useBlur = Boolean(
            (gameState === 'RACING' || gameState === 'FINISHED')
            && !(isSpectatorMode && spectatorCamMode === 'heli')
            && lastSpeedFx
            && lastSpeedFx.blurStrength > 0.004
            && lastSpeedFx.samples > 0
        );

        try {
            planarReflector.update(
                renderer,
                scene,
                camera,
                planeY,
                (worldFeatures && worldFeatures.roadSurfaceMeshes) ? worldFeatures.roadSurfaceMeshes : [],
                {
                    planarEnabled: planarReflectActive,
                    iblEnabled: iblWetActive,
                    wetReflectIntensity: prof.wetReflectIntensity || 0.0
                }
            );
            radialBlurPass.render(renderer, scene, camera, useBlur ? lastSpeedFx : null);
            firstFrameChecked = true;
        } catch (_) {
            firstFrameChecked = true;
            planarReflectActive = false;
            if (activeSettings.quality === 'extreme' || activeSettings.quality === 'ultra') {
                degradeExtremeGraphicsOnError('Render error under high ceiling — stepped down to HIGH');
            } else {
                scene.environment = null;
                renderer.shadowMap.enabled = false;
                sunLight.castShadow = false;
            }
            scene.traverse(obj => {
                if (obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    for (let i = 0; i < mats.length; i++) {
                        if (mats[i]) {
                            mats[i].normalMap = null;
                            mats[i].bumpMap = null;
                            mats[i].roughnessMap = null;
                            mats[i].needsUpdate = true;
                        }
                    }
                }
            });
            try {
                renderer.render(scene, camera);
            } catch (_err) {}
        }
    }

    let lastFrameTime = performance.now();

    const MAX_PHYS_DT = 1 / 60;

    function animate(now) {
        requestAnimationFrame(animate);
        const rawFrameMs = Math.max(0, now - lastFrameTime);
        const dt = Math.min(0.033, Math.max(0.001, rawFrameMs * 0.001));
        lastFrameTime = now;

        const trackFps = activeSettings.showFps || activeSettings.quality === 'extreme';
        if (trackFps) {
            if (rawFrameMs < 1000) {
                fpsAccumMs += rawFrameMs;
                fpsFrames++;
            }
            if (fpsAccumMs >= 250 && fpsFrames > 0) {
                const instantFps = (fpsFrames * 1000) / fpsAccumMs;
                fpsSmoothed = fpsSmoothed * 0.35 + instantFps * 0.65;
                if (activeSettings.showFps && typeof ui.updateFps === 'function') {
                    ui.updateFps(Math.round(fpsSmoothed));
                }
                if (activeSettings.quality === 'extreme' && gameState === 'RACING' && !orientationBlocked) {
                    if (fpsSmoothed < 32) {
                        extremeLowFpsAccumSec += fpsAccumMs * 0.001;
                        if (extremeLowFpsAccumSec >= 1.75 && typeof ui.setExtremeLowFpsHint === 'function') {
                            ui.setExtremeLowFpsHint(true);
                        }
                    } else if (fpsSmoothed > 44 && extremeLowFpsAccumSec > 0) {
                        extremeLowFpsAccumSec = 0;
                        if (typeof ui.setExtremeLowFpsHint === 'function') {
                            ui.setExtremeLowFpsHint(false);
                        }
                    }
                }
                fpsAccumMs = 0;
                fpsFrames = 0;
            }
        } else {
            fpsAccumMs = 0;
            fpsFrames = 0;
        }

        if (orientationBlocked || (gameState === 'PAUSED' && !multiplayerSession.isActive())) {
            renderSceneSafely();
            return;
        }

        let focusRacer = isSpectatorMode ? getSpectatorFocusRacer(dt) : playerRacer;
        if (!focusRacer && racers.length > 0) focusRacer = racers[0];

        if (worldFeatures.riverWaterTex) {
            worldFeatures.riverWaterTex.offset.x += dt * 0.45;
            worldFeatures.riverWaterTex.offset.y -= dt * 0.12;
        }
        if (worldFeatures.updateSpectators) {
            worldFeatures.updateSpectators(now * 0.001, focusRacer ? focusRacer.visual.root.position : null);
        }

        for (let i = 0; i < worldFeatures.nitroPickups.length; i++) {
            const p = worldFeatures.nitroPickups[i];
            if (p.cooldown > 0) {
                p.cooldown -= dt;
                if (p.cooldown <= 0) p.mesh.visible = true;
            } else {
                p.mesh.rotation.y += dt * 2.5;
                p.mesh.position.copy(p.basePos).addScaledVector(p.up, Math.sin(now * 0.004 + i) * 0.3);
            }
        }

        for (let i = 0; i < worldFeatures.fuelPickups.length; i++) {
            const fp = worldFeatures.fuelPickups[i];
            if (fp.cooldown > 0) {
                fp.cooldown -= dt;
                if (fp.cooldown <= 0) fp.mesh.visible = true;
            } else {
                fp.mesh.rotation.y += dt * 2.1;
                fp.mesh.position.copy(fp.basePos).addScaledVector(fp.up, Math.sin(now * 0.0045 + i * 1.3) * 0.34);
            }
        }

        if (gameState === 'COUNTDOWN') {
            if (multiplayerSession.isActive() && lastMpStartAt > 0) {
                countdownTimer = Math.max(0, (lastMpStartAt - Date.now()) / 1000);
            } else {
                countdownTimer -= dt;
            }
            const num = countdownTimer <= 0 ? 0 : Math.max(1, Math.min(3, Math.ceil((countdownTimer / COUNTDOWN_DURATION) * 3)));
            if (num !== lastCountNum && num >= 0) {
                lastCountNum = num;
                if (num > 0) {
                    ui.setCountdown(String(num), true, String(num));
                    audio.playCountdown(false, num);
                } else {
                    ui.setCountdown('GO!', true, 'go');
                    audio.playCountdown(true, 0);
                    gameState = 'RACING';
                    if (goHideTimer) clearTimeout(goHideTimer);
                    goHideTimer = setTimeout(() => {
                        ui.setCountdown('', false);
                        goHideTimer = null;
                    }, 750);
                }
            }
            const elapsed = COUNTDOWN_DURATION - Math.max(0, countdownTimer);
            const revBlip = Math.max(0, Math.sin(elapsed * 5.2)) * 0.34;
            audio.update({
                speed: 0,
                topSpeedMs: focusRacer ? focusRacer.topSpeedMs : 50,
                speedRatio: 0,
                throttleInput: revBlip,
                brakeInput: 0,
                boostLevel: focusRacer && focusRacer.spec.isEV ? 1.0 : (0.25 + revBlip * 0.4),
                nitroState: 0,
                surfaceType: focusRacer ? focusRacer.currentSurface.type : 'asphalt',
                wheelSurface: focusRacer ? focusRacer.wheelSurface : 'asphalt',
                onVerge: focusRacer ? focusRacer.onVerge : false,
                lateralSlip: focusRacer ? focusRacer.lateralSlip : 0,
                mudFactor: focusRacer && focusRacer.currentSurface ? (focusRacer.currentSurface.mudFactor || 0) : 0,
                isAirborne: false,
                airborneTime: 0,
                spec: focusRacer ? focusRacer.spec : VEHICLE_CATALOG[0],
                dt,
                countdown: true,
                active: gameState === 'COUNTDOWN'
            });
            if (isSpectatorMode && typeof ui.updateSpectatorHUD === 'function') {
                ui.updateSpectatorHUD({
                    racers,
                    focusRacer,
                    track,
                    roomCode: multiplayerSession.getRoomCode(),
                    camMode: spectatorCamMode,
                    focusIndex: focusRacer ? Math.max(0, racers.indexOf(focusRacer)) : 0,
                    raceTime,
                    totalLaps,
                    stageName: currentStageCfg ? currentStageCfg.shortName : ''
                });
            } else {
                if (!multiplayerSession.isActive()) {
                    ghostActor.update(0, dt, track, true);
                }
                const previewMarkers = mathGates.active && !mathGates.resolved
                    ? [...lapGateMarkers, { s: ((mathGates.gateDistance % track.length) + track.length) % track.length, state: 'active' }]
                    : lapGateMarkers;
                ui.updateHUD({
                    playerRacer,
                    racers,
                    track,
                    totalLaps,
                    raceTime,
                    playerRank: getPlayerRank(),
                    ghostState: !multiplayerSession.isActive() ? ghostActor.getState() : null,
                    gateMarkers: previewMarkers,
                    cupStageNum: cupState.active ? (cupState.stageIdx + 1) : 0
                });
            }
        } else if (gameState === 'RACING' || gameState === 'FINISHED' || ((gameState === 'PAUSED' || gameState === 'WRECKED') && multiplayerSession.isActive())) {
            const mpActive = multiplayerSession.isActive();
            if (mpActive) {
                const nowMs = Date.now();
                const remoteMap = multiplayerSession.getRemoteStates(nowMs);
                if (remoteMap && typeof remoteMap === 'object') {
                    Object.keys(remoteMap).forEach(pid => {
                        const r = mpSlotMap.get(pid);
                        if (r) r.applyRemoteState(remoteMap[pid], dt);
                    });
                }
                if (!multiplayerSession.isHost() && mpAiSlotMap.size > 0) {
                    const remoteAiMap = multiplayerSession.getRemoteAiStates(nowMs);
                    if (remoteAiMap && typeof remoteAiMap === 'object') {
                        Object.keys(remoteAiMap).forEach(botId => {
                            const r = mpAiSlotMap.get(botId);
                            if (r) r.applyRemoteState(remoteAiMap[botId], dt);
                        });
                    }
                }
            }

            const weatherGripMult = currentWeatherCfg && Number.isFinite(currentWeatherCfg.gripMult)
                ? currentWeatherCfg.gripMult
                : 1.0;

            const physSteps = Math.min(3, Math.max(1, Math.ceil(dt / MAX_PHYS_DT)));
            const physDt = dt / physSteps;
            for (let step = 0; step < physSteps; step++) {
                if (gameState === 'RACING' || ((gameState === 'PAUSED' || gameState === 'WRECKED') && mpActive)) raceTime += physDt;

                for (let i = 0; i < racers.length; i++) {
                    if (!racers[i].isRemoteHuman && !racers[i].isRemoteAi && !(gameState === 'WRECKED' && racers[i] === playerRacer)) {
                        racers[i].update(physDt, input, worldFeatures, particles, racers, totalLaps, raceTime, mathGates, gameState, weatherGripMult);
                    }
                }

                resolveCarCollisions();
            }

            if (mpActive && multiplayerSession.isHost() && mpAiSlotMap.size > 0) {
                mpAiBroadcastAccum += dt;
                let anyBotFinished = false;
                mpAiSlotMap.forEach(r => {
                    if (r && r.finished) anyBotFinished = true;
                });
                if (mpAiBroadcastAccum >= 0.1 || anyBotFinished) {
                    mpAiBroadcastAccum = 0;
                    const aiBatch = {};
                    mpAiSlotMap.forEach((r, botId) => {
                        if (!r) return;
                        aiBatch[botId] = {
                            s: r.totalDistance,
                            lateral: r.lateral,
                            speed: r.speed,
                            yaw: r.steerInput,
                            nitroState: r.nitroState,
                            lap: r.currentLap,
                            finished: r.finished,
                            finishTime: r.finishTime
                        };
                    });
                    multiplayerSession.broadcastAiStates(aiBatch);
                }
            }

            if (mpActive && !isSpectatorMode && playerRacer) {
                mpBroadcastAccum += dt;
                if (mpBroadcastAccum >= 0.055 || (playerRacer.finished && !mpFinishedSent)) {
                    mpBroadcastAccum = 0;
                    if (playerRacer.finished) mpFinishedSent = true;
                    multiplayerSession.broadcastState({
                        s: playerRacer.totalDistance,
                        lateral: playerRacer.lateral,
                        speed: playerRacer.speed,
                        yaw: playerRacer.steerInput,
                        nitroState: playerRacer.nitroState,
                        lap: playerRacer.currentLap,
                        finished: playerRacer.finished,
                        finishTime: playerRacer.finishTime
                    });
                }

                if ((gameState === 'FINISHED' || gameState === 'WRECKED') && multiplayerSession.isHost() && !mpRoomClosedForRace) {
                    const remoteHumans = racers.filter(r => r.isRemoteHuman);
                    const allRemotesDone = remoteHumans.length === 0 || remoteHumans.every(r => r.finished);
                    mpHostFinishWaitTimer += dt;
                    if (allRemotesDone || mpHostFinishWaitTimer >= 15.0) {
                        mpRoomClosedForRace = true;
                        multiplayerSession.closeRoomAfterRace(false);
                    }
                }
            }

            if (!isSpectatorMode && gameState === 'RACING' && playerRacer) {
                mathGates.update(dt, playerRacer, particles, track.length * totalLaps);
                if (!mpActive) {
                    ghostRecorder.recordSample(raceTime, playerRacer, false);
                    ghostActor.update(raceTime, dt, track, true);

                    if (playerRacer.currentLap > lastTrackedLap) {
                        lastTrackedLap = playerRacer.currentLap;
                        lapGateMarkers = [];
                    }
                    const sectorLen = track.length / 3;
                    while (nextSectorIdx <= totalLaps * 3 && playerRacer.totalDistance >= nextSectorIdx * sectorLen) {
                        const isLapEnd = (nextSectorIdx % 3) === 0;
                        const sLabel = isLapEnd ? `L${Math.round(nextSectorIdx / 3)}` : `S${nextSectorIdx % 3}`;
                        ghostRecorder.recordSectorSplit(nextSectorIdx, Math.round(raceTime * 1000));
                        if (nextSectorIdx < totalLaps * 3) {
                            triggerSplitDeltaAtDistance(nextSectorIdx * sectorLen, sLabel);
                        }
                        nextSectorIdx++;
                    }
                }
            }

            if (isSpectatorMode && (gameState === 'RACING' || gameState === 'PAUSED')) {
                const humanRacers = racers.filter(r => r.isRemoteHuman);
                const anyFinished = racers.some(r => r.finished);
                if (anyFinished && spectatorFinishLeaderTime === null) {
                    spectatorFinishLeaderTime = raceTime;
                }
                const allHumansFinished = humanRacers.length > 0
                    ? humanRacers.every(r => r.finished)
                    : racers.every(r => r.finished);
                const graceElapsed = spectatorFinishLeaderTime !== null && (raceTime - spectatorFinishLeaderTime) >= 20.0;
                if (allHumansFinished || racers.every(r => r.finished) || graceElapsed) {
                    onSpectatorRaceFinished();
                }
            }

            particles.update(dt);
            wheelParticlePool.update(dt);
            focusRacer = isSpectatorMode ? getSpectatorFocusRacer(0) : playerRacer;
            if (!focusRacer && racers.length > 0) focusRacer = racers[0];

            if (isSpectatorMode && typeof ui.updateSpectatorHUD === 'function') {
                ui.updateSpectatorHUD({
                    racers,
                    focusRacer,
                    track,
                    roomCode: multiplayerSession.getRoomCode(),
                    camMode: spectatorCamMode,
                    focusIndex: focusRacer ? Math.max(0, racers.indexOf(focusRacer)) : 0,
                    raceTime,
                    totalLaps,
                    stageName: currentStageCfg ? currentStageCfg.shortName : ''
                });
            } else {
                const activeMarkers = mathGates.active && !mathGates.resolved
                    ? [...lapGateMarkers, { s: ((mathGates.gateDistance % track.length) + track.length) % track.length, state: 'active' }]
                    : lapGateMarkers;
                ui.updateHUD({
                    playerRacer,
                    racers,
                    track,
                    totalLaps,
                    raceTime,
                    playerRank: getPlayerRank(),
                    ghostState: !mpActive ? ghostActor.getState() : null,
                    gateMarkers: activeMarkers,
                    cupStageNum: cupState.active ? (cupState.stageIdx + 1) : 0
                });
            }

            if (focusRacer) {
                if (isSpectatorMode && focusRacer.spec && focusRacer.spec.id !== lastSpectatorAudioSpecId) {
                    lastSpectatorAudioSpecId = focusRacer.spec.id;
                    audio.setVehicle(focusRacer.spec);
                }
                const speedRatio = THREE.MathUtils.clamp(focusRacer.speed / Math.max(25, focusRacer.topSpeedMs), 0, 1.3);
                audio.update({
                    speed: focusRacer.speed,
                    topSpeedMs: focusRacer.topSpeedMs,
                    speedRatio,
                    throttleInput: focusRacer.throttleInput,
                    brakeInput: focusRacer.brakeInput,
                    boostLevel: focusRacer.boostLevel,
                    nitroState: focusRacer.nitroState,
                    surfaceType: focusRacer.currentSurface.type,
                    wheelSurface: focusRacer.wheelSurface,
                    onVerge: focusRacer.onVerge,
                    lateralSlip: focusRacer.lateralSlip,
                    mudFactor: focusRacer.currentSurface.mudFactor || 0,
                    isAirborne: false,
                    airborneTime: 0,
                    spec: focusRacer.spec,
                    dt,
                    active: gameState !== 'WRECKED' && (gameState === 'RACING' || (gameState === 'PAUSED' && mpActive))
                });
            }
        } else if (gameState === 'WRECKED') {
            particles.update(dt);
            wheelParticlePool.update(dt);
        }

        // Update Pass 2 lighting shaders & chassis-attached lamp/volumetric/contact-AO rigs
        const lampProf = EXTREME_GFX_getProfile(activeSettings.quality);
        const nowSec = now * 0.001;
        REALISM_LIGHT_updateCanopyShadow({
            timeSec: nowSec,
            stageId: currentStageId,
            weatherId: currentWeatherId,
            enabled: Boolean(lampProf.dappledCanopyEnabled),
            strengthMult: lampProf.dappledCanopyStrength || 0
        });
        for (let i = 0; i < racers.length; i++) {
            const r = racers[i];
            if (!r || !r.visual || !r.visual.root || !r.visual.root.userData) continue;
            const rig = r.visual.root.userData.lampOverlayRig;
            if (rig) {
                const braking = gameState !== 'MENU' && (r.brakeInput > 0.05 || (r.isPlayer && gameState === 'COUNTDOWN'));
                const reversing = gameState !== 'MENU' && r.speed < -0.5;
                V4_LAMP_updateOverlayRig(rig, {
                    weatherId: currentWeatherId,
                    isGarage: gameState === 'MENU',
                    braking,
                    reversing,
                    wrecked: Boolean(r.wrecked || r.isWrecked),
                    beamReachMult: lampProf.lampBeamReachMult,
                    volumetricEnabled: Boolean(lampProf.volumetricHeadlights),
                    volumetricAlphaMult: Number.isFinite(lampProf.volumetricBeamAlphaMult) ? lampProf.volumetricBeamAlphaMult : 1.0,
                    timeSec: nowSec,
                    dt
                });
            }
            const aoRig = r.visual.root.userData.contactAORig;
            if (aoRig) {
                REALISM_LIGHT_updateVehicleContactAO(aoRig, {
                    isGarage: gameState === 'MENU',
                    weatherId: currentWeatherId,
                    suspOffset: r.suspOffset || 0,
                    enabled: Boolean(lampProf.contactAOEnabled)
                });
            }
        }

        updateCamera(dt, focusRacer);
        REALISM_LIGHT_updateFoliageRim(
            camera,
            sunLight,
            currentWeatherId,
            lampProf.foliageRimEnabled ? (lampProf.foliageRimStrength || 1.0) : 0.0
        );
        drawSpeedLines(dt, focusRacer);
        renderSceneSafely(focusRacer);
    }

    function handleResize() {
        isHandlingResize = true;
        try {
            const { width: w, height: h } = getSafeViewportSize();
            activeDprCap = EXTREME_GFX_computeSafeDpr(activeSettings.quality, w, h, renderer, isTouchDevice());
            renderer.setPixelRatio(activeDprCap);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
            radialBlurPass.resize(w, h, activeDprCap);
            if (fxCanvas) {
                fxCanvas.width = w;
                fxCanvas.height = h;
            }
            checkOrientationLock();
        } finally {
            isHandlingResize = false;
        }
    }

    let orientationResizeTimer = null;
    let orientationResizeFollowupTimer = null;
    function scheduleOrientationResize() {
        if (orientationResizeTimer) clearTimeout(orientationResizeTimer);
        if (orientationResizeFollowupTimer) clearTimeout(orientationResizeFollowupTimer);
        orientationResizeTimer = setTimeout(() => {
            orientationResizeTimer = null;
            handleResize();
        }, 60);
        orientationResizeFollowupTimer = setTimeout(() => {
            orientationResizeFollowupTimer = null;
            handleResize();
        }, 220);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('pageshow', () => {
        handleResize();
        setTimeout(handleResize, 120);
    });
    window.addEventListener('orientationchange', scheduleOrientationResize);
    if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.addEventListener === 'function') {
        screen.orientation.addEventListener('change', scheduleOrientationResize);
    }
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', handleResize);
        window.visualViewport.addEventListener('scroll', handleResize);
    }
    if (typeof ResizeObserver === 'function' && gameContainer) {
        const containerObserver = new ResizeObserver(() => handleResize());
        containerObserver.observe(gameContainer);
    }

    gameCanvas.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        webglContextLost = true;
        if (activeSettings.quality === 'extreme' || activeSettings.quality === 'ultra') {
            degradeOnContextRestore = true;
        }
    });
    gameCanvas.addEventListener('webglcontextrestored', () => {
        const touchNow = isTouchDevice();
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        if (degradeOnContextRestore) {
            degradeOnContextRestore = false;
            degradeExtremeGraphicsOnError('WebGL context restored — stepped down to HIGH');
        }
        renderer.shadowMap.enabled = Boolean(activeSettings.shadows);
        renderer.shadowMap.type = touchNow ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
        const vpRestored = getSafeViewportSize();
        activeDprCap = EXTREME_GFX_computeSafeDpr(activeSettings.quality, vpRestored.width, vpRestored.height, renderer, touchNow);
        renderer.setPixelRatio(activeDprCap);
        REALISM_PBR_disposeEnvCache();
        refreshWeatherEnvironment(currentWeatherCfg);
        webglContextLost = false;
        firstFrameChecked = false;
        scene.traverse(obj => {
            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (let i = 0; i < mats.length; i++) {
                    const m = mats[i];
                    if (!m) continue;
                    if (m.map) m.map.needsUpdate = true;
                    if (m.normalMap) m.normalMap.needsUpdate = true;
                    if (m.bumpMap) m.bumpMap.needsUpdate = true;
                    if (m.roughnessMap) m.roughnessMap.needsUpdate = true;
                    if (m.alphaMap) m.alphaMap.needsUpdate = true;
                    if (m.envMap) m.envMap.needsUpdate = true;
                    m.needsUpdate = true;
                }
            }
        });
        if (scene.environment) scene.environment.needsUpdate = true;
        applyAllSettings(activeSettings);
        handleResize();
    });

    function toggleSound() {
        const next = !activeSettings.soundEnabled;
        if (next) audio.init();
        activeSettings.soundEnabled = next;
        if (typeof audio.applyAudioSettings === 'function') {
            audio.applyAudioSettings(activeSettings);
        } else {
            audio.setEnabled(next);
        }
        ui.setSoundLabel(next);
    }

    function isFullscreenActive() {
        if (typeof ui.isFullscreenActive === 'function') {
            return ui.isFullscreenActive();
        }
        return Boolean(
            document.fullscreenElement
            || document.webkitFullscreenElement
            || document.mozFullScreenElement
            || document.msFullscreenElement
        );
    }

    function syncFullscreenUI() {
        if (typeof ui.setFullscreenState === 'function') {
            ui.setFullscreenState(isFullscreenActive());
        }
    }

    function toggleFullscreen() {
        if (typeof ui.toggleFullscreen === 'function') {
            ui.toggleFullscreen();
            return;
        }
        try {
            if (isFullscreenActive()) {
                const exitFs = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
                if (typeof exitFs === 'function') {
                    const res = exitFs.call(document);
                    if (res && typeof res.catch === 'function') res.catch(() => {});
                }
            } else {
                const root = document.documentElement;
                if (!root) return;
                const reqFs = root.requestFullscreen || root.webkitRequestFullscreen || root.mozRequestFullScreen || root.msRequestFullscreen;
                if (typeof reqFs === 'function') {
                    const res = reqFs.call(root);
                    if (res && typeof res.catch === 'function') res.catch(() => {});
                }
            }
        } catch (_) {}
    }

    function onFullscreenEvent() {
        syncFullscreenUI();
        handleResize();
        setTimeout(handleResize, 80);
    }
    document.addEventListener('fullscreenchange', onFullscreenEvent);
    document.addEventListener('webkitfullscreenchange', onFullscreenEvent);
    document.addEventListener('mozfullscreenchange', onFullscreenEvent);
    document.addEventListener('MSFullscreenChange', onFullscreenEvent);
    window.addEventListener('borneotrek:fullscreenchange', onFullscreenEvent);

    function toggleAutoGas() {
        autoGas = !autoGas;
        activeSettings.autoGas = autoGas;
        syncCombinedInput();
        ui.setAutoGasLabel(autoGas);
    }

    function cycleCameraMode() {
        if (isSpectatorMode) {
            const modes = ['auto', 'heli', 'driver'];
            const nextIdx = (modes.indexOf(spectatorCamMode) + 1) % modes.length;
            spectatorCamMode = modes[nextIdx];
            if (typeof ui.setSpectatorCamMode === 'function') {
                ui.setSpectatorCamMode(spectatorCamMode, spectatorTargetSlot);
            }
            return;
        }
        cameraMode = (cameraMode + 1) % 3;
        if (typeof ui.setCameraLabel === 'function') {
            ui.setCameraLabel(cameraMode);
        }
    }

    window.addEventListener('keydown', e => {
        const targetTag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT' || (e.target && e.target.isContentEditable)) {
            return;
        }
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        if (gameState === 'MENU' && !e.repeat) {
            if (typeof ui.isRaceSettingOpen === 'function' && ui.isRaceSettingOpen()) return;
            if (typeof ui.isOpponentLineupOpen === 'function' && ui.isOpponentLineupOpen()) return;
            if (typeof ui.isMultiplayerLobbyOpen === 'function' && ui.isMultiplayerLobbyOpen()) return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') { cycleGarageCar(-1); return; }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') { cycleGarageCar(1); return; }
        }
        if (isSpectatorMode && (gameState === 'COUNTDOWN' || gameState === 'RACING' || gameState === 'FINISHED') && !e.repeat) {
            const slotMatch = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
            if (slotMatch) {
                const ranked = getSortedRacers();
                const picked = ranked[Number(slotMatch[1]) - 1];
                spectatorTargetSlot = picked
                    ? Math.max(0, racers.indexOf(picked))
                    : Math.max(0, Math.min(racers.length - 1, Number(slotMatch[1]) - 1));
                spectatorCamMode = 'driver';
                if (typeof ui.setSpectatorCamMode === 'function') {
                    ui.setSpectatorCamMode(spectatorCamMode, spectatorTargetSlot);
                }
                return;
            }
        }
        if (!isSpectatorMode) {
            if (e.code === 'KeyW' || e.code === 'ArrowUp') keyInput.up = true;
            if (e.code === 'KeyS' || e.code === 'ArrowDown') keyInput.down = true;
            if (e.code === 'KeyA' || e.code === 'ArrowLeft') keyInput.left = true;
            if (e.code === 'KeyD' || e.code === 'ArrowRight') keyInput.right = true;
            syncCombinedInput();

            if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && gameState === 'RACING' && playerRacer) {
                playerRacer.activateNitro();
            }
            if (e.code === 'KeyR' && !e.repeat && gameState === 'RACING' && playerRacer) playerRacer.recoverToTrack();
        }
        if (e.code === 'KeyC' && !e.repeat) cycleCameraMode();
        if (e.code === 'KeyM' && !e.repeat) toggleSound();
        if (e.code === 'KeyF' && !e.repeat) toggleFullscreen();
        if (e.code === 'Escape' && !e.repeat) {
            if (typeof ui.isExtremeWarningOpen === 'function' && ui.isExtremeWarningOpen()) {
                if (typeof ui.cancelExtremeQualityWarning === 'function') ui.cancelExtremeQualityWarning();
                return;
            }
            if (typeof ui.isChangelogOpen === 'function' && ui.isChangelogOpen()) {
                if (typeof ui.closeChangelog === 'function') ui.closeChangelog();
                return;
            }
            if (typeof ui.isSettingsOpen === 'function' && ui.isSettingsOpen()) {
                if (typeof ui.closeSettings === 'function') ui.closeSettings();
                return;
            }
            if (typeof ui.isRaceSettingOpen === 'function' && ui.isRaceSettingOpen()) {
                if (typeof ui.closeRaceSetting === 'function') ui.closeRaceSetting();
                return;
            }
            if (typeof ui.isOpponentLineupOpen === 'function' && ui.isOpponentLineupOpen()) {
                if (typeof ui.closeOpponentLineup === 'function') ui.closeOpponentLineup();
                return;
            }
            if (gameState === 'RACING') pauseRace();
            else if (gameState === 'PAUSED') resumeRace();
        }
    });

    window.addEventListener('keyup', e => {
        if (e.code === 'KeyW' || e.code === 'ArrowUp') keyInput.up = false;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') keyInput.down = false;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') keyInput.left = false;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') keyInput.right = false;
        syncCombinedInput();
    });

    const stopShowcaseDrag = () => {
        if (!isDraggingShowcase) return;
        isDraggingShowcase = false;
        gameCanvas.style.cursor = gameState === 'MENU' ? 'grab' : 'default';
    };

    window.addEventListener('blur', () => {
        resetAllInputs();
        stopShowcaseDrag();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            resetAllInputs();
            stopShowcaseDrag();
        }
    });

    gameCanvas.style.cursor = 'grab';
    gameCanvas.addEventListener('pointerdown', e => {
        if (gameState !== 'MENU') return;
        isDraggingShowcase = true;
        dragLastX = e.clientX;
        gameCanvas.style.cursor = 'grabbing';
    });
    window.addEventListener('pointermove', e => {
        if (!isDraggingShowcase || gameState !== 'MENU') return;
        const dx = e.clientX - dragLastX;
        dragLastX = e.clientX;
        showcaseAngle -= dx * 0.011;
    });
    window.addEventListener('pointerup', stopShowcaseDrag);
    window.addEventListener('pointercancel', stopShowcaseDrag);

    ui.mount({
        onPrepareAudio: () => {
            audio.init();
            audio.resume();
        },
        onDraftTick: stepIdx => {
            if (typeof audio.playDraftTick === 'function') {
                audio.playDraftTick(stepIdx);
            }
        },
        onDraftLock: isWildcard => {
            if (typeof audio.playDraftLock === 'function') {
                audio.playDraftLock(isWildcard);
            }
        },
        onSelectStage: stageId => {
            loadStage(stageId, currentWeatherId);
        },
        onSelectWeather: weatherId => {
            loadStage(currentStageId, weatherId);
        },
        onSelectGatePack: packId => {
            currentGatePackId = normalizeGatePackId(packId);
            if (typeof mathGates.setGatePack === 'function') {
                mathGates.setGatePack(currentGatePackId);
            }
            if (typeof ui.setGatePackSelection === 'function') {
                ui.setGatePackSelection(currentGatePackId);
            }
        },
        onSelectCar: idx => {
            selectedCarIndex = idx;
            currentBotEntries = null;
            refreshGarageUI();
            rebuildRacers();
            if (multiplayerSession.isActive() && !multiplayerSession.isSpectatorHost() && VEHICLE_CATALOG[selectedCarIndex]) {
                multiplayerSession.updateLobbyCar(VEHICLE_CATALOG[selectedCarIndex].id).catch(() => {});
            }
        },
        onCycleCar: dir => cycleGarageCar(dir),
        onSelectCategory: cat => {
            activeCategory = cat;
            refreshGarageUI();
        },
        onSelectLaps: laps => {
            const nextLaps = Math.max(1, Math.min(20, Math.round(Number(laps) || 3)));
            totalLaps = nextLaps;
            const foundIdx = lapChoices.indexOf(nextLaps);
            if (foundIdx >= 0) lapChoiceIdx = foundIdx;
            ui.setLapsLabel(totalLaps);
            syncGhostUIFromStore();
        },
        onToggleLaps: () => {
            lapChoiceIdx = (lapChoiceIdx + 1) % lapChoices.length;
            totalLaps = lapChoices[lapChoiceIdx];
            ui.setLapsLabel(totalLaps);
            syncGhostUIFromStore();
        },
        onGhostModeChange: mode => {
            GHOST_store.setMode(mode);
            syncGhostUIFromStore();
        },
        onGhostExport: () => {
            const ghost = GHOST_store.getExportableGhost(currentStageId, totalLaps);
            if (!ghost) {
                return { ok: false, error: 'Finish a single-player run on this stage/laps first to export a ghost.' };
            }
            const code = GHOST_exportPayloadString(ghost);
            return { ok: Boolean(code), code, ghost };
        },
        onGhostImport: rawStr => {
            const res = GHOST_store.setImportedGhost(rawStr);
            if (!res || !res.ok || !res.ghost) {
                return res || { ok: false, error: 'Invalid ghost payload.' };
            }
            const g = res.ghost;
            if (g.laps && g.laps !== totalLaps) {
                totalLaps = g.laps;
                const foundIdx = lapChoices.indexOf(totalLaps);
                if (foundIdx >= 0) lapChoiceIdx = foundIdx;
                ui.setLapsLabel(totalLaps);
            }
            if (g.stageId && g.stageId !== currentStageId) {
                loadStage(g.stageId, currentWeatherId);
            } else {
                syncGhostUIFromStore();
            }
            return res;
        },
        onToggleAutoGas: toggleAutoGas,
        onStartRace: botEntries => startRace(botEntries),
        onStartSabahCup: botEntries => startSabahCup(botEntries),
        onReplaySabahCup: () => startSabahCup(currentBotEntries),
        onCupRepair: mode => repairCupHull(mode),
        onCupNextStage: () => advanceCupNextStage(),
        onCreateMpRoom: async (opts = {}) => {
            try {
                audio.init();
                const car = VEHICLE_CATALOG[selectedCarIndex] || VEHICLE_CATALOG[0];
                const nextLaps = Number.isFinite(Number(opts.laps)) ? Number(opts.laps) : totalLaps;
                const nextStage = opts.stageId || currentStageId;
                const nextWeather = opts.weatherId || currentWeatherId;
                const nextGatePack = normalizeGatePackId(opts.gatePackId || currentGatePackId);

                totalLaps = nextLaps;
                ui.setLapsLabel(totalLaps);
                if (nextStage !== currentStageId || nextWeather !== currentWeatherId) {
                    loadStage(nextStage, nextWeather);
                }
                if (nextGatePack !== currentGatePackId) {
                    currentGatePackId = nextGatePack;
                    if (typeof mathGates.setGatePack === 'function') mathGates.setGatePack(currentGatePackId);
                    if (typeof ui.setGatePackSelection === 'function') ui.setGatePackSelection(currentGatePackId);
                }

                lastMpStartAt = 0;
                const rawAiCount = opts.aiCount;
                let initialAiCount;
                if (rawAiCount === undefined || rawAiCount === null || rawAiCount === 'auto') {
                    mpAutoAiFill = true;
                    mpRequestedAiCount = opts.spectatorHost ? 6 : 5;
                    initialAiCount = mpRequestedAiCount;
                } else {
                    mpAutoAiFill = false;
                    mpRequestedAiCount = Math.max(0, Math.min(12, parseInt(rawAiCount, 10) || 0));
                    initialAiCount = mpRequestedAiCount;
                }
                const customPayload = currentGatePackId === 'custom_teacher' ? CUSTOM_PACK_buildRoomPayload() : null;
                if (currentGatePackId === 'custom_teacher' && !customPayload) {
                    currentGatePackId = 'math_junior';
                    if (typeof mathGates.setGatePack === 'function') mathGates.setGatePack(currentGatePackId);
                    if (typeof ui.setGatePackSelection === 'function') ui.setGatePackSelection(currentGatePackId);
                }
                const { code, roomState } = await multiplayerSession.createRoom({
                    driverName: opts.driverName || 'RACER',
                    carId: car.id,
                    laps: nextLaps,
                    spectatorHost: Boolean(opts.spectatorHost),
                    stageId: currentStageId,
                    weatherId: currentWeatherId,
                    gatePackId: currentGatePackId,
                    customPack: customPayload,
                    aiCount: initialAiCount
                });
                bindMpRoomUpdates();
                if (typeof ui.updateMultiplayerLobby === 'function') {
                    const pid = multiplayerSession.getPlayerId();
                    ui.updateMultiplayerLobby({
                        roomState,
                        code,
                        roomCode: code,
                        playerId: pid,
                        localPlayerId: pid,
                        isHost: multiplayerSession.isHost(),
                        isSpectatorHost: multiplayerSession.isSpectatorHost()
                    });
                }
            } catch (err) {
                const errPath = (err && err.mpPath) || 'unknown';
                const errOp = (err && err.mpOp) || 'unknown';
                const errCode = (err && err.code) || 'ERROR';
                const errMsg = (err && err.message) || 'Failed to create multiplayer room';
                console.error('[MP lobby]', { path: errPath, operation: errOp, code: errCode, message: errMsg });
                if (typeof ui.setMultiplayerError === 'function') {
                    const detail = (err && err.mpPath) ? ` — ${errOp} ${errPath}` : '';
                    ui.setMultiplayerError(`${errCode}: ${errMsg}${detail}`);
                }
            }
        },
        onJoinMpRoom: async (opts = {}) => {
            try {
                audio.init();
                const car = VEHICLE_CATALOG[selectedCarIndex] || VEHICLE_CATALOG[0];
                lastMpStartAt = 0;
                const { code, roomState } = await multiplayerSession.joinRoom(opts.code, {
                    driverName: opts.driverName || 'RACER',
                    carId: car.id
                });
                bindMpRoomUpdates();
                if (roomState) {
                    if (Number.isFinite(roomState.laps) && roomState.laps >= 1) {
                        totalLaps = roomState.laps;
                        ui.setLapsLabel(totalLaps);
                    }
                    if (roomState.gatePackId) {
                        if (roomState.gatePackId === 'custom_teacher' && roomState.customPack) {
                            CUSTOM_PACK_setRemoteRoomPack(roomState.customPack);
                        } else {
                            CUSTOM_PACK_clearRemoteRoomPack();
                        }
                        const nextPack = normalizeGatePackId(roomState.gatePackId);
                        if (nextPack !== currentGatePackId) {
                            currentGatePackId = nextPack;
                            if (typeof mathGates.setGatePack === 'function') mathGates.setGatePack(currentGatePackId);
                            if (typeof ui.setGatePackSelection === 'function') ui.setGatePackSelection(currentGatePackId);
                        }
                    }
                    if (roomState.stageId !== currentStageId || roomState.weatherId !== currentWeatherId) {
                        loadStage(roomState.stageId, roomState.weatherId);
                    }
                }
                if (typeof ui.updateMultiplayerLobby === 'function') {
                    const pid = multiplayerSession.getPlayerId();
                    ui.updateMultiplayerLobby({
                        roomState,
                        code,
                        roomCode: code,
                        playerId: pid,
                        localPlayerId: pid,
                        isHost: multiplayerSession.isHost(),
                        isSpectatorHost: multiplayerSession.isSpectatorHost()
                    });
                }
            } catch (err) {
                const errPath = (err && err.mpPath) || 'unknown';
                const errOp = (err && err.mpOp) || 'unknown';
                const errCode = (err && err.code) || 'ERROR';
                const errMsg = (err && err.message) || 'Failed to join room';
                console.error('[MP lobby]', { path: errPath, operation: errOp, code: errCode, message: errMsg });
                if (typeof ui.setMultiplayerError === 'function') {
                    const detail = (err && err.mpPath) ? ` — ${errOp} ${errPath}` : '';
                    ui.setMultiplayerError(`${errCode}: ${errMsg}${detail}`);
                }
            }
        },
        onLeaveMpRoom: async () => {
            unbindMpRoomUpdates();
            lastMpStartAt = 0;
            isSpectatorMode = false;
            CUSTOM_PACK_clearRemoteRoomPack();
            if (multiplayerSession.isActive() && multiplayerSession.isHost()) {
                await multiplayerSession.closeRoomAfterRace(true).catch(() => {});
            }
            await multiplayerSession.leaveRoom().catch(() => {});
            if (typeof ui.setMultiplayerActive === 'function') {
                ui.setMultiplayerActive(false);
            }
            if (typeof ui.setSpectatorMode === 'function') {
                ui.setSpectatorMode(false);
            }
            if (typeof ui.updateMultiplayerLobby === 'function') {
                ui.updateMultiplayerLobby(null);
            }
            if (gameState !== 'MENU') {
                returnToGarage();
            }
        },
        onToggleMpReady: async isReady => {
            try {
                let nextReady = isReady;
                if (typeof nextReady !== 'boolean') {
                    const st = multiplayerSession.getRoomState();
                    const me = st && st.players ? st.players[multiplayerSession.getPlayerId()] : null;
                    nextReady = !(me && me.ready);
                }
                await multiplayerSession.setReady(nextReady);
            } catch (err) {
                if (typeof ui.setMultiplayerError === 'function') {
                    ui.setMultiplayerError((err && err.message) || 'Failed to update ready state');
                }
            }
        },
        onStartMpRace: async () => {
            try {
                const aiRoster = buildMpAiRoster(multiplayerSession.getRoomState());
                await multiplayerSession.startMatch(aiRoster);
            } catch (err) {
                if (typeof ui.setMultiplayerError === 'function') {
                    ui.setMultiplayerError((err && err.message) || 'Failed to start multiplayer race');
                }
            }
        },
        onRematchMpRace: async () => {
            try {
                const aiRoster = buildMpAiRoster(multiplayerSession.getRoomState());
                const ok = await multiplayerSession.requestRematch(aiRoster);
                if (!ok && typeof ui.setMultiplayerError === 'function') {
                    ui.setMultiplayerError('Rematch unavailable');
                }
            } catch (err) {
                if (typeof ui.setMultiplayerError === 'function') {
                    ui.setMultiplayerError((err && err.message) || 'Failed to start rematch');
                }
            }
        },
        onSpectatorCamMode: mode => {
            if (mode === 'auto' || mode === 'heli' || mode === 'driver') {
                spectatorCamMode = mode;
                if (mode === 'auto') spectatorAutoLockTimer = 0;
            }
        },
        onSpectatorSelectSlot: slotIdx => {
            const idx = Math.max(0, Math.min(Math.max(0, racers.length - 1), Number(slotIdx) || 0));
            spectatorTargetSlot = idx;
            spectatorCamMode = 'driver';
            if (typeof ui.setSpectatorCamMode === 'function') {
                ui.setSpectatorCamMode(spectatorCamMode, spectatorTargetSlot);
            }
        },
        onCycleCam: cycleCameraMode,
        onToggleSound: toggleSound,
        onToggleFullscreen: toggleFullscreen,
        onPause: pauseRace,
        onResume: resumeRace,
        onReturnGarage: returnToGarage,
        onTouchInput: (key, val) => {
            if (isSpectatorMode) return;
            if (Object.prototype.hasOwnProperty.call(touchInput, key)) {
                touchInput[key] = Boolean(val);
                syncCombinedInput();
            }
        },
        onTouchModeChange: active => {
            touchModeActive = Boolean(active);
            syncCombinedInput();
        },
        onResetTouchInputs: () => {
            touchInput.down = false;
            touchInput.left = false;
            touchInput.right = false;
            syncCombinedInput();
        },
        onFullscreenChange: () => {
            handleResize();
            setTimeout(handleResize, 80);
        },
        onActivateNitro: () => {
            if (!isSpectatorMode && gameState === 'RACING' && playerRacer) playerRacer.activateNitro();
        },
        onRecoverTrack: () => {
            if (!isSpectatorMode && gameState === 'RACING' && playerRacer) playerRacer.recoverToTrack();
        },
        onRequestLandscapeLock: tryLockLandscape,
        onSettingsChange: settings => applyAllSettings(settings),
        onSettingsOpen: () => {
            if ((gameState === 'RACING' || gameState === 'COUNTDOWN') && !isSpectatorMode) {
                preSettingsState = gameState;
                gameState = 'PAUSED';
                pausedBySettings = true;
                resetAllInputs();
                if (!multiplayerSession.isActive()) {
                    audio.muteContinuous();
                }
            }
        },
        onSettingsClose: () => {
            if (pausedBySettings) {
                const targetState = preSettingsState || 'RACING';
                pausedBySettings = false;
                preSettingsState = null;
                gameState = targetState;
                lastFrameTime = performance.now();
                if (targetState === 'RACING' || targetState === 'COUNTDOWN') {
                    audio.resume();
                }
            }
        }
    });

    if (typeof ui.getSettings === 'function') {
        applyAllSettings(ui.getSettings());
    }

    if (typeof ui.setCameraLabel === 'function') {
        ui.setCameraLabel(cameraMode);
    }
    if (typeof ui.setAutoGasLabel === 'function') {
        ui.setAutoGasLabel(autoGas);
    }

    audio.bindUnlockGestures();
    if (typeof audio.setLobbyContextActive === 'function') {
        audio.setLobbyContextActive(!orientationBlocked);
    }
    syncFullscreenUI();
    handleResize();
    if (initViewport.containerZero) {
        requestAnimationFrame(handleResize);
        setTimeout(handleResize, 150);
        setTimeout(handleResize, 400);
    }
    if (typeof window !== 'undefined') {
        Object.defineProperty(window, '__BORNEOTREK_V42_DEBUG__', {
            configurable: true,
            enumerable: false,
            get() {
                const prof = EXTREME_GFX_getProfile(activeSettings.quality);
                return {
                    version: '4.2',
                    gameState,
                    quality: activeSettings.quality,
                    stageId: currentStageId,
                    weatherId: currentWeatherId,
                    profile: prof,
                    hasPmremEnv: Boolean(scene.environment),
                    toneMapping: renderer.toneMapping,
                    toneMappingExposure: renderer.toneMappingExposure,
                    shadowMapEnabled: Boolean(renderer.shadowMap && renderer.shadowMap.enabled),
                    shadowMapType: renderer.shadowMap ? renderer.shadowMap.type : null,
                    shadowMapSize: (sunLight && sunLight.shadow && sunLight.shadow.mapSize) ? sunLight.shadow.mapSize.width : 0,
                    planarReflectActive: Boolean(planarReflectActive),
                    iblWetActive: Boolean(iblWetActive),
                    wheelParticlesEnabled: Boolean(wheelParticlePool.enabled),
                    wheelParticleActiveCount: wheelParticlePool.getActiveCount(),
                    lastSpeedFx: lastSpeedFx ? { ...lastSpeedFx } : null,
                    cameraFov: camera ? camera.fov : 0,
                    playerSpeedKmh: playerRacer ? playerRacer.speed * 3.6 : 0,
                    autoGas: Boolean(autoGas),
                    isMultiplayer: Boolean(multiplayerSession && multiplayerSession.isActive()),
                    gatePackId: currentGatePackId,
                    mathGate: {
                        active: Boolean(mathGates && mathGates.active),
                        resolved: Boolean(mathGates && mathGates.resolved),
                        gatePackId: mathGates ? mathGates.gatePackId : null,
                        prompt: mathGates ? (mathGates.prompt || '') : '',
                        options: (mathGates && Array.isArray(mathGates.options)) ? mathGates.options.slice() : [],
                        answer: mathGates ? mathGates.answer : null,
                        distRemaining: (mathGates && mathGates.active && playerRacer) ? (mathGates.gateDistance - playerRacer.totalDistance) : null,
                        correct: playerRacer ? (playerRacer.mathCorrect || 0) : 0,
                        wrong: playerRacer ? (playerRacer.mathWrong || 0) : 0,
                        streak: playerRacer ? (playerRacer.mathStreak || 0) : 0,
                        historyLen: (playerRacer && Array.isArray(playerRacer.gateHistory)) ? playerRacer.gateHistory.length : 0
                    }
                };
            }
        });
    }

    refreshGarageUI();
    rebuildRacers();
    syncGhostUIFromStore();
    requestAnimationFrame(animate);
}

if (typeof THREE === 'undefined') {
    showBootFallbackOverlay(
        '3D Engine Unavailable',
        'Three.js failed to load. Please check your network connection and reload the page.'
    );
} else {
    bootBorneoTrek();
}
