import { VEHICLE_CATALOG } from '../data/catalog.js';

export const LEADERBOARD_STORAGE_KEY = 'borneotrek_leaderboard_v1';
export const LEADERBOARD_TAG_KEY = 'borneotrek_driver_tag_v1';
const LEADERBOARD_DEFAULT_TAG = 'SABAH_ACE';
const LEADERBOARD_MAX_NAME_LEN = 20;
const LEADERBOARD_TOP_LIMIT = 15;
const LEADERBOARD_CACHE_LIMIT = 40;
const FIREBASE_INIT_TIMEOUT_MS = 8000;

export const FIREBASE_APP_CDN = 'https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js';
export const FIREBASE_FIRESTORE_CDN = 'https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js';
export const FIRESTORE_LEADERBOARD_COLLECTION = 'borneotrek_leaderboard';

const BORNEOTREK_FIREBASE_CONFIG = {
    apiKey: 'AIzaSyAB70_pz6SrTwOljk1GSsHo73K8U_g34HI',
    authDomain: 'rjj-new-games.firebaseapp.com',
    projectId: 'rjj-new-games',
    storageBucket: 'rjj-new-games.firebasestorage.app',
    messagingSenderId: '22984020647',
    appId: '1:22984020647:web:100e04e8084d7158d70182',
    measurementId: 'G-RZP7E7N1LW'
};

export const VALID_CAR_IDS = new Set(VEHICLE_CATALOG.map(v => v.id));

export function sanitizeDriverTag(raw, fallback = LEADERBOARD_DEFAULT_TAG) {
    const cleaned = String(raw || '')
        .toUpperCase()
        .replace(/[^A-Z0-9 _-]/g, '')
        .trim()
        .slice(0, LEADERBOARD_MAX_NAME_LEN);
    return cleaned || fallback;
}

export function validateLeaderboardWritePayload(payload) {
    if (!payload || typeof payload !== 'object') {
        return { valid: false, reason: 'Payload must be an object' };
    }
    const driverName = typeof payload.driverName === 'string' ? payload.driverName.trim() : '';
    if (!driverName || driverName.length > LEADERBOARD_MAX_NAME_LEN) {
        return { valid: false, reason: 'Invalid driverName (must be 1-20 characters)' };
    }
    if (typeof payload.carId !== 'string' || !VALID_CAR_IDS.has(payload.carId)) {
        return { valid: false, reason: 'Invalid carId (must match vehicle catalog)' };
    }
    if (typeof payload.carName !== 'string' || !payload.carName.trim()) {
        return { valid: false, reason: 'Invalid carName' };
    }
    if (typeof payload.drivetrain !== 'string' || !payload.drivetrain.trim()) {
        return { valid: false, reason: 'Invalid drivetrain' };
    }
    if (!Number.isFinite(payload.totalTimeMs) || payload.totalTimeMs <= 0) {
        return { valid: false, reason: 'Invalid totalTimeMs (must be positive finite number)' };
    }
    if (!Number.isFinite(payload.bestLapMs) || payload.bestLapMs <= 0 || payload.bestLapMs > payload.totalTimeMs) {
        return { valid: false, reason: 'Invalid bestLapMs' };
    }
    if (!Number.isFinite(payload.topSpeedKmh) || payload.topSpeedKmh < 0) {
        return { valid: false, reason: 'Invalid topSpeedKmh' };
    }
    if (!Number.isInteger(payload.laps) || payload.laps < 1 || payload.laps > 20) {
        return { valid: false, reason: 'Invalid laps (must be integer 1-20)' };
    }
    return { valid: true };
}

function findCatalogVehicle(carId, rosterIndex) {
    if (carId) {
        const byId = VEHICLE_CATALOG.find(v => v.id === carId);
        if (byId) return byId;
    }
    if (Number.isFinite(rosterIndex)) {
        const byIdx = VEHICLE_CATALOG.find(v => v.rosterIndex === rosterIndex);
        if (byIdx) return byIdx;
    }
    return VEHICLE_CATALOG[0];
}

function withTimeout(promise, ms, label) {
    let timer = null;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => {
        if (timer) clearTimeout(timer);
    });
}

function buildSeedEntry({
    id,
    driverTag,
    carId,
    laps,
    totalTimeSec,
    bestLapSec,
    topSpeedKmh,
    avgSpeedKmh,
    rankInRace,
    mathCorrect,
    mathTotal,
    offsetHours
}) {
    const v = findCatalogVehicle(carId);
    const totalTimeMs = Math.max(1, Math.round(totalTimeSec * 1000));
    const bestLapMs = Math.max(1, Math.min(totalTimeMs, Math.round(bestLapSec * 1000)));
    return {
        id,
        firestoreId: null,
        source: 'seed',
        driverTag: sanitizeDriverTag(driverTag),
        carId: v.id,
        carRosterIndex: v.rosterIndex,
        carName: v.name,
        carShortName: v.shortName || v.name,
        carBadge: v.badge || 'RALLY',
        drivetrain: v.drivetrainShort || '4WD',
        colorHex: v.colorHex || '#ff4d00',
        laps,
        totalTimeMs,
        bestLapMs,
        totalTimeSec: totalTimeMs / 1000,
        bestLapSec: bestLapMs / 1000,
        topSpeedKmh,
        avgSpeedKmh,
        rankInRace,
        mathCorrect,
        mathTotal,
        timestamp: Date.now() - Math.round(offsetHours * 3600 * 1000),
        isSeed: true
    };
}

export function createLeaderboardSeedEntries() {
    return [
        buildSeedEntry({
            id: 'seed_1l_c9',
            driverTag: 'KK_APEX',
            carId: 'omoda_c9_phev',
            laps: 1,
            totalTimeSec: 109.42,
            bestLapSec: 109.42,
            topSpeedKmh: 214,
            avgSpeedKmh: 181,
            rankInRace: 1,
            mathCorrect: 2,
            mathTotal: 2,
            offsetHours: 28
        }),
        buildSeedEntry({
            id: 'seed_1l_raptor',
            driverTag: 'RANAU_DRIFT',
            carId: 'ford_ranger_raptor_v6',
            laps: 1,
            totalTimeSec: 113.85,
            bestLapSec: 113.85,
            topSpeedKmh: 196,
            avgSpeedKmh: 174,
            rankInRace: 2,
            mathCorrect: 2,
            mathTotal: 2,
            offsetHours: 19
        }),
        buildSeedEntry({
            id: 'seed_2l_sealion',
            driverTag: 'EV_BOLT',
            carId: 'byd_sealion_7_perf',
            laps: 2,
            totalTimeSec: 224.16,
            bestLapSec: 110.28,
            topSpeedKmh: 221,
            avgSpeedKmh: 177,
            rankInRace: 1,
            mathCorrect: 4,
            mathTotal: 4,
            offsetHours: 14
        }),
        buildSeedEntry({
            id: 'seed_3l_raptor',
            driverTag: 'KINABALU_PRO',
            carId: 'ford_ranger_raptor_v6',
            laps: 3,
            totalTimeSec: 342.48,
            bestLapSec: 111.84,
            topSpeedKmh: 198,
            avgSpeedKmh: 173,
            rankInRace: 1,
            mathCorrect: 5,
            mathTotal: 5,
            offsetHours: 9
        }),
        buildSeedEntry({
            id: 'seed_3l_shark',
            driverTag: 'BORNEO_DMO',
            carId: 'byd_shark_6_performance',
            laps: 3,
            totalTimeSec: 349.92,
            bestLapSec: 113.45,
            topSpeedKmh: 192,
            avgSpeedKmh: 169,
            rankInRace: 2,
            mathCorrect: 5,
            mathTotal: 6,
            offsetHours: 6
        }),
        buildSeedEntry({
            id: 'seed_5l_grs',
            driverTag: 'KIULU_KING',
            carId: 'toyota_hilux_gr_sport',
            laps: 5,
            totalTimeSec: 591.34,
            bestLapSec: 115.12,
            topSpeedKmh: 194,
            avgSpeedKmh: 167,
            rankInRace: 1,
            mathCorrect: 8,
            mathTotal: 9,
            offsetHours: 3
        })
    ];
}

function resolveRemoteTimestampMs(createdAt, fallbackTs) {
    if (createdAt && typeof createdAt.toMillis === 'function') {
        return createdAt.toMillis();
    }
    if (createdAt && Number.isFinite(createdAt.seconds)) {
        return createdAt.seconds * 1000;
    }
    const n = Number(createdAt);
    if (Number.isFinite(n) && n > 0) return n;
    const fb = Number(fallbackTs);
    return Number.isFinite(fb) && fb > 0 ? fb : Date.now();
}

function normalizeLeaderboardEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;

    let totalTimeMs = Number(raw.totalTimeMs);
    if (!Number.isFinite(totalTimeMs) || totalTimeMs <= 0) {
        const sec = Number(raw.totalTimeSec);
        if (!Number.isFinite(sec) || sec <= 0) return null;
        totalTimeMs = Math.round(sec * 1000);
    } else {
        totalTimeMs = Math.round(totalTimeMs);
    }

    const laps = Math.max(1, Math.min(20, Math.round(Number(raw.laps) || 3)));

    let bestLapMs = Number(raw.bestLapMs);
    if (!Number.isFinite(bestLapMs) || bestLapMs <= 0) {
        const rawBestSec = Number(raw.bestLapSec);
        bestLapMs = (Number.isFinite(rawBestSec) && rawBestSec > 0)
            ? Math.round(rawBestSec * 1000)
            : Math.round(totalTimeMs / laps);
    } else {
        bestLapMs = Math.round(bestLapMs);
    }
    bestLapMs = Math.max(1, Math.min(totalTimeMs, bestLapMs));

    const v = findCatalogVehicle(raw.carId, Number(raw.carRosterIndex));
    const driverTag = sanitizeDriverTag(raw.driverName || raw.driverTag);
    const firestoreId = typeof raw.firestoreId === 'string' && raw.firestoreId ? raw.firestoreId : null;
    const timestamp = resolveRemoteTimestampMs(raw.createdAt, raw.timestamp);

    return {
        id: typeof raw.id === 'string' && raw.id
            ? raw.id
            : (firestoreId ? `fs_${firestoreId}` : `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
        firestoreId,
        source: raw.source || (raw.isSeed ? 'seed' : (firestoreId ? 'cloud' : 'local')),
        driverTag,
        carId: v.id,
        carRosterIndex: Number.isFinite(Number(raw.carRosterIndex)) ? Number(raw.carRosterIndex) : v.rosterIndex,
        carName: typeof raw.carName === 'string' && raw.carName.trim() ? raw.carName.trim() : v.name,
        carShortName: typeof raw.carShortName === 'string' && raw.carShortName.trim() ? raw.carShortName.trim() : (v.shortName || v.name),
        carBadge: typeof raw.carBadge === 'string' && raw.carBadge.trim() ? raw.carBadge.trim() : (v.badge || 'RALLY'),
        drivetrain: typeof raw.drivetrain === 'string' && raw.drivetrain.trim() ? raw.drivetrain.trim() : (v.drivetrainShort || '4WD'),
        colorHex: typeof raw.colorHex === 'string' && raw.colorHex.trim() ? raw.colorHex.trim() : (v.colorHex || '#ff4d00'),
        laps,
        totalTimeMs,
        bestLapMs,
        totalTimeSec: totalTimeMs / 1000,
        bestLapSec: bestLapMs / 1000,
        topSpeedKmh: Math.max(0, Math.round(Number(raw.topSpeedKmh) || 0)),
        avgSpeedKmh: Math.max(0, Math.round(Number(raw.avgSpeedKmh) || 0)),
        rankInRace: Math.max(1, Math.round(Number(raw.rankInRace) || 1)),
        mathCorrect: Math.max(0, Math.round(Number(raw.mathCorrect) || 0)),
        mathTotal: Math.max(0, Math.round(Number(raw.mathTotal) || 0)),
        timestamp,
        isSeed: Boolean(raw.isSeed)
    };
}

function compareLeaderboardEntries(a, b) {
    if (a.totalTimeMs !== b.totalTimeMs) return a.totalTimeMs - b.totalTimeMs;
    if (a.bestLapMs !== b.bestLapMs) return a.bestLapMs - b.bestLapMs;
    return a.timestamp - b.timestamp;
}

function getEntryDedupeKey(entry) {
    if (entry.firestoreId) return `fs:${entry.firestoreId}`;
    return `run:${entry.driverTag}|${entry.carId}|${entry.laps}|${entry.totalTimeMs}`;
}

export class LeaderboardStore {
    constructor() {
        this.entries = [];
        this.driverTag = LEADERBOARD_DEFAULT_TAG;
        this.lastAddedId = null;
        this.syncStatus = 'idle'; // 'idle' | 'syncing' | 'online' | 'offline'
        this._listeners = new Set();
        this._fb = null;
        this._fbInitPromise = null;
        this._syncPromise = null;
        this._init();
    }

    _safeGet(key) {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                return window.localStorage.getItem(key);
            }
        } catch (_) {
            // Storage blocked or unavailable
        }
        return null;
    }

    _safeSet(key, value) {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.setItem(key, value);
                return true;
            }
        } catch (_) {
            // Storage quota exceeded or unavailable
        }
        return false;
    }

    _init() {
        const savedTag = this._safeGet(LEADERBOARD_TAG_KEY);
        this.driverTag = sanitizeDriverTag(savedTag, LEADERBOARD_DEFAULT_TAG);
        this.load();
    }

    subscribe(listener) {
        if (typeof listener !== 'function') return () => {};
        this._listeners.add(listener);
        return () => this._listeners.delete(listener);
    }

    _notify() {
        this._listeners.forEach(fn => {
            try {
                fn(this);
            } catch (_) {}
        });
    }

    load() {
        const raw = this._safeGet(LEADERBOARD_STORAGE_KEY);
        if (raw === null) {
            this.entries = createLeaderboardSeedEntries().sort(compareLeaderboardEntries);
            this.save();
            return this.entries;
        }
        try {
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                this.entries = [];
                return this.entries;
            }
            this.entries = parsed
                .map(normalizeLeaderboardEntry)
                .filter(Boolean)
                .sort(compareLeaderboardEntries)
                .slice(0, LEADERBOARD_CACHE_LIMIT);
        } catch (_) {
            this.entries = [];
        }
        return this.entries;
    }

    save() {
        return this._safeSet(LEADERBOARD_STORAGE_KEY, JSON.stringify(this.entries));
    }

    getDriverTag() {
        return this.driverTag;
    }

    setDriverTag(raw, commitFallback = false) {
        const sanitized = commitFallback
            ? sanitizeDriverTag(raw, LEADERBOARD_DEFAULT_TAG)
            : String(raw || '').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').slice(0, LEADERBOARD_MAX_NAME_LEN);
        this.driverTag = sanitized || (commitFallback ? LEADERBOARD_DEFAULT_TAG : '');
        if (this.driverTag) {
            this._safeSet(LEADERBOARD_TAG_KEY, this.driverTag);
        }
        return this.driverTag;
    }

    getSortedEntries(lapFilter = 'all') {
        const filterNum = lapFilter === 'all' ? null : Number(lapFilter);
        const list = filterNum
            ? this.entries.filter(e => e.laps === filterNum)
            : this.entries.slice();
        return list.sort(compareLeaderboardEntries).slice(0, LEADERBOARD_TOP_LIMIT);
    }

    async _ensureFirestore() {
        if (this._fb) return this._fb;
        if (typeof window === 'undefined' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
            this.syncStatus = 'offline';
            return null;
        }
        if (this._fbInitPromise) return this._fbInitPromise;

        this._fbInitPromise = (async () => {
            try {
                const [appMod, fsMod] = await withTimeout(
                    Promise.all([
                        import(FIREBASE_APP_CDN),
                        import(FIREBASE_FIRESTORE_CDN)
                    ]),
                    FIREBASE_INIT_TIMEOUT_MS,
                    'Firebase CDN load'
                );
                const existingApps = appMod.getApps();
                const app = existingApps.length ? appMod.getApp() : appMod.initializeApp(BORNEOTREK_FIREBASE_CONFIG);
                const db = fsMod.getFirestore(app);
                this._fb = { db, fsMod };
                return this._fb;
            } catch (_) {
                this.syncStatus = 'offline';
                return null;
            } finally {
                this._fbInitPromise = null;
            }
        })();

        return this._fbInitPromise;
    }

    async syncFromCloud() {
        if (this._syncPromise) return this._syncPromise;

        this._syncPromise = (async () => {
            try {
                this.syncStatus = 'syncing';
                this._notify();

                const fb = await this._ensureFirestore();
                if (!fb) {
                    this.syncStatus = 'offline';
                    this._notify();
                    return { ok: false, entries: this.entries };
                }

                const { db, fsMod } = fb;
                const colRef = fsMod.collection(db, FIRESTORE_LEADERBOARD_COLLECTION);
                const q = fsMod.query(colRef, fsMod.orderBy('totalTimeMs', 'asc'), fsMod.limit(LEADERBOARD_TOP_LIMIT));
                const snapshot = await withTimeout(fsMod.getDocs(q), FIREBASE_INIT_TIMEOUT_MS, 'Firestore query');

                const cloudEntries = [];
                snapshot.forEach(docSnap => {
                    const data = docSnap.data();
                    if (!data || !VALID_CAR_IDS.has(data.carId)) return;
                    const normalized = normalizeLeaderboardEntry({
                        ...data,
                        id: `fs_${docSnap.id}`,
                        firestoreId: docSnap.id,
                        source: 'cloud',
                        isSeed: false
                    });
                    if (normalized) cloudEntries.push(normalized);
                });

                this._mergeCloudEntries(cloudEntries);
                this.syncStatus = 'online';
                this.save();
                this._notify();
                return { ok: true, entries: this.entries };
            } catch (_) {
                this.syncStatus = 'offline';
                this._notify();
                return { ok: false, entries: this.entries };
            } finally {
                this._syncPromise = null;
            }
        })();

        return this._syncPromise;
    }

    _mergeCloudEntries(cloudEntries) {
        const merged = new Map();
        const sigToCloud = new Set();

        for (let i = 0; i < cloudEntries.length; i++) {
            const c = cloudEntries[i];
            merged.set(getEntryDedupeKey(c), c);
            sigToCloud.add(`run:${c.driverTag}|${c.carId}|${c.laps}|${c.totalTimeMs}`);
        }

        const hasCloud = cloudEntries.length > 0;
        for (let i = 0; i < this.entries.length; i++) {
            const local = this.entries[i];
            if (hasCloud && local.isSeed) continue;
            if (local.source === 'cloud' && !merged.has(getEntryDedupeKey(local))) continue;
            const sigKey = `run:${local.driverTag}|${local.carId}|${local.laps}|${local.totalTimeMs}`;
            if (sigToCloud.has(sigKey)) continue;
            const key = getEntryDedupeKey(local);
            if (!merged.has(key)) merged.set(key, local);
        }

        this.entries = Array.from(merged.values())
            .sort(compareLeaderboardEntries)
            .slice(0, LEADERBOARD_CACHE_LIMIT);
    }

    async _pushEntryToCloud(entry) {
        if (!entry || entry.isSeed) return { ok: false, reason: 'Ignored non-race entry' };

        const payload = {
            driverName: sanitizeDriverTag(entry.driverTag, LEADERBOARD_DEFAULT_TAG),
            carId: entry.carId,
            carName: entry.carName,
            drivetrain: entry.drivetrain,
            totalTimeMs: Math.round(entry.totalTimeMs),
            bestLapMs: Math.round(entry.bestLapMs),
            topSpeedKmh: Math.max(0, Math.round(entry.topSpeedKmh || 0)),
            laps: Math.round(entry.laps)
        };

        const check = validateLeaderboardWritePayload(payload);
        if (!check.valid) {
            return { ok: false, reason: check.reason };
        }

        const fb = await this._ensureFirestore();
        if (!fb) {
            this.syncStatus = 'offline';
            this._notify();
            return { ok: false, reason: 'Offline' };
        }

        try {
            const { db, fsMod } = fb;
            const docPayload = {
                ...payload,
                createdAt: fsMod.serverTimestamp()
            };
            const docRef = await withTimeout(
                fsMod.addDoc(fsMod.collection(db, FIRESTORE_LEADERBOARD_COLLECTION), docPayload),
                FIREBASE_INIT_TIMEOUT_MS,
                'Firestore write'
            );
            entry.firestoreId = docRef.id;
            entry.source = 'cloud';
            this.save();
            await this.syncFromCloud();
            return { ok: true, firestoreId: docRef.id };
        } catch (_) {
            this.syncStatus = 'offline';
            this._notify();
            return { ok: false, reason: 'Firestore write failed' };
        }
    }

    recordRun(runData) {
        const rawDriver = runData && (runData.driverName || runData.driverTag) ? (runData.driverName || runData.driverTag) : this.driverTag;
        const activeTag = sanitizeDriverTag(rawDriver, LEADERBOARD_DEFAULT_TAG);
        const entry = normalizeLeaderboardEntry({
            ...runData,
            id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            driverTag: activeTag,
            source: 'local',
            timestamp: Date.now(),
            isSeed: false
        });
        if (!entry) return null;

        const validation = validateLeaderboardWritePayload({
            driverName: entry.driverTag,
            carId: entry.carId,
            carName: entry.carName,
            drivetrain: entry.drivetrain,
            totalTimeMs: entry.totalTimeMs,
            bestLapMs: entry.bestLapMs,
            topSpeedKmh: entry.topSpeedKmh,
            laps: entry.laps
        });
        if (!validation.valid) return null;

        this.entries.push(entry);
        this.entries.sort(compareLeaderboardEntries);
        if (this.entries.length > LEADERBOARD_CACHE_LIMIT) {
            this.entries = this.entries.slice(0, LEADERBOARD_CACHE_LIMIT);
        }
        this.lastAddedId = entry.id;
        this.save();

        const sameLapList = this.getSortedEntries(entry.laps);
        const lapIdx = sameLapList.findIndex(e => e.id === entry.id);
        const overallList = this.getSortedEntries('all');
        const overallIdx = overallList.findIndex(e => e.id === entry.id);

        const cloudPromise = this._pushEntryToCloud(entry);

        return {
            entry,
            lapRank: lapIdx >= 0 ? lapIdx + 1 : null,
            lapTotal: sameLapList.length,
            overallRank: overallIdx >= 0 ? overallIdx + 1 : null,
            overallTotal: overallList.length,
            cloudPromise
        };
    }

    clear() {
        this.entries = [];
        this.lastAddedId = null;
        this.save();
        this._notify();
    }

    resetDemo() {
        this.entries = createLeaderboardSeedEntries().sort(compareLeaderboardEntries);
        this.lastAddedId = null;
        this.save();
        this._notify();
        return this.entries;
    }

    formatTimestamp(ts) {
        const d = new Date(Number(ts) || Date.now());
        if (Number.isNaN(d.getTime())) return '--';
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const day = String(d.getDate()).padStart(2, '0');
        const mon = months[d.getMonth()] || 'JAN';
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${day} ${mon} ${hh}:${mm}`;
    }
}

export const leaderboardStore = new LeaderboardStore();
