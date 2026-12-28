import { HALF_ROAD, VEHICLE_CATALOG, srgb } from '../data/catalog.js';
import { SABAH_STAGES } from '../data/stages.js';
import { createMalaysianVehicleMesh } from '../models/vehicles.js';

export const GHOST_SAMPLE_INTERVAL_S = 0.15;
export const GHOST_MAX_SAMPLES = 3600;
export const GHOST_MAX_PB_SLOTS = 12;
export const GHOST_PB_STORAGE_KEY = 'borneotrek_ghost_pb_v3';
export const GHOST_IMPORT_STORAGE_KEY = 'borneotrek_ghost_import_v3';
export const GHOST_MODE_STORAGE_KEY = 'borneotrek_ghost_mode_v3';

export function GHOST_makeSlotKey(stageId, laps) {
    const cleanStage = (typeof stageId === 'string' && stageId.trim()) ? stageId.trim() : 'borneo_classic';
    const cleanLaps = Math.max(1, Math.min(20, Math.round(Number(laps) || 3)));
    return `${cleanStage}__${cleanLaps}L`;
}

export function GHOST_quantizeSample(raw) {
    const t = Number(raw && raw.t);
    const s = Number(raw && raw.s);
    const lat = Number(raw && raw.lat);
    const yaw = Number(raw && raw.yaw);
    return {
        t: Math.round((Number.isFinite(t) ? Math.max(0, t) : 0) * 1000) / 1000,
        s: Math.round((Number.isFinite(s) ? s : 0) * 10) / 10,
        lat: Math.round(Math.max(-(HALF_ROAD + 6), Math.min(HALF_ROAD + 6), Number.isFinite(lat) ? lat : 0)) * 100 / 100,
        yaw: Math.round(Math.max(-1.5, Math.min(1.5, Number.isFinite(yaw) ? yaw : 0)) * 1000) / 1000
    };
}

function GHOST_sanitizeTag(raw, fallback = 'TEACHER') {
    const cleaned = String(raw || '')
        .toUpperCase()
        .replace(/[^A-Z0-9 _-]/g, '')
        .trim()
        .slice(0, 20);
    return cleaned || fallback;
}

function GHOST_resolveValidStageId(rawStage) {
    const candidate = typeof rawStage === 'string' ? rawStage.trim() : '';
    if (Array.isArray(SABAH_STAGES) && SABAH_STAGES.some(st => st.id === candidate)) {
        return candidate;
    }
    return null;
}

function GHOST_resolveCatalogCarId(rawCarId) {
    const candidate = typeof rawCarId === 'string' ? rawCarId.trim() : '';
    const found = VEHICLE_CATALOG.find(v => v.id === candidate);
    return found ? found.id : (VEHICLE_CATALOG[0] ? VEHICLE_CATALOG[0].id : 'toyota_hilux_rogue');
}

function GHOST_normalizeSamplesList(rawSamples) {
    if (!Array.isArray(rawSamples) || rawSamples.length < 2) return null;
    const out = [];
    for (let i = 0; i < rawSamples.length; i++) {
        const item = rawSamples[i];
        let t, s, lat, yaw;
        if (Array.isArray(item) && item.length >= 4) {
            t = Number(item[0]);
            s = Number(item[1]);
            lat = Number(item[2]);
            yaw = Number(item[3]);
        } else if (item && typeof item === 'object') {
            t = Number(item.t);
            s = Number(item.s);
            lat = Number(item.lat !== undefined ? item.lat : item.lateral);
            yaw = Number(item.yaw !== undefined ? item.yaw : item.steerInput);
        } else {
            continue;
        }
        if (!Number.isFinite(t) || !Number.isFinite(s)) continue;
        out.push({
            t: Math.round(Math.max(0, t) * 1000) / 1000,
            s: Math.round(s * 10) / 10,
            lat: Math.round(Math.max(-(HALF_ROAD + 6), Math.min(HALF_ROAD + 6), Number.isFinite(lat) ? lat : 0) * 100) / 100,
            yaw: Math.round(Math.max(-1.5, Math.min(1.5, Number.isFinite(yaw) ? yaw : 0)) * 1000) / 1000
        });
    }
    if (out.length < 2) return null;
    out.sort((a, b) => a.t - b.t);
    while (out.length > GHOST_MAX_SAMPLES) {
        const reduced = [];
        for (let i = 0; i < out.length; i += 2) {
            reduced.push(out[i]);
        }
        if (reduced[reduced.length - 1] !== out[out.length - 1]) {
            reduced.push(out[out.length - 1]);
        }
        out.length = 0;
        for (let i = 0; i < reduced.length; i++) out.push(reduced[i]);
    }
    return out;
}

export function GHOST_exportPayloadString(ghostObj) {
    if (!ghostObj || !Array.isArray(ghostObj.samples) || ghostObj.samples.length < 2) {
        return '';
    }
    const payload = {
        v: 3,
        type: 'borneotrek_ghost',
        stageId: ghostObj.stageId || 'borneo_classic',
        laps: Math.max(1, Math.min(20, Math.round(Number(ghostObj.laps) || 3))),
        carId: GHOST_resolveCatalogCarId(ghostObj.carId),
        driverTag: GHOST_sanitizeTag(ghostObj.driverTag, 'SABAH_ACE'),
        totalTimeMs: Math.max(1, Math.round(Number(ghostObj.totalTimeMs) || (ghostObj.samples[ghostObj.samples.length - 1].t * 1000))),
        bestLapMs: Math.max(1, Math.round(Number(ghostObj.bestLapMs) || (Number(ghostObj.totalTimeMs) || 10000))),
        sectorSplitsMs: Array.isArray(ghostObj.sectorSplitsMs) ? ghostObj.sectorSplitsMs.slice(0, 64) : [],
        samples: ghostObj.samples.map(pt => ({
            t: Math.round((Number(pt.t) || 0) * 1000) / 1000,
            s: Math.round((Number(pt.s) || 0) * 10) / 10,
            lat: Math.round((Number(pt.lat) || 0) * 100) / 100,
            yaw: Math.round((Number(pt.yaw) || 0) * 1000) / 1000
        }))
    };
    return JSON.stringify(payload);
}

export function GHOST_parseImportString(rawStr) {
    if (!rawStr) {
        return { ok: false, error: 'Paste a ghost JSON or BTG3 code first.' };
    }
    let parsedObj = null;
    if (typeof rawStr === 'object') {
        parsedObj = rawStr;
    } else {
        let text = String(rawStr).trim();
        if (!text) return { ok: false, error: 'Ghost code is empty.' };
        if (text.startsWith('BTG3:')) {
            try {
                const b64 = text.slice(5).trim();
                const bin = atob(b64);
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                text = new TextDecoder().decode(bytes);
            } catch (_) {
                return { ok: false, error: 'Invalid BTG3 ghost encoding.' };
            }
        }
        try {
            parsedObj = JSON.parse(text);
        } catch (_) {
            return { ok: false, error: 'Invalid ghost JSON format.' };
        }
    }

    if (!parsedObj || typeof parsedObj !== 'object') {
        return { ok: false, error: 'Ghost payload must be a JSON object.' };
    }
    const stageId = GHOST_resolveValidStageId(parsedObj.stageId);
    if (!stageId) {
        return { ok: false, error: 'Unknown or missing stageId in ghost payload.' };
    }
    const lapsNum = Math.round(Number(parsedObj.laps));
    if (!Number.isInteger(lapsNum) || lapsNum < 1 || lapsNum > 20) {
        return { ok: false, error: 'Invalid lap count in ghost payload.' };
    }
    const samples = GHOST_normalizeSamplesList(parsedObj.samples);
    if (!samples) {
        return { ok: false, error: 'Ghost payload requires at least 2 valid telemetry samples.' };
    }

    const lastTMs = Math.max(1000, Math.round(samples[samples.length - 1].t * 1000));
    const rawTotalMs = Number(parsedObj.totalTimeMs);
    const totalTimeMs = (Number.isFinite(rawTotalMs) && rawTotalMs > 0) ? Math.round(rawTotalMs) : lastTMs;
    const rawBestLapMs = Number(parsedObj.bestLapMs);
    const bestLapMs = (Number.isFinite(rawBestLapMs) && rawBestLapMs > 0)
        ? Math.min(totalTimeMs, Math.round(rawBestLapMs))
        : Math.round(totalTimeMs / lapsNum);

    return {
        ok: true,
        ghost: {
            v: 3,
            type: 'borneotrek_ghost',
            stageId,
            laps: lapsNum,
            carId: GHOST_resolveCatalogCarId(parsedObj.carId),
            driverTag: GHOST_sanitizeTag(parsedObj.driverTag, 'TEACHER'),
            totalTimeMs,
            bestLapMs,
            sectorSplitsMs: Array.isArray(parsedObj.sectorSplitsMs) ? parsedObj.sectorSplitsMs.slice(0, 64) : [],
            samples,
            isImported: true,
            updatedAt: Date.now()
        }
    };
}

export function GHOST_interpolateAtTime(ghost, raceTime, trackLength = 5500) {
    if (!ghost || !Array.isArray(ghost.samples) || ghost.samples.length === 0) {
        return null;
    }
    const samples = ghost.samples;
    const safeLen = Number.isFinite(trackLength) && trackLength > 0 ? trackLength : 5500;
    const wrapS = val => ((val % safeLen) + safeLen) % safeLen;

    if (samples.length === 1 || raceTime <= samples[0].t) {
        const p = samples[0];
        return {
            s: p.s,
            wrappedS: wrapS(p.s),
            lat: p.lat,
            yaw: p.yaw,
            speed: 0,
            finished: false
        };
    }

    const last = samples[samples.length - 1];
    if (raceTime >= last.t) {
        return {
            s: last.s,
            wrappedS: wrapS(last.s),
            lat: last.lat,
            yaw: last.yaw,
            speed: 0,
            finished: true
        };
    }

    let lo = 0;
    let hi = samples.length - 1;
    while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].t <= raceTime) lo = mid;
        else hi = mid;
    }

    const p0 = samples[lo];
    const p1 = samples[hi];
    const spanT = Math.max(0.0001, p1.t - p0.t);
    const alpha = Math.max(0, Math.min(1, (raceTime - p0.t) / spanT));

    let s1 = p1.s;
    if (s1 - p0.s < -safeLen * 0.5) {
        s1 += safeLen;
    }
    const s = p0.s + (s1 - p0.s) * alpha;
    const lat = p0.lat + (p1.lat - p0.lat) * alpha;
    const yaw = p0.yaw + (p1.yaw - p0.yaw) * alpha;
    const speed = Math.max(0, (s1 - p0.s) / spanT);

    return {
        s,
        wrappedS: wrapS(s),
        lat,
        yaw,
        speed,
        finished: false
    };
}

export function GHOST_interpolateTimeAtDistance(ghost, targetDistance) {
    if (!ghost || !Array.isArray(ghost.samples) || ghost.samples.length < 2) {
        return null;
    }
    if (!Number.isFinite(targetDistance)) return null;
    const samples = ghost.samples;
    if (targetDistance <= samples[0].s) return samples[0].t;

    for (let i = 0; i < samples.length - 1; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        if (a.s <= targetDistance && b.s >= targetDistance) {
            const ds = b.s - a.s;
            if (ds <= 0.0001) return a.t;
            const alpha = (targetDistance - a.s) / ds;
            return a.t + (b.t - a.t) * alpha;
        }
    }
    return null;
}

export class GHOST_Store {
    constructor() {
        this._mode = 'pb';
        this._pbMap = {};
        this._imported = null;
        this._load();
    }

    _safeGet(key) {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                return window.localStorage.getItem(key);
            }
        } catch (_) {}
        return null;
    }

    _safeSet(key, val) {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.setItem(key, val);
                return true;
            }
        } catch (_) {}
        return false;
    }

    _safeRemove(key) {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.removeItem(key);
            }
        } catch (_) {}
    }

    _load() {
        const rawMode = this._safeGet(GHOST_MODE_STORAGE_KEY);
        if (rawMode === 'off' || rawMode === 'pb' || rawMode === 'imported') {
            this._mode = rawMode;
        }

        const rawPb = this._safeGet(GHOST_PB_STORAGE_KEY);
        if (rawPb) {
            try {
                const parsed = JSON.parse(rawPb);
                if (parsed && typeof parsed === 'object') {
                    Object.keys(parsed).forEach(k => {
                        const res = GHOST_parseImportString(parsed[k]);
                        if (res.ok) {
                            res.ghost.isImported = false;
                            res.ghost.updatedAt = Number(parsed[k].updatedAt) || Date.now();
                            this._pbMap[k] = res.ghost;
                        }
                    });
                }
            } catch (_) {
                this._pbMap = {};
            }
        }

        const rawImp = this._safeGet(GHOST_IMPORT_STORAGE_KEY);
        if (rawImp) {
            const res = GHOST_parseImportString(rawImp);
            if (res.ok) {
                this._imported = res.ghost;
            }
        }
        if (this._mode === 'imported' && !this._imported) {
            this._mode = 'pb';
        }
    }

    _savePbMap() {
        const keys = Object.keys(this._pbMap);
        if (keys.length > GHOST_MAX_PB_SLOTS) {
            keys.sort((a, b) => (this._pbMap[a].updatedAt || 0) - (this._pbMap[b].updatedAt || 0));
            while (keys.length > GHOST_MAX_PB_SLOTS) {
                const oldest = keys.shift();
                delete this._pbMap[oldest];
            }
        }
        let serialized = JSON.stringify(this._pbMap);
        if (!this._safeSet(GHOST_PB_STORAGE_KEY, serialized)) {
            const pruneKeys = Object.keys(this._pbMap).sort((a, b) => (this._pbMap[a].updatedAt || 0) - (this._pbMap[b].updatedAt || 0));
            while (pruneKeys.length > 1) {
                const drop = pruneKeys.shift();
                delete this._pbMap[drop];
                serialized = JSON.stringify(this._pbMap);
                if (this._safeSet(GHOST_PB_STORAGE_KEY, serialized)) return true;
            }
            return false;
        }
        return true;
    }

    getMode() {
        return this._mode;
    }

    setMode(mode) {
        if (mode === 'off' || mode === 'pb' || mode === 'imported') {
            this._mode = (mode === 'imported' && !this._imported) ? 'pb' : mode;
            this._safeSet(GHOST_MODE_STORAGE_KEY, this._mode);
        }
        return this._mode;
    }

    getPersonalBest(stageId, laps) {
        const key = GHOST_makeSlotKey(stageId, laps);
        return this._pbMap[key] || null;
    }

    getAnyStageBestForDistance(stageId, dist) {
        let best = null;
        Object.keys(this._pbMap).forEach(k => {
            const g = this._pbMap[k];
            if (!g || g.stageId !== stageId || !Array.isArray(g.samples) || !g.samples.length) return;
            if (g.samples[g.samples.length - 1].s >= dist) {
                if (!best || g.bestLapMs < best.bestLapMs) {
                    best = g;
                }
            }
        });
        return best;
    }

    saveIfPersonalBest(ghostData) {
        if (!ghostData || !Array.isArray(ghostData.samples) || ghostData.samples.length < 2) {
            return { savedPb: false, pbGhost: null };
        }
        const key = GHOST_makeSlotKey(ghostData.stageId, ghostData.laps);
        const existing = this._pbMap[key];
        const newMs = Number(ghostData.totalTimeMs) || Infinity;
        if (!existing || newMs < existing.totalTimeMs) {
            const stored = {
                ...ghostData,
                isImported: false,
                updatedAt: Date.now()
            };
            this._pbMap[key] = stored;
            this._savePbMap();
            return { savedPb: true, pbGhost: stored };
        }
        return { savedPb: false, pbGhost: existing };
    }

    getImportedGhost() {
        return this._imported;
    }

    setImportedGhost(rawStrOrObj) {
        const res = GHOST_parseImportString(rawStrOrObj);
        if (!res.ok) return res;
        this._imported = res.ghost;
        this._safeSet(GHOST_IMPORT_STORAGE_KEY, GHOST_exportPayloadString(res.ghost));
        this._mode = 'imported';
        this._safeSet(GHOST_MODE_STORAGE_KEY, 'imported');
        return res;
    }

    clearImportedGhost() {
        this._imported = null;
        this._safeRemove(GHOST_IMPORT_STORAGE_KEY);
        if (this._mode === 'imported') {
            this._mode = 'pb';
            this._safeSet(GHOST_MODE_STORAGE_KEY, 'pb');
        }
    }

    getActiveGhost(stageId, laps) {
        if (this._mode === 'off') return null;
        if (this._mode === 'imported') {
            if (this._imported && this._imported.stageId === stageId && this._imported.laps === laps) {
                return this._imported;
            }
            return null;
        }
        return this.getPersonalBest(stageId, laps);
    }

    getExportableGhost(stageId, laps) {
        if (this._mode === 'imported' && this._imported && this._imported.stageId === stageId && this._imported.laps === laps) {
            return this._imported;
        }
        const pb = this.getPersonalBest(stageId, laps);
        if (pb) return pb;
        return this._imported || null;
    }
}

export const GHOST_store = new GHOST_Store();

export class GHOST_Recorder {
    constructor() {
        this.recording = false;
        this.meta = null;
        this.samples = [];
        this.sectorSplitsMs = [];
        this.lastSampleTime = -1;
    }

    start({ stageId, laps, carId, driverTag }) {
        this.recording = true;
        this.meta = {
            stageId: stageId || 'borneo_classic',
            laps: Math.max(1, Math.min(20, Math.round(Number(laps) || 3))),
            carId: GHOST_resolveCatalogCarId(carId),
            driverTag: GHOST_sanitizeTag(driverTag, 'SABAH_ACE')
        };
        this.samples = [];
        this.sectorSplitsMs = [];
        this.lastSampleTime = -1;
    }

    recordSample(raceTime, playerRacer, force = false) {
        if (!this.recording || !playerRacer) return;
        const t = Number(raceTime);
        if (!Number.isFinite(t) || t < 0) return;
        if (!force && this.lastSampleTime >= 0 && (t - this.lastSampleTime) < GHOST_SAMPLE_INTERVAL_S) {
            return;
        }
        this.lastSampleTime = t;
        const pt = GHOST_quantizeSample({
            t,
            s: playerRacer.totalDistance,
            lat: playerRacer.lateral,
            yaw: playerRacer.steerInput
        });
        this.samples.push(pt);
        if (this.samples.length >= GHOST_MAX_SAMPLES) {
            const reduced = [];
            for (let i = 0; i < this.samples.length; i += 2) {
                reduced.push(this.samples[i]);
            }
            if (reduced[reduced.length - 1] !== pt) reduced.push(pt);
            this.samples = reduced;
        }
    }

    recordSectorSplit(sectorIdx, elapsedMs) {
        if (!this.recording) return;
        this.sectorSplitsMs[Math.max(0, sectorIdx - 1)] = Math.max(1, Math.round(elapsedMs));
    }

    finalize({ totalTimeMs, bestLapMs, driverTag } = {}) {
        if (!this.recording || !this.meta || this.samples.length < 2) {
            this.recording = false;
            return null;
        }
        this.recording = false;
        const lastT = Math.max(1000, Math.round(this.samples[this.samples.length - 1].t * 1000));
        const finalMs = (Number.isFinite(totalTimeMs) && totalTimeMs > 0) ? Math.round(totalTimeMs) : lastT;
        const bestMs = (Number.isFinite(bestLapMs) && bestLapMs > 0) ? Math.min(finalMs, Math.round(bestLapMs)) : Math.round(finalMs / this.meta.laps);
        return {
            v: 3,
            type: 'borneotrek_ghost',
            stageId: this.meta.stageId,
            laps: this.meta.laps,
            carId: this.meta.carId,
            driverTag: GHOST_sanitizeTag(driverTag || this.meta.driverTag, 'SABAH_ACE'),
            totalTimeMs: finalMs,
            bestLapMs: bestMs,
            sectorSplitsMs: this.sectorSplitsMs.slice(),
            samples: this.samples.slice(),
            isImported: false,
            updatedAt: Date.now()
        };
    }
}

export class GHOST_Actor {
    constructor() {
        this.ghostData = null;
        this.visual = null;
        this.holoPrimaryMat = null;
        this.holoAccentMat = null;
        this.labelSprite = null;
        this.visualQuat = new THREE.Quaternion();
        this.visualQuatInit = false;
        this.halfW = 0.92;
        this.halfL = 2.3;
        this.halfWb = 1.4;
        this.state = { active: false, s: 0, totalDistance: 0, lateral: 0, finished: false, isImported: false };
    }

    mountGhost(scene, ghostData) {
        this.dispose(scene);
        if (!scene || !ghostData || !Array.isArray(ghostData.samples) || ghostData.samples.length < 2) {
            return false;
        }
        this.ghostData = ghostData;
        this.visualQuatInit = false;

        const spec = VEHICLE_CATALOG.find(v => v.id === ghostData.carId) || VEHICLE_CATALOG[0];
        this.halfW = ((spec && spec.dimensionsMm && spec.dimensionsMm.width) ? spec.dimensionsMm.width / 1000 : 1.85) * 0.5;
        this.halfL = ((spec && spec.dimensionsMm && spec.dimensionsMm.length) ? spec.dimensionsMm.length / 1000 : 4.6) * 0.5;
        this.halfWb = ((spec && spec.dimensionsMm && spec.dimensionsMm.wheelbase) ? spec.dimensionsMm.wheelbase / 1000 : 2.8) * 0.5;
        const visual = createMalaysianVehicleMesh(spec, false);
        const isTeacher = Boolean(ghostData.isImported);

        this.holoPrimaryMat = new THREE.MeshStandardMaterial({
            color: srgb(isTeacher ? 0xf59e0b : 0x06b6d4),
            emissive: srgb(isTeacher ? 0xf97316 : 0x06b6d4),
            emissiveIntensity: 0.65,
            transparent: true,
            opacity: 0.34,
            roughness: 0.16,
            metalness: 0.22,
            depthWrite: false
        });
        this.holoAccentMat = new THREE.MeshStandardMaterial({
            color: srgb(isTeacher ? 0x06b6d4 : 0xf59e0b),
            emissive: srgb(isTeacher ? 0x06b6d4 : 0xf97316),
            emissiveIntensity: 0.55,
            transparent: true,
            opacity: 0.44,
            roughness: 0.22,
            metalness: 0.25,
            depthWrite: false
        });

        const wheelSet = new Set(visual.wheels || []);
        const disposeOldMats = new Set();

        if (visual.root.userData && visual.root.userData.lampOverlayRig && visual.root.userData.lampOverlayRig.group) {
            visual.root.userData.lampOverlayRig.group.visible = false;
        }
        if (visual.root.userData && visual.root.userData.contactAORig && visual.root.userData.contactAORig.group) {
            visual.root.userData.contactAORig.group.visible = false;
        }

        visual.root.traverse(obj => {
            if (!obj.isMesh) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            obj.renderOrder = 4;

            if (obj.userData && (obj.userData.isContactAO || obj.userData.isVolumetricBeam)) {
                obj.visible = false;
                return;
            }
            if (obj.geometry && obj.geometry.type === 'PlaneGeometry' && obj.position.y < 0.025) {
                obj.visible = false;
                return;
            }
            if (obj === visual.flameL || obj === visual.flameR) {
                obj.visible = false;
                return;
            }

            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (let i = 0; i < mats.length; i++) {
                    const m = mats[i];
                    if (m && !(m.userData && m.userData.shared) && !(m.map && m.emissiveMap)) {
                        disposeOldMats.add(m);
                    }
                }
            }

            const isWheel = wheelSet.has(obj) || (obj.parent && wheelSet.has(obj.parent));
            obj.material = isWheel ? this.holoAccentMat : this.holoPrimaryMat;
        });

        disposeOldMats.forEach(m => {
            try { m.dispose(); } catch (_) {}
        });

        // Clean flat 0px Metro GHOST label sprite
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = 'rgba(11, 15, 23, 0.88)';
            ctx.fillRect(28, 10, canvas.width - 56, canvas.height - 20);
            ctx.fillStyle = isTeacher ? '#f59e0b' : '#06b6d4';
            ctx.fillRect(28, 10, 6, canvas.height - 20);
            ctx.font = '800 28px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = isTeacher ? '#fde68a' : '#67e8f9';
            ctx.fillText('GHOST', canvas.width * 0.5 + 3, canvas.height * 0.5 + 1);

            const tex = new THREE.CanvasTexture(canvas);
            tex.encoding = THREE.sRGBEncoding;
            tex.needsUpdate = true;
            const sMat = new THREE.SpriteMaterial({
                map: tex,
                transparent: true,
                depthTest: true,
                depthWrite: false
            });
            const sprite = new THREE.Sprite(sMat);
            const carH = (spec && spec.dimensionsMm && spec.dimensionsMm.height)
                ? (spec.dimensionsMm.height / 1000)
                : 1.6;
            sprite.position.set(0, carH + 1.15, 0);
            sprite.scale.set(2.9, 0.72, 1);
            sprite.renderOrder = 6;
            visual.root.add(sprite);
            this.labelSprite = sprite;
        }

        scene.add(visual.root);
        this.visual = visual;
        this.state = { active: true, s: 0, totalDistance: 0, lateral: 0, finished: false, isImported: isTeacher };
        return true;
    }

    update(raceTime, dt, track, visible = true) {
        if (!this.visual || !this.ghostData || !track) {
            this.state.active = false;
            return;
        }
        this.visual.root.visible = Boolean(visible);
        if (!visible) return;

        const pose = GHOST_interpolateAtTime(this.ghostData, raceTime, track.length);
        if (!pose) return;

        const safeDt = Number.isFinite(dt) ? Math.max(0, dt) : 0.016;
        const f = track.getFrameAt(pose.wrappedS);
        const halfWb = this.halfWb || 1.4;
        const halfW = this.halfW || 0.92;
        const halfL = this.halfL || 2.3;

        const pFL = track.toWorld(pose.wrappedS + halfWb, pose.lat - halfW, 0);
        const pFR = track.toWorld(pose.wrappedS + halfWb, pose.lat + halfW, 0);
        const pRL = track.toWorld(pose.wrappedS - halfWb, pose.lat - halfW, 0);
        const pRR = track.toWorld(pose.wrappedS - halfWb, pose.lat + halfW, 0);
        const pCenter = track.toWorld(pose.wrappedS, pose.lat, 0);
        const pNose = track.toWorld(pose.wrappedS + halfL, pose.lat, 0);
        const pTail = track.toWorld(pose.wrappedS - halfL, pose.lat, 0);

        const pFront = pFL.clone().add(pFR).multiplyScalar(0.5);
        const pRear = pRL.clone().add(pRR).multiplyScalar(0.5);
        const pLeft = pFL.clone().add(pRL).multiplyScalar(0.5);
        const pRight = pFR.clone().add(pRR).multiplyScalar(0.5);

        const axleTangent = new THREE.Vector3().subVectors(pFront, pRear);
        if (axleTangent.lengthSq() < 1e-6) axleTangent.copy(f.tangent);
        axleTangent.normalize();

        const rightAxis = new THREE.Vector3().subVectors(pRight, pLeft);
        if (rightAxis.lengthSq() < 1e-6) rightAxis.copy(f.right);
        rightAxis.normalize();

        const upAxis = new THREE.Vector3().crossVectors(rightAxis, axleTangent);
        if (upAxis.lengthSq() < 1e-6) upAxis.copy(f.up);
        upAxis.normalize();

        const leftAxis = new THREE.Vector3().crossVectors(upAxis, axleTangent);
        if (leftAxis.lengthSq() < 1e-6) leftAxis.copy(rightAxis).negate();
        leftAxis.normalize();

        const basis = new THREE.Matrix4().makeBasis(leftAxis, upAxis, axleTangent);
        const targetQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
        if (!this.visualQuatInit || safeDt <= 0) {
            this.visualQuat.copy(targetQuat);
            this.visualQuatInit = true;
        } else {
            this.visualQuat.slerp(targetQuat, Math.min(1, safeDt * 18));
        }

        const offFL = new THREE.Vector3(halfW, 0, halfWb).applyQuaternion(this.visualQuat);
        const offFR = new THREE.Vector3(-halfW, 0, halfWb).applyQuaternion(this.visualQuat);
        const offRL = new THREE.Vector3(halfW, 0, -halfWb).applyQuaternion(this.visualQuat);
        const offRR = new THREE.Vector3(-halfW, 0, -halfWb).applyQuaternion(this.visualQuat);
        const offNose = new THREE.Vector3(0, 0.15, halfL).applyQuaternion(this.visualQuat);
        const offTail = new THREE.Vector3(0, 0.15, -halfL).applyQuaternion(this.visualQuat);
        const maxCornerFloor = Math.max(
            pFL.y - offFL.y,
            pFR.y - offFR.y,
            pRL.y - offRL.y,
            pRR.y - offRR.y,
            pNose.y - offNose.y,
            pTail.y - offTail.y
        );
        const floorY = Math.max(pCenter.y, (pFront.y + pRear.y) * 0.5, maxCornerFloor);
        const worldPos = pCenter.clone();
        worldPos.y = (Number.isFinite(floorY) ? floorY : pCenter.y) + 0.018;

        this.visual.root.position.copy(worldPos);
        this.visual.root.quaternion.copy(this.visualQuat);
        this.visual.yawGroup.rotation.y = -pose.yaw * 0.08;

        const spinDelta = pose.speed * safeDt * 2.3;
        for (let i = 0; i < this.visual.wheels.length; i++) {
            this.visual.wheels[i].rotation.x += spinDelta;
        }
        for (let i = 0; i < this.visual.frontPivots.length; i++) {
            this.visual.frontPivots[i].rotation.y = -pose.yaw * 0.36;
        }

        if (this.holoPrimaryMat) {
            this.holoPrimaryMat.opacity = 0.31 + 0.05 * Math.sin(raceTime * 5.0);
        }

        this.state = {
            active: true,
            s: pose.wrappedS,
            totalDistance: pose.s,
            lateral: pose.lat,
            finished: pose.finished,
            isImported: Boolean(this.ghostData.isImported)
        };
    }

    getState() {
        return { ...this.state };
    }

    dispose(scene) {
        if (this.visual && this.visual.root) {
            const geos = new Set();
            this.visual.root.traverse(obj => {
                if (obj.geometry && !geos.has(obj.geometry)) {
                    geos.add(obj.geometry);
                    try { obj.geometry.dispose(); } catch (_) {}
                }
            });
            if (scene && typeof scene.remove === 'function') {
                scene.remove(this.visual.root);
            }
        }
        if (this.labelSprite && this.labelSprite.material) {
            if (this.labelSprite.material.map) {
                try { this.labelSprite.material.map.dispose(); } catch (_) {}
            }
            try { this.labelSprite.material.dispose(); } catch (_) {}
        }
        if (this.holoPrimaryMat) {
            try { this.holoPrimaryMat.dispose(); } catch (_) {}
            this.holoPrimaryMat = null;
        }
        if (this.holoAccentMat) {
            try { this.holoAccentMat.dispose(); } catch (_) {}
            this.holoAccentMat = null;
        }
        this.labelSprite = null;
        this.visual = null;
        this.ghostData = null;
        this.visualQuatInit = false;
        this.state = { active: false, s: 0, totalDistance: 0, lateral: 0, finished: false, isImported: false };
    }
}
