/* =====================================================================
   VERSION 4.2 — GROUNDING AO, VOLUMETRIC HEADLIGHTS, CANOPY SHADOWS
   & FOLIAGE RIM BACKLIGHTING
   All top-level identifiers use REALISM_LIGHT_* prefixes for flat-IIFE
   bundling safety (build.py -> dist/bundle.js).
   Three.js r128 / GLSL ES 1.00 compatible (WebGL1 & WebGL2).
   ===================================================================== */

import { srgb } from '../data/catalog.js';

function REALISM_LIGHT_hasThree() {
    return typeof THREE !== 'undefined' && Boolean(THREE.Color);
}

let REALISM_LIGHT_cachedChassisAOTex = null;
let REALISM_LIGHT_cachedTireAOTex = null;
let REALISM_LIGHT_cachedTreeAOTex = null;
let REALISM_LIGHT_cachedCanopyMaskTex = null;

let REALISM_LIGHT_tempDummy = null;
let REALISM_LIGHT_tmpSunDir = null;
let REALISM_LIGHT_tmpTargetPos = null;

function REALISM_LIGHT_getTempDummy() {
    if (!REALISM_LIGHT_tempDummy && REALISM_LIGHT_hasThree()) {
        REALISM_LIGHT_tempDummy = new THREE.Object3D();
    }
    return REALISM_LIGHT_tempDummy;
}

function REALISM_LIGHT_makeRng(seed) {
    let state = (seed >>> 0) || 1;
    return function () {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Idempotently chains a custom onBeforeCompile hook using the shared
 * mat.userData._btShaderTags + customProgramCacheKey convention so Pass 1
 * and Pass 2 shader injections compose cleanly without overwriting each other.
 */
export function REALISM_LIGHT_chainOnBeforeCompile(mat, tag, hookFn) {
    if (!mat || typeof hookFn !== 'function' || !tag) return mat;
    mat.userData = mat.userData || {};
    if (!Array.isArray(mat.userData._btShaderTags)) {
        mat.userData._btShaderTags = [];
    }
    if (mat.userData._btShaderTags.indexOf(tag) !== -1) {
        return mat;
    }

    const prevCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
    mat.userData._btShaderTags.push(tag);
    mat.customProgramCacheKey = () => {
        const tags = mat.userData && Array.isArray(mat.userData._btShaderTags)
            ? mat.userData._btShaderTags
            : [tag];
        return 'bt_v42_' + tags.join('|');
    };
    mat.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile(shader, renderer);
        hookFn(shader, renderer);
    };
    mat.needsUpdate = true;
    return mat;
}

/* ---------------------------------------------------------------------
   1. VEHICLE CONTACT AO (Two-tier under-chassis + 4 tire contact pads)
   --------------------------------------------------------------------- */

export function REALISM_LIGHT_getChassisAOTexture() {
    if (REALISM_LIGHT_cachedChassisAOTex) return REALISM_LIGHT_cachedChassisAOTex;
    if (!REALISM_LIGHT_hasThree() || typeof document === 'undefined') return null;

    const W = 256;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    const drawRoundedRect = (x, y, rw, rh, r) => {
        const rad = Math.max(0, Math.min(r, rw * 0.5, rh * 0.5));
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + rw - rad, y);
        ctx.quadraticCurveTo(x + rw, y, x + rw, y + rad);
        ctx.lineTo(x + rw, y + rh - rad);
        ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rad, y + rh);
        ctx.lineTo(x + rad, y + rh);
        ctx.quadraticCurveTo(x, y + rh, x, y + rh - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
    };

    // Outer tier: soft feathered ambient penumbra (rgba(4,7,14,0.48 -> 0))
    const outerSteps = 18;
    for (let i = outerSteps; i >= 0; i--) {
        const t = i / outerSteps;
        const padX = 8 + (1 - t) * 48;
        const padY = 12 + (1 - t) * 72;
        const rw = Math.max(8, W - padX * 2);
        const rh = Math.max(12, H - padY * 2);
        const alpha = (1 - t) * 0.042;
        if (alpha <= 0.0001) continue;
        ctx.fillStyle = `rgba(4, 7, 14, ${alpha.toFixed(4)})`;
        drawRoundedRect(padX, padY, rw, rh, Math.min(rw * 0.46, 68));
        ctx.fill();
    }

    const penGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, 24, W * 0.5, H * 0.5, H * 0.48);
    penGrad.addColorStop(0.00, 'rgba(4, 7, 14, 0.48)');
    penGrad.addColorStop(0.62, 'rgba(4, 7, 14, 0.24)');
    penGrad.addColorStop(1.00, 'rgba(4, 7, 14, 0.00)');
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.scale(0.62, 1.0);
    ctx.fillStyle = penGrad;
    ctx.beginPath();
    ctx.arc(0, 0, H * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Inner tier: deep dark belly/sill core (rgba(2,4,9,0.95))
    const coreSteps = 12;
    for (let i = coreSteps; i >= 0; i--) {
        const t = i / coreSteps;
        const padX = 44 + (1 - t) * 28;
        const padY = 58 + (1 - t) * 38;
        const rw = Math.max(8, W - padX * 2);
        const rh = Math.max(12, H - padY * 2);
        const alpha = (1 - t) * 0.145;
        if (alpha <= 0.0001) continue;
        ctx.fillStyle = `rgba(2, 4, 9, ${alpha.toFixed(4)})`;
        drawRoundedRect(padX, padY, rw, rh, Math.min(rw * 0.34, 40));
        ctx.fill();
    }

    // Subtle belly longitudinal reinforcement
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.scale(0.46, 1.0);
    const bellyGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, H * 0.36);
    bellyGrad.addColorStop(0.00, 'rgba(2, 4, 9, 0.95)');
    bellyGrad.addColorStop(0.55, 'rgba(2, 4, 9, 0.62)');
    bellyGrad.addColorStop(1.00, 'rgba(2, 4, 9, 0.00)');
    ctx.fillStyle = bellyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, H * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle darkened wheel-well pocket regions
    const wells = [
        { x: W * 0.21, y: H * 0.24 },
        { x: W * 0.79, y: H * 0.24 },
        { x: W * 0.21, y: H * 0.76 },
        { x: W * 0.79, y: H * 0.76 }
    ];
    for (let i = 0; i < wells.length; i++) {
        const w = wells[i];
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.scale(0.76, 1.18);
        const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
        wg.addColorStop(0.00, 'rgba(2, 4, 9, 0.58)');
        wg.addColorStop(0.52, 'rgba(3, 6, 12, 0.26)');
        wg.addColorStop(1.00, 'rgba(4, 7, 14, 0.00)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.LinearEncoding;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.userData = { shared: true };
    REALISM_LIGHT_cachedChassisAOTex = tex;
    return tex;
}

export function REALISM_LIGHT_getTireContactAOTexture() {
    if (REALISM_LIGHT_cachedTireAOTex) return REALISM_LIGHT_cachedTireAOTex;
    if (!REALISM_LIGHT_hasThree() || typeof document === 'undefined') return null;

    const S = 128;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S);

    const g = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.04, S * 0.5, S * 0.5, S * 0.49);
    g.addColorStop(0.00, 'rgba(2, 4, 8, 0.96)');
    g.addColorStop(0.32, 'rgba(3, 5, 10, 0.78)');
    g.addColorStop(0.64, 'rgba(4, 7, 14, 0.34)');
    g.addColorStop(0.86, 'rgba(4, 7, 14, 0.08)');
    g.addColorStop(1.00, 'rgba(4, 7, 14, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.LinearEncoding;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.userData = { shared: true };
    REALISM_LIGHT_cachedTireAOTex = tex;
    return tex;
}

export function REALISM_LIGHT_attachVehicleContactAO(yawGroup, opts = {}) {
    if (!REALISM_LIGHT_hasThree() || !yawGroup) return null;

    const W = Number.isFinite(opts.W) ? opts.W : 1.9;
    const L = Number.isFinite(opts.L) ? opts.L : 4.6;
    const wheelWidth = Number.isFinite(opts.wheelWidth) ? opts.wheelWidth : 0.28;
    const wheelRadius = Number.isFinite(opts.wheelRadius) ? opts.wheelRadius : 0.36;
    const wheelPositions = Array.isArray(opts.wheelPositions) ? opts.wheelPositions : [];

    const aoGroup = new THREE.Group();
    aoGroup.name = 'v42_contact_ao';
    aoGroup.userData = { isContactAO: true };
    yawGroup.add(aoGroup);

    const chassisTex = REALISM_LIGHT_getChassisAOTexture();
    const tireTex = REALISM_LIGHT_getTireContactAOTexture();

    // Wide feathered ambient penumbra under chassis
    const chassisPenumbraMat = new THREE.MeshBasicMaterial({
        map: chassisTex,
        transparent: true,
        opacity: 0.60,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
    });
    const penumbraMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(W * 1.32, L * 1.14),
        chassisPenumbraMat
    );
    penumbraMesh.rotation.x = -Math.PI / 2;
    penumbraMesh.position.y = 0.005;
    penumbraMesh.renderOrder = 2;
    penumbraMesh.castShadow = false;
    penumbraMesh.receiveShadow = false;
    penumbraMesh.userData = { isContactAO: true };
    aoGroup.add(penumbraMesh);

    // Tight deep dark core directly beneath sills & floorpan
    const chassisCoreMat = new THREE.MeshBasicMaterial({
        map: chassisTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -1
    });
    const coreMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(W * 1.04, L * 0.96),
        chassisCoreMat
    );
    coreMesh.rotation.x = -Math.PI / 2;
    coreMesh.position.y = 0.009;
    coreMesh.renderOrder = 3;
    coreMesh.castShadow = false;
    coreMesh.receiveShadow = false;
    coreMesh.userData = { isContactAO: true };
    aoGroup.add(coreMesh);

    // Tight contact patches directly underneath the 4 tires
    const tireMat = new THREE.MeshBasicMaterial({
        map: tireTex,
        transparent: true,
        opacity: 0.90,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
    });
    const tireGeo = new THREE.PlaneGeometry(wheelWidth * 2.45, wheelRadius * 2.35);
    for (let i = 0; i < wheelPositions.length; i++) {
        const wp = wheelPositions[i];
        if (!wp) continue;
        const pad = new THREE.Mesh(tireGeo, tireMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(wp.x, 0.013, wp.z);
        pad.renderOrder = 4;
        pad.castShadow = false;
        pad.receiveShadow = false;
        pad.userData = { isContactAO: true };
        aoGroup.add(pad);
    }

    aoGroup.userData.penumbraMesh = penumbraMesh;
    aoGroup.userData.coreMesh = coreMesh;

    return {
        group: aoGroup,
        chassisCoreMat,
        chassisPenumbraMat,
        tireMat
    };
}

export function REALISM_LIGHT_updateVehicleContactAO(aoRig, opts = {}) {
    if (!aoRig || !aoRig.group) return;
    const enabled = opts.enabled !== false;
    aoRig.group.visible = Boolean(enabled);
    if (!aoRig.group.visible) return;

    const isGarage = Boolean(opts.isGarage);
    const weatherId = opts.weatherId || 'dusk';
    const suspOffset = Number.isFinite(opts.suspOffset) ? opts.suspOffset : 0;

    let baseCore = 0.86;
    let basePenumbra = 0.60;
    let baseTire = 0.90;

    if (isGarage) {
        baseCore = 0.92;
        basePenumbra = 0.68;
        baseTire = 0.95;
    } else if (weatherId === 'tropical_rain') {
        baseCore = 0.78;
        basePenumbra = 0.54;
        baseTire = 0.84;
    } else if (weatherId === 'morning_mist') {
        baseCore = 0.80;
        basePenumbra = 0.56;
        baseTire = 0.86;
    }

    const lift = Math.max(0, Math.min(0.45, suspOffset));
    const compress = Math.max(-0.15, Math.min(0, suspOffset));
    const coreFade = Math.max(0.45, Math.min(1.06, 1.0 - lift * 0.65 - compress * 0.30));
    const penFade = Math.max(0.50, Math.min(1.05, 1.0 - lift * 0.52 - compress * 0.22));
    const tireFade = Math.max(0.70, Math.min(1.03, 1.0 - lift * 0.22 - compress * 0.12));

    if (aoRig.chassisCoreMat) {
        aoRig.chassisCoreMat.opacity = Math.max(0, Math.min(1, baseCore * coreFade));
    }
    if (aoRig.chassisPenumbraMat) {
        aoRig.chassisPenumbraMat.opacity = Math.max(0, Math.min(1, basePenumbra * penFade));
    }
    if (aoRig.tireMat) {
        aoRig.tireMat.opacity = Math.max(0, Math.min(1, baseTire * tireFade));
    }

    const penMesh = aoRig.group.userData && aoRig.group.userData.penumbraMesh;
    const coreMesh = aoRig.group.userData && aoRig.group.userData.coreMesh;
    const penScale = 1.0 + lift * 0.20 + compress * 0.12;
    const coreScale = 1.0 + lift * 0.10 + compress * 0.08;
    if (penMesh) penMesh.scale.set(penScale, penScale, 1);
    if (coreMesh) coreMesh.scale.set(coreScale, coreScale, 1);
}

/* ---------------------------------------------------------------------
   2. ROADSIDE TREE CONTACT AO (InstancedMesh ground discs)
   --------------------------------------------------------------------- */

export function REALISM_LIGHT_getTreeAOTexture() {
    if (REALISM_LIGHT_cachedTreeAOTex) return REALISM_LIGHT_cachedTreeAOTex;
    if (!REALISM_LIGHT_hasThree() || typeof document === 'undefined') return null;

    const S = 128;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S);

    // Wide soft canopy ground occlusion disc
    const canopyGrad = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.06, S * 0.5, S * 0.5, S * 0.49);
    canopyGrad.addColorStop(0.00, 'rgba(3, 8, 5, 0.52)');
    canopyGrad.addColorStop(0.42, 'rgba(4, 9, 6, 0.34)');
    canopyGrad.addColorStop(0.76, 'rgba(4, 9, 6, 0.12)');
    canopyGrad.addColorStop(1.00, 'rgba(4, 9, 6, 0.00)');
    ctx.fillStyle = canopyGrad;
    ctx.fillRect(0, 0, S, S);

    // Tight dark trunk root contact core
    const trunkGrad = ctx.createRadialGradient(S * 0.5, S * 0.5, 0, S * 0.5, S * 0.5, S * 0.18);
    trunkGrad.addColorStop(0.00, 'rgba(2, 4, 3, 0.90)');
    trunkGrad.addColorStop(0.45, 'rgba(3, 6, 4, 0.54)');
    trunkGrad.addColorStop(1.00, 'rgba(3, 6, 4, 0.00)');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.arc(S * 0.5, S * 0.5, S * 0.18, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.LinearEncoding;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.userData = { shared: true };
    REALISM_LIGHT_cachedTreeAOTex = tex;
    return tex;
}

export function REALISM_LIGHT_createTreeContactAOMesh(maxCount) {
    if (!REALISM_LIGHT_hasThree()) return null;
    const count = Math.max(1, maxCount | 0);
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshBasicMaterial({
        map: REALISM_LIGHT_getTreeAOTexture(),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2
    });

    const aoInst = new THREE.InstancedMesh(geo, mat, count);
    aoInst.name = 'v42_tree_contact_ao';
    aoInst.renderOrder = 2;
    aoInst.frustumCulled = false;
    aoInst.castShadow = false;
    aoInst.receiveShadow = false;
    aoInst.userData = { isContactAO: true };
    return aoInst;
}

export function REALISM_LIGHT_setTreeAOInstance(aoInst, idx, x, groundY, z, scale) {
    if (!aoInst || idx < 0) return;
    if (aoInst.instanceMatrix && idx >= aoInst.instanceMatrix.count) return;
    const dummy = REALISM_LIGHT_getTempDummy();
    if (!dummy) return;
    const d = Math.max(0.1, scale) * 7.8;
    dummy.position.set(x, groundY + 0.05, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(d, 1, d);
    dummy.updateMatrix();
    aoInst.setMatrixAt(idx, dummy.matrix);
    if (aoInst.instanceMatrix) {
        aoInst.instanceMatrix.needsUpdate = true;
    }
}

/* ---------------------------------------------------------------------
   3. ADDITIVE FRESNEL-FADED VOLUMETRIC HEADLIGHT BEAM CONE
   --------------------------------------------------------------------- */

export function REALISM_LIGHT_createVolumetricBeamCone(length = 11.5, nearR = 0.13, farR = 1.48) {
    if (!REALISM_LIGHT_hasThree()) return null;

    const safeLen = Math.max(0.5, length);
    const geo = new THREE.CylinderGeometry(farR, nearR, safeLen, 18, 1, true);
    // rotateX(+PI/2) maps +Y (top=farR) -> +Z and -Y (bottom=nearR) -> -Z;
    // translate(+Z safeLen/2) places narrow lens end at z=0 and wide opening at z=+safeLen.
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0, safeLen * 0.5);

    const mat = new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: srgb(0xfff0d2) },
            uOpacity: { value: 0.24 },
            uLength: { value: safeLen },
            uTime: { value: 0.0 },
            uMistScatter: { value: 0.35 }
        },
        vertexShader: [
            'uniform float uLength;',
            'varying float vAxial;',
            'varying vec3 vNormalView;',
            'varying vec3 vViewDir;',
            'void main() {',
            '    vAxial = clamp(position.z / max(0.01, uLength), 0.0, 1.0);',
            '    vNormalView = normalize(normalMatrix * normal);',
            '    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
            '    vViewDir = normalize(-mvPos.xyz);',
            '    gl_Position = projectionMatrix * mvPos;',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform vec3 uColor;',
            'uniform float uOpacity;',
            'uniform float uTime;',
            'uniform float uMistScatter;',
            'varying float vAxial;',
            'varying vec3 vNormalView;',
            'varying vec3 vViewDir;',
            'void main() {',
            '    float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));',
            '    float fresnelFade = pow(clamp(ndotv, 0.0001, 1.0), 1.9);',
            '    float nearIn = smoothstep(0.0, 0.08, vAxial);',
            '    float farOut = pow(clamp(1.0 - vAxial, 0.0001, 1.0), 1.65);',
            '    float mistWave = 1.0 + uMistScatter * (0.14 * sin(vAxial * 16.0 - uTime * 3.8) + 0.08 * cos(vAxial * 29.0 - uTime * 2.1));',
            '    float alpha = clamp(fresnelFade * nearIn * farOut * uOpacity * mistWave, 0.0, 1.0);',
            '    gl_FragColor = vec4(uColor, alpha);',
            '}'
        ].join('\n'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
        toneMapped: false
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'v42_volumetric_beam_cone';
    mesh.renderOrder = 11;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData = { isVolumetricBeam: true };
    return mesh;
}

/* ---------------------------------------------------------------------
   4. SCROLLING DAPPLED FOREST CANOPY SHADOW MASK
   --------------------------------------------------------------------- */

export const REALISM_LIGHT_canopyUniforms = {
    uBtCanopyMaskTex: { value: null },
    uBtCanopyStrength: { value: 0.0 },
    uBtCanopyScroll: { value: typeof THREE !== 'undefined' && THREE.Vector2 ? new THREE.Vector2(0, 0) : { x: 0, y: 0, set() {} } },
    uBtCanopyScale: { value: 0.032 }
};

export function REALISM_LIGHT_getCanopyMaskTexture() {
    if (REALISM_LIGHT_cachedCanopyMaskTex) return REALISM_LIGHT_cachedCanopyMaskTex;
    if (!REALISM_LIGHT_hasThree() || typeof document === 'undefined') return null;

    const S = 256;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    const rng = REALISM_LIGHT_makeRng(42019);

    // Base bright sunlit clearing
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, S, S);

    const drawWrappedRadial = (cx, cy, radius, rgbPrefix, alpha) => {
        for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
                const px = cx + ox * S;
                const py = cy + oy * S;
                if (px + radius < 0 || px - radius > S || py + radius < 0 || py - radius > S) continue;
                const g = ctx.createRadialGradient(px, py, radius * 0.08, px, py, radius);
                g.addColorStop(0.0, `rgba(${rgbPrefix}, ${alpha.toFixed(3)})`);
                g.addColorStop(0.62, `rgba(${rgbPrefix}, ${(alpha * 0.52).toFixed(3)})`);
                g.addColorStop(1.0, `rgba(${rgbPrefix}, 0)`);
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(px, py, radius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    };

    // Broad overlapping rainforest leaf canopy boughs
    for (let i = 0; i < 42; i++) {
        const x = rng() * S;
        const y = rng() * S;
        const r = 20 + rng() * 38;
        const alpha = 0.28 + rng() * 0.34;
        drawWrappedRadial(x, y, r, '22, 22, 22', alpha);
    }

    // Finer frond leaf clusters for crisp dappled pattern
    for (let i = 0; i < 95; i++) {
        const x = rng() * S;
        const y = rng() * S;
        const r = 7 + rng() * 16;
        const alpha = 0.26 + rng() * 0.42;
        drawWrappedRadial(x, y, r, '10, 10, 10', alpha);
    }

    // Punch warm sunlit sunbeam gaps cleanly through the canopy
    for (let i = 0; i < 24; i++) {
        const x = rng() * S;
        const y = rng() * S;
        const r = 10 + rng() * 20;
        const alpha = 0.42 + rng() * 0.40;
        drawWrappedRadial(x, y, r, '255, 255, 255', alpha);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.LinearEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    REALISM_LIGHT_cachedCanopyMaskTex = tex;
    return tex;
}

export function REALISM_LIGHT_attachCanopyShadowMask(material) {
    if (!material) return material;
    if (!REALISM_LIGHT_canopyUniforms.uBtCanopyMaskTex.value) {
        REALISM_LIGHT_canopyUniforms.uBtCanopyMaskTex.value = REALISM_LIGHT_getCanopyMaskTexture();
    }
    return REALISM_LIGHT_chainOnBeforeCompile(material, 'canopy_shadow', shader => {
        if (shader.vertexShader.indexOf('#include <project_vertex>') === -1) return;
        if (shader.fragmentShader.indexOf('#include <lights_fragment_end>') === -1) return;

        shader.uniforms.uBtCanopyMaskTex = REALISM_LIGHT_canopyUniforms.uBtCanopyMaskTex;
        shader.uniforms.uBtCanopyStrength = REALISM_LIGHT_canopyUniforms.uBtCanopyStrength;
        shader.uniforms.uBtCanopyScroll = REALISM_LIGHT_canopyUniforms.uBtCanopyScroll;
        shader.uniforms.uBtCanopyScale = REALISM_LIGHT_canopyUniforms.uBtCanopyScale;

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                '#include <common>\nvarying vec2 vBtCanopyWorldXZ;\n'
            )
            .replace(
                '#include <project_vertex>',
                [
                    '#include <project_vertex>',
                    '{',
                    '    vec4 btCanopyWp = vec4(transformed, 1.0);',
                    '    #ifdef USE_INSTANCING',
                    '        btCanopyWp = instanceMatrix * btCanopyWp;',
                    '    #endif',
                    '    btCanopyWp = modelMatrix * btCanopyWp;',
                    '    vBtCanopyWorldXZ = btCanopyWp.xz;',
                    '}'
                ].join('\n')
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                [
                    '#include <common>',
                    'varying vec2 vBtCanopyWorldXZ;',
                    'uniform sampler2D uBtCanopyMaskTex;',
                    'uniform float uBtCanopyStrength;',
                    'uniform vec2 uBtCanopyScroll;',
                    'uniform float uBtCanopyScale;'
                ].join('\n')
            )
            .replace(
                '#include <lights_fragment_end>',
                [
                    '#include <lights_fragment_end>',
                    'if (uBtCanopyStrength > 0.001) {',
                    '    vec2 btUvA = vBtCanopyWorldXZ * uBtCanopyScale + uBtCanopyScroll;',
                    '    vec2 btUvB = vBtCanopyWorldXZ * (uBtCanopyScale * 1.63) - uBtCanopyScroll * 0.68 + vec2(0.37, 0.71);',
                    '    float btMaskA = texture2D(uBtCanopyMaskTex, btUvA).r;',
                    '    float btMaskB = texture2D(uBtCanopyMaskTex, btUvB).r;',
                    '    float btDapple = mix(0.28, 1.0, clamp(btMaskA * 0.62 + btMaskB * 0.38, 0.0, 1.0));',
                    '    float btCanopyFactor = mix(1.0, btDapple, clamp(uBtCanopyStrength, 0.0, 1.0));',
                    '    reflectedLight.directDiffuse *= btCanopyFactor;',
                    '    reflectedLight.directSpecular *= mix(1.0, btCanopyFactor, 0.85);',
                    '}'
                ].join('\n')
            );
    });
}

export function REALISM_LIGHT_updateCanopyShadow(opts = {}) {
    if (!REALISM_LIGHT_canopyUniforms.uBtCanopyMaskTex.value) {
        REALISM_LIGHT_canopyUniforms.uBtCanopyMaskTex.value = REALISM_LIGHT_getCanopyMaskTexture();
    }
    if (!opts.enabled) {
        REALISM_LIGHT_canopyUniforms.uBtCanopyStrength.value = 0.0;
        return;
    }

    const timeSec = Number.isFinite(opts.timeSec) ? opts.timeSec : 0;
    const stageId = opts.stageId || 'borneo_classic';
    const weatherId = opts.weatherId || 'dusk';
    const strengthMult = Number.isFinite(opts.strengthMult) ? Math.max(0, opts.strengthMult) : 1.0;

    REALISM_LIGHT_canopyUniforms.uBtCanopyScroll.value.set(timeSec * 0.022, timeSec * 0.015);

    let stageBase = 0.14;
    if (stageId === 'offroad_forest') stageBase = 0.52;
    else if (stageId === 'tongod_mud_trail') stageBase = 0.24;
    else if (stageId === 'borneo_classic') stageBase = 0.14;
    else if (stageId === 'kundasang_hillclimb') stageBase = 0.08;

    let overcast = 1.0;
    if (weatherId === 'tropical_rain') overcast = 0.55;
    else if (weatherId === 'morning_mist') overcast = 0.78;

    REALISM_LIGHT_canopyUniforms.uBtCanopyStrength.value = Math.max(0, Math.min(0.85, stageBase * overcast * strengthMult));
}

/* ---------------------------------------------------------------------
   5. CHEAP WRAP / RIM BACKLIGHTING ON RAINFOREST FOLIAGE
   --------------------------------------------------------------------- */

export const REALISM_LIGHT_foliageUniforms = {
    uBtFoliageSunDirView: {
        value: typeof THREE !== 'undefined' && THREE.Vector3
            ? new THREE.Vector3(0.45, 0.65, -0.6).normalize()
            : { x: 0.45, y: 0.65, z: -0.6 }
    },
    uBtFoliageRimColor: {
        value: srgb(0xfbbf24)
    },
    uBtFoliageRimStrength: { value: 0.0 }
};

export function REALISM_LIGHT_attachFoliageRimLighting(material) {
    if (!material) return material;
    return REALISM_LIGHT_chainOnBeforeCompile(material, 'foliage_rim', shader => {
        if (shader.fragmentShader.indexOf('#include <lights_fragment_end>') === -1) return;

        shader.uniforms.uBtFoliageSunDirView = REALISM_LIGHT_foliageUniforms.uBtFoliageSunDirView;
        shader.uniforms.uBtFoliageRimColor = REALISM_LIGHT_foliageUniforms.uBtFoliageRimColor;
        shader.uniforms.uBtFoliageRimStrength = REALISM_LIGHT_foliageUniforms.uBtFoliageRimStrength;

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                [
                    '#include <common>',
                    'uniform vec3 uBtFoliageSunDirView;',
                    'uniform vec3 uBtFoliageRimColor;',
                    'uniform float uBtFoliageRimStrength;'
                ].join('\n')
            )
            .replace(
                '#include <lights_fragment_end>',
                [
                    '#include <lights_fragment_end>',
                    'if (uBtFoliageRimStrength > 0.001) {',
                    '    vec3 btViewDir = normalize(vViewPosition);',
                    '    vec3 btSunDir = normalize(uBtFoliageSunDirView);',
                    '    float btRim = pow(clamp(1.0 - clamp(abs(dot(normal, btViewDir)), 0.0, 1.0), 0.0001, 1.0), 2.35);',
                    '    float btBack = pow(clamp(dot(btViewDir, -btSunDir), 0.0001, 1.0), 2.0);',
                    '    float btWrap = clamp(dot(normal, btSunDir) * 0.5 + 0.5, 0.0, 1.0);',
                    '    reflectedLight.indirectDiffuse += diffuseColor.rgb * uBtFoliageRimColor * (btWrap * 0.22 + btRim * (0.34 + 0.42 * btBack)) * uBtFoliageRimStrength;',
                    '}'
                ].join('\n')
            );
    });
}

export function REALISM_LIGHT_updateFoliageRim(camera, sunLight, weatherId, strengthMult = 1.0) {
    if (!REALISM_LIGHT_hasThree()) return;
    if (!REALISM_LIGHT_tmpSunDir) {
        REALISM_LIGHT_tmpSunDir = new THREE.Vector3();
        REALISM_LIGHT_tmpTargetPos = new THREE.Vector3();
    }

    if (sunLight && sunLight.position) {
        if (sunLight.target && sunLight.target.position) {
            REALISM_LIGHT_tmpTargetPos.copy(sunLight.target.position);
        } else {
            REALISM_LIGHT_tmpTargetPos.set(0, 0, 0);
        }
        REALISM_LIGHT_tmpSunDir.copy(sunLight.position).sub(REALISM_LIGHT_tmpTargetPos);
        if (REALISM_LIGHT_tmpSunDir.lengthSq() > 1e-6) {
            REALISM_LIGHT_tmpSunDir.normalize();
        } else {
            REALISM_LIGHT_tmpSunDir.set(0.45, 0.65, -0.6).normalize();
        }
    } else {
        REALISM_LIGHT_tmpSunDir.set(0.45, 0.65, -0.6).normalize();
    }

    if (camera && camera.matrixWorldInverse) {
        REALISM_LIGHT_tmpSunDir.transformDirection(camera.matrixWorldInverse);
    }
    if (REALISM_LIGHT_tmpSunDir.lengthSq() > 1e-6) {
        REALISM_LIGHT_foliageUniforms.uBtFoliageSunDirView.value.copy(REALISM_LIGHT_tmpSunDir).normalize();
    } else {
        REALISM_LIGHT_foliageUniforms.uBtFoliageSunDirView.value.set(0.45, 0.65, -0.6).normalize();
    }

    let rimHex = 0xfbbf24;
    let baseStrength = 0.62;
    if (weatherId === 'morning_mist') {
        rimHex = 0xd9f99d;
        baseStrength = 0.50;
    } else if (weatherId === 'tropical_rain') {
        rimHex = 0x6ee7b7;
        baseStrength = 0.36;
    }

    REALISM_LIGHT_foliageUniforms.uBtFoliageRimColor.value.setHex(rimHex).convertSRGBToLinear();
    const mult = Number.isFinite(strengthMult) ? Math.max(0, strengthMult) : 1.0;
    REALISM_LIGHT_foliageUniforms.uBtFoliageRimStrength.value = Math.max(0, Math.min(1.5, baseStrength * mult));
}
