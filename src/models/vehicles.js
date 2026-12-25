import { srgb } from '../data/catalog.js';
import { createTritonSideDecalTexture, createEmblemTexture, createPlateTexture } from '../world/textures.js';
import { addOemConformalLamp, addOemRoundHeadlamp } from './lamps.js';
import { V4_LAMP_attachVehicleOverlays } from './lampOverlays.js';
import {
    EXTREME_GFX_getVehicleDetailConfig,
    EXTREME_GFX_applyVehicleQualityToRoot
} from '../world/extremeGraphics.js';

/* =====================================================================
   BESPOKE SCULPTED MALAYSIAN 3D VEHICLE BUILDER (21 HOMOLOGATED MODELS)
   - Multi-section tapered 3D sculpting:
     1) Tapered Lower Nose & Bumper (~88% shoulder width, angled cheeks,
        hood power-dome, separate lower valance/skid plate)
     2) Full-Width Flared Fender Shoulders & Bed/Trunk (100% width with
        concentric semicircular absarc wheel arches & matte flares)
     3) Separate Tumblehome Greenhouse Cabin (~78% roof width, raked
        A-pillars, flush specular MeshPhysicalMaterial glass, B/C pillars)
   - Every THREE.ExtrudeGeometry calls .center() for strict X = 0 symmetry
     and is positioned explicitly along Y/Z.
   - Front/rear grilles, badges, and 0.015m LED DRL/taillight TubeGeometry
     sit cleanly proud (+0.015m+) with dark recessed backing plates.
   ===================================================================== */

const tritonDecalTex = createTritonSideDecalTexture();
const emblemTexCache = {};

function getEmblemTex(brand) {
    if (emblemTexCache[brand]) return emblemTexCache[brand];
    const builtin = new Set(['toyota', 'isuzu', 'mitsubishi', 'byd', 'ford', 'proton', 'perodua']);
    if (builtin.has(brand)) {
        emblemTexCache[brand] = createEmblemTexture(brand);
        return emblemTexCache[brand];
    }

    // Custom high-contrast sRGB badges & heritage grille wordmarks for new challengers
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);

    if (brand === 'ford_raptor') {
        ctx.fillStyle = '#e5e7eb';
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 8;
        ctx.font = '900 108px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText('F O R D', 256, 98);
        ctx.fillText('F O R D', 256, 98);
    } else if (brand === 'toyota_heritage') {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 84px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TOYOTA', 256, 98);
    } else if (brand === 'gr_badge') {
        ctx.fillStyle = '#111827';
        ctx.fillRect(46, 36, 420, 120);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(58, 48, 194, 96);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(256, 48, 198, 96);
        ctx.fillStyle = '#111827';
        ctx.font = 'italic 900 84px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('G', 155, 100);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('R', 355, 100);
    } else if (brand === 'suzuki') {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '900 116px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', 256, 100);
    } else if (brand === 'tank') {
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(192, 22);
        ctx.lineTo(320, 22);
        ctx.lineTo(338, 126);
        ctx.lineTo(256, 174);
        ctx.lineTo(174, 126);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 72px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('T', 256, 96);
    } else if (brand === 'omoda') {
        ctx.fillStyle = '#f1f5f9';
        ctx.font = '800 62px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('O M O D A', 256, 98);
    } else if (brand === 'honda') {
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 12;
        ctx.strokeRect(184, 28, 144, 136);
        ctx.fillStyle = '#f1f5f9';
        ctx.font = '900 108px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', 256, 100);
    } else if (brand === 'rs_badge') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(110, 40, 292, 112);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 78px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('RS', 256, 100);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    emblemTexCache[brand] = tex;
    return tex;
}

let cachedTireShadowTex = null;
function getTireContactShadowTex() {
    if (cachedTireShadowTex) return cachedTireShadowTex;
    const S = 128;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.05, S * 0.5, S * 0.5, S * 0.48);
    g.addColorStop(0.00, 'rgba(3, 5, 9, 0.92)');
    g.addColorStop(0.42, 'rgba(5, 8, 13, 0.62)');
    g.addColorStop(0.75, 'rgba(5, 8, 13, 0.22)');
    g.addColorStop(1.00, 'rgba(5, 8, 13, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    cachedTireShadowTex = new THREE.CanvasTexture(c);
    return cachedTireShadowTex;
}

let cachedChassisAOTex = null;
function getChassisAOShadowTex() {
    if (cachedChassisAOTex) return cachedChassisAOTex;
    const W = 256, H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    for (let i = 18; i >= 0; i--) {
        const t = i / 18;
        const padX = 18 + (1 - t) * 76;
        const padY = 22 + (1 - t) * 110;
        const rw = Math.max(8, W - padX * 2);
        const rh = Math.max(12, H - padY * 2);
        const r = Math.min(rw * 0.46, 58);
        const alpha = (1 - t) * 0.072;
        ctx.fillStyle = `rgba(4, 6, 11, ${alpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.moveTo(padX + r, padY);
        ctx.lineTo(padX + rw - r, padY);
        ctx.quadraticCurveTo(padX + rw, padY, padX + rw, padY + r);
        ctx.lineTo(padX + rw, padY + rh - r);
        ctx.quadraticCurveTo(padX + rw, padY + rh, padX + rw - r, padY + rh);
        ctx.lineTo(padX + r, padY + rh);
        ctx.quadraticCurveTo(padX, padY + rh, padX, padY + rh - r);
        ctx.lineTo(padX, padY + r);
        ctx.quadraticCurveTo(padX, padY, padX + r, padY);
        ctx.closePath();
        ctx.fill();
    }
    cachedChassisAOTex = new THREE.CanvasTexture(c);
    return cachedChassisAOTex;
}

// Shared 3D surface evaluation functions so nose, shoulders, cabin, glass & lamps lock cleanly
function evalTumblehome(y, beltY, roofY, tumbleAmount) {
    if (y <= beltY) return 1.0;
    const t = Math.min(1, (y - beltY) / Math.max(0.15, roofY - beltY));
    return 1.0 - tumbleAmount * Math.pow(t, 0.88);
}

function evalPlanShape(z, latFrac, noseZ, tailZ, planTaper) {
    let widthScale = 1.0;
    let zArc = 0;
    const noseSpan = 0.62;
    if (z > noseZ - noseSpan) {
        const tn = Math.min(1, (z - (noseZ - noseSpan)) / noseSpan);
        widthScale *= (1.0 - planTaper * tn * tn);
        zArc += 0.052 * (1 - latFrac * latFrac) * tn;
    }
    const tailSpan = 0.46;
    if (z < tailZ + tailSpan) {
        const tt = Math.min(1, ((tailZ + tailSpan) - z) / tailSpan);
        widthScale *= (1.0 - (planTaper * 0.72) * tt * tt);
        zArc -= 0.030 * (1 - latFrac * latFrac) * tt;
    }
    return { widthScale, zArc };
}

/**
 * Subdivide coarse Earcut side-cap triangles (edges > maxEdge) via longest-edge
 * midpoint bisection so 3D tumblehome/blister/taper deformations are smooth.
 */
function subdivideLongTriangles(geo, maxEdge = 0.28, passes = 4) {
    const maxD2 = maxEdge * maxEdge;
    for (let pass = 0; pass < passes; pass++) {
        const posAttr = geo.attributes.position;
        const uvAttr = geo.attributes.uv;
        const pArr = posAttr.array;
        const uArr = uvAttr ? uvAttr.array : null;
        const triCount = Math.floor(posAttr.count / 3);

        let splitCount = 0;
        const nextP = [];
        const nextU = uArr ? [] : null;

        const pushVert = (px, py, pz, ux, uy) => {
            nextP.push(px, py, pz);
            if (nextU) nextU.push(ux, uy);
        };

        for (let t = 0; t < triCount; t++) {
            const b0 = t * 9;
            const ax = pArr[b0],     ay = pArr[b0 + 1], az = pArr[b0 + 2];
            const bx = pArr[b0 + 3], by = pArr[b0 + 4], bz = pArr[b0 + 5];
            const cx = pArr[b0 + 6], cy = pArr[b0 + 7], cz = pArr[b0 + 8];

            let u0x = 0, u0y = 0, u1x = 0, u1y = 0, u2x = 0, u2y = 0;
            if (uArr) {
                const ub = t * 6;
                u0x = uArr[ub];     u0y = uArr[ub + 1];
                u1x = uArr[ub + 2]; u1y = uArr[ub + 3];
                u2x = uArr[ub + 4]; u2y = uArr[ub + 5];
            }

            const dab = (ax - bx) * (ax - bx) + (ay - by) * (ay - by) + (az - bz) * (az - bz);
            const dbc = (bx - cx) * (bx - cx) + (by - cy) * (by - cy) + (bz - cz) * (bz - cz);
            const dca = (cx - ax) * (cx - ax) + (cy - ay) * (cy - ay) + (cz - az) * (cz - az);
            const longest = Math.max(dab, dbc, dca);

            if (longest <= maxD2) {
                pushVert(ax, ay, az, u0x, u0y);
                pushVert(bx, by, bz, u1x, u1y);
                pushVert(cx, cy, cz, u2x, u2y);
                continue;
            }

            splitCount++;
            if (dab >= dbc && dab >= dca) {
                const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5, mz = (az + bz) * 0.5;
                const mux = (u0x + u1x) * 0.5, muy = (u0y + u1y) * 0.5;
                pushVert(ax, ay, az, u0x, u0y); pushVert(mx, my, mz, mux, muy); pushVert(cx, cy, cz, u2x, u2y);
                pushVert(mx, my, mz, mux, muy); pushVert(bx, by, bz, u1x, u1y); pushVert(cx, cy, cz, u2x, u2y);
            } else if (dbc >= dab && dbc >= dca) {
                const mx = (bx + cx) * 0.5, my = (by + cy) * 0.5, mz = (bz + cz) * 0.5;
                const mux = (u1x + u2x) * 0.5, muy = (u1y + u2y) * 0.5;
                pushVert(ax, ay, az, u0x, u0y); pushVert(bx, by, bz, u1x, u1y); pushVert(mx, my, mz, mux, muy);
                pushVert(ax, ay, az, u0x, u0y); pushVert(mx, my, mz, mux, muy); pushVert(cx, cy, cz, u2x, u2y);
            } else {
                const mx = (cx + ax) * 0.5, my = (cy + ay) * 0.5, mz = (cz + az) * 0.5;
                const mux = (u2x + u0x) * 0.5, muy = (u2y + u0y) * 0.5;
                pushVert(ax, ay, az, u0x, u0y); pushVert(bx, by, bz, u1x, u1y); pushVert(mx, my, mz, mux, muy);
                pushVert(mx, my, mz, mux, muy); pushVert(bx, by, bz, u1x, u1y); pushVert(cx, cy, cz, u2x, u2y);
            }
        }

        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nextP), 3));
        if (nextU) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nextU), 2));
        if (splitCount === 0) break;
    }
}

/**
 * Compute smooth crease-aware vertex normals across a non-indexed BufferGeometry.
 */
function computeCreasedNormals(geo, cosThreshold = 0.68) {
    const pos = geo.attributes.position;
    const pArr = pos.array;
    const vertCount = pos.count;
    const triCount = Math.floor(vertCount / 3);

    const areaNormals = new Float32Array(triCount * 3);
    const unitNormals = new Float32Array(triCount * 3);
    const vertKeys = new Array(vertCount);
    const buckets = new Map();

    for (let t = 0; t < triCount; t++) {
        const b = t * 9;
        const ax = pArr[b],     ay = pArr[b + 1], az = pArr[b + 2];
        const bx = pArr[b + 3], by = pArr[b + 4], bz = pArr[b + 5];
        const cx = pArr[b + 6], cy = pArr[b + 7], cz = pArr[b + 8];

        const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
        const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
        const nx = e1y * e2z - e1z * e2y;
        const ny = e1z * e2x - e1x * e2z;
        const nz = e1x * e2y - e1y * e2x;
        const len = Math.hypot(nx, ny, nz);

        const nb = t * 3;
        areaNormals[nb] = nx; areaNormals[nb + 1] = ny; areaNormals[nb + 2] = nz;
        if (len > 1e-10) {
            unitNormals[nb] = nx / len; unitNormals[nb + 1] = ny / len; unitNormals[nb + 2] = nz / len;
        } else {
            unitNormals[nb] = 0; unitNormals[nb + 1] = 1; unitNormals[nb + 2] = 0;
        }

        for (let k = 0; k < 3; k++) {
            const vi = t * 3 + k;
            const vx = pArr[vi * 3], vy = pArr[vi * 3 + 1], vz = pArr[vi * 3 + 2];
            const key = `${Math.round(vx * 2000)},${Math.round(vy * 2000)},${Math.round(vz * 2000)}`;
            vertKeys[vi] = key;
            let list = buckets.get(key);
            if (!list) {
                list = [];
                buckets.set(key, list);
            }
            list.push(t);
        }
    }

    const outNormals = new Float32Array(vertCount * 3);
    for (let t = 0; t < triCount; t++) {
        const unx = unitNormals[t * 3], uny = unitNormals[t * 3 + 1], unz = unitNormals[t * 3 + 2];
        for (let k = 0; k < 3; k++) {
            const vi = t * 3 + k;
            const neighbors = buckets.get(vertKeys[vi]);
            let sx = 0, sy = 0, sz = 0;
            for (let j = 0; j < neighbors.length; j++) {
                const nt = neighbors[j];
                const nb = nt * 3;
                const dot = unx * unitNormals[nb] + uny * unitNormals[nb + 1] + unz * unitNormals[nb + 2];
                if (dot >= cosThreshold) {
                    sx += areaNormals[nb];
                    sy += areaNormals[nb + 1];
                    sz += areaNormals[nb + 2];
                }
            }
            const slen = Math.hypot(sx, sy, sz);
            const ob = vi * 3;
            if (slen > 1e-10) {
                outNormals[ob] = sx / slen;
                outNormals[ob + 1] = sy / slen;
                outNormals[ob + 2] = sz / slen;
            } else {
                outNormals[ob] = unx;
                outNormals[ob + 1] = uny;
                outNormals[ob + 2] = unz;
            }
        }
    }

    geo.setAttribute('normal', new THREE.BufferAttribute(outNormals, 3));
}

/**
 * Extrude a 2D side-profile THREE.Shape across fullWidth, call .center() so the
 * mesh is strictly symmetric on X = 0, subdivide long triangles, apply 3D sculpting
 * (tumblehome, rocker undercut, shoulder creases, wheel-arch blisters, plan-view wrap,
 * transverse crown), and return { geo, centerY, centerZ } for explicit Y/Z placement.
 */
function createCenteredSculptedSection(shape, fullWidth, opts) {
    const detailCfg = EXTREME_GFX_getVehicleDetailConfig();
    const bevSize = opts.bevelSize !== undefined ? opts.bevelSize : 0.038;
    const bevThick = opts.bevelThickness !== undefined ? opts.bevelThickness : 0.038;
    const depth = Math.max(0.06, fullWidth - bevThick * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelSegments: opts.bevelSegments || detailCfg.bevelSegments || 4,
        bevelSize: bevSize,
        bevelThickness: bevThick,
        curveSegments: detailCfg.curveSegments || 16
    });

    // Capture original 2D profile center (Shape X -> World Z, Shape Y -> World Y), then .center()!
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const centerZ = (bb.min.x + bb.max.x) * 0.5;
    const centerY = (bb.min.y + bb.max.y) * 0.5;

    geo.center();
    geo.rotateY(-Math.PI / 2);

    subdivideLongTriangles(geo, opts.maxEdge || detailCfg.maxEdge || 0.22, opts.subdivPasses || detailCfg.subdivPasses || 5);

    const {
        beltY, roofY, groundY, noseZ, tailZ,
        wheelFrontZ, wheelRearZ, archR,
        tumblehome = 0.20,
        planTaper = 0.12,
        rockerTuck = 0.085,
        crown = 0.024,
        shoulderCrease = 0,
        archBlister = 0.012,
        xOffset = 0,
        frontTaperStartZ = null,
        frontTaperFactor = 0.0
    } = opts;

    const halfRefW = Math.max(0.15, (opts.refFullWidth || fullWidth) * 0.5);
    const pos = geo.attributes.position;
    const effArchBlister = Math.min(0.012, Math.max(0, archBlister));

    for (let i = 0; i < pos.count; i++) {
        // Convert centered local coords to world coords for unified surface equations
        let wx = pos.getX(i) + xOffset;
        let wy = pos.getY(i) + centerY;
        let wz = pos.getZ(i) + centerZ;

        const latFrac = Math.min(1, Math.abs(wx) / halfRefW);

        // 1. Tumblehome inward greenhouse taper above beltline
        wx *= evalTumblehome(wy, beltY, roofY, tumblehome);

        // 2. Chiseled lower rocker sill tuck
        if (wy < groundY + 0.16 && rockerTuck > 0) {
            const tr = Math.max(0, Math.min(1, (groundY + 0.16 - wy) / 0.16));
            wx *= (1.0 - rockerTuck * tr);
        }

        // 3. Soft wide wheel-arch blister (shoulderCrease disabled for clean doors/fenders)
        if (effArchBlister > 0) {
            const fArch = wheelFrontZ !== null ? Math.exp(-Math.pow((wz - wheelFrontZ) / (archR * 1.45), 2)) : 0;
            const rArch = wheelRearZ !== null ? Math.exp(-Math.pow((wz - wheelRearZ) / (archR * 1.45), 2)) : 0;
            const archHeightBand = Math.exp(-Math.pow((wy - (groundY + archR * 0.78)) / (archR * 0.88), 2));
            wx *= (1.0 + effArchBlister * (fArch + rArch) * archHeightBand);
        }

        // 4. Optional angled front fender cheek taper
        if (frontTaperStartZ !== null && frontTaperFactor > 0 && wz > frontTaperStartZ) {
            const tf = Math.min(1, (wz - frontTaperStartZ) / Math.max(0.12, noseZ - frontTaperStartZ));
            wx *= (1.0 - frontTaperFactor * tf * tf);
        }

        // 5. Plan-view aerodynamic nose & tail wrap
        const ps = evalPlanShape(wz, latFrac, noseZ, tailZ, planTaper);
        wx *= ps.widthScale;
        wz += ps.zArc;

        // 6. Transverse hood & roof crown
        if (wy > beltY - 0.06 && crown > 0) {
            const ct = Math.min(1, (wy - (beltY - 0.06)) / 0.24);
            wy += crown * (1 - latFrac * latFrac) * ct;
        }

        // Store back relative to (0, centerY, centerZ) so mesh.position.set(0, centerY, centerZ) places it exactly
        pos.setXYZ(i, wx, wy - centerY, wz - centerZ);
    }

    geo.computeVertexNormals();
    computeCreasedNormals(geo, 0.68);
    return { geo, centerY, centerZ };
}

/**
 * Build a centered, beveled 3D panel in the front/rear XY plane, curved smoothly
 * along Z across its width to hug the nose/tail contour with zero z-fighting.
 */
function createCurvedBevelPanelGeo(w, h, thickness = 0.026, cornerR = 0.022, curveZ = 0.036, holeMargin = 0) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const r = Math.min(cornerR, hw * 0.45, hh * 0.45);

    const traceRoundedRect = (path, rx, ry, rad, ccw = true) => {
        if (ccw) {
            path.moveTo(-rx + rad, -ry);
            path.lineTo(rx - rad, -ry);
            path.quadraticCurveTo(rx, -ry, rx, -ry + rad);
            path.lineTo(rx, ry - rad);
            path.quadraticCurveTo(rx, ry, rx - rad, ry);
            path.lineTo(-rx + rad, ry);
            path.quadraticCurveTo(-rx, ry, -rx, ry - rad);
            path.lineTo(-rx, -ry + rad);
            path.quadraticCurveTo(-rx, -ry, -rx + rad, -ry);
        } else {
            path.moveTo(-rx + rad, -ry);
            path.quadraticCurveTo(-rx, -ry, -rx, -ry + rad);
            path.lineTo(-rx, ry - rad);
            path.quadraticCurveTo(-rx, ry, -rx + rad, ry);
            path.lineTo(rx - rad, ry);
            path.quadraticCurveTo(rx, ry, rx, ry - rad);
            path.lineTo(rx, -ry + rad);
            path.quadraticCurveTo(rx, -ry, rx - rad, -ry);
            path.lineTo(-rx + rad, -ry);
        }
    };

    const shape = new THREE.Shape();
    traceRoundedRect(shape, hw, hh, r, true);

    if (holeMargin > 0.004 && hw - holeMargin > 0.03 && hh - holeMargin > 0.02) {
        const hole = new THREE.Path();
        traceRoundedRect(hole, hw - holeMargin, hh - holeMargin, Math.max(0.008, r - holeMargin * 0.6), false);
        shape.holes.push(hole);
    }

    const detailCfg = EXTREME_GFX_getVehicleDetailConfig();
    const bev = Math.min(0.007, thickness * 0.28);
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: Math.max(0.006, thickness - bev * 2),
        bevelEnabled: true,
        bevelSegments: detailCfg.tier >= 2 ? 3 : 2,
        bevelSize: bev,
        bevelThickness: bev,
        curveSegments: detailCfg.panelCurveSegments || 10
    });

    geo.center();

    if (Math.abs(curveZ) > 0.002 && w > 0.28) {
        subdivideLongTriangles(geo, 0.18, 3);
    }

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const u = Math.min(1, Math.abs(vx) / Math.max(0.05, hw));
        pos.setZ(i, vz + curveZ * (1 - u * u));
    }
    geo.computeVertexNormals();
    computeCreasedNormals(geo, 0.68);
    return geo;
}

/**
 * Build a flush compound-curved front windshield or rear backlight panel sitting
 * cleanly proud of the tumblehome greenhouse cabin.
 */
function createFlushWindshieldGeo(opts) {
    const {
        zBottom, yBottom, zTop, yTop,
        cabinBaseW, beltY, roofY, tumblehome,
        noseZ, tailZ, planTaper,
        crown = 0.024,
        widthFracBottom = 0.86,
        widthFracTop = 0.87,
        isRear = false,
        proudOffset = 0.048
    } = opts;

    const dz = isRear ? (zTop - zBottom) : (zBottom - zTop);
    const dy = yTop - yBottom;
    const len = Math.max(0.01, Math.hypot(dz, dy));
    const nz = isRear ? (-dy / len) : (dy / len);
    const ny = dz / len;

    const detailCfg = EXTREME_GFX_getVehicleDetailConfig();
    const segX = detailCfg.windshieldSegX || 12;
    const segY = detailCfg.windshieldSegY || 6;
    const vertCount = (segX + 1) * (segY + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    const halfRefW = cabinBaseW * 0.5;
    let vi = 0;
    for (let iy = 0; iy <= segY; iy++) {
        const v = iy / segY;
        const rawZ = THREE.MathUtils.lerp(zBottom, zTop, v);
        const rawY = THREE.MathUtils.lerp(yBottom, yTop, v);
        const wFrac = THREE.MathUtils.lerp(widthFracBottom, widthFracTop, v);
        const th = evalTumblehome(rawY, beltY, roofY, tumblehome);

        for (let ix = 0; ix <= segX; ix++) {
            const u = ix / segX;
            const s = u * 2 - 1;
            const bow = 1 - s * s;

            let x = s * halfRefW * th * wFrac;
            const latFrac = Math.min(1, Math.abs(x) / halfRefW);
            const ps = evalPlanShape(rawZ, latFrac, noseZ, tailZ, planTaper);
            x *= ps.widthScale;

            let y = rawY + proudOffset * ny;
            if (rawY > beltY - 0.06 && crown > 0) {
                const ct = Math.min(1, (rawY - (beltY - 0.06)) / 0.24);
                y += crown * (1 - latFrac * latFrac) * ct;
            }
            y += 0.008 * bow * ny;

            let z = rawZ + ps.zArc + proudOffset * nz + 0.016 * bow * nz;

            positions[vi * 3] = x;
            positions[vi * 3 + 1] = y;
            positions[vi * 3 + 2] = z;
            uvs[vi * 2] = u;
            uvs[vi * 2 + 1] = v;
            vi++;
        }
    }

    for (let iy = 0; iy < segY; iy++) {
        const r0 = iy * (segX + 1);
        const r1 = (iy + 1) * (segX + 1);
        for (let ix = 0; ix < segX; ix++) {
            const a = r0 + ix, b = a + 1, c = r1 + ix, d = c + 1;
            if (isRear) {
                indices.push(a, c, b, b, c, d);
            } else {
                indices.push(a, b, c, b, d, c);
            }
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

function createTubeGeo(pts, radius = 0.015, tubularSegs = 14, radialSegs = 7) {
    const vectors = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = vectors.length === 2
        ? new THREE.LineCurve3(vectors[0], vectors[1])
        : new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.18);
    return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
}

function createGroovedTireGeo(wheelRadius, wheelWidth, rimRadius) {
    const hw = wheelWidth * 0.46;
    const swH = wheelRadius - rimRadius;
    const gDepth = 0.014;

    const pts = [
        new THREE.Vector2(rimRadius, -hw * 0.78),
        new THREE.Vector2(rimRadius + swH * 0.34, -hw * 0.96),
        new THREE.Vector2(rimRadius + swH * 0.66, -hw * 1.00),
        new THREE.Vector2(wheelRadius - 0.018, -hw * 0.88),
        new THREE.Vector2(wheelRadius, -hw * 0.72),
        new THREE.Vector2(wheelRadius, -hw * 0.45),
        new THREE.Vector2(wheelRadius - gDepth, -hw * 0.39),
        new THREE.Vector2(wheelRadius, -hw * 0.33),
        new THREE.Vector2(wheelRadius, -hw * 0.06),
        new THREE.Vector2(wheelRadius - gDepth * 1.1, 0),
        new THREE.Vector2(wheelRadius, hw * 0.06),
        new THREE.Vector2(wheelRadius, hw * 0.33),
        new THREE.Vector2(wheelRadius - gDepth, hw * 0.39),
        new THREE.Vector2(wheelRadius, hw * 0.45),
        new THREE.Vector2(wheelRadius, hw * 0.72),
        new THREE.Vector2(wheelRadius - 0.018, hw * 0.88),
        new THREE.Vector2(rimRadius + swH * 0.66, hw * 1.00),
        new THREE.Vector2(rimRadius + swH * 0.34, hw * 0.96),
        new THREE.Vector2(rimRadius, hw * 0.78)
    ];

    const detailCfg = EXTREME_GFX_getVehicleDetailConfig();
    const geo = new THREE.LatheGeometry(pts, detailCfg.tireRadialSegs || 28);
    geo.rotateZ(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
}

// Concentric wheel-arch semicircular absarc cutout centered at (wheelZ, wheelRadius)
function traceWheelArchCutout(shape, wheelZ, wheelRadius, sillY, archR) {
    const dy = Math.max(0.01, Math.min(archR * 0.82, wheelRadius - sillY));
    const alpha = Math.asin(dy / archR);
    const dx = archR * Math.cos(alpha);
    shape.lineTo(wheelZ - dx, sillY);
    shape.absarc(wheelZ, wheelRadius, archR, Math.PI + alpha, -alpha, true);
}

export function createMalaysianVehicleMesh(spec, isPlayer = false) {
    const root = new THREE.Group();
    const yawGroup = new THREE.Group();
    const chassisGroup = new THREE.Group();
    root.add(yawGroup);
    yawGroup.add(chassisGroup);

    const id = spec.id;
    const L = spec.dimensionsMm.length / 1000;
    const W = spec.dimensionsMm.width / 1000;
    const H = spec.dimensionsMm.height / 1000;
    const WB = spec.dimensionsMm.wheelbase / 1000;
    const halfL = L * 0.5;
    const halfW = W * 0.5;

    const isMattePaint = id === 'omoda_c9_phev';
    const bodyMat = new THREE.MeshPhysicalMaterial({
        color: srgb(spec.bodyColor),
        metalness: isMattePaint ? 0.32 : 0.46,
        roughness: isMattePaint ? 0.46 : 0.21,
        clearcoat: isMattePaint ? 0.28 : 0.88,
        clearcoatRoughness: isMattePaint ? 0.38 : 0.10,
        envMapIntensity: isMattePaint ? 0.65 : 0.95
    });

    const roofMat = spec.roofColor
        ? new THREE.MeshPhysicalMaterial({
            color: srgb(spec.roofColor),
            metalness: 0.38,
            roughness: 0.14,
            clearcoat: 0.94,
            clearcoatRoughness: 0.08,
            envMapIntensity: 0.95
        })
        : bodyMat;

    const plasticMat = new THREE.MeshStandardMaterial({
        color: srgb(spec.accentColor || 0x13161c),
        metalness: 0.10,
        roughness: 0.80,
        envMapIntensity: 0.28
    });

    const wheelWellMat = new THREE.MeshStandardMaterial({
        color: srgb(0x080a0d),
        metalness: 0.04,
        roughness: 0.95,
        side: THREE.DoubleSide
    });

    const lightHousingMat = new THREE.MeshStandardMaterial({
        color: srgb(0x090b0f),
        metalness: 0.40,
        roughness: 0.24,
        envMapIntensity: 0.50
    });

    const glossBlackMat = new THREE.MeshPhysicalMaterial({
        color: srgb(0x0c0f14),
        metalness: 0.45,
        roughness: 0.13,
        clearcoat: 0.92,
        clearcoatRoughness: 0.08,
        envMapIntensity: 0.85
    });

    const chromeMat = new THREE.MeshStandardMaterial({
        color: srgb(0xe8eef5),
        metalness: 0.92,
        roughness: 0.12,
        envMapIntensity: 1.10
    });

    const gunmetalMat = new THREE.MeshStandardMaterial({
        color: srgb(0x2d3542),
        metalness: 0.74,
        roughness: 0.26,
        envMapIntensity: 0.75
    });

    const accentTrimMat = new THREE.MeshStandardMaterial({
        color: srgb(spec.trimColor || 0xe2e8f0),
        metalness: 0.64,
        roughness: 0.22,
        envMapIntensity: 0.70
    });

    const redAccentMat = new THREE.MeshStandardMaterial({
        color: srgb(0xdc2626),
        metalness: 0.35,
        roughness: 0.24,
        envMapIntensity: 0.60
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
        color: srgb(0x050910),
        roughness: 0.08,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.9,
        envMapIntensity: 1.35,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
    });

    const darkGrilleMat = new THREE.MeshStandardMaterial({
        color: srgb(0x0a0d12),
        metalness: 0.24,
        roughness: 0.64,
        envMapIntensity: 0.28
    });

    const silverSkidMat = new THREE.MeshStandardMaterial({
        color: srgb(0x98a4b2),
        metalness: 0.76,
        roughness: 0.28,
        envMapIntensity: 0.75
    });

    const headlightMat = new THREE.MeshStandardMaterial({
        color: srgb(0xf8fcff),
        emissive: srgb(0xe0f4ff),
        emissiveIntensity: 3.4,
        roughness: 0.08
    });
    const drlWhiteMat = new THREE.MeshStandardMaterial({
        color: srgb(0xffffff),
        emissive: srgb(0xf2faff),
        emissiveIntensity: 3.9,
        roughness: 0.06
    });
    const amberMarkerMat = new THREE.MeshStandardMaterial({
        color: srgb(0xffb020),
        emissive: srgb(0xff8c00),
        emissiveIntensity: 3.6,
        roughness: 0.10
    });
    const fogWarmMat = new THREE.MeshStandardMaterial({
        color: srgb(0xfef3c7),
        emissive: srgb(0xfde68a),
        emissiveIntensity: 2.8,
        roughness: 0.12
    });
    const tailRedMat = new THREE.MeshStandardMaterial({
        color: srgb(0xff1430),
        emissive: srgb(0xff0a26),
        emissiveIntensity: 3.6,
        roughness: 0.10
    });
    const brakeGlowMat = new THREE.MeshStandardMaterial({
        color: srgb(0xff2e4c),
        emissive: srgb(0xff1e3c),
        emissiveIntensity: 3.8,
        roughness: 0.08
    });

    const headlights = [];
    const brakeLights = [];

    const addPart = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.castShadow = cast;
        m.receiveShadow = true;
        chassisGroup.add(m);
        if (mat === headlightMat || mat === drlWhiteMat) headlights.push(m);
        if (mat === tailRedMat || mat === brakeGlowMat) brakeLights.push(m);
        return m;
    };

    const addCenteredSection = (shape, fullWidth, opts, mat, cast = true) => {
        const { geo, centerY, centerZ } = createCenteredSculptedSection(shape, fullWidth, opts);
        return addPart(geo, mat, 0, centerY, centerZ, 0, 0, 0, cast);
    };

    const addDecal = (tex, w, h, x, y, z, ry = 0, rx = 0) => {
        const m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, 0);
        chassisGroup.add(m);
        return m;
    };

    const bodyW = W * 0.96;
    const noseW = bodyW * 0.89;
    const noseZ = halfL;
    const tailZ = -halfL;
    let activePlanTaper = 0.12;

    // Exact outer surface Z of Tapered Lower Nose & Rear Tail (accounts for 0.038m bevel + plan-view zArc)
    const zNoseAt = x => {
        const lf = Math.min(1, Math.abs(x) / (bodyW * 0.5));
        return noseZ + 0.038 + evalPlanShape(noseZ, lf, noseZ, tailZ, activePlanTaper).zArc;
    };
    const zTailAt = x => {
        const lf = Math.min(1, Math.abs(x) / (bodyW * 0.5));
        return tailZ - 0.038 + evalPlanShape(tailZ, lf, noseZ, tailZ, activePlanTaper).zArc;
    };

    // Proud +0.015m+ LED lightguide TubeGeometry builders (zero polygon clipping)
    const addFrontLedTube = (ptsXY, zProud = 0.014, radius = 0.013, mat = drlWhiteMat) => {
        const pts3 = ptsXY.map(([px, py]) => [px, py, zNoseAt(px) + zProud]);
        return addPart(createTubeGeo(pts3, radius, Math.max(8, ptsXY.length * 5), 6), mat, 0, 0, 0, 0, 0, 0, false);
    };

    const addRearLedTube = (ptsXY, zProud = -0.014, radius = 0.013, mat = tailRedMat) => {
        const pts3 = ptsXY.map(([px, py]) => [px, py, zTailAt(px) + zProud]);
        return addPart(createTubeGeo(pts3, radius, Math.max(8, ptsXY.length * 5), 6), mat, 0, 0, 0, 0, 0, 0, false);
    };

    // Recessed grille with dark backing plate, outer surround & slats
    const addSlattedGrille = (w, h, y, surroundMat, slatCount, slatMat = darkGrilleMat) => {
        const edgeZ = zNoseAt(w * 0.5) + 0.005;
        const bowZ = Math.max(0.010, zNoseAt(0) - zNoseAt(w * 0.5));
        addPart(createCurvedBevelPanelGeo(w - 0.016, h - 0.016, 0.020, 0.024, bowZ), darkGrilleMat, 0, y, edgeZ + 0.004, 0, 0, 0, false);
        addPart(createCurvedBevelPanelGeo(w, h, 0.026, 0.028, bowZ, 0.028), surroundMat, 0, y, edgeZ + 0.011, 0, 0, 0, false);
        for (let i = 0; i < slatCount; i++) {
            const frac = (i + 1) / (slatCount + 1);
            const sy = y - h * 0.42 + frac * (h * 0.84);
            const slatW = w * (0.90 - Math.abs(frac - 0.5) * 0.06);
            addPart(createCurvedBevelPanelGeo(slatW, 0.015, 0.018, 0.004, bowZ), slatMat, 0, sy, edgeZ + 0.016, 0, 0, 0, false);
        }
    };

    const frontLampAnchors = [];
    const rearLampAnchors = [];

    // Flush embedded conformal OEM headlight & taillight helpers (hugging nose/tail curvature + fender wrap!)
    const addOemFrontLamp = (side, innerFrac, outerFrac, yInnerBot, yInnerTop, yOuterBot, yOuterTop, cornerWrapZ = 0.044, zProud = 0.006) => {
        const clampedOuter = Math.min(outerFrac, 0.455);
        const clampedProud = Math.min(0.007, Math.max(0.005, zProud));
        const clampedWrap = Math.min(cornerWrapZ, 0.048);
        const ax = side * noseW * ((innerFrac + clampedOuter) * 0.5);
        const ay = (yInnerBot + yInnerTop + yOuterBot + yOuterTop) * 0.25;
        frontLampAnchors.push({ x: ax, y: ay, z: zNoseAt(ax) + 0.012 });
        return addOemConformalLamp(chassisGroup, {
            id,
            isRear: false,
            fullWidth: false,
            xInner: side * noseW * innerFrac,
            xOuter: side * noseW * clampedOuter,
            yInnerBot,
            yInnerTop,
            yOuterBot,
            yOuterTop,
            zSurfaceAt: zNoseAt,
            zProud: clampedProud,
            cornerWrapZ: clampedWrap,
            returnDepth: 0.018,
            bezelMat: lightHousingMat,
            registry: headlights
        });
    };

    const addOemRearLamp = (side, innerFrac, outerFrac, yInnerBot, yInnerTop, yOuterBot, yOuterTop, cornerWrapZ = 0.030, zProud = 0.006, zSurfaceOverride = null) => {
        const clampedOuter = Math.min(outerFrac, 0.438);
        const clampedProud = Math.min(0.007, Math.max(0.005, zProud));
        const clampedWrap = Math.min(cornerWrapZ, 0.034);
        const zFn = zSurfaceOverride || zTailAt;
        const ax = side * bodyW * ((innerFrac + clampedOuter) * 0.5);
        const ay = (yInnerBot + yInnerTop + yOuterBot + yOuterTop) * 0.25;
        rearLampAnchors.push({ x: ax, y: ay, z: zFn(ax) - 0.012 });
        return addOemConformalLamp(chassisGroup, {
            id,
            isRear: true,
            fullWidth: false,
            xInner: side * bodyW * innerFrac,
            xOuter: side * bodyW * clampedOuter,
            yInnerBot,
            yInnerTop,
            yOuterBot,
            yOuterTop,
            zSurfaceAt: zFn,
            zProud: clampedProud,
            cornerWrapZ: clampedWrap,
            returnDepth: 0.018,
            bezelMat: lightHousingMat,
            registry: brakeLights
        });
    };

    const addOemFullRearBar = (halfSpanFrac, yBot, yTop, cornerWrapZ = 0.026, zProud = 0.006) => {
        const clampedHalf = Math.min(halfSpanFrac, 0.435);
        const clampedProud = Math.min(0.007, Math.max(0.005, zProud));
        const clampedWrap = Math.min(cornerWrapZ, 0.030);
        const spanX = bodyW * (clampedHalf * 0.84);
        const barY = (yBot + yTop) * 0.5;
        rearLampAnchors.push({ x: -spanX, y: barY, z: zTailAt(-spanX) - 0.012 });
        rearLampAnchors.push({ x: spanX, y: barY, z: zTailAt(spanX) - 0.012 });
        return addOemConformalLamp(chassisGroup, {
            id,
            isRear: true,
            fullWidth: true,
            xInner: -bodyW * clampedHalf,
            xOuter: bodyW * clampedHalf,
            yInnerBot: yBot,
            yInnerTop: yTop,
            yOuterBot: yBot,
            yOuterTop: yTop,
            zSurfaceAt: zTailAt,
            zProud: clampedProud,
            cornerWrapZ: clampedWrap,
            returnDepth: 0.018,
            bezelMat: lightHousingMat,
            registry: brakeLights
        });
    };

    // Round halo LED headlamp (for Suzuki Jimny 5-Door & GWM Tank 300 HEV)
    const addRoundHaloHeadlamp = (hx, hy, radius = 0.092) => {
        const hz = zNoseAt(hx) + 0.006;
        frontLampAnchors.push({ x: hx, y: hy, z: hz + 0.008 });
        return addOemRoundHeadlamp(chassisGroup, {
            id,
            hx,
            hy,
            hz,
            radius,
            bezelMat: lightHousingMat,
            chromeMat,
            registry: headlights
        });
    };

    // Flush angled side windows + thin matte-black B/C/D pillars locked to exact cabin tumblehome
    const addTumblehomeSideWindows = (dloPts, cabinBaseW, beltY, roofY, tumblehome, bPillarZs = [], chromeTrim = false, planTaper = activePlanTaper) => {
        const dloShape = new THREE.Shape();
        dloShape.moveTo(dloPts[0][0], dloPts[0][1]);
        for (let i = 1; i < dloPts.length; i++) {
            const pt = dloPts[i];
            if (pt.length === 4) dloShape.quadraticCurveTo(pt[0], pt[1], pt[2], pt[3]);
            else if (pt.length === 6) dloShape.bezierCurveTo(pt[0], pt[1], pt[2], pt[3], pt[4], pt[5]);
            else dloShape.lineTo(pt[0], pt[1]);
        }
        dloShape.closePath();

        [-1, 1].forEach(side => {
            const gGeo = new THREE.ExtrudeGeometry(dloShape, {
                depth: 0.010,
                bevelEnabled: true,
                bevelSegments: 2,
                bevelSize: 0.004,
                bevelThickness: 0.004,
                curveSegments: 14
            });
            gGeo.computeBoundingBox();
            const bb = gGeo.boundingBox;
            const cZ = (bb.min.x + bb.max.x) * 0.5;
            const cY = (bb.min.y + bb.max.y) * 0.5;
            gGeo.center();
            gGeo.rotateY(-Math.PI / 2);
            subdivideLongTriangles(gGeo, 0.24, 3);

            const pos = gGeo.attributes.position;
            const baseHalfW = cabinBaseW * 0.5;
            for (let i = 0; i < pos.count; i++) {
                const vx = pos.getX(i);
                const wy = pos.getY(i) + cY;
                const wz = pos.getZ(i) + cZ;
                const th = evalTumblehome(wy, beltY, roofY, tumblehome);
                const ps = evalPlanShape(wz, 1.0, noseZ, tailZ, planTaper);
                pos.setX(i, vx + side * (baseHalfW * th * ps.widthScale + 0.016));
            }
            gGeo.computeVertexNormals();
            computeCreasedNormals(gGeo, 0.68);
            addPart(gGeo, glassMat, 0, cY, cZ, 0, 0, 0, false);

            const xAt = (y, z, off) => side * (baseHalfW * evalTumblehome(y, beltY, roofY, tumblehome) * evalPlanShape(z, 1.0, noseZ, tailZ, planTaper).widthScale + off);

            // Thin beltline weatherstrip molding
            const zStart = dloPts[0][0], zEnd = dloPts[1][0];
            const yStart = dloPts[0][1], yEnd = dloPts[1][1];
            const yMid = (yStart + yEnd) * 0.5;
            const zMid = (zStart + zEnd) * 0.5;
            addPart(
                createTubeGeo([
                    [xAt(yStart, zStart, 0.022), yStart, zStart],
                    [xAt(yMid, zMid, 0.022), yMid, zMid],
                    [xAt(yEnd, zEnd, 0.022), yEnd, zEnd]
                ], 0.011, 10, 6),
                chromeTrim ? chromeMat : glossBlackMat,
                0, 0, 0, 0, 0, 0, false
            );

            // Thin flush B/C/D window divider pillars angled at exact tumblehome slope
            bPillarZs.forEach(bp => {
                const yMidP = (bp.y1 + bp.y2) * 0.5;
                const zMidP = (bp.z1 + bp.z2) * 0.5;
                addPart(
                    createTubeGeo([
                        [xAt(bp.y1, bp.z1, 0.022), bp.y1, bp.z1],
                        [xAt(yMidP, zMidP, 0.022), yMidP, zMidP],
                        [xAt(bp.y2, bp.z2, 0.022), bp.y2, bp.z2]
                    ], 0.018, 8, 6),
                    glossBlackMat,
                    0, 0, 0, 0, 0, 0, false
                );
            });
        });
    };

    // Centered contrast roof cap (supports two-tone black roofs cleanly)
    const addRoofCap = (zRear, zFront, yRear, yPeak, yFront, cabinBaseW, beltY, roofY, tumblehome, mat) => {
        const lift = 0.040;
        const rShape = new THREE.Shape();
        rShape.moveTo(zRear, yRear + lift - 0.024);
        rShape.bezierCurveTo(
            zRear + (zFront - zRear) * 0.32, yPeak + lift - 0.016,
            zRear + (zFront - zRear) * 0.72, yPeak + lift - 0.016,
            zFront, yFront + lift - 0.024
        );
        rShape.lineTo(zFront - 0.02, yFront + lift + 0.008);
        rShape.bezierCurveTo(
            zRear + (zFront - zRear) * 0.70, yPeak + lift + 0.014,
            zRear + (zFront - zRear) * 0.30, yPeak + lift + 0.014,
            zRear + 0.02, yRear + lift + 0.008
        );
        rShape.closePath();

        const roofW = cabinBaseW * evalTumblehome(roofY - 0.02, beltY, roofY, tumblehome) * 1.02;
        const rGeo = new THREE.ExtrudeGeometry(rShape, {
            depth: Math.max(0.1, roofW - 0.034),
            bevelEnabled: true,
            bevelSegments: 3,
            bevelSize: 0.017,
            bevelThickness: 0.017,
            curveSegments: 14
        });
        rGeo.computeBoundingBox();
        const bb = rGeo.boundingBox;
        const cZ = (bb.min.x + bb.max.x) * 0.5;
        const cY = (bb.min.y + bb.max.y) * 0.5;
        rGeo.center();
        rGeo.rotateY(-Math.PI / 2);
        subdivideLongTriangles(rGeo, 0.24, 3);

        const pos = rGeo.attributes.position;
        const hw = roofW * 0.5;
        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i);
            const vy = pos.getY(i);
            const u = Math.min(1, Math.abs(vx) / Math.max(0.1, hw));
            pos.setY(i, vy + 0.024 * (1 - u * u));
        }
        rGeo.computeVertexNormals();
        computeCreasedNormals(rGeo, 0.68);
        addPart(rGeo, mat, 0, cY, cZ);
    };

    // Centered hood power-dome bulge
    const addHoodPowerDome = (zCowl, zFront, yCowl, yFront, domeW) => {
        const lift = 0.036;
        const hShape = new THREE.Shape();
        hShape.moveTo(zCowl, yCowl + lift - 0.016);
        hShape.lineTo(zFront, yFront + lift - 0.018);
        hShape.quadraticCurveTo(zFront - 0.06, yFront + lift + 0.018, zFront - 0.16, yFront + lift + 0.022);
        hShape.bezierCurveTo(
            zCowl + (zFront - zCowl) * 0.62, yCowl + lift + 0.020,
            zCowl + (zFront - zCowl) * 0.25, yCowl + lift + 0.024,
            zCowl + 0.04, yCowl + lift + 0.012
        );
        hShape.closePath();

        const dGeo = new THREE.ExtrudeGeometry(hShape, {
            depth: Math.max(0.08, domeW - 0.040),
            bevelEnabled: true,
            bevelSegments: 3,
            bevelSize: 0.020,
            bevelThickness: 0.020,
            curveSegments: 12
        });
        dGeo.computeBoundingBox();
        const bb = dGeo.boundingBox;
        const cZ = (bb.min.x + bb.max.x) * 0.5;
        const cY = (bb.min.y + bb.max.y) * 0.5;
        dGeo.center();
        dGeo.rotateY(-Math.PI / 2);
        subdivideLongTriangles(dGeo, 0.24, 3);
        computeCreasedNormals(dGeo, 0.68);
        addPart(dGeo, bodyMat, 0, cY, cZ);
    };

    // Windshield cowl & twin articulated wipers
    const addWindshieldCowlAndWipers = (cowlZ, cowlY, cowlW) => {
        const py = cowlY + 0.042;
        const pz = cowlZ + 0.032;
        addPart(createCurvedBevelPanelGeo(cowlW, 0.032, 0.052, 0.010, 0.026), plasticMat, 0, py, pz, -Math.PI * 0.36, 0, 0, false);
        [0, 1].forEach(k => {
            const x0 = -cowlW * 0.36 + k * (cowlW * 0.34);
            const x1 = x0 + cowlW * 0.32;
            addPart(
                createTubeGeo([[x0, py + 0.012, pz + 0.01], [(x0 + x1) * 0.5, py + 0.032, pz - 0.02], [x1, py + 0.046, pz - 0.04]], 0.008, 8, 5),
                glossBlackMat,
                0, 0, 0, 0, 0, 0, false
            );
        });
    };

    // Seamless unified nose contour helper (blends nose directly into front fenders with zero seam step!)
    const traceLowerNoseContour = (shape, groundY, hoodY, cowlZ, cowlY) => {
        shape.lineTo(noseZ - 0.15, groundY + 0.02);
        shape.quadraticCurveTo(noseZ - 0.02, groundY + 0.08, noseZ, groundY + 0.20);
        shape.lineTo(noseZ - 0.015, hoodY - 0.055);
        shape.quadraticCurveTo(noseZ - 0.03, hoodY - 0.005, noseZ - 0.15, hoodY + 0.005);
        shape.bezierCurveTo(
            noseZ - 0.34, hoodY + 0.014,
            cowlZ + 0.28, cowlY + 0.004,
            cowlZ, cowlY
        );
    };

    // Derived stance & wheel parameters
    let wheelRadius = 0.34;
    let wheelWidth = Math.max(0.21, (spec.tyreWidthMm / 1000) * 1.12);
    let wheelX = halfW - wheelWidth * 0.44;
    let wheelFrontZ = WB * 0.50;
    let wheelRearZ = -WB * 0.50;
    let groundY = 0.20;
    let archRadius = 0.40;
    let exhaustY = 0.30;
    let exhaustZ = -halfL;
    let hasFenderCladding = false;
    let prominentFlares = false;
    let roofTopY = H;
    let antennaZ = -halfL * 0.42;
    let mirrorZ = halfL * 0.24;
    let mirrorY = H * 0.64;
    let mirrorX = halfW * 0.94;
    let doorHandleY = H * 0.52;
    let handleZs = [0.22, -0.72];

    // =================================================================
    // A. DOUBLE-CAB 4x4 PICKUP TRUCKS (8 MODELS: [01]–[08])
    // =================================================================
    if (spec.archetype === 'ute') {
        activePlanTaper = 0.11;
        const isShark = id === 'byd_shark_6' || id === 'byd_shark_6_performance';
        const isRaptor = id === 'ford_ranger_raptor_v6';
        const isGR = id === 'toyota_hilux_gr_sport';
        wheelRadius = isRaptor ? 0.445 : (isShark ? 0.435 : (isGR ? 0.430 : 0.415));
        wheelWidth = Math.max(0.27, (spec.tyreWidthMm / 1000) * 1.16);
        wheelX = halfW - wheelWidth * 0.42;
        wheelFrontZ = WB * 0.51;
        wheelRearZ = -WB * 0.49;
        groundY = isRaptor ? 0.33 : (isGR ? 0.31 : 0.29);
        archRadius = wheelRadius + (isRaptor ? 0.095 : 0.082);
        exhaustY = groundY + 0.07;
        exhaustZ = -halfL;
        hasFenderCladding = true;
        prominentFlares = isRaptor || isGR || id === 'isuzu_dmax_xterrain';

        const beltY = H * 0.600;
        const hoodY = H * 0.565;
        const roofY = H * 0.985;
        const tumblehome = 0.21;
        const cabinPlanTaper = activePlanTaper * 0.5;
        const cabinBaseW = bodyW * 0.96;
        roofTopY = roofY + 0.064;

        const cabFrontZ = halfL * 0.30;
        const roofFrontZ = halfL * 0.09;
        const roofRearZ = -halfL * 0.28;
        const cabRearZ = -halfL * 0.31;

        mirrorZ = cabFrontZ - 0.15;
        mirrorY = hoodY + 0.065;
        mirrorX = (cabinBaseW * 0.5) * evalTumblehome(mirrorY, beltY, roofY, tumblehome);
        doorHandleY = beltY - 0.11;
        handleZs = [cabFrontZ - 0.62, cabRearZ + 0.34];
        antennaZ = roofRearZ + 0.22;

        // SECTION 1+2: Seamless Tapered Nose + Flared Front Fenders + Lower Double-Cab Shoulders
        const lowerCabShape = new THREE.Shape();
        lowerCabShape.moveTo(cabRearZ, groundY);
        traceWheelArchCutout(lowerCabShape, wheelFrontZ, wheelRadius, groundY, archRadius);
        traceLowerNoseContour(lowerCabShape, groundY, hoodY, cabFrontZ, hoodY + 0.020);
        lowerCabShape.lineTo(cabRearZ, beltY + 0.025);
        lowerCabShape.closePath();

        addCenteredSection(lowerCabShape, bodyW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ, wheelRearZ: null, archR: archRadius,
            tumblehome: 0, planTaper: activePlanTaper, rockerTuck: 0.085, crown: 0.022
        }, bodyMat);

        // Hood power-dome bulge
        addHoodPowerDome(cabFrontZ + 0.06, noseZ - 0.24, hoodY + 0.018, hoodY - 0.004, W * 0.52);

        // SECTION 3: Separate Tumblehome Greenhouse Cabin (~78% roof width)
        const cabinShape = new THREE.Shape();
        cabinShape.moveTo(cabRearZ, beltY - 0.04);
        cabinShape.lineTo(cabFrontZ + 0.04, hoodY - 0.02);
        cabinShape.lineTo(cabFrontZ, hoodY + 0.020);
        cabinShape.lineTo(roofFrontZ + 0.08, roofY - 0.045);
        cabinShape.quadraticCurveTo(roofFrontZ + 0.01, roofY - 0.005, roofFrontZ - 0.07, roofY);
        cabinShape.bezierCurveTo(
            roofFrontZ - 0.32, roofY + 0.016,
            roofRearZ + 0.28, roofY + 0.012,
            roofRearZ + 0.04, roofY - 0.008
        );
        cabinShape.quadraticCurveTo(roofRearZ - 0.005, roofY - 0.016, roofRearZ - 0.01, roofY - 0.045);
        cabinShape.lineTo(cabRearZ, beltY + 0.025);
        cabinShape.closePath();

        addCenteredSection(cabinShape, cabinBaseW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ: null, wheelRearZ: null, archR: archRadius,
            tumblehome, planTaper: cabinPlanTaper, rockerTuck: 0, crown: 0.026,
            shoulderCrease: 0, archBlister: 0, refFullWidth: cabinBaseW
        }, bodyMat);

        addRoofCap(roofRearZ + 0.03, roofFrontZ - 0.04, roofY - 0.008, roofY + 0.014, roofY - 0.006, cabinBaseW, beltY, roofY, tumblehome, roofMat);

        // Open Recessed Pickup Cargo Bed: Left & Right Sculpted Flared Bed Walls + Rear Wheel Arch (clean, no bed bars)
        const bedWallShape = new THREE.Shape();
        const bedFrontZ = cabRearZ - 0.03;
        bedWallShape.moveTo(tailZ + 0.12, groundY + 0.03);
        traceWheelArchCutout(bedWallShape, wheelRearZ, wheelRadius, groundY + 0.01, archRadius);
        bedWallShape.lineTo(bedFrontZ, groundY);
        bedWallShape.lineTo(bedFrontZ, beltY + 0.025);
        bedWallShape.lineTo(tailZ + 0.07, beltY + 0.030);
        bedWallShape.quadraticCurveTo(tailZ, beltY + 0.020, tailZ, beltY - 0.07);
        bedWallShape.lineTo(tailZ + 0.02, groundY + 0.18);
        bedWallShape.quadraticCurveTo(tailZ + 0.04, groundY + 0.06, tailZ + 0.12, groundY + 0.03);
        bedWallShape.closePath();

        const bedWallThick = 0.17;
        const bedSideMat = id === 'mitsubishi_triton_athlete'
            ? new THREE.MeshPhysicalMaterial({ map: tritonDecalTex, metalness: 0.45, roughness: 0.24, clearcoat: 0.8 })
            : bodyMat;

        [-1, 1].forEach(side => {
            const wallX = side * (bodyW * 0.5 - bedWallThick * 0.5);
            addCenteredSection(bedWallShape, bedWallThick, {
                beltY, roofY, groundY, noseZ, tailZ,
                wheelFrontZ: null, wheelRearZ, archR: archRadius,
                tumblehome: 0, planTaper: activePlanTaper, rockerTuck: 0.06, crown: 0,
                xOffset: wallX, refFullWidth: bodyW
            }, bedSideMat);
        });

        // Dark Bed Floor Liner, Front Bulkhead, Sculpted Tailgate & Rear Step Bumper
        const bedLen = bedFrontZ - tailZ - 0.08;
        const bedMidZ = (bedFrontZ + tailZ) * 0.5 + 0.02;
        const bedInnerW = bodyW - bedWallThick * 1.9;
        addPart(createCurvedBevelPanelGeo(bedInnerW, bedLen, 0.05, 0.02, 0), wheelWellMat, 0, wheelRadius + archRadius * 0.52, bedMidZ, Math.PI / 2, 0, 0, false);
        addPart(createCurvedBevelPanelGeo(bedInnerW, beltY - wheelRadius * 0.8, 0.04, 0.02, 0), wheelWellMat, 0, beltY * 0.72, bedFrontZ - 0.02, 0, 0, 0, false);
        addPart(createCurvedBevelPanelGeo(bodyW * 0.88, beltY - groundY - 0.14, 0.08, 0.03, -0.024), bodyMat, 0, (beltY + groundY) * 0.5 + 0.06, tailZ - 0.002);
        addPart(createCurvedBevelPanelGeo(0.24, 0.048, 0.024, 0.01, 0), plasticMat, 0, beltY - 0.06, zTailAt(0) - 0.004, 0, 0, 0, false);
        addPart(createCurvedBevelPanelGeo(bodyW * 0.94, 0.14, 0.11, 0.032, -0.028), plasticMat, 0, groundY + 0.11, zTailAt(0) + 0.01);
        addPart(createCurvedBevelPanelGeo(bodyW * 0.42, 0.038, 0.12, 0.014, -0.014), silverSkidMat, 0, groundY + 0.18, zTailAt(0) - 0.008);

        // Flush Specular Glass (Front Windshield, Rear Cab Glass & Tumblehome Side Windows)
        addPart(createFlushWindshieldGeo({
            zBottom: cabFrontZ - 0.01, yBottom: hoodY + 0.035,
            zTop: roofFrontZ + 0.04, yTop: roofY - 0.035,
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.026, widthFracBottom: 0.85, widthFracTop: 0.86, isRear: false, proudOffset: 0.052
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addPart(createFlushWindshieldGeo({
            zBottom: THREE.MathUtils.lerp(cabRearZ, roofRearZ - 0.01, 0.04),
            yBottom: THREE.MathUtils.lerp(beltY + 0.025, roofY - 0.045, 0.04),
            zTop: THREE.MathUtils.lerp(cabRearZ, roofRearZ - 0.01, 0.96),
            yTop: THREE.MathUtils.lerp(beltY + 0.025, roofY - 0.045, 0.96),
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.026, widthFracBottom: 0.82, widthFracTop: 0.84, isRear: true, proudOffset: 0.056
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addWindshieldCowlAndWipers(cabFrontZ + 0.02, hoodY + 0.020, cabinBaseW * 0.78);

        const midDoorZ = (roofFrontZ + roofRearZ) * 0.48;
        addTumblehomeSideWindows([
            [cabRearZ + 0.10, beltY + 0.045],
            [cabFrontZ - 0.10, hoodY + 0.035],
            [roofFrontZ + 0.02, roofY - 0.035],
            [roofFrontZ - 0.25, roofY - 0.022, roofRearZ + 0.22, roofY - 0.024, roofRearZ + 0.08, roofY - 0.035]
        ], cabinBaseW, beltY, roofY, tumblehome, [
            { z1: midDoorZ, y1: (hoodY + 0.035 + beltY + 0.045) * 0.5, z2: midDoorZ - 0.02, y2: roofY - 0.03 }
        ], false, cabinPlanTaper);

        // Lower Front Bumper Valance
        addPart(createCurvedBevelPanelGeo(noseW * 0.90, 0.16, 0.044, 0.026, 0.032), plasticMat, 0, groundY + 0.14, zNoseAt(noseW * 0.44) + 0.004);

        // CHMSL + Standard Vertical Pickup Taillights (customized per model below)
        const cabRoofHalfW = (cabinBaseW * 0.5) * evalTumblehome(roofY - 0.02, beltY, roofY, tumblehome);
        addPart(createTubeGeo([[-0.18, roofY + 0.02, cabRearZ - 0.055], [0, roofY + 0.02, cabRearZ - 0.058], [0.18, roofY + 0.02, cabRearZ - 0.055]], 0.014, 8, 6), brakeGlowMat, 0, 0, 0, 0, 0, 0, false);

        // Conformal OEM vertical pickup taillights (bespoke optical signature per model!)
        [-1, 1].forEach(side => {
            addOemRearLamp(side, 0.365, 0.455, beltY - 0.36, beltY - 0.02, beltY - 0.35, beltY - 0.02, 0.032, 0.006);
        });

        // Exhaust pipes (twin on Raptor V6 & Shark 6 Performance, single side on diesel trucks)
        if (isRaptor || id === 'byd_shark_6_performance') {
            [-1, 1].forEach(side => {
                addPart(new THREE.CylinderGeometry(0.048, 0.048, 0.22, 14), gunmetalMat, side * halfW * 0.56, groundY + 0.05, zTailAt(halfW * 0.56) - 0.01, Math.PI / 2, 0, 0, false);
            });
        } else {
            addPart(new THREE.CylinderGeometry(0.045, 0.045, 0.20, 14), chromeMat, halfW * 0.56, groundY + 0.05, zTailAt(halfW * 0.56) - 0.01, Math.PI / 2, 0, 0, false);
        }

        // --- PER-MODEL 4x4 PICKUP FASCIAS & DRLs (CLEAN OPEN BEDS, ZERO BED BARS) ---
        const uteGrilleBot = groundY + 0.28;
        const uteGrilleTop = hoodY - 0.05;
        const uteGrilleH = Math.max(0.28, uteGrilleTop - uteGrilleBot);
        const uteGrilleY = (uteGrilleBot + uteGrilleTop) * 0.5;

        if (id === 'toyota_hilux_rogue') {
            addSlattedGrille(noseW * 0.60, uteGrilleH, uteGrilleY, plasticMat, 4, plasticMat);
            addDecal(getEmblemTex('toyota'), 0.24, 0.13, 0, uteGrilleY + 0.04, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.50, 0.11, 0.028, 0.020, 0.022), silverSkidMat, 0, groundY + 0.11, zNoseAt(noseW * 0.25) + 0.010, -0.18, 0, 0);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.17, hoodY - 0.05, hoodY - 0.15, hoodY - 0.045, 0.046, 0.006);
                const fx = side * (noseW * 0.40);
                addPart(createCurvedBevelPanelGeo(0.13, 0.17, 0.020, 0.014, 0), lightHousingMat, fx, groundY + 0.28, zNoseAt(fx) + 0.006, 0, -side * 0.18, 0, false);
                addPart(new THREE.CylinderGeometry(0.028, 0.028, 0.020, 12), fogWarmMat, fx, groundY + 0.27, zNoseAt(fx) + 0.016, Math.PI / 2, -side * 0.18, 0, false);
            });
            addRearLedTube([[-bodyW * 0.35, beltY - 0.05], [0, beltY - 0.05], [bodyW * 0.35, beltY - 0.05]], -0.014, 0.012, glossBlackMat);

        } else if (id === 'toyota_hilux_gr_sport') {
            addSlattedGrille(noseW * 0.62, uteGrilleH, uteGrilleY, glossBlackMat, 3, darkGrilleMat);
            addPart(createCurvedBevelPanelGeo(noseW * 0.58, 0.085, 0.022, 0.012, 0.022), glossBlackMat, 0, uteGrilleY + 0.04, zNoseAt(noseW * 0.29) + 0.016, 0, 0, 0, false);
            addDecal(getEmblemTex('toyota_heritage'), 0.54, 0.15, 0, uteGrilleY + 0.04, zNoseAt(0) + 0.038);
            addDecal(getEmblemTex('gr_badge'), 0.15, 0.065, noseW * 0.21, uteGrilleY - 0.07, zNoseAt(noseW * 0.21) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.52, 0.12, 0.030, 0.020, 0.022), silverSkidMat, 0, groundY + 0.11, zNoseAt(noseW * 0.26) + 0.012, -0.18, 0, 0);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.17, hoodY - 0.05, hoodY - 0.15, hoodY - 0.045, 0.046, 0.006);
                const fx = side * (noseW * 0.40);
                addPart(createCurvedBevelPanelGeo(0.14, 0.18, 0.020, 0.014, 0), glossBlackMat, fx, groundY + 0.28, zNoseAt(fx) + 0.006, 0, -side * 0.18, 0, false);
                addPart(new THREE.CylinderGeometry(0.030, 0.030, 0.020, 12), fogWarmMat, fx, groundY + 0.27, zNoseAt(fx) + 0.016, Math.PI / 2, -side * 0.18, 0, false);
            });
            addDecal(getEmblemTex('gr_badge'), 0.18, 0.08, -bodyW * 0.26, beltY - 0.22, zTailAt(-bodyW * 0.26) - 0.008, Math.PI);

        } else if (id === 'isuzu_dmax_xterrain') {
            addSlattedGrille(noseW * 0.58, uteGrilleH, uteGrilleY, gunmetalMat, 2, gunmetalMat);
            addPart(createCurvedBevelPanelGeo(noseW * 0.52, 0.054, 0.022, 0.012, 0.022), gunmetalMat, 0, uteGrilleTop - 0.05, zNoseAt(noseW * 0.26) + 0.016);
            addPart(createCurvedBevelPanelGeo(noseW * 0.46, 0.046, 0.022, 0.012, 0.020), gunmetalMat, 0, uteGrilleY, zNoseAt(noseW * 0.23) + 0.016);
            addDecal(getEmblemTex('isuzu'), 0.38, 0.095, 0, uteGrilleTop - 0.05, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.50, 0.11, 0.026, 0.018, 0.022), silverSkidMat, 0, groundY + 0.11, zNoseAt(noseW * 0.25) + 0.010, -0.18, 0, 0);
            const dmaxDrlMat = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                emissive: 0xffffff,
                emissiveIntensity: 2.4,
                roughness: 0.06
            });
            const dmaxProjCoreMat = new THREE.MeshStandardMaterial({
                color: srgb(0xf8fafc),
                emissive: srgb(0xf8fafc),
                emissiveIntensity: 3.6,
                roughness: 0.05
            });
            [-1, 1].forEach(side => {
                // Smoked black inner housing & inward-scowling angled brow
                addOemFrontLamp(side, 0.245, 0.455, hoodY - 0.165, hoodY - 0.048, hoodY - 0.125, hoodY - 0.032, 0.048, 0.006);
                addFrontLedTube([
                    [side * noseW * 0.250, hoodY - 0.049],
                    [side * noseW * 0.450, hoodY - 0.033]
                ], 0.011, 0.0045, chromeMat);

                // Central Bi-LED projector barrel + cool-white emissive dome core
                const projX = side * noseW * 0.35;
                const projY = hoodY - 0.092;
                const projZ = zNoseAt(projX);
                addPart(new THREE.CylinderGeometry(0.030, 0.034, 0.022, 16), lightHousingMat, projX, projY, projZ + 0.008, Math.PI / 2, -side * 0.12, 0, false);
                const projCore = addPart(new THREE.SphereGeometry(0.022, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), dmaxProjCoreMat, projX, projY, projZ + 0.015, Math.PI / 2, -side * 0.12, 0, false);
                headlights.push(projCore);

                // Signature lower U / check-shaped LED DRL kicking up into thicker outer fang/blade
                const drlMain = addFrontLedTube([
                    [side * noseW * 0.245, hoodY - 0.132],
                    [side * noseW * 0.265, hoodY - 0.160],
                    [side * noseW * 0.365, hoodY - 0.146],
                    [side * noseW * 0.435, hoodY - 0.126],
                    [side * noseW * 0.452, hoodY - 0.046]
                ], 0.013, 0.0075, dmaxDrlMat);
                const drlFang = addFrontLedTube([
                    [side * noseW * 0.430, hoodY - 0.128],
                    [side * noseW * 0.448, hoodY - 0.088],
                    [side * noseW * 0.455, hoodY - 0.042]
                ], 0.014, 0.0105, dmaxDrlMat);
                headlights.push(drlMain, drlFang);

                // Vertical stacked lower bumper fog/turn pods inset in cheek vent
                const fx = side * (noseW * 0.40);
                addPart(createCurvedBevelPanelGeo(0.13, 0.20, 0.020, 0.014, 0), lightHousingMat, fx, groundY + 0.28, zNoseAt(fx) + 0.006, 0, -side * 0.18, 0, false);
                addPart(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12), amberMarkerMat, fx, groundY + 0.325, zNoseAt(fx) + 0.015, Math.PI / 2, -side * 0.18, 0, false);
                addPart(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 12), fogWarmMat, fx, groundY + 0.235, zNoseAt(fx) + 0.015, Math.PI / 2, -side * 0.18, 0, false);

                const rx = side * cabRoofHalfW * 0.84;
                addPart(createTubeGeo([[rx, roofTopY + 0.015, roofRearZ + 0.06], [rx, roofTopY + 0.025, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.01, roofFrontZ - 0.08]], 0.020, 12, 6), gunmetalMat);
            });

        } else if (id === 'mitsubishi_triton_athlete') {
            addSlattedGrille(noseW * 0.56, uteGrilleH, uteGrilleY, glossBlackMat, 3, glossBlackMat);
            addDecal(getEmblemTex('mitsubishi'), 0.20, 0.14, 0, uteGrilleY + 0.04, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.50, 0.11, 0.026, 0.018, 0.022), silverSkidMat, 0, groundY + 0.11, zNoseAt(noseW * 0.25) + 0.010, -0.18, 0, 0);
            [-1, 1].forEach(side => {
                addFrontLedTube([
                    [side * noseW * 0.28, hoodY - 0.12],
                    [side * noseW * 0.22, groundY + 0.44],
                    [side * noseW * 0.31, groundY + 0.24]
                ], 0.016, 0.020, glossBlackMat);
                [0.25, 0.33, 0.41].forEach(frac => {
                    addFrontLedTube([
                        [side * noseW * (frac - 0.022), hoodY - 0.055],
                        [side * noseW * (frac + 0.022), hoodY - 0.050]
                    ], 0.014, 0.009, drlWhiteMat);
                });
                addOemFrontLamp(side, 0.32, 0.455, groundY + 0.28, hoodY - 0.12, groundY + 0.29, hoodY - 0.12, 0.044, 0.006);
            });

        } else if (isShark) {
            const isPerf = id === 'byd_shark_6_performance';
            addSlattedGrille(noseW * 0.62, uteGrilleH, uteGrilleY, glossBlackMat, 3, darkGrilleMat);
            addDecal(getEmblemTex('byd'), 0.60, 0.20, 0, uteGrilleY, zNoseAt(0) + 0.036);
            addFrontLedTube([
                [-noseW * 0.43, hoodY - 0.045],
                [-noseW * 0.22, hoodY - 0.040],
                [0, hoodY - 0.040],
                [noseW * 0.22, hoodY - 0.040],
                [noseW * 0.43, hoodY - 0.045]
            ], 0.014, 0.011, drlWhiteMat);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.33, 0.455, groundY + 0.34, hoodY - 0.09, groundY + 0.34, hoodY - 0.09, 0.046, 0.006);
                const rx = side * cabRoofHalfW * 0.84;
                addPart(createTubeGeo([[rx, roofTopY + 0.015, roofRearZ + 0.06], [rx, roofTopY + 0.025, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.01, roofFrontZ - 0.08]], 0.020, 12, 6), isPerf ? glossBlackMat : plasticMat);
            });
            addPart(createCurvedBevelPanelGeo(noseW * 0.54, 0.12, 0.028, 0.020, 0.022), isPerf ? gunmetalMat : silverSkidMat, 0, groundY + 0.11, zNoseAt(noseW * 0.27) + 0.010, -0.16, 0, 0);
            addOemFullRearBar(0.41, beltY - 0.09, beltY - 0.02, 0.02, 0.006);
            addDecal(getEmblemTex('byd'), 0.46, 0.14, 0, beltY - 0.21, zTailAt(0) - 0.008, Math.PI);

        } else if (isRaptor) {
            addSlattedGrille(noseW * 0.64, uteGrilleH, uteGrilleY, plasticMat, 2, darkGrilleMat);
            addDecal(getEmblemTex('ford_raptor'), 0.84, 0.22, 0, uteGrilleY + 0.01, zNoseAt(0) + 0.036);
            [-0.14, 0, 0.14].forEach(mx => {
                addPart(new THREE.BoxGeometry(0.055, 0.020, 0.020), amberMarkerMat, mx, hoodY - 0.05, zNoseAt(mx) + 0.024, 0, 0, 0, false);
            });
            addPart(createCurvedBevelPanelGeo(noseW * 0.60, 0.15, 0.032, 0.020, 0.024), silverSkidMat, 0, groundY + 0.10, zNoseAt(noseW * 0.30) + 0.012, -0.22, 0, 0);
            [-0.32, 0.32].forEach(vx => {
                addPart(createCurvedBevelPanelGeo(0.22, 0.34, 0.018, 0.02, 0), glossBlackMat, vx, hoodY + 0.056, cabFrontZ + 0.55, Math.PI / 2, 0, 0, false);
            });
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.32, 0.455, groundY + 0.34, hoodY - 0.07, groundY + 0.34, hoodY - 0.07, 0.046, 0.006);
                const rx = side * cabRoofHalfW * 0.84;
                addPart(createTubeGeo([[rx, roofTopY + 0.015, roofRearZ + 0.06], [rx, roofTopY + 0.025, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.01, roofFrontZ - 0.08]], 0.020, 12, 6), plasticMat);
            });
            addDecal(getEmblemTex('ford_raptor'), 0.72, 0.18, 0, beltY - 0.20, zTailAt(0) - 0.008, Math.PI);

        } else {
            // Ford Ranger Wildtrak (clean open bed, zero sports/bed bars)
            addSlattedGrille(noseW * 0.62, uteGrilleH, uteGrilleY, gunmetalMat, 4, darkGrilleMat);
            addPart(createCurvedBevelPanelGeo(noseW * 0.68, 0.062, 0.024, 0.012, 0.024), gunmetalMat, 0, uteGrilleY, zNoseAt(noseW * 0.34) + 0.014);
            addDecal(getEmblemTex('ford'), 0.26, 0.14, 0, uteGrilleY, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.52, 0.11, 0.026, 0.020, 0.022), silverSkidMat, 0, groundY + 0.11, zNoseAt(noseW * 0.26) + 0.010, -0.18, 0, 0);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.32, 0.455, groundY + 0.33, hoodY - 0.07, groundY + 0.33, hoodY - 0.07, 0.046, 0.006);
                const rx = side * cabRoofHalfW * 0.84;
                addPart(createTubeGeo([[rx, roofTopY + 0.015, roofRearZ + 0.06], [rx, roofTopY + 0.025, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.01, roofFrontZ - 0.08]], 0.020, 12, 6), silverSkidMat);
            });
        }

    // =================================================================
    // B. BOXY 4x4 OFF-ROAD SUVs (SUZUKI JIMNY 5-DOOR & GWM TANK 300 HEV)
    // =================================================================
    } else if (spec.archetype === 'offroad_box') {
        activePlanTaper = 0.05;
        const isJimny = id === 'suzuki_jimny_5door';
        wheelRadius = isJimny ? 0.365 : 0.425;
        wheelWidth = Math.max(0.22, (spec.tyreWidthMm / 1000) * 1.16);
        wheelX = halfW - wheelWidth * 0.41;
        wheelFrontZ = WB * 0.50;
        wheelRearZ = -WB * 0.50;
        groundY = isJimny ? 0.25 : 0.28;
        archRadius = wheelRadius + (isJimny ? 0.080 : 0.090);
        exhaustY = groundY + 0.06;
        exhaustZ = -halfL;
        hasFenderCladding = true;
        prominentFlares = true;

        const beltY = H * 0.600;
        const hoodY = H * 0.585;
        const roofY = H * 0.99;
        const tumblehome = isJimny ? 0.09 : 0.12; // Classic upright off-road greenhouse
        const cabinPlanTaper = activePlanTaper * 0.4;
        const cabinBaseW = bodyW * 0.95;
        roofTopY = roofY + 0.058;

        const wsBaseZ = halfL * (isJimny ? 0.34 : 0.32);
        const roofFrontZ = halfL * (isJimny ? 0.19 : 0.15);
        const roofRearZ = -halfL * (isJimny ? 0.86 : 0.82);

        mirrorZ = wsBaseZ - 0.12;
        mirrorY = hoodY + 0.065;
        mirrorX = (cabinBaseW * 0.5) * evalTumblehome(mirrorY, beltY, roofY, tumblehome);
        doorHandleY = beltY - 0.10;
        handleZs = [0.18, -0.58];
        antennaZ = roofRearZ + 0.22;

        // SECTION 1+2: Seamless Boxy Tapered Nose + Flared Lower Body with Concentric Arches
        const boxLowerShape = new THREE.Shape();
        boxLowerShape.moveTo(tailZ + 0.08, groundY + 0.02);
        traceWheelArchCutout(boxLowerShape, wheelRearZ, wheelRadius, groundY + 0.01, archRadius);
        traceWheelArchCutout(boxLowerShape, wheelFrontZ, wheelRadius, groundY + 0.01, archRadius);
        traceLowerNoseContour(boxLowerShape, groundY, hoodY, wsBaseZ, hoodY + 0.020);
        boxLowerShape.lineTo(tailZ + 0.04, beltY + 0.025);
        boxLowerShape.quadraticCurveTo(tailZ, beltY + 0.005, tailZ, groundY + 0.18);
        boxLowerShape.quadraticCurveTo(tailZ + 0.02, groundY + 0.05, tailZ + 0.08, groundY + 0.02);
        boxLowerShape.closePath();

        addCenteredSection(boxLowerShape, bodyW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ, wheelRearZ, archR: archRadius,
            tumblehome: 0, planTaper: activePlanTaper, rockerTuck: 0.05, crown: 0.016
        }, bodyMat);

        addHoodPowerDome(wsBaseZ + 0.04, noseZ - 0.16, hoodY + 0.018, hoodY - 0.004, W * 0.56);

        // SECTION 3: Upright Boxy Tumblehome Greenhouse Cabin
        const boxCabinShape = new THREE.Shape();
        boxCabinShape.moveTo(tailZ + 0.06, beltY - 0.04);
        boxCabinShape.lineTo(wsBaseZ + 0.02, hoodY - 0.02);
        boxCabinShape.lineTo(wsBaseZ, hoodY + 0.020);
        boxCabinShape.lineTo(roofFrontZ + 0.04, roofY - 0.035);
        boxCabinShape.quadraticCurveTo(roofFrontZ, roofY, roofFrontZ - 0.06, roofY);
        boxCabinShape.lineTo(roofRearZ + 0.06, roofY);
        boxCabinShape.quadraticCurveTo(roofRearZ, roofY, roofRearZ - 0.03, roofY - 0.04);
        boxCabinShape.lineTo(tailZ + 0.05, beltY + 0.025);
        boxCabinShape.closePath();

        addCenteredSection(boxCabinShape, cabinBaseW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ: null, wheelRearZ: null, archR: archRadius,
            tumblehome, planTaper: cabinPlanTaper, rockerTuck: 0, crown: 0.018,
            shoulderCrease: 0, archBlister: 0, refFullWidth: cabinBaseW
        }, bodyMat);

        addRoofCap(roofRearZ + 0.02, roofFrontZ - 0.03, roofY - 0.01, roofY + 0.008, roofY - 0.005, cabinBaseW, beltY, roofY, tumblehome, roofMat);

        // Flush Upright Windshield, Rear Glass & 3-Pane Boxy Side Windows
        addPart(createFlushWindshieldGeo({
            zBottom: wsBaseZ - 0.01, yBottom: hoodY + 0.035,
            zTop: roofFrontZ + 0.03, yTop: roofY - 0.030,
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.018, widthFracBottom: 0.86, widthFracTop: 0.87, isRear: false, proudOffset: 0.052
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addPart(createFlushWindshieldGeo({
            zBottom: THREE.MathUtils.lerp(tailZ + 0.05, roofRearZ - 0.03, 0.04),
            yBottom: THREE.MathUtils.lerp(beltY + 0.025, roofY - 0.04, 0.04),
            zTop: THREE.MathUtils.lerp(tailZ + 0.05, roofRearZ - 0.03, 0.96),
            yTop: THREE.MathUtils.lerp(beltY + 0.025, roofY - 0.04, 0.96),
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.018, widthFracBottom: 0.82, widthFracTop: 0.84, isRear: true, proudOffset: 0.056
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addWindshieldCowlAndWipers(wsBaseZ + 0.02, hoodY + 0.020, cabinBaseW * 0.78);

        addTumblehomeSideWindows([
            [tailZ + 0.16, beltY + 0.045],
            [wsBaseZ - 0.08, hoodY + 0.035],
            [roofFrontZ + 0.01, roofY - 0.035],
            [roofRearZ + 0.08, roofY - 0.035]
        ], cabinBaseW, beltY, roofY, tumblehome, [
            { z1: 0.02, y1: beltY + 0.035, z2: 0.00, y2: roofY - 0.03 },
            { z1: -WB * 0.36, y1: beltY + 0.04, z2: -WB * 0.38, y2: roofY - 0.03 }
        ], false, cabinPlanTaper);

        // Chunky Matte-Black Front & Rear Off-Road Bumpers (no floating side-step tubes)
        addPart(createCurvedBevelPanelGeo(bodyW * 0.96, 0.20, 0.13, 0.028, 0.020), plasticMat, 0, groundY + 0.15, zNoseAt(0) + 0.018);
        addPart(createCurvedBevelPanelGeo(bodyW * 0.96, 0.19, 0.12, 0.028, -0.018), plasticMat, 0, groundY + 0.14, zTailAt(0) - 0.018);

        // Full-Size Rear-Mounted Spare Tire on Tailgate!
        const spareR = wheelRadius * 0.94;
        const spareW = wheelWidth * 0.90;
        const spareTireGeo = createGroovedTireGeo(spareR, spareW, spareR * 0.60);
        spareTireGeo.rotateY(Math.PI / 2);
        const spareGroup = new THREE.Group();
        spareGroup.position.set(isJimny ? -0.10 : 0, beltY - 0.02, zTailAt(0) - spareW * 0.52 - 0.02);
        const spareTireMat = new THREE.MeshStandardMaterial({ color: srgb(0x131519), roughness: 0.86, metalness: 0.06 });
        const spareMesh = new THREE.Mesh(spareTireGeo, spareTireMat);
        spareMesh.castShadow = true;
        spareGroup.add(spareMesh);
        const spareHub = new THREE.Mesh(
            new THREE.CylinderGeometry(spareR * 0.62, spareR * 0.62, spareW * 0.82, 20),
            isJimny ? gunmetalMat : plasticMat
        );
        spareHub.rotation.x = Math.PI / 2;
        spareGroup.add(spareHub);
        if (!isJimny) {
            // Tank 300 central spare-wheel cover ring
            const cover = new THREE.Mesh(new THREE.CylinderGeometry(spareR * 0.42, spareR * 0.44, 0.06, 20), gunmetalMat);
            cover.rotation.x = Math.PI / 2;
            cover.position.z = -spareW * 0.42;
            spareGroup.add(cover);
        }
        chassisGroup.add(spareGroup);

        if (isJimny) {
            // Suzuki Jimny 5-Door: Matte-black front fascia, 5 vertical chrome-rimmed slots, round halo headlamps, amber turn lamps
            const grilleH = 0.28;
            const grilleY = (groundY + 0.30 + hoodY - 0.06) * 0.5;
            addPart(createCurvedBevelPanelGeo(noseW * 0.92, grilleH, 0.026, 0.020, 0.014), plasticMat, 0, grilleY, zNoseAt(0) + 0.008, 0, 0, 0, false);
            for (let s = -2; s <= 2; s++) {
                const sx = s * (noseW * 0.115);
                addPart(createCurvedBevelPanelGeo(0.065, 0.18, 0.018, 0.012, 0.004), darkGrilleMat, sx, grilleY, zNoseAt(sx) + 0.016, 0, 0, 0, false);
                addPart(createCurvedBevelPanelGeo(0.078, 0.195, 0.016, 0.014, 0.004, 0.010), chromeMat, sx, grilleY, zNoseAt(sx) + 0.020, 0, 0, 0, false);
            }
            addDecal(getEmblemTex('suzuki'), 0.12, 0.10, 0, grilleY, zNoseAt(0) + 0.034);
            [-1, 1].forEach(side => {
                const hx = side * noseW * 0.36;
                addRoundHaloHeadlamp(hx, grilleY, 0.088);
                // Outer amber turn-signal dot
                addPart(new THREE.CylinderGeometry(0.026, 0.026, 0.020, 14), amberMarkerMat, side * noseW * 0.45, grilleY - 0.04, zNoseAt(side * noseW * 0.45) + 0.016, Math.PI / 2, 0, 0, false);
                // Bumper-mounted horizontal 3-chamber Jimny taillights embedded flush in rear bumper
                addOemRearLamp(side, 0.22, 0.44, groundY + 0.10, groundY + 0.20, groundY + 0.10, groundY + 0.20, 0.016, 0.006, x => zTailAt(x) - 0.074);
            });
        } else {
            // GWM Tank 300 HEV: Bold 3-bar grille + TANK crest + round halo headlamps with bisecting LED bar + vertical pill taillights
            const grilleY = (groundY + 0.31 + hoodY - 0.06) * 0.5;
            addSlattedGrille(noseW * 0.86, 0.32, grilleY, glossBlackMat, 3, gunmetalMat);
            addDecal(getEmblemTex('tank'), 0.18, 0.18, 0, grilleY, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.56, 0.11, 0.028, 0.018, 0.018), silverSkidMat, 0, groundY + 0.08, zNoseAt(noseW * 0.28) + 0.026, -0.18, 0, 0);
            const roofHalfW = (cabinBaseW * 0.5) * evalTumblehome(roofY - 0.02, beltY, roofY, tumblehome);
            [-1, 1].forEach(side => {
                const hx = side * noseW * 0.36;
                addRoundHaloHeadlamp(hx, grilleY, 0.102);
                // Roof rails
                const rx = side * roofHalfW * 0.86;
                addPart(createTubeGeo([[rx, roofTopY + 0.018, roofRearZ + 0.10], [rx, roofTopY + 0.026, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.016, roofFrontZ - 0.08]], 0.022, 12, 6), plasticMat);
                // Vertical Tank 300 pill taillights (twin parallel glowing ruby bars)
                addOemRearLamp(side, 0.375, 0.455, beltY - 0.32, beltY + 0.02, beltY - 0.32, beltY + 0.02, 0.030, 0.006);
            });
        }

    // =================================================================
    // C. MODERN SUVs & EV CROSSOVERS (6 MODELS: X50, X70, OMODA C9, SEALION 7, ATIVA, TRAZ)
    // =================================================================
    } else if (spec.archetype === 'suv') {
        const isX50 = id === 'proton_x50';
        const isX70 = id === 'proton_x70';
        const isX30 = id === 'proton_x30_ihev';
        const isOmoda = id === 'omoda_c9_phev';
        const isSealion = id === 'byd_sealion_7_perf';
        const isAtiva = id === 'perodua_ativa_turbo';
        const isTraz = id === 'perodua_traz';
        const isCoupeSUV = isOmoda || isSealion;

        activePlanTaper = isCoupeSUV ? 0.12 : 0.11;
        wheelRadius = isSealion ? 0.365 : (isOmoda ? 0.375 : (isX70 ? 0.375 : (isX50 ? 0.355 : ((isX30 || isTraz) ? 0.35 : 0.34))));
        wheelWidth = Math.max(0.22, (spec.tyreWidthMm / 1000) * 1.14);
        wheelX = halfW - wheelWidth * 0.43;
        wheelFrontZ = WB * 0.50;
        wheelRearZ = -WB * 0.50;
        groundY = isSealion ? 0.175 : (isX50 ? 0.19 : (isX30 ? 0.195 : 0.205));
        archRadius = wheelRadius + (isCoupeSUV ? 0.056 : 0.068);
        exhaustY = groundY + 0.08;
        exhaustZ = -halfL;
        hasFenderCladding = !isSealion;

        const beltY = H * (isCoupeSUV ? 0.605 : 0.585);
        const hoodY = H * (isCoupeSUV ? 0.548 : 0.530);
        const roofY = H * 0.99;
        const tumblehome = isCoupeSUV ? 0.23 : 0.20;
        const cabinPlanTaper = activePlanTaper * 0.6;
        const cabinBaseW = bodyW * 0.96;
        roofTopY = roofY + 0.062;

        const wsBaseZ = halfL * (isAtiva ? 0.39 : (isCoupeSUV ? 0.34 : 0.36));
        const roofFrontZ = halfL * (isAtiva ? 0.12 : (isCoupeSUV ? 0.05 : 0.08));
        const roofRearZ = -halfL * (isSealion ? 0.54 : (isOmoda ? 0.60 : (isX50 ? 0.67 : (isX30 ? 0.68 : 0.73))));

        mirrorZ = wsBaseZ - 0.16;
        mirrorY = hoodY + 0.060;
        mirrorX = (cabinBaseW * 0.5) * evalTumblehome(mirrorY, beltY, roofY, tumblehome);
        doorHandleY = beltY - 0.10;
        handleZs = [0.22, -0.66];
        antennaZ = roofRearZ + 0.28;

        // SECTION 1+2: Seamless Tapered Nose + Flared Fender Shoulders & Rear Body
        const suvLowerShape = new THREE.Shape();
        suvLowerShape.moveTo(tailZ + 0.14, groundY + 0.02);
        traceWheelArchCutout(suvLowerShape, wheelRearZ, wheelRadius, groundY + 0.01, archRadius);
        traceWheelArchCutout(suvLowerShape, wheelFrontZ, wheelRadius, groundY + 0.01, archRadius);
        traceLowerNoseContour(suvLowerShape, groundY, hoodY, wsBaseZ, hoodY + 0.020);
        suvLowerShape.lineTo(tailZ + 0.03, beltY + 0.025);
        suvLowerShape.quadraticCurveTo(tailZ, beltY + 0.01, tailZ, groundY + 0.20);
        suvLowerShape.quadraticCurveTo(tailZ + 0.02, groundY + 0.06, tailZ + 0.14, groundY + 0.02);
        suvLowerShape.closePath();

        addCenteredSection(suvLowerShape, bodyW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ, wheelRearZ, archR: archRadius,
            tumblehome: 0, planTaper: activePlanTaper, rockerTuck: 0.09, crown: 0.024
        }, bodyMat);

        addHoodPowerDome(wsBaseZ + 0.05, noseZ - 0.24, hoodY + 0.018, hoodY - 0.004, W * 0.50);

        // SECTION 3: Separate Tumblehome Greenhouse Cabin (~78% roof width)
        const suvRearTopY = roofY - (isCoupeSUV ? 0.048 : 0.030);
        const suvCabinShape = new THREE.Shape();
        suvCabinShape.moveTo(tailZ + 0.06, beltY - 0.04);
        suvCabinShape.lineTo(wsBaseZ + 0.04, hoodY - 0.02);
        suvCabinShape.lineTo(wsBaseZ, hoodY + 0.020);
        suvCabinShape.lineTo(roofFrontZ + 0.08, roofY - 0.045);
        suvCabinShape.quadraticCurveTo(roofFrontZ, roofY - 0.005, roofFrontZ - 0.10, roofY);
        suvCabinShape.bezierCurveTo(
            roofFrontZ - 0.45, roofY + 0.016,
            roofRearZ + 0.45, roofY + 0.004,
            roofRearZ, suvRearTopY
        );
        suvCabinShape.lineTo(tailZ + 0.05, beltY + 0.025);
        suvCabinShape.closePath();

        addCenteredSection(suvCabinShape, cabinBaseW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ: null, wheelRearZ: null, archR: archRadius,
            tumblehome, planTaper: cabinPlanTaper, rockerTuck: 0, crown: 0.026,
            shoulderCrease: 0, archBlister: 0, refFullWidth: cabinBaseW
        }, bodyMat);

        addRoofCap(roofRearZ + 0.02, roofFrontZ - 0.05, suvRearTopY, roofY + 0.014, roofY - 0.006, cabinBaseW, beltY, roofY, tumblehome, roofMat);

        // Two-tone black A-pillars seated tightly into cabin A-pillar contour
        if (spec.roofColor) {
            [-1, 1].forEach(side => {
                const xBase = side * (cabinBaseW * 0.5 - 0.010);
                const xTop = side * (cabinBaseW * 0.5 * evalTumblehome(roofY - 0.03, beltY, roofY, tumblehome) - 0.008);
                addPart(createTubeGeo([[xBase, hoodY + 0.035, wsBaseZ], [(xBase + xTop) * 0.5, (hoodY + roofTopY) * 0.5, (wsBaseZ + roofFrontZ) * 0.5], [xTop, roofTopY - 0.025, roofFrontZ]], 0.024, 10, 6), roofMat);
            });
        }

        // Flush Glass
        addPart(createFlushWindshieldGeo({
            zBottom: wsBaseZ - 0.01, yBottom: hoodY + 0.035,
            zTop: roofFrontZ + 0.04, yTop: roofY - 0.035,
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.026, widthFracBottom: 0.85, widthFracTop: 0.86, isRear: false, proudOffset: 0.052
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addPart(createFlushWindshieldGeo({
            zBottom: THREE.MathUtils.lerp(tailZ + 0.05, roofRearZ, 0.04),
            yBottom: THREE.MathUtils.lerp(beltY + 0.025, suvRearTopY, 0.04),
            zTop: THREE.MathUtils.lerp(tailZ + 0.05, roofRearZ, 0.95),
            yTop: THREE.MathUtils.lerp(beltY + 0.025, suvRearTopY, 0.95),
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.026, widthFracBottom: 0.82, widthFracTop: 0.84, isRear: true, proudOffset: 0.056
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addWindshieldCowlAndWipers(wsBaseZ + 0.02, hoodY + 0.020, cabinBaseW * 0.78);

        addTumblehomeSideWindows([
            [tailZ + 0.24, beltY + 0.045],
            [wsBaseZ - 0.10, hoodY + 0.035],
            [roofFrontZ + 0.01, roofY - 0.035],
            [roofFrontZ - 0.35, roofY - 0.018, roofRearZ + 0.35, roofY - 0.022, roofRearZ + 0.08, roofY - (isCoupeSUV ? 0.055 : 0.042)]
        ], cabinBaseW, beltY, roofY, tumblehome, [
            { z1: 0.02, y1: (hoodY + 0.035 + beltY + 0.045) * 0.5, z2: -0.02, y2: roofY - 0.03 },
            { z1: -WB * 0.34, y1: beltY + 0.042, z2: -WB * 0.38, y2: roofY - 0.038 }
        ], isX70 || isOmoda, cabinPlanTaper);

        const wsTopW = cabinBaseW * evalTumblehome(roofY - 0.04, beltY, roofY, tumblehome) * 0.90;
        addPart(createCurvedBevelPanelGeo(wsTopW, 0.18, 0.030, 0.02, -0.024), spec.roofColor ? glossBlackMat : bodyMat, 0, roofTopY - 0.045, roofRearZ - 0.09, Math.PI * 0.44, 0, 0);
        addPart(createTubeGeo([[-0.18, roofTopY - 0.045, roofRearZ - 0.18], [0, roofTopY - 0.045, roofRearZ - 0.19], [0.18, roofTopY - 0.045, roofRearZ - 0.18]], 0.012, 8, 6), brakeGlowMat, 0, 0, 0, 0, 0, 0, false);

        // --- PER-MODEL SUV FASCIAS, DRLs & REAR SIGNATURES ---
        if (isX50) {
            addSlattedGrille(noseW * 0.58, 0.17, hoodY - 0.13, glossBlackMat, 2, darkGrilleMat);
            addFrontLedTube([
                [-noseW * 0.28, hoodY - 0.09],
                [-noseW * 0.17, hoodY - 0.20],
                [0, hoodY - 0.21],
                [noseW * 0.17, hoodY - 0.20],
                [noseW * 0.28, hoodY - 0.09]
            ], 0.020, 0.011, redAccentMat);
            addDecal(getEmblemTex('proton'), 0.17, 0.17, 0, hoodY - 0.13, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.78, 0.10, 0.026, 0.02, 0.028), glossBlackMat, 0, groundY + 0.09, zNoseAt(noseW * 0.39) + 0.010);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.145, hoodY - 0.045, hoodY - 0.125, hoodY - 0.030, 0.046, 0.006);
                const ix = side * noseW * 0.40;
                addPart(createCurvedBevelPanelGeo(0.17, 0.16, 0.020, 0.016, 0), glossBlackMat, ix, groundY + 0.21, zNoseAt(ix) + 0.008, 0, -side * 0.18, side * 0.12);
            });
            addRearLedTube([[-bodyW * 0.165, beltY - 0.01], [0, beltY - 0.01], [bodyW * 0.165, beltY - 0.01]], -0.010, 0.016, glossBlackMat);
            [-1, 1].forEach(side => {
                addOemRearLamp(side, 0.16, 0.455, beltY - 0.055, beltY + 0.040, beltY - 0.060, beltY + 0.042, 0.032, 0.006);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.78, 0.12, 0.030, 0.022, -0.022), glossBlackMat, 0, groundY + 0.09, zTailAt(bodyW * 0.39) - 0.014);
            // Quad chrome exhausts
            [-0.54, -0.41, 0.41, 0.54].forEach(ex => {
                addPart(new THREE.CylinderGeometry(0.040, 0.040, 0.16, 14), chromeMat, ex, groundY + 0.07, zTailAt(ex) - 0.016, Math.PI / 2, 0, 0, false);
            });

        } else if (isX70) {
            addSlattedGrille(noseW * 0.62, 0.22, hoodY - 0.15, chromeMat, 3, darkGrilleMat);
            addDecal(getEmblemTex('proton'), 0.18, 0.18, 0, hoodY - 0.15, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.62, 0.10, 0.026, 0.018, 0.022), silverSkidMat, 0, groundY + 0.09, zNoseAt(noseW * 0.31) + 0.010);
            [-1, 1].forEach(side => {
                const hx = side * noseW * 0.38;
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.15, hoodY - 0.04, hoodY - 0.135, hoodY - 0.03, 0.046, 0.006);
                addPart(createCurvedBevelPanelGeo(0.16, 0.11, 0.020, 0.016, 0, 0.012), chromeMat, hx, groundY + 0.21, zNoseAt(hx) + 0.008, 0, -side * 0.18, 0, false);
                const rx = side * wsTopW * 0.46;
                addPart(createTubeGeo([[rx, roofTopY + 0.012, roofRearZ + 0.14], [rx, roofTopY + 0.024, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.008, roofFrontZ - 0.10]], 0.018, 12, 6), chromeMat);
            });
            const x70SunroofZ = (roofFrontZ + roofRearZ) * 0.5 - 0.04;
            const x70SunroofLen = Math.max(0.55, Math.min(0.88, (roofFrontZ - roofRearZ) * 0.58));
            addPart(createCurvedBevelPanelGeo(wsTopW * 0.68, x70SunroofLen, 0.018, 0.04, 0), glassMat, 0, roofY + 0.098, x70SunroofZ, Math.PI / 2, 0, 0, false);
            addRearLedTube([[-bodyW * 0.175, beltY - 0.02], [0, beltY - 0.02], [bodyW * 0.175, beltY - 0.02]], -0.012, 0.013, chromeMat);
            [-1, 1].forEach(side => {
                addOemRearLamp(side, 0.17, 0.455, beltY - 0.075, beltY + 0.040, beltY - 0.075, beltY + 0.042, 0.032, 0.006);
                addPart(new THREE.CylinderGeometry(0.044, 0.044, 0.16, 14), chromeMat, side * 0.52, groundY + 0.07, zTailAt(side * 0.52) - 0.016, Math.PI / 2, 0, 0, false);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.62, 0.10, 0.030, 0.018, -0.022), silverSkidMat, 0, groundY + 0.08, zTailAt(bodyW * 0.31) - 0.014);

        } else if (isOmoda) {
            // Omoda C9 PHEV: Frameless diamond-matrix grille, OMODA lettering, vertical fang DRLs, full-width rear LED bar
            const omodaGrilleBot = groundY + 0.20;
            const omodaGrilleTop = hoodY - 0.10;
            addSlattedGrille(noseW * 0.68, Math.max(0.28, omodaGrilleTop - omodaGrilleBot), (omodaGrilleBot + omodaGrilleTop) * 0.5, darkGrilleMat, 4, chromeMat);
            addDecal(getEmblemTex('omoda'), 0.60, 0.13, 0, hoodY - 0.055, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.72, 0.10, 0.024, 0.018, 0.024), glossBlackMat, 0, groundY + 0.09, zNoseAt(noseW * 0.36) + 0.010);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.24, 0.455, hoodY - 0.125, hoodY - 0.040, hoodY - 0.115, hoodY - 0.035, 0.046, 0.006);
                addFrontLedTube([
                    [side * noseW * 0.42, hoodY - 0.13],
                    [side * noseW * 0.43, groundY + 0.29],
                    [side * noseW * 0.39, groundY + 0.18]
                ], 0.016, 0.010, drlWhiteMat);
                const rx = side * wsTopW * 0.46;
                addPart(createTubeGeo([[rx, roofTopY + 0.010, roofRearZ + 0.14], [rx, roofTopY + 0.018, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.008, roofFrontZ - 0.10]], 0.016, 12, 6), glossBlackMat);
            });
            addOemFullRearBar(0.445, beltY - 0.045, beltY + 0.045, 0.030, 0.006);
            addPart(createCurvedBevelPanelGeo(bodyW * 0.80, 0.12, 0.030, 0.020, -0.024), glossBlackMat, 0, groundY + 0.09, zTailAt(bodyW * 0.40) - 0.014);
            [-0.56, -0.44, 0.44, 0.56].forEach(ex => {
                addPart(new THREE.CylinderGeometry(0.038, 0.038, 0.15, 12), gunmetalMat, ex, groundY + 0.08, zTailAt(ex) - 0.016, Math.PI / 2, 0, 0, false);
            });

        } else if (isSealion) {
            // BYD Sealion 7 Performance: Smooth closed EV nose, boomerang DRLs, fastback roofline, ocean-wave rear LED bar (NO exhausts!)
            addDecal(getEmblemTex('byd'), 0.34, 0.12, 0, hoodY - 0.08, zNoseAt(0) + 0.036);
            addSlattedGrille(noseW * 0.66, 0.14, groundY + 0.15, glossBlackMat, 2, darkGrilleMat);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.23, 0.455, hoodY - 0.15, hoodY - 0.055, hoodY - 0.12, hoodY - 0.035, 0.048, 0.006);
                const ix = side * noseW * 0.40;
                addPart(createCurvedBevelPanelGeo(0.15, 0.18, 0.020, 0.016, 0), glossBlackMat, ix, groundY + 0.22, zNoseAt(ix) + 0.008, 0, -side * 0.20, side * 0.14, false);
            });
            const sealionSunroofZ = (roofFrontZ + roofRearZ) * 0.5 - 0.04;
            const sealionSunroofLen = Math.max(0.55, Math.min(0.92, (roofFrontZ - roofRearZ) * 0.62));
            addPart(createCurvedBevelPanelGeo(wsTopW * 0.76, sealionSunroofLen, 0.016, 0.04, 0), glassMat, 0, roofY + 0.098, sealionSunroofZ, Math.PI / 2, 0, 0, false);
            addPart(createCurvedBevelPanelGeo(bodyW * 0.78, 0.075, 0.022, 0.014, -0.022), glossBlackMat, 0, beltY + 0.045, tailZ + 0.045, -0.18, 0, 0);
            addOemFullRearBar(0.445, beltY - 0.050, beltY + 0.040, 0.030, 0.006);
            addPart(createCurvedBevelPanelGeo(bodyW * 0.82, 0.14, 0.030, 0.022, -0.026), glossBlackMat, 0, groundY + 0.10, zTailAt(bodyW * 0.41) - 0.014);

        } else if (isX30) {
            // Proton X30 i-HEV: Infinite-Weave-inspired dark-slatted grille, cyan/silver hybrid accent, slim LED headlamps, wrap-around rear lightbar
            const hybridCyanMat = new THREE.MeshStandardMaterial({
                color: srgb(0x22d3ee),
                emissive: srgb(0x06b6d4),
                emissiveIntensity: 0.95,
                metalness: 0.45,
                roughness: 0.22
            });
            addSlattedGrille(noseW * 0.60, 0.20, hoodY - 0.14, glossBlackMat, 3, darkGrilleMat);
            addFrontLedTube([
                [-noseW * 0.28, hoodY - 0.055],
                [0, hoodY - 0.050],
                [noseW * 0.28, hoodY - 0.055]
            ], 0.016, 0.009, chromeMat);
            addFrontLedTube([
                [-noseW * 0.26, hoodY - 0.225],
                [0, hoodY - 0.232],
                [noseW * 0.26, hoodY - 0.225]
            ], 0.016, 0.007, hybridCyanMat);
            addDecal(getEmblemTex('proton'), 0.17, 0.17, 0, hoodY - 0.13, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.68, 0.09, 0.024, 0.018, 0.022), glossBlackMat, 0, groundY + 0.09, zNoseAt(noseW * 0.34) + 0.010);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.24, 0.455, hoodY - 0.135, hoodY - 0.042, hoodY - 0.115, hoodY - 0.030, 0.046, 0.006);
                const ix = side * noseW * 0.40;
                addPart(createCurvedBevelPanelGeo(0.15, 0.17, 0.020, 0.016, 0), glossBlackMat, ix, groundY + 0.21, zNoseAt(ix) + 0.008, 0, -side * 0.18, side * 0.10, false);
                const rx = side * wsTopW * 0.46;
                addPart(createTubeGeo([[rx, roofTopY + 0.012, roofRearZ + 0.12], [rx, roofTopY + 0.022, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.010, roofFrontZ - 0.10]], 0.016, 12, 6), glossBlackMat);
            });
            addOemFullRearBar(0.440, beltY - 0.040, beltY + 0.040, 0.030, 0.006);
            addPart(createCurvedBevelPanelGeo(bodyW * 0.76, 0.11, 0.030, 0.020, -0.022), glossBlackMat, 0, groundY + 0.09, zTailAt(bodyW * 0.38) - 0.014);

        } else if (isTraz) {
            // Perodua Traz 1.5
            addSlattedGrille(noseW * 0.62, 0.25, hoodY - 0.19, glossBlackMat, 3, darkGrilleMat);
            addFrontLedTube([[-noseW * 0.28, hoodY - 0.06], [0, hoodY - 0.055], [noseW * 0.28, hoodY - 0.06]], 0.016, 0.012, chromeMat);
            addDecal(getEmblemTex('perodua'), 0.18, 0.11, 0, hoodY - 0.10, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.54, 0.09, 0.024, 0.016, 0.020), silverSkidMat, 0, groundY + 0.08, zNoseAt(noseW * 0.27) + 0.010);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.135, hoodY - 0.040, hoodY - 0.120, hoodY - 0.030, 0.046, 0.006);
                const fx = side * noseW * 0.39;
                addPart(createCurvedBevelPanelGeo(0.14, 0.17, 0.020, 0.014, 0), lightHousingMat, fx, groundY + 0.21, zNoseAt(fx) + 0.008, 0, -side * 0.18, 0, false);
                addPart(new THREE.CylinderGeometry(0.024, 0.024, 0.020, 12), fogWarmMat, fx, groundY + 0.20, zNoseAt(fx) + 0.018, Math.PI / 2, -side * 0.18, 0, false);
                const rx = side * wsTopW * 0.46;
                addPart(createTubeGeo([[rx, roofTopY + 0.012, roofRearZ + 0.12], [rx, roofTopY + 0.022, (roofFrontZ + roofRearZ) * 0.5], [rx, roofTopY + 0.010, roofFrontZ - 0.10]], 0.016, 12, 6), glossBlackMat);
            });
            addRearLedTube([[-bodyW * 0.165, beltY - 0.01], [0, beltY - 0.01], [bodyW * 0.165, beltY - 0.01]], -0.012, 0.016, glossBlackMat);
            [-1, 1].forEach(side => {
                addOemRearLamp(side, 0.16, 0.455, beltY - 0.055, beltY + 0.042, beltY - 0.055, beltY + 0.042, 0.032, 0.006);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.58, 0.10, 0.028, 0.018, -0.020), silverSkidMat, 0, groundY + 0.08, zTailAt(bodyW * 0.29) - 0.014);

        } else {
            // Perodua Ativa 1.0 Turbo AV
            addSlattedGrille(noseW * 0.60, 0.26, hoodY - 0.18, plasticMat, 3, plasticMat);
            addFrontLedTube([[-noseW * 0.28, hoodY - 0.055], [0, hoodY - 0.050], [noseW * 0.28, hoodY - 0.055]], 0.016, 0.012, chromeMat);
            addDecal(getEmblemTex('perodua'), 0.18, 0.11, 0, hoodY - 0.11, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.52, 0.09, 0.024, 0.016, 0.020), silverSkidMat, 0, groundY + 0.08, zNoseAt(noseW * 0.26) + 0.010);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.135, hoodY - 0.040, hoodY - 0.120, hoodY - 0.030, 0.046, 0.006);
                const fx = side * noseW * 0.39;
                addPart(createCurvedBevelPanelGeo(0.14, 0.20, 0.020, 0.016, 0), lightHousingMat, fx, groundY + 0.22, zNoseAt(fx) + 0.008, 0, -side * 0.18, side * 0.10, false);
                addFrontLedTube([[fx, groundY + 0.28], [fx, groundY + 0.17]], 0.016, 0.009, drlWhiteMat);
            });
            addRearLedTube([[-bodyW * 0.165, beltY - 0.01], [0, beltY - 0.01], [bodyW * 0.165, beltY - 0.01]], -0.012, 0.016, glossBlackMat);
            [-1, 1].forEach(side => {
                addOemRearLamp(side, 0.16, 0.455, beltY - 0.055, beltY + 0.045, beltY - 0.055, beltY + 0.045, 0.032, 0.006);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.54, 0.10, 0.028, 0.018, -0.020), silverSkidMat, 0, groundY + 0.08, zTailAt(bodyW * 0.27) - 0.014);
        }

    // =================================================================
    // D. COMPACT HATCHBACKS (PERODUA MYVI 1.5 AV & PERODUA AXIA 1.0 AV)
    // =================================================================
    } else if (spec.archetype === 'hatchback') {
        activePlanTaper = 0.11;
        const isMyvi = id === 'perodua_myvi_av';
        wheelRadius = isMyvi ? 0.31 : 0.295;
        wheelWidth = Math.max(0.20, (spec.tyreWidthMm / 1000) * 1.14);
        wheelX = halfW - wheelWidth * 0.44;
        wheelFrontZ = WB * 0.49;
        wheelRearZ = -WB * 0.51;
        groundY = 0.15;
        archRadius = wheelRadius + 0.058;
        exhaustY = 0.24;
        exhaustZ = -halfL;

        const beltY = H * 0.585;
        const hoodY = H * 0.515;
        const roofY = H * 0.99;
        const tumblehome = 0.21;
        const cabinPlanTaper = activePlanTaper * 0.6;
        const cabinBaseW = bodyW * 0.96;
        roofTopY = roofY + 0.062;

        const wsBaseZ = halfL * 0.43;
        const roofFrontZ = halfL * 0.09;
        const roofRearZ = -halfL * (isMyvi ? 0.71 : 0.75);

        mirrorZ = wsBaseZ - 0.18;
        mirrorY = hoodY + 0.055;
        mirrorX = (cabinBaseW * 0.5) * evalTumblehome(mirrorY, beltY, roofY, tumblehome);
        doorHandleY = beltY - 0.09;
        handleZs = [0.18, -0.60];
        antennaZ = roofRearZ + 0.26;

        // SECTION 1+2: Seamless Tapered Nose + Flared Fender Shoulders
        const hatchLowerShape = new THREE.Shape();
        hatchLowerShape.moveTo(tailZ + 0.12, groundY + 0.02);
        traceWheelArchCutout(hatchLowerShape, wheelRearZ, wheelRadius, groundY + 0.01, archRadius);
        traceWheelArchCutout(hatchLowerShape, wheelFrontZ, wheelRadius, groundY + 0.01, archRadius);
        traceLowerNoseContour(hatchLowerShape, groundY, hoodY, wsBaseZ, hoodY + 0.020);
        hatchLowerShape.lineTo(tailZ + 0.03, beltY + 0.025);
        hatchLowerShape.quadraticCurveTo(tailZ, beltY + 0.01, tailZ, groundY + 0.17);
        hatchLowerShape.quadraticCurveTo(tailZ + 0.02, groundY + 0.05, tailZ + 0.12, groundY + 0.02);
        hatchLowerShape.closePath();

        addCenteredSection(hatchLowerShape, bodyW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ, wheelRearZ, archR: archRadius,
            tumblehome: 0, planTaper: activePlanTaper, rockerTuck: 0.09, crown: 0.022
        }, bodyMat);

        addHoodPowerDome(wsBaseZ + 0.04, noseZ - 0.22, hoodY + 0.018, hoodY - 0.004, W * 0.48);

        // SECTION 3: Tumblehome Greenhouse Cabin
        const hatchRearTopY = roofY - 0.032;
        const hatchCabinShape = new THREE.Shape();
        hatchCabinShape.moveTo(tailZ + 0.05, beltY - 0.04);
        hatchCabinShape.lineTo(wsBaseZ + 0.03, hoodY - 0.02);
        hatchCabinShape.lineTo(wsBaseZ, hoodY + 0.020);
        hatchCabinShape.lineTo(roofFrontZ + 0.08, roofY - 0.042);
        hatchCabinShape.quadraticCurveTo(roofFrontZ, roofY - 0.005, roofFrontZ - 0.10, roofY);
        hatchCabinShape.bezierCurveTo(
            roofFrontZ - 0.42, roofY + 0.015,
            roofRearZ + 0.42, roofY + 0.005,
            roofRearZ, hatchRearTopY
        );
        hatchCabinShape.lineTo(tailZ + 0.04, beltY + 0.025);
        hatchCabinShape.closePath();

        addCenteredSection(hatchCabinShape, cabinBaseW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ: null, wheelRearZ: null, archR: archRadius,
            tumblehome, planTaper: cabinPlanTaper, rockerTuck: 0, crown: 0.024,
            shoulderCrease: 0, archBlister: 0, refFullWidth: cabinBaseW
        }, bodyMat);

        addRoofCap(roofRearZ + 0.02, roofFrontZ - 0.05, hatchRearTopY, roofY + 0.012, roofY - 0.006, cabinBaseW, beltY, roofY, tumblehome, roofMat);

        addPart(createFlushWindshieldGeo({
            zBottom: wsBaseZ - 0.01, yBottom: hoodY + 0.035,
            zTop: roofFrontZ + 0.04, yTop: roofY - 0.035,
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.024, widthFracBottom: 0.85, widthFracTop: 0.86, isRear: false, proudOffset: 0.052
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addPart(createFlushWindshieldGeo({
            zBottom: THREE.MathUtils.lerp(tailZ + 0.04, roofRearZ, 0.04),
            yBottom: THREE.MathUtils.lerp(beltY + 0.025, hatchRearTopY, 0.04),
            zTop: THREE.MathUtils.lerp(tailZ + 0.04, roofRearZ, 0.95),
            yTop: THREE.MathUtils.lerp(beltY + 0.025, hatchRearTopY, 0.95),
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.024, widthFracBottom: 0.82, widthFracTop: 0.84, isRear: true, proudOffset: 0.056
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addWindshieldCowlAndWipers(wsBaseZ + 0.02, hoodY + 0.020, cabinBaseW * 0.78);

        addTumblehomeSideWindows([
            [tailZ + 0.22, beltY + 0.045],
            [wsBaseZ - 0.10, hoodY + 0.035],
            [roofFrontZ + 0.01, roofY - 0.035],
            [roofFrontZ - 0.34, roofY - 0.018, roofRearZ + 0.34, roofY - 0.022, roofRearZ + 0.08, roofY - 0.040]
        ], cabinBaseW, beltY, roofY, tumblehome, [
            { z1: 0.03, y1: (hoodY + 0.035 + beltY + 0.045) * 0.5, z2: 0.00, y2: roofY - 0.03 }
        ], false, cabinPlanTaper);

        const wsTopW = cabinBaseW * evalTumblehome(roofY - 0.04, beltY, roofY, tumblehome) * 0.88;
        addPart(createCurvedBevelPanelGeo(wsTopW, 0.16, 0.028, 0.018, -0.022), isMyvi ? glossBlackMat : bodyMat, 0, roofTopY - 0.04, roofRearZ - 0.08, Math.PI * 0.44, 0, 0);
        addPart(createTubeGeo([[-0.15, roofTopY - 0.04, roofRearZ - 0.16], [0, roofTopY - 0.04, roofRearZ - 0.17], [0.15, roofTopY - 0.04, roofRearZ - 0.16]], 0.011, 8, 6), brakeGlowMat, 0, 0, 0, 0, 0, 0, false);
        addPart(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 12), chromeMat, halfW * 0.46, groundY + 0.05, zTailAt(halfW * 0.46) - 0.012, Math.PI / 2, 0, 0, false);

        if (isMyvi) {
            addSlattedGrille(noseW * 0.58, 0.21, groundY + 0.22, glossBlackMat, 3, darkGrilleMat);
            addFrontLedTube([[-noseW * 0.27, hoodY - 0.10], [0, hoodY - 0.11], [noseW * 0.27, hoodY - 0.10]], 0.016, 0.012, chromeMat);
            addDecal(getEmblemTex('perodua'), 0.17, 0.10, 0, hoodY - 0.10, zNoseAt(0) + 0.036);
            addPart(createCurvedBevelPanelGeo(noseW * 0.80, 0.040, 0.024, 0.012, 0.028), silverSkidMat, 0, groundY + 0.05, zNoseAt(noseW * 0.40) + 0.010);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.24, 0.455, hoodY - 0.135, hoodY - 0.040, hoodY - 0.110, hoodY - 0.025, 0.046, 0.006);
                const fx = side * noseW * 0.39;
                addPart(createCurvedBevelPanelGeo(0.14, 0.19, 0.020, 0.014, 0), glossBlackMat, fx, groundY + 0.21, zNoseAt(fx) + 0.008, 0, -side * 0.18, 0, false);
                addFrontLedTube([
                    [side * noseW * 0.40, groundY + 0.29],
                    [side * noseW * 0.42, groundY + 0.21],
                    [side * noseW * 0.39, groundY + 0.14]
                ], 0.016, 0.009, drlWhiteMat);

                addOemRearLamp(side, 0.17, 0.455, beltY - 0.065, beltY + 0.042, beltY - 0.060, beltY + 0.045, 0.032, 0.006);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.68, 0.09, 0.028, 0.018, -0.020), glossBlackMat, 0, groundY + 0.07, zTailAt(bodyW * 0.34) - 0.014);
        } else {
            // Perodua Axia 1.0 AV
            addSlattedGrille(noseW * 0.60, 0.22, groundY + 0.22, plasticMat, 3, darkGrilleMat);
            addFrontLedTube([[-noseW * 0.28, hoodY - 0.105], [0, hoodY - 0.115], [noseW * 0.28, hoodY - 0.105]], 0.016, 0.012, chromeMat);
            addDecal(getEmblemTex('perodua'), 0.17, 0.10, 0, hoodY - 0.105, zNoseAt(0) + 0.036);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.135, hoodY - 0.040, hoodY - 0.110, hoodY - 0.025, 0.046, 0.006);
                const fx = side * noseW * 0.39;
                addPart(createCurvedBevelPanelGeo(0.13, 0.16, 0.020, 0.014, 0), glossBlackMat, fx, groundY + 0.19, zNoseAt(fx) + 0.008, 0, -side * 0.18, -side * 0.14, false);

                addOemRearLamp(side, 0.18, 0.455, beltY - 0.060, beltY + 0.040, beltY - 0.055, beltY + 0.045, 0.032, 0.006);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.64, 0.08, 0.028, 0.016, -0.020), glossBlackMat, 0, groundY + 0.07, zTailAt(bodyW * 0.32) - 0.014);
        }

    // =================================================================
    // E. SEDANS & SPORT SEDANS (PROTON SAGA, PROTON S70 RS, HONDA CIVIC RS)
    // =================================================================
    } else {
        const isS70 = id === 'proton_s70_rs';
        const isCivic = id === 'honda_civic_rs';
        const isSportSedan = isS70 || isCivic;

        activePlanTaper = isSportSedan ? 0.12 : 0.11;
        wheelRadius = isCivic ? 0.315 : (isS70 ? 0.318 : 0.315);
        wheelWidth = Math.max(0.20, (spec.tyreWidthMm / 1000) * 1.14);
        wheelX = halfW - wheelWidth * 0.43;
        wheelFrontZ = WB * 0.50;
        wheelRearZ = -WB * 0.50;
        groundY = isCivic ? 0.135 : (isS70 ? 0.14 : 0.15);
        archRadius = wheelRadius + (isSportSedan ? 0.047 : 0.056);
        exhaustY = groundY + 0.08;
        exhaustZ = -halfL;

        const beltY = H * (isSportSedan ? 0.580 : 0.570);
        const hoodY = H * (isCivic ? 0.525 : (isS70 ? 0.520 : 0.505));
        const roofY = H * 0.99;
        const tumblehome = isSportSedan ? 0.22 : 0.20;
        const cabinPlanTaper = activePlanTaper * 0.6;
        const cabinBaseW = bodyW * 0.96;
        roofTopY = roofY + 0.060;

        const wsBaseZ = halfL * (isCivic ? 0.32 : (isS70 ? 0.34 : 0.36));
        const roofFrontZ = halfL * (isCivic ? 0.04 : 0.06);
        const roofRearZ = -halfL * (isSportSedan ? 0.34 : 0.36);
        const trunkStartZ = -halfL * (isSportSedan ? 0.74 : 0.66); // Fastback sweep on S70 RS & Civic RS

        mirrorZ = wsBaseZ - 0.16;
        mirrorY = hoodY + 0.055;
        mirrorX = (cabinBaseW * 0.5) * evalTumblehome(mirrorY, beltY, roofY, tumblehome);
        doorHandleY = beltY - 0.09;
        handleZs = [0.22, -0.60];
        antennaZ = roofRearZ + 0.20;

        // SECTION 1+2: Seamless Tapered Nose + Flared Fender Shoulders & Rear Trunk Deck
        const sedanLowerShape = new THREE.Shape();
        sedanLowerShape.moveTo(tailZ + 0.14, groundY + 0.02);
        traceWheelArchCutout(sedanLowerShape, wheelRearZ, wheelRadius, groundY + 0.01, archRadius);
        traceWheelArchCutout(sedanLowerShape, wheelFrontZ, wheelRadius, groundY + 0.01, archRadius);
        traceLowerNoseContour(sedanLowerShape, groundY, hoodY, wsBaseZ, hoodY + 0.020);
        sedanLowerShape.lineTo(trunkStartZ, beltY + 0.045);
        sedanLowerShape.lineTo(tailZ + 0.05, beltY + 0.030);
        sedanLowerShape.quadraticCurveTo(tailZ, beltY + 0.015, tailZ, beltY - 0.06);
        sedanLowerShape.lineTo(tailZ + 0.01, groundY + 0.17);
        sedanLowerShape.quadraticCurveTo(tailZ + 0.03, groundY + 0.05, tailZ + 0.14, groundY + 0.02);
        sedanLowerShape.closePath();

        addCenteredSection(sedanLowerShape, bodyW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ, wheelRearZ, archR: archRadius,
            tumblehome: 0, planTaper: activePlanTaper, rockerTuck: 0.09, crown: 0.022
        }, bodyMat);

        addHoodPowerDome(wsBaseZ + 0.04, noseZ - 0.24, hoodY + 0.018, hoodY - 0.004, W * 0.48);

        // SECTION 3: Separate Tumblehome Greenhouse Cabin (fastback sweep on S70 RS & Civic RS)
        const sedanRearTopY = roofY - 0.024;
        const sedanCabinShape = new THREE.Shape();
        sedanCabinShape.moveTo(trunkStartZ, beltY - 0.04);
        sedanCabinShape.lineTo(wsBaseZ + 0.04, hoodY - 0.02);
        sedanCabinShape.lineTo(wsBaseZ, hoodY + 0.020);
        sedanCabinShape.lineTo(roofFrontZ + 0.08, roofY - 0.042);
        sedanCabinShape.quadraticCurveTo(roofFrontZ, roofY - 0.005, roofFrontZ - 0.10, roofY);
        sedanCabinShape.bezierCurveTo(
            roofFrontZ - 0.36, roofY + 0.015,
            roofRearZ + 0.30, roofY + 0.010,
            roofRearZ, sedanRearTopY
        );
        sedanCabinShape.lineTo(trunkStartZ, beltY + 0.045);
        sedanCabinShape.closePath();

        addCenteredSection(sedanCabinShape, cabinBaseW, {
            beltY, roofY, groundY, noseZ, tailZ,
            wheelFrontZ: null, wheelRearZ: null, archR: archRadius,
            tumblehome, planTaper: cabinPlanTaper, rockerTuck: 0, crown: 0.024,
            shoulderCrease: 0, archBlister: 0, refFullWidth: cabinBaseW
        }, bodyMat);

        addRoofCap(roofRearZ + 0.02, roofFrontZ - 0.05, sedanRearTopY, roofY + 0.012, roofY - 0.006, cabinBaseW, beltY, roofY, tumblehome, roofMat);

        addPart(createFlushWindshieldGeo({
            zBottom: wsBaseZ - 0.01, yBottom: hoodY + 0.035,
            zTop: roofFrontZ + 0.04, yTop: roofY - 0.035,
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.024, widthFracBottom: 0.85, widthFracTop: 0.86, isRear: false, proudOffset: 0.052
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addPart(createFlushWindshieldGeo({
            zBottom: THREE.MathUtils.lerp(trunkStartZ, roofRearZ, 0.04),
            yBottom: THREE.MathUtils.lerp(beltY + 0.045, sedanRearTopY, 0.04),
            zTop: THREE.MathUtils.lerp(trunkStartZ, roofRearZ, 0.95),
            yTop: THREE.MathUtils.lerp(beltY + 0.045, sedanRearTopY, 0.95),
            cabinBaseW, beltY, roofY, tumblehome, noseZ, tailZ, planTaper: cabinPlanTaper,
            crown: 0.024, widthFracBottom: 0.82, widthFracTop: 0.84, isRear: true, proudOffset: 0.056
        }), glassMat, 0, 0, 0, 0, 0, 0, false);

        addWindshieldCowlAndWipers(wsBaseZ + 0.02, hoodY + 0.020, cabinBaseW * 0.78);

        addTumblehomeSideWindows([
            [trunkStartZ + 0.14, beltY + 0.045],
            [wsBaseZ - 0.10, hoodY + 0.035],
            [roofFrontZ + 0.01, roofY - 0.035],
            [roofFrontZ - 0.30, roofY - 0.018, roofRearZ + 0.24, roofY - 0.020, roofRearZ + 0.04, roofY - 0.035]
        ], cabinBaseW, beltY, roofY, tumblehome, [
            { z1: -0.08, y1: (hoodY + 0.035 + beltY + 0.045) * 0.5, z2: -0.11, y2: roofY - 0.03 }
        ], isS70, cabinPlanTaper);

        if (isS70) {
            // Proton S70 RS 1.5T
            addSlattedGrille(noseW * 0.62, 0.17, hoodY - 0.13, glossBlackMat, 3, chromeMat);
            addDecal(getEmblemTex('proton'), 0.17, 0.17, 0, hoodY - 0.13, zNoseAt(0) + 0.036);
            addSlattedGrille(noseW * 0.66, 0.11, groundY + 0.12, glossBlackMat, 2, darkGrilleMat);
            addPart(createCurvedBevelPanelGeo(noseW * 0.74, 0.022, 0.07, 0.012, 0.024), redAccentMat, 0, groundY + 0.045, noseZ - 0.045);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.24, 0.455, hoodY - 0.135, hoodY - 0.045, hoodY - 0.115, hoodY - 0.025, 0.046, 0.006);
                const fx = side * noseW * 0.39;
                addPart(createCurvedBevelPanelGeo(0.15, 0.13, 0.020, 0.014, 0), glossBlackMat, fx, groundY + 0.17, zNoseAt(fx) + 0.008, 0, -side * 0.20, 0, false);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.84, 0.10, 0.024, 0.014, -0.024), glossBlackMat, 0, beltY + 0.065, tailZ + 0.06, -0.22, 0, 0);
            addOemFullRearBar(0.445, beltY - 0.060, beltY + 0.035, 0.030, 0.006);
            addDecal(getEmblemTex('rs_badge'), 0.14, 0.06, bodyW * 0.28, beltY - 0.14, zTailAt(bodyW * 0.28) - 0.032, Math.PI);
            addPart(createCurvedBevelPanelGeo(bodyW * 0.78, 0.10, 0.028, 0.016, -0.022), glossBlackMat, 0, groundY + 0.08, zTailAt(bodyW * 0.39) - 0.014);
            [-0.48, 0.48].forEach(ex => {
                addPart(new THREE.CylinderGeometry(0.040, 0.040, 0.16, 12), chromeMat, ex, groundY + 0.07, zTailAt(ex) - 0.016, Math.PI / 2, 0, 0, false);
            });

        } else if (isCivic) {
            // Honda Civic RS e:HEV
            addSlattedGrille(noseW * 0.56, 0.11, hoodY - 0.10, glossBlackMat, 2, darkGrilleMat);
            addDecal(getEmblemTex('honda'), 0.13, 0.11, 0, hoodY - 0.10, zNoseAt(0) + 0.036);
            addDecal(getEmblemTex('rs_badge'), 0.11, 0.05, noseW * 0.20, hoodY - 0.10, zNoseAt(noseW * 0.20) + 0.036);
            addSlattedGrille(noseW * 0.70, 0.13, groundY + 0.13, glossBlackMat, 3, darkGrilleMat);
            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.23, 0.455, hoodY - 0.130, hoodY - 0.045, hoodY - 0.120, hoodY - 0.030, 0.046, 0.006);
                const fx = side * noseW * 0.40;
                addPart(createCurvedBevelPanelGeo(0.13, 0.13, 0.020, 0.014, 0), glossBlackMat, fx, groundY + 0.16, zNoseAt(fx) + 0.008, 0, -side * 0.20, 0, false);
                addOemRearLamp(side, 0.16, 0.455, beltY - 0.065, beltY + 0.040, beltY - 0.065, beltY + 0.040, 0.032, 0.006);
            });
            addPart(createCurvedBevelPanelGeo(bodyW * 0.86, 0.11, 0.026, 0.014, -0.024), glossBlackMat, 0, beltY + 0.070, tailZ + 0.06, -0.20, 0, 0);
            addDecal(getEmblemTex('honda'), 0.13, 0.11, 0, beltY - 0.02, zTailAt(0) - 0.032, Math.PI);
            addDecal(getEmblemTex('rs_badge'), 0.12, 0.055, bodyW * 0.28, beltY - 0.14, zTailAt(bodyW * 0.28) - 0.032, Math.PI);
            addPart(createCurvedBevelPanelGeo(bodyW * 0.80, 0.10, 0.028, 0.016, -0.022), glossBlackMat, 0, groundY + 0.08, zTailAt(bodyW * 0.40) - 0.014);
            [-0.50, 0.50].forEach(ex => {
                addPart(new THREE.CylinderGeometry(0.042, 0.042, 0.16, 12), chromeMat, ex, groundY + 0.07, zTailAt(ex) - 0.016, Math.PI / 2, 0, 0, false);
            });

        } else {
            // Proton Saga 1.5 Premium
            addSlattedGrille(noseW * 0.58, 0.15, hoodY - 0.13, glossBlackMat, 2, darkGrilleMat);
            addFrontLedTube([
                [-noseW * 0.28, hoodY - 0.08],
                [-noseW * 0.17, hoodY - 0.19],
                [0, hoodY - 0.20],
                [noseW * 0.17, hoodY - 0.19],
                [noseW * 0.28, hoodY - 0.08]
            ], 0.018, 0.010, chromeMat);
            addDecal(getEmblemTex('proton'), 0.16, 0.16, 0, hoodY - 0.13, zNoseAt(0) + 0.036);
            addSlattedGrille(noseW * 0.52, 0.10, groundY + 0.13, glossBlackMat, 2, darkGrilleMat);

            [-1, 1].forEach(side => {
                addOemFrontLamp(side, 0.25, 0.455, hoodY - 0.145, hoodY - 0.040, hoodY - 0.130, hoodY - 0.030, 0.046, 0.006);
                const fx = side * noseW * 0.39;
                addPart(createCurvedBevelPanelGeo(0.15, 0.10, 0.020, 0.014, 0), lightHousingMat, fx, groundY + 0.18, zNoseAt(fx) + 0.008, 0, -side * 0.18, 0, false);
                addFrontLedTube([[side * noseW * 0.30, groundY + 0.19], [side * noseW * 0.43, groundY + 0.19]], 0.016, 0.009, drlWhiteMat);

                addOemRearLamp(side, 0.16, 0.455, beltY - 0.065, beltY + 0.040, beltY - 0.065, beltY + 0.040, 0.032, 0.006);
            });

            addPart(createCurvedBevelPanelGeo(bodyW * 0.74, 0.07, 0.022, 0.014, -0.020), glossBlackMat, 0, beltY + 0.042, tailZ + 0.05, -0.18, 0, 0);
            addRearLedTube([[-bodyW * 0.165, beltY - 0.02], [0, beltY - 0.02], [bodyW * 0.165, beltY - 0.02]], -0.014, 0.011, chromeMat);
            addPart(createCurvedBevelPanelGeo(bodyW * 0.70, 0.08, 0.028, 0.016, -0.020), glossBlackMat, 0, groundY + 0.07, zTailAt(bodyW * 0.35) - 0.014);
            addPart(new THREE.CylinderGeometry(0.038, 0.038, 0.16, 12), chromeMat, halfW * 0.48, groundY + 0.05, zTailAt(halfW * 0.48) - 0.012, Math.PI / 2, 0, 0, false);
        }
    }

    // =================================================================
    // SHARED PRECISION EXTERIOR TRIM (PLATES, STALKED MIRRORS, HANDLES, ANTENNA)
    // =================================================================
    const plateTex = createPlateTexture(spec.plate || 'BTK 2026');
    const plateYFront = groundY + (spec.archetype === 'ute' || spec.archetype === 'offroad_box' ? 0.24 : 0.17);
    const plateYRear = groundY + (spec.archetype === 'ute' ? 0.34 : (spec.archetype === 'offroad_box' ? 0.15 : 0.25));
    const plateFrontZ = zNoseAt(0) + (spec.archetype === 'offroad_box' ? 0.109 : 0.034);
    const plateRearZ = zTailAt(0) - (spec.archetype === 'offroad_box' ? 0.101 : (spec.archetype === 'ute' ? 0.010 : 0.032));
    const plateRearX = (id === 'gwm_tank_300_hev') ? bodyW * 0.22 : 0;
    addDecal(plateTex, 0.44, 0.105, 0, plateYFront, plateFrontZ, 0);
    addDecal(plateTex, 0.44, 0.105, plateRearX, plateYRear, plateRearZ, Math.PI);

    const mirrorShellMat = (spec.roofColor || id === 'toyota_hilux_gr_sport' || id === 'ford_ranger_raptor_v6' || id === 'suzuki_jimny_5door') ? glossBlackMat : bodyMat;
    [-1, 1].forEach(side => {
        const xIn = side * (mirrorX - 0.015);
        const xOut = side * (mirrorX + 0.085);
        addPart(createTubeGeo([[xIn, mirrorY - 0.01, mirrorZ + 0.02], [xOut, mirrorY + 0.02, mirrorZ]], 0.015, 6, 6), plasticMat, 0, 0, 0, 0, 0, 0, false);
        addPart(createCurvedBevelPanelGeo(0.145, 0.090, 0.082, 0.030, 0.015), mirrorShellMat, side * (mirrorX + 0.095), mirrorY + 0.03, mirrorZ - 0.01, 0, 0, 0, false);
        addPart(createTubeGeo([[side * (mirrorX + 0.045), mirrorY + 0.03, mirrorZ + 0.038], [side * (mirrorX + 0.15), mirrorY + 0.03, mirrorZ + 0.028]], 0.007, 6, 5), drlWhiteMat, 0, 0, 0, 0, 0, 0, false);
    });

    const handleMat = (id === 'proton_x70' || id === 'toyota_hilux_rogue') ? chromeMat : (id === 'mitsubishi_triton_athlete' || id === 'suzuki_jimny_5door' ? glossBlackMat : bodyMat);
    [-1, 1].forEach(side => {
        handleZs.forEach(hz => {
            addPart(new THREE.BoxGeometry(0.024, 0.030, 0.145), handleMat, side * (bodyW * 0.5 + 0.004), doorHandleY, hz, 0, 0, 0, false);
        });
    });

    // Centered Shark-Fin Antenna
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.08, 0);
    finShape.lineTo(0.08, 0);
    finShape.quadraticCurveTo(0.01, 0.03, -0.05, 0.075);
    finShape.quadraticCurveTo(-0.08, 0.05, -0.08, 0);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.024, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.006, bevelThickness: 0.006, curveSegments: 8 });
    finGeo.center();
    finGeo.rotateY(-Math.PI / 2);
    addPart(finGeo, roofMat, 0, roofTopY + 0.032, antennaZ, 0, 0, 0, false);

    // Twin Nitro Exhaust Flames
    const flameGeo = new THREE.ConeGeometry(0.15, 1.35, 10);
    flameGeo.rotateX(-Math.PI / 2);
    flameGeo.translate(0, 0, -0.68);
    const flameMat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
    });
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    flameL.position.set(-halfW * 0.44, exhaustY, exhaustZ - 0.08);
    const flameR = new THREE.Mesh(flameGeo, flameMat);
    flameR.position.set(halfW * 0.44, exhaustY, exhaustZ - 0.08);
    flameL.visible = false;
    flameR.visible = false;
    chassisGroup.add(flameL, flameR);

    // =================================================================
    // CONCENTRIC SEMICIRCULAR WHEEL WELLS, LATHEGEOMETRY TIRES & ALLOY RIMS
    // =================================================================
    const detailCfg = EXTREME_GFX_getVehicleDetailConfig();
    const rimSegs = detailCfg.rimSegs || 22;
    const rimRadius = wheelRadius * (spec.archetype === 'ute' || spec.archetype === 'offroad_box' ? 0.60 : 0.66);
    const tireGeo = createGroovedTireGeo(wheelRadius, wheelWidth, rimRadius);

    const tireMat = new THREE.MeshStandardMaterial({ color: srgb(0x131519), roughness: 0.86, metalness: 0.06, envMapIntensity: 0.25 });
    const rimDarkMat = new THREE.MeshStandardMaterial({ color: srgb(spec.wheelColor || 0x222832), roughness: 0.24, metalness: 0.78, envMapIntensity: 0.75 });
    const spokeMat = new THREE.MeshStandardMaterial({
        color: srgb((spec.cat === 'ute' || spec.archetype === 'offroad_box')
            ? (id === 'byd_shark_6' ? 0xdce5f0 : 0x3b424d)
            : (id === 'honda_civic_rs' ? 0x2a313c : 0xe2eaf4)),
        roughness: 0.16,
        metalness: 0.88,
        envMapIntensity: 0.95
    });
    const rotorMat = new THREE.MeshStandardMaterial({ color: srgb(0xa3b1c2), roughness: 0.34, metalness: 0.82, envMapIntensity: 0.75 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: srgb(spec.caliperColor || 0xff4d00), roughness: 0.28, metalness: 0.48 });

    const wheels = [];
    const frontPivots = [];
    const wPos = [
        { x: -wheelX, y: wheelRadius, z: wheelFrontZ, front: true,  side: -1 },
        { x:  wheelX, y: wheelRadius, z: wheelFrontZ, front: true,  side:  1 },
        { x: -wheelX, y: wheelRadius, z: wheelRearZ,  front: false, side: -1 },
        { x:  wheelX, y: wheelRadius, z: wheelRearZ,  front: false, side:  1 }
    ];

    const spokeCount = (spec.cat === 'ute' || spec.archetype === 'offroad_box') ? 6 : (id === 'perodua_axia_av' || id === 'proton_saga_premium' ? 7 : 5);
    const flareMat = hasFenderCladding ? plasticMat : bodyMat;
    const flareTube = prominentFlares ? 0.046 : (hasFenderCladding ? 0.034 : 0.018);
    const archAlpha = Math.asin(Math.max(0.01, Math.min(archRadius * 0.82, wheelRadius - groundY)) / archRadius);

    const tireShadowMat = new THREE.MeshBasicMaterial({
        map: getTireContactShadowTex(),
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
    });

    wPos.forEach(wp => {
        // 1. Recessed dark semicircular inner wheel-well liner drum + inner apron bulkhead
        const linerWidth = wheelWidth * 1.34;
        const linerDrum = new THREE.Mesh(
            new THREE.CylinderGeometry(archRadius - 0.010, archRadius - 0.010, linerWidth, 24, 1, true, -archAlpha, Math.PI + archAlpha * 2),
            wheelWellMat
        );
        linerDrum.rotation.z = Math.PI / 2;
        linerDrum.position.set(wp.side * (bodyW * 0.5 - linerWidth * 0.52), wheelRadius, wp.z);
        chassisGroup.add(linerDrum);

        const innerApron = new THREE.Mesh(
            new THREE.CircleGeometry(archRadius - 0.010, 24, -archAlpha, Math.PI + archAlpha * 2),
            wheelWellMat
        );
        innerApron.rotation.y = Math.PI / 2;
        innerApron.position.set(wp.side * (bodyW * 0.5 - linerWidth * 0.94), wheelRadius, wp.z);
        chassisGroup.add(innerApron);

        // 2. Concentric Curved 3D Fender Arch Flare tucked cleanly to body & rocker sill
        const flareGeo = new THREE.TorusGeometry(archRadius - 0.014, flareTube, 10, 28, Math.PI + archAlpha * 1.85);
        flareGeo.rotateZ(-archAlpha * 0.925);
        flareGeo.rotateY(Math.PI / 2);
        const fPos = flareGeo.attributes.position;
        const flareCenterX = wp.side * (bodyW * 0.5 - (prominentFlares ? 0.002 : (hasFenderCladding ? 0.008 : 0.010)));
        for (let fi = 0; fi < fPos.count; fi++) {
            const fyWorld = fPos.getY(fi) + wheelRadius;
            if (fyWorld < groundY + 0.16) {
                const tr = Math.max(0, Math.min(1, (groundY + 0.16 - fyWorld) / 0.16));
                fPos.setX(fi, fPos.getX(fi) - wp.side * (bodyW * 0.032 * tr));
            }
        }
        flareGeo.computeVertexNormals();
        const flare = new THREE.Mesh(flareGeo, flareMat);
        flare.position.set(flareCenterX, wheelRadius, wp.z);
        flare.castShadow = true;
        chassisGroup.add(flare);

        // 3. Unsprung Wheel Knuckle Pivot (holds stationary brake rotor & painted caliper)
        const pivot = new THREE.Group();
        pivot.position.set(wp.x, wp.y, wp.z);

        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.56, wheelRadius * 0.56, 0.028, rimSegs), rotorMat);
        rotor.rotation.z = Math.PI / 2;
        rotor.position.x = wp.side * (wheelWidth * 0.14);
        pivot.add(rotor);

        if (detailCfg.ventedRotors) {
            const hatBell = new THREE.Mesh(
                new THREE.CylinderGeometry(wheelRadius * 0.25, wheelRadius * 0.27, 0.036, Math.max(16, rimSegs - 6)),
                gunmetalMat
            );
            hatBell.rotation.z = Math.PI / 2;
            hatBell.position.x = wp.side * (wheelWidth * 0.155);
            pivot.add(hatBell);
        }

        const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.110, 0.105), caliperMat);
        caliper.position.set(wp.side * (wheelWidth * 0.17), wheelRadius * 0.10, wp.front ? -wheelRadius * 0.34 : wheelRadius * 0.34);
        pivot.add(caliper);

        // 4. Spinning Wheel Assembly: LatheGeometry Grooved Tire + Multi-Spoke Alloy Rim
        const spin = new THREE.Group();
        const tireMesh = new THREE.Mesh(tireGeo, tireMat);
        tireMesh.castShadow = true;
        spin.add(tireMesh);

        const barrel = new THREE.Mesh(
            new THREE.CylinderGeometry(rimRadius * 0.96, rimRadius * 0.96, wheelWidth * 0.72, rimSegs, 1, true),
            rimDarkMat
        );
        barrel.rotation.z = Math.PI / 2;
        spin.add(barrel);

        const outerFaceX = wp.side * (wheelWidth * 0.40);
        const hubFaceX = wp.side * (wheelWidth * 0.28);
        const rimLip = new THREE.Mesh(new THREE.TorusGeometry(rimRadius * 0.97, 0.017, detailCfg.tier >= 2 ? 10 : 8, Math.max(24, rimSegs + 4)), spokeMat);
        rimLip.rotation.y = Math.PI / 2;
        rimLip.position.x = outerFaceX;
        spin.add(rimLip);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimRadius * 0.26, rimRadius * 0.30, 0.06, Math.max(16, rimSegs - 4)), rimDarkMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.x = hubFaceX;
        spin.add(hub);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(rimRadius * 0.14, rimRadius * 0.14, 0.03, Math.max(14, rimSegs - 6)), chromeMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.x = hubFaceX + wp.side * 0.025;
        spin.add(cap);

        const spokeMidR = rimRadius * 0.58;
        const spokeTubSegs = detailCfg.spokeTubularSegs || 6;
        const spokeRadSegs = detailCfg.spokeRadialSegs || 5;
        for (let s = 0; s < spokeCount; s++) {
            const baseAng = (s / spokeCount) * Math.PI * 2;
            [-0.075, 0.075].forEach(splitOff => {
                const ang = baseAng + splitOff;
                const spoke = new THREE.Mesh(
                    createTubeGeo([
                        [hubFaceX, Math.cos(baseAng) * rimRadius * 0.20, Math.sin(baseAng) * rimRadius * 0.20],
                        [(hubFaceX + outerFaceX) * 0.55, Math.cos(ang) * spokeMidR, Math.sin(ang) * spokeMidR],
                        [outerFaceX, Math.cos(ang) * (rimRadius * 0.94), Math.sin(ang) * (rimRadius * 0.94)]
                    ], 0.014, spokeTubSegs, spokeRadSegs),
                    spokeMat
                );
                spin.add(spoke);
            });
        }

        pivot.add(spin);
        yawGroup.add(pivot);
        wheels.push(spin);
        if (wp.front) frontPivots.push(pivot);

        // 5. Radial-Gradient Tire Contact Shadow Pad
        const pad = new THREE.Mesh(
            new THREE.PlaneGeometry(wheelWidth * 2.45, wheelRadius * 2.55),
            tireShadowMat
        );
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(wp.x, 0.012, wp.z);
        yawGroup.add(pad);
    });

    // Shaped Under-Chassis Ambient Occlusion Contact Shadow Plane
    const chassisShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(W * 1.18, L * 1.06),
        new THREE.MeshBasicMaterial({
            map: getChassisAOShadowTex(),
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1
        })
    );
    chassisShadow.rotation.x = -Math.PI / 2;
    chassisShadow.position.y = 0.007;
    yawGroup.add(chassisShadow);

    const lampOverlayRig = V4_LAMP_attachVehicleOverlays(
        chassisGroup,
        { front: frontLampAnchors, rear: rearLampAnchors },
        { bodyW, noseZ, tailZ, hoodY: H * 0.54, beltY: H * 0.59 }
    );

    root.userData = {
        wheels,
        frontSteerPivots: frontPivots,
        bodyRoot: chassisGroup,
        brakeLights,
        headlights,
        lampOverlayRig,
        vehicleDetailTier: detailCfg.tier
    };

    EXTREME_GFX_applyVehicleQualityToRoot(root, isPlayer, true, null);

    return {
        root,
        yawGroup,
        chassisGroup,
        wheels,
        frontPivots,
        flameL,
        flameR,
        flameMat,
        lampOverlayRig
    };
}
