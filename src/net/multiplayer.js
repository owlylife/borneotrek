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
const MP_INTERP_DELAY_MS = 90;
const MP_MAX_DEAD_RECKON_S = 0.45;
const MP_ROOM_CLOSE_DELAY_MS = 12000;
const MP_REMATCH_IDLE_CLOSE_MS = 60000;
const MP_MAX_PLAYERS = 6;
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

        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;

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
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;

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

    _ingestRemotePlayers(playersObj) {
        const players = (playersObj && typeof playersObj === 'object') ? playersObj : {};
        const nowRecv = Date.now();
        const activeIds = new Set();

        for (const id of Object.keys(players)) {
            if (id === this._playerId) continue;
            activeIds.add(id);
            const norm = mpNormalizeRemotePlayer(players[id]);
            if (
                this._roomState
                && this._roomState.status === 'racing'
                && this._raceMinTs > 0
                && norm.ts < this._raceMinTs
                && (norm.finished || norm.s > 25)
            ) {
                continue;
            }
            let buf = this._remoteBuffers.get(id);
            if (!buf) {
                buf = [];
                this._remoteBuffers.set(id, buf);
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

        for (const existingId of Array.from(this._remoteBuffers.keys())) {
            if (!activeIds.has(existingId)) {
                this._remoteBuffers.delete(existingId);
            }
        }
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
                players: (val.players && typeof val.players === 'object') ? { ...val.players } : {}
            };

            this._roomState = normalizedRoom;
            this._isHost = normalizedRoom.hostId === this._playerId;
            this._spectatorHost = Boolean(normalizedRoom.spectatorHost) && this._isHost;
            if (normalizedRoom.status === 'racing' && normalizedRoom.startAt > this._lastSeenStartAt) {
                this._lastSeenStartAt = normalizedRoom.startAt;
                this._raceMinTs = Date.now() - 1200;
                this._remoteBuffers.clear();
            }
            this._ingestRemotePlayers(normalizedRoom.players);
            this._notifyRoomListeners(this.getRoomState());
        }, () => {
            // Gracefully ignore listener errors on teardown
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
        customPack = null
    } = {}) {
        if (this._active) {
            await this.leaveRoom();
        }
        const { db, rtdbMod } = await this._ensureRtdb();

        let code = null;
        for (let attempt = 0; attempt < 6; attempt++) {
            const candidate = mpGenerateRoomCode();
            const checkSnap = await mpWithTimeout(
                rtdbMod.get(rtdbMod.ref(db, `rooms/${candidate}`)),
                MP_OP_TIMEOUT_MS,
                'Check room code'
            );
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
        const baseRoomData = {
            hostId: this._playerId,
            laps: mpClampInt(laps || 3, 1, 20),
            status: 'lobby',
            startAt: 0,
            spectatorHost: isSpecHost,
            stageId: mpSanitizeStr(stageId, 'borneo_classic', 40),
            weatherId: mpSanitizeStr(weatherId, 'dusk', 40),
            gatePackId: (cleanCustomPack && this._rtdbLegacySchemaOnly) ? 'math_junior' : resolvedPackId
        };
        const roomData = { ...baseRoomData };
        if (cleanCustomPack && !this._rtdbLegacySchemaOnly) {
            roomData.customPack = cleanCustomPack;
        }

        const roomRef = rtdbMod.ref(db, `rooms/${code}`);
        try {
            await mpWithTimeout(rtdbMod.set(roomRef, roomData), MP_OP_TIMEOUT_MS, 'Create room');
        } catch (err) {
            const msg = String((err && (err.code || err.message)) || '');
            if (cleanCustomPack && /permission_denied|permission denied/i.test(msg)) {
                this._rtdbLegacySchemaOnly = true;
                const fallbackRoomData = { ...baseRoomData, gatePackId: 'math_junior' };
                await mpWithTimeout(rtdbMod.set(roomRef, fallbackRoomData), MP_OP_TIMEOUT_MS, 'Create room');
            } else {
                throw err;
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
        await roomDisc.remove().catch(() => {});
        this._roomDisconnect = roomDisc;

        const playersMap = {};
        if (!isSpecHost) {
            const hostPlayerNode = mpBuildInitialPlayerNode(driverName, carId, true);
            const playerRef = rtdbMod.ref(db, `rooms/${code}/players/${this._playerId}`);
            await mpWithTimeout(rtdbMod.set(playerRef, hostPlayerNode), MP_OP_TIMEOUT_MS, 'Join host slot');

            const playerDisc = rtdbMod.onDisconnect(playerRef);
            await playerDisc.remove().catch(() => {});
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
            ...roomData,
            gatePackId: resolvedPackId,
            ...(cleanCustomPack ? { customPack: cleanCustomPack } : {}),
            players: playersMap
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

        const roomRef = rtdbMod.ref(db, `rooms/${cleanCode}`);
        const snap = await mpWithTimeout(rtdbMod.get(roomRef), MP_OP_TIMEOUT_MS, 'Lookup room');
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
        const playerRef = rtdbMod.ref(db, `rooms/${cleanCode}/players/${this._playerId}`);
        await mpWithTimeout(rtdbMod.set(playerRef, playerNode), MP_OP_TIMEOUT_MS, 'Join room');

        const playerDisc = rtdbMod.onDisconnect(playerRef);
        await playerDisc.remove().catch(() => {});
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
            players: {
                ...existingPlayers,
                [this._playerId]: playerNode
            }
        };

        this._ingestRemotePlayers(this._roomState.players);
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
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;

        if (!this._active || !this._rtdb || !this._roomCode || this._spectatorHost) {
            return false;
        }
        const { db, rtdbMod } = this._rtdb;
        const playerRef = rtdbMod.ref(db, `rooms/${this._roomCode}/players/${this._playerId}`);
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
        await mpWithTimeout(rtdbMod.update(playerRef, resetFields), MP_OP_TIMEOUT_MS, 'Reset player for rematch');
        if (this._roomState && this._roomState.players && this._roomState.players[this._playerId]) {
            this._roomState.players[this._playerId] = {
                ...this._roomState.players[this._playerId],
                ...resetFields
            };
        }
        return true;
    }

    async requestRematch() {
        if (!this.canRematch() || !this._rtdb || !this._roomCode) {
            return false;
        }
        if (this._closeRoomTimer) {
            clearTimeout(this._closeRoomTimer);
            this._closeRoomTimer = null;
        }

        this._rematchUsed = true;
        this._remoteBuffers.clear();
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;

        const { db, rtdbMod } = this._rtdb;
        if (!this._spectatorHost) {
            const playerRef = rtdbMod.ref(db, `rooms/${this._roomCode}/players/${this._playerId}`);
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
            await mpWithTimeout(rtdbMod.update(playerRef, resetFields), MP_OP_TIMEOUT_MS, 'Reset host for rematch');
        }

        const startAt = Date.now() + 3400;
        this._raceMinTs = Date.now() - 1000;
        this._lastSeenStartAt = startAt;
        const roomRef = rtdbMod.ref(db, `rooms/${this._roomCode}`);
        await mpWithTimeout(
            rtdbMod.update(roomRef, { status: 'racing', startAt }),
            MP_OP_TIMEOUT_MS,
            'Start rematch'
        );
        return true;
    }

    async setReady(isReady) {
        if (!this._active || !this._rtdb || !this._roomCode || this._spectatorHost) {
            return false;
        }
        const { db, rtdbMod } = this._rtdb;
        const playerRef = rtdbMod.ref(db, `rooms/${this._roomCode}/players/${this._playerId}`);
        const readyBool = Boolean(isReady);
        const ts = Date.now();
        await mpWithTimeout(rtdbMod.update(playerRef, { ready: readyBool, ts }), MP_OP_TIMEOUT_MS, 'Update ready');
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
        const playerRef = rtdbMod.ref(db, `rooms/${this._roomCode}/players/${this._playerId}`);
        const cleanCarId = mpSanitizeStr(carId, MP_DEFAULT_CAR_ID, 40);
        const ts = Date.now();
        await mpWithTimeout(rtdbMod.update(playerRef, { carId: cleanCarId, ts }), MP_OP_TIMEOUT_MS, 'Update lobby car');
        if (this._roomState && this._roomState.players && this._roomState.players[this._playerId]) {
            this._roomState.players[this._playerId].carId = cleanCarId;
            this._roomState.players[this._playerId].ts = ts;
        }
        return true;
    }

    async startMatch() {
        if (!this._active || !this._isHost || !this._rtdb || !this._roomCode) {
            return false;
        }
        if (this._closeRoomTimer) {
            clearTimeout(this._closeRoomTimer);
            this._closeRoomTimer = null;
        }
        this._remoteBuffers.clear();
        this._lastBroadcastTs = 0;
        this._lastBroadcastFinished = false;

        const { db, rtdbMod } = this._rtdb;
        const roomRef = rtdbMod.ref(db, `rooms/${this._roomCode}`);
        const startAt = Date.now() + 3400;
        this._raceMinTs = Date.now() - 1000;
        this._lastSeenStartAt = startAt;
        await mpWithTimeout(
            rtdbMod.update(roomRef, { status: 'racing', startAt }),
            MP_OP_TIMEOUT_MS,
            'Start match'
        );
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

    getRemoteStates(nowMs) {
        const out = {};
        if (!this._active || !this._roomState || !this._roomState.players) {
            return out;
        }

        const epochNow = mpToEpochMs(nowMs);
        const renderMs = epochNow - MP_INTERP_DELAY_MS;
        const players = this._roomState.players;

        for (const id of Object.keys(players)) {
            if (id === this._playerId) continue;
            const buf = this._remoteBuffers.get(id);
            if (!buf || buf.length === 0) {
                const fallback = mpNormalizeRemotePlayer(players[id]);
                const isStalePreRematch = Boolean(
                    this._roomState.status === 'racing'
                    && this._raceMinTs > 0
                    && fallback.ts < this._raceMinTs
                    && (fallback.finished || fallback.s > 25)
                );
                out[id] = {
                    id,
                    driverName: fallback.driverName,
                    carId: fallback.carId,
                    ready: fallback.ready,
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
                ready: latest.ready,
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
            players: { ...(this._roomState.players || {}) }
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
