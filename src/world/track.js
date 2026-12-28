import { ROAD_WIDTH, HALF_ROAD, TRACK_SAMPLES, SURFACE_ZONES, srgb } from '../data/catalog.js';
import { getStageById, getWeatherById } from '../data/stages.js';
import { generateGateQuestion, normalizeGatePackId } from '../data/gatePacks.js';
import {
    finalizeTex,
    createPotholeAsphaltTexture,
    createDirtTexture,
    createGravelTexture,
    V4_OFFROAD_createRoughGravelTexture,
    createRiverWaterTexture,
    createRiverBedTexture,
    createGrassTexture,
    createBarkTexture,
    createRockTexture,
    createChevronBarrierTexture,
    createCheckerTexture,
    createMathSignTexture,
    createBannerTexture,
    createFuelBottleMesh,
    createRepairGearMesh,
    EDGE_BLEND_createVergeSeamTexture,
    EDGE_BLEND_createOuterFeatherAlphaTexture
} from './textures.js';
import {
    EXTREME_GFX_normalizeQuality,
    EXTREME_GFX_getProfile,
    EXTREME_GFX_probeCapabilities,
    EXTREME_GFX_computeSafeDpr,
    EXTREME_GFX_resolveSafeShadowSize
} from './extremeGraphics.js';
import {
    REALISM_PBR_applyRoadSurfacePbr,
    REALISM_PBR_attachColorGrade
} from './realismPbr.js';
import {
    REALISM_LIGHT_createTreeContactAOMesh,
    REALISM_LIGHT_setTreeAOInstance,
    REALISM_LIGHT_attachCanopyShadowMask,
    REALISM_LIGHT_attachFoliageRimLighting
} from './realismLighting.js';
import { audio } from '../audio/index.js';
import { ui } from '../ui/index.js';
import {
    STREAK_OVERDRIVE_THRESHOLD,
    STREAK_OVERDRIVE_DURATION_S,
    STREAK_STANDARD_NITRO_GAIN,
    GATE_WRONG_SPEED_MULT,
    GATE_WRONG_STALL_DURATION_S
} from '../physics/racer.js';

function EXTREME_GFX_buildTropicalFernGeo() {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const frondCount = 7;

    for (let f = 0; f < frondCount; f++) {
        const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.16;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const len = 1.65 + (f % 3) * 0.28;
        const halfW = 0.24 + (f % 2) * 0.05;
        const archH = 0.78 + (f % 3) * 0.14;
        const segs = 3;
        const baseVert = positions.length / 3;

        for (let s = 0; s <= segs; s++) {
            const t = s / segs;
            const r = 0.08 + t * len;
            const y = Math.sin(t * Math.PI * 0.82) * archH - t * t * 0.22;
            const w = halfW * Math.sin(Math.max(0.12, t) * Math.PI * 0.88);
            const lx = cosY * r - sinY * w;
            const lz = sinY * r + cosY * w;
            const rx = cosY * r + sinY * w;
            const rz = sinY * r - cosY * w;

            positions.push(lx, y, lz, rx, y, rz);
            normals.push(0, 1, 0, 0, 1, 0);
            uvs.push(0, t, 1, t);
        }

        for (let s = 0; s < segs; s++) {
            const a = baseVert + s * 2;
            const b = a + 1;
            const c = a + 2;
            const d = a + 3;
            indices.push(a, b, c, b, d, c);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
}

function V4_OFFROAD_evalHalfWidth(stageCfg, frac) {
    if (!stageCfg || !stageCfg.dynamicWidth || !Array.isArray(stageCfg.widthKnots) || stageCfg.widthKnots.length < 2) {
        return HALF_ROAD;
    }
    const knots = stageCfg.widthKnots;
    const u = ((frac % 1) + 1) % 1;
    for (let i = 0; i < knots.length - 1; i++) {
        const [f0, w0] = knots[i];
        const [f1, w1] = knots[i + 1];
        if (u >= f0 && u <= f1) {
            const span = Math.max(1e-5, f1 - f0);
            const t = THREE.MathUtils.clamp((u - f0) / span, 0, 1);
            const smooth = t * t * (3 - 2 * t);
            return THREE.MathUtils.lerp(w0, w1, smooth);
        }
    }
    return knots[knots.length - 1][1];
}

/* =====================================================================
   4. BORNEO RALLY SPLINE TRACK SYSTEM (HILLS, BENDS & LEVEL RIVER FORDS)
   ===================================================================== */
export class TrackSystem {
    constructor(stageConfig = null) {
        const resolvedStage = stageConfig || getStageById('borneo_classic');
        this.stageConfig = resolvedStage;
        this.surfaceZones = (resolvedStage && Array.isArray(resolvedStage.surfaceZones) && resolvedStage.surfaceZones.length > 0)
            ? resolvedStage.surfaceZones
            : SURFACE_ZONES;

        const rawPtsCfg = (resolvedStage && Array.isArray(resolvedStage.controlPts) && resolvedStage.controlPts.length >= 4)
            ? resolvedStage.controlPts
            : [];
        const controlPts = rawPtsCfg.map(pt =>
            (pt instanceof THREE.Vector3) ? pt.clone() : new THREE.Vector3(pt[0], pt[1], pt[2])
        );

        this.curve = new THREE.CatmullRomCurve3(controlPts, true, 'catmullrom', 0.45);
        this.length = this.curve.getLength();
        this.frames = [];

        this.minX = Infinity; this.maxX = -Infinity;
        this.minZ = Infinity; this.maxZ = -Infinity;

        // Sample positions and smoothly level river crossings so water sits cleanly flat
        const rawPts = [];
        const riverBlendArr = [];
        const riverLevelY = (resolvedStage && Number.isFinite(resolvedStage.riverLevelY)) ? resolvedStage.riverLevelY : 0.8;
        for (let i = 0; i < TRACK_SAMPLES; i++) {
            const u = i / TRACK_SAMPLES;
            const p = this.curve.getPointAt(u);

            // Smooth transition into river valleys (pad = 0.032)
            let riverBlend = 0;
            for (let z = 0; z < this.surfaceZones.length; z++) {
                const zone = this.surfaceZones[z];
                if (zone.type !== 'river') continue;
                const pad = 0.032;
                if (u >= zone.start - pad && u <= zone.end + pad) {
                    const enterT = THREE.MathUtils.clamp((u - (zone.start - pad)) / pad, 0, 1);
                    const exitT = THREE.MathUtils.clamp(((zone.end + pad) - u) / pad, 0, 1);
                    const w = Math.min(enterT, exitT);
                    const smooth = w * w * (3 - 2 * w);
                    riverBlend = Math.max(riverBlend, smooth);
                }
            }

            p.y = THREE.MathUtils.lerp(Math.max(2.0, p.y), riverLevelY, riverBlend);
            rawPts.push(p);
            riverBlendArr.push(riverBlend);
        }

        // 2 passes of symmetric 5-tap vertical smoothing kernel (keeps river fords dead-flat)
        const yWork = new Array(TRACK_SAMPLES);
        for (let pass = 0; pass < 2; pass++) {
            for (let i = 0; i < TRACK_SAMPLES; i++) {
                const yM2 = rawPts[(i - 2 + TRACK_SAMPLES) % TRACK_SAMPLES].y;
                const yM1 = rawPts[(i - 1 + TRACK_SAMPLES) % TRACK_SAMPLES].y;
                const y0  = rawPts[i].y;
                const yP1 = rawPts[(i + 1) % TRACK_SAMPLES].y;
                const yP2 = rawPts[(i + 2) % TRACK_SAMPLES].y;
                const smoothedY = (yM2 + 4 * yM1 + 6 * y0 + 4 * yP1 + yP2) / 16;
                const weight = Math.max(0, 1 - riverBlendArr[i]);
                yWork[i] = THREE.MathUtils.lerp(y0, smoothedY, weight);
            }
            for (let i = 0; i < TRACK_SAMPLES; i++) {
                rawPts[i].y = yWork[i];
            }
        }

        for (let i = 0; i < TRACK_SAMPLES; i++) {
            const p = rawPts[i];
            if (p.x < this.minX) this.minX = p.x;
            if (p.x > this.maxX) this.maxX = p.x;
            if (p.z < this.minZ) this.minZ = p.z;
            if (p.z > this.maxZ) this.maxZ = p.z;
        }

        // Recompute accurate arc length from leveled samples
        let totalLen = 0;
        for (let i = 0; i < TRACK_SAMPLES; i++) {
            totalLen += rawPts[i].distanceTo(rawPts[(i + 1) % TRACK_SAMPLES]);
        }
        this.length = totalLen;

        // Build orthonormal road frames (tangent = forward, right = driver's right, up = road normal)
        const worldUp = new THREE.Vector3(0, 1, 0);
        for (let i = 0; i < TRACK_SAMPLES; i++) {
            const prev = rawPts[(i - 1 + TRACK_SAMPLES) % TRACK_SAMPLES];
            const curr = rawPts[i];
            const next = rawPts[(i + 1) % TRACK_SAMPLES];

            const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
            const right = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
            const up = new THREE.Vector3().crossVectors(right, tangent).normalize();

            this.frames.push({
                pos: curr,
                tangent,
                right,
                up,
                curvature: 0,
                halfWidth: V4_OFFROAD_evalHalfWidth(resolvedStage, i / TRACK_SAMPLES),
                surface: this.getSurfaceAtFraction(i / TRACK_SAMPLES)
            });
        }

        // Curvature & subtle banking (kept flat on river crossings!)
        for (let i = 0; i < TRACK_SAMPLES; i++) {
            const prevT = this.frames[(i - 4 + TRACK_SAMPLES) % TRACK_SAMPLES].tangent;
            const nextT = this.frames[(i + 4) % TRACK_SAMPLES].tangent;
            const crossY = prevT.z * nextT.x - prevT.x * nextT.z;
            this.frames[i].curvature = crossY;

            const isRiver = this.frames[i].surface.type === 'river';
            const bankAngle = isRiver ? 0 : THREE.MathUtils.clamp(-crossY * 0.16, -0.055, 0.055);
            if (Math.abs(bankAngle) > 0.001) {
                const f = this.frames[i];
                f.right.applyAxisAngle(f.tangent, bankAngle).normalize();
                f.up.crossVectors(f.right, f.tangent).normalize();
            }
        }
    }

    getSurfaceAtFraction(frac) {
        const zones = this.surfaceZones || SURFACE_ZONES;
        const f = ((frac % 1) + 1) % 1;
        for (let i = 0; i < zones.length; i++) {
            if (f >= zones[i].start && f < zones[i].end) {
                return zones[i];
            }
        }
        return zones[0];
    }

    getFrameAt(s) {
        const wrapped = ((s % this.length) + this.length) % this.length;
        const exactIdx = (wrapped / this.length) * TRACK_SAMPLES;
        const i0 = Math.floor(exactIdx) % TRACK_SAMPLES;
        const i1 = (i0 + 1) % TRACK_SAMPLES;
        const alpha = exactIdx - Math.floor(exactIdx);

        const f0 = this.frames[i0];
        const f1 = this.frames[i1];

        return {
            pos: new THREE.Vector3().lerpVectors(f0.pos, f1.pos, alpha),
            tangent: new THREE.Vector3().lerpVectors(f0.tangent, f1.tangent, alpha).normalize(),
            right: new THREE.Vector3().lerpVectors(f0.right, f1.right, alpha).normalize(),
            up: new THREE.Vector3().lerpVectors(f0.up, f1.up, alpha).normalize(),
            curvature: THREE.MathUtils.lerp(f0.curvature, f1.curvature, alpha),
            halfWidth: THREE.MathUtils.lerp(f0.halfWidth || HALF_ROAD, f1.halfWidth || HALF_ROAD, alpha),
            surface: f0.surface
        };
    }

    getHalfWidthAt(s) {
        if (!this.stageConfig || !this.stageConfig.dynamicWidth) return HALF_ROAD;
        const wrapped = ((s % this.length) + this.length) % this.length;
        const exactIdx = (wrapped / this.length) * TRACK_SAMPLES;
        const i0 = Math.floor(exactIdx) % TRACK_SAMPLES;
        const i1 = (i0 + 1) % TRACK_SAMPLES;
        const alpha = exactIdx - Math.floor(exactIdx);
        const w0 = (this.frames[i0] && Number.isFinite(this.frames[i0].halfWidth)) ? this.frames[i0].halfWidth : HALF_ROAD;
        const w1 = (this.frames[i1] && Number.isFinite(this.frames[i1].halfWidth)) ? this.frames[i1].halfWidth : HALF_ROAD;
        return THREE.MathUtils.lerp(w0, w1, alpha);
    }

    getTrackPointAt(s) {
        const wrapped = ((s % this.length) + this.length) % this.length;
        const exactIdx = (wrapped / this.length) * TRACK_SAMPLES;
        const i0 = Math.floor(exactIdx) % TRACK_SAMPLES;
        const i1 = (i0 + 1) % TRACK_SAMPLES;
        const alpha = exactIdx - Math.floor(exactIdx);
        return new THREE.Vector3().lerpVectors(this.frames[i0].pos, this.frames[i1].pos, alpha);
    }

    getSurfaceOffsetY(lateral, s = null) {
        const localHalf = (s !== null && s !== undefined) ? this.getHalfWidthAt(s) : HALF_ROAD;
        const off = Math.max(0, Math.abs(lateral) - localHalf);
        return off > 0 ? -(Math.min(off, 5.2) / 5.2) * 0.38 : 0;
    }

    toWorld(s, lateral, heightOffset = 0) {
        const f = this.getFrameAt(s);
        return f.pos.clone()
            .addScaledVector(f.right, lateral)
            .addScaledVector(f.up, this.getSurfaceOffsetY(lateral, s) + heightOffset);
    }
}


/* =====================================================================
   5. CAMERA-CENTERED WEATHER SKY PANORAMA (ZERO FAR-PLANE CLIPPING)
   ===================================================================== */
function SKY_PANO_hexFromInt(hexInt, fallback = '#2a1b3d') {
    if (typeof hexInt !== 'number' || !Number.isFinite(hexInt)) return fallback;
    return `#${Math.max(0, Math.min(0xffffff, Math.floor(hexInt))).toString(16).padStart(6, '0')}`;
}

function SKY_PANO_buildWeatherSkyTexture(weatherCfg) {
    const W = 2048;
    const H = 512;
    const horizonY = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    const weatherId = (weatherCfg && weatherCfg.id) || 'dusk';
    const skyTop = (weatherCfg && weatherCfg.skyTop) || '#0b1336';
    const skyMid = (weatherCfg && weatherCfg.skyMid) || '#4c1d57';
    const skyHorizon = (weatherCfg && weatherCfg.skyHorizon) || '#f97316';
    const fogHex = SKY_PANO_hexFromInt(weatherCfg && weatherCfg.fogColor, '#2a1b3d');

    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0.00, skyTop);
    skyGrad.addColorStop(0.26, skyMid);
    skyGrad.addColorStop(0.45, skyHorizon);
    skyGrad.addColorStop(0.51, fogHex);
    skyGrad.addColorStop(1.00, fogHex);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // 1. Weather-tailored upper sky (stars, sun glow, subtle cloud wisps)
    if (weatherId === 'dusk') {
        for (let i = 0; i < 300; i++) {
            const sx = ((i * 397 + 73) % W);
            const sy = 8 + ((i * 179 + 29) % 126);
            const alpha = (1 - sy / 140) * (0.35 + (i % 5) * 0.13);
            ctx.fillStyle = `rgba(255, 250, 235, ${alpha.toFixed(2)})`;
            const sz = (i % 7 === 0) ? 2.1 : 1.2;
            ctx.fillRect(sx, sy, sz, sz);
        }
        const sunX = 1480;
        const sunY = 216;
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 175);
        sunGlow.addColorStop(0.00, 'rgba(255, 245, 220, 0.92)');
        sunGlow.addColorStop(0.22, 'rgba(251, 191, 36, 0.55)');
        sunGlow.addColorStop(0.55, 'rgba(249, 115, 22, 0.22)');
        sunGlow.addColorStop(1.00, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(sunX - 180, sunY - 180, 360, 360);

        for (let i = 0; i < 16; i++) {
            const cx = (i * 137 + 90) % W;
            const cy = 132 + (i % 5) * 20;
            const rw = 110 + (i % 4) * 55;
            const rh = 12 + (i % 3) * 6;
            const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rw);
            cg.addColorStop(0, 'rgba(251, 146, 60, 0.18)');
            cg.addColorStop(0.6, 'rgba(139, 92, 246, 0.08)');
            cg.addColorStop(1, 'rgba(139, 92, 246, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (weatherId === 'morning_mist') {
        const sunX = 1380;
        const sunY = 212;
        const mistSun = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 165);
        mistSun.addColorStop(0.00, 'rgba(255, 251, 235, 0.78)');
        mistSun.addColorStop(0.35, 'rgba(253, 230, 138, 0.32)');
        mistSun.addColorStop(1.00, 'rgba(226, 232, 240, 0)');
        ctx.fillStyle = mistSun;
        ctx.fillRect(sunX - 170, sunY - 170, 340, 340);

        for (let i = 0; i < 18; i++) {
            const cx = (i * 127 + 40) % W;
            const cy = 144 + (i % 6) * 16;
            const rw = 135 + (i % 4) * 60;
            const rh = 14 + (i % 3) * 7;
            const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rw);
            cg.addColorStop(0, 'rgba(241, 245, 249, 0.24)');
            cg.addColorStop(1, 'rgba(226, 232, 240, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    } else {
        for (let i = 0; i < 24; i++) {
            const cx = (i * 97 + 30) % W;
            const cy = 92 + (i % 7) * 20;
            const rw = 140 + (i % 4) * 65;
            const rh = 18 + (i % 3) * 8;
            const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rw);
            cg.addColorStop(0, 'rgba(100, 116, 139, 0.24)');
            cg.addColorStop(0.6, 'rgba(51, 65, 85, 0.14)');
            cg.addColorStop(1, 'rgba(30, 41, 59, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 2. Minimal distant mountain ridges (seamless x=0..W wrap-around, Kinabalu summit silhouette)
    const ridgeFarColor = weatherId === 'morning_mist'
        ? '#688299'
        : (weatherId === 'tropical_rain' ? '#263449' : '#392354');
    const ridgeNearColor = weatherId === 'morning_mist'
        ? '#587288'
        : (weatherId === 'tropical_rain' ? '#1e293b' : '#2d1c42');

    const drawMountainLayer = (amp1, amp2, baseH, color, hasKinabalu) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 12);
        const steps = 256;
        for (let s = 0; s <= steps; s++) {
            const u = s / steps;
            const th = u * Math.PI * 2;
            let h = baseH
                + Math.sin(th * 3 + 0.6) * amp1
                + Math.cos(th * 7 - 1.1) * amp2
                + Math.sin(th * 13 + 2.2) * (amp2 * 0.45);
            if (hasKinabalu) {
                const dPeak = Math.abs(u - 0.64);
                const kDist = Math.min(dPeak, 1 - dPeak);
                if (kDist < 0.08) {
                    const kt = 1 - kDist / 0.08;
                    const jagged = 1 - Math.abs(Math.sin(kDist * 140)) * 0.12;
                    h += kt * kt * 34 * jagged;
                }
            }
            const x = u * W;
            const y = horizonY - Math.max(4, h);
            ctx.lineTo(x, y);
        }
        ctx.lineTo(W, horizonY + 12);
        ctx.closePath();
        ctx.fill();
    };

    drawMountainLayer(11, 6, 22, ridgeFarColor, true);
    drawMountainLayer(7, 4, 13, ridgeNearColor, false);

    // Smooth atmospheric mist fade at ridge base into exact fogColor
    const baseMist = ctx.createLinearGradient(0, horizonY - 12, 0, horizonY + 10);
    baseMist.addColorStop(0, 'rgba(0,0,0,0)');
    baseMist.addColorStop(1, fogHex);
    ctx.fillStyle = baseMist;
    ctx.fillRect(0, horizonY - 12, W, 24);

    const tex = finalizeTex(c, false, 4);
    if (tex) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    return tex;
}

/* =====================================================================
   6. BORNEO OFF-ROAD WORLD BUILDER (MULTI-SURFACE, RIVERS, POTHOLES, JUNGLE)
   ===================================================================== */
export function buildBorneoWorld(scene, track, stageConfig = null, weatherConfig = null) {
    const stageCfg = stageConfig || (track && track.stageConfig) || getStageById('borneo_classic');
    const weatherCfg = weatherConfig || getWeatherById('dusk');
    const activeZones = (track && Array.isArray(track.surfaceZones) && track.surfaceZones.length > 0)
        ? track.surfaceZones
        : ((stageCfg && Array.isArray(stageCfg.surfaceZones) && stageCfg.surfaceZones.length > 0)
            ? stageCfg.surfaceZones
            : SURFACE_ZONES);
    const weatherFogDensity = (weatherCfg && Number.isFinite(weatherCfg.fogDensity)) ? weatherCfg.fogDensity : 0.00225;

    const world = new THREE.Group();
    scene.add(world);

    if (scene && scene.fog) {
        if (weatherCfg && weatherCfg.fogColor !== undefined && scene.fog.color) {
            scene.fog.color.copy(srgb(weatherCfg.fogColor));
        }
        if (typeof scene.fog.density === 'number') {
            scene.fog.density = weatherFogDensity;
        }
    }

    const applyWeatherToLights = (targetScene, ctx = {}) => {
        if (!weatherCfg) return;
        let hemi = ctx.hemiLight || null;
        let sun = ctx.sunLight || null;
        let fill = ctx.fillLight || null;
        if ((!hemi || !sun || !fill) && targetScene && typeof targetScene.traverse === 'function') {
            targetScene.traverse(obj => {
                if (!obj) return;
                const role = obj.userData && obj.userData.lightRole;
                if (role === 'hemi' && !hemi) {
                    hemi = obj;
                    return;
                }
                if (role === 'sun' && !sun) {
                    sun = obj;
                    return;
                }
                if (role === 'fill' && !fill) {
                    fill = obj;
                    return;
                }
                if (!hemi && obj.isHemisphereLight) {
                    hemi = obj;
                } else if (obj.isDirectionalLight) {
                    if (obj === sun || obj === fill) return;
                    if (!sun && (obj.castShadow || role === 'sun')) sun = obj;
                    else if (!fill && role !== 'sun') fill = obj;
                }
            });
        }
        if (hemi) {
            if (weatherCfg.hemiSky !== undefined && hemi.color) hemi.color.copy(srgb(weatherCfg.hemiSky));
            if (weatherCfg.hemiGround !== undefined && hemi.groundColor) hemi.groundColor.copy(srgb(weatherCfg.hemiGround));
            if (Number.isFinite(weatherCfg.hemiIntensity)) hemi.intensity = weatherCfg.hemiIntensity;
        }
        if (sun) {
            if (weatherCfg.sunColor !== undefined && sun.color) sun.color.copy(srgb(weatherCfg.sunColor));
            if (Number.isFinite(weatherCfg.sunIntensity)) sun.intensity = weatherCfg.sunIntensity;
        }
        if (fill) {
            if (weatherCfg.fillColor !== undefined && fill.color) fill.color.copy(srgb(weatherCfg.fillColor));
            if (Number.isFinite(weatherCfg.fillIntensity)) fill.intensity = weatherCfg.fillIntensity;
        }
    };
    applyWeatherToLights(scene, {});

    const trackCenterX = (track.minX + track.maxX) * 0.5;
    const trackCenterZ = (track.minZ + track.maxZ) * 0.5;

    // A. CAMERA-CENTERED WEATHER-DRIVEN BORNEO SKY PANORAMA (ZERO FAR-PLANE CLIPPING)
    const skyTex = SKY_PANO_buildWeatherSkyTexture(weatherCfg);
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(900, 48, 24),
        new THREE.MeshBasicMaterial({
            map: skyTex,
            side: THREE.BackSide,
            fog: false,
            transparent: false,
            depthTest: false,
            depthWrite: false
        })
    );
    skyDome.renderOrder = -1000;
    skyDome.frustumCulled = false;
    skyDome.position.set(trackCenterX, 0, trackCenterZ);
    skyDome.onBeforeRender = function(_renderer, _scene, cam) {
        if (cam && cam.position) {
            this.position.copy(cam.position);
            this.updateMatrixWorld(true);
        }
    };
    world.add(skyDome);

    // B. VIVID BORNEO RAINFOREST VALLEY GROUND
    const grassTex = createGrassTexture();
    grassTex.repeat.set(110, 110);
    const valleyFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(6800, 6800),
        new THREE.MeshStandardMaterial({ map: grassTex, color: srgb(0x1f6b32), roughness: 0.92, metalness: 0.02 })
    );
    valleyFloor.rotation.x = -Math.PI / 2;
    valleyFloor.position.set(trackCenterX, -5.2, trackCenterZ);
    valleyFloor.receiveShadow = true;
    world.add(valleyFloor);

    // C. PRE-GENERATE 3D POTHOLE COORDINATES SO ASPHALT MESH CARVES LITERAL SUNKEN CAVITIES!
    const potholeDensity = (stageCfg && Number.isFinite(stageCfg.potholeDensity)) ? stageCfg.potholeDensity : 1.0;
    const potholes = [];
    activeZones.forEach(zone => {
        if (zone.type !== 'asphalt' || potholeDensity <= 0) return;
        const count = Math.max(0, Math.round((zone.end - zone.start) * 200 * potholeDensity));
        for (let i = 0; i < count; i++) {
            const frac = zone.start + ((i + 0.5) / count) * (zone.end - zone.start);
            // Keep the start/finish grid cleanly paved
            if (frac < 0.035 || frac > 0.965) continue;

            const s = frac * track.length;
            const lateral = (((i * 7) % 5) - 2) * 3.8 + (Math.random() - 0.5) * 1.4;
            const radius = 1.75 + (i % 3) * 0.42;
            const depth = 0.28 + (i % 3) * 0.06; // Real 28–40 cm deep recessed cavity!
            const seed = i * 2.17 + frac * 19.3;
            potholes.push({ s, lateral, radius, depth, seed });
        }
    });

    // Helper: evaluate exact literal pothole crater depression at any (s, lateral)
    function samplePotholeDepth(s, lateral) {
        let maxDepth = 0;
        for (let p = 0; p < potholes.length; p++) {
            const ph = potholes[p];
            let ds = s - ph.s;
            if (ds > track.length * 0.5) ds -= track.length;
            if (ds < -track.length * 0.5) ds += track.length;
            if (Math.abs(ds) > ph.radius * 1.35) continue;
            const dLat = lateral - ph.lateral;
            if (Math.abs(dLat) > ph.radius * 1.35) continue;

            const dist = Math.hypot(ds, dLat);
            const ang = Math.atan2(dLat, ds);
            const jaggedRad = ph.radius * (1 + 0.16 * Math.sin(ang * 3 + ph.seed) + 0.10 * Math.cos(ang * 5 - ph.seed));
            if (dist < jaggedRad) {
                const t = dist / jaggedRad;
                const d = ph.depth * Math.pow(1 - t * t, 0.72);
                if (d > maxDepth) maxDepth = d;
            }
        }
        return maxDepth;
    }

    // High-res Multi-Surface Materials (vivid sRGB textures, DoubleSide to prevent low-angle backface culling on steep climbs)
    // Pass 1 Sobel normalMap + roughnessMap are applied dynamically per weather/preset via REALISM_PBR_applyRoadSurfacePbr.
    const roadSurfaceMeshes = [];

    const surfMaterials = {
        asphalt:      new THREE.MeshStandardMaterial({ map: createPotholeAsphaltTexture(),      vertexColors: true, roughness: 0.76, metalness: 0.12, side: THREE.DoubleSide }),
        dirt:         new THREE.MeshStandardMaterial({ map: createDirtTexture(),                roughness: 0.90, metalness: 0.04, side: THREE.DoubleSide }),
        gravel:       new THREE.MeshStandardMaterial({ map: createGravelTexture(),              roughness: 0.88, metalness: 0.06, side: THREE.DoubleSide }),
        rough_gravel: new THREE.MeshStandardMaterial({ map: V4_OFFROAD_createRoughGravelTexture(), roughness: 0.98, metalness: 0.04, side: THREE.DoubleSide }),
        river:        new THREE.MeshStandardMaterial({ map: createRiverBedTexture(),            roughness: 0.85, metalness: 0.08, side: THREE.DoubleSide })
    };

    const riverWaterTex = createRiverWaterTexture();
    const riverWaterMat = new THREE.MeshStandardMaterial({
        map: riverWaterTex,
        color: srgb(0x22d3ee),
        transparent: true,
        opacity: 0.76,
        roughness: 0.12,
        metalness: 0.52
    });

    const vergeTex = createGrassTexture();
    const embankmentMat = new THREE.MeshStandardMaterial({ color: srgb(0x5c361a), roughness: 0.94, side: THREE.DoubleSide });
    const grassVergeMat = new THREE.MeshStandardMaterial({ map: vergeTex, color: srgb(0x22c55e), roughness: 0.88, side: THREE.DoubleSide });

    REALISM_LIGHT_attachCanopyShadowMask(surfMaterials.asphalt);
    REALISM_LIGHT_attachCanopyShadowMask(surfMaterials.dirt);
    REALISM_LIGHT_attachCanopyShadowMask(surfMaterials.gravel);
    REALISM_LIGHT_attachCanopyShadowMask(surfMaterials.rough_gravel);
    REALISM_LIGHT_attachCanopyShadowMask(grassVergeMat);

    function buildSectionRibbon(startIdx, endIdx, leftOff, rightOff, yL, yR, uvU, uvVPerSample, mat, receiveShad = true, edgeTaper = null) {
        const segCount = endIdx - startIdx;
        if (segCount <= 0) return null;

        const positions = new Float32Array((segCount + 1) * 2 * 3);
        const uvs = new Float32Array((segCount + 1) * 2 * 2);
        const indices = [];

        for (let k = 0; k <= segCount; k++) {
            const idx = (startIdx + k) % TRACK_SAMPLES;
            const f = track.frames[idx];
            let curYL = yL;
            let curYR = yR;
            if (edgeTaper) {
                const edgeN = edgeTaper.edgeSamples || 3;
                const tIn = Math.min(1, k / edgeN);
                const tOut = Math.min(1, (segCount - k) / edgeN);
                const t = Math.min(tIn, tOut);
                const s = t * t * (3 - 2 * t);
                curYL = THREE.MathUtils.lerp(edgeTaper.edgeY, yL, s);
                curYR = THREE.MathUtils.lerp(edgeTaper.edgeY, yR, s);
            }
            const lOff = typeof leftOff === 'function' ? leftOff(f) : leftOff;
            const rOff = typeof rightOff === 'function' ? rightOff(f) : rightOff;
            const pL = f.pos.clone().addScaledVector(f.right, lOff).addScaledVector(f.up, curYL);
            const pR = f.pos.clone().addScaledVector(f.right, rOff).addScaledVector(f.up, curYR);

            const v = k * 6;
            positions[v] = pL.x; positions[v + 1] = pL.y; positions[v + 2] = pL.z;
            positions[v + 3] = pR.x; positions[v + 4] = pR.y; positions[v + 5] = pR.z;

            const u = k * 4;
            uvs[u] = 0;   uvs[u + 1] = k * uvVPerSample;
            uvs[u + 2] = uvU; uvs[u + 3] = k * uvVPerSample;

            if (k < segCount) {
                const a = k * 2, b = a + 1, c = a + 2, d = a + 3;
                indices.push(a, b, c, b, d, c);
            }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();

        const mesh = new THREE.Mesh(geo, mat);
        mesh.receiveShadow = receiveShad;
        world.add(mesh);
        return mesh;
    }

    // Subdivided 3D Asphalt Mesh Builder that physically carves LITERAL SUNKEN POTHOLES into the road geometry!
    function buildAsphaltGridWithHoles(startIdx, endIdx, mat) {
        const segCount = endIdx - startIdx;
        if (segCount <= 0) return null;

        const subLong = 3; // ~1.5m longitudinal resolution for crisp jagged pothole rims
        const rows = segCount * subLong;
        const cols = 20;   // 1.2m lateral resolution across the 24m road!
        const vertCount = (rows + 1) * (cols + 1);
        const positions = new Float32Array(vertCount * 3);
        const uvs = new Float32Array(vertCount * 2);
        const colors = new Float32Array(vertCount * 3);
        const indices = [];

        let vi = 0;
        for (let r = 0; r <= rows; r++) {
            const exactSample = startIdx + r / subLong;
            const s = ((exactSample / TRACK_SAMPLES) * track.length) % track.length;
            const f = track.getFrameAt(s);
            const vCoord = (r / subLong) * 0.18;

            const localHalf = f.halfWidth || HALF_ROAD;
            for (let c = 0; c <= cols; c++) {
                const uFrac = c / cols;
                const lat = -localHalf + uFrac * (localHalf * 2);
                const holeD = samplePotholeDepth(s, lat);

                const wp = f.pos.clone()
                    .addScaledVector(f.right, lat)
                    .addScaledVector(f.up, -holeD);

                positions[vi * 3]     = wp.x;
                positions[vi * 3 + 1] = wp.y;
                positions[vi * 3 + 2] = wp.z;

                uvs[vi * 2]     = uFrac;
                uvs[vi * 2 + 1] = vCoord;

                // Darken cavity walls & mud interior using vertex colors so each hole pops in 3D relief!
                if (holeD > 0.01) {
                    const depthNorm = Math.min(1, holeD / 0.34);
                    colors[vi * 3]     = THREE.MathUtils.lerp(0.62, 0.16, depthNorm);
                    colors[vi * 3 + 1] = THREE.MathUtils.lerp(0.55, 0.13, depthNorm);
                    colors[vi * 3 + 2] = THREE.MathUtils.lerp(0.50, 0.12, depthNorm);
                } else {
                    colors[vi * 3]     = 1.0;
                    colors[vi * 3 + 1] = 1.0;
                    colors[vi * 3 + 2] = 1.0;
                }
                vi++;
            }

            if (r < rows) {
                const row0 = r * (cols + 1);
                const row1 = (r + 1) * (cols + 1);
                for (let c = 0; c < cols; c++) {
                    const a = row0 + c, b = a + 1, d0 = row1 + c, d1 = d0 + 1;
                    indices.push(a, b, d0, b, d1, d0);
                }
            }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();

        const mesh = new THREE.Mesh(geo, mat);
        mesh.receiveShadow = true;
        world.add(mesh);
        return mesh;
    }

    // Build each terrain zone ribbon cleanly (asphalt gets literal 3D recessed potholes!)
    activeZones.forEach(zone => {
        const i0 = Math.round(zone.start * TRACK_SAMPLES);
        const i1 = Math.min(TRACK_SAMPLES, Math.round(zone.end * TRACK_SAMPLES));

        if (zone.type === 'river') {
            buildSectionRibbon(i0, i1, f => -(f.halfWidth || HALF_ROAD) - 4, f => (f.halfWidth || HALF_ROAD) + 4, -0.24, -0.24, 1.5, 0.24, surfMaterials.river, true, { edgeSamples: 3, edgeY: 0.0 });
            buildSectionRibbon(i0, i1, f => -(f.halfWidth || HALF_ROAD) - 42, f => (f.halfWidth || HALF_ROAD) + 42, 0.30, 0.30, 3.5, 0.24, riverWaterMat, false, { edgeSamples: 4, edgeY: -0.06 });
        } else if (zone.type === 'asphalt') {
            const m = buildAsphaltGridWithHoles(i0, i1, surfMaterials.asphalt);
            if (m) roadSurfaceMeshes.push(m);
        } else {
            const m = buildSectionRibbon(i0, i1, f => -(f.halfWidth || HALF_ROAD), f => (f.halfWidth || HALF_ROAD), 0, 0, 1, 0.18, surfMaterials[zone.type] || surfMaterials.dirt);
            if (m) roadSurfaceMeshes.push(m);
        }
    });

    let maxTrackY = 0;
    for (let i = 0; i < track.frames.length; i++) {
        if (track.frames[i].pos.y > maxTrackY) maxTrackY = track.frames[i].pos.y;
    }
    const outerSkirtDrop = Math.max(48.0, Math.ceil(maxTrackY + 12));

    // Continuous gently sloped 5.2m rally shoulder + 5.2..16m inner embankment
    const stageId = (stageCfg && stageCfg.id) || 'borneo_classic';
    const seamTex = EDGE_BLEND_createVergeSeamTexture(stageId);
    const outerFeatherAlphaTex = EDGE_BLEND_createOuterFeatherAlphaTexture();
    const vergeBlendMat = new THREE.MeshStandardMaterial({
        map: seamTex,
        transparent: true,
        depthWrite: false,
        roughness: 0.92,
        metalness: 0.02,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2
    });
    const outerSkirtBlendMat = new THREE.MeshStandardMaterial({
        map: vergeTex,
        alphaMap: outerFeatherAlphaTex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        roughness: 0.95,
        metalness: 0.01,
        side: THREE.DoubleSide
    });

    // Overlap shoulder inner lip 0.55m beneath road deck (-0.035m) so curved uphill asphalt never opens a chord-sag slit
    buildSectionRibbon(0, TRACK_SAMPLES, f => -(f.halfWidth || HALF_ROAD) - 5.2, f => -(f.halfWidth || HALF_ROAD) + 0.55, -0.38, -0.035, 1.25, 0.24, grassVergeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, f => (f.halfWidth || HALF_ROAD) - 0.55, f => (f.halfWidth || HALF_ROAD) + 5.2, -0.035, -0.38, 1.25, 0.24, grassVergeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, f => -(f.halfWidth || HALF_ROAD) - 16, f => -(f.halfWidth || HALF_ROAD) - 5.0, -5.1, -0.385, 2.0, 0.20, grassVergeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, f => (f.halfWidth || HALF_ROAD) + 5.0, f => (f.halfWidth || HALF_ROAD) + 16, -0.385, -5.1, 2.0, 0.20, grassVergeMat);

    // Opaque continuous 3D roadbed sub-base hull beneath road + shoulders + embankments (seals underside from uphill switchbacks)
    const TRACK_SUBBASE_buildRoadFoundation = () => {
        const subOffsets = [
            { latFn: hw => -(hw + 15.85), drop: -5.08, u: 0.0 },
            { latFn: hw => -(hw + 5.2),   drop: -0.95, u: 0.25 },
            { latFn: () => 0,             drop: -1.35, u: 0.50 },
            { latFn: hw => hw + 5.2,      drop: -0.95, u: 0.75 },
            { latFn: hw => hw + 15.85,    drop: -5.08, u: 1.0 }
        ];
        const cols = subOffsets.length - 1;
        const positions = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 3);
        const uvs = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 2);
        const indices = [];

        for (let k = 0; k <= TRACK_SAMPLES; k++) {
            const idx = k % TRACK_SAMPLES;
            const f = track.frames[idx];
            const hw = f.halfWidth || HALF_ROAD;
            for (let c = 0; c <= cols; c++) {
                const prof = subOffsets[c];
                const wp = f.pos.clone()
                    .addScaledVector(f.right, prof.latFn(hw))
                    .addScaledVector(f.up, prof.drop);
                const vi = k * (cols + 1) + c;
                positions[vi * 3] = wp.x;
                positions[vi * 3 + 1] = wp.y;
                positions[vi * 3 + 2] = wp.z;
                uvs[vi * 2] = prof.u;
                uvs[vi * 2 + 1] = k * 0.18;
            }
            if (k < TRACK_SAMPLES) {
                const r0 = k * (cols + 1);
                const r1 = (k + 1) * (cols + 1);
                for (let c = 0; c < cols; c++) {
                    const a = r0 + c, b = a + 1, d0 = r1 + c, d1 = d0 + 1;
                    indices.push(a, d0, b, b, d0, d1);
                }
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, embankmentMat);
        mesh.receiveShadow = true;
        world.add(mesh);
    };
    TRACK_SUBBASE_buildRoadFoundation();

    // Exact lateral terrain elevation offset matching the shoulder & embankment ribbons above
    const getVergeDropAt = (absLat, localHalf = HALF_ROAD) => {
        if (absLat <= localHalf) return 0;
        const off = absLat - localHalf;
        if (off <= 5.2) return -(off / 5.2) * 0.38;
        if (off <= 16.0) return -0.38 - ((off - 5.2) / 10.8) * (5.1 - 0.38);
        return -5.1 - (Math.min(off - 16.0, 62.0) / 62.0) * (outerSkirtDrop - 5.1);
    };

    // Smooth feathered left & right road-to-shoulder seam strips (4 lateral cols, dips below river beds)
    const EDGE_BLEND_buildSeamRibbons = side => {
        const cols = 4;
        const positions = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 3);
        const uvs = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 2);
        const indices = [];
        for (let k = 0; k <= TRACK_SAMPLES; k++) {
            const idx = k % TRACK_SAMPLES;
            const f = track.frames[idx];
            const hw = f.halfWidth || HALF_ROAD;
            const isRiver = f.surface && f.surface.type === 'river';
            for (let c = 0; c <= cols; c++) {
                const uFrac = c / cols;
                const latDist = hw - 0.6 + uFrac * 4.0;
                const dropY = getVergeDropAt(latDist, hw) + (isRiver ? -0.45 : 0.018);
                const wp = f.pos.clone()
                    .addScaledVector(f.right, side * latDist)
                    .addScaledVector(f.up, dropY);
                const vi = k * (cols + 1) + c;
                positions[vi * 3] = wp.x;
                positions[vi * 3 + 1] = wp.y;
                positions[vi * 3 + 2] = wp.z;
                uvs[vi * 2] = uFrac;
                uvs[vi * 2 + 1] = k * 0.22;
            }
            if (k < TRACK_SAMPLES) {
                const r0 = k * (cols + 1);
                const r1 = (k + 1) * (cols + 1);
                for (let c = 0; c < cols; c++) {
                    const a = r0 + c, b = a + 1, d0 = r1 + c, d1 = d0 + 1;
                    if (side > 0) indices.push(a, b, d0, b, d1, d0);
                    else indices.push(a, d0, b, b, d0, d1);
                }
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, vergeBlendMat);
        mesh.renderOrder = 1;
        mesh.receiveShadow = false;
        world.add(mesh);
    };

    // Solid opaque mountain slope apron extending all the way into the valley floor (-6.8m) so zero daylight/void shows under elevated climbs
    const mountainApronMat = new THREE.MeshStandardMaterial({
        map: vergeTex,
        vertexColors: true,
        transparent: false,
        depthWrite: true,
        roughness: 0.94,
        metalness: 0.01,
        side: THREE.DoubleSide
    });

    const TRACK_SUBBASE_buildMountainApron = side => {
        const cols = 6;
        const innerColor = srgb(0x22c55e);
        const midColor = stageId === 'tongod_mud_trail'
            ? srgb(0x25632d)
            : (stageId === 'kundasang_hillclimb' ? srgb(0x1b6338) : srgb(0x1f6b32));
        const deepEarthColor = stageId === 'kundasang_hillclimb'
            ? srgb(0x183d2c)
            : srgb(0x1c4a27);
        const fogCol = srgb((weatherCfg && weatherCfg.fogColor !== undefined) ? weatherCfg.fogColor : 0x2a1b3d);
        const fogBlendWeight = (weatherCfg && weatherCfg.id === 'morning_mist')
            ? 0.48
            : ((weatherCfg && weatherCfg.id === 'tropical_rain') ? 0.42 : 0.34);
        const baseColor = deepEarthColor.clone().lerp(fogCol, fogBlendWeight);

        const positions = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 3);
        const uvs = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 2);
        const colors = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 3);
        const indices = [];
        const horizRight = new THREE.Vector3();
        const tmpCol = new THREE.Color();

        for (let k = 0; k <= TRACK_SAMPLES; k++) {
            const idx = k % TRACK_SAMPLES;
            const f = track.frames[idx];
            const hw = f.halfWidth || HALF_ROAD;
            // Tuck 0.45m inside the 16m embankment edge so no seam can ever open between embankment and mountain apron
            const anchorLat = hw + 15.55;
            const pInner = f.pos.clone()
                .addScaledVector(f.right, side * anchorLat)
                .addScaledVector(f.up, getVergeDropAt(anchorLat, hw) - 0.04);

            horizRight.set(f.right.x, 0, f.right.z);
            if (horizRight.lengthSq() < 1e-6) horizRight.set(1, 0, 0);
            else horizRight.normalize();

            // Clamp horizontal flare on the tight inside of switchback hairpins to prevent self-intersecting skirt folds
            const insideCurv = Math.max(0, -side * (f.curvature || 0));
            const maxFlare = THREE.MathUtils.lerp(60.0, 11.5, THREE.MathUtils.clamp(insideCurv * 1.65, 0, 1));
            const heightAboveValley = Math.max(0, pInner.y - (-5.2));
            const extraSlopeSpan = Math.min(48.0, heightAboveValley * 0.28) * (1.0 - THREE.MathUtils.clamp(insideCurv * 1.5, 0, 0.82));
            const totalFlare = maxFlare + extraSlopeSpan;
            const targetFloorY = -6.8;

            for (let c = 0; c <= cols; c++) {
                const u = c / cols;
                const dropT = Math.pow(u, 1.28);
                const latOut = u * totalFlare;
                const wx = pInner.x + horizRight.x * (side * latOut);
                const wz = pInner.z + horizRight.z * (side * latOut);
                const wy = THREE.MathUtils.lerp(pInner.y, targetFloorY, dropT);

                const vi = k * (cols + 1) + c;
                positions[vi * 3] = wx;
                positions[vi * 3 + 1] = wy;
                positions[vi * 3 + 2] = wz;
                uvs[vi * 2] = u * 3.0;
                uvs[vi * 2 + 1] = k * 0.16;

                if (u < 0.35) {
                    tmpCol.copy(innerColor).lerp(midColor, u / 0.35);
                } else {
                    tmpCol.copy(midColor).lerp(baseColor, (u - 0.35) / 0.65);
                }
                colors[vi * 3] = tmpCol.r;
                colors[vi * 3 + 1] = tmpCol.g;
                colors[vi * 3 + 2] = tmpCol.b;
            }
            if (k < TRACK_SAMPLES) {
                const r0 = k * (cols + 1);
                const r1 = (k + 1) * (cols + 1);
                for (let c = 0; c < cols; c++) {
                    const a = r0 + c, b = a + 1, d0 = r1 + c, d1 = d0 + 1;
                    if (side > 0) indices.push(a, b, d0, b, d1, d0);
                    else indices.push(a, d0, b, b, d0, d1);
                }
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, mountainApronMat);
        mesh.receiveShadow = true;
        world.add(mesh);
    };

    // Outer feathered mountain skirts projecting horizontally outward with fog-matched vertex colors
    const EDGE_BLEND_buildOuterFeatheredSkirts = side => {
        const cols = 6;
        const innerColor = srgb(0x22c55e);
        const midColor = (stageId === 'tongod_mud_trail' || stageId === 'offroad_forest')
            ? srgb(0x25632d)
            : (stageId === 'kundasang_hillclimb' ? srgb(0x1c6b3d) : srgb(0x1f6b32));
        const fogCol = srgb((weatherCfg && weatherCfg.fogColor !== undefined) ? weatherCfg.fogColor : 0x2a1b3d);
        const fogBlendWeight = (weatherCfg && weatherCfg.id === 'morning_mist')
            ? 0.62
            : ((weatherCfg && weatherCfg.id === 'tropical_rain') ? 0.56 : 0.48);
        const outerColor = midColor.clone().lerp(fogCol, fogBlendWeight);

        const positions = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 3);
        const uvs = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 2);
        const colors = new Float32Array((TRACK_SAMPLES + 1) * (cols + 1) * 3);
        const indices = [];
        const horizRight = new THREE.Vector3();
        const tmpCol = new THREE.Color();

        for (let k = 0; k <= TRACK_SAMPLES; k++) {
            const idx = k % TRACK_SAMPLES;
            const f = track.frames[idx];
            const hw = f.halfWidth || HALF_ROAD;
            const anchorLat = hw + 16.0;
            const pInner = f.pos.clone()
                .addScaledVector(f.right, side * anchorLat)
                .addScaledVector(f.up, getVergeDropAt(anchorLat, hw));

            horizRight.set(f.right.x, 0, f.right.z);
            if (horizRight.lengthSq() < 1e-6) horizRight.set(1, 0, 0);
            else horizRight.normalize();

            const insideCurv = Math.max(0, -side * (f.curvature || 0));
            const maxFlare = THREE.MathUtils.lerp(62.4, 12.0, THREE.MathUtils.clamp(insideCurv * 1.65, 0, 1));
            const heightAboveValley = Math.max(0, pInner.y - (-5.2));
            const extraSlopeSpan = Math.min(50.0, heightAboveValley * 0.29) * (1.0 - THREE.MathUtils.clamp(insideCurv * 1.5, 0, 0.82));
            const totalFlare = maxFlare + extraSlopeSpan;
            const targetOuterY = -5.04;
            for (let c = 0; c <= cols; c++) {
                const u = c / cols;
                const dropT = Math.pow(u, 1.24);
                const latOut = u * totalFlare;
                const wx = pInner.x + horizRight.x * (side * latOut);
                const wz = pInner.z + horizRight.z * (side * latOut);
                const wy = THREE.MathUtils.lerp(pInner.y, targetOuterY, dropT) + 0.06;

                const vi = k * (cols + 1) + c;
                positions[vi * 3] = wx;
                positions[vi * 3 + 1] = wy;
                positions[vi * 3 + 2] = wz;
                uvs[vi * 2] = u;
                uvs[vi * 2 + 1] = k * 0.16;

                if (u < 0.45) {
                    tmpCol.copy(innerColor).lerp(midColor, u / 0.45);
                } else {
                    tmpCol.copy(midColor).lerp(outerColor, (u - 0.45) / 0.55);
                }
                colors[vi * 3] = tmpCol.r;
                colors[vi * 3 + 1] = tmpCol.g;
                colors[vi * 3 + 2] = tmpCol.b;
            }
            if (k < TRACK_SAMPLES) {
                const r0 = k * (cols + 1);
                const r1 = (k + 1) * (cols + 1);
                for (let c = 0; c < cols; c++) {
                    const a = r0 + c, b = a + 1, d0 = r1 + c, d1 = d0 + 1;
                    if (side > 0) indices.push(a, b, d0, b, d1, d0);
                    else indices.push(a, d0, b, b, d0, d1);
                }
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, outerSkirtBlendMat);
        mesh.renderOrder = -2;
        mesh.receiveShadow = true;
        world.add(mesh);
    };

    TRACK_SUBBASE_buildMountainApron(-1);
    TRACK_SUBBASE_buildMountainApron(1);
    EDGE_BLEND_buildSeamRibbons(-1);
    EDGE_BLEND_buildSeamRibbons(1);
    EDGE_BLEND_buildOuterFeatheredSkirts(-1);
    EDGE_BLEND_buildOuterFeatheredSkirts(1);

    // Solid obstacle registry + 2D spatial hash grid
    const obstacles = [];
    const obstacleCellSize = 18;
    const obstacleGrid = new Map();
    const registerObstacle = (x, z, radius, type) => {
        const obs = { x, z, radius, type };
        obstacles.push(obs);
        const minCX = Math.floor((x - radius) / obstacleCellSize);
        const maxCX = Math.floor((x + radius) / obstacleCellSize);
        const minCZ = Math.floor((z - radius) / obstacleCellSize);
        const maxCZ = Math.floor((z + radius) / obstacleCellSize);
        for (let cx = minCX; cx <= maxCX; cx++) {
            for (let cz = minCZ; cz <= maxCZ; cz++) {
                const key = `${cx},${cz}`;
                let bucket = obstacleGrid.get(key);
                if (!bucket) { bucket = []; obstacleGrid.set(key, bucket); }
                bucket.push(obs);
            }
        }
    };

    const minTrackDistSq = (wx, wz) => {
        let minD2 = Infinity;
        for (let k = 0; k < TRACK_SAMPLES; k += 2) {
            const p = track.frames[k].pos;
            const dx = wx - p.x;
            const dz = wz - p.z;
            const d2 = dx * dx + dz * dz;
            if (d2 < minD2) minD2 = d2;
        }
        return minD2;
    };

    // D. START / FINISH RALLY ARCH & CHECKERED LINE (EVENING ILLUMINATED)
    const sf = track.getFrameAt(0);
    const sfLeft = sf.right.clone().negate();
    const sfMat4 = new THREE.Matrix4().makeBasis(sfLeft, sf.up, sf.tangent);

    const finishLine = new THREE.Mesh(
        new THREE.PlaneGeometry(ROAD_WIDTH, 4.2),
        new THREE.MeshBasicMaterial({
            map: createCheckerTexture(),
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
        })
    );
    finishLine.position.copy(sf.pos).addScaledVector(sf.up, 0.09);
    finishLine.quaternion.setFromRotationMatrix(sfMat4);
    finishLine.rotateX(-Math.PI / 2);
    world.add(finishLine);

    const archGroup = new THREE.Group();
    archGroup.position.copy(sf.pos);
    archGroup.quaternion.setFromRotationMatrix(sfMat4);
    const trussMat = new THREE.MeshStandardMaterial({ color: srgb(0x1e293b), metalness: 0.7, roughness: 0.32 });
    const stageBannerSub = (stageCfg && stageCfg.name) ? stageCfg.name.toUpperCase() : 'SABAH EVENING MATH RALLY';
    const bannerTex = createBannerTexture('BORNEOTREK', stageBannerSub);
    const bannerMat = new THREE.MeshBasicMaterial({
        map: bannerTex,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
    });
    const sfHalfW = sf.halfWidth || HALF_ROAD;
    const sfRoadW = sfHalfW * 2;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 14.2, 1.4), trussMat);
    pL.position.set(-sfHalfW - 1.8, 5.4, 0);
    pL.castShadow = true;
    const pR = pL.clone(); pR.position.x = sfHalfW + 1.8;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(sfRoadW + 5.2, 2.8, 1.4), trussMat);
    topBeam.position.set(0, 11.8, 0);
    const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(sfRoadW + 4.4, 2.5), bannerMat);
    bannerFront.position.set(0, 11.8, -0.88);
    bannerFront.rotation.y = Math.PI;
    bannerFront.renderOrder = 2;
    const bannerBack = new THREE.Mesh(new THREE.PlaneGeometry(sfRoadW + 4.4, 2.5), bannerMat);
    bannerBack.position.set(0, 11.8, 0.88);
    bannerBack.renderOrder = 2;
    archGroup.add(pL, pR, topBeam, bannerFront, bannerBack);
    world.add(archGroup);

    [-1, 1].forEach(side => {
        const pw = sf.pos.clone().addScaledVector(sf.right, side * (sfHalfW + 1.8));
        registerObstacle(pw.x, pw.z, 1.0, 'pillar');
    });

    // E. LITERAL 3D POTHOLE DETAILS (RECESSED RAINWATER PUDDLES + CRUMBLED ASPHALT RIM CHUNKS!)
    const puddleMat = new THREE.MeshStandardMaterial({
        color: srgb(0x0c1926),
        roughness: 0.08,
        metalness: 0.75,
        transparent: true,
        opacity: 0.88
    });
    const debrisMat = new THREE.MeshStandardMaterial({
        color: srgb(0x272a30),
        roughness: 0.92,
        flatShading: true
    });
    const debrisGeo = new THREE.DodecahedronGeometry(0.18, 0);

    potholes.forEach(ph => {
        const f = track.getFrameAt(ph.s);
        const fLeft = f.right.clone().negate();
        const basis = new THREE.Matrix4().makeBasis(fLeft, f.up, f.tangent);
        const centerBase = f.pos.clone().addScaledVector(f.right, ph.lateral);

        // Dark glossy rainwater pool resting DOWN inside the recessed hole cavity!
        const puddle = new THREE.Mesh(new THREE.CircleGeometry(ph.radius * 0.68, 16), puddleMat);
        puddle.position.copy(centerBase).addScaledVector(f.up, -ph.depth * 0.52);
        puddle.quaternion.setFromRotationMatrix(basis);
        puddle.rotateX(-Math.PI / 2);
        world.add(puddle);

        // 3D crumbled broken-asphalt rim chunks scattered around the jagged cavity lip
        for (let c = 0; c < 6; c++) {
            const ang = (c / 6) * Math.PI * 2 + ph.seed;
            const rChunk = ph.radius * (0.95 + (c % 2) * 0.14);
            const chunk = new THREE.Mesh(debrisGeo, debrisMat);
            chunk.position.copy(centerBase)
                .addScaledVector(f.right, Math.sin(ang) * rChunk)
                .addScaledVector(f.tangent, Math.cos(ang) * rChunk)
                .addScaledVector(f.up, 0.04);
            chunk.scale.set(0.8 + (c % 3) * 0.45, 0.45, 0.7 + ((c + 1) % 3) * 0.4);
            chunk.rotation.set(c, ang, c * 0.7);
            world.add(chunk);
        }
    });

    // F. VIVID HIGH-DETAIL BORNEO RAINFOREST TREES, MOSSY BOULDERS & GLOWING GUIDE POSTS
    const makeOrganicSphereGeo = (rad, detail, noiseAmp) => {
        const geo = new THREE.IcosahedronGeometry(rad, detail);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
            const n = 1 + noiseAmp * (Math.sin(vx * 1.9 + vy * 1.4) * Math.cos(vz * 1.7));
            pos.setXYZ(i, vx * n, vy * n, vz * n);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
        return geo;
    };

    const finalizeInstancedMesh = (inst, actualCount) => {
        const count = Math.max(0, actualCount | 0);
        inst.count = count;
        inst.frustumCulled = false;
        if (count === 0) {
            inst.visible = false;
            return;
        }
        inst.visible = true;
        if (inst.instanceMatrix && inst.instanceMatrix.array) {
            const arr = inst.instanceMatrix.array;
            const len = Math.min(arr.length, count * 16);
            for (let i = 0; i < len; i++) {
                if (!Number.isFinite(arr[i])) {
                    arr[i] = (i % 5 === 0) ? 1 : 0;
                }
            }
            inst.instanceMatrix.needsUpdate = true;
        }
        if (inst.instanceColor && inst.instanceColor.array) {
            const carr = inst.instanceColor.array;
            const clen = Math.min(carr.length, count * 3);
            for (let i = 0; i < clen; i++) {
                if (!Number.isFinite(carr[i])) {
                    carr[i] = 1;
                }
            }
            inst.instanceColor.needsUpdate = true;
        }
    };

    const isForestBiome = Boolean(stageCfg && stageCfg.isForestBiome);
    const treeDensity = (stageCfg && Number.isFinite(stageCfg.treeDensity)) ? stageCfg.treeDensity : 1.0;
    const baseTreeTarget = Math.max(200, Math.round(680 * treeDensity));
    const maxTreeAlloc = Math.max(baseTreeTarget, Math.round(baseTreeTarget * (isForestBiome ? 1.88 : 1.72)));
    const barkTex = createBarkTexture();
    const trunkInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.42, 0.80, 12.4, 12),
        new THREE.MeshStandardMaterial({ map: barkTex, color: srgb(0x8c5830), roughness: 0.92 }),
        maxTreeAlloc
    );
    const canopy1Inst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(4.8, 2, 0.14),
        new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.74, metalness: 0.04 }),
        maxTreeAlloc
    );
    const canopy2Inst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(3.4, 2, 0.16),
        new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.70, metalness: 0.04 }),
        maxTreeAlloc
    );
    const maxEmergentAlloc = Math.max(120, Math.ceil(maxTreeAlloc * 0.55));
    const emergentCrownInst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(6.1, 2, 0.15),
        new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.68, metalness: 0.04 }),
        maxEmergentAlloc
    );
    const treeAOInst = REALISM_LIGHT_createTreeContactAOMesh(maxTreeAlloc);
    trunkInst.castShadow = true;
    canopy1Inst.castShadow = true;
    REALISM_LIGHT_attachFoliageRimLighting(canopy1Inst.material);
    REALISM_LIGHT_attachFoliageRimLighting(canopy2Inst.material);
    REALISM_LIGHT_attachFoliageRimLighting(emergentCrownInst.material);

    const vividTreeGreens1 = [0x15803d, 0x16a34a, 0x059669, 0x166534, 0x1d8a3f];
    const vividTreeGreens2 = [0x22c55e, 0x4ade80, 0x10b981, 0x34d399, 0x65a30d];
    const emergentGreens = [0x16a34a, 0x15803d, 0x22c55e, 0x0d9488, 0x4d7c0f];

    const dummy = new THREE.Object3D();
    let tIdx = 0;
    let emIdx = 0;
    const treePassCount = isForestBiome ? 2 : 1;
    for (let pass = 0; pass < treePassCount && tIdx < baseTreeTarget; pass++) {
        for (let i = 0; i < TRACK_SAMPLES && tIdx < baseTreeTarget; i++) {
            if (!isForestBiome && i % 3 === 1) continue;
            const f = track.frames[i];
            const hw = f.halfWidth || HALF_ROAD;
            const side = ((i + pass) % 2 === 0) ? -1 : 1;
            const isRiver = f.surface.type === 'river';
            const extraDist = isRiver
                ? 24
                : (pass === 0 ? (i % 6 === 0 ? 4.4 : 7.2) : (14.5 + Math.random() * 14.0));
            const dist = hw + extraDist + Math.random() * (isRiver ? 36 : (isForestBiome ? 42 : 38));
            const sc = isForestBiome ? (0.92 + Math.random() * 1.32) : (0.85 + Math.random() * 1.15);
            const base = f.pos.clone().addScaledVector(f.right, side * dist);

            const minClear = hw + 3.6 + 0.78 * sc;
            if (minTrackDistSq(base.x, base.z) < minClear * minClear) continue;

            const slopeDrop = getVergeDropAt(dist, hw);
            const groundY = base.y + slopeDrop;

            dummy.position.set(base.x, groundY + 4.6 * sc - 1.2, base.z);
            dummy.rotation.set(0, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.06);
            dummy.scale.set(sc, sc, sc);
            dummy.updateMatrix();
            trunkInst.setMatrixAt(tIdx, dummy.matrix);

            dummy.position.set(base.x, groundY + 11.2 * sc - 1.2, base.z);
            dummy.updateMatrix();
            canopy1Inst.setMatrixAt(tIdx, dummy.matrix);
            canopy1Inst.setColorAt(tIdx, srgb(vividTreeGreens1[tIdx % vividTreeGreens1.length]));

            dummy.position.set(base.x + 1.5 * sc, groundY + 14.0 * sc - 1.2, base.z - 1.2 * sc);
            dummy.updateMatrix();
            canopy2Inst.setMatrixAt(tIdx, dummy.matrix);
            canopy2Inst.setColorAt(tIdx, srgb(vividTreeGreens2[(tIdx * 3) % vividTreeGreens2.length]));

            if (emIdx < maxEmergentAlloc && sc >= 1.05 && (tIdx % 2 === 0)) {
                dummy.position.set(base.x - 0.9 * sc, groundY + 16.9 * sc - 1.2, base.z + 0.8 * sc);
                dummy.scale.set(sc * 1.08, sc * 0.82, sc * 1.08);
                dummy.updateMatrix();
                emergentCrownInst.setMatrixAt(emIdx, dummy.matrix);
                emergentCrownInst.setColorAt(emIdx, srgb(emergentGreens[emIdx % emergentGreens.length]));
                emIdx++;
            }

            REALISM_LIGHT_setTreeAOInstance(treeAOInst, tIdx, base.x, groundY, base.z, sc);
            registerObstacle(base.x, base.z, 0.80 * sc + 0.14, 'tree');
            tIdx++;
        }
    }
    const baseTreePlacedCount = tIdx;

    // Extended ULTRA / EXTREME deep-forest & ridge-line canopy trees (visual-only beyond shoulder corridor for multiplayer parity)
    const extraTreePasses = isForestBiome ? 3 : 2;
    for (let ePass = 0; ePass < extraTreePasses && tIdx < maxTreeAlloc; ePass++) {
        for (let i = 0; i < TRACK_SAMPLES && tIdx < maxTreeAlloc; i++) {
            if (!isForestBiome && (i + ePass) % 2 !== 0) continue;
            const f = track.frames[i];
            const hw = f.halfWidth || HALF_ROAD;
            const side = ((i + ePass * 3) % 2 === 0) ? 1 : -1;
            const isRiver = f.surface.type === 'river';
            const bandBase = isRiver
                ? 28
                : (isForestBiome ? (7.4 + ePass * 11.5) : (12.0 + ePass * 14.0));
            const dist = hw + bandBase + Math.random() * (isForestBiome ? 38 : 34);
            const sc = isForestBiome ? (1.02 + Math.random() * 1.48) : (0.94 + Math.random() * 1.28);
            const jitterAlong = (Math.random() - 0.5) * 4.5;
            const base = f.pos.clone()
                .addScaledVector(f.right, side * dist)
                .addScaledVector(f.tangent, jitterAlong);

            const minClear = hw + (isForestBiome ? 6.4 : 8.2) + 0.85 * sc;
            if (minTrackDistSq(base.x, base.z) < minClear * minClear) continue;

            const groundY = base.y + getVergeDropAt(dist, hw);
            dummy.position.set(base.x, groundY + 4.6 * sc - 1.2, base.z);
            dummy.rotation.set(0, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.07);
            dummy.scale.set(sc, sc, sc);
            dummy.updateMatrix();
            trunkInst.setMatrixAt(tIdx, dummy.matrix);

            dummy.position.set(base.x, groundY + 11.2 * sc - 1.2, base.z);
            dummy.updateMatrix();
            canopy1Inst.setMatrixAt(tIdx, dummy.matrix);
            canopy1Inst.setColorAt(tIdx, srgb(vividTreeGreens1[tIdx % vividTreeGreens1.length]));

            dummy.position.set(base.x + 1.5 * sc, groundY + 14.0 * sc - 1.2, base.z - 1.2 * sc);
            dummy.updateMatrix();
            canopy2Inst.setMatrixAt(tIdx, dummy.matrix);
            canopy2Inst.setColorAt(tIdx, srgb(vividTreeGreens2[(tIdx * 3) % vividTreeGreens2.length]));

            if (emIdx < maxEmergentAlloc && (isForestBiome || ePass > 0 || tIdx % 2 === 0)) {
                dummy.position.set(base.x - 1.0 * sc, groundY + 17.1 * sc - 1.2, base.z + 0.9 * sc);
                dummy.scale.set(sc * 1.12, sc * 0.84, sc * 1.12);
                dummy.updateMatrix();
                emergentCrownInst.setMatrixAt(emIdx, dummy.matrix);
                emergentCrownInst.setColorAt(emIdx, srgb(emergentGreens[emIdx % emergentGreens.length]));
                emIdx++;
            }
            REALISM_LIGHT_setTreeAOInstance(treeAOInst, tIdx, base.x, groundY, base.z, sc);
            tIdx++;
        }
    }
    const maxTreePlacedCount = tIdx;
    const maxEmergentPlacedCount = emIdx;

    finalizeInstancedMesh(trunkInst, maxTreePlacedCount);
    finalizeInstancedMesh(canopy1Inst, maxTreePlacedCount);
    finalizeInstancedMesh(canopy2Inst, maxTreePlacedCount);
    finalizeInstancedMesh(emergentCrownInst, maxEmergentPlacedCount);
    if (treeAOInst) {
        finalizeInstancedMesh(treeAOInst, maxTreePlacedCount);
        world.add(treeAOInst);
    }
    world.add(trunkInst, canopy1Inst, canopy2Inst, emergentCrownInst);

    // F1b. TROPICAL RAINFOREST UNDERSTORY FERNS & PALM ROSETTES (SCALED UP TO EXTREME CEILING)
    const maxFernAlloc = isForestBiome
        ? 1360
        : (stageId === 'tongod_mud_trail' ? 860 : (stageId === 'kundasang_hillclimb' ? 580 : 680));
    const fernInst = new THREE.InstancedMesh(
        EXTREME_GFX_buildTropicalFernGeo(),
        new THREE.MeshStandardMaterial({
            color: srgb(0xffffff),
            roughness: 0.72,
            metalness: 0.03,
            side: THREE.DoubleSide
        }),
        maxFernAlloc
    );
    fernInst.receiveShadow = true;
    REALISM_LIGHT_attachFoliageRimLighting(fernInst.material);
    const fernPalette = [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d, 0x65a30d, 0x10b981];
    let fnIdx = 0;
    const fernPasses = isForestBiome ? 3 : 2;
    for (let fp = 0; fp < fernPasses && fnIdx < maxFernAlloc; fp++) {
        for (let i = 0; i < TRACK_SAMPLES && fnIdx < maxFernAlloc; i++) {
            const f = track.frames[i];
            if (f.surface && f.surface.type === 'river') continue;
            const hw = f.halfWidth || HALF_ROAD;
            const side = ((i + fp) % 2 === 0) ? -1 : 1;
            const dist = hw + (isForestBiome ? 2.3 : 2.8) + fp * 4.2 + Math.random() * (isForestBiome ? 13.5 : 10.5);
            const p = f.pos.clone()
                .addScaledVector(f.right, side * dist)
                .addScaledVector(f.tangent, (Math.random() - 0.5) * 3.8);
            const minClear = hw + (isForestBiome ? 2.1 : 2.5);
            if (minTrackDistSq(p.x, p.z) < minClear * minClear) continue;

            const sc = (isForestBiome ? 0.92 : 0.78) + Math.random() * 0.88;
            const fy = p.y + getVergeDropAt(dist, hw) - 0.06;
            dummy.position.set(p.x, fy, p.z);
            dummy.rotation.set((Math.random() - 0.5) * 0.16, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.16);
            dummy.scale.set(sc, sc * (0.85 + Math.random() * 0.35), sc);
            dummy.updateMatrix();
            fernInst.setMatrixAt(fnIdx, dummy.matrix);
            fernInst.setColorAt(fnIdx, srgb(fernPalette[fnIdx % fernPalette.length]));
            fnIdx++;
        }
    }
    const maxFernPlacedCount = fnIdx;
    finalizeInstancedMesh(fernInst, maxFernPlacedCount);
    world.add(fernInst);

    // High-Detail Organic Mossy Rainforest Boulders (Instanced + Solid Colliders)
    const rockDensity = (stageCfg && Number.isFinite(stageCfg.rockDensity)) ? stageCfg.rockDensity : 1.0;
    const rockCount = Math.max(0, Math.round(380 * rockDensity));
    const rockStep = rockCount > 580 ? 1 : (rockCount > 380 ? 2 : 3);
    const rockTex = createRockTexture();
    const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, color: srgb(0x94a3b8), roughness: 0.86, metalness: 0.08 });
    const rockInst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(1.72, 1, 0.18),
        rockMat,
        Math.max(1, rockCount)
    );
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;
    let rIdx = 0;
    for (let i = 0; i < TRACK_SAMPLES && rIdx < rockCount; i += rockStep) {
        const f = track.frames[i];
        const hw = f.halfWidth || HALF_ROAD;
        const side = (rIdx % 2 === 0) ? -1 : 1;
        const sx = 0.75 + Math.random() * 1.35;
        const sy = 0.65 + Math.random() * 1.05;
        const sz = 0.75 + Math.random() * 1.35;
        const colRad = 1.52 * Math.max(sx, sz);

        const dist = hw + (isForestBiome ? 3.2 : 2.0) + Math.random() * (isForestBiome ? 13.5 : 11.0);
        const p = f.pos.clone().addScaledVector(f.right, side * dist);

        const minRockClear = hw + (isForestBiome ? 2.4 : 1.1) + colRad * 0.75;
        if (minTrackDistSq(p.x, p.z) < minRockClear * minRockClear) continue;

        const rockGroundY = p.y + getVergeDropAt(dist, hw);
        dummy.position.set(p.x, rockGroundY - 0.32 * sy, p.z);
        dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        rockInst.setMatrixAt(rIdx++, dummy.matrix);

        registerObstacle(p.x, p.z, colRad, 'rock');
    }
    finalizeInstancedMesh(rockInst, rIdx);
    world.add(rockInst);

    // Extended ULTRA / EXTREME High-Subdivision Mossy Outcrop Boulders & Roadside Crushed-Shale Cobbles
    const maxExtraRockAlloc = isForestBiome ? 900 : Math.max(220, Math.round(420 * rockDensity));
    const extraRockMat = new THREE.MeshStandardMaterial({ map: rockTex, color: srgb(0xffffff), roughness: 0.85, metalness: 0.08 });
    const extraRockInst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(1.94, 2, 0.21),
        extraRockMat,
        maxExtraRockAlloc
    );
    extraRockInst.receiveShadow = true;
    const boulderTintPalette = [0x94a3b8, 0x78866b, 0x64748b, 0x849679, 0xa1a1aa];
    let erIdx = 0;
    const extraRockPasses = isForestBiome ? 2 : 1;
    for (let ep = 0; ep < extraRockPasses && erIdx < maxExtraRockAlloc; ep++) {
        for (let i = 0; i < TRACK_SAMPLES && erIdx < maxExtraRockAlloc; i++) {
            if (!isForestBiome && ep === 0 && i % 2 === 1) continue;
            const f = track.frames[i];
            const hw = f.halfWidth || HALF_ROAD;
            const side = ((i + ep) % 2 === 0) ? 1 : -1;
            const sx = 0.85 + Math.random() * 1.65;
            const sy = 0.70 + Math.random() * 1.35;
            const sz = 0.85 + Math.random() * 1.65;
            const dist = hw + (isForestBiome ? 5.6 : 6.2) + ep * 7.5 + Math.random() * (isForestBiome ? 19.0 : 16.0);
            const p = f.pos.clone()
                .addScaledVector(f.right, side * dist)
                .addScaledVector(f.tangent, (Math.random() - 0.5) * 3.2);

            const minOutcropClear = hw + (isForestBiome ? 4.8 : 5.2) + Math.max(sx, sz) * 1.35;
            if (minTrackDistSq(p.x, p.z) < minOutcropClear * minOutcropClear) continue;

            const gy = p.y + getVergeDropAt(dist, hw);
            dummy.position.set(p.x, gy - 0.38 * sy, p.z);
            dummy.rotation.set(Math.random() * 3.1, Math.random() * 3.1, Math.random() * 3.1);
            dummy.scale.set(sx, sy, sz);
            dummy.updateMatrix();
            extraRockInst.setMatrixAt(erIdx, dummy.matrix);
            extraRockInst.setColorAt(erIdx, srgb(boulderTintPalette[erIdx % boulderTintPalette.length]));
            erIdx++;
        }
    }
    const maxExtraRockPlacedCount = erIdx;
    finalizeInstancedMesh(extraRockInst, maxExtraRockPlacedCount);
    world.add(extraRockInst);

    const maxShaleCobbleAlloc = isForestBiome ? 980 : 480;
    const shaleCobbleInst = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.36, 1),
        new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.92, metalness: 0.05 }),
        maxShaleCobbleAlloc
    );
    shaleCobbleInst.receiveShadow = true;
    const shalePalette = [0x78716c, 0x9ca3af, 0x92400e, 0x6b7280, 0xa8a29e, 0x57534e];
    let scIdx = 0;
    for (let pass = 0; pass < 2 && scIdx < maxShaleCobbleAlloc; pass++) {
        for (let i = 0; i < TRACK_SAMPLES && scIdx < maxShaleCobbleAlloc; i++) {
            const f = track.frames[i];
            const st = f.surface ? f.surface.type : 'dirt';
            if (st !== 'rough_gravel' && st !== 'gravel' && st !== 'river' && !(isForestBiome && i % 2 === 0)) {
                continue;
            }
            const hw = f.halfWidth || HALF_ROAD;
            const side = ((i + pass) % 2 === 0) ? -1 : 1;
            const lat = hw + 0.85 + Math.random() * 3.9;
            const p = f.pos.clone()
                .addScaledVector(f.right, side * lat)
                .addScaledVector(f.tangent, (Math.random() - 0.5) * 3.4);
            if (minTrackDistSq(p.x, p.z) < (hw + 0.55) * (hw + 0.55)) continue;
            const gy = p.y + getVergeDropAt(lat, hw);
            const cScale = (st === 'rough_gravel' ? 0.85 : 0.65) + Math.random() * 0.95;
            dummy.position.set(p.x, gy - 0.11 * cScale, p.z);
            dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
            dummy.scale.set(cScale * 1.15, cScale * 0.58, cScale);
            dummy.updateMatrix();
            shaleCobbleInst.setMatrixAt(scIdx, dummy.matrix);
            shaleCobbleInst.setColorAt(scIdx, srgb(shalePalette[scIdx % shalePalette.length]));
            scIdx++;
        }
    }
    const maxShaleCobblePlacedCount = scIdx;
    finalizeInstancedMesh(shaleCobbleInst, maxShaleCobblePlacedCount);
    world.add(shaleCobbleInst);

    // Glowing Evening Reflective Orange Rally Guide Posts lining corners (deep base embed)
    const postStep = 8;
    const postCount = Math.floor(TRACK_SAMPLES / postStep) * 2;
    const postInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.28, 1.84, 0.28),
        new THREE.MeshStandardMaterial({ color: srgb(0xff6b00), emissive: srgb(0xf97316), emissiveIntensity: 0.9, roughness: 0.35 }),
        postCount
    );
    let pIdx = 0;
    for (let i = 4; i < TRACK_SAMPLES; i += postStep) {
        const f = track.frames[i];
        const hw = f.halfWidth || HALF_ROAD;
        [-1, 1].forEach(side => {
            if (pIdx >= postCount) return;
            const postLat = hw + 1.1;
            const p = f.pos.clone().addScaledVector(f.right, side * postLat);
            dummy.position.set(p.x, p.y + getVergeDropAt(postLat, hw) + 0.56, p.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            postInst.setMatrixAt(pIdx++, dummy.matrix);
        });
    }
    finalizeInstancedMesh(postInst, pIdx);
    world.add(postInst);

    // F2. SELECTIVE ROADSIDE SPECTATOR CROWDS, BAMBOO BARRIERS & TENTS (HIGH-ENERGY ZONES ONLY)
    const spectatorZones = [
        { uStart: 0.975, uEnd: 0.996, sides: [-1, 1], withTents: true, density: 18 },  // Start/Finish Grid Approach
        { uStart: 0.008, uEnd: 0.042, sides: [-1, 1], withTents: true, density: 26 },  // Start/Finish Straight
        { uStart: 0.222, uEnd: 0.252, sides: [-1],    withTents: true, density: 16 },  // Kiulu River Ford Bank
        { uStart: 0.395, uEnd: 0.422, sides: [1],     withTents: false, density: 14 }, // Tamparuli Hairpin #1
        { uStart: 0.435, uEnd: 0.458, sides: [-1],    withTents: false, density: 14 }, // Tamparuli Hairpin #2
        { uStart: 0.585, uEnd: 0.612, sides: [1],     withTents: true, density: 16 },  // Kundasang Village Stretch
        { uStart: 0.695, uEnd: 0.718, sides: [1],     withTents: false, density: 14 }  // Kinabalu Summit Crest
    ];

    const maxSpecs = 260;
    const maxBarriers = 160;
    const specBodyInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.24, 0.30, 1.22, 7),
        new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.04 }),
        maxSpecs
    );
    const specHeadInst = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.21, 7, 6),
        new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.02 }),
        maxSpecs
    );
    const specArmInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.11, 0.58, 0.11),
        new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 }),
        maxSpecs
    );
    const barrierPostInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.08, 0.09, 1.55, 6),
        new THREE.MeshStandardMaterial({ color: srgb(0x855e36), roughness: 0.88 }),
        maxBarriers * 2
    );
    const barrierRailInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.10, 0.14, 3.6),
        new THREE.MeshStandardMaterial({ color: srgb(0xd4a373), roughness: 0.82 }),
        maxBarriers
    );

    [specBodyInst, specHeadInst, specArmInst, barrierPostInst, barrierRailInst].forEach(inst => {
        inst.frustumCulled = false;
        inst.castShadow = false;
    });

    const outfitPalette = [0xff4d00, 0x00e5ff, 0xfacc15, 0xf43f5e, 0x22c55e, 0xf8fafc, 0xa855f7, 0xf97316];
    const skinPalette = [0xd9a077, 0xc6865c, 0x9c6644, 0xe6b89c, 0xb07d56];
    const tentColors = [0xff4d00, 0x0284c7, 0xf59e0b, 0x10b981];
    const tentPoleMat = new THREE.MeshStandardMaterial({ color: srgb(0xd4d4d8), roughness: 0.55, metalness: 0.4 });
    const tentRoofGeo = new THREE.ConeGeometry(2.8, 1.35, 4);
    const tentPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 4.0, 5);

    let spIdx = 0;
    let bpIdx = 0;
    let brIdx = 0;
    const canopyTents = [];
    const spectatorClusters = [];
    const safeClearSq = (HALF_ROAD + 5.2) * (HALF_ROAD + 5.2);

    spectatorZones.forEach((zone, zIdx) => {
        const sStart = zone.uStart * track.length;
        const sEnd = zone.uEnd * track.length;
        const span = Math.max(10, sEnd - sStart);

        zone.sides.forEach((side, sSideIdx) => {
            const clusterItems = [];
            let cxSum = 0, cySum = 0, czSum = 0;

            // Bamboo/wooden spectator barrier segments along viewing stretch
            const barrierCount = Math.max(2, Math.floor(span / 4.2));
            for (let b = 0; b < barrierCount && brIdx < maxBarriers; b++) {
                const sb = sStart + ((b + 0.5) / barrierCount) * span;
                const bf = track.getFrameAt(sb);
                const hw = bf.halfWidth || HALF_ROAD;
                const barrierLat = hw + 5.6;
                const bp = bf.pos.clone().addScaledVector(bf.right, side * barrierLat);
                const localSafeSq = (hw + 5.2) * (hw + 5.2);
                if (minTrackDistSq(bp.x, bp.z) < localSafeSq) continue;

                const by = bp.y + getVergeDropAt(barrierLat, hw);
                const yaw = Math.atan2(bf.tangent.x, bf.tangent.z);
                const bf1 = track.getFrameAt(sb - 1.5);
                const bf2 = track.getFrameAt(sb + 1.5);
                const p1 = bf1.pos.clone().addScaledVector(bf1.right, side * barrierLat);
                const p2 = bf2.pos.clone().addScaledVector(bf2.right, side * barrierLat);
                const p1y = p1.y + getVergeDropAt(barrierLat, hw);
                const p2y = p2.y + getVergeDropAt(barrierLat, hw);
                const slopePitch = -Math.atan2(p2y - p1y, 3.0);

                dummy.position.set(bp.x, by + 0.78, bp.z);
                dummy.rotation.set(slopePitch, yaw, 0, 'YXZ');
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                barrierRailInst.setMatrixAt(brIdx++, dummy.matrix);

                if (bpIdx + 1 < maxBarriers * 2) {
                    dummy.position.set(p1.x, p1y + 0.35, p1.z);
                    dummy.rotation.set(0, 0, 0);
                    dummy.updateMatrix();
                    barrierPostInst.setMatrixAt(bpIdx++, dummy.matrix);

                    dummy.position.set(p2.x, p2y + 0.35, p2.z);
                    dummy.updateMatrix();
                    barrierPostInst.setMatrixAt(bpIdx++, dummy.matrix);
                }
            }

            // Optional colorful rally canopy tents behind the crowd
            if (zone.withTents) {
                const tentFracs = [0.28, 0.72];
                tentFracs.forEach((tf, tfi) => {
                    const sf = track.getFrameAt(sStart + span * tf);
                    const hw = sf.halfWidth || HALF_ROAD;
                    const tentLat = hw + 8.9;
                    const tp = sf.pos.clone().addScaledVector(sf.right, side * tentLat);
                    if (minTrackDistSq(tp.x, tp.z) < (hw + 5.2) * (hw + 5.2)) return;
                    const ty = tp.y + getVergeDropAt(tentLat, hw);
                    const tentGrp = new THREE.Group();
                    tentGrp.position.set(tp.x, ty, tp.z);
                    tentGrp.rotation.y = Math.atan2(-side * sf.right.x, -side * sf.right.z) + Math.PI * 0.25;

                    const roof = new THREE.Mesh(
                        tentRoofGeo,
                        new THREE.MeshStandardMaterial({ color: srgb(tentColors[(zIdx + tfi + sSideIdx) % tentColors.length]), roughness: 0.72 })
                    );
                    roof.position.y = 2.95;
                    tentGrp.add(roof);

                    [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([px, pz]) => {
                        const pole = new THREE.Mesh(tentPoleGeo, tentPoleMat);
                        pole.position.set(px, 0.50, pz);
                        tentGrp.add(pole);
                    });
                    world.add(tentGrp);
                    canopyTents.push(tentGrp);
                });
            }

            // Colorful low-poly cheering spectators behind the barrier
            for (let k = 0; k < zone.density && spIdx < maxSpecs; k++) {
                const frac = (k + 0.15 + Math.random() * 0.7) / zone.density;
                const s = sStart + frac * span;
                const f = track.getFrameAt(s);
                const hw = f.halfWidth || HALF_ROAD;
                const rowOff = (k % 2 === 0 ? 6.3 : 7.3) + Math.random() * 0.8;
                const latDist = hw + rowOff;
                const spPos = f.pos.clone().addScaledVector(f.right, side * latDist);
                if (minTrackDistSq(spPos.x, spPos.z) < (hw + 5.2) * (hw + 5.2)) continue;

                const groundY = spPos.y + getVergeDropAt(latDist, hw);
                const sc = 0.88 + Math.random() * 0.24;
                const faceYaw = Math.atan2(-side * f.right.x, -side * f.right.z) + (Math.random() - 0.5) * 0.45;
                const outfitHex = outfitPalette[(spIdx * 3 + zIdx) % outfitPalette.length];
                const skinHex = skinPalette[(spIdx + k) % skinPalette.length];

                const idx = spIdx++;
                specBodyInst.setColorAt(idx, srgb(outfitHex));
                specHeadInst.setColorAt(idx, srgb(skinHex));
                specArmInst.setColorAt(idx, srgb(outfitHex));

                dummy.position.set(spPos.x, groundY + 0.44 * sc, spPos.z);
                dummy.rotation.set(0, faceYaw, 0);
                dummy.scale.set(sc, sc, sc);
                dummy.updateMatrix();
                specBodyInst.setMatrixAt(idx, dummy.matrix);

                dummy.position.set(spPos.x, groundY + 1.22 * sc, spPos.z);
                dummy.rotation.set(0, faceYaw, 0);
                dummy.scale.set(sc, sc, sc);
                dummy.updateMatrix();
                specHeadInst.setMatrixAt(idx, dummy.matrix);

                const armX = spPos.x + Math.cos(faceYaw) * 0.28 * sc;
                const armZ = spPos.z - Math.sin(faceYaw) * 0.28 * sc;
                dummy.position.set(armX, groundY + 1.05 * sc, armZ);
                dummy.rotation.set(0, faceYaw, 0.35);
                dummy.scale.set(sc, sc, sc);
                dummy.updateMatrix();
                specArmInst.setMatrixAt(idx, dummy.matrix);

                clusterItems.push({
                    idx,
                    x: spPos.x,
                    y: groundY,
                    z: spPos.z,
                    armX,
                    armZ,
                    yaw: faceYaw,
                    sc,
                    phase: Math.random() * Math.PI * 2,
                    speed: 5.5 + Math.random() * 3.5
                });
                cxSum += spPos.x;
                cySum += groundY;
                czSum += spPos.z;
            }

            if (clusterItems.length > 0) {
                spectatorClusters.push({
                    center: new THREE.Vector3(
                        cxSum / clusterItems.length,
                        cySum / clusterItems.length,
                        czSum / clusterItems.length
                    ),
                    items: clusterItems
                });
            }
        });
    });

    finalizeInstancedMesh(specBodyInst, spIdx);
    finalizeInstancedMesh(specHeadInst, spIdx);
    finalizeInstancedMesh(specArmInst, spIdx);
    finalizeInstancedMesh(barrierPostInst, bpIdx);
    finalizeInstancedMesh(barrierRailInst, brIdx);
    world.add(barrierPostInst, barrierRailInst, specBodyInst, specHeadInst, specArmInst);

    const fullSpecCount = spIdx;
    let activeSpecCount = fullSpecCount;
    let spectatorsEnabled = true;
    let spectatorAnimDistSq = 12100;

    function updateSpectators(timeSec, focusPos) {
        if (!spectatorsEnabled || spectatorAnimDistSq <= 0 || !focusPos || !Number.isFinite(timeSec) || !Number.isFinite(focusPos.x) || !Number.isFinite(focusPos.z) || spectatorClusters.length === 0) return;
        let touched = false;
        for (let c = 0; c < spectatorClusters.length; c++) {
            const cl = spectatorClusters[c];
            const dx = cl.center.x - focusPos.x;
            const dz = cl.center.z - focusPos.z;
            const distSq = dx * dx + dz * dz;
            if (distSq > spectatorAnimDistSq) continue;

            const excited = distSq < 3025 ? 1.55 : 0.75; // Intensify cheer within 55m
            const items = cl.items;
            for (let i = 0; i < items.length; i++) {
                const it = items[i];
                if (it.idx >= activeSpecCount) continue;
                const t = timeSec * it.speed * (excited > 1 ? 1.25 : 0.9) + it.phase;
                const hop = Math.max(0, Math.sin(t)) * 0.17 * excited;
                const wave = 0.25 + Math.sin(t * 1.7) * 0.55 * excited;

                dummy.position.set(it.x, it.y + 0.44 * it.sc + hop, it.z);
                dummy.rotation.set(0, it.yaw, Math.sin(t * 0.5) * 0.05);
                dummy.scale.set(it.sc, it.sc, it.sc);
                dummy.updateMatrix();
                specBodyInst.setMatrixAt(it.idx, dummy.matrix);

                dummy.position.set(it.x, it.y + 1.22 * it.sc + hop * 1.05, it.z);
                dummy.rotation.set(0, it.yaw, 0);
                dummy.updateMatrix();
                specHeadInst.setMatrixAt(it.idx, dummy.matrix);

                dummy.position.set(it.armX, it.y + 1.08 * it.sc + hop + Math.max(0, Math.sin(t * 1.7)) * 0.14, it.armZ);
                dummy.rotation.set(0, it.yaw, wave);
                dummy.updateMatrix();
                specArmInst.setMatrixAt(it.idx, dummy.matrix);
            }
            touched = true;
        }
        if (touched) {
            specBodyInst.instanceMatrix.needsUpdate = true;
            specHeadInst.instanceMatrix.needsUpdate = true;
            specArmInst.instanceMatrix.needsUpdate = true;
        }
    }

    // G. BONUS FLOATING REPAIR GEARS, NITRO CANISTERS & COLLECTIBLE FUEL BOTTLES
    const nitroPickups = [];
    const bottleGeo = new THREE.OctahedronGeometry(0.95, 0);
    const nitroMat = new THREE.MeshStandardMaterial({ color: srgb(0x06b6d4), emissive: srgb(0x06b6d4), emissiveIntensity: 0.75, roughness: 0.18 });

    const nitroCount = 30;
    for (let i = 0; i < nitroCount; i++) {
        const s = ((i + 0.4) / nitroCount) * track.length;
        const isRepair = (i % 4 === 0);
        const f = track.getFrameAt(s);
        const lateral = ((i % 3) - 1) * Math.min(6.5, Math.max(2.6, (f.halfWidth || HALF_ROAD) - 2.6));
        const leftAxis = f.right.clone().negate();
        const basis = new THREE.Matrix4().makeBasis(leftAxis, f.up, f.tangent);

        const anchor = new THREE.Group();
        anchor.position.copy(f.pos).addScaledVector(f.right, lateral);
        anchor.quaternion.setFromRotationMatrix(basis);
        world.add(anchor);

        const mesh = isRepair ? createRepairGearMesh() : new THREE.Mesh(bottleGeo, nitroMat);
        if (!isRepair) mesh.scale.set(0.8, 1.35, 0.8);
        mesh.position.set(0, 1.5, 0);
        anchor.add(mesh);

        nitroPickups.push({
            s,
            lateral,
            isRepair,
            mesh,
            basePos: new THREE.Vector3(0, 1.5, 0),
            up: new THREE.Vector3(0, 1, 0),
            worldPos: f.pos.clone().addScaledVector(f.right, lateral).addScaledVector(f.up, 1.5),
            cooldown: 0
        });
    }

    // Dedicated 3D Red/Yellow Fuel Bottles (Jerrycans) placed along the BorneoTrek circuit
    const fuelPickups = [];
    const fuelCount = 26;
    for (let i = 0; i < fuelCount; i++) {
        const s = ((i + 0.75) / fuelCount) * track.length;
        const f = track.getFrameAt(s);
        const lateral = (((i + 1) % 3) - 1) * Math.min(6.8, Math.max(2.6, (f.halfWidth || HALF_ROAD) - 2.6));
        const leftAxis = f.right.clone().negate();
        const basis = new THREE.Matrix4().makeBasis(leftAxis, f.up, f.tangent);

        const anchor = new THREE.Group();
        anchor.position.copy(f.pos).addScaledVector(f.right, lateral);
        anchor.quaternion.setFromRotationMatrix(basis);
        world.add(anchor);

        const mesh = createFuelBottleMesh();
        mesh.position.set(0, 1.45, 0);
        anchor.add(mesh);

        fuelPickups.push({
            s,
            lateral,
            mesh,
            basePos: new THREE.Vector3(0, 1.45, 0),
            up: new THREE.Vector3(0, 1, 0),
            worldPos: f.pos.clone().addScaledVector(f.right, lateral).addScaledVector(f.up, 1.45),
            cooldown: 0
        });
    }

    const defaultSkyVisible = skyDome.visible;
    const allWorldDiffuseTextures = [
        grassTex,
        vergeTex,
        seamTex,
        barkTex,
        rockTex,
        riverWaterTex,
        bannerTex,
        surfMaterials.asphalt.map,
        surfMaterials.dirt.map,
        surfMaterials.gravel.map,
        surfMaterials.rough_gravel.map,
        surfMaterials.river.map
    ].filter(Boolean);

    // Attach Pass 1 split-tone ACES color grade to world PBR materials
    [
        valleyFloor.material,
        surfMaterials.asphalt,
        surfMaterials.dirt,
        surfMaterials.gravel,
        surfMaterials.rough_gravel,
        surfMaterials.river,
        grassVergeMat,
        embankmentMat,
        mountainApronMat,
        trunkInst.material,
        canopy1Inst.material,
        canopy2Inst.material,
        emergentCrownInst.material,
        fernInst.material,
        rockMat,
        extraRockMat,
        shaleCobbleInst.material,
        riverWaterMat,
        puddleMat
    ].forEach(mat => {
        if (mat) REALISM_PBR_attachColorGrade(mat);
    });

    function applyGraphicsSettings(settings = {}, ctx = {}) {
        const quality = EXTREME_GFX_normalizeQuality(settings.quality, 'medium');
        const prof = EXTREME_GFX_getProfile(quality);
        const shadowsRequested = settings.shadows !== undefined ? Boolean(settings.shadows) : (quality !== 'low');
        const showFps = Boolean(settings.showFps);

        const renderer = ctx.renderer || null;
        const camera = ctx.camera || null;
        const targetScene = ctx.scene || scene || null;
        const sunLight = ctx.sunLight || null;
        const isTouch = Boolean(ctx.isTouch);
        const caps = EXTREME_GFX_probeCapabilities(renderer, isTouch);

        const dprCap = EXTREME_GFX_computeSafeDpr(
            quality,
            ctx.viewportWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280),
            ctx.viewportHeight || (typeof window !== 'undefined' ? window.innerHeight : 720),
            renderer,
            isTouch
        );
        const far = prof.drawDistance;
        const fogDensity = weatherFogDensity * prof.fogMult;
        const shadowSize = EXTREME_GFX_resolveSafeShadowSize(prof.shadowMapSize, caps, isTouch);
        const shadowType = prof.softShadows && !isTouch
            ? ((typeof THREE !== 'undefined' && THREE.PCFSoftShadowMap !== undefined) ? THREE.PCFSoftShadowMap : 2)
            : ((typeof THREE !== 'undefined' && THREE.PCFShadowMap !== undefined) ? THREE.PCFShadowMap : 1);

        // 1. Biome foliage, emergent 3rd canopy, tropical ferns, boulders & shale cobble density scaling
        const desiredTrees = Math.min(
            maxTreePlacedCount,
            Math.max(0, Math.round(baseTreePlacedCount * prof.treeRatio))
        );
        trunkInst.count = desiredTrees;
        canopy1Inst.count = desiredTrees;
        trunkInst.visible = desiredTrees > 0;
        canopy1Inst.visible = desiredTrees > 0;
        if (treeAOInst) {
            treeAOInst.count = desiredTrees;
            treeAOInst.visible = Boolean(prof.contactAOEnabled && desiredTrees > 0);
        }

        canopy2Inst.count = prof.canopyTier2 ? desiredTrees : 0;
        canopy2Inst.visible = Boolean(prof.canopyTier2 && desiredTrees > 0);

        const desiredEmergent = Math.min(maxEmergentPlacedCount, Math.round(maxEmergentPlacedCount * prof.emergentCanopyRatio));
        emergentCrownInst.count = desiredEmergent;
        emergentCrownInst.visible = desiredEmergent > 0;

        const desiredFerns = Math.min(maxFernPlacedCount, Math.round(maxFernPlacedCount * prof.understoryFernRatio));
        fernInst.count = desiredFerns;
        fernInst.visible = desiredFerns > 0;

        const desiredExtraRocks = Math.min(maxExtraRockPlacedCount, Math.round(maxExtraRockPlacedCount * prof.extraBoulderRatio));
        extraRockInst.count = desiredExtraRocks;
        extraRockInst.visible = desiredExtraRocks > 0;

        const desiredCobbles = Math.min(maxShaleCobblePlacedCount, Math.round(maxShaleCobblePlacedCount * prof.gravelCobbleRatio));
        shaleCobbleInst.count = desiredCobbles;
        shaleCobbleInst.visible = desiredCobbles > 0;

        // 2. Spectators & LOD animation range
        const specCount = Math.min(fullSpecCount, Math.round(fullSpecCount * prof.spectatorRatio));
        spectatorsEnabled = specCount > 0;
        activeSpecCount = specCount;
        spectatorAnimDistSq = prof.spectatorAnimRangeM * prof.spectatorAnimRangeM;
        specBodyInst.count = specCount;
        specHeadInst.count = specCount;
        specArmInst.count = specCount;
        const specVis = specCount > 0;
        specBodyInst.visible = specVis;
        specHeadInst.visible = specVis;
        specArmInst.visible = specVis;

        for (let i = 0; i < canopyTents.length; i++) {
            canopyTents[i].visible = Boolean(prof.tentsVisible);
        }

        // 3. Pass 1 Procedural Sobel normal + roughness PBR maps & wet-road reflections + anisotropy
        const targetAniso = Math.max(1, Math.min(prof.anisotropy, caps.maxAnisotropy));
        for (let i = 0; i < allWorldDiffuseTextures.length; i++) {
            const tx = allWorldDiffuseTextures[i];
            if (tx && tx.anisotropy !== targetAniso) {
                tx.anisotropy = targetAniso;
                tx.needsUpdate = true;
            }
        }

        const canUsePbr = Boolean(caps.canUsePbrNormalRoughness !== false && prof.pbrNormalRoughnessEnabled);
        const wetMode = (weatherCfg.id === 'tropical_rain') ? (prof.wetReflectionsMode || 'off') : 'off';
        const effectiveWetMode = (wetMode === 'planar' && caps.canUsePlanarReflections === false) ? 'ibl' : wetMode;
        const pbrOpts = {
            weatherId: weatherCfg.id,
            quality,
            normalStrength: prof.pbrNormalStrength || 1.0,
            anisotropy: targetAniso,
            wetReflectionsMode: effectiveWetMode,
            wetReflectIntensity: prof.wetReflectIntensity || 0.0,
            planarReflector: ctx.planarReflector || null,
            canUsePbr
        };
        REALISM_PBR_applyRoadSurfacePbr(surfMaterials.asphalt,      'asphalt',      pbrOpts);
        REALISM_PBR_applyRoadSurfacePbr(surfMaterials.dirt,         'dirt',         pbrOpts);
        REALISM_PBR_applyRoadSurfacePbr(surfMaterials.gravel,       'gravel',       pbrOpts);
        REALISM_PBR_applyRoadSurfacePbr(surfMaterials.rough_gravel, 'rough_gravel', pbrOpts);
        REALISM_PBR_applyRoadSurfacePbr(rockMat,                    'rock',         { ...pbrOpts, wetReflectionsMode: 'off', planarReflector: null });
        REALISM_PBR_applyRoadSurfacePbr(extraRockMat,               'rock',         { ...pbrOpts, wetReflectionsMode: 'off', planarReflector: null });

        if (ctx.planarReflector && typeof ctx.planarReflector.attachToRoadMaterial === 'function') {
            ctx.planarReflector.attachToRoadMaterial(surfMaterials.asphalt);
            ctx.planarReflector.attachToRoadMaterial(surfMaterials.dirt);
            ctx.planarReflector.attachToRoadMaterial(surfMaterials.gravel);
            ctx.planarReflector.attachToRoadMaterial(surfMaterials.rough_gravel);
        }

        skyDome.visible = defaultSkyVisible;

        if (renderer) {
            if (typeof renderer.setPixelRatio === 'function') {
                renderer.setPixelRatio(dprCap);
            }
            if (!ctx.skipToneExposure) {
                renderer.toneMappingExposure = 1.14 + (prof.exposureOffset || 0);
            }
        }

        if (camera) {
            if (camera.far !== far) {
                camera.far = far;
                if (typeof camera.updateProjectionMatrix === 'function') {
                    camera.updateProjectionMatrix();
                }
            }
        }

        applyWeatherToLights(targetScene, ctx);

        if (targetScene) {
            if (targetScene.fog) {
                if (weatherCfg && weatherCfg.fogColor !== undefined && targetScene.fog.color) {
                    targetScene.fog.color.copy(srgb(weatherCfg.fogColor));
                }
                if (typeof targetScene.fog.density === 'number') {
                    targetScene.fog.density = fogDensity;
                    if (targetScene.fog.color) {
                        targetScene.background = targetScene.fog.color;
                    }
                }
            }
        }

        const shadowsEffective = shadowsRequested;
        const prevShadowEnabled = renderer && renderer.shadowMap ? Boolean(renderer.shadowMap.enabled) : null;
        const prevShadowType = renderer && renderer.shadowMap ? renderer.shadowMap.type : null;

        if (renderer && renderer.shadowMap) {
            renderer.shadowMap.enabled = shadowsEffective;
            if (shadowsEffective) {
                renderer.shadowMap.type = shadowType;
            }
            renderer.shadowMap.needsUpdate = true;
        }

        if (sunLight) {
            sunLight.castShadow = shadowsEffective;
            if (shadowsEffective && sunLight.shadow) {
                if (sunLight.shadow.camera) {
                    const sc = sunLight.shadow.camera;
                    const shHalf = prof.shadowFrustumHalf;
                    const frustumChanged = sc.left !== -shHalf || sc.right !== shHalf || sc.far !== prof.shadowFar;
                    sc.left = -shHalf;
                    sc.right = shHalf;
                    sc.top = shHalf;
                    sc.bottom = -shHalf;
                    sc.far = prof.shadowFar;
                    if (frustumChanged && typeof sc.updateProjectionMatrix === 'function') {
                        sc.updateProjectionMatrix();
                    }
                }
                sunLight.shadow.bias = prof.shadowBias;
                if (sunLight.shadow.normalBias !== undefined) {
                    const actualTexel = (2 * prof.shadowFrustumHalf) / Math.max(256, shadowSize);
                    sunLight.shadow.normalBias = Math.max(prof.shadowNormalBias, Math.min(0.14, actualTexel * 0.48));
                }
                if (sunLight.shadow.mapSize) {
                    const sizeChanged = sunLight.shadow.mapSize.width !== shadowSize || sunLight.shadow.mapSize.height !== shadowSize;
                    if (sizeChanged) {
                        sunLight.shadow.mapSize.width = shadowSize;
                        sunLight.shadow.mapSize.height = shadowSize;
                        if (sunLight.shadow.map) {
                            if (typeof sunLight.shadow.map.dispose === 'function') {
                                sunLight.shadow.map.dispose();
                            }
                            sunLight.shadow.map = null;
                        }
                    }
                }
                sunLight.shadow.needsUpdate = true;
            }
        }

        const isUltraOrExtreme = quality === 'ultra' || quality === 'extreme';
        const isExtreme = quality === 'extreme';
        trunkInst.castShadow = shadowsEffective;
        canopy1Inst.castShadow = shadowsEffective;
        rockInst.castShadow = shadowsEffective;
        canopy2Inst.castShadow = Boolean(shadowsEffective && isUltraOrExtreme);
        emergentCrownInst.castShadow = Boolean(shadowsEffective && isUltraOrExtreme);
        extraRockInst.castShadow = Boolean(shadowsEffective && isUltraOrExtreme);
        postInst.castShadow = Boolean(shadowsEffective && isUltraOrExtreme);
        fernInst.castShadow = Boolean(shadowsEffective && isExtreme);
        specBodyInst.castShadow = Boolean(shadowsEffective && isExtreme);

        const shadowStateToggled = prevShadowEnabled !== null && (
            prevShadowEnabled !== shadowsEffective || (shadowsEffective && prevShadowType !== shadowType)
        );
        if (shadowStateToggled) {
            const matRoot = targetScene || world;
            if (matRoot && typeof matRoot.traverse === 'function') {
                const seenMats = new Set();
                matRoot.traverse(obj => {
                    if (!obj || !obj.material) return;
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    for (let i = 0; i < mats.length; i++) {
                        const m = mats[i];
                        if (m && !seenMats.has(m)) {
                            seenMats.add(m);
                            m.needsUpdate = true;
                        }
                    }
                });
            }
        }

        return { quality, dprCap, shadowSize, shadowsEffective, showFps, capabilities: caps };
    }

    let disposed = false;
    function dispose() {
        if (disposed) return;
        disposed = true;
        const disposedGeos = new Set();
        const disposedMats = new Set();
        const disposedTexs = new Set();
        const texKeys = ['map', 'emissiveMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'aoMap'];

        world.traverse(obj => {
            if (obj.geometry && !disposedGeos.has(obj.geometry)) {
                disposedGeos.add(obj.geometry);
                if (typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
            }
            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (let i = 0; i < mats.length; i++) {
                    const m = mats[i];
                    if (!m || disposedMats.has(m)) continue;
                    disposedMats.add(m);
                    for (let k = 0; k < texKeys.length; k++) {
                        const t = m[texKeys[k]];
                        if (t && !(t.userData && t.userData.shared) && !disposedTexs.has(t)) {
                            disposedTexs.add(t);
                            if (typeof t.dispose === 'function') t.dispose();
                        }
                    }
                    if (typeof m.dispose === 'function') m.dispose();
                }
            }
        });

        if (world.parent) {
            world.parent.remove(world);
        } else if (scene && typeof scene.remove === 'function') {
            scene.remove(world);
        }
    }

    return {
        potholes,
        samplePotholeDepth,
        nitroPickups,
        fuelPickups,
        riverWaterTex,
        obstacles,
        obstacleGrid,
        obstacleCellSize,
        weatherId: weatherCfg.id,
        stageId,
        roadSurfaceMeshes,
        updateSpectators,
        applyGraphicsSettings,
        dispose
    };
}

/* =====================================================================
   7. DYNAMIC QUESTION ANSWER GATE SYSTEM (SEALED EXTERIOR WINGS!)
   ===================================================================== */
export class MathGateSystem {
    constructor(scene, track, hooks = {}) {
        this.hooks = hooks;
        this.scene = scene;
        this.track = track;
        this.gatePackId = 'math_junior';
        this.active = false;
        this.cooldown = 2.0;

        this.prompt = '';
        this.answer = 10;
        this.options = [10, 11, 9];
        this.explanation = '';
        this.isTextPack = false;
        this.spawnDistance = 0;
        this.gateDistance = 0;
        this.resolved = false;
        this.pillarObstacles = [];

        // Build Reusable 3D Rally Math Gate Structure (Left, Center, Right Lanes + Impassable Wing Barriers)
        this.group = new THREE.Group();
        this.group.visible = false;
        scene.add(this.group);

        const pillarMat = new THREE.MeshStandardMaterial({ color: srgb(0x1e293b), metalness: 0.65, roughness: 0.32 });
        const beamMat = new THREE.MeshStandardMaterial({ color: srgb(0x0f172a), metalness: 0.7, roughness: 0.28 });
        const chevronTex = createChevronBarrierTexture();
        chevronTex.repeat.set(2.5, 1);
        const wingBarrierMat = new THREE.MeshStandardMaterial({
            map: chevronTex,
            emissive: srgb(0xea580c),
            emissiveIntensity: 0.32,
            roughness: 0.4
        });
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

        // Outer & divider pillars separating the 3 answer lanes (extended -1.6m into ground with plinths)
        const pillarXs = [-HALF_ROAD - 0.8, -ROAD_WIDTH / 6, ROAD_WIDTH / 6, HALF_ROAD + 0.8];
        pillarXs.forEach((px, idx) => {
            const isOuter = (idx === 0 || idx === 3);
            const pW = isOuter ? 1.1 : 0.45;
            const p = new THREE.Mesh(
                new THREE.BoxGeometry(pW, 11.2, pW),
                pillarMat
            );
            p.position.set(px, 4.0, 0);
            p.castShadow = true;
            this.group.add(p);

            const plinth = new THREE.Mesh(
                new THREE.BoxGeometry(isOuter ? 1.55 : 0.78, 1.8, isOuter ? 1.55 : 0.78),
                beamMat
            );
            plinth.position.set(px, -0.75, 0);
            this.group.add(plinth);
        });

        // SOLID EXTERIOR CHEVRON BARRIER WINGS extending across the ENTIRE verge (+-12.8m to +-21.8m)
        // Sloped to shoulder with vertical steel stanchions embedded to -3.6m so wings never float!
        [-1, 1].forEach(side => {
            const wingLen = 9.0;
            const wingX = side * (HALF_ROAD + 0.8 + wingLen * 0.5);
            const wing = new THREE.Mesh(new THREE.BoxGeometry(wingLen, 2.35, 0.95), wingBarrierMat);
            wing.position.set(wingX, 0.62, -0.9);
            wing.rotation.set(0, side * -0.18, side * -0.11, 'YXZ');
            wing.castShadow = true;
            this.group.add(wing);

            // Top glowing amber warning strip along exterior barrier
            const strip = new THREE.Mesh(new THREE.BoxGeometry(wingLen, 0.22, 1.02), beaconMat);
            strip.position.set(wingX, 1.86, -0.9);
            strip.rotation.set(0, side * -0.18, side * -0.11, 'YXZ');
            this.group.add(strip);

            // 3 deep foundation stanchions anchoring wing into embankment
            [-3.2, 0, 3.2].forEach(localX => {
                const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.52), beamMat);
                const cosY = Math.cos(side * -0.18);
                const sinY = Math.sin(side * -0.18);
                stanchion.position.set(wingX + localX * cosY, -1.4, -0.9 - localX * sinY);
                this.group.add(stanchion);
            });
        });

        // Overhead steel truss bar
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 3.2, 1.0, 1.0), beamMat);
        topBar.position.set(0, 9.4, 0);
        this.group.add(topBar);

        // 3 Huge Crisp Neon-Backlit Number Signboards + Translucent Lane Hologram Curtains
        const laneCenters = [-ROAD_WIDTH / 3, 0, ROAD_WIDTH / 3];
        this.laneCenters = laneCenters;
        this.signMeshes = [];
        this.curtainMats = [];
        this.stripMeshes = [];

        laneCenters.forEach(lx => {
            const signMat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                toneMapped: false,
                polygonOffset: true,
                polygonOffsetFactor: -4,
                polygonOffsetUnits: -4
            });
            const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.2), signMat);
            sign.position.set(lx, 6.65, -0.58);
            sign.rotation.y = Math.PI;
            sign.renderOrder = 2;
            this.group.add(sign);

            const back = new THREE.Mesh(
                new THREE.BoxGeometry(5.84, 4.44, 0.28),
                new THREE.MeshStandardMaterial({ color: srgb(0x1e293b), roughness: 0.4 })
            );
            back.position.set(lx, 6.65, -0.22);
            back.castShadow = false;
            back.receiveShadow = false;
            this.group.add(back);

            const curtMat = new THREE.MeshBasicMaterial({
                color: 0xfbbf24,
                transparent: true,
                opacity: 0.16,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const curtain = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH / 3 - 0.6, 4.2), curtMat);
            curtain.position.set(lx, 2.1, 0);
            this.group.add(curtain);

            const stripMat = new THREE.MeshBasicMaterial({
                color: 0xfbbf24,
                transparent: true,
                opacity: 0.22,
                side: THREE.DoubleSide,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -2,
                polygonOffsetUnits: -2
            });
            const stripGeo = new THREE.PlaneGeometry(ROAD_WIDTH / 3 - 1.2, 6.0, 1, 3);
            const strip = new THREE.Mesh(stripGeo, stripMat);
            strip.rotation.x = -Math.PI / 2;
            strip.position.set(lx, 0.16, -3.0);
            this.group.add(strip);

            this.signMeshes.push(sign);
            this.curtainMats.push(curtMat);
            this.stripMeshes.push(strip);
        });
    }

    setTrack(track) {
        this.track = track;
        this.reset();
    }

    setGatePack(packId) {
        this.gatePackId = normalizeGatePackId(packId);
    }

    reset() {
        this.active = false;
        this.resolved = false;
        this.cooldown = 2.0;
        this.group.visible = false;
        this.pillarObstacles = [];
        ui.hideMathPopup();
    }

    spawnNext(player, totalRaceDist) {
        if (totalRaceDist - player.totalDistance < 145) return;

        const q = generateGateQuestion(this.gatePackId);
        if (!q) {
            this.reset();
            return;
        }

        this.prompt = q.prompt;
        this.answer = q.answer;
        this.options = Array.isArray(q.options) ? q.options.slice(0, 3) : [];
        this.explanation = q.explanation || '';
        this.isTextPack = Boolean(q.isTextPack);

        let leadDist = THREE.MathUtils.clamp(Math.max(player.speed, 28) * 3.8, 105, 220);
        if (this.isTextPack) {
            leadDist *= 1.25;
        }
        this.spawnDistance = player.totalDistance;
        const baseCandidateDist = player.totalDistance + leadDist;
        if (totalRaceDist - baseCandidateDist < 48) return;

        // Pick a nearby gate position with the smoothest vertical slope transition (avoiding extreme crests/valleys)
        let bestDist = baseCandidateDist;
        let bestCurvScore = Infinity;
        const candOffsets = [0, 10, -10, 18, -14];
        for (let ci = 0; ci < candOffsets.length; ci++) {
            const testDist = baseCandidateDist + candOffsets[ci];
            if (testDist <= player.totalDistance + 85 || totalRaceDist - testDist < 48) continue;
            const fA = this.track.getFrameAt(testDist + 8);
            const fB = this.track.getFrameAt(testDist - 8);
            const fC = this.track.getFrameAt(testDist);
            const riverPen = (fC.surface && fC.surface.type === 'river') ? 0.5 : 0;
            const score = Math.abs(fA.tangent.y - fB.tangent.y) + riverPen;
            if (score < bestCurvScore) {
                bestCurvScore = score;
                bestDist = testDist;
            }
        }
        this.gateDistance = bestDist;

        const f = this.track.getFrameAt(this.gateDistance);
        const localHalf = this.track.getHalfWidthAt ? this.track.getHalfWidthAt(this.gateDistance) : (f.halfWidth || HALF_ROAD);
        const widthRatio = localHalf / HALF_ROAD;
        this.activeHalfWidth = localHalf;

        const leftAxis = f.right.clone().negate();
        const basis = new THREE.Matrix4().makeBasis(leftAxis, f.up, f.tangent);
        this.group.position.copy(f.pos);
        this.group.quaternion.setFromRotationMatrix(basis);
        this.group.scale.set(widthRatio, 1, 1);
        this.group.updateMatrixWorld(true);

        // Conform the 3 road-approach strips directly to the curved spline surface
        const invGroupMat = new THREE.Matrix4().copy(this.group.matrixWorld).invert();
        const halfStripW = ((localHalf * 2) / 3 - 1.2 * widthRatio) * 0.5;
        for (let sIdx = 0; sIdx < this.stripMeshes.length; sIdx++) {
            const stripMesh = this.stripMeshes[sIdx];
            const lx = this.laneCenters[sIdx] * widthRatio;
            const posAttr = stripMesh.geometry.attributes.position;
            stripMesh.position.set(0, 0, 0);
            stripMesh.rotation.set(0, 0, 0);
            for (let row = 0; row <= 3; row++) {
                const zOff = -row * 2.0;
                for (let col = 0; col <= 1; col++) {
                    const latOff = lx + (col === 0 ? -halfStripW : halfStripW);
                    const wp = this.track.toWorld(this.gateDistance + zOff, latOff, 0.16);
                    wp.applyMatrix4(invGroupMat);
                    posAttr.setXYZ(row * 2 + col, wp.x, wp.y, wp.z);
                }
            }
            posAttr.needsUpdate = true;
            stripMesh.geometry.computeVertexNormals();
        }

        // Solid pillar & sealed exterior barrier wing colliders across the entire shoulder!
        const localW = localHalf * 2;
        const colSpecs = [
            { lat: -localW / 6, rad: 0.28, type: 'divider' },
            { lat:  localW / 6, rad: 0.28, type: 'divider' }
        ];
        [-1, 1].forEach(side => {
            colSpecs.push({ lat: side * (localHalf + 0.8 * widthRatio), rad: 0.82, type: 'pillar' });
            for (let w = 2.0; w <= 9.0; w += 1.4) {
                colSpecs.push({ lat: side * (localHalf + w * widthRatio), rad: 0.95, type: 'barrier', backOff: -w * 0.16 });
            }
        });
        this.pillarObstacles = colSpecs.map(p => {
            const wp = f.pos.clone()
                .addScaledVector(f.right, p.lat)
                .addScaledVector(f.tangent, p.backOff || 0);
            return { x: wp.x, z: wp.z, radius: p.rad, type: p.type };
        });

        const laneColors = ['#06b6d4', '#f59e0b', '#c026d3'];
        const visualIndexForLane = [2, 1, 0];
        for (let lane = 0; lane < 3; lane++) {
            const vIdx = visualIndexForLane[lane];
            const sign = this.signMeshes[vIdx];
            if (sign.material.map) sign.material.map.dispose();
            sign.material.map = createMathSignTexture(this.options[lane], '#090d24', laneColors[lane]);
            sign.material.needsUpdate = true;

            this.curtainMats[vIdx].color.copy(srgb(laneColors[lane]));
            this.curtainMats[vIdx].opacity = 0.22;
            if (this.stripMeshes[vIdx] && this.stripMeshes[vIdx].material) {
                this.stripMeshes[vIdx].material.color.copy(srgb(laneColors[lane]));
                this.stripMeshes[vIdx].material.opacity = 0.22;
            }
        }

        this.group.visible = true;
        this.active = true;
        this.resolved = false;

        ui.showMathPopup(q.prompt, this.options);
    }

    update(dt, player, particles, totalRaceDist) {
        if (!this.active) {
            this.cooldown -= dt;
            if (this.cooldown <= 0 && player.speed > 15 && !player.finished) {
                this.spawnNext(player, totalRaceDist);
            }
            return;
        }

        const distRemaining = this.gateDistance - player.totalDistance;
        const totalSpan = Math.max(1, this.gateDistance - this.spawnDistance);
        const progressRatio = THREE.MathUtils.clamp(distRemaining / totalSpan, 0, 1);

        if (!this.resolved) {
            ui.updateMathApproachBar(progressRatio);

            // Check when player crosses the gate plane!
            if (distRemaining <= 1.2) {
                this.resolved = true;
                ui.hideMathPopup();

                const laneHalfSpan = (this.activeHalfWidth || HALF_ROAD) / 3;
                let chosenLane = 1;
                if (player.lateral < -laneHalfSpan) chosenLane = 0;
                else if (player.lateral > laneHalfSpan) chosenLane = 2;

                const chosenVal = this.options[chosenLane];
                const isCorrect = (chosenVal === this.answer) || (String(chosenVal) === String(this.answer));
                const visualIndexForLane = [2, 1, 0];
                const hitVisIdx = visualIndexForLane[chosenLane];
                const carPos = this.track.toWorld(player.s, player.lateral, player.y + 1.4);
                const trackLen = (this.track && Number.isFinite(this.track.length) && this.track.length > 0)
                    ? this.track.length
                    : 5500;
                const wrappedS = ((this.gateDistance % trackLen) + trackLen) % trackLen;

                if (!Array.isArray(player.gateHistory)) {
                    player.gateHistory = [];
                }
                player.gateHistory.push({
                    prompt: this.prompt,
                    chosen: chosenVal,
                    answer: this.answer,
                    correct: isCorrect,
                    explanation: this.explanation || '',
                    s: wrappedS,
                    gateDistance: this.gateDistance
                });

                if (isCorrect) {
                    // CORRECT ANSWER -> STREAK-SCALED NITRO OR 3X+ SHOCKWAVE OVERDRIVE!
                    player.mathCorrect++;
                    player.mathStreak++;
                    player.gateStreak = player.mathStreak;
                    if (player.mathStreak > player.bestStreak) player.bestStreak = player.mathStreak;
                    const totalGates = player.mathCorrect + player.mathWrong;
                    player.perfectGates = totalGates > 0 && player.mathCorrect === totalGates;

                    if (player.gateStreak >= STREAK_OVERDRIVE_THRESHOLD) {
                        player.triggerStreakShockwave(STREAK_OVERDRIVE_DURATION_S);
                        this.curtainMats[hitVisIdx].color.copy(srgb(0xd946ef));
                        this.curtainMats[hitVisIdx].opacity = 0.62;

                        particles.burst(carPos, 0xd946ef, 24);
                        particles.burst(carPos, 0xf59e0b, 18);
                        particles.burst(carPos, 0x22c55e, 12);
                        if (typeof audio.playStreakShockwave === 'function') {
                            audio.playStreakShockwave(player.gateStreak);
                        } else {
                            audio.playMathCorrect();
                        }
                        ui.triggerImpactFlash('rgba(217, 70, 239, 0.36)');
                        this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.55);
                        ui.showEventBanner(
                            `SHOCKWAVE ${player.gateStreak}X! ${this.prompt} -> ${this.answer} · OVERDRIVE`,
                            'text-amber-300',
                            'border-fuchsia-400'
                        );
                    } else {
                        player.nitro = Math.min(100, player.nitro + STREAK_STANDARD_NITRO_GAIN);
                        if (player.shockwaveTimer <= 0) {
                            player.nitroState = 1;
                        }

                        this.curtainMats[hitVisIdx].color.copy(srgb(0x22c55e));
                        this.curtainMats[hitVisIdx].opacity = 0.58;

                        particles.burst(carPos, 0x22c55e, 24);
                        particles.burst(carPos, 0x38bdf8, 16);
                        audio.playMathCorrect();
                        ui.triggerImpactFlash('rgba(16, 185, 129, 0.38)');
                        this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.35);

                        ui.showEventBanner(
                            `CORRECT! ${this.prompt} -> ${this.answer} · ${player.gateStreak}X NITRO BOOST`,
                            'text-emerald-300',
                            'border-emerald-400'
                        );
                    }
                } else {
                    // WRONG ANSWER -> RESET STREAK & 10% SPEED CLAMP + STALL RECOVERY WINDOW (0 HP DAMAGE!)
                    player.mathWrong++;
                    if (typeof player.applyWrongGatePenalty === 'function') {
                        player.applyWrongGatePenalty(GATE_WRONG_STALL_DURATION_S);
                    } else {
                        player.mathStreak = 0;
                        player.gateStreak = 0;
                        player.perfectGates = false;
                        player.shockwaveTimer = 0;
                        player.speed = Math.max(0, (Number(player.speed) || 0) * GATE_WRONG_SPEED_MULT);
                        player.nitroState = 0;
                    }

                    this.curtainMats[hitVisIdx].color.copy(srgb(0xef4444));
                    this.curtainMats[hitVisIdx].opacity = 0.64;

                    particles.burst(carPos, 0xef4444, 28);
                    particles.burst(carPos, 0xf97316, 18);
                    audio.playMathWrong();
                    ui.triggerImpactFlash('rgba(239, 68, 68, 0.56)');
                    this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.85);

                    ui.showEventBanner(`WRONG! ${this.prompt} -> ${this.answer} · 10% SPEED CLAMP`, 'text-rose-300', 'border-rose-500');
                }

                if (this.hooks && typeof this.hooks.onGateCrossed === 'function') {
                    this.hooks.onGateCrossed({
                        gateDistance: this.gateDistance,
                        wrappedS,
                        isCorrect,
                        streak: player.gateStreak,
                        gateNumber: player.gateHistory.length
                    });
                }
            }
        } else {
            // Cleanly hide the gate once well behind the camera
            if (distRemaining < -28) {
                this.active = false;
                this.group.visible = false;
                this.pillarObstacles = [];
                this.cooldown = 2.4;
            }
        }
    }
}

/* =====================================================================
   8. POOLED 3D PARTICLE SYSTEM (MUD, DUST, RIVER SPLASH, SPARKS)
   ===================================================================== */
export class ParticleSystem {
    constructor(scene, maxCount = 640) {
        this.particles = [];
        this.cursor = 0;
        this.activeLimit = Math.min(maxCount, 240);
        this.qualityScale = 0.8;
        this.burstMult = 0.9;
        const geo = new THREE.DodecahedronGeometry(0.28, 0);

        for (let i = 0; i < maxCount; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.visible = false;
            scene.add(mesh);
            this.particles.push({
                mesh,
                vel: new THREE.Vector3(),
                life: 0,
                maxLife: 1,
                grow: 1,
                gravity: 0
            });
        }
    }

    setQuality(quality) {
        const prof = EXTREME_GFX_getProfile(quality);
        this.qualityScale = prof.particleSpawnScale;
        this.burstMult = prof.particleBurstMult;
        const nextLimit = Math.max(64, Math.min(this.particles.length, prof.particlePoolActive));
        if (nextLimit < this.activeLimit) {
            for (let i = nextLimit; i < this.particles.length; i++) {
                this.particles[i].life = 0;
                this.particles[i].mesh.visible = false;
            }
        }
        this.activeLimit = nextLimit;
        if (this.cursor >= this.activeLimit) {
            this.cursor = 0;
        }
    }

    _emitOne(px, py, pz, vx, vy, vz, colorHex, size, life, grow, gravity) {
        const limit = Math.max(1, Math.min(this.activeLimit, this.particles.length));
        const p = this.particles[this.cursor % limit];
        this.cursor = (this.cursor + 1) % limit;

        p.mesh.position.set(px, py, pz);
        p.mesh.scale.setScalar(size);
        p.mesh.material.color.copy(srgb(colorHex));
        p.mesh.material.opacity = 0.88;
        p.mesh.visible = true;
        p.vel.set(vx, vy, vz);
        p.life = life;
        p.maxLife = life;
        p.grow = grow;
        p.gravity = gravity;
    }

    spawn(pos, vel, colorHex, size, life, grow = 1.6, gravity = 0) {
        if (this.qualityScale < 1.0 && Math.random() > this.qualityScale) return;

        this._emitOne(pos.x, pos.y, pos.z, vel.x, vel.y, vel.z, colorHex, size, life, grow, gravity);

        // ULTRA & EXTREME secondary fine gravel/spray plume particles
        if (this.qualityScale > 1.02 && Math.random() < (this.qualityScale - 1.0)) {
            const jx = (Math.random() - 0.5) * 0.65;
            const jy = Math.random() * 0.35;
            const jz = (Math.random() - 0.5) * 0.65;
            this._emitOne(
                pos.x + jx,
                pos.y + jy,
                pos.z + jz,
                vel.x * 0.88 + (Math.random() - 0.5) * 3.2,
                vel.y * 1.08 + Math.random() * 1.8,
                vel.z * 0.88 + (Math.random() - 0.5) * 3.2,
                colorHex,
                size * 0.72,
                life * 1.12,
                grow * 1.08,
                gravity * 0.92
            );
        }
    }

    burst(pos, colorHex, count = 18) {
        const scaledCount = Math.max(2, Math.round(count * this.burstMult));
        for (let i = 0; i < scaledCount; i++) {
            const v = new THREE.Vector3(
                (Math.random() - 0.5) * 26,
                5 + Math.random() * 16,
                (Math.random() - 0.5) * 26
            );
            this._emitOne(
                pos.x,
                pos.y,
                pos.z,
                v.x,
                v.y,
                v.z,
                colorHex,
                0.7 + Math.random() * 0.7,
                0.45 + Math.random() * 0.35,
                0.5,
                26
            );
        }
    }

    update(dt) {
        for (let i = 0; i < this.activeLimit; i++) {
            const p = this.particles[i];
            if (p.life <= 0) continue;
            p.life -= dt;
            if (p.life <= 0) {
                p.mesh.visible = false;
                continue;
            }
            p.vel.y -= p.gravity * dt;
            p.mesh.position.addScaledVector(p.vel, dt);
            p.mesh.rotation.x += dt * 4;
            p.mesh.rotation.y += dt * 3;
            const t = p.life / p.maxLife;
            p.mesh.material.opacity = t * 0.82;
            if (p.grow !== 1) p.mesh.scale.multiplyScalar(1 + (p.grow - 1) * dt * 2.2);
        }
    }
}

