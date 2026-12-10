import { srgb } from '../data/catalog.js';
import { createTritonSideDecalTexture, createEmblemTexture, createPlateTexture, createBadgeTexture } from '../world/textures.js';

/* =====================================================================
   5. BESPOKE SCULPTED REAL-WORLD MALAYSIAN 3D VEHICLE BUILDER (11 MODELS)
   ===================================================================== */
const tritonDecalTex = createTritonSideDecalTexture();
const emblemTexCache = {};
function getEmblemTex(brand) {
    if (!emblemTexCache[brand]) emblemTexCache[brand] = createEmblemTexture(brand);
    return emblemTexCache[brand];
}

function createExtrudedProfile(pts, width, bevel = 0.055) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
        shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();

    const effBevel = Math.min(bevel, width * 0.2);
    const depth = Math.max(0.05, width - effBevel * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: effBevel > 0.002,
        bevelThickness: effBevel,
        bevelSize: effBevel * 0.42,
        bevelSegments: 3,
        curveSegments: 6
    });
    // Center width along local Z then rotate so 2D +X maps to +Z (front) and extrusion maps to X (width)
    geo.translate(0, 0, -depth * 0.5);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
}

export function createMalaysianVehicleMesh(spec, isPlayer = false) {
    const root = new THREE.Group();
    const yawGroup = new THREE.Group();
    const chassisGroup = new THREE.Group();
    root.add(yawGroup);
    yawGroup.add(chassisGroup);

    // Real-world dimensions in meters from JSON specs!
    const L = spec.dimensionsMm.length / 1000;
    const W = spec.dimensionsMm.width / 1000;
    const H = spec.dimensionsMm.height / 1000;
    const WB = spec.dimensionsMm.wheelbase / 1000;
    const halfL = L * 0.5;
    const halfW = W * 0.5;

    // Clearcoat-like vivid metallic paint & realistic trim materials (uses global srgb() for rich hues!)
    const bodyMat = new THREE.MeshStandardMaterial({
        color: srgb(spec.bodyColor),
        metalness: 0.46,
        roughness: 0.22,
        envMapIntensity: 0.72
    });

    const roofMat = spec.roofColor
        ? new THREE.MeshStandardMaterial({ color: srgb(spec.roofColor), metalness: 0.42, roughness: 0.14, envMapIntensity: 0.65 })
        : bodyMat;

    const plasticMat = new THREE.MeshStandardMaterial({
        color: srgb(spec.accentColor),
        metalness: 0.14,
        roughness: 0.72,
        envMapIntensity: 0.35
    });

    const glossBlackMat = new THREE.MeshStandardMaterial({
        color: srgb(0x101318),
        metalness: 0.45,
        roughness: 0.16,
        envMapIntensity: 0.65
    });

    const chromeMat = new THREE.MeshStandardMaterial({
        color: srgb(0xe6edf5),
        metalness: 0.90,
        roughness: 0.14,
        envMapIntensity: 0.95
    });

    const accentTrimMat = new THREE.MeshStandardMaterial({
        color: srgb(spec.trimColor),
        metalness: 0.62,
        roughness: 0.24,
        envMapIntensity: 0.55
    });

    const glassMat = new THREE.MeshStandardMaterial({
        color: srgb(0x0b1624),
        metalness: 0.88,
        roughness: 0.06,
        envMapIntensity: 0.90
    });

    const darkGrilleMat = new THREE.MeshStandardMaterial({
        color: srgb(0x0d1016),
        metalness: 0.28,
        roughness: 0.60,
        envMapIntensity: 0.30
    });

    const silverSkidMat = new THREE.MeshStandardMaterial({
        color: srgb(0xb4bec8),
        metalness: 0.65,
        roughness: 0.30,
        envMapIntensity: 0.65
    });

    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xf8fcff });
    const drlWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const fogWarmMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const tailRedMat = new THREE.MeshBasicMaterial({ color: 0xff1e3c });
    const brakeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c });

    const addPart = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.castShadow = cast;
        m.receiveShadow = true;
        chassisGroup.add(m);
        return m;
    };

    const addDecal = (tex, w, h, x, y, z, ry = 0, rx = 0) => {
        const m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({ map: tex, transparent: true })
        );
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, 0);
        chassisGroup.add(m);
        return m;
    };

    // Add realistic pillar connecting (z1,y1) -> (z2,y2) on both sides
    const addPillarPair = (xDist, z1, y1, z2, y2, thickness, depth, mat) => {
        const dz = z2 - z1;
        const dy = y2 - y1;
        const len = Math.hypot(dz, dy);
        const angleX = Math.atan2(dz, dy);
        [-xDist, xDist].forEach(px => {
            addPart(new THREE.BoxGeometry(thickness, len, depth), mat, px, (y1 + y2) * 0.5, (z1 + z2) * 0.5, angleX, 0, 0, false);
        });
    };

    // Wheel geometry parameters derived from real tyre width & vehicle class
    let wheelRadius = 0.34;
    let wheelWidth = Math.max(0.22, (spec.tyreWidthMm / 1000) * 1.12);
    let wheelX = halfW - wheelWidth * 0.44;
    let wheelFrontZ = WB * 0.50;
    let wheelRearZ = -WB * 0.50;
    let groundY = 0.20;
    let exhaustY = 0.34;
    let exhaustZ = -halfL;
    let hasFenderCladding = false;
    let roofTopY = H;
    let antennaZ = -halfL * 0.42;
    let mirrorZ = halfL * 0.24;
    let mirrorY = H * 0.64;
    let doorHandleY = H * 0.53;
    let handleZs = [0.22, -0.72];

    // =================================================================
    // A. DOUBLE-CAB 4x4 PICKUP TRUCKS (HILUX, D-MAX, TRITON, SHARK 6, RANGER)
    // =================================================================
    if (spec.archetype === 'ute') {
        wheelRadius = spec.id === 'shark6' ? 0.44 : 0.42;
        wheelWidth = Math.max(0.28, (spec.tyreWidthMm / 1000) * 1.18);
        wheelX = halfW - wheelWidth * 0.42;
        wheelFrontZ = WB * 0.51;
        wheelRearZ = -WB * 0.49;
        groundY = 0.30;
        exhaustY = 0.44;
        exhaustZ = -halfL;
        hasFenderCladding = true;

        const beltY = H * 0.59;
        const hoodY = H * 0.635;
        const roofY = H * 0.985;
        roofTopY = roofY;

        const noseZ = halfL;
        const cabFrontZ = halfL * 0.30;
        const roofFrontZ = halfL * 0.10;
        const roofRearZ = -halfL * 0.28;
        const cabRearZ = -halfL * 0.31;
        const tailZ = -halfL;
        const cabW = W * 0.87;
        mirrorZ = cabFrontZ - 0.14;
        mirrorY = beltY + 0.14;
        doorHandleY = beltY - 0.12;
        handleZs = [cabFrontZ - 0.62, cabRearZ + 0.34];
        antennaZ = roofRearZ + 0.24;

        // 1. Dark underbody ladder-frame chassis rail
        addPart(new THREE.BoxGeometry(W * 0.72, 0.22, L * 0.92), darkGrilleMat, 0, groundY + 0.06, 0, 0, 0, 0, false);

        // 2. Sculpted Front + Double-Cab Lower Hull (beveled side profile!)
        const cabHullPts = [
            [cabRearZ, groundY + 0.04],
            [noseZ - 0.16, groundY + 0.04],
            [noseZ, groundY + 0.20],
            [noseZ, hoodY - 0.08],
            [noseZ - 0.18, hoodY],
            [cabFrontZ + 0.04, hoodY + 0.04],
            [cabRearZ, beltY + 0.02]
        ];
        addPart(createExtrudedProfile(cabHullPts, W * 0.98, 0.065), bodyMat);

        // Sculpted hood power bulge
        const hoodBulgePts = [
            [cabFrontZ + 0.06, hoodY],
            [noseZ - 0.22, hoodY - 0.02],
            [noseZ - 0.28, hoodY + 0.05],
            [cabFrontZ + 0.12, hoodY + 0.08]
        ];
        addPart(createExtrudedProfile(hoodBulgePts, W * 0.62, 0.035), bodyMat);

        // 3. Real Recessed Pickup Cargo Bed (floor + sculpted side walls + tailgate!)
        const bedLen = Math.max(1.35, cabRearZ - tailZ - 0.05);
        const bedCenterZ = (cabRearZ + tailZ) * 0.5;
        // Lower bed chassis + ribbed black bed liner floor
        addPart(new THREE.BoxGeometry(W * 0.94, beltY * 0.44, bedLen), bodyMat, 0, groundY + beltY * 0.24, bedCenterZ);
        addPart(new THREE.BoxGeometry(W * 0.80, 0.08, bedLen - 0.14), darkGrilleMat, 0, groundY + beltY * 0.47, bedCenterZ);
        // Side bed walls (with Triton Athlete diagonal decal!)
        const sideWallMat = (spec.id === 'triton')
            ? new THREE.MeshStandardMaterial({ map: tritonDecalTex, metalness: 0.55, roughness: 0.28 })
            : bodyMat;
        addPart(new THREE.BoxGeometry(0.15, beltY - groundY - 0.02, bedLen + 0.04), sideWallMat, -halfW + 0.09, (beltY + groundY) * 0.5, bedCenterZ);
        addPart(new THREE.BoxGeometry(0.15, beltY - groundY - 0.02, bedLen + 0.04), sideWallMat,  halfW - 0.09, (beltY + groundY) * 0.5, bedCenterZ);
        // Top bed rail protectors (matte black)
        addPart(new THREE.BoxGeometry(0.17, 0.05, bedLen + 0.06), plasticMat, -halfW + 0.09, beltY + 0.02, bedCenterZ);
        addPart(new THREE.BoxGeometry(0.17, 0.05, bedLen + 0.06), plasticMat,  halfW - 0.09, beltY + 0.02, bedCenterZ);
        // Sculpted Tailgate + Rear Step Bumper
        addPart(new THREE.BoxGeometry(W * 0.98, beltY - groundY - 0.08, 0.16), bodyMat, 0, (beltY + groundY) * 0.5 + 0.04, tailZ + 0.09);
        addPart(new THREE.BoxGeometry(0.32, 0.08, 0.06), plasticMat, 0, beltY - 0.12, tailZ - 0.01); // Tailgate handle
        addPart(new THREE.BoxGeometry(W * 1.01, 0.22, 0.24), plasticMat, 0, groundY + 0.13, tailZ - 0.03); // Rear step bumper
        addPart(new THREE.BoxGeometry(W * 0.42, 0.06, 0.26), silverSkidMat, 0, groundY + 0.24, tailZ - 0.04); // Step pad

        // 4. Tapered Double-Cab Greenhouse (Reflective Glass Core + Roof + Real Pillars)
        const glassPts = [
            [cabRearZ + 0.05, beltY - 0.02],
            [cabFrontZ - 0.02, hoodY - 0.02],
            [roofFrontZ + 0.04, roofY - 0.06],
            [roofRearZ + 0.04, roofY - 0.06]
        ];
        addPart(createExtrudedProfile(glassPts, cabW - 0.04, 0.03), glassMat, 0, 0, 0, 0, 0, 0, false);

        // Sculpted Roof Cap
        const roofCapPts = [
            [roofRearZ - 0.02, roofY - 0.08],
            [roofFrontZ + 0.08, roofY - 0.08],
            [roofFrontZ - 0.04, roofY],
            [roofRearZ + 0.06, roofY]
        ];
        addPart(createExtrudedProfile(roofCapPts, cabW - 0.04, 0.04), roofMat);

        // Real A-pillars, B-pillars & C-pillars framing side glass
        const pilX = cabW * 0.49;
        addPillarPair(pilX, cabFrontZ, hoodY - 0.02, roofFrontZ + 0.02, roofY - 0.04, 0.075, 0.11, bodyMat);
        addPillarPair(pilX, (roofFrontZ + roofRearZ) * 0.48, beltY - 0.02, (roofFrontZ + roofRearZ) * 0.48, roofY - 0.05, 0.07, 0.11, glossBlackMat);
        addPillarPair(pilX, cabRearZ + 0.04, beltY - 0.02, roofRearZ + 0.02, roofY - 0.04, 0.085, 0.16, bodyMat);

        // Side Steps / Running Boards
        [-halfW - 0.03, halfW + 0.03].forEach(sx => {
            addPart(new THREE.BoxGeometry(0.16, 0.07, cabFrontZ - cabRearZ + 0.15), plasticMat, sx, groundY + 0.02, (cabFrontZ + cabRearZ) * 0.5);
        });

        // Rear Vertical Pickup LED Taillights + High-Mount Stop Light
        [-halfW + 0.14, halfW - 0.14].forEach(tx => {
            addPart(new THREE.BoxGeometry(0.20, 0.44, 0.12), glossBlackMat, tx, beltY - 0.26, tailZ + 0.02);
            addPart(new THREE.BoxGeometry(0.14, 0.36, 0.06), tailRedMat, tx, beltY - 0.26, tailZ - 0.02);
            addPart(new THREE.BoxGeometry(0.12, 0.08, 0.06), drlWhiteMat, tx, beltY - 0.28, tailZ - 0.025);
        });
        addPart(new THREE.BoxGeometry(0.46, 0.06, 0.06), brakeGlowMat, 0, roofY - 0.04, cabRearZ - 0.02); // CHMSL

        // Chrome Exhaust Tip
        addPart(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10), chromeMat, halfW * 0.56, groundY + 0.08, tailZ - 0.02, Math.PI / 2);

        // --- BESPOKE PICKUP FRONT FASCIAS, BADGES & SPORTS BARS (MATCHING REFERENCE IMAGE) ---
        if (spec.id === 'hilux') {
            // Toyota Hilux 2.8 Rogue (Bronze Oxide, bold black trapezoidal bezel, Toyota oval, Rogue sports bar)
            addPart(new THREE.BoxGeometry(W * 0.72, 0.56, 0.16), plasticMat, 0, groundY + 0.52, noseZ + 0.01);
            addPart(new THREE.BoxGeometry(W * 0.58, 0.42, 0.12), darkGrilleMat, 0, groundY + 0.54, noseZ + 0.05);
            addPart(new THREE.BoxGeometry(W * 0.56, 0.06, 0.14), chromeMat, 0, groundY + 0.70, noseZ + 0.06);
            addPart(new THREE.BoxGeometry(W * 0.56, 0.05, 0.14), plasticMat, 0, groundY + 0.54, noseZ + 0.06);
            addDecal(getEmblemTex('toyota'), 0.30, 0.17, 0, groundY + 0.58, noseZ + 0.14);
            // Matte black bumper side frames + silver lower skid plate
            addPart(new THREE.BoxGeometry(W * 0.56, 0.18, 0.20), silverSkidMat, 0, groundY + 0.14, noseZ + 0.03, -0.24);
            [-halfW * 0.78, halfW * 0.78].forEach(fx => {
                addPart(new THREE.BoxGeometry(0.28, 0.34, 0.14), plasticMat, fx, groundY + 0.34, noseZ + 0.02);
                addPart(new THREE.BoxGeometry(0.14, 0.10, 0.08), fogWarmMat, fx, groundY + 0.30, noseZ + 0.07);
            });
            // Bi-LED Headlights with crisp DRL eyebrow
            [-halfW * 0.72, halfW * 0.72].forEach(hx => {
                addPart(new THREE.BoxGeometry(0.42, 0.16, 0.14), glossBlackMat, hx, hoodY - 0.12, noseZ - 0.01);
                addPart(new THREE.BoxGeometry(0.36, 0.10, 0.08), headlightMat, hx, hoodY - 0.12, noseZ + 0.04);
                addPart(new THREE.BoxGeometry(0.38, 0.035, 0.08), drlWhiteMat, hx, hoodY - 0.06, noseZ + 0.05);
            });
            // Sculpted black Rogue twin-strut rear sports bar
            [-cabW * 0.48, cabW * 0.48].forEach(bx => {
                addPart(new THREE.BoxGeometry(0.14, roofY - beltY + 0.02, 0.36), plasticMat, bx, (roofY + beltY) * 0.5, cabRearZ - 0.22, 0.26);
                addPart(new THREE.BoxGeometry(0.10, 0.10, 0.76), plasticMat, bx, beltY + 0.16, cabRearZ - 0.62, 0.22);
            });
            addPart(new THREE.BoxGeometry(cabW * 0.98, 0.11, 0.22), plasticMat, 0, roofY - 0.03, cabRearZ - 0.14);

        } else if (spec.id === 'dmax') {
            // Isuzu D-Max 3.0 X-Terrain (Valencia Orange, gunmetal twin-fang ISUZU grille, roof rails, sail-plane bar)
            const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x2c3440, metalness: 0.72, roughness: 0.28 });
            addPart(new THREE.BoxGeometry(W * 0.68, 0.58, 0.14), darkGrilleMat, 0, groundY + 0.52, noseZ + 0.01);
            addPart(new THREE.BoxGeometry(W * 0.66, 0.13, 0.16), gunmetalMat, 0, groundY + 0.70, noseZ + 0.04);
            addPart(new THREE.BoxGeometry(W * 0.58, 0.11, 0.16), gunmetalMat, 0, groundY + 0.52, noseZ + 0.04);
            addDecal(getEmblemTex('isuzu'), 0.52, 0.14, 0, groundY + 0.70, noseZ + 0.13);
            addPart(new THREE.BoxGeometry(W * 0.58, 0.16, 0.18), silverSkidMat, 0, groundY + 0.12, noseZ + 0.03, -0.25);
            // Swept boomerang DRL headlights + stacked fog pockets
            [-halfW * 0.74, halfW * 0.74].forEach(hx => {
                const s = Math.sign(hx);
                addPart(new THREE.BoxGeometry(0.42, 0.15, 0.14), glossBlackMat, hx, hoodY - 0.12, noseZ - 0.01, 0, 0, -s * 0.10);
                addPart(new THREE.BoxGeometry(0.36, 0.09, 0.08), headlightMat, hx, hoodY - 0.11, noseZ + 0.04, 0, 0, -s * 0.10);
                addPart(new THREE.BoxGeometry(0.24, 0.34, 0.12), plasticMat, hx + s * 0.06, groundY + 0.34, noseZ + 0.01);
                addPart(new THREE.BoxGeometry(0.11, 0.18, 0.08), fogWarmMat, hx + s * 0.06, groundY + 0.34, noseZ + 0.06);
            });
            // Roof rails + sculpted X-Terrain aero sail-plane sports bar
            [-cabW * 0.42, cabW * 0.42].forEach(rx => {
                addPart(new THREE.BoxGeometry(0.07, 0.07, roofFrontZ - roofRearZ - 0.05), plasticMat, rx, roofY + 0.04, (roofFrontZ + roofRearZ) * 0.5);
                addPart(new THREE.BoxGeometry(0.12, roofY - beltY - 0.02, 0.55), plasticMat, rx * 1.12, (roofY + beltY) * 0.5 - 0.02, cabRearZ - 0.32, 0.42);
            });
            addPart(new THREE.BoxGeometry(cabW * 0.96, 0.09, 0.18), plasticMat, 0, roofY - 0.04, cabRearZ - 0.10);

        } else if (spec.id === 'triton') {
            // Mitsubishi Triton Athlete (Sunflare Orange, Gloss Black Dynamic Shield X-grille, 3-diamond badge)
            addPart(new THREE.BoxGeometry(W * 0.66, 0.60, 0.15), darkGrilleMat, 0, groundY + 0.52, noseZ + 0.01);
            addPart(new THREE.BoxGeometry(W * 0.62, 0.07, 0.16), glossBlackMat, 0, groundY + 0.68, noseZ + 0.04);
            // Signature Dynamic Shield Gloss Black X-brackets!
            [-halfW * 0.52, halfW * 0.52].forEach(bx => {
                const s = Math.sign(bx);
                addPart(new THREE.BoxGeometry(0.18, 0.66, 0.18), glossBlackMat, bx, groundY + 0.50, noseZ + 0.04, 0, 0, s * 0.24);
            });
            addDecal(getEmblemTex('mitsubishi'), 0.28, 0.20, 0, groundY + 0.64, noseZ + 0.14);
            addPart(new THREE.BoxGeometry(W * 0.58, 0.18, 0.20), silverSkidMat, 0, groundY + 0.12, noseZ + 0.04, -0.22);
            // Ultra-slim upper LED brows + tall vertical recessed lower headlamp pods
            [-halfW * 0.72, halfW * 0.72].forEach(hx => {
                addPart(new THREE.BoxGeometry(0.46, 0.08, 0.14), drlWhiteMat, hx, hoodY - 0.07, noseZ + 0.02);
                addPart(new THREE.BoxGeometry(0.24, 0.36, 0.14), glossBlackMat, hx + Math.sign(hx) * 0.05, groundY + 0.40, noseZ + 0.01);
                addPart(new THREE.BoxGeometry(0.14, 0.26, 0.08), headlightMat, hx + Math.sign(hx) * 0.05, groundY + 0.42, noseZ + 0.07);
            });
            // Athlete sleek black sloping aero bed bar
            [-cabW * 0.49, cabW * 0.49].forEach(bx => {
                addPart(new THREE.BoxGeometry(0.14, roofY - beltY - 0.02, 0.42), glossBlackMat, bx, (roofY + beltY) * 0.5, cabRearZ - 0.24, 0.38);
                addPart(new THREE.BoxGeometry(0.12, 0.12, 1.05), glossBlackMat, bx, beltY + 0.14, cabRearZ - 0.72, 0.16);
            });
            addPart(new THREE.BoxGeometry(cabW * 0.98, 0.10, 0.20), glossBlackMat, 0, roofY - 0.03, cabRearZ - 0.12);

        } else if (spec.id === 'shark6') {
            // BYD Shark 6 PHEV (Atlantis Blue, bold BYD lettering, continuous top LED bar + C-bracket lights, silver skid)
            addPart(new THREE.BoxGeometry(W * 0.76, 0.56, 0.18), darkGrilleMat, 0, groundY + 0.54, noseZ + 0.02);
            addDecal(getEmblemTex('byd'), 0.88, 0.32, 0, groundY + 0.55, noseZ + 0.13);
            // Continuous white upper LED bar + vertical C-bracket twin-projector headlamps
            addPart(new THREE.BoxGeometry(W * 0.94, 0.07, 0.14), drlWhiteMat, 0, hoodY - 0.06, noseZ + 0.04);
            [-halfW * 0.86, halfW * 0.86].forEach(hx => {
                addPart(new THREE.BoxGeometry(0.24, 0.46, 0.14), glossBlackMat, hx, groundY + 0.54, noseZ + 0.02);
                addPart(new THREE.BoxGeometry(0.06, 0.44, 0.10), drlWhiteMat, hx + Math.sign(hx) * 0.08, groundY + 0.54, noseZ + 0.06);
                addPart(new THREE.BoxGeometry(0.16, 0.06, 0.10), drlWhiteMat, hx, groundY + 0.34, noseZ + 0.06);
                addPart(new THREE.BoxGeometry(0.14, 0.12, 0.08), headlightMat, hx, groundY + 0.62, noseZ + 0.07);
                addPart(new THREE.BoxGeometry(0.14, 0.12, 0.08), headlightMat, hx, groundY + 0.46, noseZ + 0.07);
            });
            // Chunky matte black front bumper & contoured silver skid plate
            addPart(new THREE.BoxGeometry(W * 1.01, 0.24, 0.20), plasticMat, 0, groundY + 0.16, noseZ + 0.01);
            addPart(new THREE.BoxGeometry(W * 0.66, 0.20, 0.22), silverSkidMat, 0, groundY + 0.14, noseZ + 0.05, -0.18);
            // Full-width BYD rear LED lightbar!
            addPart(new THREE.BoxGeometry(W * 0.92, 0.08, 0.08), tailRedMat, 0, beltY - 0.10, tailZ - 0.02);
            // Roof rails + black angled bed roll bar
            [-cabW * 0.42, cabW * 0.42].forEach(rx => {
                addPart(new THREE.BoxGeometry(0.08, 0.07, roofFrontZ - roofRearZ), plasticMat, rx, roofY + 0.04, (roofFrontZ + roofRearZ) * 0.5);
                addPart(new THREE.BoxGeometry(0.13, roofY - beltY, 0.34), plasticMat, rx * 1.12, (roofY + beltY) * 0.5, cabRearZ - 0.22, 0.30);
            });
            addPart(new THREE.BoxGeometry(cabW * 0.96, 0.10, 0.16), plasticMat, 0, roofY - 0.02, cabRearZ - 0.12);

        } else {
            // Ford Ranger Wildtrak (Luxe Yellow, wide honeycomb grille + crossbar + Ford oval, C-clamp DRLs)
            addPart(new THREE.BoxGeometry(W * 0.72, 0.56, 0.16), darkGrilleMat, 0, groundY + 0.56, noseZ + 0.02);
            addPart(new THREE.BoxGeometry(W * 0.84, 0.11, 0.18), plasticMat, 0, groundY + 0.60, noseZ + 0.05);
            addDecal(getEmblemTex('ford'), 0.36, 0.19, 0, groundY + 0.60, noseZ + 0.15);
            // Signature Ford C-Clamp LED DRLs!
            [-halfW * 0.80, halfW * 0.80].forEach(cx => {
                const s = Math.sign(cx);
                addPart(new THREE.BoxGeometry(0.32, 0.42, 0.14), glossBlackMat, cx, groundY + 0.58, noseZ + 0.01);
                addPart(new THREE.BoxGeometry(0.30, 0.055, 0.10), drlWhiteMat, cx, groundY + 0.76, noseZ + 0.06);
                addPart(new THREE.BoxGeometry(0.30, 0.055, 0.10), drlWhiteMat, cx, groundY + 0.40, noseZ + 0.06);
                addPart(new THREE.BoxGeometry(0.06, 0.40, 0.10), drlWhiteMat, cx + s * 0.12, groundY + 0.58, noseZ + 0.06);
                addPart(new THREE.BoxGeometry(0.18, 0.22, 0.08), headlightMat, cx - s * 0.02, groundY + 0.58, noseZ + 0.06);
            });
            // Wildtrak dark lower bumper cheeks & silver skid plate
            addPart(new THREE.BoxGeometry(W * 0.62, 0.20, 0.20), silverSkidMat, 0, groundY + 0.14, noseZ + 0.04, -0.20);
            [-halfW * 0.74, halfW * 0.74].forEach(fx => {
                addPart(new THREE.BoxGeometry(0.32, 0.24, 0.14), plasticMat, fx, groundY + 0.22, noseZ + 0.02);
            });
            // Side fender vent behind front arch + silver roof rails + Wildtrak hoop
            [-halfW - 0.005, halfW + 0.005].forEach(vx => {
                addPart(new THREE.BoxGeometry(0.04, 0.22, 0.16), plasticMat, vx, beltY - 0.20, wheelFrontZ - 0.62);
            });
            [-cabW * 0.42, cabW * 0.42].forEach(rx => {
                addPart(new THREE.BoxGeometry(0.07, 0.07, roofFrontZ - roofRearZ), silverSkidMat, rx, roofY + 0.04, (roofFrontZ + roofRearZ) * 0.5);
                addPart(new THREE.BoxGeometry(0.13, roofY - beltY, 0.20), plasticMat, rx * 1.12, (roofY + beltY) * 0.5, cabRearZ - 0.16);
            });
            addPart(new THREE.BoxGeometry(cabW * 0.96, 0.11, 0.20), plasticMat, 0, roofY - 0.02, cabRearZ - 0.16);
        }

    // =================================================================
    // B. MALAYSIAN SUVs (PROTON X50, PROTON X70, PERODUA ATIVA 1.0 TURBO AV)
    // =================================================================
    } else if (spec.archetype === 'suv') {
        const isX50 = spec.id === 'x50';
        const isAtiva = spec.id === 'ativa';
        wheelRadius = isAtiva ? 0.34 : (isX50 ? 0.36 : 0.38);
        wheelWidth = Math.max(0.24, (spec.tyreWidthMm / 1000) * 1.14);
        wheelX = halfW - wheelWidth * 0.44;
        wheelFrontZ = WB * 0.50;
        wheelRearZ = -WB * 0.50;
        groundY = isX50 ? 0.19 : 0.21;
        exhaustY = 0.34;
        exhaustZ = -halfL;
        hasFenderCladding = true;

        const beltY = H * 0.565;
        const hoodY = H * 0.60;
        const roofY = H * 0.99;
        roofTopY = roofY;

        const noseZ = halfL;
        const wsBaseZ = halfL * (isAtiva ? 0.39 : 0.36);
        const roofFrontZ = halfL * (isAtiva ? 0.12 : 0.08);
        const roofRearZ = -halfL * (isAtiva ? 0.76 : (isX50 ? 0.68 : 0.74));
        const tailZ = -halfL;
        const cabW = W * 0.85;
        mirrorZ = wsBaseZ - 0.16;
        mirrorY = beltY + 0.11;
        doorHandleY = beltY - 0.11;
        handleZs = [0.22, -0.68];
        antennaZ = roofRearZ + 0.34;

        // 1. Dark underbody & matte black SUV lower rocker/bumper cladding
        addPart(new THREE.BoxGeometry(W * 0.88, 0.16, L * 0.94), darkGrilleMat, 0, groundY + 0.04, 0, 0, 0, 0, false);
        addPart(new THREE.BoxGeometry(W * 1.01, 0.15, L * 0.97), plasticMat, 0, groundY + 0.09, 0);

        // 2. Sculpted Beveled SUV Lower Body Shell
        const hullPts = [
            [tailZ + 0.06, groundY + 0.06],
            [noseZ - 0.14, groundY + 0.06],
            [noseZ, groundY + 0.22],
            [noseZ - 0.04, hoodY - 0.08],
            [noseZ - 0.24, hoodY],
            [wsBaseZ + 0.04, hoodY + 0.04],
            [tailZ + 0.16, beltY + 0.06],
            [tailZ, beltY - 0.04],
            [tailZ, groundY + 0.20]
        ];
        addPart(createExtrudedProfile(hullPts, W * 0.98, 0.06), bodyMat);

        // Sculpted hood crest
        const hoodPts = [
            [wsBaseZ + 0.05, hoodY],
            [noseZ - 0.22, hoodY - 0.02],
            [noseZ - 0.30, hoodY + 0.035],
            [wsBaseZ + 0.12, hoodY + 0.065]
        ];
        addPart(createExtrudedProfile(hoodPts, W * 0.64, 0.03), bodyMat);

        // 3. Tapered SUV Greenhouse + Contrast Roof (Black on X50 & Ativa, Silver + Sunroof on X70!)
        const glassPts = [
            [tailZ + 0.18, beltY + 0.02],
            [wsBaseZ - 0.02, hoodY - 0.01],
            [roofFrontZ + 0.05, roofY - 0.05],
            [roofRearZ + 0.04, roofY - 0.05]
        ];
        addPart(createExtrudedProfile(glassPts, cabW - 0.03, 0.028), glassMat, 0, 0, 0, 0, 0, 0, false);

        const roofPts = [
            [roofRearZ - 0.04, roofY - 0.075],
            [roofFrontZ + 0.08, roofY - 0.075],
            [roofFrontZ - 0.04, roofY],
            [roofRearZ + 0.05, roofY]
        ];
        addPart(createExtrudedProfile(roofPts, cabW - 0.03, 0.036), roofMat);

        // Real A/B/C/D Pillars framing windows cleanly!
        const pilX = cabW * 0.49;
        const aPilMat = (isX50 || isAtiva) ? roofMat : bodyMat;
        addPillarPair(pilX, wsBaseZ, hoodY - 0.01, roofFrontZ + 0.02, roofY - 0.04, 0.07, 0.10, aPilMat);
        addPillarPair(pilX, 0.02, beltY, 0.02, roofY - 0.05, 0.065, 0.10, glossBlackMat);
        addPillarPair(pilX, -WB * 0.35, beltY, -WB * 0.38, roofY - 0.05, 0.065, 0.10, glossBlackMat);
        addPillarPair(pilX, tailZ + 0.16, beltY, roofRearZ + 0.02, roofY - 0.04, 0.085, 0.16, isAtiva ? bodyMat : (isX50 ? bodyMat : bodyMat));

        // Rear Roof Spoiler + CHMSL brake light
        addPart(new THREE.BoxGeometry(cabW * 0.96, 0.07, 0.28), (isX50 || isAtiva) ? glossBlackMat : bodyMat, 0, roofY - 0.03, roofRearZ - 0.12, -0.14);
        addPart(new THREE.BoxGeometry(0.42, 0.045, 0.05), brakeGlowMat, 0, roofY - 0.02, roofRearZ - 0.26);

        // --- BESPOKE SUV FASCIAS ---
        if (isX50) {
            // Proton X50 (Passion Red + Black Roof, Red Ethereal Bow, aggressive black side intakes, quad exhausts!)
            addPart(new THREE.BoxGeometry(W * 0.62, 0.26, 0.14), darkGrilleMat, 0, hoodY - 0.20, noseZ + 0.02);
            addPart(new THREE.BoxGeometry(W * 0.64, 0.045, 0.15), accentTrimMat, 0, hoodY - 0.32, noseZ + 0.04); // Red Ethereal Bow!
            addDecal(getEmblemTex('proton'), 0.22, 0.22, 0, hoodY - 0.20, noseZ + 0.10);
            // Lower black sport chin + aggressive angled black side intake pockets
            addPart(new THREE.BoxGeometry(W * 0.90, 0.16, 0.16), glossBlackMat, 0, groundY + 0.16, noseZ + 0.02);
            [-halfW * 0.72, halfW * 0.72].forEach(ix => {
                addPart(new THREE.BoxGeometry(0.34, 0.26, 0.12), glossBlackMat, ix, groundY + 0.32, noseZ + 0.02);
            });
            // Sharp swept LED headlamps
            [-halfW * 0.72, halfW * 0.72].forEach(hx => {
                const s = Math.sign(hx);
                addPart(new THREE.BoxGeometry(0.42, 0.11, 0.14), glossBlackMat, hx, hoodY - 0.14, noseZ - 0.01, 0, 0, -s * 0.10);
                addPart(new THREE.BoxGeometry(0.36, 0.07, 0.08), headlightMat, hx, hoodY - 0.14, noseZ + 0.04, 0, 0, -s * 0.10);
            });
            // Sporty X50 wrap-around rear LED taillights + Quad Chrome Exhaust Tips!
            addPart(new THREE.BoxGeometry(W * 0.88, 0.14, 0.09), glossBlackMat, 0, beltY - 0.06, tailZ - 0.01);
            [-halfW * 0.68, halfW * 0.68].forEach(tx => {
                addPart(new THREE.BoxGeometry(0.48, 0.11, 0.06), tailRedMat, tx, beltY - 0.06, tailZ - 0.04);
            });
            [-0.58, -0.44, 0.44, 0.58].forEach(ex => {
                addPart(new THREE.CylinderGeometry(0.048, 0.048, 0.22, 10), chromeMat, ex, groundY + 0.10, tailZ - 0.04, Math.PI / 2);
            });

        } else if (isAtiva) {
            // Perodua Ativa 1.0 Turbo AV (Pearl Delima Red + Black Roof, wide hexagonal grille, chrome brow, triangular fog bezels!)
            addPart(new THREE.BoxGeometry(W * 0.64, 0.40, 0.14), darkGrilleMat, 0, hoodY - 0.24, noseZ + 0.02);
            // Horizontal dark grille slats + top chrome brow + Perodua emblem
            addPart(new THREE.BoxGeometry(W * 0.64, 0.05, 0.16), chromeMat, 0, hoodY - 0.07, noseZ + 0.04);
            addPart(new THREE.BoxGeometry(W * 0.58, 0.035, 0.15), plasticMat, 0, hoodY - 0.20, noseZ + 0.05);
            addPart(new THREE.BoxGeometry(W * 0.54, 0.035, 0.15), plasticMat, 0, hoodY - 0.32, noseZ + 0.05);
            addDecal(getEmblemTex('perodua'), 0.25, 0.15, 0, hoodY - 0.14, noseZ + 0.11);
            // Signature large vertical matte-black triangular bumper fog lamp bezels with LEDs!
            [-halfW * 0.74, halfW * 0.74].forEach(fx => {
                const s = Math.sign(fx);
                addPart(new THREE.BoxGeometry(0.28, 0.34, 0.14), plasticMat, fx, groundY + 0.28, noseZ + 0.02, 0, 0, s * 0.12);
                addPart(new THREE.BoxGeometry(0.08, 0.16, 0.08), drlWhiteMat, fx + s * 0.02, groundY + 0.30, noseZ + 0.07);
            });
            // Sharp wide LED headlights
            [-halfW * 0.72, halfW * 0.72].forEach(hx => {
                addPart(new THREE.BoxGeometry(0.40, 0.13, 0.14), glossBlackMat, hx, hoodY - 0.11, noseZ - 0.01);
                addPart(new THREE.BoxGeometry(0.35, 0.08, 0.08), headlightMat, hx, hoodY - 0.11, noseZ + 0.04);
            });
            // Ativa rear gloss-black tailgate garnish connecting chunky LED taillights!
            addPart(new THREE.BoxGeometry(W * 0.90, 0.16, 0.08), glossBlackMat, 0, beltY - 0.04, tailZ - 0.01);
            [-halfW * 0.70, halfW * 0.70].forEach(tx => {
                addPart(new THREE.BoxGeometry(0.42, 0.14, 0.06), tailRedMat, tx, beltY - 0.04, tailZ - 0.04);
            });
            addPart(new THREE.BoxGeometry(W * 0.58, 0.10, 0.12), silverSkidMat, 0, groundY + 0.11, tailZ - 0.02);
            addPart(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 10), chromeMat, halfW * 0.50, groundY + 0.08, tailZ - 0.03, Math.PI / 2);

        } else {
            // Proton X70 (Armour Silver, chrome Infinite Weave grille + Ethereal Bow, panoramic sunroof, chrome roof rails)
            addPart(new THREE.BoxGeometry(W * 0.66, 0.34, 0.14), darkGrilleMat, 0, hoodY - 0.22, noseZ + 0.02);
            addPart(new THREE.BoxGeometry(W * 0.68, 0.05, 0.16), chromeMat, 0, hoodY - 0.07, noseZ + 0.04);
            addPart(new THREE.BoxGeometry(W * 0.66, 0.045, 0.16), chromeMat, 0, hoodY - 0.38, noseZ + 0.04);
            addDecal(getEmblemTex('proton'), 0.24, 0.24, 0, hoodY - 0.22, noseZ + 0.11);
            addPart(new THREE.BoxGeometry(W * 0.70, 0.14, 0.18), silverSkidMat, 0, groundY + 0.13, noseZ + 0.04);
            // Swept LED headlamps + chrome lower fog surrounds
            [-halfW * 0.73, halfW * 0.73].forEach(hx => {
                addPart(new THREE.BoxGeometry(0.44, 0.14, 0.14), glossBlackMat, hx, hoodY - 0.14, noseZ - 0.01);
                addPart(new THREE.BoxGeometry(0.38, 0.08, 0.08), headlightMat, hx, hoodY - 0.14, noseZ + 0.04);
                addPart(new THREE.BoxGeometry(0.28, 0.16, 0.12), chromeMat, hx, groundY + 0.26, noseZ + 0.02);
            });
            // Panoramic sunroof dark glass + silver roof rails
            addPart(new THREE.BoxGeometry(cabW * 0.66, 0.02, 1.15), glassMat, 0, roofY + 0.005, -0.18, 0, 0, 0, false);
            [-cabW * 0.42, cabW * 0.42].forEach(rx => {
                addPart(new THREE.BoxGeometry(0.06, 0.06, 1.80), chromeMat, rx, roofY + 0.03, -0.26);
            });
            // Executive rear taillights + chrome tailgate garnish + dual chrome exhausts
            addPart(new THREE.BoxGeometry(W * 0.86, 0.05, 0.06), chromeMat, 0, beltY - 0.06, tailZ - 0.02);
            [-halfW * 0.68, halfW * 0.68].forEach(tx => {
                addPart(new THREE.BoxGeometry(0.48, 0.15, 0.06), tailRedMat, tx, beltY - 0.06, tailZ - 0.03);
            });
            [-0.56, 0.56].forEach(ex => {
                addPart(new THREE.CylinderGeometry(0.052, 0.052, 0.22, 10), chromeMat, ex, groundY + 0.10, tailZ - 0.03, Math.PI / 2);
            });
        }

    // =================================================================
    // C. COMPACT HATCHBACKS (PERODUA MYVI 1.5 AV & PERODUA AXIA 1.0 AV)
    // =================================================================
    } else if (spec.archetype === 'hatchback') {
        const isMyvi = spec.id === 'myvi';
        wheelRadius = isMyvi ? 0.31 : 0.295;
        wheelWidth = Math.max(0.21, (spec.tyreWidthMm / 1000) * 1.14);
        wheelX = halfW - wheelWidth * 0.44;
        wheelFrontZ = WB * 0.49;
        wheelRearZ = -WB * 0.51;
        groundY = 0.15;
        exhaustY = 0.28;
        exhaustZ = -halfL;

        const beltY = H * 0.545;
        const hoodY = H * 0.58;
        const roofY = H * 0.99;
        roofTopY = roofY;

        const noseZ = halfL;
        const wsBaseZ = halfL * 0.44;
        const roofFrontZ = halfL * 0.10;
        const roofRearZ = -halfL * (isMyvi ? 0.72 : 0.76);
        const tailZ = -halfL;
        const cabW = W * 0.85;
        mirrorZ = wsBaseZ - 0.18;
        mirrorY = beltY + 0.10;
        doorHandleY = beltY - 0.10;
        handleZs = [0.18, -0.62];
        antennaZ = roofRearZ + 0.28;

        // 1. Underbody + Sculpted Compact Hatch Lower Shell
        addPart(new THREE.BoxGeometry(W * 0.88, 0.14, L * 0.94), darkGrilleMat, 0, groundY + 0.03, 0, 0, 0, 0, false);
        const hullPts = [
            [tailZ + 0.05, groundY + 0.04],
            [noseZ - 0.12, groundY + 0.04],
            [noseZ, groundY + 0.18],
            [noseZ - 0.05, hoodY - 0.09],
            [noseZ - 0.24, hoodY - 0.01],
            [wsBaseZ + 0.02, hoodY + 0.04],
            [tailZ + 0.14, beltY + 0.06],
            [tailZ, beltY - 0.04],
            [tailZ, groundY + 0.18]
        ];
        addPart(createExtrudedProfile(hullPts, W * 0.98, 0.055), bodyMat);

        // 2. Tapered Hatchback Greenhouse + Roof + Real Pillars
        const glassPts = [
            [tailZ + 0.15, beltY + 0.02],
            [wsBaseZ - 0.02, hoodY - 0.01],
            [roofFrontZ + 0.05, roofY - 0.045],
            [roofRearZ + 0.04, roofY - 0.045]
        ];
        addPart(createExtrudedProfile(glassPts, cabW - 0.03, 0.025), glassMat, 0, 0, 0, 0, 0, 0, false);

        const roofPts = [
            [roofRearZ - 0.03, roofY - 0.068],
            [roofFrontZ + 0.06, roofY - 0.068],
            [roofFrontZ - 0.04, roofY],
            [roofRearZ + 0.05, roofY]
        ];
        addPart(createExtrudedProfile(roofPts, cabW - 0.03, 0.032), roofMat);

        const pilX = cabW * 0.49;
        addPillarPair(pilX, wsBaseZ, hoodY - 0.01, roofFrontZ + 0.02, roofY - 0.035, 0.065, 0.09, bodyMat);
        addPillarPair(pilX, 0.04, beltY, 0.02, roofY - 0.045, 0.06, 0.09, glossBlackMat);
        addPillarPair(pilX, tailZ + 0.14, beltY, roofRearZ + 0.02, roofY - 0.035, 0.08, 0.15, bodyMat);

        // Rear Spoiler + CHMSL + Exhaust
        addPart(new THREE.BoxGeometry(cabW * 0.94, 0.06, 0.24), isMyvi ? glossBlackMat : bodyMat, 0, roofY - 0.025, roofRearZ - 0.10, -0.16);
        addPart(new THREE.BoxGeometry(0.36, 0.04, 0.05), brakeGlowMat, 0, roofY - 0.02, roofRearZ - 0.22);
        addPart(new THREE.CylinderGeometry(0.038, 0.038, 0.16, 8), chromeMat, halfW * 0.46, groundY + 0.07, tailZ - 0.02, Math.PI / 2);

        if (isMyvi) {
            // Perodua Myvi 1.5 AV (Cranberry Red, aggressive vertical fang LED DRLs, silver front splitter!)
            addPart(new THREE.BoxGeometry(W * 0.60, 0.30, 0.12), darkGrilleMat, 0, groundY + 0.34, noseZ + 0.01);
            addPart(new THREE.BoxGeometry(W * 0.62, 0.045, 0.14), chromeMat, 0, hoodY - 0.14, noseZ + 0.03);
            addDecal(getEmblemTex('perodua'), 0.23, 0.14, 0, hoodY - 0.15, noseZ + 0.11);
            addPart(new THREE.BoxGeometry(W * 0.86, 0.055, 0.14), silverSkidMat, 0, groundY + 0.08, noseZ + 0.04); // Sport splitter
            // Swept headlights + iconic vertical fang LED DRLs in sculpted bumper intakes!
            [-halfW * 0.72, halfW * 0.72].forEach(hx => {
                const s = Math.sign(hx);
                addPart(new THREE.BoxGeometry(0.40, 0.12, 0.12), glossBlackMat, hx, hoodY - 0.11, noseZ - 0.01, 0, 0, -s * 0.12);
                addPart(new THREE.BoxGeometry(0.34, 0.07, 0.07), headlightMat, hx, hoodY - 0.11, noseZ + 0.04, 0, 0, -s * 0.12);
                addPart(new THREE.BoxGeometry(0.24, 0.28, 0.12), glossBlackMat, hx + s * 0.04, groundY + 0.28, noseZ + 0.01);
                addPart(new THREE.BoxGeometry(0.048, 0.22, 0.08), drlWhiteMat, hx + s * 0.08, groundY + 0.29, noseZ + 0.06, 0, 0, s * 0.14);
            });
            // Sporty rear taillights & bumper corner accents
            [-halfW * 0.66, halfW * 0.66].forEach(tx => {
                addPart(new THREE.BoxGeometry(0.42, 0.16, 0.06), tailRedMat, tx, beltY - 0.04, tailZ - 0.03);
                addPart(new THREE.BoxGeometry(0.22, 0.14, 0.06), glossBlackMat, tx + Math.sign(tx) * 0.06, groundY + 0.22, tailZ - 0.02);
            });
        } else {
            // Perodua Axia 1.0 AV (Coral Blue, trapezoidal grille + chrome center bar + boomerang bumper pockets)
            addPart(new THREE.BoxGeometry(W * 0.62, 0.34, 0.12), darkGrilleMat, 0, groundY + 0.34, noseZ + 0.01);
            addPart(new THREE.BoxGeometry(W * 0.66, 0.045, 0.14), chromeMat, 0, hoodY - 0.15, noseZ + 0.03);
            addDecal(getEmblemTex('perodua'), 0.22, 0.13, 0, hoodY - 0.16, noseZ + 0.11);
            addPart(new THREE.BoxGeometry(W * 0.56, 0.045, 0.14), silverSkidMat, 0, groundY + 0.08, noseZ + 0.03);
            [-halfW * 0.70, halfW * 0.70].forEach(hx => {
                const s = Math.sign(hx);
                addPart(new THREE.BoxGeometry(0.38, 0.12, 0.12), glossBlackMat, hx, hoodY - 0.11, noseZ - 0.01, 0, 0, -s * 0.14);
                addPart(new THREE.BoxGeometry(0.32, 0.075, 0.07), headlightMat, hx, hoodY - 0.11, noseZ + 0.04, 0, 0, -s * 0.14);
                addPart(new THREE.BoxGeometry(0.24, 0.24, 0.11), plasticMat, hx + s * 0.04, groundY + 0.24, noseZ + 0.01, 0, 0, -s * 0.18);
            });
            [-halfW * 0.66, halfW * 0.66].forEach(tx => {
                addPart(new THREE.BoxGeometry(0.38, 0.16, 0.06), tailRedMat, tx, beltY - 0.04, tailZ - 0.03);
            });
        }

    // =================================================================
    // D. MALAYSIAN 3-BOX SEDAN (PROTON SAGA 1.5 PREMIUM — RUBY RED)
    // =================================================================
    } else {
        wheelRadius = 0.315;
        wheelWidth = Math.max(0.21, (spec.tyreWidthMm / 1000) * 1.14);
        wheelX = halfW - wheelWidth * 0.44;
        wheelFrontZ = WB * 0.50;
        wheelRearZ = -WB * 0.50;
        groundY = 0.15;
        exhaustY = 0.29;
        exhaustZ = -halfL;

        const beltY = H * 0.545;
        const hoodY = H * 0.575;
        const roofY = H * 0.99;
        roofTopY = roofY;

        const noseZ = halfL;
        const wsBaseZ = halfL * 0.36;
        const roofFrontZ = halfL * 0.08;
        const roofRearZ = -halfL * 0.38;
        const trunkStartZ = -halfL * 0.64;
        const tailZ = -halfL;
        const cabW = W * 0.85;
        mirrorZ = wsBaseZ - 0.16;
        mirrorY = beltY + 0.10;
        doorHandleY = beltY - 0.10;
        handleZs = [0.22, -0.62];
        antennaZ = roofRearZ + 0.22;

        // 1. Underbody + Sculpted 3-Box Sedan Lower Body (distinct trunk deck!)
        addPart(new THREE.BoxGeometry(W * 0.88, 0.14, L * 0.94), darkGrilleMat, 0, groundY + 0.03, 0, 0, 0, 0, false);
        const hullPts = [
            [tailZ + 0.05, groundY + 0.04],
            [noseZ - 0.12, groundY + 0.04],
            [noseZ, groundY + 0.18],
            [noseZ - 0.04, hoodY - 0.08],
            [noseZ - 0.24, hoodY],
            [wsBaseZ + 0.04, hoodY + 0.04],
            [trunkStartZ, beltY + 0.05],
            [tailZ + 0.08, beltY + 0.02],
            [tailZ, beltY - 0.06],
            [tailZ, groundY + 0.18]
        ];
        addPart(createExtrudedProfile(hullPts, W * 0.98, 0.055), bodyMat);

        // 2. Tapered Sedan Cabin Greenhouse + Sloping Rear Glass + Real Pillars
        const glassPts = [
            [trunkStartZ + 0.04, beltY + 0.01],
            [wsBaseZ - 0.02, hoodY - 0.01],
            [roofFrontZ + 0.05, roofY - 0.045],
            [roofRearZ + 0.04, roofY - 0.045]
        ];
        addPart(createExtrudedProfile(glassPts, cabW - 0.03, 0.025), glassMat, 0, 0, 0, 0, 0, 0, false);

        const roofPts = [
            [roofRearZ - 0.03, roofY - 0.068],
            [roofFrontZ + 0.06, roofY - 0.068],
            [roofFrontZ - 0.04, roofY],
            [roofRearZ + 0.05, roofY]
        ];
        addPart(createExtrudedProfile(roofPts, cabW - 0.03, 0.032), roofMat);

        const pilX = cabW * 0.49;
        addPillarPair(pilX, wsBaseZ, hoodY - 0.01, roofFrontZ + 0.02, roofY - 0.035, 0.065, 0.09, bodyMat);
        addPillarPair(pilX, -0.10, beltY, -0.12, roofY - 0.045, 0.06, 0.09, glossBlackMat);
        addPillarPair(pilX, trunkStartZ + 0.02, beltY, roofRearZ + 0.02, roofY - 0.035, 0.08, 0.14, bodyMat);

        // Proton Saga Infinite Weave Grille + Chrome Ethereal Bow + Horizontal DRL Blades
        addPart(new THREE.BoxGeometry(W * 0.62, 0.22, 0.12), darkGrilleMat, 0, hoodY - 0.18, noseZ + 0.01);
        addPart(new THREE.BoxGeometry(W * 0.66, 0.045, 0.14), chromeMat, 0, hoodY - 0.27, noseZ + 0.03);
        addDecal(getEmblemTex('proton'), 0.20, 0.20, 0, hoodY - 0.18, noseZ + 0.09);
        addPart(new THREE.BoxGeometry(W * 0.54, 0.14, 0.12), darkGrilleMat, 0, groundY + 0.18, noseZ + 0.02);
        [-halfW * 0.70, halfW * 0.70].forEach(hx => {
            addPart(new THREE.BoxGeometry(0.40, 0.13, 0.12), glossBlackMat, hx, hoodY - 0.14, noseZ - 0.01);
            addPart(new THREE.BoxGeometry(0.34, 0.08, 0.07), headlightMat, hx, hoodY - 0.14, noseZ + 0.04);
            addPart(new THREE.BoxGeometry(0.28, 0.16, 0.11), plasticMat, hx, groundY + 0.22, noseZ + 0.02);
            addPart(new THREE.BoxGeometry(0.22, 0.04, 0.07), drlWhiteMat, hx, groundY + 0.23, noseZ + 0.07);
        });

        // Rear Trunk Lip Spoiler, Chrome Garnish, Taillights & CHMSL
        addPart(new THREE.BoxGeometry(W * 0.90, 0.045, 0.12), glossBlackMat, 0, beltY + 0.05, tailZ + 0.05);
        addPart(new THREE.BoxGeometry(W * 0.80, 0.045, 0.06), chromeMat, 0, beltY - 0.08, tailZ - 0.02);
        [-halfW * 0.66, halfW * 0.66].forEach(tx => {
            addPart(new THREE.BoxGeometry(0.42, 0.14, 0.06), tailRedMat, tx, beltY - 0.08, tailZ - 0.03);
        });
        addPart(new THREE.BoxGeometry(0.32, 0.04, 0.05), brakeGlowMat, 0, beltY + 0.10, trunkStartZ + 0.08);
        addPart(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), chromeMat, halfW * 0.48, groundY + 0.08, tailZ - 0.02, Math.PI / 2);
    }

    // =================================================================
    // SHARED EXTERIOR DETAILS (MIRRORS, HANDLES, PLATES, ANTENNA, WIPERS)
    // =================================================================
    // Malaysian Black/White License Plates (Front & Rear)
    const plateTex = createPlateTexture(spec.plate || 'BTK 2026');
    const plateYFront = groundY + (spec.archetype === 'ute' ? 0.34 : 0.22);
    const plateYRear = groundY + (spec.archetype === 'ute' ? 0.42 : 0.32);
    addDecal(plateTex, 0.46, 0.115, 0, plateYFront, halfL + 0.115, 0);
    addDecal(plateTex, 0.46, 0.115, 0, plateYRear, -halfL - 0.06, Math.PI);

    // Side Mirrors on Stalks with White Turn-Signal Strip
    const mirrorShellMat = (spec.id === 'triton' || spec.id === 'x50' || spec.id === 'ativa') ? glossBlackMat : bodyMat;
    [-1, 1].forEach(side => {
        addPart(new THREE.BoxGeometry(0.10, 0.045, 0.08), plasticMat, side * (halfW * 0.90), mirrorY - 0.02, mirrorZ, 0, 0, side * 0.25, false);
        addPart(new THREE.BoxGeometry(0.20, 0.12, 0.14), mirrorShellMat, side * (halfW + 0.04), mirrorY + 0.02, mirrorZ, 0, 0, 0, false);
        addPart(new THREE.BoxGeometry(0.14, 0.025, 0.04), drlWhiteMat, side * (halfW + 0.05), mirrorY + 0.02, mirrorZ + 0.065, 0, 0, 0, false);
    });

    // Flush Door Handles (4 doors)
    const handleMat = (spec.id === 'x70' || spec.id === 'hilux') ? chromeMat : (spec.id === 'triton' ? glossBlackMat : bodyMat);
    [-1, 1].forEach(side => {
        handleZs.forEach(hz => {
            addPart(new THREE.BoxGeometry(0.04, 0.045, 0.16), handleMat, side * (halfW + 0.005), doorHandleY, hz, 0, 0, 0, false);
        });
    });

    // Shark-Fin Roof Antenna
    addPart(new THREE.BoxGeometry(0.055, 0.09, 0.18), roofMat, 0, roofTopY + 0.045, antennaZ, -0.25, 0, 0, false);

    // Twin Volumetric Evening Headlight Beams (cut dramatically through Borneo twilight!)
    const beamGeo = new THREE.ConeGeometry(1.45, 13.5, 14, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 6.75);
    const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfff4d6,
        transparent: true,
        opacity: isPlayer ? 0.04 : 0.035,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const beamY = groundY + (spec.archetype === 'ute' ? 0.66 : 0.48);
    const beamL = new THREE.Mesh(beamGeo, beamMat);
    beamL.position.set(-halfW * 0.68, beamY, halfL + 0.06);
    beamL.rotation.x = 0.06;
    const beamR = new THREE.Mesh(beamGeo, beamMat);
    beamR.position.set( halfW * 0.68, beamY, halfL + 0.06);
    beamR.rotation.x = 0.06;
    chassisGroup.add(beamL, beamR);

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
    flameL.position.set(-halfW * 0.44, exhaustY, exhaustZ - 0.06);
    const flameR = new THREE.Mesh(flameGeo, flameMat);
    flameR.position.set( halfW * 0.44, exhaustY, exhaustZ - 0.06);
    flameL.visible = false;
    flameR.visible = false;
    chassisGroup.add(flameL, flameR);

    // =================================================================
    // DETAILED MULTI-SPOKE WHEELS, FENDER FLARES & BRAKE CALIPERS
    // =================================================================
    const tireMat = new THREE.MeshStandardMaterial({ color: srgb(0x16181d), roughness: 0.88, metalness: 0.06, envMapIntensity: 0.25 });
    const rimDarkMat = new THREE.MeshStandardMaterial({ color: srgb(spec.wheelColor || 0x262c36), roughness: 0.28, metalness: 0.72, envMapIntensity: 0.60 });
    const spokeMat = new THREE.MeshStandardMaterial({
        color: srgb((spec.cat === 'ute') ? (spec.id === 'shark6' ? 0xdbe4ee : 0x3b424d) : 0xdde5ef),
        roughness: 0.20,
        metalness: 0.85,
        envMapIntensity: 0.80
    });
    const rotorMat = new THREE.MeshStandardMaterial({ color: srgb(0x94a3b8), roughness: 0.42, metalness: 0.72 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: srgb(spec.caliperColor || 0x64748b), roughness: 0.35, metalness: 0.45 });

    const wheels = [];
    const frontPivots = [];
    const wPos = [
        { x: -wheelX, y: wheelRadius, z: wheelFrontZ, front: true,  side: -1 },
        { x:  wheelX, y: wheelRadius, z: wheelFrontZ, front: true,  side:  1 },
        { x: -wheelX, y: wheelRadius, z: wheelRearZ,  front: false, side: -1 },
        { x:  wheelX, y: wheelRadius, z: wheelRearZ,  front: false, side:  1 }
    ];

    const spokeCount = spec.cat === 'ute' ? 6 : (spec.id === 'axia' ? 8 : 5);
    const flareMat = hasFenderCladding ? plasticMat : bodyMat;
    const flareTube = hasFenderCladding ? 0.058 : 0.032;

    wPos.forEach(wp => {
        // Dark recessed wheel-well cavity & curved 3D fender arch flare
        const wellMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(wheelRadius + 0.04, wheelRadius + 0.04, 0.14, 16),
            darkGrilleMat
        );
        wellMesh.rotation.z = Math.PI / 2;
        wellMesh.position.set(wp.side * (halfW - 0.10), wheelRadius + 0.02, wp.z);
        chassisGroup.add(wellMesh);

        const flare = new THREE.Mesh(
            new THREE.TorusGeometry(wheelRadius + 0.065, flareTube, 8, 18, Math.PI * 1.06),
            flareMat
        );
        flare.rotation.y = Math.PI / 2;
        flare.rotation.x = -0.03;
        flare.position.set(wp.side * (halfW - 0.015), wheelRadius + 0.01, wp.z);
        flare.castShadow = true;
        chassisGroup.add(flare);

        // Wheel assembly pivot (steers on front wheels; holds stationary brake rotor/caliper)
        const pivot = new THREE.Group();
        pivot.position.set(wp.x, wp.y, wp.z);

        // Stationary brake disc + caliper visible behind alloy spokes!
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.52, wheelRadius * 0.52, 0.045, 14), rotorMat);
        rotor.rotation.z = Math.PI / 2;
        rotor.position.x = wp.side * (wheelWidth * 0.16);
        pivot.add(rotor);

        const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.08, wheelRadius * 0.34, wheelRadius * 0.24), caliperMat);
        caliper.position.set(wp.side * (wheelWidth * 0.20), wheelRadius * 0.12, wp.front ? -wheelRadius * 0.26 : wheelRadius * 0.26);
        pivot.add(caliper);

        // Spinning Tire + Rim + 3D Alloy Spokes
        const spin = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth * 0.88, 20), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        spin.add(tire);

        // Rounded rubber sidewall shoulders
        [-1, 1].forEach(sw => {
            const sidewall = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius - 0.045, 0.048, 8, 20), tireMat);
            sidewall.rotation.y = Math.PI / 2;
            sidewall.position.x = sw * (wheelWidth * 0.36);
            spin.add(sidewall);
        });

        // Recessed alloy barrel + outer rim lip
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.65, wheelRadius * 0.65, wheelWidth * 0.78, 16), rimDarkMat);
        barrel.rotation.z = Math.PI / 2;
        spin.add(barrel);

        const rimLip = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius * 0.64, 0.022, 6, 18), spokeMat);
        rimLip.rotation.y = Math.PI / 2;
        rimLip.position.x = wp.side * (wheelWidth * 0.44);
        spin.add(rimLip);

        // Sculpted Multi-Spoke Star Pattern
        const faceX = wp.side * (wheelWidth * 0.42);
        for (let s = 0; s < spokeCount; s++) {
            const ang = (s / spokeCount) * Math.PI * 2;
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, wheelRadius * 0.62, 0.055), spokeMat);
            spoke.position.set(faceX, Math.cos(ang) * wheelRadius * 0.31, Math.sin(ang) * wheelRadius * 0.31);
            spoke.rotation.x = ang;
            spin.add(spoke);
        }

        // Metallic center lug cap
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius * 0.16, wheelRadius * 0.16, 0.05, 10), chromeMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.x = wp.side * (wheelWidth * 0.45);
        spin.add(cap);

        pivot.add(spin);
        // Mount unsprung wheels to yawGroup so tires stay planted ON TOP of the road while body rolls/bounces on springs!
        yawGroup.add(pivot);
        wheels.push(spin);
        if (wp.front) frontPivots.push(pivot);
    });

    // Soft ground contact shadow disc sized to real vehicle footprint
    const shadowDisc = new THREE.Mesh(
        new THREE.PlaneGeometry(W * 1.24, L * 1.06),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.05;
    yawGroup.add(shadowDisc);

    return {
        root,
        yawGroup,
        chassisGroup,
        wheels,
        frontPivots,
        flameL,
        flameR,
        flameMat
    };
}

