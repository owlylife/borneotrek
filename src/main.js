import { VEHICLE_CATALOG, srgb } from './data/catalog.js';
import { audio } from './audio/index.js';
import { setMaxTextureAnisotropy } from './world/textures.js';
import { TrackSystem, buildBorneoWorld, MathGateSystem, ParticleSystem } from './world/track.js';
import { Racer } from './physics/racer.js';
import { ui, ordinalRank } from './ui/index.js';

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

    // Golden-dusk environment reflection map built from 6 small canvases (plain CubeTexture)
    const canUseEnvMap = Boolean(
        renderer.capabilities && (
            renderer.capabilities.isWebGL2
            || (renderer.extensions && renderer.extensions.get('EXT_shader_texture_lod'))
        )
    );
    if (canUseEnvMap) {
        try {
            const ENV_S = 128;
            const makeFace = (kind, withSun = false) => {
                const c = document.createElement('canvas');
                c.width = ENV_S; c.height = ENV_S;
                const ctx = c.getContext('2d');
                if (kind === 'top') {
                    ctx.fillStyle = '#2a1d52';
                    ctx.fillRect(0, 0, ENV_S, ENV_S);
                } else if (kind === 'bottom') {
                    ctx.fillStyle = '#12301c';
                    ctx.fillRect(0, 0, ENV_S, ENV_S);
                } else {
                    const g = ctx.createLinearGradient(0, 0, 0, ENV_S);
                    g.addColorStop(0.00, '#2a1d52');
                    g.addColorStop(0.32, '#5b2a6e');
                    g.addColorStop(0.46, '#d9653a');
                    g.addColorStop(0.52, '#f59e4a');
                    g.addColorStop(0.58, '#3a2a3a');
                    g.addColorStop(1.00, '#12301c');
                    ctx.fillStyle = g;
                    ctx.fillRect(0, 0, ENV_S, ENV_S);
                    if (withSun) {
                        const sg = ctx.createRadialGradient(ENV_S * 0.62, ENV_S * 0.47, 2, ENV_S * 0.62, ENV_S * 0.47, ENV_S * 0.32);
                        sg.addColorStop(0, 'rgba(255, 236, 200, 0.95)');
                        sg.addColorStop(0.35, 'rgba(255, 160, 80, 0.55)');
                        sg.addColorStop(1, 'rgba(255, 120, 60, 0)');
                        ctx.fillStyle = sg;
                        ctx.fillRect(0, 0, ENV_S, ENV_S);
                    }
                }
                return c;
            };
            const envCube = new THREE.CubeTexture([
                makeFace('side'), makeFace('side'),
                makeFace('top'), makeFace('bottom'),
                makeFace('side'), makeFace('side', true)
            ]);
            envCube.encoding = THREE.sRGBEncoding;
            envCube.needsUpdate = true;
            scene.environment = envCube;
        } catch (_) {
            scene.environment = null;
        }
    } else {
        scene.environment = null;
    }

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
    const camera = new THREE.PerspectiveCamera(66, initViewport.width / initViewport.height, 0.4, 3400);

    const hemiLight = new THREE.HemisphereLight(srgb(0xa78bfa), srgb(0x166534), 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(srgb(0xffa45b), 1.95);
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
    sunLight.shadow.bias = -0.0006;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const fillLight = new THREE.DirectionalLight(srgb(0x818cf8), 0.58);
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

    let activeSettings = {
        soundEnabled: true,
        engineVolume: 1.0,
        envVolume: 1.0,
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

    const camPosSmooth = new THREE.Vector3();
    const camLookSmooth = new THREE.Vector3();

    const speedLines = Array.from({ length: 38 }, () => ({
        angle: Math.random() * Math.PI * 2,
        dist: 0.35 + Math.random() * 0.6,
        len: 32 + Math.random() * 80,
        speed: 1.2 + Math.random() * 1.8
    }));

    const keyInput = { up: false, down: false, left: false, right: false };
    const touchInput = { down: false, left: false, right: false };
    const input = { up: false, down: false, left: false, right: false, autoGas: true };

    function syncCombinedInput() {
        input.up = Boolean(keyInput.up);
        input.down = Boolean(keyInput.down || touchInput.down);
        input.left = Boolean(keyInput.left || touchInput.left);
        input.right = Boolean(keyInput.right || touchInput.right);
        input.autoGas = Boolean(autoGas || touchModeActive);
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

    const lifecycleHooks = {
        triggerCameraShake,
        onPlayerFinished: () => onPlayerFinished(),
        onPlayerWrecked: () => onPlayerWrecked(),
        onPlayerOutOfFuel: () => onPlayerOutOfFuel()
    };

    const track = new TrackSystem();
    const worldFeatures = buildBorneoWorld(scene, track);
    const particles = new ParticleSystem(scene, 320);
    const mathGates = new MathGateSystem(scene, track, lifecycleHooks);

    function applyAllSettings(settings = {}) {
        const prevSound = activeSettings.soundEnabled;
        activeSettings = {
            ...activeSettings,
            ...(settings && typeof settings === 'object' ? settings : {})
        };
        activeSettings.soundEnabled = Boolean(activeSettings.soundEnabled);
        activeSettings.shadows = Boolean(activeSettings.shadows);
        activeSettings.showFps = Boolean(activeSettings.showFps);

        if (typeof audio.applyAudioSettings === 'function') {
            audio.applyAudioSettings(activeSettings);
        } else if (typeof audio.setEnabled === 'function') {
            audio.setEnabled(activeSettings.soundEnabled);
        }

        if (worldFeatures && typeof worldFeatures.applyGraphicsSettings === 'function') {
            const gfxResult = worldFeatures.applyGraphicsSettings(activeSettings, {
                renderer,
                camera,
                scene,
                sunLight,
                isTouch: isTouchDevice()
            });
            if (gfxResult && Number.isFinite(gfxResult.dprCap)) {
                activeDprCap = gfxResult.dprCap;
            }
        }

        if (typeof ui.setSoundLabel === 'function' && activeSettings.soundEnabled !== prevSound) {
            ui.setSoundLabel(activeSettings.soundEnabled);
        }

        if (!activeSettings.showFps && typeof ui.updateFps === 'function') {
            ui.updateFps(null);
        }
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
            if (playerRacer) rebuildRacers();
        }
        ui.renderGarage(visible, selectedCarIndex);
    }

    function cycleGarageCar(dir) {
        const visible = getVisibleCarIndices();
        if (!visible.length) return;
        const curPos = visible.indexOf(selectedCarIndex);
        const nextPos = curPos === -1 ? 0 : (curPos + dir + visible.length) % visible.length;
        selectedCarIndex = visible[nextPos];
        refreshGarageUI();
        rebuildRacers();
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
                        m.dispose();
                    }
                }
            }
        });
    }

    function rebuildRacers() {
        racers.forEach(r => {
            if (r && r.visual && r.visual.root) {
                disposeRacerVisual(r.visual.root);
                scene.remove(r.visual.root);
            }
        });
        racers = [];

        const playerSpec = VEHICLE_CATALOG[selectedCarIndex];
        playerRacer = new Racer(scene, track, playerSpec, true, 5, 1.0, lifecycleHooks);
        audio.setVehicle(playerSpec);
        racers.push(playerRacer);

        const rivalIndices = [];
        for (let i = 0; i < VEHICLE_CATALOG.length && rivalIndices.length < 5; i++) {
            const candidate = (selectedCarIndex + 1 + i * 2) % VEHICLE_CATALOG.length;
            if (candidate !== selectedCarIndex && !rivalIndices.includes(candidate)) {
                rivalIndices.push(candidate);
            }
        }

        const skills = [0.97, 0.94, 0.91, 0.89, 0.86];
        rivalIndices.forEach((vIdx, i) => {
            const aiSpec = VEHICLE_CATALOG[vIdx];
            const r = new Racer(scene, track, aiSpec, false, i, skills[i], lifecycleHooks);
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
                const ds = a.totalDistance - b.totalDistance;
                const dLat = a.lateral - b.lateral;
                const minLen = a.halfLength + b.halfLength + 0.15;
                const minWid = a.halfWidth + b.halfWidth + 0.18;

                if (Math.abs(ds) < minLen && Math.abs(dLat) < minWid) {
                    const push = dLat >= 0 ? 1 : -1;
                    const overlap = (minWid + 0.06) - Math.abs(dLat);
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
            racers[i].resolveObstacleCollisions(worldFeatures, mathGates, particles);
            racers[i].syncVisual(0);
        }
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

    function drawSpeedLines(dt) {
        if (!fxCtx || !fxCanvas) return;
        const w = fxCanvas.width;
        const h = fxCanvas.height;
        fxCtx.clearRect(0, 0, w, h);

        if ((gameState !== 'RACING' && gameState !== 'FINISHED') || !playerRacer) return;

        const speedRatio = THREE.MathUtils.clamp((playerRacer.speed - 34) / 26, 0, 1);
        if (speedRatio <= 0.02 && playerRacer.nitroState === 0) return;

        const intensity = Math.max(speedRatio, playerRacer.nitroState === 2 ? 1.0 : (playerRacer.nitroState === 1 ? 0.65 : 0));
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

            fxCtx.strokeStyle = playerRacer.nitroState === 2
                ? `rgba(232, 121, 249, ${0.4 * intensity})`
                : (playerRacer.nitroState === 1
                    ? `rgba(56, 189, 248, ${0.35 * intensity})`
                    : `rgba(255, 255, 255, ${0.2 * intensity})`);
            fxCtx.lineWidth = playerRacer.nitroState === 2 ? 2.5 : 1.5;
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
                resetAllInputs();
            } else {
                lastFrameTime = performance.now();
                if (!isHandlingResize) {
                    handleResize();
                } else {
                    setTimeout(handleResize, 60);
                }
                if (gameState === 'RACING' || gameState === 'COUNTDOWN') {
                    audio.resume();
                }
            }
        }
    }

    function startRace() {
        audio.init();
        tryLockLandscape();
        clearRaceTimers();
        resetAllInputs();
        pausedBySettings = false;
        preSettingsState = null;
        gameState = 'COUNTDOWN';
        rebuildRacers();
        resetPickups();
        mathGates.reset();
        ui.clearBanners();
        raceTime = 0;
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
        audio.muteContinuous();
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
        gameState = 'MENU';
        gameCanvas.style.cursor = 'grab';
        audio.muteContinuous();
        mathGates.reset();
        rebuildRacers();
        ui.setScreen('MENU');
    }

    function onPlayerFinished() {
        if (gameState !== 'RACING') return;
        gameState = 'FINISHED';
        resetAllInputs();
        mathGates.reset();
        audio.playCountdown(true);
        ui.populateEndStats({
            subtitle: 'BORNEOTREK STAGE COMPLETE',
            title: `${ordinalRank(getPlayerRank())}!`,
            playerRacer,
            raceTime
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
        resetAllInputs();
        mathGates.reset();
        audio.muteContinuous();
        ui.populateEndStats({
            subtitle: 'CAR HEALTH REACHED 0%',
            title: 'ENGINE WRECKED!',
            playerRacer,
            raceTime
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
        resetAllInputs();
        mathGates.reset();
        audio.muteContinuous();
        ui.populateEndStats({
            subtitle: 'TANK EMPTY — COLLECT FUEL BOTTLES!',
            title: 'OUT OF FUEL!',
            playerRacer,
            raceTime
        });
        if (resultsModalTimer) clearTimeout(resultsModalTimer);
        resultsModalTimer = setTimeout(() => {
            resultsModalTimer = null;
            if (gameState === 'WRECKED') ui.showResultsModal();
        }, 700);
    }

    function updateCamera(dt) {
        if (!playerRacer) return;
        const carWorld = playerRacer.visual.root.position;
        const f = track.getFrameAt(playerRacer.s);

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
            return;
        }

        garageKeyLight.intensity = 0;
        garageRimLight.intensity = 0;

        if (gameState === 'COUNTDOWN') {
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
            const minCamY = carWorld.y + 1.25;
            if (camera.position.y < minCamY) camera.position.y = minCamY;
            camera.up.lerp(f.up, Math.min(1, dt * 8));
            camera.lookAt(camLookSmooth);

            const targetFov = THREE.MathUtils.lerp(48, cameraMode === 2 ? 74 : 62, blend);
            camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 8));
            camera.updateProjectionMatrix();
            return;
        }

        const speedNorm = THREE.MathUtils.clamp(playerRacer.speed / 55, 0, 1.25);
        const targetFov = (cameraMode === 2 ? 74 : 62)
            + speedNorm * 14
            + (playerRacer.nitroState === 2 ? 14 : (playerRacer.nitroState === 1 ? 8 : 0));
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 6));
        camera.updateProjectionMatrix();

        let backDist = 9.2, heightDist = 3.6, lookAhead = 25;
        if (cameraMode === 1) { backDist = 6.8; heightDist = 2.4; lookAhead = 30; }
        else if (cameraMode === 2) { backDist = -0.2; heightDist = 1.9; lookAhead = 38; }

        if (cameraMode !== 2) {
            backDist += (playerRacer.nitroState === 2 ? 1.6 : (playerRacer.nitroState === 1 ? 0.8 : 0));
        }

        const desiredPos = carWorld.clone()
            .addScaledVector(f.tangent, -backDist)
            .addScaledVector(f.up, heightDist)
            .addScaledVector(f.right, playerRacer.steerInput * (cameraMode === 2 ? 0 : 0.9));

        const desiredLook = carWorld.clone()
            .addScaledVector(f.tangent, lookAhead)
            .addScaledVector(f.up, cameraMode === 2 ? 1.5 : 1.9);

        if (cameraMode === 2) {
            camPosSmooth.copy(desiredPos);
            camLookSmooth.copy(desiredLook);
        } else {
            camPosSmooth.lerp(desiredPos, Math.min(1, dt * 11));
            camLookSmooth.lerp(desiredLook, Math.min(1, dt * 14));
        }

        camera.position.copy(camPosSmooth);
        const camTrackFrame = track.getFrameAt(playerRacer.s - backDist);
        const minCamY = Math.max(camTrackFrame.pos.y, carWorld.y) + (cameraMode === 2 ? 1.3 : 1.7);
        if (camera.position.y < minCamY) camera.position.y = minCamY;
        if (camShake > 0.005 || playerRacer.nitroState === 2) {
            const mag = camShake * 0.42 + (playerRacer.nitroState === 2 ? 0.06 : 0);
            camera.position.x += (Math.random() - 0.5) * mag;
            camera.position.y += (Math.random() - 0.5) * mag;
            camShake = Math.max(0, camShake - dt * 2.5);
        }

        camera.up.lerp(f.up, Math.min(1, dt * 6));
        camera.lookAt(camLookSmooth);
    }

    function renderSceneSafely() {
        if (webglContextLost) return;
        if (!firstFrameChecked) {
            try {
                renderer.render(scene, camera);
                firstFrameChecked = true;
            } catch (_) {
                firstFrameChecked = true;
                scene.environment = null;
                renderer.shadowMap.enabled = false;
                sunLight.castShadow = false;
                scene.traverse(obj => {
                    if (obj.material) {
                        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                        for (let i = 0; i < mats.length; i++) {
                            if (mats[i]) mats[i].needsUpdate = true;
                        }
                    }
                });
                try {
                    renderer.render(scene, camera);
                } catch (_err) {}
            }
            return;
        }
        renderer.render(scene, camera);
    }

    let lastFrameTime = performance.now();

    const MAX_PHYS_DT = 1 / 60;

    function animate(now) {
        requestAnimationFrame(animate);
        const rawFrameMs = Math.max(0, now - lastFrameTime);
        const dt = Math.min(0.033, Math.max(0.001, rawFrameMs * 0.001));
        lastFrameTime = now;

        if (activeSettings.showFps && typeof ui.updateFps === 'function') {
            if (rawFrameMs < 1000) {
                fpsAccumMs += rawFrameMs;
                fpsFrames++;
            }
            if (fpsAccumMs >= 250 && fpsFrames > 0) {
                const instantFps = (fpsFrames * 1000) / fpsAccumMs;
                fpsSmoothed = fpsSmoothed * 0.35 + instantFps * 0.65;
                ui.updateFps(Math.round(fpsSmoothed));
                fpsAccumMs = 0;
                fpsFrames = 0;
            }
        } else {
            fpsAccumMs = 0;
            fpsFrames = 0;
        }

        if (orientationBlocked || gameState === 'PAUSED') {
            renderSceneSafely();
            return;
        }

        if (worldFeatures.riverWaterTex) {
            worldFeatures.riverWaterTex.offset.x += dt * 0.45;
            worldFeatures.riverWaterTex.offset.y -= dt * 0.12;
        }
        if (worldFeatures.updateSpectators) {
            worldFeatures.updateSpectators(now * 0.001, playerRacer ? playerRacer.visual.root.position : null);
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
            countdownTimer -= dt;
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
                topSpeedMs: playerRacer ? playerRacer.topSpeedMs : 50,
                speedRatio: 0,
                throttleInput: revBlip,
                brakeInput: 0,
                boostLevel: playerRacer && playerRacer.spec.isEV ? 1.0 : (0.25 + revBlip * 0.4),
                nitroState: 0,
                surfaceType: playerRacer ? playerRacer.currentSurface.type : 'asphalt',
                wheelSurface: playerRacer ? playerRacer.wheelSurface : 'asphalt',
                onVerge: playerRacer ? playerRacer.onVerge : false,
                lateralSlip: playerRacer ? playerRacer.lateralSlip : 0,
                mudFactor: playerRacer && playerRacer.currentSurface ? (playerRacer.currentSurface.mudFactor || 0) : 0,
                isAirborne: false,
                airborneTime: 0,
                spec: playerRacer ? playerRacer.spec : VEHICLE_CATALOG[0],
                dt,
                countdown: true,
                active: gameState === 'COUNTDOWN'
            });
            ui.updateHUD({ playerRacer, racers, track, totalLaps, raceTime, playerRank: getPlayerRank() });
        } else if (gameState === 'RACING' || gameState === 'FINISHED') {
            const physSteps = Math.min(3, Math.max(1, Math.ceil(dt / MAX_PHYS_DT)));
            const physDt = dt / physSteps;
            for (let step = 0; step < physSteps; step++) {
                if (gameState === 'RACING') raceTime += physDt;

                for (let i = 0; i < racers.length; i++) {
                    racers[i].update(physDt, input, worldFeatures, particles, racers, totalLaps, raceTime, mathGates, gameState);
                }

                resolveCarCollisions();
            }

            if (gameState === 'RACING') {
                mathGates.update(dt, playerRacer, particles, track.length * totalLaps);
            }

            particles.update(dt);
            ui.updateHUD({ playerRacer, racers, track, totalLaps, raceTime, playerRank: getPlayerRank() });

            const speedRatio = THREE.MathUtils.clamp(playerRacer.speed / Math.max(25, playerRacer.topSpeedMs), 0, 1.3);
            audio.update({
                speed: playerRacer.speed,
                topSpeedMs: playerRacer.topSpeedMs,
                speedRatio,
                throttleInput: playerRacer.throttleInput,
                brakeInput: playerRacer.brakeInput,
                boostLevel: playerRacer.boostLevel,
                nitroState: playerRacer.nitroState,
                surfaceType: playerRacer.currentSurface.type,
                wheelSurface: playerRacer.wheelSurface,
                onVerge: playerRacer.onVerge,
                lateralSlip: playerRacer.lateralSlip,
                mudFactor: playerRacer.currentSurface.mudFactor || 0,
                isAirborne: false,
                airborneTime: 0,
                spec: playerRacer.spec,
                dt,
                active: gameState === 'RACING'
            });
        } else if (gameState === 'WRECKED') {
            particles.update(dt);
        }

        updateCamera(dt);
        drawSpeedLines(dt);
        renderSceneSafely();
    }

    function handleResize() {
        isHandlingResize = true;
        try {
            const { width: w, height: h } = getSafeViewportSize();
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, activeDprCap));
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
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
    });
    gameCanvas.addEventListener('webglcontextrestored', () => {
        const touchNow = isTouchDevice();
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.14;
        renderer.shadowMap.enabled = Boolean(activeSettings.shadows);
        renderer.shadowMap.type = touchNow ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, activeDprCap));
        webglContextLost = false;
        firstFrameChecked = false;
        scene.traverse(obj => {
            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (let i = 0; i < mats.length; i++) {
                    const m = mats[i];
                    if (!m) continue;
                    if (m.map) m.map.needsUpdate = true;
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
        syncCombinedInput();
        ui.setAutoGasLabel(autoGas);
    }

    function cycleCameraMode() {
        cameraMode = (cameraMode + 1) % 3;
        if (typeof ui.setCameraLabel === 'function') {
            ui.setCameraLabel(cameraMode);
        }
    }

    window.addEventListener('keydown', e => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        if (gameState === 'MENU' && !e.repeat) {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') { cycleGarageCar(-1); return; }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') { cycleGarageCar(1); return; }
        }
        if (e.code === 'KeyW' || e.code === 'ArrowUp') keyInput.up = true;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') keyInput.down = true;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') keyInput.left = true;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') keyInput.right = true;
        syncCombinedInput();

        if ((e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && gameState === 'RACING' && playerRacer) {
            playerRacer.activateNitro();
        }
        if (e.code === 'KeyR' && !e.repeat && gameState === 'RACING' && playerRacer) playerRacer.recoverToTrack();
        if (e.code === 'KeyC' && !e.repeat) cycleCameraMode();
        if (e.code === 'KeyM' && !e.repeat) toggleSound();
        if (e.code === 'KeyF' && !e.repeat) toggleFullscreen();
        if (e.code === 'Escape' && !e.repeat) {
            if (typeof ui.isSettingsOpen === 'function' && ui.isSettingsOpen()) {
                if (typeof ui.closeSettings === 'function') ui.closeSettings();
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
        onSelectCar: idx => {
            selectedCarIndex = idx;
            refreshGarageUI();
            rebuildRacers();
        },
        onCycleCar: dir => cycleGarageCar(dir),
        onSelectCategory: cat => {
            activeCategory = cat;
            refreshGarageUI();
        },
        onToggleLaps: () => {
            lapChoiceIdx = (lapChoiceIdx + 1) % lapChoices.length;
            totalLaps = lapChoices[lapChoiceIdx];
            ui.setLapsLabel(totalLaps);
        },
        onToggleAutoGas: toggleAutoGas,
        onStartRace: startRace,
        onCycleCam: cycleCameraMode,
        onToggleSound: toggleSound,
        onToggleFullscreen: toggleFullscreen,
        onPause: pauseRace,
        onResume: resumeRace,
        onReturnGarage: returnToGarage,
        onTouchInput: (key, val) => {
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
            if (gameState === 'RACING' && playerRacer) playerRacer.activateNitro();
        },
        onRecoverTrack: () => {
            if (gameState === 'RACING' && playerRacer) playerRacer.recoverToTrack();
        },
        onRequestLandscapeLock: tryLockLandscape,
        onSettingsChange: settings => applyAllSettings(settings),
        onSettingsOpen: () => {
            if (gameState === 'RACING' || gameState === 'COUNTDOWN') {
                preSettingsState = gameState;
                gameState = 'PAUSED';
                pausedBySettings = true;
                resetAllInputs();
                audio.muteContinuous();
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

    audio.bindUnlockGestures();
    syncFullscreenUI();
    handleResize();
    if (initViewport.containerZero) {
        requestAnimationFrame(handleResize);
        setTimeout(handleResize, 150);
        setTimeout(handleResize, 400);
    }
    refreshGarageUI();
    rebuildRacers();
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
