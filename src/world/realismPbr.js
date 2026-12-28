import { srgb } from '../data/catalog.js';

/* =====================================================================
   BORNEOTREK V4.2 — PASS 1: PROCEDURAL PBR, SKY PMREM & COLOR GRADE
   Pure procedural WebGL1/WebGL2 (GLSL ES 1.00) materials for Three.js r128.
   ===================================================================== */

const REALISM_PBR_TEXTURE_CACHE = new Map();
const REALISM_PBR_ENV_CACHE = new Map();
let REALISM_PBR_pmremGen = null;
let REALISM_PBR_pmremRenderer = null;

const REALISM_PBR_SURFACE_SPECS = {
    asphalt:      { size: 512, seed: 101, normalScale: 0.72, sobelStr: 2.35, baseMetal: 0.08, isRoad: true },
    dirt:         { size: 512, seed: 211, normalScale: 1.15, sobelStr: 4.10, baseMetal: 0.04, isRoad: true },
    gravel:       { size: 512, seed: 307, normalScale: 0.95, sobelStr: 3.45, baseMetal: 0.05, isRoad: true },
    rough_gravel: { size: 512, seed: 419, normalScale: 1.35, sobelStr: 4.95, baseMetal: 0.05, isRoad: true },
    rock:         { size: 256, seed: 523, normalScale: 1.05, sobelStr: 3.90, baseMetal: 0.06, isRoad: false },
    rubber:       { size: 256, seed: 641, normalScale: 0.55, sobelStr: 2.20, baseMetal: 0.04, isRoad: false }
};

const REALISM_PBR_WEATHER_GRADES = {
    dusk: {
        shadowTint: [0.93, 0.95, 1.07],
        highlightTint: [1.08, 1.01, 0.92],
        contrast: 1.06,
        sat: 1.07,
        exposure: 1.15
    },
    morning_mist: {
        shadowTint: [0.94, 0.98, 1.06],
        highlightTint: [1.05, 1.02, 0.96],
        contrast: 1.04,
        sat: 1.03,
        exposure: 1.12
    },
    tropical_rain: {
        shadowTint: [0.90, 0.95, 1.08],
        highlightTint: [1.03, 1.02, 0.98],
        contrast: 1.07,
        sat: 1.04,
        exposure: 1.09
    }
};

function REALISM_PBR_clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
}

function REALISM_PBR_lerp(a, b, t) {
    return a + (b - a) * t;
}

function REALISM_PBR_smoothstep(edge0, edge1, x) {
    const t = REALISM_PBR_clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
}

function REALISM_PBR_toCssColor(val, fallback) {
    if (typeof val === 'string' && val.length > 0) return val;
    if (typeof val === 'number' && Number.isFinite(val)) {
        return '#' + ((val >>> 0) & 0xffffff).toString(16).padStart(6, '0');
    }
    return fallback;
}

function REALISM_PBR_wrapDist1D(a, b) {
    const d = Math.abs(a - b) % 1.0;
    return d > 0.5 ? 1.0 - d : d;
}

function REALISM_PBR_gauss(dist, sigma) {
    const s = dist / sigma;
    return Math.exp(-0.5 * s * s);
}

function REALISM_PBR_hash2Periodic(ix, iy, px, py, seed) {
    const wx = ((ix % px) + px) % px;
    const wy = ((iy % py) + py) % py;
    let h = Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(seed, 1442695041);
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295.0;
}

function REALISM_PBR_valueNoisePeriodic(u, v, px, py, seed) {
    const x = u * px;
    const y = v * py;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3.0 - 2.0 * fx);
    const sy = fy * fy * (3.0 - 2.0 * fy);

    const n00 = REALISM_PBR_hash2Periodic(x0, y0, px, py, seed);
    const n10 = REALISM_PBR_hash2Periodic(x0 + 1, y0, px, py, seed);
    const n01 = REALISM_PBR_hash2Periodic(x0, y0 + 1, px, py, seed);
    const n11 = REALISM_PBR_hash2Periodic(x0 + 1, y0 + 1, px, py, seed);

    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
}

function REALISM_PBR_fbmPeriodic(u, v, basePx, basePy, octaves, seed) {
    let sum = 0.0;
    let amp = 0.5;
    let norm = 0.0;
    let px = basePx;
    let py = basePy;
    for (let i = 0; i < octaves; i++) {
        sum += REALISM_PBR_valueNoisePeriodic(u, v, px, py, seed + i * 37) * amp;
        norm += amp;
        px *= 2;
        py *= 2;
        amp *= 0.5;
    }
    return norm > 0.0 ? sum / norm : 0.0;
}

function REALISM_PBR_ridgeFbmPeriodic(u, v, basePx, basePy, octaves, seed) {
    let sum = 0.0;
    let amp = 0.5;
    let norm = 0.0;
    let px = basePx;
    let py = basePy;
    for (let i = 0; i < octaves; i++) {
        const n = REALISM_PBR_valueNoisePeriodic(u, v, px, py, seed + i * 53);
        const r = 1.0 - Math.abs(n * 2.0 - 1.0);
        sum += r * r * amp;
        norm += amp;
        px *= 2;
        py *= 2;
        amp *= 0.5;
    }
    return norm > 0.0 ? sum / norm : 0.0;
}

/* ---------------------------------------------------------------------
   1. Composable onBeforeCompile shader hook chain
   --------------------------------------------------------------------- */
export function REALISM_PBR_chainOnBeforeCompile(mat, tag, hookFn) {
    if (!mat || typeof hookFn !== 'function') return;
    if (!mat.userData) mat.userData = {};
    if (!Array.isArray(mat.userData._btShaderTags)) {
        mat.userData._btShaderTags = [];
    }
    if (mat.userData._btShaderTags.includes(tag)) return;
    mat.userData._btShaderTags.push(tag);

    const prevCompile = typeof mat.onBeforeCompile === 'function' ? mat.onBeforeCompile : null;
    mat.onBeforeCompile = function (shader, renderer) {
        if (prevCompile) prevCompile.call(this, shader, renderer);
        hookFn(shader, renderer, this);
    };
    mat.customProgramCacheKey = function () {
        const tags = (this.userData && Array.isArray(this.userData._btShaderTags))
            ? this.userData._btShaderTags.join('|')
            : '';
        return 'bt_v42_' + tags;
    };
    mat.needsUpdate = true;
}

/* ---------------------------------------------------------------------
   2. Tileable procedural heightfields, Sobel normal & roughness maps
   --------------------------------------------------------------------- */
function REALISM_PBR_buildHeightAndMask(kind, spec, isWet) {
    const S = spec.size;
    const seed = spec.seed;
    const heights = new Float32Array(S * S);
    const roughVals = new Float32Array(S * S);
    const puddleMask = new Float32Array(S * S);
    const twoPi = Math.PI * 2.0;

    for (let y = 0; y < S; y++) {
        const v = y / S;
        const wobA = Math.sin(v * twoPi) * 0.011 + Math.sin(v * twoPi * 2.0 + 1.4) * 0.005;
        const wobB = Math.cos(v * twoPi + 0.7) * 0.010 + Math.sin(v * twoPi * 3.0) * 0.004;

        for (let x = 0; x < S; x++) {
            const u = x / S;
            const idx = y * S + x;

            let h = 0.5;
            let rutMask = 0.0;
            let rough = 0.85;
            let puddle = 0.0;
            const puddleNoise = REALISM_PBR_fbmPeriodic(u, v, 3, 3, 3, seed + 91);

            if (kind === 'asphalt') {
                const aggCoarse = REALISM_PBR_fbmPeriodic(u, v, 18, 18, 4, seed);
                const aggFine = REALISM_PBR_valueNoisePeriodic(u, v, 96, 96, seed + 17);
                const streak = REALISM_PBR_fbmPeriodic(u, v, 16, 4, 2, seed + 29);

                // Subtle longitudinal worn tire paths
                const dL = REALISM_PBR_wrapDist1D(u, 0.24);
                const dR = REALISM_PBR_wrapDist1D(u, 0.76);
                const wear = Math.max(REALISM_PBR_gauss(dL, 0.085), REALISM_PBR_gauss(dR, 0.085));
                rutMask = wear;

                // Subtle patched hairline crack veins
                const crackField = Math.abs(REALISM_PBR_fbmPeriodic(u, v, 5, 5, 3, seed + 61) - 0.5);
                const crackPatch = REALISM_PBR_smoothstep(0.46, 0.68, REALISM_PBR_fbmPeriodic(u, v, 2, 2, 2, seed + 79));
                const crack = (1.0 - REALISM_PBR_smoothstep(0.0, 0.022, crackField)) * crackPatch;

                h = 0.52 + (aggCoarse - 0.5) * 0.34 + (aggFine - 0.5) * 0.22 + (streak - 0.5) * 0.08;
                h -= wear * 0.14;
                h -= crack * 0.34;
                h = REALISM_PBR_clamp(h, 0.0, 1.0);

                if (isWet) {
                    const damp = REALISM_PBR_lerp(0.26, 0.46, REALISM_PBR_clamp(h * 1.15 - wear * 0.22, 0.0, 1.0));
                    const pSig = puddleNoise * 0.62 + (1.0 - h) * 0.26 + wear * 0.40 + crack * 0.18;
                    puddle = REALISM_PBR_smoothstep(0.50, 0.67, pSig);
                    rough = REALISM_PBR_lerp(damp, 0.08, puddle);
                } else {
                    rough = REALISM_PBR_lerp(0.68, 0.84, REALISM_PBR_clamp(0.72 - wear * 0.55 + (aggCoarse - 0.5) * 0.45 + crack * 0.25, 0.0, 1.0));
                }
            } else if (kind === 'dirt') {
                // Tongod red laterite clay + 4 longitudinal 4x4 tire rut channels
                const clod = REALISM_PBR_fbmPeriodic(u, v, 10, 10, 4, seed);
                const chunk = REALISM_PBR_ridgeFbmPeriodic(u, v, 16, 16, 3, seed + 19);
                const soilFine = REALISM_PBR_fbmPeriodic(u, v, 44, 44, 2, seed + 41);
                const smear = REALISM_PBR_fbmPeriodic(u, v, 20, 6, 2, seed + 67);

                const rutCenters = [0.20 + wobA, 0.37 + wobB, 0.63 - wobB, 0.80 - wobA];
                let trough = 0.0;
                let berm = 0.0;
                for (let r = 0; r < 4; r++) {
                    const dist = REALISM_PBR_wrapDist1D(u, rutCenters[r]);
                    trough = Math.max(trough, REALISM_PBR_gauss(dist, 0.036));
                    const shoulder = REALISM_PBR_gauss(Math.abs(dist - 0.060), 0.022);
                    berm = Math.max(berm, shoulder);
                }
                const lug = 0.5 + 0.5 * Math.sin((v * 28.0 + u * 2.0) * twoPi);
                rutMask = REALISM_PBR_clamp(trough * 1.15, 0.0, 1.0);

                h = 0.50 + (clod - 0.5) * 0.34 + (chunk - 0.5) * 0.20 + (soilFine - 0.5) * 0.14 + (smear - 0.5) * 0.08;
                h = h - trough * 0.42 + berm * 0.24 - trough * lug * 0.05;
                h = REALISM_PBR_clamp(h, 0.0, 1.0);

                if (isWet) {
                    const ridgeWet = REALISM_PBR_smoothstep(0.48, 0.82, h);
                    const baseClay = REALISM_PBR_lerp(0.36, 0.72, REALISM_PBR_clamp(1.0 - rutMask * 0.85, 0.0, 1.0));
                    const dampDirt = REALISM_PBR_lerp(baseClay, 0.88, ridgeWet * (1.0 - rutMask * 0.72));
                    const pSig = puddleNoise * 0.48 + (1.0 - h) * 0.34 + rutMask * 0.56;
                    puddle = REALISM_PBR_smoothstep(0.55, 0.72, pSig);
                    rough = REALISM_PBR_lerp(dampDirt, 0.08, puddle);
                } else {
                    rough = REALISM_PBR_lerp(0.86, 0.94, REALISM_PBR_clamp(0.45 + (clod - 0.5) * 0.7 + berm * 0.35 - trough * 0.2, 0.0, 1.0));
                }
            } else if (kind === 'gravel') {
                const stones = REALISM_PBR_ridgeFbmPeriodic(u, v, 26, 26, 3, seed);
                const bed = REALISM_PBR_fbmPeriodic(u, v, 16, 16, 4, seed + 13);
                const grit = REALISM_PBR_fbmPeriodic(u, v, 64, 64, 2, seed + 47);

                const dL = REALISM_PBR_wrapDist1D(u, 0.27 + wobA * 0.7);
                const dR = REALISM_PBR_wrapDist1D(u, 0.73 - wobB * 0.7);
                const track = Math.max(REALISM_PBR_gauss(dL, 0.072), REALISM_PBR_gauss(dR, 0.072));
                const shoulder = Math.max(
                    REALISM_PBR_gauss(Math.abs(dL - 0.115), 0.042),
                    REALISM_PBR_gauss(Math.abs(dR - 0.115), 0.042)
                );
                rutMask = track;

                h = 0.48 + (stones - 0.5) * 0.38 + (bed - 0.5) * 0.22 + (grit - 0.5) * 0.16;
                h = h - track * 0.22 + shoulder * 0.12;
                h = REALISM_PBR_clamp(h, 0.0, 1.0);

                if (isWet) {
                    const dampStone = REALISM_PBR_lerp(0.29, 0.46, stones);
                    const dryishRidge = REALISM_PBR_lerp(dampStone, 0.78, REALISM_PBR_smoothstep(0.56, 0.88, h) * (1.0 - track * 0.75));
                    const pSig = puddleNoise * 0.54 + (1.0 - h) * 0.30 + track * 0.46;
                    puddle = REALISM_PBR_smoothstep(0.56, 0.73, pSig);
                    rough = REALISM_PBR_lerp(dryishRidge, 0.08, puddle);
                } else {
                    rough = REALISM_PBR_lerp(0.85, 0.94, REALISM_PBR_clamp(0.4 + stones * 0.45 + shoulder * 0.2 - track * 0.15, 0.0, 1.0));
                }
            } else if (kind === 'rough_gravel') {
                // OFF ROAD coarse angular cobble/shale + deep dual rut troughs
                const cobble = REALISM_PBR_ridgeFbmPeriodic(u, v, 14, 14, 4, seed);
                const boulders = REALISM_PBR_fbmPeriodic(u, v, 8, 8, 3, seed + 23);
                const shale = REALISM_PBR_ridgeFbmPeriodic(u, v, 34, 34, 3, seed + 59);

                const dL = REALISM_PBR_wrapDist1D(u, 0.26 + wobA * 1.1);
                const dR = REALISM_PBR_wrapDist1D(u, 0.74 - wobB * 1.1);
                const trough = Math.max(REALISM_PBR_gauss(dL, 0.056), REALISM_PBR_gauss(dR, 0.056));
                const berm = Math.max(
                    REALISM_PBR_gauss(Math.abs(dL - 0.105), 0.036),
                    REALISM_PBR_gauss(Math.abs(dR - 0.105), 0.036)
                );
                rutMask = trough;

                h = 0.48 + (cobble - 0.5) * 0.48 + (boulders - 0.5) * 0.26 + (shale - 0.5) * 0.22;
                h = h - trough * 0.40 + berm * 0.26;
                h = REALISM_PBR_clamp(h, 0.0, 1.0);

                if (isWet) {
                    const dampShale = REALISM_PBR_lerp(0.30, 0.46, cobble);
                    const highRock = REALISM_PBR_lerp(dampShale, 0.84, REALISM_PBR_smoothstep(0.54, 0.86, h) * (1.0 - trough * 0.8));
                    const pSig = puddleNoise * 0.48 + (1.0 - h) * 0.36 + trough * 0.54;
                    puddle = REALISM_PBR_smoothstep(0.56, 0.72, pSig);
                    rough = REALISM_PBR_lerp(highRock, 0.08, puddle);
                } else {
                    rough = REALISM_PBR_lerp(0.88, 0.96, REALISM_PBR_clamp(0.45 + cobble * 0.45 + berm * 0.2 - trough * 0.15, 0.0, 1.0));
                }
            } else if (kind === 'rock') {
                const ridge = REALISM_PBR_ridgeFbmPeriodic(u, v, 6, 6, 4, seed);
                const strataWarp = REALISM_PBR_fbmPeriodic(u, v, 4, 4, 2, seed + 19);
                const strata = 0.5 + 0.5 * Math.sin((v * 3.0 + strataWarp * 1.4) * twoPi);
                const pits = REALISM_PBR_fbmPeriodic(u, v, 28, 28, 2, seed + 61);

                h = 0.45 + (ridge - 0.5) * 0.62 + (strata - 0.5) * 0.18 + (pits - 0.5) * 0.16;
                h = REALISM_PBR_clamp(h, 0.0, 1.0);

                if (isWet) {
                    puddle = REALISM_PBR_smoothstep(0.58, 0.78, puddleNoise * 0.55 + (1.0 - h) * 0.45);
                    rough = REALISM_PBR_lerp(REALISM_PBR_lerp(0.32, 0.56, ridge), 0.14, puddle);
                } else {
                    rough = REALISM_PBR_lerp(0.84, 0.94, REALISM_PBR_clamp(0.4 + pits * 0.5 + ridge * 0.15, 0.0, 1.0));
                }
            } else {
                // rubber: circumferential tread ribs + chevron sipes + matte micro-grain
                const grain = REALISM_PBR_fbmPeriodic(u, v, 44, 44, 2, seed);
                const g1 = REALISM_PBR_gauss(REALISM_PBR_wrapDist1D(u, 0.22), 0.032);
                const g2 = REALISM_PBR_gauss(REALISM_PBR_wrapDist1D(u, 0.50), 0.028);
                const g3 = REALISM_PBR_gauss(REALISM_PBR_wrapDist1D(u, 0.78), 0.032);
                const groove = Math.max(g1, g2, g3);
                const chevron = Math.sin((v * 16.0 + Math.abs(u - 0.5) * 2.6) * twoPi);
                const sipe = 1.0 - REALISM_PBR_smoothstep(0.75, 0.98, Math.abs(chevron));

                h = 0.68 - groove * 0.48 - (1.0 - sipe) * 0.10 + (grain - 0.5) * 0.10;
                h = REALISM_PBR_clamp(h, 0.0, 1.0);

                if (isWet) {
                    puddle = groove * 0.55;
                    rough = REALISM_PBR_lerp(0.34, 0.52, REALISM_PBR_clamp(1.0 - groove * 0.65 + (grain - 0.5) * 0.2, 0.0, 1.0));
                    rough = REALISM_PBR_lerp(rough, 0.20, puddle);
                } else {
                    rough = REALISM_PBR_lerp(0.88, 0.93, REALISM_PBR_clamp(0.5 + (grain - 0.5) * 0.7, 0.0, 1.0));
                }
            }

            heights[idx] = h;
            roughVals[idx] = rough;
            puddleMask[idx] = puddle;
        }
    }

    return { heights, roughVals, puddleMask };
}

function REALISM_PBR_buildCanvasTexture(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.LinearEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.userData = { shared: true };
    tex.needsUpdate = true;
    return tex;
}

export function REALISM_PBR_getSurfacePack(kind, isWet = false) {
    const safeKind = REALISM_PBR_SURFACE_SPECS[kind] ? kind : 'asphalt';
    const wetFlag = Boolean(isWet);
    const cacheKey = safeKind + '_' + (wetFlag ? 'wet' : 'dry');
    const cached = REALISM_PBR_TEXTURE_CACHE.get(cacheKey);
    if (cached) return cached;

    if (typeof document === 'undefined' || typeof THREE === 'undefined') {
        return { normalMap: null, roughnessMap: null, puddleMaskTex: null, kind: safeKind, isWet: wetFlag };
    }

    const spec = REALISM_PBR_SURFACE_SPECS[safeKind];
    const S = spec.size;
    const { heights, roughVals, puddleMask } = REALISM_PBR_buildHeightAndMask(safeKind, spec, wetFlag);

    // 3x3 periodic Sobel normal map (flattened in wet puddle basins)
    const nCanvas = document.createElement('canvas');
    nCanvas.width = S;
    nCanvas.height = S;
    const nCtx = nCanvas.getContext('2d');
    const nImg = nCtx.createImageData(S, S);
    const nData = nImg.data;

    // Tileable grayscale roughness map
    const rCanvas = document.createElement('canvas');
    rCanvas.width = S;
    rCanvas.height = S;
    const rCtx = rCanvas.getContext('2d');
    const rImg = rCtx.createImageData(S, S);
    const rData = rImg.data;

    const baseStr = spec.sobelStr;
    for (let y = 0; y < S; y++) {
        const ym = (y - 1 + S) % S;
        const yp = (y + 1) % S;
        const rowM = ym * S;
        const rowC = y * S;
        const rowP = yp * S;

        for (let x = 0; x < S; x++) {
            const xm = (x - 1 + S) % S;
            const xp = (x + 1) % S;
            const idx = rowC + x;
            const o = idx * 4;

            const tl = heights[rowM + xm];
            const tc = heights[rowM + x];
            const tr = heights[rowM + xp];
            const ml = heights[rowC + xm];
            const mr = heights[rowC + xp];
            const bl = heights[rowP + xm];
            const bc = heights[rowP + x];
            const br = heights[rowP + xp];

            const gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
            const gy = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);

            const puddle = puddleMask[idx];
            const strEff = wetFlag ? baseStr * REALISM_PBR_lerp(1.0, 0.05, puddle) : baseStr;

            let nx = -gx * strEff;
            let ny = -gy * strEff;
            let nz = 1.0;
            const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
            nx *= invLen;
            ny *= invLen;
            nz *= invLen;

            nData[o] = REALISM_PBR_clamp(Math.round((nx * 0.5 + 0.5) * 255.0), 0, 255);
            nData[o + 1] = REALISM_PBR_clamp(Math.round((ny * 0.5 + 0.5) * 255.0), 0, 255);
            nData[o + 2] = REALISM_PBR_clamp(Math.round((nz * 0.5 + 0.5) * 255.0), 0, 255);
            nData[o + 3] = 255;

            const rByte = REALISM_PBR_clamp(Math.round(roughVals[idx] * 255.0), 0, 255);
            rData[o] = rByte;
            rData[o + 1] = rByte;
            rData[o + 2] = rByte;
            rData[o + 3] = 255;
        }
    }

    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const normalMap = REALISM_PBR_buildCanvasTexture(nCanvas);
    const roughnessMap = REALISM_PBR_buildCanvasTexture(rCanvas);

    const pack = {
        normalMap,
        roughnessMap,
        puddleMaskTex: roughnessMap,
        kind: safeKind,
        isWet: wetFlag
    };
    REALISM_PBR_TEXTURE_CACHE.set(cacheKey, pack);
    return pack;
}

export function REALISM_PBR_disposeTextureCache() {
    REALISM_PBR_TEXTURE_CACHE.forEach((pack) => {
        if (pack.normalMap && typeof pack.normalMap.dispose === 'function') {
            pack.normalMap.dispose();
        }
        if (pack.roughnessMap && typeof pack.roughnessMap.dispose === 'function') {
            pack.roughnessMap.dispose();
        }
    });
    REALISM_PBR_TEXTURE_CACHE.clear();
}

/* ---------------------------------------------------------------------
   3. Road & Terrain PBR Material Application + Wet Reflection Gating
   --------------------------------------------------------------------- */
export function REALISM_PBR_applyRoadSurfacePbr(mat, kind, opts = {}) {
    if (!mat) return;
    const safeKind = REALISM_PBR_SURFACE_SPECS[kind] ? kind : 'asphalt';
    const spec = REALISM_PBR_SURFACE_SPECS[safeKind];

    const weatherId = opts.weatherId || 'dusk';
    const isWet = weatherId === 'tropical_rain';
    const canUsePbr = opts.canUsePbr !== undefined ? Boolean(opts.canUsePbr) : true;
    const normalStrength = Number.isFinite(opts.normalStrength) ? opts.normalStrength : 1.0;
    const aniso = REALISM_PBR_clamp(Math.round(opts.anisotropy || 4), 1, 16);
    const wetMode = isWet ? (opts.wetReflectionsMode || 'off') : 'off';
    const reflIntensity = Number.isFinite(opts.wetReflectIntensity) ? opts.wetReflectIntensity : 0.0;

    if (canUsePbr) {
        mat.bumpMap = null;
        mat.bumpScale = 0;

        const pack = REALISM_PBR_getSurfacePack(safeKind, isWet);
        const mapsChanged = (mat.normalMap !== pack.normalMap || mat.roughnessMap !== pack.roughnessMap);

        mat.normalMap = pack.normalMap;
        mat.roughnessMap = pack.roughnessMap;
        mat.roughness = 1.0;

        const wetNormalMult = isWet ? 0.88 : 1.0;
        const nVal = spec.normalScale * normalStrength * wetNormalMult;
        if (mat.normalScale && typeof mat.normalScale.set === 'function') {
            mat.normalScale.set(nVal, nVal);
        }

        if (pack.normalMap && pack.normalMap.anisotropy !== aniso) {
            pack.normalMap.anisotropy = aniso;
            pack.normalMap.needsUpdate = true;
        }
        if (pack.roughnessMap && pack.roughnessMap.anisotropy !== aniso) {
            pack.roughnessMap.anisotropy = aniso;
            pack.roughnessMap.needsUpdate = true;
        }

        if (mapsChanged) {
            mat.needsUpdate = true;
        }
    }

    if (wetMode === 'ibl') {
        mat.metalness = safeKind === 'asphalt' ? 0.24 : 0.16;
        mat.envMapIntensity = (safeKind === 'asphalt' ? 1.55 : 1.25) * (reflIntensity || 1.0);
    } else if (wetMode === 'planar') {
        mat.metalness = safeKind === 'asphalt' ? 0.28 : 0.18;
        mat.envMapIntensity = (safeKind === 'asphalt' ? 1.65 : 1.35) * (reflIntensity || 1.0);
        if (
            spec.isRoad &&
            opts.planarReflector &&
            typeof opts.planarReflector.attachToRoadMaterial === 'function'
        ) {
            opts.planarReflector.attachToRoadMaterial(mat);
        }
    } else {
        mat.metalness = spec.baseMetal;
        mat.envMapIntensity = 0.32;
    }
}

/* ---------------------------------------------------------------------
   4. Procedural PMREMGenerator Environment Map from Weather Sky Palette
   --------------------------------------------------------------------- */
function REALISM_PBR_paintWeatherEnvCanvas(weatherCfg) {
    const W = 512;
    const H = 256;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const weatherId = (weatherCfg && weatherCfg.id) || 'dusk';
    const skyTop = REALISM_PBR_toCssColor(weatherCfg && weatherCfg.skyTop, '#0b1336');
    const skyMid = REALISM_PBR_toCssColor(weatherCfg && weatherCfg.skyMid, '#4c1d57');
    const skyHorizon = REALISM_PBR_toCssColor(weatherCfg && weatherCfg.skyHorizon, '#f97316');
    const skyBottom = REALISM_PBR_toCssColor(
        weatherCfg && (weatherCfg.skyBottom !== undefined ? weatherCfg.skyBottom : weatherCfg.fogColor),
        '#2a1b3d'
    );
    const hemiGround = REALISM_PBR_toCssColor(weatherCfg && weatherCfg.hemiGround, '#166534');
    const sunCss = REALISM_PBR_toCssColor(weatherCfg && weatherCfg.sunColor, '#ffa45b');
    const fillCss = REALISM_PBR_toCssColor(weatherCfg && weatherCfg.fillColor, '#818cf8');

    // Vertical sky-to-ground equirectangular base gradient
    const vGrad = ctx.createLinearGradient(0, 0, 0, H);
    vGrad.addColorStop(0.00, skyTop);
    vGrad.addColorStop(0.26, skyMid);
    vGrad.addColorStop(0.47, skyHorizon);
    vGrad.addColorStop(0.54, skyBottom);
    vGrad.addColorStop(0.76, hemiGround);
    vGrad.addColorStop(1.00, '#090e0c');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, W, H);

    // Horizon glow band tailored to weather mood
    const hBand = ctx.createLinearGradient(0, H * 0.38, 0, H * 0.56);
    if (weatherId === 'morning_mist') {
        hBand.addColorStop(0.0, 'rgba(226, 232, 240, 0.0)');
        hBand.addColorStop(0.55, 'rgba(248, 250, 252, 0.55)');
        hBand.addColorStop(1.0, 'rgba(124, 147, 166, 0.0)');
    } else if (weatherId === 'tropical_rain') {
        hBand.addColorStop(0.0, 'rgba(100, 116, 139, 0.0)');
        hBand.addColorStop(0.55, 'rgba(148, 163, 184, 0.42)');
        hBand.addColorStop(1.0, 'rgba(30, 41, 59, 0.0)');
    } else {
        hBand.addColorStop(0.0, 'rgba(249, 115, 22, 0.0)');
        hBand.addColorStop(0.52, 'rgba(253, 186, 116, 0.62)');
        hBand.addColorStop(1.0, 'rgba(42, 27, 61, 0.0)');
    }
    ctx.fillStyle = hBand;
    ctx.fillRect(0, H * 0.38, W, H * 0.18);

    // Upper sky specular highlight ribbon for crisp clearcoat car body reflections
    const upperSpec = ctx.createLinearGradient(0, H * 0.12, 0, H * 0.30);
    if (weatherId === 'morning_mist') {
        upperSpec.addColorStop(0.0, 'rgba(241, 245, 249, 0.0)');
        upperSpec.addColorStop(0.5, 'rgba(241, 245, 249, 0.38)');
        upperSpec.addColorStop(1.0, 'rgba(241, 245, 249, 0.0)');
    } else if (weatherId === 'tropical_rain') {
        upperSpec.addColorStop(0.0, 'rgba(186, 206, 228, 0.0)');
        upperSpec.addColorStop(0.5, 'rgba(203, 213, 225, 0.32)');
        upperSpec.addColorStop(1.0, 'rgba(186, 206, 228, 0.0)');
    } else {
        upperSpec.addColorStop(0.0, 'rgba(196, 181, 253, 0.0)');
        upperSpec.addColorStop(0.5, 'rgba(254, 215, 170, 0.32)');
        upperSpec.addColorStop(1.0, 'rgba(196, 181, 253, 0.0)');
    }
    ctx.fillStyle = upperSpec;
    ctx.fillRect(0, H * 0.12, W, H * 0.18);

    // Sun disc + opposite sky bounce glow
    const sunX = weatherId === 'morning_mist' ? W * 0.66 : (weatherId === 'tropical_rain' ? W * 0.62 : W * 0.72);
    const sunY = weatherId === 'morning_mist' ? H * 0.30 : (weatherId === 'tropical_rain' ? H * 0.33 : H * 0.43);
    const sunRad = weatherId === 'tropical_rain' ? 78 : (weatherId === 'morning_mist' ? 66 : 72);

    const sunGlow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, sunRad);
    if (weatherId === 'tropical_rain') {
        sunGlow.addColorStop(0.0, 'rgba(226, 232, 240, 0.85)');
        sunGlow.addColorStop(0.28, 'rgba(148, 163, 184, 0.45)');
        sunGlow.addColorStop(1.0, 'rgba(71, 85, 105, 0.0)');
    } else if (weatherId === 'morning_mist') {
        sunGlow.addColorStop(0.0, '#fffdf5');
        sunGlow.addColorStop(0.22, 'rgba(255, 238, 198, 0.85)');
        sunGlow.addColorStop(0.55, 'rgba(226, 232, 240, 0.35)');
        sunGlow.addColorStop(1.0, 'rgba(226, 232, 240, 0.0)');
    } else {
        sunGlow.addColorStop(0.0, '#fff7ed');
        sunGlow.addColorStop(0.18, sunCss);
        sunGlow.addColorStop(0.52, 'rgba(249, 115, 22, 0.42)');
        sunGlow.addColorStop(1.0, 'rgba(249, 115, 22, 0.0)');
    }
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, W, H);

    // Opposite-side cool/warm fill lobe
    const oppX = W * 0.24;
    const oppY = H * 0.32;
    const oppGlow = ctx.createRadialGradient(oppX, oppY, 4, oppX, oppY, 96);
    oppGlow.addColorStop(0.0, weatherId === 'tropical_rain' ? 'rgba(148, 163, 184, 0.35)' : 'rgba(165, 180, 252, 0.30)');
    oppGlow.addColorStop(0.5, 'rgba(100, 116, 139, 0.14)');
    oppGlow.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = oppGlow;
    ctx.fillRect(0, 0, W, H);

    // Subtle dark Borneo treeline ridge along equator for grounded door reflections
    ctx.fillStyle = weatherId === 'morning_mist' ? 'rgba(42, 62, 74, 0.45)' : 'rgba(15, 23, 28, 0.62)';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.53);
    for (let x = 0; x <= W; x += 8) {
        const u = x / W;
        const ridge = Math.sin(u * Math.PI * 6.0) * 5.0 + Math.cos(u * Math.PI * 14.0 + 0.8) * 2.5;
        ctx.lineTo(x, H * 0.505 + ridge);
    }
    ctx.lineTo(W, H * 0.54);
    ctx.closePath();
    ctx.fill();

    // Subtle extra sky highlight accent from fillCss for multi-tone clearcoat sheen
    ctx.fillStyle = fillCss;
    ctx.globalAlpha = weatherId === 'tropical_rain' ? 0.12 : 0.08;
    ctx.fillRect(0, H * 0.05, W, H * 0.10);
    ctx.globalAlpha = 1.0;

    return canvas;
}

export function REALISM_PBR_createWeatherEnvMap(renderer, weatherCfg) {
    if (!renderer || typeof THREE === 'undefined' || !THREE.PMREMGenerator) {
        return null;
    }

    const weatherId = (weatherCfg && weatherCfg.id) || 'dusk';

    // Reset cache if WebGL renderer instance changes
    if (REALISM_PBR_pmremRenderer !== renderer) {
        REALISM_PBR_disposeEnvCache();
        REALISM_PBR_pmremRenderer = renderer;
    }

    const existing = REALISM_PBR_ENV_CACHE.get(weatherId);
    if (existing && existing.texture) {
        return existing.texture;
    }

    let skyTex = null;

    const prevRt = typeof renderer.getRenderTarget === 'function' ? renderer.getRenderTarget() : null;
    const prevToneMapping = renderer.toneMapping;
    const prevAutoClear = renderer.autoClear;

    try {
        if (!REALISM_PBR_pmremGen) {
            REALISM_PBR_pmremGen = new THREE.PMREMGenerator(renderer);
            if (typeof REALISM_PBR_pmremGen.compileEquirectangularShader === 'function') {
                REALISM_PBR_pmremGen.compileEquirectangularShader();
            }
        }

        const canvas = REALISM_PBR_paintWeatherEnvCanvas(weatherCfg);
        skyTex = new THREE.CanvasTexture(canvas);
        skyTex.encoding = THREE.sRGBEncoding;
        if (THREE.EquirectangularReflectionMapping !== undefined) {
            skyTex.mapping = THREE.EquirectangularReflectionMapping;
        }
        skyTex.needsUpdate = true;

        const rt = REALISM_PBR_pmremGen.fromEquirectangular(skyTex);
        REALISM_PBR_ENV_CACHE.set(weatherId, { renderTarget: rt, texture: rt.texture });
        return rt.texture;
    } catch (_err) {
        return null;
    } finally {
        if (skyTex) skyTex.dispose();
        if (typeof renderer.setRenderTarget === 'function') renderer.setRenderTarget(prevRt);
        renderer.toneMapping = prevToneMapping;
        renderer.autoClear = prevAutoClear;
    }
}

export function REALISM_PBR_disposeEnvCache() {
    REALISM_PBR_ENV_CACHE.forEach((entry) => {
        if (entry && entry.renderTarget && typeof entry.renderTarget.dispose === 'function') {
            entry.renderTarget.dispose();
        }
    });
    REALISM_PBR_ENV_CACHE.clear();
    if (REALISM_PBR_pmremGen && typeof REALISM_PBR_pmremGen.dispose === 'function') {
        REALISM_PBR_pmremGen.dispose();
    }
    REALISM_PBR_pmremGen = null;
    REALISM_PBR_pmremRenderer = null;
}

/* ---------------------------------------------------------------------
   5. ACESFilmicToneMapping + Per-Weather Warm-Highlight / Cool-Shadow Grade
   --------------------------------------------------------------------- */
export const REALISM_PBR_gradeUniforms = (typeof THREE !== 'undefined' && THREE.Vector3)
    ? {
        uBtGradeShadowTint: { value: new THREE.Vector3(0.93, 0.95, 1.07) },
        uBtGradeHighlightTint: { value: new THREE.Vector3(1.08, 1.01, 0.92) },
        uBtGradeContrast: { value: 1.06 },
        uBtGradeSat: { value: 1.07 },
        uBtGradeEnabled: { value: 1.0 }
    }
    : {
        uBtGradeShadowTint: { value: { x: 0.93, y: 0.95, z: 1.07, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } },
        uBtGradeHighlightTint: { value: { x: 1.08, y: 1.01, z: 0.92, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } },
        uBtGradeContrast: { value: 1.06 },
        uBtGradeSat: { value: 1.07 },
        uBtGradeEnabled: { value: 1.0 }
    };

export function REALISM_PBR_getWeatherGrade(weatherId, quality) {
    const preset = REALISM_PBR_WEATHER_GRADES[weatherId] || REALISM_PBR_WEATHER_GRADES.dusk;
    return {
        weatherId: REALISM_PBR_WEATHER_GRADES[weatherId] ? weatherId : 'dusk',
        quality: quality || 'medium',
        shadowTint: preset.shadowTint.slice(),
        highlightTint: preset.highlightTint.slice(),
        contrast: preset.contrast,
        sat: preset.sat,
        exposure: preset.exposure,
        enabled: 1.0
    };
}

export function REALISM_PBR_applyToneAndColorGrade(renderer, weatherId, quality, exposureOffset = 0) {
    const grade = REALISM_PBR_getWeatherGrade(weatherId, quality);
    const offset = Number.isFinite(exposureOffset) ? exposureOffset : 0;

    if (renderer && typeof THREE !== 'undefined') {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMappingExposure = grade.exposure + offset;
    }

    REALISM_PBR_gradeUniforms.uBtGradeShadowTint.value.set(
        grade.shadowTint[0],
        grade.shadowTint[1],
        grade.shadowTint[2]
    );
    REALISM_PBR_gradeUniforms.uBtGradeHighlightTint.value.set(
        grade.highlightTint[0],
        grade.highlightTint[1],
        grade.highlightTint[2]
    );
    REALISM_PBR_gradeUniforms.uBtGradeContrast.value = grade.contrast;
    REALISM_PBR_gradeUniforms.uBtGradeSat.value = grade.sat;
    REALISM_PBR_gradeUniforms.uBtGradeEnabled.value = grade.enabled;

    return grade;
}

export function REALISM_PBR_attachColorGrade(material) {
    if (!material) return;
    REALISM_PBR_chainOnBeforeCompile(material, 'grade', (shader) => {
        if (!shader || !shader.fragmentShader) return;
        if (!shader.fragmentShader.includes('#include <tonemapping_fragment>')) return;

        shader.uniforms.uBtGradeShadowTint = REALISM_PBR_gradeUniforms.uBtGradeShadowTint;
        shader.uniforms.uBtGradeHighlightTint = REALISM_PBR_gradeUniforms.uBtGradeHighlightTint;
        shader.uniforms.uBtGradeContrast = REALISM_PBR_gradeUniforms.uBtGradeContrast;
        shader.uniforms.uBtGradeSat = REALISM_PBR_gradeUniforms.uBtGradeSat;
        shader.uniforms.uBtGradeEnabled = REALISM_PBR_gradeUniforms.uBtGradeEnabled;

        if (!shader.fragmentShader.includes('uBtGradeShadowTint')) {
            const decl = [
                'uniform vec3 uBtGradeShadowTint;',
                'uniform vec3 uBtGradeHighlightTint;',
                'uniform float uBtGradeContrast;',
                'uniform float uBtGradeSat;',
                'uniform float uBtGradeEnabled;',
                ''
            ].join('\n');
            shader.fragmentShader = shader.fragmentShader.replace(
                /void\s+main\s*\(\s*(?:void\s*)?\)/,
                (match) => decl + match
            );
        }

        const gradeBlock = [
            '#include <tonemapping_fragment>',
            'if (uBtGradeEnabled > 0.5) {',
            '    float btLuma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));',
            '    float btHiMask = smoothstep(0.18, 0.85, btLuma);',
            '    vec3 btTint = mix(uBtGradeShadowTint, uBtGradeHighlightTint, btHiMask);',
            '    vec3 btGraded = gl_FragColor.rgb * btTint;',
            '    btGraded = (btGraded - 0.18) * uBtGradeContrast + 0.18;',
            '    btGraded = max(btGraded, vec3(0.0));',
            '    float btGradedLuma = dot(btGraded, vec3(0.2126, 0.7152, 0.0722));',
            '    btGraded = mix(vec3(btGradedLuma), btGraded, uBtGradeSat);',
            '    gl_FragColor.rgb = max(btGraded, vec3(0.0));',
            '}'
        ].join('\n');

        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <tonemapping_fragment>',
            gradeBlock
        );
    });
}

/* ---------------------------------------------------------------------
   6. Wet-Road Planar & IBL Reflection Pass (EXTREME / ULTRA Rain)
   --------------------------------------------------------------------- */
export class REALISM_PBR_WetPlanarReflector {
    constructor(initialRes = 512) {
        const res = REALISM_PBR_clamp(Math.round(initialRes || 512), 256, 1024);
        this.resolution = res;
        this.rt = null;
        this.reflectCam = null;
        this._forward = null;
        this._lookPt = null;
        this._camPos = null;
        this._camQuat = null;
        this._camUp = null;
        this._drawSize = null;

        if (typeof THREE !== 'undefined') {
            this.rt = new THREE.WebGLRenderTarget(res, res, {
                format: THREE.RGBAFormat,
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                depthBuffer: true,
                // Three.js r128: depthBuffer: true with stencilBuffer: false allocates 16-bit DEPTH_COMPONENT16,
                // whereas stencilBuffer: true allocates 24-bit DEPTH_STENCIL/DEPTH24_STENCIL8 (256x more precision).
                stencilBuffer: true
            });
            this.rt.texture.encoding = THREE.sRGBEncoding;

            this.reflectCam = new THREE.PerspectiveCamera();
            this._forward = new THREE.Vector3();
            this._lookPt = new THREE.Vector3();
            this._camPos = new THREE.Vector3();
            this._camQuat = new THREE.Quaternion();
            this._camUp = new THREE.Vector3(0, 1, 0);
            this._drawSize = new THREE.Vector2(1280, 720);

            const skyReflCol = srgb(0x64748b);
            if (typeof skyReflCol.multiplyScalar === 'function') {
                skyReflCol.multiplyScalar(0.85);
            }

            this.uniforms = {
                uBtPlanarReflectTex: { value: this.rt.texture },
                uBtPlanarReflectStrength: { value: 0.0 },
                uBtPlanarIblBoost: { value: 0.0 },
                uBtPlanarInvViewport: { value: new THREE.Vector2(1.0 / 1280.0, 1.0 / 720.0) },
                uBtPlanarSkyReflectColor: { value: skyReflCol }
            };
        } else {
            this.uniforms = {
                uBtPlanarReflectTex: { value: null },
                uBtPlanarReflectStrength: { value: 0.0 },
                uBtPlanarIblBoost: { value: 0.0 },
                uBtPlanarInvViewport: { value: { x: 1.0 / 1280.0, y: 1.0 / 720.0, set(x, y) { this.x = x; this.y = y; } } },
                uBtPlanarSkyReflectColor: { value: { r: 0.14, g: 0.19, b: 0.25 } }
            };
        }
    }

    attachToRoadMaterial(mat) {
        if (!mat) return;
        const uniforms = this.uniforms;
        REALISM_PBR_chainOnBeforeCompile(mat, 'wet_refl', (shader) => {
            if (!shader || !shader.fragmentShader) return;
            if (!shader.fragmentShader.includes('#include <lights_fragment_end>')) return;

            shader.uniforms.uBtPlanarReflectTex = uniforms.uBtPlanarReflectTex;
            shader.uniforms.uBtPlanarReflectStrength = uniforms.uBtPlanarReflectStrength;
            shader.uniforms.uBtPlanarIblBoost = uniforms.uBtPlanarIblBoost;
            shader.uniforms.uBtPlanarInvViewport = uniforms.uBtPlanarInvViewport;
            shader.uniforms.uBtPlanarSkyReflectColor = uniforms.uBtPlanarSkyReflectColor;

            if (!shader.fragmentShader.includes('uBtPlanarReflectTex')) {
                const decl = [
                    'uniform sampler2D uBtPlanarReflectTex;',
                    'uniform float uBtPlanarReflectStrength;',
                    'uniform float uBtPlanarIblBoost;',
                    'uniform vec2 uBtPlanarInvViewport;',
                    'uniform vec3 uBtPlanarSkyReflectColor;',
                    ''
                ].join('\n');
                shader.fragmentShader = shader.fragmentShader.replace(
                    /void\s+main\s*\(\s*(?:void\s*)?\)/,
                    (match) => decl + match
                );
            }

            const reflBlock = [
                '#include <lights_fragment_end>',
                '{',
                '    float btWetMask = smoothstep(0.46, 0.09, roughnessFactor);',
                '    float btFresnel = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6);',
                '    if (uBtPlanarReflectStrength > 0.001) {',
                '        vec2 btScrUv = gl_FragCoord.xy * uBtPlanarInvViewport;',
                '        vec2 btPert = normal.xz * 0.022;',
                '        vec2 btReflUv = vec2(',
                '            clamp(btScrUv.x + btPert.x, 0.004, 0.996),',
                '            clamp(1.0 - btScrUv.y + btPert.y, 0.004, 0.996)',
                '        );',
                '        vec3 reflRgb = texture2D(uBtPlanarReflectTex, btReflUv).rgb;',
                '        vec3 reflLin = pow(max(reflRgb, vec3(0.0)), vec3(2.2));',
                '        reflectedLight.indirectSpecular += reflLin * btWetMask * (0.28 + 0.72 * btFresnel) * uBtPlanarReflectStrength;',
                '    }',
                '    if (uBtPlanarIblBoost > 0.001) {',
                '        reflectedLight.indirectSpecular += uBtPlanarSkyReflectColor * btWetMask * (0.18 + 0.82 * btFresnel) * uBtPlanarIblBoost;',
                '    }',
                '}'
            ].join('\n');

            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <lights_fragment_end>',
                reflBlock
            );
        });
    }

    setResolution(res) {
        const next = REALISM_PBR_clamp(Math.round(res || 512), 256, 1024);
        if (next === this.resolution) return;
        this.resolution = next;
        if (this.rt && typeof this.rt.setSize === 'function') {
            this.rt.setSize(next, next);
        }
    }

    update(renderer, scene, mainCamera, planeY, hiddenRoadMeshes, opts = {}) {
        if (!renderer) return;

        let bufW = 0;
        let bufH = 0;
        if (this._drawSize && typeof renderer.getDrawingBufferSize === 'function') {
            renderer.getDrawingBufferSize(this._drawSize);
            bufW = this._drawSize.x;
            bufH = this._drawSize.y;
        }
        if ((bufW <= 0 || bufH <= 0) && renderer.domElement) {
            bufW = renderer.domElement.width || 1280;
            bufH = renderer.domElement.height || 720;
        }
        if (bufW <= 0) bufW = 1280;
        if (bufH <= 0) bufH = 720;
        this.uniforms.uBtPlanarInvViewport.value.set(1.0 / bufW, 1.0 / bufH);

        if (opts && opts.skyReflectColor !== undefined && this.uniforms.uBtPlanarSkyReflectColor.value.copy) {
            this.uniforms.uBtPlanarSkyReflectColor.value.copy(srgb(opts.skyReflectColor));
        }

        if (!opts || !opts.planarEnabled || !this.rt || !this.reflectCam || !scene || !mainCamera) {
            this.uniforms.uBtPlanarReflectStrength.value = 0.0;
            this.uniforms.uBtPlanarIblBoost.value = (opts && opts.iblEnabled)
                ? ((opts.wetReflectIntensity || 1.0) * 0.55)
                : 0.0;
            return;
        }

        this.uniforms.uBtPlanarReflectStrength.value = (opts.wetReflectIntensity || 1.35) * 0.72;
        this.uniforms.uBtPlanarIblBoost.value = 0.25;

        const meshList = Array.isArray(hiddenRoadMeshes) ? hiddenRoadMeshes : [];
        const prevVisible = new Array(meshList.length);
        for (let i = 0; i < meshList.length; i++) {
            const m = meshList[i];
            if (m) {
                prevVisible[i] = m.visible;
                m.visible = false;
            }
        }

        const prevRt = typeof renderer.getRenderTarget === 'function' ? renderer.getRenderTarget() : null;
        const prevShadowAuto = renderer.shadowMap ? renderer.shadowMap.autoUpdate : false;
        const prevShadowNeedsUpdate = renderer.shadowMap ? renderer.shadowMap.needsUpdate : false;
        if (renderer.shadowMap) {
            renderer.shadowMap.autoUpdate = false;
            renderer.shadowMap.needsUpdate = false;
        }

        try {
            const py = Number.isFinite(planeY) ? planeY : 0.0;
            if (typeof mainCamera.getWorldPosition === 'function') {
                mainCamera.getWorldPosition(this._camPos);
            } else {
                this._camPos.copy(mainCamera.position);
            }
            if (typeof mainCamera.getWorldDirection === 'function') {
                mainCamera.getWorldDirection(this._forward);
            } else {
                this._forward.set(0, 0, -1).applyQuaternion(mainCamera.quaternion);
            }
            if (typeof mainCamera.getWorldQuaternion === 'function') {
                mainCamera.getWorldQuaternion(this._camQuat);
                this._camUp.set(0, 1, 0).applyQuaternion(this._camQuat);
            } else {
                this._camUp.copy(mainCamera.up);
            }

            this._lookPt.copy(this._camPos).addScaledVector(this._forward, 40.0);
            this._lookPt.y = 2.0 * py - this._lookPt.y;

            this.reflectCam.position.set(
                this._camPos.x,
                2.0 * py - this._camPos.y,
                this._camPos.z
            );
            this.reflectCam.up.set(-this._camUp.x, this._camUp.y, -this._camUp.z);
            if (this.reflectCam.up.lengthSq() > 1e-6) {
                this.reflectCam.up.normalize();
            } else {
                this.reflectCam.up.set(0, 1, 0);
            }
            this.reflectCam.fov = mainCamera.fov;
            this.reflectCam.aspect = mainCamera.aspect;
            this.reflectCam.near = mainCamera.near;
            this.reflectCam.far = Math.min(mainCamera.far, 1800.0);
            this.reflectCam.lookAt(this._lookPt);
            this.reflectCam.updateMatrixWorld();
            this.reflectCam.updateProjectionMatrix();

            renderer.setRenderTarget(this.rt);
            renderer.clear();
            renderer.render(scene, this.reflectCam);
        } finally {
            if (typeof renderer.setRenderTarget === 'function') {
                renderer.setRenderTarget(prevRt);
            }
            if (renderer.shadowMap) {
                renderer.shadowMap.autoUpdate = prevShadowAuto;
                renderer.shadowMap.needsUpdate = prevShadowNeedsUpdate;
            }
            for (let i = 0; i < meshList.length; i++) {
                const m = meshList[i];
                if (m) m.visible = prevVisible[i];
            }
        }
    }

    dispose() {
        if (this.rt && typeof this.rt.dispose === 'function') {
            this.rt.dispose();
        }
        this.rt = null;
    }
}
