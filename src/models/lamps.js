/* =====================================================================
   OEM AUTOMOTIVE HEADLIGHT & TAILLIGHT ENGINE (21 MALAYSIAN VEHICLES)
   Conformal wrap-around 3D polycarbonate lens shells + 512x256 bespoke
   OEM optical reflector/DRL/LED CanvasTextures matching FULL ROSTER.jpeg
   ===================================================================== */

const LAMP_MAT_CACHE = new Map();

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
}

function finalizeLampTex(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
}

// Helper: draw glowing LED stroke on both color & emissive canvases
function drawGlowPath(cCtx, eCtx, drawFn, color, coreColor, width, glowBlur = 14) {
    cCtx.save();
    cCtx.lineCap = 'round';
    cCtx.lineJoin = 'round';
    cCtx.strokeStyle = color;
    cCtx.lineWidth = width * 1.15;
    cCtx.shadowColor = color;
    cCtx.shadowBlur = glowBlur * 0.6;
    cCtx.beginPath();
    drawFn(cCtx);
    cCtx.stroke();
    cCtx.strokeStyle = coreColor;
    cCtx.lineWidth = width * 0.55;
    cCtx.shadowBlur = 0;
    cCtx.beginPath();
    drawFn(cCtx);
    cCtx.stroke();
    cCtx.restore();

    eCtx.save();
    eCtx.lineCap = 'round';
    eCtx.lineJoin = 'round';
    eCtx.strokeStyle = color;
    eCtx.lineWidth = width * 1.35;
    eCtx.shadowColor = color;
    eCtx.shadowBlur = glowBlur;
    eCtx.beginPath();
    drawFn(eCtx);
    eCtx.stroke();
    eCtx.strokeStyle = coreColor;
    eCtx.lineWidth = width * 0.62;
    eCtx.shadowBlur = glowBlur * 0.4;
    eCtx.beginPath();
    drawFn(eCtx);
    eCtx.stroke();
    eCtx.restore();
}

// Helper: draw a detailed automotive bi-LED projector lens with chrome shroud
function drawProjector(cCtx, eCtx, cx, cy, r, square = false, tint = '#d8f0ff') {
    cCtx.save();
    // Outer satin-chrome shroud
    const sg = cCtx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r * 1.35);
    sg.addColorStop(0, '#eef4fa');
    sg.addColorStop(0.55, '#7c8796');
    sg.addColorStop(1, '#1a202a');
    cCtx.fillStyle = sg;
    if (square) {
        roundRect(cCtx, cx - r * 1.25, cy - r * 1.15, r * 2.5, r * 2.3, r * 0.35);
        cCtx.fill();
    } else {
        cCtx.beginPath();
        cCtx.arc(cx, cy, r * 1.32, 0, Math.PI * 2);
        cCtx.fill();
    }
    // Inner dark barrel
    cCtx.fillStyle = '#090d14';
    cCtx.beginPath();
    cCtx.arc(cx, cy, r * 1.02, 0, Math.PI * 2);
    cCtx.fill();

    // Glass convex lens with blue-white optic halo
    const lg = cCtx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.08, cx, cy, r * 0.92);
    lg.addColorStop(0, '#ffffff');
    lg.addColorStop(0.45, tint);
    lg.addColorStop(0.82, '#5a94c8');
    lg.addColorStop(1, '#132238');
    cCtx.fillStyle = lg;
    cCtx.beginPath();
    cCtx.arc(cx, cy, r * 0.90, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    // Emissive projector core
    eCtx.save();
    const eg = eCtx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r * 1.05);
    eg.addColorStop(0, '#ffffff');
    eg.addColorStop(0.52, '#d8f1ff');
    eg.addColorStop(0.82, '#4a88bb');
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    eCtx.fillStyle = eg;
    eCtx.beginPath();
    eCtx.arc(cx, cy, r * 1.05, 0, Math.PI * 2);
    eCtx.fill();
    eCtx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
}

// Helper: draw dark automotive housing base + micro-prism flutes + glossy outer rim
function drawHousingBase(cCtx, eCtx, w, h, isRear, smoked = false) {
    // Emissive starts pure black
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, w, h);

    // Deep automotive polycarbonate/reflector cavity
    const bg = cCtx.createLinearGradient(0, 0, 0, h);
    if (isRear) {
        if (smoked) {
            bg.addColorStop(0, '#1c0509');
            bg.addColorStop(0.45, '#3b0912');
            bg.addColorStop(0.85, '#25060b');
            bg.addColorStop(1, '#120306');
        } else {
            bg.addColorStop(0, '#3a060e');
            bg.addColorStop(0.42, '#6b0c1a');
            bg.addColorStop(0.82, '#470812');
            bg.addColorStop(1, '#220408');
        }
    } else {
        bg.addColorStop(0, '#0a0e16');
        bg.addColorStop(0.35, '#1b2330');
        bg.addColorStop(0.75, '#11161f');
        bg.addColorStop(1, '#070a0f');
    }
    cCtx.fillStyle = bg;
    cCtx.fillRect(0, 0, w, h);

    // Subtle internal horizontal micro-prism ribs
    cCtx.save();
    cCtx.strokeStyle = isRear ? 'rgba(255,90,110,0.09)' : 'rgba(200,225,255,0.07)';
    cCtx.lineWidth = 1.5;
    for (let y = 10; y < h - 10; y += 9) {
        cCtx.beginPath();
        cCtx.moveTo(8, y);
        cCtx.lineTo(w - 8, y);
        cCtx.stroke();
    }
    cCtx.restore();

    // Subtle top specular polycarbonate reflection streak
    const spec = cCtx.createLinearGradient(0, 0, 0, h * 0.34);
    spec.addColorStop(0, 'rgba(255,255,255,0.22)');
    spec.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    cCtx.fillStyle = spec;
    cCtx.fillRect(0, 0, w, h * 0.34);
}

function drawOuterGasket(cCtx, w, h) {
    cCtx.save();
    cCtx.strokeStyle = '#07090d';
    cCtx.lineWidth = 12;
    cCtx.strokeRect(4, 4, w - 8, h - 8);
    cCtx.strokeStyle = 'rgba(255,255,255,0.22)';
    cCtx.lineWidth = 2;
    cCtx.strokeRect(11, 11, w - 22, h - 22);
    cCtx.restore();
}

// Helper: draw crystal-clear reverse / amber indicator window inside a taillight
function drawReverseAmberWindow(cCtx, eCtx, x, y, w, h, amberFrac = 0.38) {
    cCtx.save();
    // Clear silver-white reverse chamber
    const cg = cCtx.createLinearGradient(x, y, x, y + h);
    cg.addColorStop(0, '#d9e3ee');
    cg.addColorStop(0.5, '#aebbc9');
    cg.addColorStop(1, '#788696');
    cCtx.fillStyle = cg;
    roundRect(cCtx, x, y, w, h, 8);
    cCtx.fill();
    // Micro-vertical optic lines
    cCtx.strokeStyle = 'rgba(255,255,255,0.35)';
    cCtx.lineWidth = 2;
    for (let ix = x + 6; ix < x + w - 4; ix += 7) {
        cCtx.beginPath();
        cCtx.moveTo(ix, y + 3);
        cCtx.lineTo(ix, y + h - 3);
        cCtx.stroke();
    }
    if (amberFrac > 0) {
        const aw = w * amberFrac;
        cCtx.fillStyle = 'rgba(245, 145, 20, 0.85)';
        roundRect(cCtx, x + w - aw, y + 2, aw - 2, h - 4, 5);
        cCtx.fill();
    }
    cCtx.strokeStyle = '#180508';
    cCtx.lineWidth = 3;
    roundRect(cCtx, x, y, w, h, 8);
    cCtx.stroke();
    cCtx.restore();

    // Subtle warm glow on clear/amber window
    eCtx.save();
    eCtx.fillStyle = 'rgba(220, 232, 245, 0.14)';
    roundRect(eCtx, x + 2, y + 2, w - 4, h - 4, 6);
    eCtx.fill();
    eCtx.restore();
}

/* =====================================================================
   21 BESPOKE FRONT HEADLIGHT OPTICAL PAINTERS (u=0 inner -> u=1 outer)
   ===================================================================== */
function paintFrontLamp(id, cCtx, eCtx, w, h) {
    const isSmoked = id === 'toyota_hilux_gr_sport' || id === 'ford_ranger_raptor_v6' ||
        id === 'byd_shark_6_performance' || id === 'honda_civic_rs' || id === 'proton_s70_rs' ||
        id === 'isuzu_dmax_xterrain';
    drawHousingBase(cCtx, eCtx, w, h, false, isSmoked);

    // Chrome inner reflector bevels common to modern OEM headlamps (skip bright wash on smoked D-Max 3D cavity)
    if (id !== 'isuzu_dmax_xterrain') {
        cCtx.save();
        const refl = cCtx.createLinearGradient(0, h * 0.15, w, h * 0.85);
        refl.addColorStop(0, 'rgba(180,196,216,0.22)');
        refl.addColorStop(0.5, 'rgba(95,112,134,0.12)');
        refl.addColorStop(1, 'rgba(200,216,236,0.20)');
        cCtx.fillStyle = refl;
        cCtx.fillRect(14, 14, w - 28, h - 28);
        cCtx.restore();
    }

    if (id === 'toyota_hilux_rogue' || id === 'toyota_hilux_gr_sport') {
        // Hilux Rogue / GR Sport: Dual chrome-shrouded bi-LED projectors + crisp lower-to-outer L-shaped DRL + inner amber turn corner
        drawProjector(cCtx, eCtx, w * 0.38, h * 0.45, h * 0.24, false);
        drawProjector(cCtx, eCtx, w * 0.68, h * 0.42, h * 0.22, false);
        // Inner amber turn-signal chamber
        cCtx.fillStyle = '#d97706';
        roundRect(cCtx, w * 0.06, h * 0.22, w * 0.14, h * 0.44, 10);
        cCtx.fill();
        eCtx.fillStyle = 'rgba(255,155,20,0.45)';
        roundRect(eCtx, w * 0.08, h * 0.26, w * 0.10, h * 0.36, 8);
        eCtx.fill();
        // Iconic Hilux lower-sweeping hockey-stick / L-blade LED DRL
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.08, h * 0.78);
            ctx.lineTo(w * 0.78, h * 0.80);
            ctx.quadraticCurveTo(w * 0.92, h * 0.78, w * 0.92, h * 0.20);
        }, '#dff4ff', '#ffffff', h * 0.11, 16);
        // Upper subtle brow accent
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.22, h * 0.14);
            ctx.lineTo(w * 0.86, h * 0.14);
        }, '#b9dfff', '#eef9ff', h * 0.045, 8);

    } else if (id === 'isuzu_dmax_xterrain') {
        // Isuzu D-Max X-Terrain: Paint ONLY clean dark smoked reflector cavity + subtle chrome brow shadow
        // so the angry 3D Bi-LED projector dome & lower U/fang DRL tubes in vehicles.js shine with zero 2D overlap.
        cCtx.save();
        const cavityGrad = cCtx.createLinearGradient(0, 0, 0, h);
        cavityGrad.addColorStop(0, '#05070c');
        cavityGrad.addColorStop(0.45, '#0e131d');
        cavityGrad.addColorStop(1, '#04060a');
        cCtx.fillStyle = cavityGrad;
        cCtx.fillRect(12, 12, w - 24, h - 24);

        // Subtle dark-chrome brow shadow along upper housing edge
        const browShadow = cCtx.createLinearGradient(0, 12, 0, h * 0.28);
        browShadow.addColorStop(0, 'rgba(195, 212, 232, 0.22)');
        browShadow.addColorStop(0.55, 'rgba(110, 128, 152, 0.09)');
        browShadow.addColorStop(1, 'rgba(10, 14, 22, 0)');
        cCtx.fillStyle = browShadow;
        cCtx.fillRect(14, 12, w - 28, h * 0.24);
        cCtx.restore();

    } else if (id === 'mitsubishi_triton_athlete') {
        // Triton Athlete lower bumper triple-cube LED main headlamp pod (vertical orientation!)
        // Draw 3 stacked square LED cube projectors inside a gloss-black recess
        drawProjector(cCtx, eCtx, w * 0.50, h * 0.22, Math.min(w, h) * 0.24, true);
        drawProjector(cCtx, eCtx, w * 0.50, h * 0.50, Math.min(w, h) * 0.24, true);
        drawProjector(cCtx, eCtx, w * 0.50, h * 0.78, Math.min(w, h) * 0.24, true);

    } else if (id === 'byd_shark_6' || id === 'byd_shark_6_performance') {
        // BYD Shark 6: Vertical tall corner housing with dual stacked square LED projectors + outer C-bracket white LED DRL!
        drawProjector(cCtx, eCtx, w * 0.46, h * 0.33, Math.min(w, h) * 0.22, true);
        drawProjector(cCtx, eCtx, w * 0.46, h * 0.67, Math.min(w, h) * 0.22, true);
        // Crisp C-bracket DRL framing top, outer edge, and bottom
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.08, h * 0.12);
            ctx.lineTo(w * 0.84, h * 0.12);
            ctx.lineTo(w * 0.84, h * 0.88);
            ctx.lineTo(w * 0.16, h * 0.88);
        }, '#e2f7ff', '#ffffff', Math.min(w, h) * 0.11, 18);

    } else if (id === 'ford_ranger_wildtrak' || id === 'ford_ranger_raptor_v6') {
        // Ford Ranger / Raptor: Tall vertical housing with iconic thick C-clamp LED DRL + dual stacked Matrix LED projectors + amber corner
        drawProjector(cCtx, eCtx, w * 0.42, h * 0.34, Math.min(w, h) * 0.21, true);
        drawProjector(cCtx, eCtx, w * 0.42, h * 0.66, Math.min(w, h) * 0.21, true);
        // Subtle amber side marker on outer edge
        cCtx.fillStyle = '#f59e0b';
        cCtx.fillRect(w * 0.86, h * 0.16, w * 0.08, h * 0.26);
        eCtx.fillStyle = 'rgba(255,155,20,0.75)';
        eCtx.fillRect(w * 0.86, h * 0.16, w * 0.08, h * 0.26);
        // Iconic Ford C-clamp DRL (thick glowing white bracket wrapping top, outer, bottom)
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.08, h * 0.12);
            ctx.lineTo(w * 0.78, h * 0.12);
            ctx.lineTo(w * 0.78, h * 0.88);
            ctx.lineTo(w * 0.08, h * 0.88);
        }, '#e4f6ff', '#ffffff', Math.min(w, h) * 0.13, 18);

    } else if (id === 'proton_x50') {
        // Proton X50: Sleek swept-back dual crystalline LED projectors + crisp lower-to-outer inverted-L / arrow DRL
        drawProjector(cCtx, eCtx, w * 0.35, h * 0.46, h * 0.23, true);
        drawProjector(cCtx, eCtx, w * 0.66, h * 0.42, h * 0.23, true);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.74);
            ctx.lineTo(w * 0.78, h * 0.76);
            ctx.lineTo(w * 0.94, h * 0.32);
        }, '#e6f6ff', '#ffffff', h * 0.11, 16);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.14, h * 0.16);
            ctx.lineTo(w * 0.86, h * 0.14);
        }, '#c6e8ff', '#ffffff', h * 0.055, 10);

    } else if (id === 'proton_x70') {
        // Proton X70: Sharp trapezoidal dual-projector LED + signature T/hockey-stick lower-inner DRL
        drawProjector(cCtx, eCtx, w * 0.38, h * 0.45, h * 0.24, false);
        drawProjector(cCtx, eCtx, w * 0.70, h * 0.43, h * 0.22, false);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.08, h * 0.26);
            ctx.lineTo(w * 0.14, h * 0.78);
            ctx.lineTo(w * 0.88, h * 0.72);
        }, '#e2f5ff', '#ffffff', h * 0.11, 15);

    } else if (id === 'proton_x30_ihev') {
        // Proton X30 i-HEV: Dual LED projectors + swept upper-outer white LED DRL + cyan hybrid accent
        drawProjector(cCtx, eCtx, w * 0.35, h * 0.50, h * 0.22, true, '#dff6ff');
        drawProjector(cCtx, eCtx, w * 0.67, h * 0.48, h * 0.21, true, '#dff6ff');
        // Swept upper-outer white LED DRL blade
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.24);
            ctx.lineTo(w * 0.78, h * 0.18);
            ctx.quadraticCurveTo(w * 0.93, h * 0.19, w * 0.92, h * 0.64);
        }, '#e6f8ff', '#ffffff', h * 0.11, 16);
        // Subtle lower-inner cyan hybrid signature accent
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.08, h * 0.80);
            ctx.lineTo(w * 0.48, h * 0.80);
        }, '#06b6d4', '#a5f3fc', h * 0.075, 12);

    } else if (id === 'omoda_c9_phev') {
        // Omoda C9: Razor-slim sleek upper LED eyebrow + smoked triple-element main projector strip
        drawProjector(cCtx, eCtx, w * 0.32, h * 0.58, h * 0.20, true);
        drawProjector(cCtx, eCtx, w * 0.56, h * 0.58, h * 0.20, true);
        drawProjector(cCtx, eCtx, w * 0.80, h * 0.56, h * 0.18, true);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.04, h * 0.26);
            ctx.lineTo(w * 0.94, h * 0.22);
        }, '#e6f8ff', '#ffffff', h * 0.14, 18);

    } else if (id === 'byd_sealion_7_perf') {
        // BYD Sealion 7: Ocean-X double-U / boomerang slim LED headlamp with sweeping outer downward fang
        drawProjector(cCtx, eCtx, w * 0.38, h * 0.44, h * 0.22, true, '#c8eeff');
        drawProjector(cCtx, eCtx, w * 0.68, h * 0.40, h * 0.20, true, '#c8eeff');
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.70);
            ctx.quadraticCurveTo(w * 0.50, h * 0.78, w * 0.92, h * 0.34);
        }, '#d6f5ff', '#ffffff', h * 0.12, 18);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.12, h * 0.18);
            ctx.lineTo(w * 0.82, h * 0.16);
        }, '#a8e4ff', '#ffffff', h * 0.06, 10);

    } else if (id === 'perodua_ativa_turbo' || id === 'perodua_traz') {
        // Ativa / Traz: Crisp angular crossover dual-LED headlamp + continuous upper-outer L-shaped DRL + inner turn lens
        drawProjector(cCtx, eCtx, w * 0.36, h * 0.52, h * 0.23, false);
        drawProjector(cCtx, eCtx, w * 0.68, h * 0.50, h * 0.22, false);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.20);
            ctx.lineTo(w * 0.86, h * 0.20);
            ctx.lineTo(w * 0.93, h * 0.64);
        }, '#e6f6ff', '#ffffff', h * 0.11, 16);

    } else if (id === 'perodua_myvi_av') {
        // Perodua Myvi 1.5 AV: Sharp sporty swept-back dual LED reflector chambers + sleek lower white L-DRL
        drawProjector(cCtx, eCtx, w * 0.34, h * 0.44, h * 0.23, true);
        drawProjector(cCtx, eCtx, w * 0.66, h * 0.42, h * 0.22, true);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.76);
            ctx.lineTo(w * 0.82, h * 0.74);
            ctx.lineTo(w * 0.94, h * 0.36);
        }, '#e8f7ff', '#ffffff', h * 0.11, 15);

    } else if (id === 'perodua_axia_av') {
        // Perodua Axia 1.0 AV: Clean swept-back compact dual chrome-shrouded reflectors + upper white LED eyebrow
        drawProjector(cCtx, eCtx, w * 0.36, h * 0.54, h * 0.23, false);
        drawProjector(cCtx, eCtx, w * 0.68, h * 0.52, h * 0.21, false);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.08, h * 0.20);
            ctx.lineTo(w * 0.90, h * 0.22);
        }, '#e6f6ff', '#ffffff', h * 0.11, 14);

    } else if (id === 'proton_saga_premium') {
        // Proton Saga: Clean trapezoidal chrome multi-reflector headlamp flowing from Ethereal Bow + subtle chrome top bar
        drawProjector(cCtx, eCtx, w * 0.34, h * 0.50, h * 0.25, false, '#fff8e8');
        drawProjector(cCtx, eCtx, w * 0.68, h * 0.48, h * 0.23, false, '#fff8e8');
        // Amber outer turn signal lens
        cCtx.fillStyle = '#e58a14';
        roundRect(cCtx, w * 0.83, h * 0.24, w * 0.11, h * 0.50, 8);
        cCtx.fill();
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.20);
            ctx.lineTo(w * 0.80, h * 0.20);
        }, '#e8f4ff', '#ffffff', h * 0.075, 10);

    } else if (id === 'proton_s70_rs') {
        // Proton S70 RS: Low-slung aggressive slim smoked headlamp + razor upward-swept white LED DRL + dual projectors
        drawProjector(cCtx, eCtx, w * 0.34, h * 0.44, h * 0.22, true);
        drawProjector(cCtx, eCtx, w * 0.66, h * 0.42, h * 0.22, true);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.05, h * 0.78);
            ctx.lineTo(w * 0.78, h * 0.74);
            ctx.lineTo(w * 0.94, h * 0.24);
        }, '#e8f8ff', '#ffffff', h * 0.12, 18);

    } else if (id === 'honda_civic_rs') {
        // Honda Civic RS: Razor-sharp smoked horizontal headlamp with triple inline LED cubes + unmistakable inverted-L hockey-stick upper DRL
        drawProjector(cCtx, eCtx, w * 0.30, h * 0.58, h * 0.20, true);
        drawProjector(cCtx, eCtx, w * 0.54, h * 0.58, h * 0.20, true);
        drawProjector(cCtx, eCtx, w * 0.78, h * 0.56, h * 0.19, true);
        // Iconic 11th-gen Civic inverted-L / hockey-stick upper-to-inner white DRL
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.08, h * 0.78);
            ctx.lineTo(w * 0.12, h * 0.20);
            ctx.lineTo(w * 0.93, h * 0.18);
        }, '#eef9ff', '#ffffff', h * 0.13, 18);
    }

    drawOuterGasket(cCtx, w, h);
}

/* =====================================================================
   21 BESPOKE REAR TAILLIGHT OPTICAL PAINTERS (u=0 inner -> u=1 outer)
   ===================================================================== */
function paintRearLamp(id, cCtx, eCtx, w, h, fullWidth = false) {
    const isSmoked = id === 'ford_ranger_raptor_v6' || id === 'byd_shark_6_performance' ||
        id === 'toyota_hilux_gr_sport' || id === 'gwm_tank_300_hev' || id === 'omoda_c9_phev' ||
        id === 'byd_sealion_7_perf' || id === 'proton_s70_rs' || id === 'honda_civic_rs' ||
        id === 'proton_x30_ihev';
    drawHousingBase(cCtx, eCtx, w, h, true, isSmoked);

    if (fullWidth) {
        // Full-width seamless rear LED lightbars (u=0 left -> u=1 right)
        if (id === 'byd_shark_6' || id === 'byd_shark_6_performance') {
            // Bold full-width ruby horizontal lightbar across BYD Shark 6 tailgate
            drawGlowPath(cCtx, eCtx, ctx => {
                ctx.moveTo(w * 0.02, h * 0.50);
                ctx.lineTo(w * 0.98, h * 0.50);
            }, '#ff1738', '#ff9aa8', h * 0.34, 20);
        } else if (id === 'omoda_c9_phev') {
            // Omoda C9: Sleek full-width smoked-ruby bar with segmented horizontal crystal/pixel LEDs at outer corners
            drawGlowPath(cCtx, eCtx, ctx => {
                ctx.moveTo(w * 0.03, h * 0.42);
                ctx.lineTo(w * 0.97, h * 0.42);
            }, '#ff1535', '#ffa6b4', h * 0.20, 16);
            // Outer segmented pixel-crystal ticks
            for (let i = 0; i < 6; i++) {
                const lx = w * (0.04 + i * 0.024);
                const rx = w * (0.96 - i * 0.024);
                drawGlowPath(cCtx, eCtx, ctx => {
                    ctx.moveTo(lx, h * 0.58); ctx.lineTo(lx, h * 0.80);
                    ctx.moveTo(rx, h * 0.58); ctx.lineTo(rx, h * 0.80);
                }, '#ff1838', '#ff8ea0', w * 0.008, 10);
            }
            drawReverseAmberWindow(cCtx, eCtx, w * 0.20, h * 0.64, w * 0.10, h * 0.20, 0);
            drawReverseAmberWindow(cCtx, eCtx, w * 0.70, h * 0.64, w * 0.10, h * 0.20, 0);
        } else if (id === 'byd_sealion_7_perf') {
            // BYD Sealion 7: Iconic full-width ocean-wave / water-droplet matrix ruby LED taillight bar!
            drawGlowPath(cCtx, eCtx, ctx => {
                ctx.moveTo(w * 0.02, h * 0.34);
                ctx.quadraticCurveTo(w * 0.50, h * 0.46, w * 0.98, h * 0.34);
            }, '#ff1232', '#ffa6b4', h * 0.17, 18);
            // Multi-layered glowing water-droplet matrix dots on left & right wings
            for (let side = 0; side < 2; side++) {
                for (let row = 0; row < 2; row++) {
                    for (let col = 0; col < 7; col++) {
                        const px = side === 0 ? w * (0.05 + col * 0.032) : w * (0.95 - col * 0.032);
                        const py = h * (0.58 + row * 0.18);
                        const rx = w * (0.010 - col * 0.0007);
                        const ry = h * 0.065;
                        cCtx.fillStyle = '#ff2848';
                        cCtx.beginPath(); cCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); cCtx.fill();
                        eCtx.fillStyle = '#ff2040';
                        eCtx.beginPath(); eCtx.ellipse(px, py, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2); eCtx.fill();
                    }
                }
            }
        } else if (id === 'proton_s70_rs') {
            // Proton S70 RS: Full-width fastback ruby LED lightbar flaring into sharp segmented Y-chevron wings at corners!
            drawGlowPath(cCtx, eCtx, ctx => {
                ctx.moveTo(w * 0.03, h * 0.44);
                ctx.lineTo(w * 0.97, h * 0.44);
            }, '#ff1434', '#ff9eac', h * 0.22, 18);
            drawGlowPath(cCtx, eCtx, ctx => {
                ctx.moveTo(w * 0.03, h * 0.44); ctx.lineTo(w * 0.14, h * 0.78); ctx.lineTo(w * 0.26, h * 0.78);
                ctx.moveTo(w * 0.97, h * 0.44); ctx.lineTo(w * 0.86, h * 0.78); ctx.lineTo(w * 0.74, h * 0.78);
            }, '#ff1636', '#ff8ea0', h * 0.14, 14);
            drawReverseAmberWindow(cCtx, eCtx, w * 0.14, h * 0.56, w * 0.11, h * 0.18, 0.35);
            drawReverseAmberWindow(cCtx, eCtx, w * 0.75, h * 0.56, w * 0.11, h * 0.18, 0.35);
        } else if (id === 'proton_x30_ihev') {
            // Proton X30 i-HEV: Full-width ruby LED lightbar with crisp outer wing chevrons
            drawGlowPath(cCtx, eCtx, ctx => {
                ctx.moveTo(w * 0.03, h * 0.44);
                ctx.lineTo(w * 0.97, h * 0.44);
            }, '#ff1434', '#ffa0ae', h * 0.20, 18);
            // Outer & inner wing chevrons on left and right sides
            drawGlowPath(cCtx, eCtx, ctx => {
                ctx.moveTo(w * 0.04, h * 0.22); ctx.lineTo(w * 0.11, h * 0.46); ctx.lineTo(w * 0.04, h * 0.76);
                ctx.moveTo(w * 0.11, h * 0.24); ctx.lineTo(w * 0.17, h * 0.46); ctx.lineTo(w * 0.11, h * 0.74);
                ctx.moveTo(w * 0.96, h * 0.22); ctx.lineTo(w * 0.89, h * 0.46); ctx.lineTo(w * 0.96, h * 0.76);
                ctx.moveTo(w * 0.89, h * 0.24); ctx.lineTo(w * 0.83, h * 0.46); ctx.lineTo(w * 0.89, h * 0.74);
            }, '#ff1838', '#ff96a8', h * 0.11, 14);
            drawReverseAmberWindow(cCtx, eCtx, w * 0.19, h * 0.60, w * 0.10, h * 0.20, 0.34);
            drawReverseAmberWindow(cCtx, eCtx, w * 0.71, h * 0.60, w * 0.10, h * 0.20, 0.34);
        }
        drawOuterGasket(cCtx, w, h);
        return;
    }

    // Individual left/right corner taillight clusters (u=0 inner -> u=1 outer)
    if (id === 'toyota_hilux_rogue' || id === 'toyota_hilux_gr_sport') {
        // Hilux: Tall vertical ruby cluster with iconic "3"-shaped / double-E stacked C-loops + clear center reverse bar!
        drawReverseAmberWindow(cCtx, eCtx, w * 0.12, h * 0.43, w * 0.62, h * 0.14, 0.42);
        // Upper C-loop
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.16, h * 0.12);
            ctx.lineTo(w * 0.80, h * 0.12);
            ctx.lineTo(w * 0.80, h * 0.38);
            ctx.lineTo(w * 0.22, h * 0.38);
        }, '#ff1434', '#ffa4b2', Math.min(w, h) * 0.11, 16);
        // Lower C-loop
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.22, h * 0.62);
            ctx.lineTo(w * 0.80, h * 0.62);
            ctx.lineTo(w * 0.80, h * 0.88);
            ctx.lineTo(w * 0.16, h * 0.88);
        }, '#ff1434', '#ffa4b2', Math.min(w, h) * 0.11, 16);

    } else if (id === 'isuzu_dmax_xterrain') {
        // Isuzu D-Max X-Terrain: Tall vertical smoked-ruby housing with signature DUAL STACKED GLOWING SQUARE LED BLOCKS + lower clear reverse
        drawReverseAmberWindow(cCtx, eCtx, w * 0.14, h * 0.74, w * 0.72, h * 0.16, 0.45);
        // Upper glowing ruby square
        drawGlowPath(cCtx, eCtx, ctx => {
            roundRect(ctx, w * 0.18, h * 0.10, w * 0.64, h * 0.25, 10);
        }, '#ff1230', '#ffa4b2', Math.min(w, h) * 0.10, 16);
        // Lower glowing ruby square
        drawGlowPath(cCtx, eCtx, ctx => {
            roundRect(ctx, w * 0.18, h * 0.42, w * 0.64, h * 0.25, 10);
        }, '#ff1230', '#ffa4b2', Math.min(w, h) * 0.10, 16);

    } else if (id === 'mitsubishi_triton_athlete') {
        // Mitsubishi Triton Athlete: Vertical ruby housing with iconic T-shaped / hammer-head LED lightguide + lower clear reverse
        drawReverseAmberWindow(cCtx, eCtx, w * 0.12, h * 0.66, w * 0.48, h * 0.22, 0.40);
        drawGlowPath(cCtx, eCtx, ctx => {
            // T-top horizontal bar + outer vertical stem + lower hook
            ctx.moveTo(w * 0.14, h * 0.16);
            ctx.lineTo(w * 0.82, h * 0.16);
            ctx.lineTo(w * 0.82, h * 0.86);
            ctx.lineTo(w * 0.66, h * 0.86);
        }, '#ff1434', '#ffa4b2', Math.min(w, h) * 0.12, 16);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.22, h * 0.42);
            ctx.lineTo(w * 0.78, h * 0.42);
        }, '#ff1a3a', '#ff9aa8', Math.min(w, h) * 0.09, 12);

    } else if (id === 'byd_shark_6' || id === 'byd_shark_6_performance') {
        // BYD Shark 6 vertical corner pillar taillights (joining the full-width rear bar)
        drawReverseAmberWindow(cCtx, eCtx, w * 0.14, h * 0.44, w * 0.44, h * 0.16, 0.35);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.12, h * 0.12);
            ctx.lineTo(w * 0.82, h * 0.12);
            ctx.lineTo(w * 0.82, h * 0.88);
            ctx.lineTo(w * 0.16, h * 0.88);
        }, '#ff1434', '#ffa6b4', Math.min(w, h) * 0.12, 18);

    } else if (id === 'ford_ranger_wildtrak' || id === 'ford_ranger_raptor_v6') {
        // Ford Ranger / Raptor: Iconic smoked-ruby double-C / figure-8 vertical LED signature + center clear strip
        drawReverseAmberWindow(cCtx, eCtx, w * 0.14, h * 0.44, w * 0.56, h * 0.12, 0.42);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.16, h * 0.10);
            ctx.lineTo(w * 0.82, h * 0.10);
            ctx.lineTo(w * 0.82, h * 0.40);
            ctx.lineTo(w * 0.20, h * 0.40);
        }, '#ff1434', '#ffa6b4', Math.min(w, h) * 0.12, 18);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.20, h * 0.60);
            ctx.lineTo(w * 0.82, h * 0.60);
            ctx.lineTo(w * 0.82, h * 0.90);
            ctx.lineTo(w * 0.16, h * 0.90);
        }, '#ff1434', '#ffa6b4', Math.min(w, h) * 0.12, 18);

    } else if (id === 'suzuki_jimny_5door') {
        // Suzuki Jimny 5-Door: Bumper-mounted horizontal 3-chamber lamp (inner white reverse, middle amber turn, outer ruby brake/tail!)
        drawReverseAmberWindow(cCtx, eCtx, w * 0.06, h * 0.16, w * 0.26, h * 0.68, 0);
        // Middle amber turn block
        cCtx.fillStyle = '#e58a10';
        roundRect(cCtx, w * 0.35, h * 0.16, w * 0.24, h * 0.68, 8);
        cCtx.fill();
        eCtx.fillStyle = 'rgba(255,155,20,0.45)';
        roundRect(eCtx, w * 0.37, h * 0.20, w * 0.20, h * 0.60, 6);
        eCtx.fill();
        // Outer glowing ruby brake/tail block
        drawGlowPath(cCtx, eCtx, ctx => {
            roundRect(ctx, w * 0.64, h * 0.20, w * 0.28, h * 0.60, 8);
        }, '#ff1430', '#ffa4b2', h * 0.16, 16);

    } else if (id === 'gwm_tank_300_hev') {
        // GWM Tank 300: Vertical rounded-pill smoked housing with twin parallel glowing vertical ruby LED bars!
        drawReverseAmberWindow(cCtx, eCtx, w * 0.20, h * 0.76, w * 0.60, h * 0.13, 0.35);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.34, h * 0.12); ctx.lineTo(w * 0.34, h * 0.70);
            ctx.moveTo(w * 0.66, h * 0.12); ctx.lineTo(w * 0.66, h * 0.70);
        }, '#ff1230', '#ffa2b0', Math.min(w, h) * 0.13, 18);

    } else if (id === 'proton_x50') {
        // Proton X50: Sleek horizontal smoked-ruby wrap-around taillight with dual layered red wing blades + lower clear reverse
        drawReverseAmberWindow(cCtx, eCtx, w * 0.08, h * 0.58, w * 0.44, h * 0.26, 0.35);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.28);
            ctx.lineTo(w * 0.88, h * 0.24);
            ctx.lineTo(w * 0.94, h * 0.52);
            ctx.lineTo(w * 0.56, h * 0.54);
        }, '#ff1434', '#ffa4b2', h * 0.15, 16);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.10, h * 0.48);
            ctx.lineTo(w * 0.48, h * 0.48);
        }, '#ff1838', '#ff9aa8', h * 0.09, 10);

    } else if (id === 'proton_x70') {
        // Proton X70: Bold horizontal boomerang/L-shaped ruby LED taillights with clear lower reverse/turn window
        drawReverseAmberWindow(cCtx, eCtx, w * 0.08, h * 0.54, w * 0.52, h * 0.30, 0.40);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.28);
            ctx.lineTo(w * 0.88, h * 0.22);
            ctx.lineTo(w * 0.92, h * 0.72);
            ctx.lineTo(w * 0.66, h * 0.74);
        }, '#ff1434', '#ffa4b2', h * 0.16, 16);

    } else if (id === 'perodua_ativa_turbo' || id === 'perodua_traz') {
        // Ativa / Traz: Crisp horizontal wrap-around ruby LED taillights with dual glowing red blades + lower clear reverse
        drawReverseAmberWindow(cCtx, eCtx, w * 0.08, h * 0.58, w * 0.48, h * 0.26, 0.38);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.05, h * 0.26);
            ctx.lineTo(w * 0.92, h * 0.26);
            ctx.lineTo(w * 0.92, h * 0.50);
            ctx.lineTo(w * 0.60, h * 0.50);
        }, '#ff1434', '#ffa4b2', h * 0.15, 16);

    } else if (id === 'perodua_myvi_av') {
        // Perodua Myvi 1.5 AV: Iconic two-tier wrap-around ruby L-blade upper + smoked-clear lower reverse/turn band
        drawReverseAmberWindow(cCtx, eCtx, w * 0.06, h * 0.56, w * 0.66, h * 0.28, 0.38);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.30);
            ctx.lineTo(w * 0.88, h * 0.24);
            ctx.lineTo(w * 0.92, h * 0.76);
            ctx.lineTo(w * 0.76, h * 0.78);
        }, '#ff1434', '#ffa4b2', h * 0.16, 16);

    } else if (id === 'perodua_axia_av') {
        // Perodua Axia 1.0 AV: Compact horizontal ruby C-blade + clear inner reverse/turn lens
        drawReverseAmberWindow(cCtx, eCtx, w * 0.08, h * 0.46, w * 0.42, h * 0.34, 0.42);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.10, h * 0.24);
            ctx.lineTo(w * 0.88, h * 0.24);
            ctx.lineTo(w * 0.90, h * 0.76);
            ctx.lineTo(w * 0.56, h * 0.76);
        }, '#ff1434', '#ffa4b2', h * 0.15, 15);

    } else if (id === 'proton_saga_premium') {
        // Proton Saga: Horizontal two-piece sedan taillight with glowing red outer C-element + crisp white inner reverse bar
        drawReverseAmberWindow(cCtx, eCtx, w * 0.06, h * 0.54, w * 0.46, h * 0.28, 0.35);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.06, h * 0.28);
            ctx.lineTo(w * 0.88, h * 0.24);
            ctx.lineTo(w * 0.92, h * 0.74);
            ctx.lineTo(w * 0.58, h * 0.76);
        }, '#ff1434', '#ffa4b2', h * 0.16, 15);

    } else if (id === 'honda_civic_rs') {
        // Honda Civic RS (11th-gen): Iconic smoked J-hook / L-shaped ruby LED taillight wrapping cleanly around the rear corner + clear lower strip!
        drawReverseAmberWindow(cCtx, eCtx, w * 0.06, h * 0.56, w * 0.50, h * 0.26, 0.36);
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(w * 0.05, h * 0.32);
            ctx.lineTo(w * 0.86, h * 0.22);
            ctx.quadraticCurveTo(w * 0.94, h * 0.22, w * 0.92, h * 0.74);
            ctx.lineTo(w * 0.62, h * 0.78);
        }, '#ff1030', '#ffa4b2', h * 0.17, 18);
    }

    drawOuterGasket(cCtx, w, h);
}

/* =====================================================================
   ROUND HALO HEADLAMP OPTICAL PAINTER (Jimny 5-Door & Tank 300 HEV)
   ===================================================================== */
function getRoundLampMaterial(id) {
    const key = `round_${id}`;
    if (LAMP_MAT_CACHE.has(key)) return LAMP_MAT_CACHE.get(key);

    const sz = 256;
    const [cCanvas, cCtx] = makeCanvas(sz, sz);
    const [eCanvas, eCtx] = makeCanvas(sz, sz);
    const cx = sz * 0.5, cy = sz * 0.5, R = sz * 0.46;

    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, sz, sz);
    cCtx.fillStyle = '#090c12';
    cCtx.fillRect(0, 0, sz, sz);

    // Metallic dark-chrome reflector bowl
    const bowl = cCtx.createRadialGradient(cx - R * 0.15, cy - R * 0.15, R * 0.1, cx, cy, R);
    bowl.addColorStop(0, '#364152');
    bowl.addColorStop(0.55, '#171d26');
    bowl.addColorStop(0.88, '#0c1017');
    bowl.addColorStop(1, '#06080c');
    cCtx.fillStyle = bowl;
    cCtx.beginPath();
    cCtx.arc(cx, cy, R, 0, Math.PI * 2);
    cCtx.fill();

    // Central bi-LED projector
    drawProjector(cCtx, eCtx, cx, cy, R * 0.36, false);

    // Crisp outer glowing circular LED halo ring
    drawGlowPath(cCtx, eCtx, ctx => {
        ctx.arc(cx, cy, R * 0.80, 0, Math.PI * 2);
    }, '#e6f7ff', '#ffffff', sz * 0.055, 16);

    if (id === 'gwm_tank_300_hev') {
        // Signature Tank 300 horizontal white LED DRL bar bisecting the round halo!
        drawGlowPath(cCtx, eCtx, ctx => {
            ctx.moveTo(cx - R * 0.82, cy);
            ctx.lineTo(cx + R * 0.96, cy);
        }, '#eaf8ff', '#ffffff', sz * 0.085, 18);
    }

    // Outer chrome ring + dark bezel
    cCtx.strokeStyle = '#9aa7b8';
    cCtx.lineWidth = 6;
    cCtx.beginPath();
    cCtx.arc(cx, cy, R * 0.95, 0, Math.PI * 2);
    cCtx.stroke();

    const mat = new THREE.MeshPhysicalMaterial({
        map: finalizeLampTex(cCanvas),
        emissiveMap: finalizeLampTex(eCanvas),
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 1.75,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.6
    });
    LAMP_MAT_CACHE.set(key, mat);
    return mat;
}

export function getOemLampMaterial(id, isRear, fullWidth = false) {
    const key = `${id}_${isRear ? 'R' : 'F'}_${fullWidth ? 'FW' : 'C'}`;
    if (LAMP_MAT_CACHE.has(key)) return LAMP_MAT_CACHE.get(key);

    const isVert = !fullWidth && (
        (isRear && (id.includes('hilux') || id.includes('dmax') || id.includes('triton') ||
            id.includes('shark') || id.includes('ranger') || id === 'gwm_tank_300_hev')) ||
        (!isRear && (id.includes('ranger') || id.includes('shark') || id === 'mitsubishi_triton_athlete'))
    );

    const w = fullWidth ? 1024 : (isVert ? 256 : 512);
    const h = fullWidth ? 192 : (isVert ? 512 : 256);

    const [cCanvas, cCtx] = makeCanvas(w, h);
    const [eCanvas, eCtx] = makeCanvas(w, h);

    if (isRear) {
        paintRearLamp(id, cCtx, eCtx, w, h, fullWidth);
    } else {
        paintFrontLamp(id, cCtx, eCtx, w, h);
    }

    const mat = new THREE.MeshPhysicalMaterial({
        map: finalizeLampTex(cCanvas),
        emissiveMap: finalizeLampTex(eCanvas),
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: isRear ? 1.65 : 1.75,
        roughness: 0.05,
        metalness: 0.10,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.7
    });
    LAMP_MAT_CACHE.set(key, mat);
    return mat;
}

/* =====================================================================
   CONFORMAL WRAP-AROUND 3D POLYCARBONATE LAMP SHELL BUILDER
   Hugs zNoseAt(x) / zTailAt(x) flush & wraps smoothly around the corner
   fender so ZERO flat slabs stick out past the bodywork!
   ===================================================================== */
export function createConformalLampGeo({
    xInner,
    xOuter,
    yInnerBot,
    yInnerTop,
    yOuterBot,
    yOuterTop,
    zSurfaceAt,
    isRear = false,
    zProud = 0.006,
    cornerWrapZ = 0.048,
    returnDepth = 0,
    segU = 14,
    segV = 5
}) {
    const dir = isRear ? -1 : 1;
    const safeSegU = Math.max(1, Math.floor(segU));
    const safeSegV = Math.max(1, Math.floor(segV));
    const cols = safeSegU + 1;
    const rows = safeSegV + 1;
    const positions = [];
    const uvs = [];
    const indices = [];

    // Mirror X sign cleanly: if xOuter < xInner (negative X side), swap triangle winding so normals face outward!
    const flipWinding = (xOuter < xInner) !== isRear;

    for (let iv = 0; iv < rows; iv++) {
        const v = iv / safeSegV; // 0 = bottom, 1 = top
        for (let iu = 0; iu < cols; iu++) {
            const u = iu / safeSegU; // 0 = inner (grille/center), 1 = outer (fender wrap)
            const x = xInner + (xOuter - xInner) * u;
            const yBot = yInnerBot + (yOuterBot - yInnerBot) * u;
            const yTop = yInnerTop + (yOuterTop - yInnerTop) * u;
            const y = yBot + (yTop - yBot) * v;

            // Smooth corner wrap-back on the outer 38% of the lamp + subtle flush lens dome
            const wrapFrac = Math.max(0, (u - 0.62) / 0.38);
            const wrapBack = cornerWrapZ * wrapFrac * wrapFrac;
            const dome = Math.sin(v * Math.PI) * 0.004 + Math.sin(u * Math.PI) * 0.003;

            const z = zSurfaceAt(x) + dir * (zProud + dome - wrapBack);
            positions.push(
                Number.isFinite(x) ? x : 0,
                Number.isFinite(y) ? y : 0,
                Number.isFinite(z) ? z : 0
            );
            uvs.push(u, v);
        }
    }

    for (let iv = 0; iv < safeSegV; iv++) {
        for (let iu = 0; iu < safeSegU; iu++) {
            const a = iv * cols + iu;
            const b = a + 1;
            const c = a + cols;
            const d = c + 1;
            if (flipWinding) {
                indices.push(a, c, b, b, c, d);
            } else {
                indices.push(a, b, c, b, d, c);
            }
        }
    }

    // Molded side-edge return skirts extruding inward into the body so lamps never float like stickers
    if (returnDepth > 0) {
        const perim = [];
        for (let iu = 0; iu < safeSegU; iu++) perim.push([iu, iu + 1]);
        for (let iv = 0; iv < safeSegV; iv++) perim.push([iv * cols + safeSegU, (iv + 1) * cols + safeSegU]);
        for (let iu = safeSegU; iu > 0; iu--) perim.push([safeSegV * cols + iu, safeSegV * cols + iu - 1]);
        for (let iv = safeSegV; iv > 0; iv--) perim.push([iv * cols, (iv - 1) * cols]);

        for (let e = 0; e < perim.length; e++) {
            const [i0, i1] = perim[e];
            const p0x = positions[i0 * 3], p0y = positions[i0 * 3 + 1], p0z = positions[i0 * 3 + 2];
            const p1x = positions[i1 * 3], p1y = positions[i1 * 3 + 1], p1z = positions[i1 * 3 + 2];
            const u0 = uvs[i0 * 2], v0 = uvs[i0 * 2 + 1];
            const u1 = uvs[i1 * 2], v1 = uvs[i1 * 2 + 1];

            const base = positions.length / 3;
            positions.push(
                p0x, p0y, p0z,
                p1x, p1y, p1z,
                p0x, p0y, p0z - dir * returnDepth,
                p1x, p1y, p1z - dir * returnDepth
            );
            uvs.push(u0, v0, u1, v1, u0, v0, u1, v1);

            if (flipWinding) {
                indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
            } else {
                indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
            }
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

/**
 * Mount a conformal OEM headlight or taillight (with subtle recessed dark bezel
 * and molded side-edge return skirts) onto chassisGroup and register it in
 * headlights[] / brakeLights[].
 */
export function addOemConformalLamp(chassisGroup, {
    id,
    isRear = false,
    fullWidth = false,
    xInner,
    xOuter,
    yInnerBot,
    yInnerTop,
    yOuterBot,
    yOuterTop,
    zSurfaceAt,
    zProud = 0.006,
    cornerWrapZ = 0.048,
    returnDepth = 0.018,
    bezelMat,
    registry
}) {
    // Tight dark housing bezel inset behind the lens with molded return skirts into the body
    const padX = Math.sign(xOuter - xInner || 1) * 0.006;
    const bezelGeo = createConformalLampGeo({
        xInner: xInner - padX,
        xOuter: xOuter + padX,
        yInnerBot: yInnerBot - 0.005,
        yInnerTop: yInnerTop + 0.005,
        yOuterBot: yOuterBot - 0.005,
        yOuterTop: yOuterTop + 0.005,
        zSurfaceAt,
        isRear,
        zProud: zProud - 0.003,
        cornerWrapZ: cornerWrapZ + 0.004,
        returnDepth,
        segU: fullWidth ? 24 : 14,
        segV: 5
    });
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.receiveShadow = false;
    chassisGroup.add(bezelMesh);

    const lensGeo = createConformalLampGeo({
        xInner,
        xOuter,
        yInnerBot,
        yInnerTop,
        yOuterBot,
        yOuterTop,
        zSurfaceAt,
        isRear,
        zProud,
        cornerWrapZ,
        returnDepth: 0.007,
        segU: fullWidth ? 24 : 14,
        segV: 5
    });
    const lensMat = getOemLampMaterial(id, isRear, fullWidth);
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensMesh.receiveShadow = false;
    chassisGroup.add(lensMesh);
    if (registry) registry.push(lensMesh);
    return lensMesh;
}

/**
 * Mount a high-detail OEM circular headlamp (Suzuki Jimny 5-Door & GWM Tank 300 HEV)
 */
export function addOemRoundHeadlamp(chassisGroup, {
    id,
    hx,
    hy,
    hz,
    radius = 0.095,
    bezelMat,
    chromeMat,
    registry
}) {
    // Recessed dark housing collar embedded cleanly into front fascia/grille
    const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.014, radius + 0.016, 0.028, 24),
        bezelMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(hx, hy, hz - 0.008);
    chassisGroup.add(collar);

    // Chrome trim ring
    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius + 0.002, 0.006, 8, 28),
        chromeMat
    );
    ring.position.set(hx, hy, hz + 0.005);
    chassisGroup.add(ring);

    // High-res optical lens disc facing +Z
    const disc = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 28),
        getRoundLampMaterial(id)
    );
    disc.position.set(hx, hy, hz + 0.0065);
    // Mirror horizontal bar outward on negative-X side for Tank 300
    if (hx < 0) disc.scale.x = -1;
    chassisGroup.add(disc);
    if (registry) registry.push(disc);
    return disc;
}
