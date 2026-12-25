import { srgb } from '../data/catalog.js';

/* =====================================================================
   3. HIGH-RESOLUTION (1024x1024 / 512x512) VIVID sRGB SURFACE & SIGNAGE TEXTURES
   ===================================================================== */
let _maxAniso = 4;

export function setMaxTextureAnisotropy(maxAniso) {
    const n = Number(maxAniso);
    if (Number.isFinite(n) && n >= 1) {
        _maxAniso = Math.floor(n);
    }
}

export function finalizeTex(canvas, repeat = true, aniso = 16) {
    if (typeof THREE === 'undefined') return null;
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    if (repeat) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
    }
    tex.anisotropy = Math.max(1, Math.min(aniso, _maxAniso));
    return tex;
}

function writePixelBlock(data, size, x, y, sz, r, g, b) {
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

export function createPotholeAsphaltTexture() {
    const S = 1024;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    // Deep rich weathered Malaysian evening tarmac
    ctx.fillStyle = '#252b34';
    ctx.fillRect(0, 0, S, S);

    // Multi-scale crisp mineral aggregate speckles (direct ImageData writes for fast mobile boot)
    const imgData = ctx.getImageData(0, 0, S, S);
    const data = imgData.data;
    for (let i = 0; i < 65000; i++) {
        const v = 24 + ((Math.random() * 44) | 0);
        const warm = Math.random() > 0.7 ? 6 : 0;
        const sz = Math.random() > 0.85 ? 2 : 1;
        const x = (Math.random() * S) | 0;
        const y = (Math.random() * S) | 0;
        writePixelBlock(data, S, x, y, sz, v + warm, v + 2, v + 6);
    }
    ctx.putImageData(imgData, 0, 0);

    // Subtle worn tire wheel lanes (darker polished sheen)
    [260, 764].forEach(wx => {
        const g = ctx.createLinearGradient(wx - 110, 0, wx + 110, 0);
        g.addColorStop(0, 'rgba(12, 16, 24, 0)');
        g.addColorStop(0.5, 'rgba(12, 16, 24, 0.34)');
        g.addColorStop(1, 'rgba(12, 16, 24, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(wx - 110, 0, 220, S);
    });

    // Tar repair patches
    for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'rgba(16, 19, 25, 0.45)';
        ctx.beginPath();
        ctx.ellipse(Math.random() * S, Math.random() * S, 35 + Math.random() * 75, 22 + Math.random() * 55, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
    }

    // Fine spiderweb road cracks
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
        let x = Math.random() * S;
        let y = Math.random() * S;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 6; s++) {
            x += (Math.random() - 0.5) * 76;
            y += (Math.random() - 0.5) * 76;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    // Vivid reflective Malaysian white edge lines & glowing amber-yellow dashed center line
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.fillRect(28, 0, 18, S);
    ctx.fillRect(S - 46, 0, 18, S);

    ctx.fillStyle = '#facc15';
    for (let y = 32; y < S; y += 256) {
        ctx.fillRect(S / 2 - 10, y, 20, 140);
    }

    return finalizeTex(c, true, 16);
}

export function createDirtTexture() {
    const S = 1024;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    // Vivid saturated Borneo laterite red-terracotta soil
    ctx.fillStyle = '#9a3f15';
    ctx.fillRect(0, 0, S, S);

    // Multi-scale rich laterite clods & pebbles (direct ImageData writes)
    const imgData = ctx.getImageData(0, 0, S, S);
    const data = imgData.data;
    for (let i = 0; i < 65000; i++) {
        const r = 122 + ((Math.random() * 72) | 0);
        const g = 46 + ((Math.random() * 38) | 0);
        const b = 14 + ((Math.random() * 20) | 0);
        const sz = Math.random() > 0.82 ? 3 : 2;
        const x = (Math.random() * S) | 0;
        const y = (Math.random() * S) | 0;
        writePixelBlock(data, S, x, y, sz, r, g, b);
    }
    ctx.putImageData(imgData, 0, 0);

    // Deep muddy 4x4 tire ruts
    [210, 380, 644, 814].forEach(rx => {
        const g = ctx.createLinearGradient(rx - 54, 0, rx + 54, 0);
        g.addColorStop(0, 'rgba(54, 18, 6, 0)');
        g.addColorStop(0.5, 'rgba(54, 18, 6, 0.56)');
        g.addColorStop(1, 'rgba(54, 18, 6, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx - 54, 0, 108, S);
    });

    // Vivid tropical grassy shoulder edges
    const edgeL = ctx.createLinearGradient(0, 0, 84, 0);
    edgeL.addColorStop(0, '#15803d');
    edgeL.addColorStop(1, 'rgba(21,128,61,0)');
    ctx.fillStyle = edgeL;
    ctx.fillRect(0, 0, 84, S);

    const edgeR = ctx.createLinearGradient(S - 84, 0, S, 0);
    edgeR.addColorStop(0, 'rgba(21,128,61,0)');
    edgeR.addColorStop(1, '#15803d');
    ctx.fillStyle = edgeR;
    ctx.fillRect(S - 84, 0, 84, S);

    return finalizeTex(c, true, 16);
}

export function createGravelTexture() {
    const S = 1024;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    // Warm highland crushed stone gravel
    ctx.fillStyle = '#8d7f6e';
    ctx.fillRect(0, 0, S, S);

    const imgData = ctx.getImageData(0, 0, S, S);
    const data = imgData.data;
    for (let i = 0; i < 72000; i++) {
        const v = 90 + ((Math.random() * 112) | 0);
        const sz = 1 + ((Math.random() * 3) | 0);
        const x = (Math.random() * S) | 0;
        const y = (Math.random() * S) | 0;
        writePixelBlock(data, S, x, y, sz, v, v - 7, v - 16);
    }
    ctx.putImageData(imgData, 0, 0);

    // Swept gravel wheel tracks
    [260, 764].forEach(gx => {
        const grad = ctx.createLinearGradient(gx - 84, 0, gx + 84, 0);
        grad.addColorStop(0, 'rgba(66, 56, 46, 0)');
        grad.addColorStop(0.5, 'rgba(66, 56, 46, 0.42)');
        grad.addColorStop(1, 'rgba(66, 56, 46, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx - 84, 0, 168, S);
    });

    return finalizeTex(c, true, 16);
}

export function V4_OFFROAD_createRoughGravelTexture() {
    const S = 1024;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    // Dark warm shale-earth sub-base for super-rough gravel
    ctx.fillStyle = '#5a4a3a';
    ctx.fillRect(0, 0, S, S);

    const imgData = ctx.getImageData(0, 0, S, S);
    const data = imgData.data;
    for (let i = 0; i < 68000; i++) {
        const base = 52 + ((Math.random() * 88) | 0);
        const warm = Math.random() > 0.5 ? 14 : -4;
        const sz = 2 + ((Math.random() * 4) | 0);
        const x = (Math.random() * S) | 0;
        const y = (Math.random() * S) | 0;
        writePixelBlock(data, S, x, y, sz, Math.min(255, base + warm), Math.max(0, base - 4), Math.max(0, base - 16));
    }
    ctx.putImageData(imgData, 0, 0);

    // Coarse angular cobbles & crushed limestone/slate chunks for unmistakable visual roughness
    const cobbleColors = ['#6b7280', '#9ca3af', '#a16207', '#78350f', '#cbd5e1', '#3f3f46'];
    for (let i = 0; i < 1900; i++) {
        const x = Math.random() * S;
        const y = Math.random() * S;
        const rx = 5 + Math.random() * 11;
        const ry = 3 + Math.random() * 8;
        ctx.fillStyle = cobbleColors[i % cobbleColors.length];
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
    }

    // Deep rutted wheel tracks + amber-ochre edge wash
    [250, 774].forEach(gx => {
        const grad = ctx.createLinearGradient(gx - 95, 0, gx + 95, 0);
        grad.addColorStop(0, 'rgba(38, 28, 18, 0)');
        grad.addColorStop(0.5, 'rgba(38, 28, 18, 0.58)');
        grad.addColorStop(1, 'rgba(38, 28, 18, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx - 95, 0, 190, S);
    });

    return finalizeTex(c, true, 16);
}

export function createRiverWaterTexture() {
    const S = 1024;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    // Vivid tropical emerald-turquoise Borneo river water with dusk specular ripples
    const grad = ctx.createLinearGradient(0, 0, S, 0);
    grad.addColorStop(0, '#0369a1');
    grad.addColorStop(0.5, '#06b6d4');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // Crisp layered ripples & white rapids foam
    for (let i = 0; i < 420; i++) {
        const x = Math.random() * S;
        const y = Math.random() * S;
        const w = 45 + Math.random() * 140;
        const h = 2 + Math.random() * 5;
        ctx.fillStyle = Math.random() > 0.25
            ? `rgba(224, 247, 250, ${0.14 + Math.random() * 0.34})`
            : `rgba(251, 191, 36, ${0.10 + Math.random() * 0.20})`; // Golden sunset reflection glint!
        ctx.fillRect(x, y, w, h);
    }

    return finalizeTex(c, true, 16);
}

export function createRiverBedTexture() {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d3b38';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 2200; i++) {
        const v = 42 + Math.floor(Math.random() * 88);
        ctx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 2})`;
        ctx.beginPath();
        ctx.ellipse(Math.random() * S, Math.random() * S, 3 + Math.random() * 7, 2 + Math.random() * 5, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
    }
    return finalizeTex(c, true, 8);
}

export function createGrassTexture() {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, S, S);
    const imgData = ctx.getImageData(0, 0, S, S);
    const data = imgData.data;
    for (let i = 0; i < 24000; i++) {
        const g = 98 + ((Math.random() * 78) | 0);
        const r = 14 + ((Math.random() * 44) | 0);
        const b = 22 + ((Math.random() * 30) | 0);
        const h = 4 + ((Math.random() * 4) | 0);
        const x = (Math.random() * S) | 0;
        const y = (Math.random() * S) | 0;
        for (let dy = 0; dy < h; dy++) {
            const py = y + dy;
            if (py >= S) break;
            const rowOff = py * S;
            for (let dx = 0; dx < 2; dx++) {
                const px = x + dx;
                if (px >= S) break;
                const idx = (rowOff + px) * 4;
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
                data[idx + 3] = 255;
            }
        }
    }
    ctx.putImageData(imgData, 0, 0);
    return finalizeTex(c, true, 8);
}

export function createBarkTexture() {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4a2c18';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 300; i++) {
        const x = Math.random() * S;
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(32, 16, 8, 0.55)' : 'rgba(104, 64, 36, 0.42)';
        ctx.fillRect(x, 0, 2 + Math.random() * 6, S);
    }
    for (let i = 0; i < 4000; i++) {
        ctx.fillStyle = Math.random() > 0.7 ? 'rgba(22, 128, 61, 0.25)' : 'rgba(24, 12, 6, 0.35)';
        ctx.fillRect(Math.random() * S, Math.random() * S, 3, 8);
    }
    return finalizeTex(c, true, 8);
}

export function createRockTexture() {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, S, S);
    const imgData = ctx.getImageData(0, 0, S, S);
    const data = imgData.data;
    for (let i = 0; i < 18000; i++) {
        const v = 50 + ((Math.random() * 75) | 0);
        const x = (Math.random() * S) | 0;
        const y = (Math.random() * S) | 0;
        writePixelBlock(data, S, x, y, 3, v, v + 4, v + 9);
    }
    ctx.putImageData(imgData, 0, 0);
    // Tropical rainforest moss patches on boulders
    for (let i = 0; i < 45; i++) {
        ctx.fillStyle = `rgba(21, 128, 61, ${0.22 + Math.random() * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(Math.random() * S, Math.random() * S, 18 + Math.random() * 44, 12 + Math.random() * 28, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
    }
    return finalizeTex(c, true, 8);
}

export function createChevronBarrierTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#f8fafc';
    for (let x = -128; x < 640; x += 96) {
        ctx.beginPath();
        ctx.moveTo(x, 128); ctx.lineTo(x + 48, 0); ctx.lineTo(x + 92, 0); ctx.lineTo(x + 44, 128);
        ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, 512, 128);
    return finalizeTex(c, true, 8);
}

export function createCheckerTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    const sz = 32;
    for (let y = 0; y < 128; y += sz) {
        for (let x = 0; x < 512; x += sz) {
            ctx.fillStyle = ((x / sz + y / sz) % 2 === 0) ? '#ffffff' : '#0f172a';
            ctx.fillRect(x, y, sz, sz);
        }
    }
    return finalizeTex(c, true, 16);
}

export function createMathSignTexture(labelText, bgHex = '#0a0f24', borderHex = '#fbbf24') {
    const S = 512;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#131d3b');
    grad.addColorStop(1, bgHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // Neon double glowing frame
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 28;
    ctx.strokeRect(18, 18, S - 36, S - 36);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, S - 84, S - 84);

    // Crisp ultra-legible glowing answer text (auto-scaled & 2-line wrapped for text packs)
    const text = String(labelText ?? '').trim();
    const maxW = S - 116; // Safe margin inside the inner neon frame (396px)
    let lines = [text];
    let fontSize = 240;

    if (text.length <= 3) {
        fontSize = 240;
        ctx.font = `900 ${fontSize}px Orbitron, sans-serif`;
        const w = ctx.measureText(text).width;
        if (w > maxW) {
            fontSize = Math.max(120, Math.floor(fontSize * (maxW / w)));
        }
    } else if (text.length <= 8) {
        const sizeByLen = { 4: 160, 5: 146, 6: 132, 7: 120, 8: 110 };
        fontSize = sizeByLen[text.length] || 110;
        ctx.font = `900 ${fontSize}px Orbitron, sans-serif`;
        const w = ctx.measureText(text).width;
        if (w > maxW) {
            fontSize = Math.max(76, Math.floor(fontSize * (maxW / w)));
        }
    } else {
        // Longer words/phrases: split cleanly onto 2 balanced lines when spaces exist
        const words = text.split(/\s+/).filter(Boolean);
        if (words.length >= 2) {
            let bestIdx = 1;
            let bestScore = Infinity;
            for (let i = 1; i < words.length; i++) {
                const l1 = words.slice(0, i).join(' ');
                const l2 = words.slice(i).join(' ');
                const score = Math.max(l1.length, l2.length);
                if (score < bestScore) {
                    bestScore = score;
                    bestIdx = i;
                }
            }
            lines = [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
            fontSize = 100;
        } else {
            fontSize = 96;
        }

        while (fontSize > 34) {
            ctx.font = `900 ${fontSize}px Orbitron, sans-serif`;
            let widest = 0;
            for (let i = 0; i < lines.length; i++) {
                const lw = ctx.measureText(lines[i]).width;
                if (lw > widest) widest = lw;
            }
            if (widest <= maxW) break;
            fontSize -= 4;
        }
    }

    ctx.shadowColor = borderHex;
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${fontSize}px Orbitron, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (lines.length === 1) {
        ctx.fillText(lines[0], S / 2, S / 2 + 10);
    } else {
        const lineStep = fontSize * 1.18;
        ctx.fillText(lines[0], S / 2, S / 2 - lineStep * 0.5 + 4);
        ctx.fillText(lines[1], S / 2, S / 2 + lineStep * 0.5 + 4);
    }

    return finalizeTex(c, false, 16);
}

export function createBannerTexture(label, subLabel) {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 384;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 2048, 0);
    grad.addColorStop(0, '#0f1029');
    grad.addColorStop(0.22, '#ea580c');
    grad.addColorStop(0.50, '#f97316');
    grad.addColorStop(0.78, '#ea580c');
    grad.addColorStop(1, '#0f1029');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 384);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 2020, 356);

    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 168px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 1024, 170);

    ctx.fillStyle = '#fef08a';
    ctx.font = '700 64px Rajdhani, sans-serif';
    ctx.fillText(subLabel, 1024, 294);

    return finalizeTex(c, false, 16);
}

export function createBadgeTexture(text, bgColor = '#111827', textColor = '#ffffff') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = textColor;
    ctx.font = '900 80px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68);
    return finalizeTex(c, false, 8);
}

export function createEmblemTexture(brand) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);
    ctx.scale(2, 2);

    if (brand === 'toyota') {
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.ellipse(128, 64, 72, 46, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.ellipse(128, 64, 24, 42, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(128, 46, 52, 18, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (brand === 'isuzu') {
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 58px Orbitron, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ISUZU', 128, 66);
    } else if (brand === 'mitsubishi') {
        ctx.fillStyle = '#f8fafc';
        const drawDiamond = (cx, cy, rot) => {
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(0, -34); ctx.lineTo(18, 0); ctx.lineTo(0, 34); ctx.lineTo(-18, 0);
            ctx.closePath(); ctx.fill(); ctx.restore();
        };
        drawDiamond(128, 38, 0);
        drawDiamond(104, 82, -Math.PI / 3);
        drawDiamond(152, 82, Math.PI / 3);
    } else if (brand === 'byd') {
        ctx.fillStyle = '#f1f5f9';
        ctx.font = '900 72px Orbitron, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('BYD', 128, 68);
    } else if (brand === 'ford') {
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath(); ctx.ellipse(128, 64, 84, 44, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 8; ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 44px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Ford', 128, 66);
    } else if (brand === 'proton') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(128, 64, 48, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 9; ctx.stroke();
        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.moveTo(106, 82); ctx.lineTo(116, 46); ctx.lineTo(132, 38);
        ctx.lineTo(154, 52); ctx.lineTo(146, 82); ctx.closePath(); ctx.fill();
    } else if (brand === 'perodua') {
        ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.ellipse(128, 64, 68, 42, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.moveTo(86, 68); ctx.quadraticCurveTo(128, 28, 170, 56);
        ctx.lineTo(158, 76); ctx.quadraticCurveTo(128, 52, 98, 82);
        ctx.closePath(); ctx.fill();
    }

    return finalizeTex(c, false, 8);
}

export function createPlateTexture(plateText) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 68px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, 256, 68);
    return finalizeTex(c, false, 8);
}

export function createTritonSideDecalTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1d222b';
    ctx.fillRect(0, 0, 512, 256);
    // Iconic Mitsubishi Triton Athlete diagonal vivid orange graphic on Jet Black Mica!
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(40, 256);
    ctx.lineTo(270, 76);
    ctx.lineTo(512, 36);
    ctx.lineTo(512, 156);
    ctx.lineTo(280, 256);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1d222b';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(190, 236); ctx.lineTo(480, 84);
    ctx.moveTo(300, 232); ctx.lineTo(504, 124);
    ctx.stroke();
    return finalizeTex(c, false, 8);
}

export function createFuelBottleMesh() {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({
        color: srgb(0xef4444),
        emissive: srgb(0x991b1b),
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.2
    });
    const yellowMat = new THREE.MeshStandardMaterial({
        color: srgb(0xfacc15),
        emissive: srgb(0xca8a04),
        emissiveIntensity: 0.55,
        roughness: 0.3
    });
    const labelMat = new THREE.MeshBasicMaterial({ map: createBadgeTexture('FUEL', '#facc15', '#111827') });

    // Classic Jerrycan / Fuel Bottle body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.58), redMat);
    body.castShadow = true;
    g.add(body);

    // Top carrying handle & angled nozzle spout
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.20, 0.22), redMat);
    handle.position.set(-0.1, 0.84, 0);
    g.add(handle);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 8), yellowMat);
    nozzle.position.set(0.36, 0.88, 0);
    nozzle.rotation.z = -0.35;
    g.add(nozzle);

    // High-visibility "FUEL" front & back label plates
    const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.36), labelMat);
    plateF.position.set(0, 0.05, 0.30);
    const plateB = plateF.clone();
    plateB.position.z = -0.30;
    plateB.rotation.y = Math.PI;
    g.add(plateF, plateB);

    // Subtle glowing halo ring beneath the floating fuel bottle
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.12, 18),
        new THREE.MeshBasicMaterial({ color: srgb(0xfacc15), side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.95;
    g.add(ring);

    return g;
}

export function createRepairGearMesh() {
    const g = new THREE.Group();
    const emeraldMat = new THREE.MeshStandardMaterial({
        color: srgb(0x22c55e),
        emissive: srgb(0x16a34a),
        emissiveIntensity: 0.82,
        roughness: 0.22,
        metalness: 0.55
    });
    const hubMat = new THREE.MeshStandardMaterial({
        color: srgb(0x86efac),
        emissive: srgb(0x22c55e),
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.68
    });
    const boreMat = new THREE.MeshStandardMaterial({
        color: srgb(0x064e3b),
        emissive: srgb(0x10b981),
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.72
    });

    // 9-tooth bevelled cogwheel rim (hub + spokes + rim + 9 bevelled teeth)
    const teeth = 9;
    const step = (Math.PI * 2) / teeth;
    const rRoot = 0.64;
    const rTip = 0.88;
    const rHole = 0.39;

    const gearShape = new THREE.Shape();
    for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const a1 = a0 - step * 0.25;
        const a2 = a0 - step * 0.14;
        const a3 = a0 + step * 0.14;
        const a4 = a0 + step * 0.25;
        if (i === 0) {
            gearShape.moveTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
        } else {
            gearShape.lineTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
        }
        gearShape.lineTo(Math.cos(a2) * rTip, Math.sin(a2) * rTip);
        gearShape.lineTo(Math.cos(a3) * rTip, Math.sin(a3) * rTip);
        gearShape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
    }
    gearShape.closePath();

    const holePath = new THREE.Path();
    holePath.absarc(0, 0, rHole, 0, Math.PI * 2, true);
    gearShape.holes.push(holePath);

    const rimGeo = new THREE.ExtrudeGeometry(gearShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.035,
        bevelSegments: 2,
        curveSegments: 20
    });
    rimGeo.center();

    const gearPivot = new THREE.Group();
    gearPivot.position.y = 0.06;

    const rimMesh = new THREE.Mesh(rimGeo, emeraldMat);
    rimMesh.castShadow = true;
    gearPivot.add(rimMesh);

    // Crossed spokes connecting hub to outer rim
    const spokeGeo = new THREE.BoxGeometry(0.84, 0.11, 0.15);
    const spokeA = new THREE.Mesh(spokeGeo, emeraldMat);
    const spokeB = new THREE.Mesh(spokeGeo, emeraldMat);
    spokeB.rotation.z = Math.PI / 2;
    gearPivot.add(spokeA, spokeB);

    // Central machined hub & inner axle bore
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.30, 16), hubMat);
    hub.rotation.x = Math.PI / 2;
    hub.castShadow = true;
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 14), boreMat);
    bore.rotation.x = Math.PI / 2;
    gearPivot.add(hub, bore);

    g.add(gearPivot);

    // Glowing emerald halo ring underneath matching createFuelBottleMesh()
    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.12, 18),
        new THREE.MeshBasicMaterial({ color: srgb(0x22c55e), side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.95;
    g.add(ring);

    return g;
}

/* =====================================================================
   EDGE BLEND TEXTURES (FEATHERED TRACK-EDGE SEAM & OUTER SKIRT ALPHA)
   ===================================================================== */
export function EDGE_BLEND_createVergeSeamTexture(stageId = 'borneo_classic') {
    const W = 256;
    const H = 512;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;

    let baseR = 76, baseG = 92, baseB = 42;
    if (stageId === 'kundasang_hillclimb') {
        baseR = 92; baseG = 96; baseB = 78;
    } else if (stageId === 'tongod_mud_trail') {
        baseR = 114; baseG = 58; baseB = 26;
    }

    for (let y = 0; y < H; y++) {
        const ny = (y / H) * Math.PI * 2;
        for (let x = 0; x < W; x++) {
            const u = x / (W - 1);
            const wobble = 0.05 * Math.sin(ny * 3 + u * 6.0) + 0.03 * Math.cos(ny * 7 - u * 10.0);
            const uShifted = Math.max(0, Math.min(1, u + wobble));

            let alpha = 0;
            if (uShifted < 0.24) {
                const t = uShifted / 0.24;
                alpha = t * t * (3 - 2 * t);
            } else {
                const t = (uShifted - 0.24) / 0.76;
                alpha = 1 - (t * t * (3 - 2 * t));
            }
            const speckle = (Math.random() - 0.5) * 24;
            const mossMix = uShifted > 0.36 ? Math.min(1, (uShifted - 0.36) / 0.45) : 0;
            const r = Math.max(0, Math.min(255, Math.round(baseR * (1 - mossMix * 0.55) + 28 * mossMix + speckle)));
            const g = Math.max(0, Math.min(255, Math.round(baseG * (1 - mossMix * 0.20) + 116 * mossMix + speckle)));
            const b = Math.max(0, Math.min(255, Math.round(baseB * (1 - mossMix * 0.30) + 46 * mossMix + speckle * 0.7)));

            const idx = (y * W + x) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = Math.max(0, Math.min(255, Math.round(alpha * 222)));
        }
    }
    ctx.putImageData(imgData, 0, 0);

    const tex = finalizeTex(c, true, 8);
    if (tex) {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
}

export function EDGE_BLEND_createOuterFeatherAlphaTexture() {
    const W = 256;
    const H = 256;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;

    for (let y = 0; y < H; y++) {
        const ny = (y / H) * Math.PI * 2;
        for (let x = 0; x < W; x++) {
            const u = x / (W - 1);
            const env = Math.sin(u * Math.PI);
            const wisp = (0.045 * Math.sin(ny * 4 + u * 8.0) + 0.025 * Math.cos(ny * 9)) * env;
            const t = Math.max(0, Math.min(1, (u + wisp - 0.06) / 0.90));
            const fade = 1.0 - (t * t * (3 - 2 * t));
            const lum = Math.max(0, Math.min(255, Math.round(fade * 255)));
            const idx = (y * W + x) * 4;
            data[idx] = lum;
            data[idx + 1] = lum;
            data[idx + 2] = lum;
            data[idx + 3] = 255;
        }
    }
    ctx.putImageData(imgData, 0, 0);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
}

