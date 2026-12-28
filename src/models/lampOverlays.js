/* =====================================================================
   V4.0 CHASSIS-ATTACHED PNG HEADLIGHT & TAILLIGHT OVERLAY SYSTEM
   Renders clean transparent RGBA PNG flares/beams parented directly to
   each vehicle's chassisGroup so they pitch, roll, yaw, and bounce with
   the vehicle body, and respond cleanly to weather, braking, & reverse.
   ===================================================================== */

import { REALISM_LIGHT_createVolumetricBeamCone } from '../world/realismLighting.js';

export const ASSET_LAMP_PATHS = {
    headlightFlare: './assets/lamps/headlight_flare.png',
    headlightBeam: './assets/lamps/headlight_beam.png',
    taillightFlare: './assets/lamps/taillight_flare.png',
    brakeFlare: './assets/lamps/brake_flare.png',
    reverseFlare: './assets/lamps/reverse_flare.png'
};

const V4_LAMP_TEX_CACHE = new Map();
let V4_LAMP_LOADER = null;

function V4_LAMP_getTexture(key) {
    if (typeof THREE === 'undefined') return null;
    if (V4_LAMP_TEX_CACHE.has(key)) return V4_LAMP_TEX_CACHE.get(key);
    const url = ASSET_LAMP_PATHS[key];
    if (!url) return null;
    if (!V4_LAMP_LOADER) {
        V4_LAMP_LOADER = new THREE.TextureLoader();
    }
    const tex = V4_LAMP_LOADER.load(url);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.userData = { shared: true };
    V4_LAMP_TEX_CACHE.set(key, tex);
    return tex;
}

function V4_LAMP_pickLeftRightAnchors(anchors, fallbackX, fallbackY, fallbackZ) {
    let left = null;
    let right = null;
    if (Array.isArray(anchors)) {
        for (let i = 0; i < anchors.length; i++) {
            const a = anchors[i];
            if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(a.z)) continue;
            if (a.x < -0.05) {
                if (!left || Math.abs(a.x) > Math.abs(left.x)) left = a;
            } else if (a.x > 0.05) {
                if (!right || Math.abs(a.x) > Math.abs(right.x)) right = a;
            }
        }
    }
    if (!left) left = { x: -Math.abs(fallbackX), y: fallbackY, z: fallbackZ };
    if (!right) right = { x: Math.abs(fallbackX), y: fallbackY, z: fallbackZ };
    return [left, right];
}

function V4_LAMP_makePlane(w, h, texKey, opacity = 0.0) {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
        map: V4_LAMP_getTexture(texKey),
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 12;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.visible = opacity > 0.01;
    return mesh;
}

export function V4_LAMP_attachVehicleOverlays(chassisGroup, anchors = {}, bodyMeta = {}) {
    if (typeof THREE === 'undefined' || !chassisGroup) return null;

    const bodyW = Number.isFinite(bodyMeta.bodyW) ? bodyMeta.bodyW : 1.88;
    const noseZ = Number.isFinite(bodyMeta.noseZ) ? bodyMeta.noseZ : 2.25;
    const tailZ = Number.isFinite(bodyMeta.tailZ) ? bodyMeta.tailZ : -2.25;
    const hoodY = Number.isFinite(bodyMeta.hoodY) ? bodyMeta.hoodY : 0.92;
    const beltY = Number.isFinite(bodyMeta.beltY) ? bodyMeta.beltY : 1.05;

    const frontPair = V4_LAMP_pickLeftRightAnchors(
        anchors.front,
        bodyW * 0.37,
        hoodY - 0.11,
        noseZ + 0.018
    );
    const rearPair = V4_LAMP_pickLeftRightAnchors(
        anchors.rear,
        bodyW * 0.39,
        beltY - 0.16,
        tailZ - 0.018
    );

    const overlayGroup = new THREE.Group();
    overlayGroup.name = 'v4_lamp_overlays';
    chassisGroup.add(overlayGroup);

    const frontFlares = [];
    const frontBeams = [];
    const tailGlows = [];
    const brakeFlares = [];
    const reverseFlares = [];
    const volumetricCones = [];

    frontPair.forEach(pt => {
        const sideSign = pt.x >= 0 ? 1 : -1;

        const mainFlare = V4_LAMP_makePlane(0.58, 0.36, 'headlightFlare', 0.72);
        mainFlare.position.set(pt.x, pt.y, pt.z + 0.036);
        overlayGroup.add(mainFlare);
        frontFlares.push(mainFlare);

        const wrapFlare = V4_LAMP_makePlane(0.44, 0.28, 'headlightFlare', 0.56);
        wrapFlare.position.set(pt.x + sideSign * 0.035, pt.y, pt.z + 0.015);
        wrapFlare.rotation.y = sideSign * -0.48;
        overlayGroup.add(wrapFlare);
        frontFlares.push(wrapFlare);

        const beam = V4_LAMP_makePlane(1.55, 7.2, 'headlightBeam', 0.36);
        beam.position.set(pt.x * 0.92, Math.max(0.24, pt.y - 0.14), pt.z + 3.62);
        beam.rotation.x = -Math.PI / 2 + 0.052;
        beam.rotation.z = sideSign * -0.04;
        overlayGroup.add(beam);
        frontBeams.push(beam);

        const cone = REALISM_LIGHT_createVolumetricBeamCone(10.8, 0.12, 1.42);
        if (cone) {
            cone.position.set(pt.x, pt.y - 0.02, pt.z + 0.03);
            cone.rotation.x = 0.065;
            cone.rotation.y = sideSign * 0.035;
            overlayGroup.add(cone);
            volumetricCones.push(cone);
        }
    });

    rearPair.forEach(pt => {
        const sideSign = pt.x >= 0 ? 1 : -1;

        const tailMain = V4_LAMP_makePlane(0.56, 0.32, 'taillightFlare', 0.62);
        tailMain.position.set(pt.x, pt.y, pt.z - 0.030);
        overlayGroup.add(tailMain);
        tailGlows.push(tailMain);

        const tailWrap = V4_LAMP_makePlane(0.40, 0.26, 'taillightFlare', 0.45);
        tailWrap.position.set(pt.x + sideSign * 0.035, pt.y, pt.z - 0.012);
        tailWrap.rotation.y = sideSign * 0.42;
        overlayGroup.add(tailWrap);
        tailGlows.push(tailWrap);

        const brake = V4_LAMP_makePlane(0.70, 0.40, 'brakeFlare', 0.0);
        brake.position.set(pt.x, pt.y, pt.z - 0.042);
        overlayGroup.add(brake);
        brakeFlares.push(brake);

        const rev = V4_LAMP_makePlane(0.36, 0.24, 'reverseFlare', 0.0);
        rev.position.set(pt.x * 0.62, Math.max(0.34, pt.y - 0.025), pt.z - 0.034);
        overlayGroup.add(rev);
        reverseFlares.push(rev);
    });

    return {
        group: overlayGroup,
        frontFlares,
        frontBeams,
        tailGlows,
        brakeFlares,
        reverseFlares,
        volumetricCones
    };
}

const V4_LAMP_WEATHER_PRESETS = {
    dusk: { flare: 0.90, beam: 0.46, tail: 0.78, coneHex: 0xfff0d2, coneOpacity: 0.24, coneScatter: 0.35 },
    tropical_rain: { flare: 0.98, beam: 0.56, tail: 0.88, coneHex: 0xdbeafe, coneOpacity: 0.35, coneScatter: 1.0 },
    morning_mist: { flare: 0.58, beam: 0.26, tail: 0.46, coneHex: 0xeaf4ff, coneOpacity: 0.29, coneScatter: 0.85 }
};

let V4_LAMP_TMP_COLOR = null;

function V4_LAMP_applyVolumetricState(cones, targetHex, targetOpacity, targetScatter, beamReach, timeSec, volEnabled, lerpAlpha) {
    if (!Array.isArray(cones) || cones.length === 0) return;
    if (!V4_LAMP_TMP_COLOR && typeof THREE !== 'undefined' && THREE.Color) {
        V4_LAMP_TMP_COLOR = new THREE.Color();
    }
    if (V4_LAMP_TMP_COLOR) {
        V4_LAMP_TMP_COLOR.setHex(targetHex).convertSRGBToLinear();
    }
    const targetScaleXY = beamReach * 0.96;
    const targetScaleZ = beamReach;

    for (let i = 0; i < cones.length; i++) {
        const cone = cones[i];
        if (!cone || !cone.material || !cone.material.uniforms) continue;
        const u = cone.material.uniforms;
        if (!volEnabled) {
            u.uOpacity.value = 0.0;
            cone.visible = false;
            continue;
        }
        const nextOp = u.uOpacity.value + (targetOpacity - u.uOpacity.value) * lerpAlpha;
        u.uOpacity.value = nextOp;
        u.uMistScatter.value += (targetScatter - u.uMistScatter.value) * lerpAlpha;
        u.uTime.value = timeSec;
        if (V4_LAMP_TMP_COLOR && u.uColor && u.uColor.value) {
            u.uColor.value.lerp(V4_LAMP_TMP_COLOR, lerpAlpha);
        }
        const sx = cone.scale.x + (targetScaleXY - cone.scale.x) * lerpAlpha;
        const sz = cone.scale.z + (targetScaleZ - cone.scale.z) * lerpAlpha;
        cone.scale.set(sx, sx, sz);
        cone.visible = nextOp > 0.006;
    }
}

function V4_LAMP_applyListState(meshes, targetOpacity, targetScale, lerpAlpha) {
    for (let i = 0; i < meshes.length; i++) {
        const m = meshes[i];
        if (!m || !m.material) continue;
        const nextOp = m.material.opacity + (targetOpacity - m.material.opacity) * lerpAlpha;
        m.material.opacity = nextOp;
        m.visible = nextOp > 0.015;
        if (targetScale !== null) {
            const s = m.scale.x + (targetScale - m.scale.x) * lerpAlpha;
            m.scale.set(s, s, 1);
        }
    }
}

export function V4_LAMP_updateOverlayRig(rig, opts = {}) {
    if (!rig || !rig.group || !rig.group.visible) return;
    const dt = Number.isFinite(opts.dt) ? Math.min(0.1, Math.max(0.001, opts.dt)) : 0.016;
    const lerpAlpha = Math.min(1, dt * 14);
    const preset = V4_LAMP_WEATHER_PRESETS[opts.weatherId] || V4_LAMP_WEATHER_PRESETS.dusk;
    const volEnabled = opts.volumetricEnabled !== false;
    const volAlphaMult = Number.isFinite(opts.volumetricAlphaMult)
        ? Math.max(0.0, Math.min(2.0, opts.volumetricAlphaMult))
        : 1.0;
    const timeSec = Number.isFinite(opts.timeSec) ? opts.timeSec : 0.0;

    if (opts.wrecked) {
        V4_LAMP_applyListState(rig.frontFlares, 0.06, 0.85, lerpAlpha);
        V4_LAMP_applyListState(rig.frontBeams, 0.0, 1.0, lerpAlpha);
        V4_LAMP_applyListState(rig.tailGlows, 0.08, 0.9, lerpAlpha);
        V4_LAMP_applyListState(rig.brakeFlares, 0.0, 1.0, lerpAlpha);
        V4_LAMP_applyListState(rig.reverseFlares, 0.0, 1.0, lerpAlpha);
        V4_LAMP_applyVolumetricState(rig.volumetricCones, preset.coneHex, 0.0, preset.coneScatter, 0.95, timeSec, volEnabled, lerpAlpha);
        return;
    }

    if (opts.isGarage) {
        V4_LAMP_applyListState(rig.frontFlares, 0.82, 1.0, lerpAlpha);
        V4_LAMP_applyListState(rig.frontBeams, 0.28, 1.0, lerpAlpha);
        V4_LAMP_applyListState(rig.tailGlows, 0.64, 1.0, lerpAlpha);
        V4_LAMP_applyListState(rig.brakeFlares, 0.0, 1.0, lerpAlpha);
        V4_LAMP_applyListState(rig.reverseFlares, 0.0, 1.0, lerpAlpha);
        V4_LAMP_applyVolumetricState(rig.volumetricCones, preset.coneHex, 0.11 * volAlphaMult, preset.coneScatter, 1.0, timeSec, volEnabled, lerpAlpha);
        return;
    }

    const braking = Boolean(opts.braking);
    const reversing = Boolean(opts.reversing);
    const beamReach = Number.isFinite(opts.beamReachMult) ? Math.max(0.8, Math.min(1.3, opts.beamReachMult)) : 1.0;

    V4_LAMP_applyListState(rig.frontFlares, Math.min(1.0, preset.flare * (0.96 + (beamReach - 1.0) * 0.35)), 1.0, lerpAlpha);
    V4_LAMP_applyListState(rig.frontBeams, Math.min(0.85, preset.beam * beamReach), beamReach, lerpAlpha);
    V4_LAMP_applyListState(rig.tailGlows, braking ? Math.min(1.0, preset.tail + 0.16) : preset.tail, braking ? 1.08 : 1.0, lerpAlpha);
    V4_LAMP_applyListState(rig.brakeFlares, braking ? 0.96 : 0.0, braking ? 1.24 : 0.92, lerpAlpha);
    V4_LAMP_applyListState(rig.reverseFlares, reversing ? 0.94 : 0.0, reversing ? 1.12 : 0.85, lerpAlpha);
    V4_LAMP_applyVolumetricState(
        rig.volumetricCones,
        preset.coneHex,
        Math.min(0.65, preset.coneOpacity * volAlphaMult),
        preset.coneScatter,
        beamReach,
        timeSec,
        volEnabled,
        lerpAlpha
    );
}
