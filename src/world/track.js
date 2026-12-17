import { ROAD_WIDTH, HALF_ROAD, TRACK_SAMPLES, SURFACE_ZONES, srgb } from '../data/catalog.js';
import { getStageById, getWeatherById } from '../data/stages.js';
import { generateGateQuestion, normalizeGatePackId } from '../data/gatePacks.js';
import {
    finalizeTex,
    createPotholeAsphaltTexture,
    createDirtTexture,
    createGravelTexture,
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
    createRepairGearMesh
} from './textures.js';
import { audio } from '../audio/index.js';
import { ui } from '../ui/index.js';
import { STREAK_OVERDRIVE_THRESHOLD, STREAK_OVERDRIVE_DURATION_S, STREAK_STANDARD_NITRO_GAIN } from '../physics/racer.js';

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
            surface: f0.surface
        };
    }

    getTrackPointAt(s) {
        const wrapped = ((s % this.length) + this.length) % this.length;
        const exactIdx = (wrapped / this.length) * TRACK_SAMPLES;
        const i0 = Math.floor(exactIdx) % TRACK_SAMPLES;
        const i1 = (i0 + 1) % TRACK_SAMPLES;
        const alpha = exactIdx - Math.floor(exactIdx);
        return new THREE.Vector3().lerpVectors(this.frames[i0].pos, this.frames[i1].pos, alpha);
    }

    getSurfaceOffsetY(lateral) {
        const off = Math.max(0, Math.abs(lateral) - HALF_ROAD);
        return off > 0 ? -(Math.min(off, 5.2) / 5.2) * 0.38 : 0;
    }

    toWorld(s, lateral, heightOffset = 0) {
        const f = this.getFrameAt(s);
        return f.pos.clone()
            .addScaledVector(f.right, lateral)
            .addScaledVector(f.up, this.getSurfaceOffsetY(lateral) + heightOffset);
    }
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

    // A. WEATHER-DRIVEN BORNEO SKY DOME + TWILIGHT STARS
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512; skyCanvas.height = 512;
    const sctx = skyCanvas.getContext('2d');
    const skyGrad = sctx.createLinearGradient(0, 0, 0, 512);
    const skyTop = (weatherCfg && weatherCfg.skyTop) || '#070a24';
    const skyMid = (weatherCfg && weatherCfg.skyMid) || '#581c57';
    const skyHorizon = (weatherCfg && weatherCfg.skyHorizon) || '#f97316';
    const skyBottom = (weatherCfg && weatherCfg.skyBottom) || '#2d1e42';
    skyGrad.addColorStop(0.00, skyTop);
    skyGrad.addColorStop(0.36, skyMid);
    skyGrad.addColorStop(0.76, skyHorizon);
    skyGrad.addColorStop(0.90, skyBottom);
    skyGrad.addColorStop(1.00, '#0f172a');
    sctx.fillStyle = skyGrad;
    sctx.fillRect(0, 0, 512, 512);

    // Crisp evening stars in upper twilight sky (clear dusk only)
    if (!weatherCfg || (!weatherCfg.rainEnabled && weatherCfg.id === 'dusk')) {
        for (let i = 0; i < 240; i++) {
            const sx = Math.random() * 512;
            const sy = Math.random() * 210;
            const alpha = (1 - sy / 210) * (0.4 + Math.random() * 0.6);
            sctx.fillStyle = `rgba(255, 250, 235, ${alpha.toFixed(2)})`;
            const sz = Math.random() > 0.85 ? 2.2 : 1.2;
            sctx.fillRect(sx, sy, sz, sz);
        }
    }

    const trackCenterX = (track.minX + track.maxX) * 0.5;
    const trackCenterZ = (track.minZ + track.maxZ) * 0.5;
    const trackMaxSpan = Math.max(track.maxX - track.minX, track.maxZ - track.minZ);

    const skyTex = finalizeTex(skyCanvas, false, 4);
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(2600, 32, 20),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    skyDome.position.set(trackCenterX, 0, trackCenterZ);
    world.add(skyDome);

    // Low Glowing Borneo Sun + Halo (hidden under storm clouds in tropical rain)
    const sunGroup = new THREE.Group();
    sunGroup.position.set(trackCenterX + 780, 175, trackCenterZ - 1650);
    sunGroup.lookAt(trackCenterX, 0, trackCenterZ);
    const sunCore = new THREE.Mesh(
        new THREE.CircleGeometry(135, 36),
        new THREE.MeshBasicMaterial({ color: srgb((weatherCfg && weatherCfg.sunColor) || 0xffedd5), fog: false })
    );
    const sunHalo = new THREE.Mesh(
        new THREE.CircleGeometry(280, 36),
        new THREE.MeshBasicMaterial({ color: srgb((weatherCfg && weatherCfg.skyHorizon) || 0xf97316), transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, fog: false, depthWrite: false })
    );
    sunHalo.position.z = -5;
    sunGroup.add(sunHalo, sunCore);
    sunGroup.visible = !(weatherCfg && weatherCfg.rainEnabled);
    world.add(sunGroup);

    // B. VIVID BORNEO RAINFOREST VALLEY GROUND + TWILIGHT MOUNT KINABALU SILHOUETTES
    const grassTex = createGrassTexture();
    grassTex.repeat.set(110, 110);
    const valleyFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(6800, 6800),
        new THREE.MeshStandardMaterial({ map: grassTex, color: srgb(0x1f6b32), roughness: 0.92, metalness: 0.02 })
    );
    valleyFloor.rotation.x = -Math.PI / 2;
    valleyFloor.position.set(trackCenterX, -4.5, trackCenterZ);
    valleyFloor.receiveShadow = true;
    world.add(valleyFloor);

    // Ring of dramatic twilight Mount Kinabalu peaks around the valley
    const mtnMat = new THREE.MeshStandardMaterial({ color: srgb(0x1e2545), roughness: 0.90, flatShading: true });
    for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const dist = trackMaxSpan * 0.65 + 480 + (i % 3) * 180;
        const h = 230 + (i === 18 ? 360 : ((i * 73) % 210));
        const r = 210 + ((i * 47) % 150);
        const mtn = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mtnMat);
        mtn.position.set(trackCenterX + Math.cos(ang) * dist, h * 0.44 - 20, trackCenterZ + Math.sin(ang) * dist);
        world.add(mtn);
    }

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

    // High-res Multi-Surface Materials (vivid sRGB textures!)
    const surfMaterials = {
        asphalt: new THREE.MeshStandardMaterial({ map: createPotholeAsphaltTexture(), vertexColors: true, roughness: 0.76, metalness: 0.12 }),
        dirt:    new THREE.MeshStandardMaterial({ map: createDirtTexture(),           roughness: 0.90, metalness: 0.04 }),
        gravel:  new THREE.MeshStandardMaterial({ map: createGravelTexture(),         roughness: 0.88, metalness: 0.06 }),
        river:   new THREE.MeshStandardMaterial({ map: createRiverBedTexture(),       roughness: 0.85, metalness: 0.08 })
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
            const pL = f.pos.clone().addScaledVector(f.right, leftOff).addScaledVector(f.up, curYL);
            const pR = f.pos.clone().addScaledVector(f.right, rightOff).addScaledVector(f.up, curYR);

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

            for (let c = 0; c <= cols; c++) {
                const uFrac = c / cols;
                const lat = -HALF_ROAD + uFrac * ROAD_WIDTH;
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
            buildSectionRibbon(i0, i1, -HALF_ROAD - 4, HALF_ROAD + 4, -0.24, -0.24, 1.5, 0.24, surfMaterials.river, true, { edgeSamples: 3, edgeY: 0.0 });
            buildSectionRibbon(i0, i1, -HALF_ROAD - 42, HALF_ROAD + 42, 0.30, 0.30, 3.5, 0.24, riverWaterMat, false, { edgeSamples: 4, edgeY: -0.06 });
        } else if (zone.type === 'asphalt') {
            buildAsphaltGridWithHoles(i0, i1, surfMaterials.asphalt);
        } else {
            buildSectionRibbon(i0, i1, -HALF_ROAD, HALF_ROAD, 0, 0, 1, 0.18, surfMaterials[zone.type]);
        }
    });

    let maxTrackY = 0;
    for (let i = 0; i < track.frames.length; i++) {
        if (track.frames[i].pos.y > maxTrackY) maxTrackY = track.frames[i].pos.y;
    }
    const outerSkirtDrop = Math.max(48.0, Math.ceil(maxTrackY + 12));

    // Continuous gently sloped 5.2m rally shoulder + outer mountain embankment skirts (grounded even at 80m summits!)
    const mountainSlopeMat = new THREE.MeshStandardMaterial({ map: vergeTex, color: srgb(0x166534), roughness: 0.94, side: THREE.DoubleSide });
    buildSectionRibbon(0, TRACK_SAMPLES, -HALF_ROAD - 5.2, -HALF_ROAD, -0.38, 0.0, 1.2, 0.24, grassVergeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, HALF_ROAD, HALF_ROAD + 5.2, 0.0, -0.38, 1.2, 0.24, grassVergeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, -HALF_ROAD - 16, -HALF_ROAD - 5.2, -5.5, -0.38, 2.0, 0.20, grassVergeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, HALF_ROAD + 5.2, HALF_ROAD + 16, -0.38, -5.5, 2.0, 0.20, grassVergeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, -HALF_ROAD - 56, -HALF_ROAD - 16, -outerSkirtDrop, -5.5, 4.0, 0.16, mountainSlopeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, HALF_ROAD + 16, HALF_ROAD + 56, -5.5, -outerSkirtDrop, 4.0, 0.16, mountainSlopeMat);
    buildSectionRibbon(0, TRACK_SAMPLES, -HALF_ROAD - 1.2, -HALF_ROAD, -0.082, 0.005, 1, 0.22, embankmentMat);
    buildSectionRibbon(0, TRACK_SAMPLES, HALF_ROAD, HALF_ROAD + 1.2, 0.005, -0.082, 1, 0.22, embankmentMat);

    // Exact lateral terrain elevation offset matching the shoulder & mountain slope ribbons above
    const getVergeDropAt = absLat => {
        if (absLat <= HALF_ROAD) return 0;
        const off = absLat - HALF_ROAD;
        if (off <= 5.2) return -(off / 5.2) * 0.38;
        if (off <= 16.0) return -0.38 - ((off - 5.2) / 10.8) * (5.5 - 0.38);
        return -5.5 - (Math.min(off - 16.0, 40.0) / 40.0) * (outerSkirtDrop - 5.5);
    };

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
        new THREE.MeshBasicMaterial({ map: createCheckerTexture() })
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
    const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12.5, 1.4), trussMat);
    pL.position.set(-HALF_ROAD - 1.8, 6.25, 0);
    pL.castShadow = true;
    const pR = pL.clone(); pR.position.x = HALF_ROAD + 1.8;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 5.2, 2.8, 1.4), trussMat);
    topBeam.position.set(0, 11.8, 0);
    const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 4.4, 2.5), bannerMat);
    bannerFront.position.set(0, 11.8, -0.75);
    bannerFront.rotation.y = Math.PI;
    const bannerBack = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 4.4, 2.5), bannerMat);
    bannerBack.position.set(0, 11.8, 0.75);
    archGroup.add(pL, pR, topBeam, bannerFront, bannerBack);
    world.add(archGroup);

    [-1, 1].forEach(side => {
        const pw = sf.pos.clone().addScaledVector(sf.right, side * (HALF_ROAD + 1.8));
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

    const treeCount = 680;
    const barkTex = createBarkTexture();
    const trunkInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.42, 0.80, 12.4, 12),
        new THREE.MeshStandardMaterial({ map: barkTex, color: srgb(0x8c5830), roughness: 0.92 }),
        treeCount
    );
    const canopy1Inst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(4.8, 2, 0.14),
        new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.74, metalness: 0.04 }),
        treeCount
    );
    const canopy2Inst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(3.4, 2, 0.16),
        new THREE.MeshStandardMaterial({ color: srgb(0xffffff), roughness: 0.70, metalness: 0.04 }),
        treeCount
    );
    trunkInst.castShadow = true;
    canopy1Inst.castShadow = true;

    const vividTreeGreens1 = [0x15803d, 0x16a34a, 0x059669, 0x166534, 0x1d8a3f];
    const vividTreeGreens2 = [0x22c55e, 0x4ade80, 0x10b981, 0x34d399, 0x65a30d];

    const dummy = new THREE.Object3D();
    let tIdx = 0;
    for (let i = 0; i < TRACK_SAMPLES && tIdx < treeCount; i++) {
        if (i % 3 === 1) continue;
        const f = track.frames[i];
        const side = (i % 2 === 0) ? -1 : 1;
        const isRiver = f.surface.type === 'river';
        const extraDist = isRiver ? 24 : (i % 6 === 0 ? 4.4 : 7.5);
        const dist = HALF_ROAD + extraDist + Math.random() * (isRiver ? 36 : 38);
        const sc = 0.85 + Math.random() * 1.15;
        const base = f.pos.clone().addScaledVector(f.right, side * dist);

        const minClear = HALF_ROAD + 3.4 + 0.78 * sc;
        if (minTrackDistSq(base.x, base.z) < minClear * minClear) continue;

        const slopeDrop = getVergeDropAt(dist);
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

        registerObstacle(base.x, base.z, 0.80 * sc + 0.14, 'tree');
        tIdx++;
    }
    finalizeInstancedMesh(trunkInst, tIdx);
    finalizeInstancedMesh(canopy1Inst, tIdx);
    finalizeInstancedMesh(canopy2Inst, tIdx);
    world.add(trunkInst, canopy1Inst, canopy2Inst);

    // High-Detail Organic Mossy Rainforest Boulders (Instanced + Solid Colliders)
    const rockDensity = (stageCfg && Number.isFinite(stageCfg.rockDensity)) ? stageCfg.rockDensity : 1.0;
    const rockCount = Math.max(0, Math.round(380 * rockDensity));
    const rockStep = rockCount > 580 ? 1 : (rockCount > 380 ? 2 : 3);
    const rockTex = createRockTexture();
    const rockInst = new THREE.InstancedMesh(
        makeOrganicSphereGeo(1.72, 1, 0.18),
        new THREE.MeshStandardMaterial({ map: rockTex, color: srgb(0x94a3b8), roughness: 0.86, metalness: 0.08 }),
        Math.max(1, rockCount)
    );
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;
    let rIdx = 0;
    for (let i = 0; i < TRACK_SAMPLES && rIdx < rockCount; i += rockStep) {
        const f = track.frames[i];
        const side = (rIdx % 2 === 0) ? -1 : 1;
        const sx = 0.75 + Math.random() * 1.35;
        const sy = 0.65 + Math.random() * 1.05;
        const sz = 0.75 + Math.random() * 1.35;
        const colRad = 1.52 * Math.max(sx, sz);

        const dist = HALF_ROAD + 2.0 + Math.random() * 11.0;
        const p = f.pos.clone().addScaledVector(f.right, side * dist);

        const minRockClear = HALF_ROAD + 1.1 + colRad * 0.75;
        if (minTrackDistSq(p.x, p.z) < minRockClear * minRockClear) continue;

        const rockGroundY = p.y + getVergeDropAt(dist);
        dummy.position.set(p.x, rockGroundY - 0.20, p.z);
        dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        rockInst.setMatrixAt(rIdx++, dummy.matrix);

        registerObstacle(p.x, p.z, colRad, 'rock');
    }
    finalizeInstancedMesh(rockInst, rIdx);
    world.add(rockInst);

    // Glowing Evening Reflective Orange Rally Guide Posts lining corners
    const postStep = 8;
    const postCount = Math.floor(TRACK_SAMPLES / postStep) * 2;
    const postInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.28, 1.48, 0.28),
        new THREE.MeshStandardMaterial({ color: srgb(0xff6b00), emissive: srgb(0xf97316), emissiveIntensity: 0.9, roughness: 0.35 }),
        postCount
    );
    let pIdx = 0;
    for (let i = 4; i < TRACK_SAMPLES; i += postStep) {
        const f = track.frames[i];
        [-1, 1].forEach(side => {
            if (pIdx >= postCount) return;
            const postLat = HALF_ROAD + 1.1;
            const p = f.pos.clone().addScaledVector(f.right, side * postLat);
            dummy.position.set(p.x, p.y + getVergeDropAt(postLat) + 0.72, p.z);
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
        new THREE.CylinderGeometry(0.24, 0.30, 1.05, 7),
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
        new THREE.CylinderGeometry(0.08, 0.09, 1.15, 6),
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
    const tentPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.5, 5);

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
            const barrierLat = HALF_ROAD + 5.6;
            for (let b = 0; b < barrierCount && brIdx < maxBarriers; b++) {
                const sb = sStart + ((b + 0.5) / barrierCount) * span;
                const bf = track.getFrameAt(sb);
                const bp = bf.pos.clone().addScaledVector(bf.right, side * barrierLat);
                if (minTrackDistSq(bp.x, bp.z) < safeClearSq) continue;

                const by = bp.y + getVergeDropAt(barrierLat);
                const yaw = Math.atan2(bf.tangent.x, bf.tangent.z);

                dummy.position.set(bp.x, by + 0.78, bp.z);
                dummy.rotation.set(0, yaw, 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                barrierRailInst.setMatrixAt(brIdx++, dummy.matrix);

                if (bpIdx + 1 < maxBarriers * 2) {
                    const p1 = bp.clone().addScaledVector(bf.tangent, -1.5);
                    dummy.position.set(p1.x, by + 0.54, p1.z);
                    dummy.rotation.set(0, 0, 0);
                    dummy.updateMatrix();
                    barrierPostInst.setMatrixAt(bpIdx++, dummy.matrix);

                    const p2 = bp.clone().addScaledVector(bf.tangent, 1.5);
                    dummy.position.set(p2.x, by + 0.54, p2.z);
                    dummy.updateMatrix();
                    barrierPostInst.setMatrixAt(bpIdx++, dummy.matrix);
                }
            }

            // Optional colorful rally canopy tents behind the crowd
            if (zone.withTents) {
                const tentLat = HALF_ROAD + 8.9;
                const tentFracs = [0.28, 0.72];
                tentFracs.forEach((tf, tfi) => {
                    const sf = track.getFrameAt(sStart + span * tf);
                    const tp = sf.pos.clone().addScaledVector(sf.right, side * tentLat);
                    if (minTrackDistSq(tp.x, tp.z) < safeClearSq) return;
                    const ty = tp.y + getVergeDropAt(tentLat);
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
                        pole.position.set(px, 1.25, pz);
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
                const rowOff = (k % 2 === 0 ? 6.3 : 7.3) + Math.random() * 0.8;
                const latDist = HALF_ROAD + rowOff;
                const spPos = f.pos.clone().addScaledVector(f.right, side * latDist);
                if (minTrackDistSq(spPos.x, spPos.z) < safeClearSq) continue;

                const groundY = spPos.y + getVergeDropAt(latDist);
                const sc = 0.88 + Math.random() * 0.24;
                const faceYaw = Math.atan2(-side * f.right.x, -side * f.right.z) + (Math.random() - 0.5) * 0.45;
                const outfitHex = outfitPalette[(spIdx * 3 + zIdx) % outfitPalette.length];
                const skinHex = skinPalette[(spIdx + k) % skinPalette.length];

                const idx = spIdx++;
                specBodyInst.setColorAt(idx, srgb(outfitHex));
                specHeadInst.setColorAt(idx, srgb(skinHex));
                specArmInst.setColorAt(idx, srgb(outfitHex));

                dummy.position.set(spPos.x, groundY + 0.52 * sc, spPos.z);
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

    function updateSpectators(timeSec, focusPos) {
        if (!spectatorsEnabled || !focusPos || !Number.isFinite(timeSec) || !Number.isFinite(focusPos.x) || !Number.isFinite(focusPos.z) || spectatorClusters.length === 0) return;
        let touched = false;
        for (let c = 0; c < spectatorClusters.length; c++) {
            const cl = spectatorClusters[c];
            const dx = cl.center.x - focusPos.x;
            const dz = cl.center.z - focusPos.z;
            const distSq = dx * dx + dz * dz;
            if (distSq > 12100) continue; // > 110m: skip matrix updates

            const excited = distSq < 3025 ? 1.55 : 0.75; // Intensify cheer within 55m
            const items = cl.items;
            for (let i = 0; i < items.length; i++) {
                const it = items[i];
                if (it.idx >= activeSpecCount) continue;
                const t = timeSec * it.speed * (excited > 1 ? 1.25 : 0.9) + it.phase;
                const hop = Math.max(0, Math.sin(t)) * 0.17 * excited;
                const wave = 0.25 + Math.sin(t * 1.7) * 0.55 * excited;

                dummy.position.set(it.x, it.y + 0.52 * it.sc + hop, it.z);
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
        const lateral = ((i % 3) - 1) * 6.5;
        const f = track.getFrameAt(s);

        const mesh = isRepair ? createRepairGearMesh() : new THREE.Mesh(bottleGeo, nitroMat);
        if (!isRepair) mesh.scale.set(0.8, 1.35, 0.8);
        mesh.position.copy(f.pos).addScaledVector(f.right, lateral).addScaledVector(f.up, 1.5);
        world.add(mesh);

        nitroPickups.push({
            s,
            lateral,
            isRepair,
            mesh,
            basePos: mesh.position.clone(),
            up: f.up.clone(),
            cooldown: 0
        });
    }

    // Dedicated 3D Red/Yellow Fuel Bottles (Jerrycans) placed along the BorneoTrek circuit
    const fuelPickups = [];
    const fuelCount = 26;
    for (let i = 0; i < fuelCount; i++) {
        const s = ((i + 0.75) / fuelCount) * track.length;
        const lateral = (((i + 1) % 3) - 1) * 6.8;
        const f = track.getFrameAt(s);

        const mesh = createFuelBottleMesh();
        mesh.position.copy(f.pos).addScaledVector(f.right, lateral).addScaledVector(f.up, 1.45);
        world.add(mesh);

        fuelPickups.push({
            s,
            lateral,
            mesh,
            basePos: mesh.position.clone(),
            up: f.up.clone(),
            cooldown: 0
        });
    }

    const defaultSceneBackground = null;
    const defaultSkyVisible = skyDome.visible;
    const defaultSunVisible = sunGroup.visible;
    const fullCanopy2Count = tIdx;

    function applyGraphicsSettings(settings = {}, ctx = {}) {
        const rawQuality = typeof settings.quality === 'string' ? settings.quality.toLowerCase() : 'medium';
        const quality = (rawQuality === 'low' || rawQuality === 'medium' || rawQuality === 'high') ? rawQuality : 'medium';
        const shadowsRequested = settings.shadows !== undefined ? Boolean(settings.shadows) : true;
        const showFps = Boolean(settings.showFps);

        const renderer = ctx.renderer || null;
        const camera = ctx.camera || null;
        const targetScene = ctx.scene || scene || null;
        const sunLight = ctx.sunLight || null;

        let dprCap = 1.5;
        let far = 2400;
        let fogDensity = weatherFogDensity * 1.08;
        let shadowSize = 1024;
        let shadowType = (typeof THREE !== 'undefined' && THREE.PCFShadowMap !== undefined) ? THREE.PCFShadowMap : 1;

        if (quality === 'low') {
            dprCap = 1.0;
            far = 1400;
            fogDensity = weatherFogDensity * 1.48;
            shadowSize = 512;
            shadowType = (typeof THREE !== 'undefined' && THREE.PCFShadowMap !== undefined) ? THREE.PCFShadowMap : 1;

            spectatorsEnabled = false;
            activeSpecCount = 0;
            specBodyInst.visible = false;
            specHeadInst.visible = false;
            specArmInst.visible = false;

            canopy2Inst.visible = false;
            for (let i = 0; i < canopyTents.length; i++) {
                canopyTents[i].visible = false;
            }
        } else if (quality === 'medium') {
            dprCap = 1.5;
            far = 2400;
            fogDensity = weatherFogDensity * 1.08;
            shadowSize = 1024;
            shadowType = (typeof THREE !== 'undefined' && THREE.PCFShadowMap !== undefined) ? THREE.PCFShadowMap : 1;

            const medSpecCount = Math.min(fullSpecCount, Math.ceil(fullSpecCount * 0.55));
            spectatorsEnabled = medSpecCount > 0;
            activeSpecCount = medSpecCount;
            specBodyInst.count = medSpecCount;
            specHeadInst.count = medSpecCount;
            specArmInst.count = medSpecCount;
            const specVis = medSpecCount > 0;
            specBodyInst.visible = specVis;
            specHeadInst.visible = specVis;
            specArmInst.visible = specVis;

            canopy2Inst.visible = fullCanopy2Count > 0;
            for (let i = 0; i < canopyTents.length; i++) {
                canopyTents[i].visible = true;
            }
        } else {
            dprCap = 2.0;
            far = 3400;
            fogDensity = weatherFogDensity * 0.94;
            shadowSize = 2048;
            shadowType = (typeof THREE !== 'undefined' && THREE.PCFSoftShadowMap !== undefined) ? THREE.PCFSoftShadowMap : 2;

            spectatorsEnabled = fullSpecCount > 0;
            activeSpecCount = fullSpecCount;
            specBodyInst.count = fullSpecCount;
            specHeadInst.count = fullSpecCount;
            specArmInst.count = fullSpecCount;
            const specVis = fullSpecCount > 0;
            specBodyInst.visible = specVis;
            specHeadInst.visible = specVis;
            specArmInst.visible = specVis;

            canopy2Inst.visible = fullCanopy2Count > 0;
            for (let i = 0; i < canopyTents.length; i++) {
                canopyTents[i].visible = true;
            }
        }

        skyDome.visible = defaultSkyVisible;
        sunGroup.visible = defaultSunVisible;

        if (renderer && typeof renderer.setPixelRatio === 'function') {
            const devDpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
            renderer.setPixelRatio(Math.min(devDpr, dprCap));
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
                    if (far < 2800 && targetScene.fog.color) {
                        targetScene.background = targetScene.fog.color;
                    } else {
                        targetScene.background = defaultSceneBackground;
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
            if (shadowsEffective && sunLight.shadow && sunLight.shadow.mapSize) {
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
                sunLight.shadow.needsUpdate = true;
            }
        }

        trunkInst.castShadow = shadowsEffective;
        canopy1Inst.castShadow = shadowsEffective;
        rockInst.castShadow = shadowsEffective;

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

        return { quality, dprCap, shadowsEffective, showFps };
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
                        if (t && !disposedTexs.has(t)) {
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

    return { potholes, samplePotholeDepth, nitroPickups, fuelPickups, riverWaterTex, obstacles, obstacleGrid, obstacleCellSize, updateSpectators, applyGraphicsSettings, dispose };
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

        // Outer & divider pillars separating the 3 answer lanes
        const pillarXs = [-HALF_ROAD - 0.8, -ROAD_WIDTH / 6, ROAD_WIDTH / 6, HALF_ROAD + 0.8];
        pillarXs.forEach((px, idx) => {
            const isOuter = (idx === 0 || idx === 3);
            const p = new THREE.Mesh(
                new THREE.BoxGeometry(isOuter ? 1.1 : 0.45, 9.6, isOuter ? 1.1 : 0.45),
                pillarMat
            );
            p.position.set(px, 4.8, 0);
            p.castShadow = true;
            this.group.add(p);
        });

        // SOLID EXTERIOR CHEVRON BARRIER WINGS extending across the ENTIRE verge (+-12.8m to +-21.5m)
        // Physically & visually seals the outside of the gate so bypassing is impossible!
        [-1, 1].forEach(side => {
            const wingLen = 9.0;
            const wing = new THREE.Mesh(new THREE.BoxGeometry(wingLen, 2.35, 0.95), wingBarrierMat);
            wing.position.set(side * (HALF_ROAD + 0.8 + wingLen * 0.5), 1.05, -0.9);
            wing.rotation.y = side * -0.18; // Slight funnel angle guiding cars cleanly inside!
            wing.castShadow = true;
            this.group.add(wing);

            // Top glowing amber warning strip along exterior barrier
            const strip = new THREE.Mesh(new THREE.BoxGeometry(wingLen, 0.22, 1.02), beaconMat);
            strip.position.set(side * (HALF_ROAD + 0.8 + wingLen * 0.5), 2.30, -0.9);
            strip.rotation.y = side * -0.18;
            this.group.add(strip);
        });

        // Overhead steel truss bar
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 3.2, 1.0, 1.0), beamMat);
        topBar.position.set(0, 9.4, 0);
        this.group.add(topBar);

        // 3 Huge Crisp Neon-Backlit Number Signboards + Translucent Lane Hologram Curtains
        const laneCenters = [-ROAD_WIDTH / 3, 0, ROAD_WIDTH / 3];
        this.signMeshes = [];
        this.curtainMats = [];

        laneCenters.forEach(lx => {
            const signMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.4), signMat);
            sign.position.set(lx, 6.7, -0.58);
            sign.rotation.y = Math.PI;
            this.group.add(sign);

            const back = new THREE.Mesh(
                new THREE.BoxGeometry(5.8, 4.6, 0.35),
                new THREE.MeshStandardMaterial({ color: srgb(0x1e293b), roughness: 0.4 })
            );
            back.position.set(lx, 6.7, -0.35);
            this.group.add(back);

            const curtMat = new THREE.MeshBasicMaterial({
                color: 0xfbbf24,
                transparent: true,
                opacity: 0.16,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const curtain = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH / 3 - 0.6, 4.5), curtMat);
            curtain.position.set(lx, 2.25, 0);
            this.group.add(curtain);

            const strip = new THREE.Mesh(
                new THREE.PlaneGeometry(ROAD_WIDTH / 3 - 1.2, 6.0),
                curtMat
            );
            strip.rotation.x = -Math.PI / 2;
            strip.position.set(lx, 0.14, -3.0);
            this.group.add(strip);

            this.signMeshes.push(sign);
            this.curtainMats.push(curtMat);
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
        const candidateDist = player.totalDistance + leadDist;
        if (totalRaceDist - candidateDist < 45) return;
        this.gateDistance = candidateDist;

        const f = this.track.getFrameAt(this.gateDistance);
        const leftAxis = f.right.clone().negate();
        const basis = new THREE.Matrix4().makeBasis(leftAxis, f.up, f.tangent);
        this.group.position.copy(f.pos);
        this.group.quaternion.setFromRotationMatrix(basis);

        // Solid pillar & sealed exterior barrier wing colliders across the entire shoulder!
        const colSpecs = [
            { lat: -ROAD_WIDTH / 6, rad: 0.28, type: 'divider' },
            { lat:  ROAD_WIDTH / 6, rad: 0.28, type: 'divider' }
        ];
        [-1, 1].forEach(side => {
            colSpecs.push({ lat: side * (HALF_ROAD + 0.8), rad: 0.82, type: 'pillar' });
            for (let w = 2.0; w <= 9.0; w += 1.4) {
                colSpecs.push({ lat: side * (HALF_ROAD + w), rad: 0.95, type: 'barrier', backOff: -w * 0.16 });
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

                let chosenLane = 1;
                if (player.lateral < -ROAD_WIDTH / 6) chosenLane = 0;
                else if (player.lateral > ROAD_WIDTH / 6) chosenLane = 2;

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
                    // WRONG ANSWER -> RESET STREAK & SPEED PENALTY ONLY (0 HP DAMAGE!)
                    player.mathWrong++;
                    player.mathStreak = 0;
                    player.gateStreak = 0;
                    player.perfectGates = false;
                    player.shockwaveTimer = 0;
                    player.speed *= 0.56;
                    player.nitroState = 0;

                    this.curtainMats[hitVisIdx].color.copy(srgb(0xef4444));
                    this.curtainMats[hitVisIdx].opacity = 0.58;

                    particles.burst(carPos, 0xef4444, 24);
                    particles.burst(carPos, 0xf97316, 16);
                    audio.playMathWrong();
                    ui.triggerImpactFlash('rgba(239, 68, 68, 0.52)');
                    this.hooks.triggerCameraShake && this.hooks.triggerCameraShake(0.75);

                    ui.showEventBanner(`WRONG! ${this.prompt} -> ${this.answer} · SPEED PENALTY`, 'text-rose-300', 'border-rose-500');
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
    constructor(scene, maxCount = 320) {
        this.particles = [];
        this.cursor = 0;
        this.qualityScale = 1.0;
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
        const q = typeof quality === 'string' ? quality.toLowerCase() : 'medium';
        if (q === 'low') this.qualityScale = 0.5;
        else if (q === 'high') this.qualityScale = 1.0;
        else this.qualityScale = 0.8;
    }

    spawn(pos, vel, colorHex, size, life, grow = 1.6, gravity = 0) {
        if (this.qualityScale < 1.0 && Math.random() > this.qualityScale) return;

        const p = this.particles[this.cursor];
        this.cursor = (this.cursor + 1) % this.particles.length;

        p.mesh.position.copy(pos);
        p.mesh.scale.setScalar(size);
        p.mesh.material.color.copy(srgb(colorHex));
        p.mesh.material.opacity = 0.88;
        p.mesh.visible = true;
        p.vel.copy(vel);
        p.life = life;
        p.maxLife = life;
        p.grow = grow;
        p.gravity = gravity;
    }

    burst(pos, colorHex, count = 18) {
        for (let i = 0; i < count; i++) {
            const v = new THREE.Vector3(
                (Math.random() - 0.5) * 26,
                5 + Math.random() * 16,
                (Math.random() - 0.5) * 26
            );
            this.spawn(pos, v, colorHex, 0.7 + Math.random() * 0.7, 0.45 + Math.random() * 0.35, 0.5, 26);
        }
    }

    update(dt) {
        for (let i = 0; i < this.particles.length; i++) {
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

