import { EngineSynth, ENGINE_ACOUSTIC_PROFILES } from './EngineSynth.js';
import {
    LOBBY_MUSIC_Controller,
    LOBBY_MUSIC_loadPrefs,
    LOBBY_MUSIC_savePrefs
} from './lobbyMusic.js';

/* ============================================================================
   BORNEOTREK — PURE NATIVE WEB AUDIO API COORDINATOR & PROCEDURAL GAME SFX
   Wraps EngineSynth (discrete 4-stroke combustion-pulse synthesizer) plus 100%
   procedural river splash, gravel crunch, tire slip, nitro whoosh & UI SFX.
   ============================================================================ */

export class BorneoAudio {
    constructor() {
        this.enabled = true;
        this.initialized = false;
        this._initPromise = null;
        this._gesturesBound = false;
        this._silentUnlocked = false;
        this._maybeUnbindUnlock = null;

        this.ctx = null;
        this.compressor = null;
        this.limiter = null;
        this.masterGain = null;
        this.engineGain = null;
        this.envGain = null;
        this._engineVolume = 1.0;
        this._envVolume = 1.0;
        this.noiseBuffer = null;

        // Discrete cylinder firing combustion synthesizer
        this.engineSynth = new EngineSynth();
        this.currentSpec = null;

        // Zero-asset procedural warm low-mid lobby music loop
        this.lobbyMusic = new LOBBY_MUSIC_Controller();

        // Continuous procedural nitro afterburner nodes
        this.nitroSource = null;
        this.nitroBandpass = null;
        this.nitroSubOsc = null;
        this.nitroSubGain = null;
        this.nitroGain = null;

        // Subtle procedural wind-rush bus
        this.windSource = null;
        this.windBandpass = null;
        this.windGain = null;
    }

    init() {
        if (this.initialized) {
            this.resume();
            return this._initPromise;
        }
        if (this._initPromise) {
            this.resume();
            return this._initPromise;
        }

        const AudioCtx = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
        if (!AudioCtx) return Promise.resolve();

        try {
            // Create & unlock AudioContext synchronously inside user gesture call stack
            this.ctx = new AudioCtx();
            this.resume();

            const ctx = this.ctx;
            this.compressor = ctx.createDynamicsCompressor();
            this.compressor.threshold.value = -12;
            this.compressor.knee.value = 12;
            this.compressor.ratio.value = 4.5;
            this.compressor.attack.value = 0.004;
            this.compressor.release.value = 0.16;

            this.limiter = ctx.createDynamicsCompressor();
            this.limiter.threshold.value = -2.0;
            this.limiter.knee.value = 2;
            this.limiter.ratio.value = 20;
            this.limiter.attack.value = 0.001;
            this.limiter.release.value = 0.06;

            this.masterGain = ctx.createGain();
            this.masterGain.gain.value = this.enabled ? 0.72 : 0.0;

            this.engineGain = ctx.createGain();
            this.engineGain.gain.value = this._engineVolume;
            this.engineGain.connect(this.masterGain);

            this.envGain = ctx.createGain();
            this.envGain.gain.value = this._envVolume;
            this.envGain.connect(this.masterGain);

            this.masterGain.connect(this.compressor);
            this.compressor.connect(this.limiter);
            this.limiter.connect(ctx.destination);

            this.noiseBuffer = EngineSynth.createNoiseBuffer(ctx, 2.4);

            // --- PROCEDURAL NITRO AFTERBURNER & SHOCKWAVE WHOOSH BUS ---
            this.nitroBandpass = ctx.createBiquadFilter();
            this.nitroBandpass.type = 'bandpass';
            this.nitroBandpass.frequency.value = 620;
            this.nitroBandpass.Q.value = 1.35;

            this.nitroGain = ctx.createGain();
            this.nitroGain.gain.value = 0.0;

            this.nitroSource = ctx.createBufferSource();
            this.nitroSource.buffer = this.noiseBuffer;
            this.nitroSource.loop = true;
            this.nitroSource.playbackRate.value = 1.28;
            this.nitroSource.connect(this.nitroBandpass);
            this.nitroBandpass.connect(this.nitroGain);
            this.nitroGain.connect(this.engineGain);
            this.nitroSource.start();

            this.nitroSubOsc = ctx.createOscillator();
            this.nitroSubOsc.type = 'sine';
            this.nitroSubOsc.frequency.value = 74;
            this.nitroSubGain = ctx.createGain();
            this.nitroSubGain.gain.value = 0.0;
            this.nitroSubOsc.connect(this.nitroSubGain);
            this.nitroSubGain.connect(this.engineGain);
            this.nitroSubOsc.start();

            // --- SUBTLE PROCEDURAL WIND-RUSH BUS ---
            this.windBandpass = ctx.createBiquadFilter();
            this.windBandpass.type = 'bandpass';
            this.windBandpass.frequency.value = 340;
            this.windBandpass.Q.value = 0.75;

            this.windGain = ctx.createGain();
            this.windGain.gain.value = 0.0;

            this.windSource = ctx.createBufferSource();
            this.windSource.buffer = this.noiseBuffer;
            this.windSource.loop = true;
            this.windSource.playbackRate.value = 1.05;
            this.windSource.connect(this.windBandpass);
            this.windBandpass.connect(this.windGain);
            this.windGain.connect(this.envGain);
            this.windSource.start();

            if (this.currentSpec) {
                this.engineSynth.setVehicle(this.currentSpec);
            }
            this.engineSynth.setEngineVolume(this._engineVolume);
            this.engineSynth.setEnvVolume(this._envVolume);
            this.lobbyMusic.attach(ctx, this.masterGain);
            this.lobbyMusic.setMasterEnabled(this.enabled);
            this.lobbyMusic.setEnvVolumeScale(this._envVolume);

            this.initialized = true;
            this._initPromise = this.engineSynth.init(ctx, this.masterGain, this.noiseBuffer).then(() => {
                if (this.currentSpec) {
                    this.engineSynth.setVehicle(this.currentSpec);
                }
                this.engineSynth.setEngineVolume(this._engineVolume);
                this.engineSynth.setEnvVolume(this._envVolume);
            }).catch(() => {});

            return this._initPromise;
        } catch (_) {
            this.initialized = false;
            this._initPromise = null;
            return Promise.resolve();
        }
    }

    _kickSilentBuffer() {
        if (!this.ctx || this._silentUnlocked) return;
        try {
            const buf = this.ctx.createBuffer(1, 1, this.ctx.sampleRate || 44100);
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            src.connect(this.ctx.destination);
            src.onended = () => {
                try { src.disconnect(); } catch (_) {}
            };
            src.start(0);
            this._silentUnlocked = true;
        } catch (_) {}
    }

    bindUnlockGestures() {
        if (this._gesturesBound || typeof window === 'undefined') return;
        this._gesturesBound = true;

        const gestureEvents = ['touchstart', 'touchend', 'pointerdown', 'keydown', 'click'];
        const maybeUnbind = () => {
            if (this.initialized && this.ctx && this.ctx.state === 'running' && this._silentUnlocked) {
                for (let i = 0; i < gestureEvents.length; i++) {
                    window.removeEventListener(gestureEvents[i], unlock, true);
                }
                this._maybeUnbindUnlock = null;
            }
        };

        const unlock = () => {
            if (!this.initialized) {
                this.init();
            } else {
                this.resume();
            }
            maybeUnbind();
        };

        this._maybeUnbindUnlock = maybeUnbind;
        for (let i = 0; i < gestureEvents.length; i++) {
            window.addEventListener(gestureEvents[i], unlock, { capture: true, passive: true });
        }

        const suspendAudio = () => {
            this.muteContinuous();
            this.lobbyMusic.setVisibilitySuspended(true);
            if (this.ctx && this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
                try {
                    const res = this.ctx.suspend();
                    if (res && typeof res.catch === 'function') res.catch(() => {});
                } catch (_) {}
            }
        };

        const resumeAudio = () => {
            this.lobbyMusic.setVisibilitySuspended(false);
            if (this.enabled) {
                this.resume();
            }
        };

        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    suspendAudio();
                } else {
                    resumeAudio();
                }
            });
        }
        window.addEventListener('pagehide', suspendAudio);
        window.addEventListener('pageshow', resumeAudio);
    }

    resume() {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                this._kickSilentBuffer();
                this.lobbyMusic.refreshPlayback();
                if (this._maybeUnbindUnlock) this._maybeUnbindUnlock();
            }).catch(() => {});
        } else {
            if (!this._silentUnlocked) {
                this._kickSilentBuffer();
                if (this._maybeUnbindUnlock) this._maybeUnbindUnlock();
            }
            this.lobbyMusic.refreshPlayback();
        }
    }

    setVehicle(spec) {
        if (!spec) return;
        this.currentSpec = spec;
        this.engineSynth.setVehicle(spec);
    }

    setEnabled(flag) {
        this.enabled = Boolean(flag);
        this.lobbyMusic.setMasterEnabled(this.enabled);
        if (!this.initialized || !this.ctx) return;
        const now = this.ctx.currentTime;
        if (!this.enabled) {
            this.muteContinuous();
            this.masterGain.gain.setTargetAtTime(0.0, now, 0.03);
        } else {
            this.resume();
            this.masterGain.gain.setTargetAtTime(0.72, now, 0.04);
            this.lobbyMusic.refreshPlayback();
        }
    }

    setLobbyContextActive(isLobby) {
        this.lobbyMusic.setContextActive(Boolean(isLobby));
    }

    setLobbyMusicEnabled(flag, persist = true) {
        this.lobbyMusic.setMusicEnabled(Boolean(flag), persist);
    }

    setLobbyMusicVolume(vol, persist = true) {
        this.lobbyMusic.setMusicVolume(vol, persist);
    }

    getLobbyMusicState() {
        return this.lobbyMusic.getState();
    }

    setEngineVolume(vol) {
        const v = Number(vol);
        const clamped = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1.0;
        this._engineVolume = clamped;
        this.engineSynth.setEngineVolume(clamped);
        if (!this.initialized || !this.ctx || !this.engineGain) return;
        this.engineGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.025);
    }

    setEnvVolume(vol) {
        const v = Number(vol);
        const clamped = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1.0;
        this._envVolume = clamped;
        this.engineSynth.setEnvVolume(clamped);
        this.lobbyMusic.setEnvVolumeScale(clamped);
        if (!this.initialized || !this.ctx || !this.envGain) return;
        this.envGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.025);
    }

    applyAudioSettings(settings = {}) {
        if (!settings || typeof settings !== 'object') return;
        if (settings.engineVolume !== undefined) {
            this.setEngineVolume(settings.engineVolume);
        }
        if (settings.envVolume !== undefined) {
            this.setEnvVolume(settings.envVolume);
        }
        if (settings.lobbyMusicVolume !== undefined) {
            this.setLobbyMusicVolume(settings.lobbyMusicVolume, true);
        }
        if (settings.lobbyMusicEnabled !== undefined) {
            this.setLobbyMusicEnabled(settings.lobbyMusicEnabled, true);
        }
        if (settings.soundEnabled !== undefined) {
            this.setEnabled(settings.soundEnabled);
        }
    }

    muteContinuous() {
        if (!this.initialized || !this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            this.engineSynth.mute();
            this.nitroGain.gain.setTargetAtTime(0.0, now, 0.045);
            this.nitroSubGain.gain.setTargetAtTime(0.0, now, 0.045);
            if (this.windGain) this.windGain.gain.setTargetAtTime(0.0, now, 0.045);
        } catch (_) {}
    }

    update(telemetryOrSpeedRatio, lateralSlipArg, nitroState, surfaceType, isDiesel, active) {
        let telemetry;
        if (typeof telemetryOrSpeedRatio === 'object' && telemetryOrSpeedRatio !== null) {
            telemetry = telemetryOrSpeedRatio;
        } else {
            const sr = Number(telemetryOrSpeedRatio) || 0;
            const st = surfaceType || 'asphalt';
            telemetry = {
                speedRatio: sr,
                throttleInput: sr > 0.03 ? 0.9 : 0,
                brakeInput: 0,
                boostLevel: sr > 0.03 ? Math.min(1, 0.35 + sr * 0.65) : 0.15,
                nitroState: nitroState || 0,
                surfaceType: st,
                wheelSurface: st,
                onVerge: false,
                lateralSlip: Number(lateralSlipArg) || 0,
                mudFactor: st === 'mud' ? 0.85 : (st === 'dirt' ? 0.35 : (st === 'river' ? 0.60 : (st === 'rough_gravel' ? 0.22 : 0))),
                isAirborne: false,
                airborneTime: 0,
                spec: this.currentSpec || (isDiesel ? { id: 'toyota_hilux_rogue' } : { id: 'proton_x50' }),
                dt: 0.016,
                active: Boolean(active)
            };
        }

        if (!this.initialized || !this.enabled || !telemetry.active) {
            this.muteContinuous();
            return;
        }

        try {
            this.resume();
            const now = this.ctx.currentTime;
            const rawSpeedRatio = Number(telemetry.speedRatio);
            const speedRatio = Math.max(0, Math.min(1.35, Number.isFinite(rawSpeedRatio) ? rawSpeedRatio : 0));
            const nitro = telemetry.nitroState || 0;

            // 1. Update discrete cylinder combustion / hybrid / EV + turbo + surface-aware EngineSynth
            this.engineSynth.update(telemetry);

            // During 3-2-1 grid countdown, keep engine idle hum active while muting nitro & wind buses
            if (telemetry.countdown) {
                this.nitroGain.gain.setTargetAtTime(0.0, now, 0.04);
                this.nitroSubGain.gain.setTargetAtTime(0.0, now, 0.04);
                if (this.windGain) this.windGain.gain.setTargetAtTime(0.0, now, 0.04);
                return;
            }

            // 2. Nitro Boost & Shockwave Afterburner
            if (nitro === 2) {
                this.nitroBandpass.frequency.setTargetAtTime(860, now, 0.04);
                this.nitroGain.gain.setTargetAtTime(0.24, now, 0.05);
                this.nitroSubOsc.frequency.setTargetAtTime(82 + speedRatio * 18, now, 0.05);
                this.nitroSubGain.gain.setTargetAtTime(0.09, now, 0.05);
            } else if (nitro === 1) {
                this.nitroBandpass.frequency.setTargetAtTime(590, now, 0.04);
                this.nitroGain.gain.setTargetAtTime(0.14, now, 0.05);
                this.nitroSubGain.gain.setTargetAtTime(0.035, now, 0.05);
            } else {
                this.nitroGain.gain.setTargetAtTime(0.0, now, 0.06);
                this.nitroSubGain.gain.setTargetAtTime(0.0, now, 0.06);
            }

            // 3. Subtle speed-squared procedural wind rush
            if (this.windGain && this.windBandpass) {
                const srClamped = Math.max(0, Math.min(1.25, speedRatio));
                const windQuad = srClamped * srClamped;
                const windVol = srClamped > 0.03 ? Math.min(0.11, 0.075 * windQuad) : 0.0;
                const windHz = 280 + srClamped * 680;
                this.windBandpass.frequency.setTargetAtTime(windHz, now, 0.06);
                this.windGain.gain.setTargetAtTime(windVol, now, 0.06);
            }
        } catch (_) {}
    }

    _triggerVoice(freqHz, durationSec, waveType = 'triangle', peakGain = 0.11, startOffsetSec = 0, endFreqHz = null) {
        if (!this.initialized || !this.enabled || !this.ctx) return;
        const safeFreq = Number.isFinite(freqHz) ? Math.max(20, freqHz) : 440;
        const safeDur = Number.isFinite(durationSec) ? Math.max(0.02, durationSec) : 0.12;
        const safePeak = Number.isFinite(peakGain) ? Math.max(0.001, Math.min(0.5, peakGain)) : 0.1;
        const safeOffset = Number.isFinite(startOffsetSec) ? Math.max(0, startOffsetSec) : 0;

        const ctx = this.ctx;
        this.resume();
        const t0 = ctx.currentTime + safeOffset;
        const tEnd = t0 + safeDur;

        const osc = ctx.createOscillator();
        osc.type = waveType;
        osc.frequency.setValueAtTime(safeFreq, t0);
        if (endFreqHz !== null && Number.isFinite(endFreqHz) && endFreqHz > 10) {
            osc.frequency.exponentialRampToValueAtTime(endFreqHz, tEnd);
        }

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0008, t0);
        env.gain.linearRampToValueAtTime(safePeak, t0 + Math.min(0.012, safeDur * 0.2));
        env.gain.exponentialRampToValueAtTime(0.0008, tEnd);

        osc.connect(env);
        env.connect(this.envGain || this.masterGain);
        osc.onended = () => {
            try { osc.disconnect(); env.disconnect(); } catch (_) {}
        };
        osc.start(t0);
        osc.stop(tEnd + 0.015);
    }

    playCountdown(isGo, countNum = 1) {
        if (!this.initialized || !this.enabled) return;
        try {
            if (isGo) {
                // Triumphant GO! / Finish chord: C5, E5, G5, C6 + warm sub punch
                const freqs = [523.25, 659.25, 783.99, 1046.50];
                this._triggerVoice(130.81, 0.28, 'sine', 0.14, 0);
                for (let i = 0; i < freqs.length; i++) {
                    this._triggerVoice(freqs[i], 0.36, 'triangle', 0.095, 0);
                    this._triggerVoice(freqs[i], 0.30, 'sine', 0.055, 0);
                }
            } else {
                // Rising Asphalt 8-style transponder tones: 3 (F4) -> 2 (G4) -> 1 (A4)
                const base = countNum === 3 ? 349.23 : (countNum === 2 ? 392.00 : 440.00);
                const dur = countNum === 1 ? 0.19 : 0.16;
                this._triggerVoice(base, dur, 'triangle', 0.135, 0);
                this._triggerVoice(base * 2, dur * 0.72, 'sine', 0.05, 0);
            }
        } catch (_) {}
    }

    playMathCorrect() {
        if (!this.initialized || !this.enabled) return;
        try {
            // Two-stage bright ascending reward fanfare: Cmaj7 -> C6
            const chordA = [523.25, 659.25, 783.99, 987.77];
            const chordB = [659.25, 783.99, 1046.50];
            for (let i = 0; i < chordA.length; i++) {
                this._triggerVoice(chordA[i], 0.24, 'triangle', 0.085, 0);
            }
            for (let i = 0; i < chordB.length; i++) {
                this._triggerVoice(chordB[i], 0.28, 'triangle', 0.09, 0.105);
                this._triggerVoice(chordB[i] * 2, 0.18, 'sine', 0.028, 0.105);
            }
        } catch (_) {}
    }

    playStreakShockwave(streakCount = 3) {
        if (!this.initialized || !this.enabled) return;
        try {
            const extra = Math.max(0, Math.min(4, (Number(streakCount) || 3) - 3));
            const pitchScale = 1 + extra * 0.04;
            this._triggerVoice(98.0, 0.34, 'sine', 0.20, 0, 52.0);
            const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
            for (let i = 0; i < notes.length; i++) {
                this._triggerVoice(notes[i] * pitchScale, 0.24, 'triangle', 0.095, i * 0.045);
                this._triggerVoice(notes[i] * pitchScale * 1.5, 0.16, 'sine', 0.035, i * 0.045);
            }
        } catch (_) {}
    }

    playMathWrong() {
        if (!this.initialized || !this.enabled) return;
        try {
            // Heavy 90% speed-clamp bog thud + descending engine-stall sweep + dissonant warning cluster
            this._triggerVoice(142.0, 0.36, 'sine', 0.25, 0, 34.0);
            this._triggerVoice(310.0, 0.42, 'triangle', 0.12, 0.015, 72.0);
            this._triggerVoice(174.61, 0.34, 'triangle', 0.11, 0, 148.0);
            this._triggerVoice(185.00, 0.34, 'triangle', 0.11, 0, 156.0);
            this._triggerVoice(261.63, 0.30, 'triangle', 0.08, 0, 218.0);
        } catch (_) {}
    }

    playImpact(intensity = 0.6, surfaceOrObjectType = 'rock') {
        if (!this.initialized || !this.enabled || !this.ctx) return;
        try {
            this.resume();
            this.engineSynth.playImpact(intensity, surfaceOrObjectType);
        } catch (_) {}
    }

    playPothole(intensity = 0.72) {
        this.playImpact(intensity, 'pothole');
    }

    playPickup() {
        if (!this.initialized || !this.enabled) return;
        try {
            // Energetic canister/wrench pickup chime: E5 + A5 -> E6 shimmer
            this._triggerVoice(659.25, 0.17, 'triangle', 0.10, 0);
            this._triggerVoice(880.00, 0.19, 'triangle', 0.10, 0.03);
            this._triggerVoice(1318.51, 0.15, 'sine', 0.055, 0.06);
        } catch (_) {}
    }

    playFuelPickup() {
        if (!this.initialized || !this.enabled) return;
        try {
            // Bright ascending D-major refuel chord: D5-F#5-A5 -> A5-D6
            const step1 = [587.33, 739.99, 880.00];
            const step2 = [880.00, 1174.66];
            for (let i = 0; i < step1.length; i++) {
                this._triggerVoice(step1[i], 0.18, 'triangle', 0.09, 0);
            }
            for (let i = 0; i < step2.length; i++) {
                this._triggerVoice(step2[i], 0.22, 'triangle', 0.10, 0.095);
                this._triggerVoice(step2[i], 0.18, 'sine', 0.045, 0.095);
            }
        } catch (_) {}
    }

    playDraftTick(stepIdx = 0) {
        if (!this.initialized || !this.enabled) return;
        try {
            const idx = Number.isFinite(stepIdx) ? Math.max(0, Math.min(12, stepIdx)) : 0;
            const freq = 420 + idx * 45;
            this._triggerVoice(freq, 0.045, 'triangle', 0.075, 0, freq * 0.78);
        } catch (_) {}
    }

    playDraftLock(isWildcard = false) {
        if (!this.initialized || !this.enabled) return;
        try {
            if (isWildcard) {
                // Exciting wildcard rival lock shimmer
                this._triggerVoice(587.33, 0.14, 'triangle', 0.10, 0);
                this._triggerVoice(880.00, 0.18, 'triangle', 0.10, 0.045);
                this._triggerVoice(1174.66, 0.22, 'sine', 0.07, 0.09);
            } else {
                // Crisp matched rival lock-in chime
                this._triggerVoice(523.25, 0.12, 'triangle', 0.09, 0);
                this._triggerVoice(783.99, 0.16, 'triangle', 0.095, 0.05);
            }
        } catch (_) {}
    }
}

export { BorneoAudio as RallyAudio, EngineSynth, ENGINE_ACOUSTIC_PROFILES, LOBBY_MUSIC_loadPrefs, LOBBY_MUSIC_savePrefs };
export const audio = new BorneoAudio();
