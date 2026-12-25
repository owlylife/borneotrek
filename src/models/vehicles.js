import { srgb } from '../data/catalog.js';
import {
    ASSET_CAR_ANGLES,
    ASSET_CAR_resolveUrl,
    ASSET_CAR_getShadowUrl,
    V4_CAR_getWeatherTintHex
} from '../data/carAssets.js';

/* =====================================================================
   BORNEOTREK v4.0 TRIAL — NANO BANANA MULTI-ANGLE VEHICLE SPRITE RIG
   - Replaces procedural ExtrudeGeometry/LatheGeometry/Canvas lamps with
     grounded cylindrical-billboarded Nano Banana transparent PNGs.
   - Zero per-frame GC allocations; shared TextureLoader & sRGB cache.
   ===================================================================== */

const ASSET_CAR_TEX_LOADER = typeof THREE !== 'undefined' ? new THREE.TextureLoader() : null;
const ASSET_CAR_TEX_CACHE = new Map();

const V4_CAR_TMP_CAM_WORLD = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
const V4_CAR_TMP_CAM_LOCAL = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;

function v4CarGetSharedTexture(url) {
    if (!ASSET_CAR_TEX_LOADER || !url) return null;
    if (ASSET_CAR_TEX_CACHE.has(url)) {
        return ASSET_CAR_TEX_CACHE.get(url);
    }
    const tex = ASSET_CAR_TEX_LOADER.load(url);
    tex.encoding = THREE.sRGBEncoding;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.userData = { shared: true };
    ASSET_CAR_TEX_CACHE.set(url, tex);
    return tex;
}

function v4CarLoadVehicleTextures(carId) {
    const map = {};
    for (let i = 0; i < ASSET_CAR_ANGLES.length; i++) {
        const angle = ASSET_CAR_ANGLES[i];
        map[angle] = v4CarGetSharedTexture(ASSET_CAR_resolveUrl(carId, angle));
    }
    return map;
}

export function createMalaysianVehicleMesh(spec, isPlayer = false, opts = {}) {
    const root = new THREE.Group();
    const yawGroup = new THREE.Group();
    const chassisGroup = new THREE.Group();
    root.add(yawGroup);
    yawGroup.add(chassisGroup);

    const dims = (spec && spec.dimensionsMm) ? spec.dimensionsMm : { length: 4800, width: 1860, height: 1700 };
    const L = dims.length / 1000;
    const W = dims.width / 1000;
    const H = dims.height / 1000;
    const halfL = L * 0.5;

    const textures = v4CarLoadVehicleTextures(spec && spec.id ? spec.id : 'toyota_hilux_rogue');

    const billboardPivot = new THREE.Group();
    chassisGroup.add(billboardPivot);

    const spriteGeo = new THREE.PlaneGeometry(1, 1);
    spriteGeo.translate(0, 0.5, 0);

    const spriteMat = new THREE.MeshBasicMaterial({
        map: textures.rear,
        color: srgb(0xffffff),
        transparent: true,
        alphaTest: 0.08,
        side: THREE.DoubleSide,
        fog: true,
        toneMapped: true,
        depthWrite: true
    });

    const spriteMesh = new THREE.Mesh(spriteGeo, spriteMat);
    spriteMesh.scale.set(W * 1.15, H * 1.12, 1);
    spriteMesh.castShadow = false;
    spriteMesh.receiveShadow = false;
    billboardPivot.add(spriteMesh);

    // Soft radial ambient-occlusion contact shadow grounded at y = 0.012
    const shadowTex = v4CarGetSharedTexture(ASSET_CAR_getShadowUrl());
    const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
    });
    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.24, L * 1.08), shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.012;
    yawGroup.add(shadowMesh);

    // Twin exhaust nitro / shockwave flame cones
    const flameGeo = new THREE.ConeGeometry(0.14, 0.78, 10);
    flameGeo.rotateX(-Math.PI / 2);
    flameGeo.translate(0, 0, -0.39);
    const flameMat = new THREE.MeshBasicMaterial({
        color: srgb(0x38bdf8),
        transparent: true,
        opacity: 0.9,
        depthWrite: false
    });
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    const flameR = new THREE.Mesh(flameGeo, flameMat);
    flameL.position.set(W * 0.24, 0.34, -halfL - 0.16);
    flameR.position.set(-W * 0.24, 0.34, -halfL - 0.16);
    flameL.visible = false;
    flameR.visible = false;
    chassisGroup.add(flameL);
    chassisGroup.add(flameR);

    const visual = {
        root,
        yawGroup,
        chassisGroup,
        wheels: [],
        frontPivots: [],
        flameL,
        flameR,
        flameMat,
        v4Rig: {
            spec: spec || { dimensionsMm: dims },
            isPlayer: Boolean(isPlayer),
            isGhost: Boolean(opts.isGhost),
            isTeacherGhost: Boolean(opts.isTeacherGhost),
            billboardPivot,
            spriteMesh,
            spriteMat,
            shadowMesh,
            textures,
            currentAngle: 'rear'
        }
    };

    if (opts.isGhost) {
        V4_CAR_applyGhostStyle(visual, Boolean(opts.isTeacherGhost));
    }

    return visual;
}

export function V4_CAR_applyGhostStyle(visual, isTeacher = false) {
    if (!visual || !visual.v4Rig) return;
    const rig = visual.v4Rig;
    rig.isGhost = true;
    rig.isTeacherGhost = Boolean(isTeacher);
    rig.spriteMat.color.copy(srgb(isTeacher ? 0xfbbf24 : 0x22d3ee));
    rig.spriteMat.opacity = 0.52;
    rig.spriteMat.alphaTest = 0.04;
    rig.spriteMat.depthWrite = false;
    rig.spriteMesh.renderOrder = 4;
    if (rig.shadowMesh) rig.shadowMesh.visible = false;
    if (visual.flameL) visual.flameL.visible = false;
    if (visual.flameR) visual.flameR.visible = false;
}

function v4CarSelectAngle(absYaw, prevAngle) {
    const h = 0.06;
    if (prevAngle === 'rear') {
        if (absYaw < 0.42 + h) return 'rear';
    } else if (prevAngle === 'rear34') {
        if (absYaw >= 0.42 - h && absYaw < 1.18 + h) return 'rear34';
    } else if (prevAngle === 'side') {
        if (absYaw >= 1.18 - h && absYaw < 1.98 + h) return 'side';
    } else if (prevAngle === 'front34') {
        if (absYaw >= 1.98 - h) return 'front34';
    }

    if (absYaw < 0.42) return 'rear';
    if (absYaw < 1.18) return 'rear34';
    if (absYaw < 1.98) return 'side';
    return 'front34';
}

export function V4_CAR_updateVehicleBillboard(visual, camera, weatherId, opts = {}) {
    if (!visual || !visual.v4Rig || !camera || !V4_CAR_TMP_CAM_WORLD || !V4_CAR_TMP_CAM_LOCAL) return;
    const rig = visual.v4Rig;

    if (opts.hideForHoodCam) {
        rig.billboardPivot.visible = false;
        if (rig.shadowMesh) rig.shadowMesh.visible = false;
        return;
    }
    rig.billboardPivot.visible = true;
    if (rig.shadowMesh && !rig.isGhost) rig.shadowMesh.visible = true;

    visual.yawGroup.updateMatrixWorld(false);
    camera.getWorldPosition(V4_CAR_TMP_CAM_WORLD);
    V4_CAR_TMP_CAM_LOCAL.copy(V4_CAR_TMP_CAM_WORLD);
    visual.yawGroup.worldToLocal(V4_CAR_TMP_CAM_LOCAL);

    let relYaw = Math.atan2(V4_CAR_TMP_CAM_LOCAL.x, -V4_CAR_TMP_CAM_LOCAL.z);
    if (opts.isChaseView && Number.isFinite(opts.steerInput)) {
        relYaw -= opts.steerInput * 0.18;
    }
    const absYaw = Math.abs(relYaw);
    const angle = v4CarSelectAngle(absYaw, rig.currentAngle);
    rig.currentAngle = angle;

    let flipX = false;
    if (angle === 'rear34') {
        flipX = relYaw < 0;
    } else if (angle === 'side' || angle === 'front34') {
        flipX = relYaw > 0;
    }

    const tex = rig.textures[angle] || rig.textures.rear;
    if (tex && rig.spriteMat.map !== tex) {
        rig.spriteMat.map = tex;
        rig.spriteMat.needsUpdate = true;
    }

    const dims = (rig.spec && rig.spec.dimensionsMm) ? rig.spec.dimensionsMm : { length: 4800, width: 1860, height: 1700 };
    const H = Math.max(1.2, (dims.height || 1700) / 1000);
    const targetH = H * (angle === 'rear' ? 1.12 : 1.08);
    const img = tex && tex.image;
    const natW = img ? (img.naturalWidth || img.width || 0) : 0;
    const natH = img ? (img.naturalHeight || img.height || 0) : 0;
    const aspect = (natW > 0 && natH > 0) ? (natW / natH) : (angle === 'side' ? 2.0 : 1.3333);
    const spriteW = targetH * aspect;

    rig.spriteMesh.scale.set(flipX ? -spriteW : spriteW, targetH, 1);
    rig.billboardPivot.rotation.set(0, Math.atan2(V4_CAR_TMP_CAM_LOCAL.x, V4_CAR_TMP_CAM_LOCAL.z), 0);

    if (!rig.isGhost) {
        rig.spriteMat.color.copy(srgb(V4_CAR_getWeatherTintHex(weatherId, Boolean(opts.isShowcase))));
    }
}

export function V4_CAR_updateAllBillboards(racers, ghostActor, camera, weatherCfg, gameState, cameraMode, isSpectatorMode) {
    if (!camera) return;
    const weatherId = (weatherCfg && weatherCfg.id) ? weatherCfg.id : 'dusk';
    const isMenu = gameState === 'MENU';
    const isActiveRace = gameState === 'RACING' || gameState === 'COUNTDOWN' || gameState === 'PAUSED' || gameState === 'FINISHED' || gameState === 'WRECKED';

    if (Array.isArray(racers)) {
        for (let i = 0; i < racers.length; i++) {
            const r = racers[i];
            if (!r || !r.visual || !r.visual.root || !r.visual.root.visible) continue;
            const hideForHood = Boolean(r.isPlayer && !isSpectatorMode && isActiveRace && cameraMode === 2);
            const isChase = Boolean(r.isPlayer && !isSpectatorMode && isActiveRace && cameraMode !== 2);
            V4_CAR_updateVehicleBillboard(r.visual, camera, weatherId, {
                isShowcase: isMenu,
                hideForHoodCam: hideForHood,
                isChaseView: isChase,
                steerInput: r.steerInput || 0
            });
        }
    }

    if (ghostActor && ghostActor.visual && ghostActor.visual.root && ghostActor.visual.root.visible) {
        V4_CAR_updateVehicleBillboard(ghostActor.visual, camera, weatherId, {
            isShowcase: false,
            hideForHoodCam: false,
            isChaseView: false
        });
    }
}
