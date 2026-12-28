/* =====================================================================
   VERSION 4.2 — IMPROVE GRAPHICS PRESET GATING & GPU GUARDS
   All top-level identifiers use EXTREME_GFX_* prefixes for flat-IIFE
   bundling safety (build.py -> dist/bundle.js).
   ===================================================================== */

export const EXTREME_GFX_QUALITY_ORDER = Object.freeze([
    'low',
    'medium',
    'high',
    'ultra',
    'extreme'
]);

export const EXTREME_GFX_WARNING_MESSAGE =
    'EXTREME maxes draw distance, shadows, and foliage — may drop FPS on integrated/mobile GPUs.';

export const EXTREME_GFX_PRESET_PROFILES = Object.freeze({
    low: Object.freeze({
        id: 'low',
        label: 'LOW',
        dprDesktop: 1.0,
        dprTouch: 1.0,
        maxPixelBudgetDesktop: 2200000,
        maxPixelBudgetTouch: 1250000,
        drawDistance: 1400,
        fogMult: 1.48,
        lodBias: 0.45,
        anisotropy: 1,
        shadowMapSize: 512,
        shadowFrustumHalf: 54,
        shadowFar: 195,
        shadowBias: -0.0014,
        shadowNormalBias: 0.085,
        softShadows: false,
        treeRatio: 0.58,
        canopyTier2: false,
        emergentCanopyRatio: 0.0,
        understoryFernRatio: 0.0,
        extraBoulderRatio: 0.0,
        gravelCobbleRatio: 0.0,
        spectatorRatio: 0.0,
        spectatorAnimRangeM: 0,
        tentsVisible: false,
        microBumpScale: 0.0,
        microRoughnessEnabled: false,
        particlePoolActive: 140,
        particleSpawnScale: 0.45,
        particleBurstMult: 0.65,
        rainScale: 0.38,
        vehicleDetailTier: 0,
        lampBeamReachMult: 0.90,
        exposureOffset: 0.0,
        pbrNormalRoughnessEnabled: true,
        pbrNormalStrength: 0.72,
        contactAOEnabled: true,
        colorGradeEnabled: true,
        pmremEnvEnabled: true,
        pmremIntensityMult: 0.90,
        volumetricHeadlights: true,
        volumetricBeamAlphaMult: 0.78,
        foliageRimEnabled: true,
        foliageRimStrength: 0.78,
        dappledCanopyEnabled: false,
        dappledCanopyStrength: 0.0,
        wheelParticlesEnabled: false,
        wheelParticleMax: 0,
        wheelParticleRate: 0.0,
        wheelParticleTrailMult: 0.0,
        motionBlurTier: 0,
        motionBlurSamples: 0,
        motionBlurStrength: 0.0,
        fovKickMult: 0.0,
        wetReflectionsMode: 'off',
        wetReflectIntensity: 0.0,
        planarReflectRes: 0
    }),
    medium: Object.freeze({
        id: 'medium',
        label: 'MEDIUM',
        dprDesktop: 1.5,
        dprTouch: 1.35,
        maxPixelBudgetDesktop: 3800000,
        maxPixelBudgetTouch: 1950000,
        drawDistance: 2400,
        fogMult: 1.08,
        lodBias: 0.75,
        anisotropy: 4,
        shadowMapSize: 1024,
        shadowFrustumHalf: 68,
        shadowFar: 260,
        shadowBias: -0.0012,
        shadowNormalBias: 0.065,
        softShadows: false,
        treeRatio: 0.80,
        canopyTier2: true,
        emergentCanopyRatio: 0.0,
        understoryFernRatio: 0.0,
        extraBoulderRatio: 0.18,
        gravelCobbleRatio: 0.0,
        spectatorRatio: 0.55,
        spectatorAnimRangeM: 110,
        tentsVisible: true,
        microBumpScale: 0.0,
        microRoughnessEnabled: false,
        particlePoolActive: 240,
        particleSpawnScale: 0.80,
        particleBurstMult: 0.90,
        rainScale: 0.72,
        vehicleDetailTier: 1,
        lampBeamReachMult: 1.0,
        exposureOffset: 0.0,
        pbrNormalRoughnessEnabled: true,
        pbrNormalStrength: 0.88,
        contactAOEnabled: true,
        colorGradeEnabled: true,
        pmremEnvEnabled: true,
        pmremIntensityMult: 1.0,
        volumetricHeadlights: true,
        volumetricBeamAlphaMult: 0.92,
        foliageRimEnabled: true,
        foliageRimStrength: 0.92,
        dappledCanopyEnabled: false,
        dappledCanopyStrength: 0.0,
        wheelParticlesEnabled: false,
        wheelParticleMax: 0,
        wheelParticleRate: 0.0,
        wheelParticleTrailMult: 0.0,
        motionBlurTier: 0,
        motionBlurSamples: 0,
        motionBlurStrength: 0.0,
        fovKickMult: 0.0,
        wetReflectionsMode: 'off',
        wetReflectIntensity: 0.0,
        planarReflectRes: 0
    }),
    high: Object.freeze({
        id: 'high',
        label: 'HIGH',
        dprDesktop: 2.0,
        dprTouch: 1.6,
        maxPixelBudgetDesktop: 5600000,
        maxPixelBudgetTouch: 2500000,
        drawDistance: 3400,
        fogMult: 0.94,
        lodBias: 1.0,
        anisotropy: 8,
        shadowMapSize: 1024,
        shadowFrustumHalf: 82,
        shadowFar: 305,
        shadowBias: -0.0012,
        shadowNormalBias: 0.075,
        softShadows: true,
        treeRatio: 1.0,
        canopyTier2: true,
        emergentCanopyRatio: 0.25,
        understoryFernRatio: 0.32,
        extraBoulderRatio: 0.42,
        gravelCobbleRatio: 0.30,
        spectatorRatio: 1.0,
        spectatorAnimRangeM: 135,
        tentsVisible: true,
        microBumpScale: 0.42,
        microRoughnessEnabled: false,
        particlePoolActive: 340,
        particleSpawnScale: 1.0,
        particleBurstMult: 1.0,
        rainScale: 1.0,
        vehicleDetailTier: 1,
        lampBeamReachMult: 1.0,
        exposureOffset: 0.0,
        pbrNormalRoughnessEnabled: true,
        pbrNormalStrength: 1.0,
        contactAOEnabled: true,
        colorGradeEnabled: true,
        pmremEnvEnabled: true,
        pmremIntensityMult: 1.05,
        volumetricHeadlights: true,
        volumetricBeamAlphaMult: 1.0,
        foliageRimEnabled: true,
        foliageRimStrength: 1.0,
        dappledCanopyEnabled: true,
        dappledCanopyStrength: 0.85,
        wheelParticlesEnabled: true,
        wheelParticleMax: 320,
        wheelParticleRate: 1.0,
        wheelParticleTrailMult: 1.0,
        motionBlurTier: 1,
        motionBlurSamples: 6,
        motionBlurStrength: 0.55,
        fovKickMult: 0.72,
        wetReflectionsMode: 'off',
        wetReflectIntensity: 0.0,
        planarReflectRes: 0
    }),
    ultra: Object.freeze({
        id: 'ultra',
        label: 'ULTRA',
        dprDesktop: 2.25,
        dprTouch: 1.8,
        maxPixelBudgetDesktop: 7400000,
        maxPixelBudgetTouch: 3000000,
        drawDistance: 4800,
        fogMult: 0.76,
        lodBias: 1.35,
        anisotropy: 12,
        shadowMapSize: 2048,
        shadowFrustumHalf: 114,
        shadowFar: 385,
        shadowBias: -0.0010,
        shadowNormalBias: 0.055,
        softShadows: true,
        treeRatio: 1.34,
        canopyTier2: true,
        emergentCanopyRatio: 0.66,
        understoryFernRatio: 0.68,
        extraBoulderRatio: 0.72,
        gravelCobbleRatio: 0.68,
        spectatorRatio: 1.0,
        spectatorAnimRangeM: 185,
        tentsVisible: true,
        microBumpScale: 0.75,
        microRoughnessEnabled: true,
        particlePoolActive: 480,
        particleSpawnScale: 1.35,
        particleBurstMult: 1.35,
        rainScale: 1.22,
        vehicleDetailTier: 2,
        lampBeamReachMult: 1.08,
        exposureOffset: 0.02,
        pbrNormalRoughnessEnabled: true,
        pbrNormalStrength: 1.12,
        contactAOEnabled: true,
        colorGradeEnabled: true,
        pmremEnvEnabled: true,
        pmremIntensityMult: 1.15,
        volumetricHeadlights: true,
        volumetricBeamAlphaMult: 1.12,
        foliageRimEnabled: true,
        foliageRimStrength: 1.10,
        dappledCanopyEnabled: true,
        dappledCanopyStrength: 1.0,
        wheelParticlesEnabled: true,
        wheelParticleMax: 560,
        wheelParticleRate: 1.55,
        wheelParticleTrailMult: 1.35,
        motionBlurTier: 2,
        motionBlurSamples: 10,
        motionBlurStrength: 0.90,
        fovKickMult: 1.0,
        wetReflectionsMode: 'ibl',
        wetReflectIntensity: 1.05,
        planarReflectRes: 0
    }),
    extreme: Object.freeze({
        id: 'extreme',
        label: 'EXTREME',
        dprDesktop: 2.75,
        dprTouch: 2.0,
        maxPixelBudgetDesktop: 9216000,
        maxPixelBudgetTouch: 3400000,
        drawDistance: 6800,
        fogMult: 0.56,
        lodBias: 1.85,
        anisotropy: 16,
        shadowMapSize: 4096,
        shadowFrustumHalf: 154,
        shadowFar: 480,
        shadowBias: -0.0009,
        shadowNormalBias: 0.055,
        softShadows: true,
        treeRatio: 1.72,
        canopyTier2: true,
        emergentCanopyRatio: 1.0,
        understoryFernRatio: 1.0,
        extraBoulderRatio: 1.0,
        gravelCobbleRatio: 1.0,
        spectatorRatio: 1.0,
        spectatorAnimRangeM: 260,
        tentsVisible: true,
        microBumpScale: 1.0,
        microRoughnessEnabled: true,
        particlePoolActive: 640,
        particleSpawnScale: 1.75,
        particleBurstMult: 1.75,
        rainScale: 1.50,
        vehicleDetailTier: 3,
        lampBeamReachMult: 1.16,
        exposureOffset: 0.04,
        pbrNormalRoughnessEnabled: true,
        pbrNormalStrength: 1.24,
        contactAOEnabled: true,
        colorGradeEnabled: true,
        pmremEnvEnabled: true,
        pmremIntensityMult: 1.25,
        volumetricHeadlights: true,
        volumetricBeamAlphaMult: 1.22,
        foliageRimEnabled: true,
        foliageRimStrength: 1.18,
        dappledCanopyEnabled: true,
        dappledCanopyStrength: 1.12,
        wheelParticlesEnabled: true,
        wheelParticleMax: 900,
        wheelParticleRate: 2.2,
        wheelParticleTrailMult: 1.75,
        motionBlurTier: 3,
        motionBlurSamples: 14,
        motionBlurStrength: 1.15,
        fovKickMult: 1.15,
        wetReflectionsMode: 'planar',
        wetReflectIntensity: 1.35,
        planarReflectRes: 768
    })
});

const EXTREME_GFX_VEHICLE_TIERS = Object.freeze([
    Object.freeze({
        tier: 0,
        curveSegments: 12,
        bevelSegments: 3,
        panelCurveSegments: 8,
        maxEdge: 0.26,
        subdivPasses: 4,
        windshieldSegX: 10,
        windshieldSegY: 5,
        tireRadialSegs: 22,
        rimSegs: 18,
        spokeTubularSegs: 5,
        spokeRadialSegs: 4,
        rivalCastShadow: false,
        envMapBoost: 0.88,
        ventedRotors: false,
        anisotropy: 4
    }),
    Object.freeze({
        tier: 1,
        curveSegments: 16,
        bevelSegments: 4,
        panelCurveSegments: 10,
        maxEdge: 0.22,
        subdivPasses: 5,
        windshieldSegX: 12,
        windshieldSegY: 6,
        tireRadialSegs: 28,
        rimSegs: 22,
        spokeTubularSegs: 6,
        spokeRadialSegs: 5,
        rivalCastShadow: true,
        envMapBoost: 1.0,
        ventedRotors: false,
        anisotropy: 8
    }),
    Object.freeze({
        tier: 2,
        curveSegments: 22,
        bevelSegments: 5,
        panelCurveSegments: 14,
        maxEdge: 0.18,
        subdivPasses: 5,
        windshieldSegX: 16,
        windshieldSegY: 8,
        tireRadialSegs: 36,
        rimSegs: 28,
        spokeTubularSegs: 8,
        spokeRadialSegs: 6,
        rivalCastShadow: true,
        envMapBoost: 1.14,
        ventedRotors: true,
        anisotropy: 12
    }),
    Object.freeze({
        tier: 3,
        curveSegments: 28,
        bevelSegments: 6,
        panelCurveSegments: 18,
        maxEdge: 0.155,
        subdivPasses: 6,
        windshieldSegX: 20,
        windshieldSegY: 10,
        tireRadialSegs: 44,
        rimSegs: 32,
        spokeTubularSegs: 10,
        spokeRadialSegs: 7,
        rivalCastShadow: true,
        envMapBoost: 1.24,
        ventedRotors: true,
        anisotropy: 16
    })
]);

let EXTREME_GFX_activeQuality = 'medium';

export function EXTREME_GFX_normalizeQuality(raw, fallback = 'medium') {
    if (typeof raw === 'string') {
        const clean = raw.trim().toLowerCase();
        if (EXTREME_GFX_QUALITY_ORDER.includes(clean)) {
            return clean;
        }
    }
    return EXTREME_GFX_QUALITY_ORDER.includes(fallback) ? fallback : 'medium';
}

export function EXTREME_GFX_getProfile(quality) {
    const q = EXTREME_GFX_normalizeQuality(quality, 'medium');
    return EXTREME_GFX_PRESET_PROFILES[q] || EXTREME_GFX_PRESET_PROFILES.medium;
}

export function EXTREME_GFX_setActiveQuality(quality) {
    EXTREME_GFX_activeQuality = EXTREME_GFX_normalizeQuality(quality, EXTREME_GFX_activeQuality);
    return EXTREME_GFX_activeQuality;
}

export function EXTREME_GFX_getActiveQuality() {
    return EXTREME_GFX_activeQuality;
}

export function EXTREME_GFX_getVehicleDetailConfig(quality = EXTREME_GFX_activeQuality, isGhost = false) {
    if (isGhost) {
        return EXTREME_GFX_VEHICLE_TIERS[1];
    }
    const prof = EXTREME_GFX_getProfile(quality);
    const idx = Math.max(0, Math.min(EXTREME_GFX_VEHICLE_TIERS.length - 1, prof.vehicleDetailTier | 0));
    return EXTREME_GFX_VEHICLE_TIERS[idx];
}

export function EXTREME_GFX_probeCapabilities(renderer, isTouch = false) {
    const caps = (renderer && renderer.capabilities) ? renderer.capabilities : {};
    let gl = null;
    try {
        gl = (renderer && typeof renderer.getContext === 'function') ? renderer.getContext() : null;
    } catch (_) {
        gl = null;
    }

    const isWebGL2 = Boolean(caps.isWebGL2);
    const maxTextures = Math.max(8, Math.min(64, Number(caps.maxTextures) || 8));
    const maxTextureSize = Math.max(1024, Math.min(16384, Number(caps.maxTextureSize) || 2048));
    let maxRenderbufferSize = 4096;
    if (gl && typeof gl.getParameter === 'function') {
        try {
            const rb = Number(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
            if (Number.isFinite(rb) && rb >= 1024) {
                maxRenderbufferSize = Math.min(16384, rb);
            }
        } catch (_) {}
    }
    let maxAnisotropy = 4;
    if (typeof caps.getMaxAnisotropy === 'function') {
        try {
            const an = Number(caps.getMaxAnisotropy());
            if (Number.isFinite(an) && an >= 1) {
                maxAnisotropy = Math.min(16, Math.floor(an));
            }
        } catch (_) {}
    }

    // Standard materials consume ~4-5 fragment texture units (map, envMap, shadowMap, alphaMap).
    // Require >= 8 fragment texture units before enabling additional PBR normal/roughness/micro slots.
    const canUseMicroMaps = maxTextures >= 8;
    const canUseMicroRoughness = maxTextures >= 8;
    const canUsePbrNormalRoughness = maxTextures >= 8;
    const canUsePlanarReflections = Boolean(maxTextures >= 8 && maxTextureSize >= 1024 && maxRenderbufferSize >= 1024);
    const canUse4kShadows = Boolean(!isTouch && isWebGL2 && maxTextureSize >= 4096 && maxRenderbufferSize >= 4096);

    return {
        isWebGL2,
        maxTextures,
        maxTextureSize,
        maxRenderbufferSize,
        maxAnisotropy,
        canUseMicroMaps,
        canUseMicroRoughness,
        canUsePbrNormalRoughness,
        canUsePlanarReflections,
        canUse4kShadows
    };
}

export function EXTREME_GFX_resolveSafeShadowSize(requestedSize, caps, isTouch = false) {
    const safeCaps = caps || EXTREME_GFX_probeCapabilities(null, isTouch);
    const maxAllowed = safeCaps.canUse4kShadows
        ? Math.min(4096, Math.floor(safeCaps.maxTextureSize * 0.5))
        : Math.min(2048, Math.floor(safeCaps.maxTextureSize * 0.5));
    const target = Math.max(512, Math.min(Number(requestedSize) || 1024, maxAllowed));
    if (target >= 4096) return 4096;
    if (target >= 2048) return 2048;
    if (target >= 1024) return 1024;
    return 512;
}

export function EXTREME_GFX_computeSafeDpr(quality, viewportW, viewportH, renderer, isTouch = false) {
    const prof = EXTREME_GFX_getProfile(quality);
    const caps = EXTREME_GFX_probeCapabilities(renderer, isTouch);
    const devDpr = (typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0)
        ? window.devicePixelRatio
        : 1;
    const presetCap = isTouch ? prof.dprTouch : prof.dprDesktop;
    let dpr = Math.min(devDpr, presetCap);

    const w = Math.max(1, Number(viewportW) || 1280);
    const h = Math.max(1, Number(viewportH) || 720);
    const safeMaxDim = Math.max(1024, Math.floor(Math.min(caps.maxRenderbufferSize, caps.maxTextureSize, 8192) * 0.92));
    if (w * dpr > safeMaxDim) {
        dpr = Math.min(dpr, safeMaxDim / w);
    }
    if (h * dpr > safeMaxDim) {
        dpr = Math.min(dpr, safeMaxDim / h);
    }

    const budget = isTouch ? prof.maxPixelBudgetTouch : prof.maxPixelBudgetDesktop;
    const totalPixels = (w * dpr) * (h * dpr);
    if (totalPixels > budget && w * h > 0) {
        dpr = Math.min(dpr, Math.sqrt(budget / (w * h)));
    }

    const minFloor = Math.min(1.0, devDpr);
    return Math.max(minFloor, Math.round(dpr * 100) / 100);
}

function EXTREME_GFX_writePixelBlock(data, size, x, y, sz, r, g, b) {
    for (let dy = 0; dy < sz; dy++) {
        const py = y + dy;
        if (py >= size) break;
        const rowOffset = py * size;
        for (let dx = 0; dx < sz; dx++) {
            const px = x + dx;
            if (px >= size) break;
            const idx = (rowOffset + px) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
        }
    }
}

export function EXTREME_GFX_finalizeLinearTex(canvas, repeat = true, aniso = 16) {
    if (typeof THREE === 'undefined') return null;
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.LinearEncoding;
    if (repeat) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
    }
    tex.anisotropy = Math.max(1, Math.min(16, aniso));
    return tex;
}

export function EXTREME_GFX_createMicroReliefTexture(kind = 'gravel') {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);

    const imgData = ctx.getImageData(0, 0, S, S);
    const data = imgData.data;
    const grainCount = kind === 'rough_gravel' ? 46000 : (kind === 'asphalt' ? 36000 : 40000);
    const amp = kind === 'rough_gravel' ? 74 : (kind === 'asphalt' ? 42 : 58);

    for (let i = 0; i < grainCount; i++) {
        const delta = ((Math.random() * 2 - 1) * amp) | 0;
        const lum = Math.max(8, Math.min(248, 128 + delta));
        const sz = kind === 'rough_gravel' ? (1 + ((Math.random() * 4) | 0)) : (Math.random() > 0.72 ? 2 : 1);
        const x = (Math.random() * S) | 0;
        const y = (Math.random() * S) | 0;
        EXTREME_GFX_writePixelBlock(data, S, x, y, sz, lum, lum, lum);
    }
    ctx.putImageData(imgData, 0, 0);

    if (kind === 'rough_gravel') {
        for (let i = 0; i < 950; i++) {
            const x = Math.random() * S;
            const y = Math.random() * S;
            const rx = 4 + Math.random() * 10;
            const ry = 3 + Math.random() * 7;
            const hi = 175 + ((Math.random() * 75) | 0);
            ctx.fillStyle = `rgb(${hi},${hi},${hi})`;
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(20, 20, 20, 0.55)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
    } else if (kind === 'dirt') {
        [105, 190, 322, 407].forEach(rx => {
            const g = ctx.createLinearGradient(rx - 28, 0, rx + 28, 0);
            g.addColorStop(0, 'rgba(30,30,30,0)');
            g.addColorStop(0.5, 'rgba(24,24,24,0.68)');
            g.addColorStop(1, 'rgba(30,30,30,0)');
            ctx.fillStyle = g;
            ctx.fillRect(rx - 28, 0, 56, S);
            ctx.fillStyle = 'rgba(218,218,218,0.38)';
            for (let y = 4; y < S; y += 18) {
                ctx.fillRect(rx - 14, y, 28, 5);
            }
        });
    } else if (kind === 'asphalt') {
        ctx.strokeStyle = 'rgba(18, 18, 18, 0.85)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 20; i++) {
            let x = Math.random() * S;
            let y = Math.random() * S;
            ctx.beginPath();
            ctx.moveTo(x, y);
            for (let s = 0; s < 5; s++) {
                x += (Math.random() - 0.5) * 44;
                y += (Math.random() - 0.5) * 44;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
    } else if (kind === 'rock') {
        ctx.strokeStyle = 'rgba(22, 22, 22, 0.72)';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 28; i++) {
            const x = Math.random() * S;
            const y = Math.random() * S;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 90);
            ctx.stroke();
        }
    }

    const tex = EXTREME_GFX_finalizeLinearTex(c, true, 16);
    if (tex && (kind === 'rough_gravel' || kind === 'gravel')) {
        tex.repeat.set(2, 2);
    }
    return tex;
}

export function EXTREME_GFX_createMicroRoughnessTexture(kind = 'dirt') {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');

    const baseVal = kind === 'asphalt' ? 186 : (kind === 'rough_gravel' ? 218 : 204);
    ctx.fillStyle = `rgb(${baseVal},${baseVal},${baseVal})`;
    ctx.fillRect(0, 0, S, S);

    const tracks = kind === 'dirt' ? [105, 190, 322, 407] : [130, 382];
    tracks.forEach(wx => {
        const span = kind === 'dirt' ? 32 : 52;
        const g = ctx.createLinearGradient(wx - span, 0, wx + span, 0);
        g.addColorStop(0, 'rgba(70, 70, 70, 0)');
        g.addColorStop(0.5, kind === 'dirt' ? 'rgba(56, 56, 56, 0.72)' : 'rgba(82, 82, 82, 0.55)');
        g.addColorStop(1, 'rgba(70, 70, 70, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(wx - span, 0, span * 2, S);
    });

    for (let i = 0; i < 48; i++) {
        const damp = Math.random() > 0.45;
        ctx.fillStyle = damp ? 'rgba(64, 64, 64, 0.42)' : 'rgba(244, 244, 244, 0.34)';
        ctx.beginPath();
        ctx.ellipse(
            Math.random() * S,
            Math.random() * S,
            12 + Math.random() * 34,
            8 + Math.random() * 24,
            Math.random() * Math.PI,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    return EXTREME_GFX_finalizeLinearTex(c, true, 16);
}

export function EXTREME_GFX_applyVehicleQualityToRoot(root, isPlayer = false, shadowsEnabled = true, quality = null, maxAniso = 16) {
    if (!root || typeof root.traverse !== 'function') return;
    const detailCfg = EXTREME_GFX_getVehicleDetailConfig(quality || undefined);
    const allowCast = Boolean(shadowsEnabled) && (isPlayer || detailCfg.rivalCastShadow);
    const envBoost = detailCfg.envMapBoost || 1.0;
    const targetAniso = Math.max(1, Math.min(maxAniso || 16, detailCfg.anisotropy || 8));
    const seenMats = new Set();

    root.traverse(obj => {
        if (!obj || !obj.isMesh) return;
        const isHelperOverlay = Boolean(obj.userData && (obj.userData.isContactAO || obj.userData.isVolumetricBeam));
        if (!isHelperOverlay && obj.renderOrder !== 12 && obj.geometry && obj.geometry.type !== 'PlaneGeometry') {
            if (obj.userData && obj.userData.baseCastShadow === undefined) {
                obj.userData.baseCastShadow = Boolean(obj.castShadow);
            }
            if (obj.userData && obj.userData.baseCastShadow) {
                obj.castShadow = allowCast;
            }
            obj.receiveShadow = false;
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let i = 0; i < mats.length; i++) {
            const m = mats[i];
            if (!m || seenMats.has(m)) continue;
            seenMats.add(m);
            if (typeof m.envMapIntensity === 'number') {
                if (!m.userData) m.userData = {};
                if (m.userData.baseEnvMapIntensity === undefined) {
                    m.userData.baseEnvMapIntensity = m.envMapIntensity;
                }
                m.envMapIntensity = m.userData.baseEnvMapIntensity * envBoost;
            }
            if (m.map && typeof m.map.anisotropy === 'number' && m.map.anisotropy !== targetAniso) {
                m.map.anisotropy = targetAniso;
                m.map.needsUpdate = true;
            }
        }
    });
}
