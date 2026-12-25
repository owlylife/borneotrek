/* =====================================================================
   BORNEOTREK ONLINE MULTIPLAYER SESSION (FIREBASE RTDB)
   Strict schema & bundler-safe module (dynamic CDN import, MP_/mp prefix)
   ===================================================================== */

export const MP_RTDB_URL = 'https://rjj-new-games-default-rtdb.asia-southeast1.firebasedatabase.app';

const MP_FIREBASE_APP_CDN = 'https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js';
const MP_FIREBASE_RTDB_CDN = 'https://www.gstatic.com/firebasejs/11.0.0/firebase-database.js';

const MP_FIREBASE_CONFIG = {
    apiKey: 'AIzaSyAB70_pz6SrTwOljk1GSsHo73K8U_g34HI',
    authDomain: 'rjj-new-games.firebaseapp.com',
    projectId: 'rjj-new-games',
    storageBucket: 'rjj-new-games.firebasestorage.app',
    messagingSenderId: '22984020647',
    appId: '1:22984020647:web:100e04e8084d7158d70182',
    measurementId: 'G-RZP7E7N1LW',
    databaseURL: MP_RTDB_URL
};

const MP_INIT_TIMEOUT_MS = 8000;
const MP_OP_TIMEOUT_MS = 8000;
const MP_BROADCAST_INTERVAL_MS = 55;
const MP_AI_BROADCAST_INTERVAL_MS = 100;
const MP_INTERP_DELAY_MS = 90;
const MP_MAX_DEAD_RECKON_S = 0.45;
const MP_ROOM_CLOSE_DELAY_MS = 12000;
const MP_REMATCH_IDLE_CLOSE_MS = 60000;
const MP_MAX_PLAYERS = 6;
const MP_MAX_AI_PLAYERS = 12;
const MP_DEFAULT_CAR_ID = 'toyota_hilux_rogue';
const MP_DEFAULT_DRIVER_NAME = 'SABAH_RACER';
const MP_CODE_RE = /^[0-9]{6}$/;
const MP_VALID_GATE_PACKS = new Set(['math_junior', 'math_senior', 'english_grammar', 'science_y6', 'custom_teacher']);
const MP_CUSTOM_PACK_CHANNEL = 'borneotrek_mp_custom_pack_v3';

function mpSanitizeGatePack(raw) {
    const clean = mpSanitizeStr(raw, 'math_junior', 40);
    return MP_VALID_GATE_PACKS.has(clean) ? clean : 'math_junior';
}

function mpSanitizeCustomText(raw, maxLen) {
    return String(raw || '')
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);
}

function mpSanitizeCustomPack(rawPack) {
    if (!rawPack || typeof rawPack !== 'object') return null;
    const title = mpSanitizeCustomText(rawPack.title || 'CUSTOM LESSON', 36) || 'CUSTOM LESSON';
    const rawItems = Array.isArray(rawPack.items) ? rawPack.items : [];
    const items = [];
    for (let i = 0; i < rawItems.length && items.length < 30; i++) {
        const it = rawItems[i];
        if (!it || typeof it !== 'object') continue;
        const q = mpSanitizeCustomText(it.q !== undefined ? it.q : it.prompt, 48);
        const a = mpSanitizeCustomText(it.a !== undefined ? it.a : it.answer, 24);
        const w1 = mpSanitizeCustomText(it.w1 !== undefined ? it.w1 : it.wrong, 24);
        const w2 = mpSanitizeCustomText(it.w2 || '', 24);
        if (!q || !a || !w1 || a.toLowerCase() === w1.toLowerCase()) continue;
        const entry = { q, a, w1 };
        if (w2 && w2.toLowerCase() !== a.toLowerCase() && w2.toLowerCase() !== w1.toLowerCase()) {
            entry.w2 = w2;
        }
        items.push(entry);
    }
    if (items.length < 6) return null;
    const pack = { title, items };
    if (JSON.stringify(pack).length > 24576) return null;
    return pack;
}

function mpClamp(val, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
}

function mpClampInt(val, min, max) {
    return Math.round(mpClamp(val, min, max));
}

function mpRoundClamp(val, min, max, scale = 1000) {
    const clamped = mpClamp(val, min, max);
    const rounded = Math.round(clamped * scale) / scale;
    return mpClamp(rounded, min, max);
}

function mpSanitizeDriverName(raw, fallback = MP_DEFAULT_DRIVER_NAME) {
    const cleaned = String(raw || '')
        .toUpperCase()
        .replace(/[^A-Z0-9 _-]/g, '')
        .trim()
        .slice(0, 20);
    return cleaned || fallback;
}

function mpSanitizeStr(raw, fallback, maxLen = 40) {
    const cleaned = String(raw || '')
        .replace(/[.#$\[\]/]/g, '')
        .trim()
        .slice(0, maxLen);
    return cleaned || fallback;
}

function mpGeneratePlayerId() {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `p_${ts}_${rnd}`.slice(0, 40);
}

function mpGenerateRoomCode() {
    return String(100000 + Math.floor(Math.random() * 900000));
}

const MP_LEGACY_STAGE_MAP = Object.freeze({
    offroad_forest: 'tongod_mud_trail'
});

function mpTagRtdbError(err, path, operation) {
    const target = (err && typeof err === 'object') ? err : new Error(String(err || 'RTDB error'));
    target.mpPath = path;
    target.mpOp = operation;
    const msg = String(target.message || '');
    if (!target.code && /permission_denied|permission denied/i.test(msg)) {
        target.code = 'PERMISSION_DENIED';
    } else if (!target.code) {
        target.code = 'UNKNOWN';
    }
    return target;
}

function mpWithTimeout(promise, ms, label) {
    let timer = null;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => {
        if (timer) clearTimeout(timer);
    });
}

function mpToEpochMs(nowMs) {
    if (typeof nowMs !== 'number' || !Number.isFinite(nowMs)) {
        return Date.now();
    }
    if (nowMs < 1e11) {
        const perfNow = (typeof performance !== 'undefined' && typeof performance.now === 'function')
            ? performance.now()
            : 0;
        return Date.now() + (nowMs - perfNow);
    }
    return nowMs;
}

function mpBuildInitialPlayerNode(driverName, carId, ready = false) {
    return {
        driverName: mpSanitizeDriverName(driverName, MP_DEFAULT_DRIVER_NAME),
        carId: mpSanitizeStr(carId, MP_DEFAULT_CAR_ID, 40),
        ready: Boolean(ready),
        s: 0,
        lat: 0,
        spd: 0,
        yaw: 0,
        nitro: 0,
        lap: 1,
        finished: false,
        finishTime: 0,
        ts: Date.now()
    };
}

function mpNormalizeRemotePlayer(raw) {
    const p = (raw && typeof raw === 'object') ? raw : {};
    return {
        driverName: mpSanitizeDriverName(p.driverName, MP_DEFAULT_DRIVER_NAME),
        carId: mpSanitizeStr(p.carId, MP_DEFAULT_CAR_ID, 40),
        ready: Boolean(p.ready),
        s: mpClamp(p.s, -50, 250000),
        lat: mpClamp(p.lat, -60, 60),
        spd: mpClamp(p.spd, -30, 160),
        yaw: mpClamp(p.yaw, -2, 2),
        nitro: mpClampInt(p.nitro, 0, 2),
        lap: mpClampInt(p.lap !== undefined ? p.lap : 1, 1, 21),
        finished: Boolean(p.finished),
        finishTime: mpClamp(p.finishTime, 0, 36000),
        ts: Number.isFinite(Number(p.ts)) ? Number(p.ts) : Date.now()
    };
}

function mpBuildInitialAiNode(driverName, carId) {
    return {
        driverName: mpSanitizeDriverName(driverName, 'AI BOT'),
        carId: mpSanitizeStr(carId, MP_DEFAULT_CAR_ID, 40),
        s: 0,
        lat: 0,
        spd: 0,
        yaw: 0,
        nitro: 0,
        lap: 1,
        finished: false,
        finishTime: 0,
        ts: Date.now()
    };
}

function mpNormalizeRemoteAi(raw) {
    const p = (raw && typeof raw === 'object') ? raw : {};
    return {
        driverName: mpSanitizeDriverName(p.driverName, 'AI BOT'),
        carId: mpSanitizeStr(p.carId, MP_DEFAULT_CAR_ID, 40),
        s: mpClamp(p.s, -50, 250000),
        lat: mpClamp(p.lat, -60, 60),
        spd: mpClamp(p.spd, -30, 160),
        yaw: mpClamp(p.yaw, -2, 2),
        nitro: mpClampInt(p.nitro, 0, 2),
        lap: mpClampInt(p.lap !== undefined ? p.lap : 1, 1, 21),
        finished: Boolean(p.finished),
        finishTime: mpClamp(p.finishTime, 0, 36000),
        ts: Number.isFinite(Number(p.ts)) ? Number(p.ts) : Date.now()
    };
}

class MpMultiplayerSession {
    constructor() {
        this._playerId = mpGeneratePlayerId();
        this._rtdb = null;
        this._initPromise = null;

        this._active = false;
        this._roomCode = null;
        this._isHost = false;
        this._spectatorHost = false;
        this._rematchUsed = false;
        this._lastSeenStartAt = 0;
        this._raceMinTs = 0;
        this._roomState = null;

        this._roomUnsub = null;
        this._roomDisconnect = null;
        this._playerDisconnect = null;
        this._closeRoomTimer = null;

        this._roomListeners = new Set();
        this._remoteBuffers = new Map();
        this._aiBuffers = new Map();

        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;
        this._lastAiBroadcastTs = 0;
        this._aiFinishedBroadcasted = new Set();

        this._localCustomPacks = new Map();
        this._rtdbLegacySchemaOnly = false;
        this._bc = null;
    }

    _ensureBroadcastChannel() {
        if (this._bc || typeof BroadcastChannel === 'undefined') return this._bc;
        try {
            const bc = new BroadcastChannel(MP_CUSTOM_PACK_CHANNEL);
            bc.onmessage = ev => {
                const msg = ev && ev.data;
                if (!msg || typeof msg !== 'object') return;
                const code = String(msg.code || '').trim();
                if (!MP_CODE_RE.test(code)) return;
                if (msg.type === 'custom_pack_sync') {
                    const clean = mpSanitizeCustomPack(msg.customPack);
                    if (!clean) return;
                    this._localCustomPacks.set(code, clean);
                    if (this._active && this._roomCode === code && this._roomState) {
                        this._roomState.gatePackId = 'custom_teacher';
                        this._roomState.customPack = clean;
                        this._notifyRoomListeners(this.getRoomState());
                    }
                } else if (msg.type === 'custom_pack_req') {
                    if (this._active && this._isHost && this._roomCode === code && this._localCustomPacks.has(code)) {
                        try {
                            bc.postMessage({
                                type: 'custom_pack_sync',
                                code,
                                customPack: this._localCustomPacks.get(code)
                            });
                        } catch (_) {}
                    }
                } else if (msg.type === 'custom_pack_clear') {
                    this._localCustomPacks.delete(code);
                }
            };
            this._bc = bc;
        } catch (_) {
            this._bc = null;
        }
        return this._bc;
    }

    async _ensureRtdb() {
        if (this._rtdb) return this._rtdb;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            throw new Error('Offline: unable to connect to multiplayer server');
        }
        if (this._initPromise) return this._initPromise;

        this._initPromise = (async () => {
            try {
                const [appMod, rtdbMod] = await mpWithTimeout(
                    Promise.all([
                        import(MP_FIREBASE_APP_CDN),
                        import(MP_FIREBASE_RTDB_CDN)
                    ]),
                    MP_INIT_TIMEOUT_MS,
                    'Firebase RTDB CDN load'
                );
                const existingApps = appMod.getApps();
                const app = existingApps.length
                    ? appMod.getApp()
                    : appMod.initializeApp(MP_FIREBASE_CONFIG);
                const db = rtdbMod.getDatabase(app, MP_RTDB_URL);
                this._rtdb = { db, rtdbMod };
                return this._rtdb;
            } finally {
                this._initPromise = null;
            }
        })();

        return this._initPromise;
    }

    _clearTimers() {
        if (this._closeRoomTimer) {
            clearTimeout(this._closeRoomTimer);
            this._closeRoomTimer = null;
        }
    }

    _unsubscribeRtdb() {
        if (typeof this._roomUnsub === 'function') {
            try {
                this._roomUnsub();
            } catch (_) {}
        }
        this._roomUnsub = null;
    }

    _resetLocalState() {
        this._active = false;
        this._roomCode = null;
        this._isHost = false;
        this._spectatorHost = false;
        this._rematchUsed = false;
        this._lastSeenStartAt = 0;
        this._raceMinTs = 0;
        this._roomState = null;
        this._roomDisconnect = null;
        this._playerDisconnect = null;
        this._remoteBuffers.clear();
        this._aiBuffers.clear();
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;
        this._lastAiBroadcastTs = 0;
        this._aiFinishedBroadcasted.clear();

        this._localCustomPacks = new Map();
        this._rtdbLegacySchemaOnly = false;
        this._bc = null;
    }

    _ensureBroadcastChannel() {
        if (this._bc || typeof BroadcastChannel === 'undefined') return this._bc;
        try {
            const bc = new BroadcastChannel(MP_CUSTOM_PACK_CHANNEL);
            bc.onmessage = ev => {
                const msg = ev && ev.data;
                if (!msg || typeof msg !== 'object') return;
                const code = String(msg.code || '').trim();
                if (!MP_CODE_RE.test(code)) return;
                if (msg.type === 'custom_pack_sync') {
                    const clean = mpSanitizeCustomPack(msg.customPack);
                    if (!clean) return;
                    this._localCustomPacks.set(code, clean);
                    if (this._active && this._roomCode === code && this._roomState) {
                        this._roomState.gatePackId = 'custom_teacher';
                        this._roomState.customPack = clean;
                        this._notifyRoomListeners(this.getRoomState());
                    }
                } else if (msg.type === 'custom_pack_req') {
                    if (this._active && this._isHost && this._roomCode === code && this._localCustomPacks.has(code)) {
                        try {
                            bc.postMessage({
                                type: 'custom_pack_sync',
                                code,
                                customPack: this._localCustomPacks.get(code)
                            });
                        } catch (_) {}
                    }
                } else if (msg.type === 'custom_pack_clear') {
                    this._localCustomPacks.delete(code);
                }
            };
            this._bc = bc;
        } catch (_) {
            this._bc = null;
        }
        return this._bc;
    }

    _notifyRoomListeners(state) {
        this._roomListeners.forEach(fn => {
            try {
                fn(state);
            } catch (_) {}
        });
    }

    _ingestBufferMap(sourceObj, bufferMap, normalizeFn, skipId = null) {
        const entries = (sourceObj && typeof sourceObj === 'object') ? sourceObj : {};
        const nowRecv = Date.now();
        const activeIds = new Set();

        for (const id of Object.keys(entries)) {
            if (skipId && id === skipId) continue;
            activeIds.add(id);
            const norm = normalizeFn(entries[id]);
            if (
                this._roomState
                && this._roomState.status === 'racing'
                && this._raceMinTs > 0
                && norm.ts < this._raceMinTs
                && (norm.finished || norm.s > 25)
            ) {
                continue;
            }
            let buf = bufferMap.get(id);
            if (!buf) {
                buf = [];
                bufferMap.set(id, buf);
            }
            const last = buf.length ? buf[buf.length - 1] : null;
            const isRematchReset = Boolean(
                last && ((last.finished && !norm.finished) || (norm.lap < last.lap) || (last.s - norm.s > 25))
            );
            if (isRematchReset) {
                buf.length = 0;
            }

            const changed = !last
                || last.senderTs !== norm.ts
                || last.s !== norm.s
                || last.lat !== norm.lat
                || last.spd !== norm.spd
                || last.yaw !== norm.yaw
                || last.lap !== norm.lap
                || last.finished !== norm.finished;

            if (changed) {
                buf.push({
                    ...norm,
                    senderTs: norm.ts,
                    recvMs: nowRecv
                });
                if (buf.length > 8) {
                    buf.shift();
                }
            }
        }

        for (const existingId of Array.from(bufferMap.keys())) {
            if (!activeIds.has(existingId)) {
                bufferMap.delete(existingId);
            }
        }
    }

    _ingestRemotePlayers(playersObj) {
        this._ingestBufferMap(playersObj, this._remoteBuffers, mpNormalizeRemotePlayer, this._playerId);
    }

    _ingestRemoteAi(aiObj) {
        if (this._isHost) return;
        this._ingestBufferMap(aiObj, this._aiBuffers, mpNormalizeRemoteAi, null);
    }

    _subscribeToRoom(code) {
        this._unsubscribeRtdb();
        if (!this._rtdb || !code) return;
        const { db, rtdbMod } = this._rtdb;
        const roomRef = rtdbMod.ref(db, `rooms/${code}`);

        this._roomUnsub = rtdbMod.onValue(roomRef, snap => {
            const val = snap ? snap.val() : null;
            if (!val || typeof val !== 'object') {
                this._clearTimers();
                this._unsubscribeRtdb();
                this._resetLocalState();
                this._notifyRoomListeners(null);
                return;
            }

            const rawPackId = mpSanitizeGatePack(val.gatePackId);
            const rtdbCustomPack = rawPackId === 'custom_teacher' ? mpSanitizeCustomPack(val.customPack) : null;
            const cachedPack = !rtdbCustomPack ? (this._localCustomPacks.get(code) || null) : null;
            const cleanCustomPack = rtdbCustomPack || cachedPack;
            const resolvedPackId = cleanCustomPack
                ? 'custom_teacher'
                : ((rawPackId === 'custom_teacher') ? 'math_junior' : rawPackId);

            const normalizedRoom = {
                hostId: String(val.hostId || ''),
                laps: mpClampInt(val.laps || 3, 1, 20),
                status: val.status || 'lobby',
                startAt: Number(val.startAt) || 0,
                spectatorHost: Boolean(val.spectatorHost),
                stageId: String(val.stageId || 'borneo_classic'),
                weatherId: String(val.weatherId || 'dusk'),
                gatePackId: resolvedPackId,
                customPack: cleanCustomPack,
                aiCount: mpClampInt(val.aiCount !== undefined ? val.aiCount : 0, 0, MP_MAX_AI_PLAYERS),
                createdAt: Number(val.createdAt) || 0,
                players: (val.players && typeof val.players === 'object') ? { ...val.players } : {},
                aiPlayers: (val.aiPlayers && typeof val.aiPlayers === 'object') ? { ...val.aiPlayers } : {}
            };

            this._roomState = normalizedRoom;
            this._isHost = normalizedRoom.hostId === this._playerId;
            this._spectatorHost = Boolean(normalizedRoom.spectatorHost) && this._isHost;
            if (normalizedRoom.status === 'racing' && normalizedRoom.startAt > this._lastSeenStartAt) {
                this._lastSeenStartAt = normalizedRoom.startAt;
                this._raceMinTs = Date.now() - 1200;
                this._remoteBuffers.clear();
                this._aiBuffers.clear();
                this._aiFinishedBroadcasted.clear();
            }
            this._ingestRemotePlayers(normalizedRoom.players);
            if (!this._isHost) {
                this._ingestRemoteAi(normalizedRoom.aiPlayers);
            }
            this._notifyRoomListeners(this.getRoomState());
        }, err => {
            const tagged = mpTagRtdbError(err, `rooms/${code}`, 'onValue');
            console.warn('[MP]', tagged.mpPath, tagged.mpOp, tagged.code, tagged.message);
        });
    }

    async createRoom({
        driverName = MP_DEFAULT_DRIVER_NAME,
        carId = MP_DEFAULT_CAR_ID,
        laps = 3,
        spectatorHost = false,
        stageId = 'borneo_classic',
        weatherId = 'dusk',
        gatePackId = 'math_junior',
        customPack = null,
        aiCount = 5
    } = {}) {
        if (this._active) {
            await this.leaveRoom();
        }
        const { db, rtdbMod } = await this._ensureRtdb();

        let code = null;
        for (let attempt = 0; attempt < 6; attempt++) {
            const candidate = mpGenerateRoomCode();
            const candidatePath = `rooms/${candidate}`;
            let checkSnap;
            try {
                checkSnap = await mpWithTimeout(
                    rtdbMod.get(rtdbMod.ref(db, candidatePath)),
                    MP_OP_TIMEOUT_MS,
                    'Check room code'
                );
            } catch (err) {
                throw mpTagRtdbError(err, candidatePath, 'get');
            }
            if (!checkSnap.exists()) {
                code = candidate;
                break;
            }
        }
        if (!code) {
            throw new Error('Could not allocate unique 6-digit room code; please try again');
        }

        const isSpecHost = Boolean(spectatorHost);
        const rawPackId = mpSanitizeGatePack(gatePackId);
        const cleanCustomPack = rawPackId === 'custom_teacher' ? mpSanitizeCustomPack(customPack) : null;
        const resolvedPackId = (rawPackId === 'custom_teacher' && !cleanCustomPack) ? 'math_junior' : rawPackId;
        const rawStageId = mpSanitizeStr(stageId, 'borneo_classic', 40);
        const legacyStageFallback = MP_LEGACY_STAGE_MAP[rawStageId] || null;
        const initialStageId = (this._rtdbLegacySchemaOnly && legacyStageFallback) ? legacyStageFallback : rawStageId;
        const baseRoomData = {
            hostId: this._playerId,
            laps: mpClampInt(laps || 3, 1, 20),
            status: 'lobby',
            startAt: 0,
            spectatorHost: isSpecHost,
            stageId: initialStageId,
            weatherId: mpSanitizeStr(weatherId, 'dusk', 40),
            gatePackId: (cleanCustomPack && this._rtdbLegacySchemaOnly) ? 'math_junior' : resolvedPackId,
            aiCount: mpClampInt(aiCount !== undefined ? aiCount : 5, 0, MP_MAX_AI_PLAYERS),
            createdAt: Date.now()
        };
        const roomData = { ...baseRoomData };
        if (cleanCustomPack && !this._rtdbLegacySchemaOnly) {
            roomData.customPack = cleanCustomPack;
        }

        const roomPath = `rooms/${code}`;
        const roomRef = rtdbMod.ref(db, roomPath);
        let writtenRoomData = roomData;
        try {
            await mpWithTimeout(rtdbMod.set(roomRef, roomData), MP_OP_TIMEOUT_MS, 'Create room');
        } catch (err) {
            const tagged = mpTagRtdbError(err, roomPath, 'set');
            const msg = String((tagged && (tagged.code || tagged.message)) || '');
            const canFallback = (cleanCustomPack || legacyStageFallback) && /permission_denied|permission denied/i.test(msg);
            if (canFallback) {
                this._rtdbLegacySchemaOnly = true;
                const fallbackRoomData = {
                    ...baseRoomData,
                    stageId: legacyStageFallback || rawStageId,
                    gatePackId: cleanCustomPack ? 'math_junior' : resolvedPackId
                };
                try {
                    await mpWithTimeout(rtdbMod.set(roomRef, fallbackRoomData), MP_OP_TIMEOUT_MS, 'Create room');
                    writtenRoomData = fallbackRoomData;
                } catch (fallbackErr) {
                    throw mpTagRtdbError(fallbackErr, roomPath, 'set');
                }
            } else {
                throw tagged;
            }
        }

        if (cleanCustomPack) {
            const bc = this._ensureBroadcastChannel();
            this._localCustomPacks.set(code, cleanCustomPack);
            if (bc) {
                try {
                    bc.postMessage({ type: 'custom_pack_sync', code, customPack: cleanCustomPack });
                } catch (_) {}
            }
        }

        const roomDisc = rtdbMod.onDisconnect(roomRef);
        await roomDisc.remove().catch(err => {
            const tagged = mpTagRtdbError(err, roomPath, 'onDisconnect.remove');
            console.warn('[MP]', tagged.mpPath, tagged.mpOp, tagged.code);
        });
        this._roomDisconnect = roomDisc;

        const playersMap = {};
        if (!isSpecHost) {
            const hostPlayerNode = mpBuildInitialPlayerNode(driverName, carId, true);
            const playerPath = `rooms/${code}/players/${this._playerId}`;
            const playerRef = rtdbMod.ref(db, playerPath);
            try {
                await mpWithTimeout(rtdbMod.set(playerRef, hostPlayerNode), MP_OP_TIMEOUT_MS, 'Join host slot');
            } catch (err) {
                throw mpTagRtdbError(err, playerPath, 'set');
            }

            const playerDisc = rtdbMod.onDisconnect(playerRef);
            await playerDisc.remove().catch(err => {
                const tagged = mpTagRtdbError(err, playerPath, 'onDisconnect.remove');
                console.warn('[MP]', tagged.mpPath, tagged.mpOp, tagged.code);
            });
            this._playerDisconnect = playerDisc;
            playersMap[this._playerId] = hostPlayerNode;
        } else {
            this._playerDisconnect = null;
        }

        this._active = true;
        this._roomCode = code;
        this._isHost = true;
        this._spectatorHost = isSpecHost;
        this._rematchUsed = false;
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;
        this._roomState = {
            ...writtenRoomData,
            gatePackId: cleanCustomPack ? resolvedPackId : writtenRoomData.gatePackId,
            ...(cleanCustomPack ? { customPack: cleanCustomPack } : {}),
            players: playersMap,
            aiPlayers: {}
        };

        this._subscribeToRoom(code);

        return {
            code,
            roomState: this.getRoomState()
        };
    }

    async joinRoom(code, { driverName = MP_DEFAULT_DRIVER_NAME, carId = MP_DEFAULT_CAR_ID } = {}) {
        const cleanCode = String(code || '').trim();
        if (!MP_CODE_RE.test(cleanCode)) {
            throw new Error('Room code must be a 6-digit number');
        }

        if (this._active) {
            await this.leaveRoom();
        }
        const { db, rtdbMod } = await this._ensureRtdb();

        const roomPath = `rooms/${cleanCode}`;
        const roomRef = rtdbMod.ref(db, roomPath);
        let snap;
        try {
            snap = await mpWithTimeout(rtdbMod.get(roomRef), MP_OP_TIMEOUT_MS, 'Lookup room');
        } catch (err) {
            throw mpTagRtdbError(err, roomPath, 'get');
        }
        if (!snap.exists()) {
            throw new Error(`Room ${cleanCode} not found or already closed`);
        }

        const roomVal = snap.val();
        if (!roomVal || typeof roomVal !== 'object') {
            throw new Error(`Room ${cleanCode} is invalid`);
        }
        if (roomVal.status !== 'lobby') {
            throw new Error('Race has already started or finished');
        }

        const existingPlayers = (roomVal.players && typeof roomVal.players === 'object')
            ? roomVal.players
            : {};
        const otherPlayerCount = Object.keys(existingPlayers).filter(id => id !== this._playerId).length;
        if (otherPlayerCount >= MP_MAX_PLAYERS) {
            throw new Error('Room is full (6/6 players)');
        }

        const playerNode = mpBuildInitialPlayerNode(driverName, carId, false);
        const playerPath = `rooms/${cleanCode}/players/${this._playerId}`;
        const playerRef = rtdbMod.ref(db, playerPath);
        try {
            await mpWithTimeout(rtdbMod.set(playerRef, playerNode), MP_OP_TIMEOUT_MS, 'Join room');
        } catch (err) {
            throw mpTagRtdbError(err, playerPath, 'set');
        }

        const playerDisc = rtdbMod.onDisconnect(playerRef);
        await playerDisc.remove().catch(err => {
            const tagged = mpTagRtdbError(err, playerPath, 'onDisconnect.remove');
            console.warn('[MP]', tagged.mpPath, tagged.mpOp, tagged.code);
        });
        this._playerDisconnect = playerDisc;
        this._roomDisconnect = null;

        this._active = true;
        this._roomCode = cleanCode;
        this._isHost = roomVal.hostId === this._playerId;
        this._spectatorHost = Boolean(roomVal.spectatorHost) && this._isHost;
        this._rematchUsed = false;
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;
        const bc = this._ensureBroadcastChannel();
        const joinPackId = mpSanitizeGatePack(roomVal.gatePackId);
        const rtdbJoinCustomPack = joinPackId === 'custom_teacher' ? mpSanitizeCustomPack(roomVal.customPack) : null;
        if (!rtdbJoinCustomPack && bc) {
            try {
                bc.postMessage({ type: 'custom_pack_req', code: cleanCode });
            } catch (_) {}
        }
        const joinCustomPack = rtdbJoinCustomPack || this._localCustomPacks.get(cleanCode) || null;
        this._roomState = {
            hostId: String(roomVal.hostId || ''),
            laps: mpClampInt(roomVal.laps || 3, 1, 20),
            status: roomVal.status || 'lobby',
            startAt: Number(roomVal.startAt) || 0,
            spectatorHost: Boolean(roomVal.spectatorHost),
            stageId: String(roomVal.stageId || 'borneo_classic'),
            weatherId: String(roomVal.weatherId || 'dusk'),
            gatePackId: joinCustomPack ? 'custom_teacher' : ((joinPackId === 'custom_teacher') ? 'math_junior' : joinPackId),
            customPack: joinCustomPack,
            aiCount: mpClampInt(roomVal.aiCount !== undefined ? roomVal.aiCount : 0, 0, MP_MAX_AI_PLAYERS),
            createdAt: Number(roomVal.createdAt) || 0,
            players: {
                ...existingPlayers,
                [this._playerId]: playerNode
            },
            aiPlayers: (roomVal.aiPlayers && typeof roomVal.aiPlayers === 'object') ? { ...roomVal.aiPlayers } : {}
        };

        this._ingestRemotePlayers(this._roomState.players);
        if (!this._isHost) {
            this._ingestRemoteAi(this._roomState.aiPlayers);
        }
        this._subscribeToRoom(cleanCode);

        return {
            code: cleanCode,
            roomState: this.getRoomState()
        };
    }

    async leaveRoom() {
        this._clearTimers();
        this._unsubscribeRtdb();

        const code = this._roomCode;
        const wasHost = this._isHost;
        const wasSpectator = this._spectatorHost;
        const lastState = this._roomState;
        const rtdb = this._rtdb;
        const playerDisc = this._playerDisconnect;
        const roomDisc = this._roomDisconnect;

        this._resetLocalState();

        if (code) {
            this._localCustomPacks.delete(code);
            if (wasHost && this._bc) {
                try {
                    this._bc.postMessage({ type: 'custom_pack_clear', code });
                } catch (_) {}
            }
        }

        if (!code || !rtdb) return;

        const { db, rtdbMod } = rtdb;
        try {
            if (playerDisc && typeof playerDisc.cancel === 'function') {
                await playerDisc.cancel().catch(() => {});
            }
            if (roomDisc && typeof roomDisc.cancel === 'function') {
                await roomDisc.cancel().catch(() => {});
            }

            const roomRef = rtdbMod.ref(db, `rooms/${code}`);
            if (wasHost) {
                await rtdbMod.remove(roomRef).catch(() => {});
                return;
            }

            if (!wasSpectator) {
                const playerRef = rtdbMod.ref(db, `rooms/${code}/players/${this._playerId}`);
                await rtdbMod.remove(playerRef).catch(() => {});
            }

            const playersSnap = await rtdbMod.get(rtdbMod.ref(db, `rooms/${code}/players`)).catch(() => null);
            if (playersSnap) {
                const remaining = playersSnap.exists() ? playersSnap.val() : null;
                const remainingCount = (remaining && typeof remaining === 'object')
                    ? Object.keys(remaining).length
                    : 0;
                if (remainingCount === 0) {
                    await rtdbMod.remove(roomRef).catch(() => {});
                }
            } else if (lastState && lastState.players) {
                const others = Object.keys(lastState.players).filter(id => id !== this._playerId);
                if (others.length === 0) {
                    await rtdbMod.remove(roomRef).catch(() => {});
                }
            }
        } catch (_) {
            // Ignore cleanup network errors
        }
    }

    async closeRoomAfterRace(immediate = false) {
        if (!this._active || !this._isHost || !this._roomCode || !this._rtdb) {
            return false;
        }
        if (this._closeRoomTimer) {
            clearTimeout(this._closeRoomTimer);
            this._closeRoomTimer = null;
        }

        const code = this._roomCode;
        const { db, rtdbMod } = this._rtdb;
        const roomRef = rtdbMod.ref(db, `rooms/${code}`);

        if (immediate) {
            this._localCustomPacks.delete(code);
            if (this._bc) {
                try {
                    this._bc.postMessage({ type: 'custom_pack_clear', code });
                } catch (_) {}
            }
            try {
                await rtdbMod.remove(roomRef);
            } catch (_) {}
            return true;
        }

        try {
            await rtdbMod.update(roomRef, { status: 'finished' });
        } catch (_) {}

        const delayMs = this._rematchUsed ? MP_ROOM_CLOSE_DELAY_MS : MP_REMATCH_IDLE_CLOSE_MS;
        this._closeRoomTimer = setTimeout(() => {
            this._closeRoomTimer = null;
            this._localCustomPacks.delete(code);
            if (this._bc) {
                try {
                    this._bc.postMessage({ type: 'custom_pack_clear', code });
                } catch (_) {}
            }
            if (!this._rtdb || this._roomCode !== code) return;
            try {
                const { db: curDb, rtdbMod: curMod } = this._rtdb;
                const p = curMod.remove(curMod.ref(curDb, `rooms/${code}`));
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch (_) {}
        }, delayMs);

        return true;
    }

    canRematch() {
        return Boolean(this.isActive() && this.isHost() && !this._rematchUsed);
    }

    async resetLocalPlayerForRematch() {
        this._remoteBuffers.clear();
        this._aiBuffers.clear();
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;

        if (!this._active || !this._rtdb || !this._roomCode || this._spectatorHost) {
            return false;
        }
        const { db, rtdbMod } = this._rtdb;
        const playerPath = `rooms/${this._roomCode}/players/${this._playerId}`;
        const playerRef = rtdbMod.ref(db, playerPath);
        const resetFields = {
            s: 0,
            lat: 0,
            spd: 0,
            yaw: 0,
            nitro: 0,
            lap: 1,
            finished: false,
            finishTime: 0,
            ready: true,
            ts: Date.now()
        };
        try {
            await mpWithTimeout(rtdbMod.update(playerRef, resetFields), MP_OP_TIMEOUT_MS, 'Reset player for rematch');
        } catch (err) {
            throw mpTagRtdbError(err, playerPath, 'update');
        }
        if (this._roomState && this._roomState.players && this._roomState.players[this._playerId]) {
            this._roomState.players[this._playerId] = {
                ...this._roomState.players[this._playerId],
                ...resetFields
            };
        }
        return true;
    }

    async requestRematch(aiRosterList = null) {
        if (!this.canRematch() || !this._rtdb || !this._roomCode) {
            return false;
        }
        if (this._closeRoomTimer) {
            clearTimeout(this._closeRoomTimer);
            this._closeRoomTimer = null;
        }

        this._rematchUsed = true;
        this._remoteBuffers.clear();
        this._aiBuffers.clear();
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;
        this._lastAiBroadcastTs = 0;
        this._aiFinishedBroadcasted.clear();

        const { db, rtdbMod } = this._rtdb;
        if (!this._spectatorHost) {
            const playerPath = `rooms/${this._roomCode}/players/${this._playerId}`;
            const playerRef = rtdbMod.ref(db, playerPath);
            const resetFields = {
                s: 0,
                lat: 0,
                spd: 0,
                yaw: 0,
                nitro: 0,
                lap: 1,
                finished: false,
                finishTime: 0,
                ready: true,
                ts: Date.now()
            };
            try {
                await mpWithTimeout(rtdbMod.update(playerRef, resetFields), MP_OP_TIMEOUT_MS, 'Reset host for rematch');
            } catch (err) {
                throw mpTagRtdbError(err, playerPath, 'update');
            }
        }

        const startAt = Date.now() + 3400;
        this._raceMinTs = Date.now() - 1000;
        this._lastSeenStartAt = startAt;
        const roomPath = `rooms/${this._roomCode}`;
        const roomRef = rtdbMod.ref(db, roomPath);
        const rematchUpdate = { status: 'racing', startAt };
        if (Array.isArray(aiRosterList)) {
            const resetAiMap = {};
            aiRosterList.slice(0, MP_MAX_AI_PLAYERS).forEach((entry, idx) => {
                if (!entry || typeof entry !== 'object') return;
                const cleanBotId = mpSanitizeStr(entry.botId, `ai_${idx + 1}`, 40);
                resetAiMap[cleanBotId] = mpBuildInitialAiNode(entry.driverName || `AI BOT ${idx + 1}`, entry.carId);
            });
            const finalAiCount = Object.keys(resetAiMap).length;
            rematchUpdate.aiCount = finalAiCount;
            rematchUpdate.aiPlayers = finalAiCount > 0 ? resetAiMap : null;
            if (this._roomState) {
                this._roomState.aiCount = finalAiCount;
                this._roomState.aiPlayers = finalAiCount > 0 ? resetAiMap : {};
            }
        } else {
            const existingAi = (this._roomState && this._roomState.aiPlayers && typeof this._roomState.aiPlayers === 'object')
                ? this._roomState.aiPlayers
                : null;
            const targetCount = this._roomState
                ? mpClampInt(this._roomState.aiCount !== undefined ? this._roomState.aiCount : 0, 0, MP_MAX_AI_PLAYERS)
                : 0;
            if (existingAi && Object.keys(existingAi).length > 0) {
                const resetAiMap = {};
                Object.keys(existingAi).sort().slice(0, targetCount).forEach((botId, idx) => {
                    const prevBot = existingAi[botId] || {};
                    const cleanBotId = mpSanitizeStr(botId, `ai_${idx + 1}`, 40);
                    resetAiMap[cleanBotId] = mpBuildInitialAiNode(prevBot.driverName || `AI BOT ${idx + 1}`, prevBot.carId);
                });
                const finalAiCount = Object.keys(resetAiMap).length;
                rematchUpdate.aiCount = finalAiCount;
                rematchUpdate.aiPlayers = finalAiCount > 0 ? resetAiMap : null;
                this._roomState.aiCount = finalAiCount;
                this._roomState.aiPlayers = finalAiCount > 0 ? resetAiMap : {};
            }
        }
        try {
            await mpWithTimeout(
                rtdbMod.update(roomRef, rematchUpdate),
                MP_OP_TIMEOUT_MS,
                'Start rematch'
            );
        } catch (err) {
            throw mpTagRtdbError(err, roomPath, 'update');
        }
        return true;
    }

    async setReady(isReady) {
        if (!this._active || !this._rtdb || !this._roomCode || this._spectatorHost) {
            return false;
        }
        const { db, rtdbMod } = this._rtdb;
        const playerPath = `rooms/${this._roomCode}/players/${this._playerId}`;
        const playerRef = rtdbMod.ref(db, playerPath);
        const readyBool = Boolean(isReady);
        const ts = Date.now();
        try {
            await mpWithTimeout(rtdbMod.update(playerRef, { ready: readyBool, ts }), MP_OP_TIMEOUT_MS, 'Update ready');
        } catch (err) {
            throw mpTagRtdbError(err, playerPath, 'update');
        }
        if (this._roomState && this._roomState.players && this._roomState.players[this._playerId]) {
            this._roomState.players[this._playerId].ready = readyBool;
            this._roomState.players[this._playerId].ts = ts;
        }
        return true;
    }

    async updateLobbyCar(carId) {
        if (!this._active || !this._rtdb || !this._roomCode || this._spectatorHost) {
            return false;
        }
        const { db, rtdbMod } = this._rtdb;
        const playerPath = `rooms/${this._roomCode}/players/${this._playerId}`;
        const playerRef = rtdbMod.ref(db, playerPath);
        const cleanCarId = mpSanitizeStr(carId, MP_DEFAULT_CAR_ID, 40);
        const ts = Date.now();
        try {
            await mpWithTimeout(rtdbMod.update(playerRef, { carId: cleanCarId, ts }), MP_OP_TIMEOUT_MS, 'Update lobby car');
        } catch (err) {
            throw mpTagRtdbError(err, playerPath, 'update');
        }
        if (this._roomState && this._roomState.players && this._roomState.players[this._playerId]) {
            this._roomState.players[this._playerId].carId = cleanCarId;
            this._roomState.players[this._playerId].ts = ts;
        }
        return true;
    }

    async startMatch(aiRosterList = []) {
        if (!this._active || !this._isHost || !this._rtdb || !this._roomCode) {
            return false;
        }
        if (this._closeRoomTimer) {
            clearTimeout(this._closeRoomTimer);
            this._closeRoomTimer = null;
        }
        this._remoteBuffers.clear();
        this._aiBuffers.clear();
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;
        this._lastAiBroadcastTs = 0;
        this._aiFinishedBroadcasted.clear();

        const aiPlayersMap = {};
        if (Array.isArray(aiRosterList)) {
            aiRosterList.slice(0, MP_MAX_AI_PLAYERS).forEach((entry, idx) => {
                if (!entry || typeof entry !== 'object') return;
                const cleanBotId = mpSanitizeStr(entry.botId, `ai_${idx + 1}`, 40);
                aiPlayersMap[cleanBotId] = mpBuildInitialAiNode(entry.driverName || `AI BOT ${idx + 1}`, entry.carId);
            });
        }
        const finalAiCount = Object.keys(aiPlayersMap).length;

        const { db, rtdbMod } = this._rtdb;
        const roomPath = `rooms/${this._roomCode}`;
        const roomRef = rtdbMod.ref(db, roomPath);
        const startAt = Date.now() + 3400;
        this._raceMinTs = Date.now() - 1000;
        this._lastSeenStartAt = startAt;
        const matchUpdate = {
            status: 'racing',
            startAt,
            aiCount: finalAiCount,
            aiPlayers: finalAiCount > 0 ? aiPlayersMap : null
        };
        if (this._roomState) {
            this._roomState.aiCount = finalAiCount;
            this._roomState.aiPlayers = finalAiCount > 0 ? aiPlayersMap : {};
        }
        try {
            await mpWithTimeout(
                rtdbMod.update(roomRef, matchUpdate),
                MP_OP_TIMEOUT_MS,
                'Start match'
            );
        } catch (err) {
            throw mpTagRtdbError(err, roomPath, 'update');
        }
        return true;
    }

    broadcastState(payload) {
        if (!this._active || !this._rtdb || !this._roomCode || this._spectatorHost || !payload) {
            return false;
        }
        const now = Date.now();
        const isFinished = Boolean(payload.finished);
        const finishedTransition = isFinished && !this._lastBroadcastFinished;
        if (!finishedTransition && (now - this._lastBroadcastTs) < MP_BROADCAST_INTERVAL_MS) {
            return false;
        }
        this._lastBroadcastTs = now;
        this._lastBroadcastFinished = isFinished;

        const rawLat = payload.lateral !== undefined ? payload.lateral : payload.lat;
        const rawSpd = payload.speed !== undefined ? payload.speed : payload.spd;
        const rawNitro = payload.nitroState !== undefined ? payload.nitroState : payload.nitro;

        const packet = {
            s: mpRoundClamp(payload.s, -50, 250000),
            lat: mpRoundClamp(rawLat, -60, 60),
            spd: mpRoundClamp(rawSpd, -30, 160),
            yaw: mpRoundClamp(payload.yaw, -2, 2),
            nitro: mpClampInt(rawNitro, 0, 2),
            lap: mpClampInt(payload.lap !== undefined ? payload.lap : 1, 1, 21),
            finished: isFinished,
            finishTime: mpRoundClamp(payload.finishTime, 0, 36000),
            ts: now
        };

        const { db, rtdbMod } = this._rtdb;
        const playerRef = rtdbMod.ref(db, `rooms/${this._roomCode}/players/${this._playerId}`);
        try {
            const p = rtdbMod.update(playerRef, packet);
            if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (_) {
            return false;
        }
        return true;
    }

    broadcastAiStates(aiStateMap) {
        if (!this._active || !this._isHost || !this._rtdb || !this._roomCode || !aiStateMap || typeof aiStateMap !== 'object') {
            return false;
        }
        const keys = Object.keys(aiStateMap);
        if (keys.length === 0) return false;

        const now = Date.now();
        let hasFinishTransition = false;
        for (let i = 0; i < keys.length; i++) {
            const botId = keys[i];
            const pkt = aiStateMap[botId];
            if (pkt && Boolean(pkt.finished) && !this._aiFinishedBroadcasted.has(botId)) {
                hasFinishTransition = true;
                break;
            }
        }
        if (!hasFinishTransition && (now - this._lastAiBroadcastTs) < MP_AI_BROADCAST_INTERVAL_MS) {
            return false;
        }
        this._lastAiBroadcastTs = now;

        const patch = {};
        for (let i = 0; i < keys.length; i++) {
            const rawBotId = keys[i];
            const payload = aiStateMap[rawBotId];
            if (!payload || typeof payload !== 'object') continue;
            const botId = mpSanitizeStr(rawBotId, '', 40);
            if (!botId) continue;
            const isFinished = Boolean(payload.finished);
            if (isFinished) {
                this._aiFinishedBroadcasted.add(botId);
            }
            const rawLat = payload.lateral !== undefined ? payload.lateral : payload.lat;
            const rawSpd = payload.speed !== undefined ? payload.speed : payload.spd;
            const rawNitro = payload.nitroState !== undefined ? payload.nitroState : payload.nitro;
            patch[`${botId}/s`] = mpRoundClamp(payload.s, -50, 250000);
            patch[`${botId}/lat`] = mpRoundClamp(rawLat, -60, 60);
            patch[`${botId}/spd`] = mpRoundClamp(rawSpd, -30, 160);
            patch[`${botId}/yaw`] = mpRoundClamp(payload.yaw, -2, 2);
            patch[`${botId}/nitro`] = mpClampInt(rawNitro, 0, 2);
            patch[`${botId}/lap`] = mpClampInt(payload.lap !== undefined ? payload.lap : 1, 1, 21);
            patch[`${botId}/finished`] = isFinished;
            patch[`${botId}/finishTime`] = mpRoundClamp(payload.finishTime, 0, 36000);
            patch[`${botId}/ts`] = now;
        }
        if (Object.keys(patch).length === 0) return false;

        const { db, rtdbMod } = this._rtdb;
        const aiPath = `rooms/${this._roomCode}/aiPlayers`;
        const aiRef = rtdbMod.ref(db, aiPath);
        try {
            const p = rtdbMod.update(aiRef, patch);
            if (p && typeof p.catch === 'function') {
                p.catch(err => {
                    const tagged = mpTagRtdbError(err, aiPath, 'update');
                    console.warn('[MP]', tagged.mpPath, tagged.mpOp, tagged.code);
                });
            }
        } catch (_) {
            return false;
        }
        return true;
    }

    _interpolateRemoteMap(sourceObj, bufferMap, normalizeFn, nowMs, skipId = null, includeReady = true) {
        const out = {};
        if (!sourceObj || typeof sourceObj !== 'object') return out;

        const epochNow = mpToEpochMs(nowMs);
        const renderMs = epochNow - MP_INTERP_DELAY_MS;

        for (const id of Object.keys(sourceObj)) {
            if (skipId && id === skipId) continue;
            const buf = bufferMap.get(id);
            if (!buf || buf.length === 0) {
                const fallback = normalizeFn(sourceObj[id]);
                const isStalePreRematch = Boolean(
                    this._roomState
                    && this._roomState.status === 'racing'
                    && this._raceMinTs > 0
                    && fallback.ts < this._raceMinTs
                    && (fallback.finished || fallback.s > 25)
                );
                out[id] = {
                    id,
                    driverName: fallback.driverName,
                    carId: fallback.carId,
                    ...(includeReady ? { ready: fallback.ready } : {}),
                    s: isStalePreRematch ? 0 : fallback.s,
                    lat: isStalePreRematch ? 0 : fallback.lat,
                    lateral: isStalePreRematch ? 0 : fallback.lat,
                    spd: isStalePreRematch ? 0 : fallback.spd,
                    speed: isStalePreRematch ? 0 : fallback.spd,
                    yaw: isStalePreRematch ? 0 : fallback.yaw,
                    nitro: isStalePreRematch ? 0 : fallback.nitro,
                    nitroState: isStalePreRematch ? 0 : fallback.nitro,
                    lap: isStalePreRematch ? 1 : fallback.lap,
                    finished: isStalePreRematch ? false : fallback.finished,
                    finishTime: isStalePreRematch ? 0 : fallback.finishTime,
                    ts: fallback.ts,
                    stale: false
                };
                continue;
            }

            const latest = buf[buf.length - 1];
            let s = latest.s;
            let lat = latest.lat;
            let spd = latest.spd;
            let yaw = latest.yaw;
            let nitro = latest.nitro;
            let lap = latest.lap;
            let finished = latest.finished;
            let finishTime = latest.finishTime;

            let bracketed = false;
            for (let i = 0; i < buf.length - 1; i++) {
                const prev = buf[i];
                const next = buf[i + 1];
                if (renderMs >= prev.recvMs && renderMs <= next.recvMs) {
                    bracketed = true;
                    const span = Math.max(1, next.recvMs - prev.recvMs);
                    const alpha = mpClamp((renderMs - prev.recvMs) / span, 0, 1);

                    if (Math.abs(next.s - prev.s) > 1000) {
                        s = next.s;
                    } else {
                        s = prev.s + (next.s - prev.s) * alpha;
                    }
                    lat = prev.lat + (next.lat - prev.lat) * alpha;
                    spd = prev.spd + (next.spd - prev.spd) * alpha;
                    yaw = prev.yaw + (next.yaw - prev.yaw) * alpha;
                    nitro = alpha < 0.5 ? prev.nitro : next.nitro;
                    lap = next.lap;
                    finished = next.finished;
                    finishTime = next.finishTime;
                    break;
                }
            }

            if (!bracketed) {
                if (renderMs < buf[0].recvMs) {
                    const first = buf[0];
                    s = first.s;
                    lat = first.lat;
                    spd = first.spd;
                    yaw = first.yaw;
                    nitro = first.nitro;
                    lap = first.lap;
                    finished = first.finished;
                    finishTime = first.finishTime;
                } else {
                    const dt = latest.finished
                        ? 0
                        : mpClamp((renderMs - latest.recvMs) / 1000, 0, MP_MAX_DEAD_RECKON_S);
                    s = latest.s + latest.spd * dt;
                }
            }

            out[id] = {
                id,
                driverName: latest.driverName,
                carId: latest.carId,
                ...(includeReady ? { ready: latest.ready } : {}),
                s,
                lat,
                lateral: lat,
                spd,
                speed: spd,
                yaw,
                nitro,
                nitroState: nitro,
                lap,
                finished,
                finishTime,
                ts: latest.senderTs,
                stale: (epochNow - latest.recvMs) > 3500
            };
        }

        return out;
    }

    getRemoteStates(nowMs) {
        if (!this._active || !this._roomState || !this._roomState.players) {
            return {};
        }
        return this._interpolateRemoteMap(
            this._roomState.players,
            this._remoteBuffers,
            mpNormalizeRemotePlayer,
            nowMs,
            this._playerId,
            true
        );
    }

    getRemoteAiStates(nowMs) {
        if (!this._active || this._isHost || !this._roomState || !this._roomState.aiPlayers) {
            return {};
        }
        return this._interpolateRemoteMap(
            this._roomState.aiPlayers,
            this._aiBuffers,
            mpNormalizeRemoteAi,
            nowMs,
            null,
            false
        );
    }

    onRoomUpdate(fn) {
        if (typeof fn !== 'function') return () => {};
        this._roomListeners.add(fn);
        return () => this._roomListeners.delete(fn);
    }

    isActive() {
        return Boolean(this._active && this._roomCode);
    }

    isHost() {
        return Boolean(this._active && this._isHost);
    }

    isSpectatorHost() {
        return Boolean(this._active && this._isHost && this._spectatorHost);
    }

    getRoomState() {
        if (!this._roomState) return null;
        return {
            ...this._roomState,
            players: { ...(this._roomState.players || {}) },
            aiPlayers: { ...(this._roomState.aiPlayers || {}) }
        };
    }

    getPlayerId() {
        return this._playerId;
    }

    getRoomCode() {
        return this._roomCode;
    }
}

export const multiplayerSession = new MpMultiplayerSession();
