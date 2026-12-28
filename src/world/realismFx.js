/* =====================================================================
   VERSION 4.2 — WHEEL PARTICLES, SPEED FX & RADIAL MOTION BLUR
   All top-level identifiers use REALISM_FX_* prefixes for flat-IIFE
   bundling safety (build.py -> dist/bundle.js).
   GLSL ES 1.00 only (WebGL1 + WebGL2 compatible). Three.js r128.
   ===================================================================== */

import { srgb } from '../data/catalog.js';
import { EXTREME_GFX_getProfile } from './extremeGraphics.js';

const REALISM_FX_TEX_SIZE = 128;

const REALISM_FX_PARTICLE_VERT = `
attribute vec3 aOrigin;
attribute vec3 aVel;
attribute vec4 aParams;
attribute vec3 aColor;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
    vUv = uv;
    vColor = aColor;

    vec4 mvOrigin = viewMatrix * vec4(aOrigin, 1.0);
    vec2 vView = (viewMatrix * vec4(aVel, 0.0)).xy;
    float vLen = length(vView);

    vec2 upDir;
    if (vLen < 0.15) {
        float c = cos(aParams.w);
        float s = sin(aParams.w);
        upDir = vec2(-s, c);
    } else {
        upDir = vView / vLen;
    }
    vec2 rightDir = vec2(upDir.y, -upDir.x);

    float size = aParams.x;
    float stretch = 1.0 + clamp(vLen * aParams.z, 0.0, 3.2);
    vec2 local = vec2(position.x * size, position.y * size * stretch);
    mvOrigin.xy += rightDir * local.x + upDir * local.y;

    float distFade = 1.0 - smoothstep(45.0, 220.0, -mvOrigin.z);
    vAlpha = aParams.y * distFade;
    gl_Position = projectionMatrix * mvOrigin;
}
`;

const REALISM_FX_PARTICLE_FRAG = `
uniform sampler2D uMap;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
    vec4 tex = texture2D(uMap, vUv);
    float a = tex.a * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(tex.rgb * vColor, a);
}
`;

const REALISM_FX_BLUR_VERT = `
varying vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const REALISM_FX_BLUR_FRAG = `
uniform sampler2D tDiffuse;
uniform float uStrength;
uniform float uSamples;
uniform vec2 uCenter;
uniform float uChromatic;

varying vec2 vUv;

void main() {
    vec2 delta = vUv - uCenter;
    float dist = length(delta);
    float mask = smoothstep(0.18, 0.72, dist);
    float sampleCount = clamp(uSamples, 1.0, 14.0);
    vec2 dir = delta * (uStrength * mask * 0.055);

    vec4 acc = vec4(0.0);
    float totalW = 0.0;
    for (int i = 0; i < 14; i++) {
        if (float(i) >= sampleCount) break;
        float frac = sampleCount > 1.0 ? float(i) / (sampleCount - 1.0) : 0.0;
        float w = 1.0 - frac * 0.55;
        vec2 sampleUv = clamp(vUv - dir * frac, 0.001, 0.999);
        acc += texture2D(tDiffuse, sampleUv) * w;
        totalW += w;
    }

    vec3 col = acc.rgb / max(0.001, totalW);
    if (uChromatic > 0.0001) {
        vec2 caShift = delta * (uChromatic * mask);
        float r = texture2D(tDiffuse, clamp(vUv + caShift, 0.001, 0.999)).r;
        float b = texture2D(tDiffuse, clamp(vUv - caShift, 0.001, 0.999)).b;
        float mixAmt = clamp(mask * 0.65, 0.0, 0.65);
        col.r = mix(col.r, r, mixAmt);
        col.b = mix(col.b, b, mixAmt);
    }

    gl_FragColor = vec4(col, 1.0);
}
`;

function REALISM_FX_clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
}

function REALISM_FX_randSeeded(state) {
    const next = (Math.imul(state.s, 1664525) + 1013904223) >>> 0;
    state.s = next;
    return next / 4294967296;
}

// Convert catalog srgb() color back into display-encoded RGB for raw ShaderMaterial output
// (Three.js r128 ShaderMaterial samples sRGB textures directly and skips outputEncoding).
function REALISM_FX_toDisplayColor(hex) {
    const lin = srgb(hex);
    if (lin && typeof lin.clone === 'function') {
        const out = lin.clone();
        if (typeof out.convertLinearToSRGB === 'function') {
            out.convertLinearToSRGB();
        }
        return [out.r, out.g, out.b];
    }
    const r = ((hex >> 16) & 255) / 255;
    const g = ((hex >> 8) & 255) / 255;
    const b = (hex & 255) / 255;
    return [r, g, b];
}

const REALISM_FX_COLORS = Object.freeze({
    dustOchre: REALISM_FX_toDisplayColor(0xc9b293),
    dustShale: REALISM_FX_toDisplayColor(0xb2a596),
    dustLaterite: REALISM_FX_toDisplayColor(0xc67c4e),
    mudLaterite: REALISM_FX_toDisplayColor(0x9a411a),
    mudDark: REALISM_FX_toDisplayColor(0x6b2f15),
    mistRain: REALISM_FX_toDisplayColor(0xdcebf7),
    mistRiver: REALISM_FX_toDisplayColor(0xa6ecf5),
    mistFoam: REALISM_FX_toDisplayColor(0xeefbff),
    smokeScrub: REALISM_FX_toDisplayColor(0xd3d9e2)
});

function REALISM_FX_createSpriteTexture(kind) {
    if (typeof document === 'undefined' || typeof THREE === 'undefined') return null;
    const size = REALISM_FX_TEX_SIZE;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const half = size * 0.5;
    const rng = { s: kind === 'dust' ? 14021 : (kind === 'mud' ? 49107 : 83219) };

    ctx.clearRect(0, 0, size, size);

    if (kind === 'dust') {
        // Soft billowing multi-puff mineral gravel dust
        const puffs = [
            { x: 0, y: 0, r: 48, a: 0.44 },
            { x: -16, y: -8, r: 34, a: 0.36 },
            { x: 18, y: -5, r: 32, a: 0.34 },
            { x: -10, y: 15, r: 30, a: 0.30 },
            { x: 14, y: 14, r: 31, a: 0.28 },
            { x: 2, y: -18, r: 28, a: 0.26 }
        ];
        for (let i = 0; i < puffs.length; i++) {
            const p = puffs[i];
            const g = ctx.createRadialGradient(half + p.x, half + p.y, 2, half + p.x, half + p.y, p.r);
            g.addColorStop(0.0, `rgba(255, 252, 246, ${p.a})`);
            g.addColorStop(0.52, `rgba(240, 234, 224, ${p.a * 0.55})`);
            g.addColorStop(1.0, 'rgba(224, 216, 204, 0.0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(half + p.x, half + p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
        // Smooth radial envelope so edges never clip against ClampToEdgeWrapping
        ctx.globalCompositeOperation = 'destination-in';
        const env = ctx.createRadialGradient(half, half, 6, half, half, half - 4);
        env.addColorStop(0.0, 'rgba(255,255,255,1.0)');
        env.addColorStop(0.68, 'rgba(255,255,255,0.78)');
        env.addColorStop(1.0, 'rgba(255,255,255,0.0)');
        ctx.fillStyle = env;
        ctx.fillRect(0, 0, size, size);
        ctx.globalCompositeOperation = 'source-over';

        // Fine mineral grit speckles
        for (let i = 0; i < 65; i++) {
            const ang = REALISM_FX_randSeeded(rng) * Math.PI * 2;
            const rad = Math.sqrt(REALISM_FX_randSeeded(rng)) * 46;
            const sx = half + Math.cos(ang) * rad;
            const sy = half + Math.sin(ang) * rad;
            const sr = 0.8 + REALISM_FX_randSeeded(rng) * 1.9;
            const shade = 200 + Math.floor(REALISM_FX_randSeeded(rng) * 50);
            const alpha = (0.18 + REALISM_FX_randSeeded(rng) * 0.30) * (1 - rad / 54);
            ctx.fillStyle = `rgba(${shade}, ${shade - 8}, ${shade - 16}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (kind === 'mud') {
        // Soft droplet halo behind ragged laterite splatter
        const halo = ctx.createRadialGradient(half, half, 4, half, half, 54);
        halo.addColorStop(0.0, 'rgba(245, 224, 212, 0.56)');
        halo.addColorStop(0.55, 'rgba(220, 185, 168, 0.24)');
        halo.addColorStop(1.0, 'rgba(180, 140, 120, 0.0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(half, half, 54, 0, Math.PI * 2);
        ctx.fill();

        // Organic ragged splatter cluster
        for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + (REALISM_FX_randSeeded(rng) - 0.5) * 0.4;
            const dist = 4 + REALISM_FX_randSeeded(rng) * 20;
            const bx = half + Math.cos(ang) * dist;
            const by = half + Math.sin(ang) * dist;
            const rx = 7 + REALISM_FX_randSeeded(rng) * 12;
            const ry = 5 + REALISM_FX_randSeeded(rng) * 10;
            const tone = 190 + Math.floor(REALISM_FX_randSeeded(rng) * 58);
            const g = ctx.createRadialGradient(bx, by, 1, bx, by, Math.max(rx, ry));
            g.addColorStop(0.0, `rgba(${tone}, ${Math.floor(tone * 0.88)}, ${Math.floor(tone * 0.82)}, 0.92)`);
            g.addColorStop(0.7, `rgba(${Math.floor(tone * 0.72)}, ${Math.floor(tone * 0.58)}, ${Math.floor(tone * 0.52)}, 0.65)`);
            g.addColorStop(1.0, 'rgba(120, 90, 75, 0.0)');
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(REALISM_FX_randSeeded(rng) * Math.PI);
            ctx.scale(1.0, ry / rx);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Flung satellite mud droplets kept cleanly inside canvas bounds
        for (let i = 0; i < 24; i++) {
            const ang = REALISM_FX_randSeeded(rng) * Math.PI * 2;
            const dist = 24 + REALISM_FX_randSeeded(rng) * 28;
            const dx = half + Math.cos(ang) * dist;
            const dy = half + Math.sin(ang) * dist;
            const dr = 1.6 + REALISM_FX_randSeeded(rng) * 3.8;
            const edgeAlpha = REALISM_FX_clamp(1 - (dist - 18) / 40, 0.15, 0.9);
            ctx.fillStyle = `rgba(218, 192, 178, ${edgeAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(dx, dy, dr, dr * (0.65 + REALISM_FX_randSeeded(rng) * 0.7), ang, 0, Math.PI * 2);
            ctx.fill();
        }
    } else {
        // Elongated translucent water-spray / mist puff with soft specular sheen
        ctx.save();
        ctx.translate(half, half);
        ctx.scale(0.68, 1.0);
        const outer = ctx.createRadialGradient(0, 0, 2, 0, 0, 58);
        outer.addColorStop(0.0, 'rgba(255, 255, 255, 0.62)');
        outer.addColorStop(0.38, 'rgba(242, 250, 255, 0.42)');
        outer.addColorStop(0.72, 'rgba(222, 240, 252, 0.15)');
        outer.addColorStop(1.0, 'rgba(210, 234, 248, 0.0)');
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.fill();

        const sheen = ctx.createRadialGradient(-8, -14, 1, -4, -10, 30);
        sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0.75)');
        sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
        sheen.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
        ctx.fillStyle = sheen;
        ctx.beginPath();
        ctx.arc(-4, -10, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < 32; i++) {
            const x = half + (REALISM_FX_randSeeded(rng) - 0.5) * 44;
            const y = half + (REALISM_FX_randSeeded(rng) - 0.5) * 92;
            const dNorm = Math.hypot((x - half) / 34, (y - half) / 56);
            if (dNorm > 0.92) continue;
            const r = 1.0 + REALISM_FX_randSeeded(rng) * 2.2;
            ctx.fillStyle = `rgba(255, 255, 255, ${(0.22 + (1 - dNorm) * 0.35).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(x, y, r * 0.7, r * 1.4, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.userData = { shared: true };
    tex.needsUpdate = true;
    return tex;
}

function REALISM_FX_createKindPool(scene, kind, tex, maxCount) {
    const baseGeo = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.setIndex(baseGeo.index.clone());
    geo.setAttribute('position', baseGeo.attributes.position.clone());
    geo.setAttribute('uv', baseGeo.attributes.uv.clone());
    baseGeo.dispose();

    const originArr = new Float32Array(maxCount * 3);
    const velArr = new Float32Array(maxCount * 3);
    const paramsArr = new Float32Array(maxCount * 4);
    const colorArr = new Float32Array(maxCount * 3);

    const aOrigin = new THREE.InstancedBufferAttribute(originArr, 3);
    const aVel = new THREE.InstancedBufferAttribute(velArr, 3);
    const aParams = new THREE.InstancedBufferAttribute(paramsArr, 4);
    const aColor = new THREE.InstancedBufferAttribute(colorArr, 3);

    if (typeof THREE.DynamicDrawUsage !== 'undefined') {
        if (typeof aOrigin.setUsage === 'function') aOrigin.setUsage(THREE.DynamicDrawUsage);
        if (typeof aVel.setUsage === 'function') aVel.setUsage(THREE.DynamicDrawUsage);
        if (typeof aParams.setUsage === 'function') aParams.setUsage(THREE.DynamicDrawUsage);
        if (typeof aColor.setUsage === 'function') aColor.setUsage(THREE.DynamicDrawUsage);
    }

    geo.setAttribute('aOrigin', aOrigin);
    geo.setAttribute('aVel', aVel);
    geo.setAttribute('aParams', aParams);
    geo.setAttribute('aColor', aColor);
    geo.instanceCount = 0;

    const mat = new THREE.ShaderMaterial({
        uniforms: {
            uMap: { value: tex }
        },
        vertexShader: REALISM_FX_PARTICLE_VERT,
        fragmentShader: REALISM_FX_PARTICLE_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 8;
    mesh.visible = false;
    mesh.name = `realism_fx_${kind}_pool`;
    if (scene && typeof scene.add === 'function') {
        scene.add(mesh);
    }

    return {
        kind,
        tex,
        geo,
        mat,
        mesh,
        maxCount,
        count: 0,
        lastCount: 0,
        originArr,
        velArr,
        paramsArr,
        colorArr,
        aOrigin,
        aVel,
        aParams,
        aColor,
        px: new Float32Array(maxCount),
        py: new Float32Array(maxCount),
        pz: new Float32Array(maxCount),
        vx: new Float32Array(maxCount),
        vy: new Float32Array(maxCount),
        vz: new Float32Array(maxCount),
        age: new Float32Array(maxCount),
        life: new Float32Array(maxCount),
        baseSize: new Float32Array(maxCount),
        endSize: new Float32Array(maxCount),
        baseAlpha: new Float32Array(maxCount),
        stretch: new Float32Array(maxCount),
        spin: new Float32Array(maxCount),
        spinVel: new Float32Array(maxCount),
        gravity: new Float32Array(maxCount),
        drag: new Float32Array(maxCount),
        fadePow: new Float32Array(maxCount),
        cr: new Float32Array(maxCount),
        cg: new Float32Array(maxCount),
        cb: new Float32Array(maxCount)
    };
}

export class REALISM_FX_WheelParticlePool {
    constructor(scene, maxPerKind = 320) {
        this.scene = scene || null;
        this.maxPerKind = Math.max(16, Math.floor(Number(maxPerKind) || 320));
        this.enabled = false;
        this.maxActiveTotal = 0;
        this.rateMult = 0;
        this.trailMult = 0;

        this.textures = {
            dust: REALISM_FX_createSpriteTexture('dust'),
            mud: REALISM_FX_createSpriteTexture('mud'),
            mist: REALISM_FX_createSpriteTexture('mist')
        };

        this.pools = {
            dust: REALISM_FX_createKindPool(scene, 'dust', this.textures.dust, this.maxPerKind),
            mud: REALISM_FX_createKindPool(scene, 'mud', this.textures.mud, this.maxPerKind),
            mist: REALISM_FX_createKindPool(scene, 'mist', this.textures.mist, this.maxPerKind)
        };
        this.poolList = [this.pools.dust, this.pools.mud, this.pools.mist];
    }

    setQuality(quality) {
        const prof = EXTREME_GFX_getProfile(quality);
        this.enabled = Boolean(prof && prof.wheelParticlesEnabled);
        this.maxActiveTotal = (prof && prof.wheelParticleMax) ? prof.wheelParticleMax : 0;
        this.rateMult = (prof && prof.wheelParticleRate) ? prof.wheelParticleRate : 0;
        this.trailMult = (prof && prof.wheelParticleTrailMult) ? prof.wheelParticleTrailMult : 0;
        if (!this.enabled) {
            this.clear();
        }
    }

    getActiveCount() {
        return this.pools.dust.count + this.pools.mud.count + this.pools.mist.count;
    }

    _pushOne(pool, x, y, z, vx, vy, vz, life, baseSize, endSize, baseAlpha, stretch, spin, spinVel, gravity, drag, fadePow, col) {
        if (pool.count >= pool.maxCount) return false;
        const i = pool.count;
        pool.px[i] = x;
        pool.py[i] = y;
        pool.pz[i] = z;
        pool.vx[i] = vx;
        pool.vy[i] = vy;
        pool.vz[i] = vz;
        pool.age[i] = 0;
        pool.life[i] = life;
        pool.baseSize[i] = baseSize;
        pool.endSize[i] = endSize;
        pool.baseAlpha[i] = baseAlpha;
        pool.stretch[i] = stretch;
        pool.spin[i] = spin;
        pool.spinVel[i] = spinVel;
        pool.gravity[i] = gravity;
        pool.drag[i] = drag;
        pool.fadePow[i] = fadePow;
        const tint = 0.9 + Math.random() * 0.2;
        pool.cr[i] = REALISM_FX_clamp(col[0] * tint, 0, 1);
        pool.cg[i] = REALISM_FX_clamp(col[1] * tint, 0, 1);
        pool.cb[i] = REALISM_FX_clamp(col[2] * tint, 0, 1);
        pool.count = i + 1;
        return true;
    }

    _emitWheelBurst(kind, rawCount, pos, forward, right, up, dirSign, hw, hl, rearOnly, spec) {
        const pool = this.pools[kind];
        if (!pool || rawCount <= 0) return;

        let activeTotal = this.getActiveCount();
        if (activeTotal >= this.maxActiveTotal || pool.count >= pool.maxCount) return;

        const lifeMult = Math.max(0.75, 0.28 + this.trailMult * 0.72);
        const count = Math.floor(rawCount) + (Math.random() < (rawCount - Math.floor(rawCount)) ? 1 : 0);

        for (let n = 0; n < count; n++) {
            if (activeTotal >= this.maxActiveTotal || pool.count >= pool.maxCount) break;
            const side = Math.random() < 0.5 ? -1 : 1;
            const isRear = rearOnly || Math.random() < 0.76;
            const zOff = (isRear ? -hl * 0.68 : hl * 0.58) + (Math.random() - 0.5) * 0.45;
            const xOff = side * hw * (0.86 + Math.random() * 0.18);
            const yOff = 0.16 + Math.random() * spec.spawnH;

            const px = pos.x + right.x * xOff + forward.x * zOff + up.x * yOff;
            const py = pos.y + right.y * xOff + forward.y * zOff + up.y * yOff;
            const pz = pos.z + right.z * xOff + forward.z * zOff + up.z * yOff;

            const backSpd = (spec.backMin + Math.random() * spec.backVar) * dirSign;
            const sideSpd = side * (spec.sideMin + Math.random() * spec.sideVar) + (Math.random() - 0.5) * spec.sideJitter;
            const upSpd = spec.upMin + Math.random() * spec.upVar;

            const vx = -forward.x * backSpd + right.x * sideSpd + up.x * upSpd;
            const vy = -forward.y * backSpd + right.y * sideSpd + up.y * upSpd;
            const vz = -forward.z * backSpd + right.z * sideSpd + up.z * upSpd;

            const life = (spec.lifeMin + Math.random() * spec.lifeVar) * lifeMult;
            const baseSize = spec.sizeMin + Math.random() * spec.sizeVar;
            const endSize = baseSize * (spec.growMin + Math.random() * spec.growVar);
            const col = (spec.altColor && Math.random() < 0.42) ? spec.altColor : spec.color;

            const ok = this._pushOne(
                pool,
                px, py, pz,
                vx, vy, vz,
                life,
                baseSize,
                endSize,
                spec.alpha * (0.85 + Math.random() * 0.28),
                spec.stretch * (0.85 + Math.random() * 0.35),
                Math.random() * Math.PI * 2,
                (Math.random() - 0.5) * spec.spinRate,
                spec.gravity,
                spec.drag,
                spec.fadePow,
                col
            );
            if (ok) activeTotal++;
        }
    }

    spawnWheelPlume(opts) {
        if (!this.enabled || !opts) return;
        const speed = Number(opts.speed) || 0;
        const absSpeed = Math.abs(speed);
        if (absSpeed < 3.5) return;

        const pos = opts.pos;
        if (!pos) return;
        const forward = opts.forward || { x: 0, y: 0, z: 1 };
        const right = opts.right || { x: 1, y: 0, z: 0 };
        const up = opts.up || { x: 0, y: 1, z: 0 };
        const dt = REALISM_FX_clamp(Number(opts.dt) || 0.016, 0.001, 0.05);
        const dirSign = speed >= 0 ? 1 : -1;

        const lateralSlip = Math.abs(Number(opts.lateralSlip) || 0);
        const surfaceType = String(opts.surfaceType || 'asphalt').toLowerCase();
        const mudFactor = REALISM_FX_clamp(Number(opts.mudFactor) || 0, 0, 1);
        const offRoadGrip = Number.isFinite(opts.offRoadGrip) ? opts.offRoadGrip : 65;
        const offGripNorm = REALISM_FX_clamp((offRoadGrip - 30) / 70, 0, 1);
        const churnBoost = 1.0 + (1.0 - offGripNorm) * 0.85;

        const weatherId = String(opts.weatherId || 'clear').toLowerCase();
        const isWetWeather = weatherId === 'tropical_rain' || weatherId === 'rain' || weatherId === 'monsoon' || weatherId === 'storm';
        const isRiver = surfaceType === 'river' || surfaceType === 'water';
        const isRoughGravel = surfaceType === 'rough_gravel';
        const isGravel = surfaceType === 'gravel' || isRoughGravel;
        const isDirt = surfaceType === 'dirt' || surfaceType === 'mud';
        const isAsphalt = !isRiver && !isGravel && !isDirt;

        const hw = Math.max(0.55, Number(opts.halfWidth) || 0.95);
        const hl = Math.max(0.9, Number(opts.halfLength) || 1.9);
        const isPlayer = Boolean(opts.isPlayer);

        const speedT = REALISM_FX_clamp((absSpeed - 3.5) / 36, 0, 1.45);
        const slipT = REALISM_FX_clamp(lateralSlip / 5.0, 0, 1.5);
        const wheelspinFactor = 1.0 + slipT * 0.95 + (1.0 - offGripNorm) * (isDirt || isGravel ? 0.45 : 0.08);
        const sizeScale = (0.85 + speedT * 0.35 + slipT * 0.22) * (0.9 + (1.0 - offGripNorm) * 0.25);
        const frameScale = dt * 60 * this.rateMult * (0.45 + this.trailMult * 0.55) * (isPlayer ? 1.0 : 0.58);

        // Tropical rain: velocity-stretched mist trails even on asphalt
        if (isWetWeather && !isRiver) {
            const rainBoost = isAsphalt ? 0.95 : 1.35;
            this._emitWheelBurst(
                'mist',
                frameScale * (0.45 + speedT * 1.15 + slipT * 0.45) * rainBoost,
                pos, forward, right, up, dirSign, hw, hl, isAsphalt,
                {
                    spawnH: 0.24,
                    backMin: 4.5 + speedT * 9.5,
                    backVar: 5.5,
                    sideMin: 0.35,
                    sideVar: 1.4,
                    sideJitter: 0.9,
                    upMin: 1.2 + speedT * 1.4,
                    upVar: 2.1,
                    lifeMin: 0.38,
                    lifeVar: 0.26,
                    sizeMin: 0.72 * sizeScale,
                    sizeVar: 0.45 * sizeScale,
                    growMin: 2.0,
                    growVar: 1.2,
                    alpha: isAsphalt ? 0.34 : 0.44,
                    stretch: 0.085 + slipT * 0.025,
                    spinRate: 1.6,
                    gravity: 1.8,
                    drag: 2.1,
                    fadePow: 1.35,
                    color: REALISM_FX_COLORS.mistRain,
                    altColor: REALISM_FX_COLORS.mistFoam
                }
            );
        }

        if (isRiver) {
            // Bright turquoise / white mist spray + wide side rooster-tails
            this._emitWheelBurst(
                'mist',
                frameScale * (0.95 + speedT * 1.85 + slipT * 0.65) * (0.9 + churnBoost * 0.25),
                pos, forward, right, up, dirSign, hw, hl, false,
                {
                    spawnH: 0.35,
                    backMin: 3.5 + speedT * 8.0,
                    backVar: 6.5,
                    sideMin: 2.6 + speedT * 2.8,
                    sideVar: 3.4,
                    sideJitter: 1.1,
                    upMin: 2.8 + speedT * 3.0,
                    upVar: 3.8,
                    lifeMin: 0.42,
                    lifeVar: 0.34,
                    sizeMin: 0.85 * sizeScale,
                    sizeVar: 0.65 * sizeScale,
                    growMin: 2.1,
                    growVar: 1.35,
                    alpha: 0.56,
                    stretch: 0.095 + speedT * 0.025,
                    spinRate: 2.4,
                    gravity: 9.8,
                    drag: 1.5,
                    fadePow: 1.45,
                    color: REALISM_FX_COLORS.mistRiver,
                    altColor: REALISM_FX_COLORS.mistFoam
                }
            );
        } else if (isDirt) {
            // Borneo laterite mud splatter + warm red-brown dust haze
            const mudWeight = (0.55 + mudFactor * 0.85) * (isWetWeather ? 1.4 : 1.0) * churnBoost;
            this._emitWheelBurst(
                'mud',
                frameScale * (0.48 + speedT * 0.95 + slipT * 0.85) * mudWeight,
                pos, forward, right, up, dirSign, hw, hl, true,
                {
                    spawnH: 0.25,
                    backMin: 3.2 + speedT * 6.5,
                    backVar: 5.0,
                    sideMin: 0.8,
                    sideVar: 2.3 + slipT * 1.4,
                    sideJitter: 1.4,
                    upMin: 2.4 + speedT * 2.5,
                    upVar: 3.2,
                    lifeMin: 0.34,
                    lifeVar: 0.26,
                    sizeMin: 0.48 * sizeScale,
                    sizeVar: 0.38 * sizeScale,
                    growMin: 1.45,
                    growVar: 0.85,
                    alpha: 0.72,
                    stretch: 0.055 + slipT * 0.02,
                    spinRate: 4.2,
                    gravity: 14.5,
                    drag: 1.15,
                    fadePow: 1.25,
                    color: REALISM_FX_COLORS.mudLaterite,
                    altColor: REALISM_FX_COLORS.mudDark
                }
            );

            const dustWeight = (isWetWeather ? 0.45 : 1.0) * churnBoost * wheelspinFactor;
            this._emitWheelBurst(
                'dust',
                frameScale * (0.36 + speedT * 0.72 + slipT * 0.55) * dustWeight,
                pos, forward, right, up, dirSign, hw, hl, true,
                {
                    spawnH: 0.34,
                    backMin: 2.0 + speedT * 4.2,
                    backVar: 3.6,
                    sideMin: 0.4,
                    sideVar: 1.6,
                    sideJitter: 1.1,
                    upMin: 1.0 + speedT * 1.1,
                    upVar: 1.8,
                    lifeMin: 0.58,
                    lifeVar: 0.42,
                    sizeMin: 0.92 * sizeScale,
                    sizeVar: 0.58 * sizeScale,
                    growMin: 2.2,
                    growVar: 1.4,
                    alpha: isWetWeather ? 0.28 : 0.42,
                    stretch: 0.024,
                    spinRate: 1.9,
                    gravity: 0.5,
                    drag: 2.35,
                    fadePow: 1.5,
                    color: REALISM_FX_COLORS.dustLaterite,
                    altColor: REALISM_FX_COLORS.dustOchre
                }
            );
        } else if (isGravel) {
            // Coarse ochre-shale dust plumes + chipped grit streaks
            const roughBoost = isRoughGravel ? 1.48 : 1.0;
            const gravelDust = (isWetWeather ? 0.58 : 1.0) * roughBoost * churnBoost * wheelspinFactor;
            this._emitWheelBurst(
                'dust',
                frameScale * (0.5 + speedT * 0.95 + slipT * 0.75) * gravelDust,
                pos, forward, right, up, dirSign, hw, hl, false,
                {
                    spawnH: 0.32,
                    backMin: 2.8 + speedT * 5.2,
                    backVar: 4.5,
                    sideMin: 0.65,
                    sideVar: 2.1,
                    sideJitter: 1.3,
                    upMin: 1.3 + speedT * 1.5,
                    upVar: 2.2,
                    lifeMin: 0.55,
                    lifeVar: 0.40,
                    sizeMin: 0.88 * sizeScale,
                    sizeVar: 0.60 * sizeScale,
                    growMin: 2.1,
                    growVar: 1.35,
                    alpha: isWetWeather ? 0.30 : (isRoughGravel ? 0.48 : 0.40),
                    stretch: 0.028 + (isRoughGravel ? 0.012 : 0),
                    spinRate: 2.2,
                    gravity: 1.1,
                    drag: 2.25,
                    fadePow: 1.5,
                    color: isRoughGravel ? REALISM_FX_COLORS.dustShale : REALISM_FX_COLORS.dustOchre,
                    altColor: isRoughGravel ? REALISM_FX_COLORS.dustOchre : REALISM_FX_COLORS.dustShale
                }
            );

            // Chipped grit streaks flung fast off rough gravel or low offRoadGrip rigs
            const gritCount = frameScale * (0.28 + speedT * 0.48 + slipT * 0.55) * roughBoost * churnBoost;
            this._emitWheelBurst(
                'mud',
                gritCount,
                pos, forward, right, up, dirSign, hw, hl, true,
                {
                    spawnH: 0.22,
                    backMin: 4.8 + speedT * 8.2,
                    backVar: 5.5,
                    sideMin: 0.9,
                    sideVar: 2.5,
                    sideJitter: 1.5,
                    upMin: 2.2 + speedT * 2.2,
                    upVar: 3.1,
                    lifeMin: 0.26,
                    lifeVar: 0.18,
                    sizeMin: 0.30 * sizeScale,
                    sizeVar: 0.24 * sizeScale,
                    growMin: 1.1,
                    growVar: 0.4,
                    alpha: 0.62,
                    stretch: 0.072,
                    spinRate: 5.8,
                    gravity: 18.0,
                    drag: 0.9,
                    fadePow: 1.2,
                    color: REALISM_FX_COLORS.dustShale,
                    altColor: REALISM_FX_COLORS.mudDark
                }
            );
        } else if (isAsphalt && lateralSlip > 1.7) {
            // Subtle tire-scrub mist / smoke on hard cornering or drifts
            const scrubT = REALISM_FX_clamp((lateralSlip - 1.7) / 4.2, 0.08, 1.3);
            this._emitWheelBurst(
                'mist',
                frameScale * (0.35 + scrubT * 0.95) * wheelspinFactor,
                pos, forward, right, up, dirSign, hw, hl, true,
                {
                    spawnH: 0.20,
                    backMin: 1.8 + speedT * 3.0,
                    backVar: 2.8,
                    sideMin: 0.4,
                    sideVar: 1.2,
                    sideJitter: 0.8,
                    upMin: 0.65,
                    upVar: 1.1,
                    lifeMin: 0.42,
                    lifeVar: 0.30,
                    sizeMin: 0.62 * sizeScale,
                    sizeVar: 0.38 * sizeScale,
                    growMin: 2.2,
                    growVar: 1.1,
                    alpha: 0.30,
                    stretch: 0.042,
                    spinRate: 1.8,
                    gravity: -0.45,
                    drag: 2.6,
                    fadePow: 1.45,
                    color: REALISM_FX_COLORS.smokeScrub,
                    altColor: null
                }
            );
        }
    }

    update(dt) {
        const safeDt = REALISM_FX_clamp(Number(dt) || 0, 0, 0.05);
        for (let k = 0; k < this.poolList.length; k++) {
            const p = this.poolList[k];
            let i = 0;
            while (i < p.count) {
                const age = p.age[i] + safeDt;
                const life = p.life[i];
                if (age >= life) {
                    const last = p.count - 1;
                    if (i !== last) {
                        p.px[i] = p.px[last];
                        p.py[i] = p.py[last];
                        p.pz[i] = p.pz[last];
                        p.vx[i] = p.vx[last];
                        p.vy[i] = p.vy[last];
                        p.vz[i] = p.vz[last];
                        p.age[i] = p.age[last];
                        p.life[i] = p.life[last];
                        p.baseSize[i] = p.baseSize[last];
                        p.endSize[i] = p.endSize[last];
                        p.baseAlpha[i] = p.baseAlpha[last];
                        p.stretch[i] = p.stretch[last];
                        p.spin[i] = p.spin[last];
                        p.spinVel[i] = p.spinVel[last];
                        p.gravity[i] = p.gravity[last];
                        p.drag[i] = p.drag[last];
                        p.fadePow[i] = p.fadePow[last];
                        p.cr[i] = p.cr[last];
                        p.cg[i] = p.cg[last];
                        p.cb[i] = p.cb[last];
                    }
                    p.count = last;
                    continue;
                }

                p.age[i] = age;
                const damp = Math.exp(-p.drag[i] * safeDt);
                const vx = p.vx[i] * damp;
                const vy = p.vy[i] * damp - p.gravity[i] * safeDt;
                const vz = p.vz[i] * damp;
                p.vx[i] = vx;
                p.vy[i] = vy;
                p.vz[i] = vz;

                const px = p.px[i] + vx * safeDt;
                const py = p.py[i] + vy * safeDt;
                const pz = p.pz[i] + vz * safeDt;
                p.px[i] = px;
                p.py[i] = py;
                p.pz[i] = pz;

                const spin = p.spin[i] + p.spinVel[i] * safeDt;
                p.spin[i] = spin;

                const t = REALISM_FX_clamp(age / life, 0, 1);
                const fadeIn = Math.min(1, t / 0.14);
                const fadeOut = Math.pow(Math.max(0, 1 - t), p.fadePow[i]);
                const alpha = p.baseAlpha[i] * fadeIn * fadeOut;
                const invT = 1 - t;
                const size = p.baseSize[i] + (p.endSize[i] - p.baseSize[i]) * (1 - invT * invT);

                const i3 = i * 3;
                const i4 = i * 4;
                p.originArr[i3] = px;
                p.originArr[i3 + 1] = py;
                p.originArr[i3 + 2] = pz;
                p.velArr[i3] = vx;
                p.velArr[i3 + 1] = vy;
                p.velArr[i3 + 2] = vz;
                p.paramsArr[i4] = size;
                p.paramsArr[i4 + 1] = alpha;
                p.paramsArr[i4 + 2] = p.stretch[i];
                p.paramsArr[i4 + 3] = spin;
                p.colorArr[i3] = p.cr[i];
                p.colorArr[i3 + 1] = p.cg[i];
                p.colorArr[i3 + 2] = p.cb[i];
                i++;
            }

            if (p.count > 0 || p.lastCount > 0) {
                p.aOrigin.needsUpdate = true;
                p.aVel.needsUpdate = true;
                p.aParams.needsUpdate = true;
                p.aColor.needsUpdate = true;
                p.geo.instanceCount = p.count;
                p.mesh.visible = p.count > 0;
                p.lastCount = p.count;
            }
        }
    }

    clear() {
        for (let k = 0; k < this.poolList.length; k++) {
            const p = this.poolList[k];
            p.count = 0;
            p.lastCount = 0;
            if (p.geo) p.geo.instanceCount = 0;
            if (p.mesh) p.mesh.visible = false;
        }
    }

    dispose(scene) {
        this.clear();
        const targetScene = scene || this.scene;
        for (let k = 0; k < this.poolList.length; k++) {
            const p = this.poolList[k];
            if (p.mesh && targetScene && typeof targetScene.remove === 'function') {
                targetScene.remove(p.mesh);
            }
            if (p.geo) p.geo.dispose();
            if (p.mat) p.mat.dispose();
            if (p.tex) p.tex.dispose();
            p.mesh = null;
            p.geo = null;
            p.mat = null;
            p.tex = null;
        }
        this.poolList = [];
        this.textures = {};
        this.scene = null;
    }
}

export function REALISM_FX_computeSpeedEffect(speedMs, nitroState, shockwaveTimer, quality) {
    const prof = EXTREME_GFX_getProfile(quality);
    if (!prof || !prof.motionBlurTier) {
        return { blurStrength: 0, fovKick: 0, samples: 0, chromatic: 0 };
    }
    const kmh = Math.max(0, (Number(speedMs) || 0) * 3.6);
    const speedT = Math.max(0, Math.min(1, (kmh - 118) / 92));
    const nitroT = shockwaveTimer > 0
        ? 1.0
        : (nitroState === 2 ? 0.92 : (nitroState === 1 ? 0.58 : 0));
    const combined = Math.max(speedT, nitroT);
    return {
        blurStrength: combined * (prof.motionBlurStrength || 0),
        fovKick: (speedT * 4.8 + nitroT * 5.8) * (prof.fovKickMult || 0),
        samples: prof.motionBlurSamples || 0,
        chromatic: prof.motionBlurTier >= 3 ? combined * 0.0045 : 0
    };
}

export class REALISM_FX_RadialBlurPass {
    constructor(w = 1280, h = 720) {
        const safeW = Math.max(1, Math.floor(Number(w) || 1280));
        const safeH = Math.max(1, Math.floor(Number(h) || 720));

        this.rt = new THREE.WebGLRenderTarget(safeW, safeH, {
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            format: THREE.RGBAFormat,
            encoding: THREE.sRGBEncoding,
            depthBuffer: true,
            // Three.js r128: depthBuffer: true with stencilBuffer: false allocates 16-bit DEPTH_COMPONENT16,
            // whereas stencilBuffer: true allocates 24-bit DEPTH_STENCIL/DEPTH24_STENCIL8 (256x more precision),
            // preventing answer-gate Z-fighting/banding at >118 km/h.
            stencilBuffer: true
        });
        if (this.rt.texture) {
            this.rt.texture.encoding = THREE.sRGBEncoding;
        }

        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.scene = new THREE.Scene();
        this.quadGeo = new THREE.PlaneGeometry(2, 2);
        this.quadMat = new THREE.ShaderMaterial({
            uniforms: {
                tDiffuse: { value: this.rt.texture },
                uStrength: { value: 0.0 },
                uSamples: { value: 0.0 },
                uCenter: { value: new THREE.Vector2(0.5, 0.46) },
                uChromatic: { value: 0.0 }
            },
            vertexShader: REALISM_FX_BLUR_VERT,
            fragmentShader: REALISM_FX_BLUR_FRAG,
            toneMapped: false,
            depthTest: false,
            depthWrite: false
        });
        this.quadMesh = new THREE.Mesh(this.quadGeo, this.quadMat);
        this.quadMesh.frustumCulled = false;
        this.scene.add(this.quadMesh);
        this._tmpSize = new THREE.Vector2(safeW, safeH);
    }

    resize(w, h, dpr = 1) {
        if (!this.rt) return;
        const safeDpr = Math.max(0.5, Number(dpr) || 1);
        const rw = Math.max(1, Math.floor((Number(w) || 1280) * safeDpr));
        const rh = Math.max(1, Math.floor((Number(h) || 720) * safeDpr));
        if (this.rt.width !== rw || this.rt.height !== rh) {
            this.rt.setSize(rw, rh);
        }
    }

    render(renderer, scene, camera, blurOpts) {
        if (!renderer || !scene || !camera) return;
        if (!this.rt || !this.quadMat || !blurOpts || blurOpts.blurStrength <= 0.004 || blurOpts.samples <= 0) {
            renderer.render(scene, camera);
            return;
        }

        if (typeof renderer.getDrawingBufferSize === 'function') {
            renderer.getDrawingBufferSize(this._tmpSize);
            const bufW = Math.max(1, Math.floor(this._tmpSize.x || 1));
            const bufH = Math.max(1, Math.floor(this._tmpSize.y || 1));
            if (this.rt.width !== bufW || this.rt.height !== bufH) {
                this.rt.setSize(bufW, bufH);
            }
        }

        const u = this.quadMat.uniforms;
        u.tDiffuse.value = this.rt.texture;
        u.uStrength.value = blurOpts.blurStrength;
        u.uSamples.value = Math.min(14, Math.max(1, blurOpts.samples));
        u.uChromatic.value = blurOpts.chromatic || 0;

        try {
            renderer.setRenderTarget(this.rt);
            renderer.render(scene, camera);
            renderer.setRenderTarget(null);
            renderer.render(this.scene, this.camera);
        } finally {
            renderer.setRenderTarget(null);
        }
    }

    dispose() {
        if (this.rt) {
            this.rt.dispose();
            this.rt = null;
        }
        if (this.quadGeo) {
            this.quadGeo.dispose();
            this.quadGeo = null;
        }
        if (this.quadMat) {
            this.quadMat.dispose();
            this.quadMat = null;
        }
        this.quadMesh = null;
        this.scene = null;
        this.camera = null;
    }
}
