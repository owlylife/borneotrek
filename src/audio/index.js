import { EngineSynth, ENGINE_ACOUSTIC_PROFILES } from './EngineSynth.js';

/* ============================================================================
   BORNEOTREK — PURE NATIVE WEB AUDIO API COORDINATOR & PROCEDURAL GAME SFX
   Wraps EngineSynth (discrete 4-stroke combustion-pulse synthesizer) plus 100%
   procedural river splash, gravel crunch, tire drift, nitro whoosh & UI SFX.
   ============================================================================ */

export class BorneoAudio {
    constructor() {
        this.enabled = true;
        this.initialized = false;
        this._initPromise = null;
        this._gesturesBound = false;
        this._silentUnlocked = false;

        this.ctx = null;
        this.compressor = null;
        this.masterGain = null;
        this.noiseBuffer = null;

        // Discrete cylinder firing combustion synthesizer
        this.engineSynth = new EngineSynth();
        this.currentSpec = null;

        // Continuous procedural terrain / drift nodes
        this.surfaceSource = null;
        this.surfaceBandpass = null;
        this.surfaceLowpass = null;
        this.surfaceGain = null;
        this.riverChurnLfo = null;
        this.riverChurnDepth = null;
        this.driftToneOsc = null;
        this.driftToneGain = null;

        // Continuous procedural nitro afterburner nodes
        this.nitroSource = null;
        this.nitroBandpass = null;
        this.nitroSubOsc = null;
        this.nitroSubGain = null;
        this.nitroGain = null;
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
            this.compressor.knee.value = 14;
            this.compressor.ratio.value = 4.5;
            this.compressor.attack.value = 0.004;
            this.compressor.release.value = 0.16;

            this.masterGain = ctx.createGain();
            this.masterGain.gain.value = this.enabled ? 0.72 : 0.0;

            this.masterGain.connect(this.compressor);
            this.compressor.connect(ctx.destination);

            this.noiseBuffer = EngineSynth.createNoiseBuffer(ctx, 2.4);

            // --- 1. PROCEDURAL TERRAIN / RIVER SPLASH / GRAVEL / DRIFT BUS ---
            this.surfaceBandpass = ctx.createBiquadFilter();
            this.surfaceBandpass.type = 'bandpass';
            this.surfaceBandpass.frequency.value = 950;
            this.surfaceBandpass.Q.value = 1.5;

            this.surfaceLowpass = ctx.createBiquadFilter();
            this.surfaceLowpass.type = 'lowpass';
            this.surfaceLowpass.frequency.value = 3600;

            this.surfaceGain = ctx.createGain();
            this.surfaceGain.gain.value = 0.0;

            this.surfaceSource = ctx.createBufferSource();
            this.surfaceSource.buffer = this.noiseBuffer;
            this.surfaceSource.loop = true;
            this.surfaceSource.connect(this.surfaceBandpass);
            this.surfaceBandpass.connect(this.surfaceLowpass);
            this.surfaceLowpass.connect(this.surfaceGain);
            this.surfaceGain.connect(this.masterGain);
            this.surfaceSource.start();

            // River ford water-churn turbulence modulation
            this.riverChurnLfo = ctx.createOscillator();
            this.riverChurnLfo.type = 'sine';
            this.riverChurnLfo.frequency.value = 6.2;
            this.riverChurnDepth = ctx.createGain();
            this.riverChurnDepth.gain.value = 0.0;
            this.riverChurnLfo.connect(this.riverChurnDepth);
            this.riverChurnDepth.connect(this.surfaceBandpass.frequency);
            this.riverChurnLfo.start();

            // Subtle asphalt drift tire-slip harmonic
            this.driftToneOsc = ctx.createOscillator();
            this.driftToneOsc.type = 'sine';
            this.driftToneOsc.frequency.value = 1460;
            this.driftToneGain = ctx.createGain();
            this.driftToneGain.gain.value = 0.0;
            this.driftToneOsc.connect(this.driftToneGain);
            this.driftToneGain.connect(this.masterGain);
            this.driftToneOsc.start();

            // --- 2. PROCEDURAL NITRO AFTERBURNER & SHOCKWAVE WHOOSH BUS ---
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
            this.nitroGain.connect(this.masterGain);
            this.nitroSource.start();

            this.nitroSubOsc = ctx.createOscillator();
            this.nitroSubOsc.type = 'sine';
            this.nitroSubOsc.frequency.value = 74;
            this.nitroSubGain = ctx.createGain();
            this.nitroSubGain.gain.value = 0.0;
            this.nitroSubOsc.connect(this.nitroSubGain);
            this.nitroSubGain.connect(this.masterGain);
            this.nitroSubOsc.start();

            if (this.currentSpec) {
                this.engineSynth.setVehicle(this.currentSpec);
            }

            this.initialized = true;
            this._initPromise = this.engineSynth.init(ctx, this.masterGain, this.noiseBuffer).then(() => {
                if (this.currentSpec) {
                    this.engineSynth.setVehicle(this.currentSpec);
                }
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

        const unlock = () => {
            if (!this.initialized) {
                this.init();
            } else {
                this.resume();
            }
            if (this.initialized && this.ctx && this.ctx.state === 'running' && this._silentUnlocked) {
                window.removeEventListener('touchstart', unlock, true);
                window.removeEventListener('pointerdown', unlock, true);
                window.removeEventListener('keydown', unlock, true);
            }
        };

        window.addEventListener('touchstart', unlock, { capture: true, passive: true });
        window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
        window.addEventListener('keydown', unlock, { capture: true, passive: true });

        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden && this.enabled) this.resume();
            });
        }
    }

    resume() {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => this._kickSilentBuffer()).catch(() => {});
        } else if (!this._silentUnlocked) {
            this._kickSilentBuffer();
        }
    }

    setVehicle(spec) {
        if (!spec) return;
        this.currentSpec = spec;
        this.engineSynth.setVehicle(spec);
    }

    setEnabled(flag) {
        this.enabled = Boolean(flag);
        if (!this.initialized || !this.ctx) return;
        const now = this.ctx.currentTime;
        if (!this.enabled) {
            this.muteContinuous();
            this.masterGain.gain.setTargetAtTime(0.0, now, 0.03);
        } else {
            this.resume();
            this.masterGain.gain.setTargetAtTime(0.72, now, 0.04);
        }
    }

    muteContinuous() {
        if (!this.initialized || !this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            this.engineSynth.mute();
            this.surfaceGain.gain.setTargetAtTime(0.0, now, 0.045);
            this.riverChurnDepth.gain.setTargetAtTime(0.0, now, 0.045);
            this.driftToneGain.gain.setTargetAtTime(0.0, now, 0.045);
            this.nitroGain.gain.setTargetAtTime(0.0, now, 0.045);
            this.nitroSubGain.gain.setTargetAtTime(0.0, now, 0.045);
        } catch (_) {}
    }

    update(telemetryOrSpeedRatio, isDrifting, nitroState, surfaceType, isDiesel, active) {
        let telemetry;
        if (typeof telemetryOrSpeedRatio === 'object' && telemetryOrSpeedRatio !== null) {
            telemetry = telemetryOrSpeedRatio;
        } else {
            const sr = Number(telemetryOrSpeedRatio) || 0;
            telemetry = {
                speedRatio: sr,
                throttleInput: sr > 0.03 ? 0.9 : 0,
                brakeInput: 0,
                boostLevel: sr > 0.03 ? Math.min(1, 0.35 + sr * 0.65) : 0.15,
                isDrifting: Boolean(isDrifting),
                nitroState: nitroState || 0,
                surfaceType: surfaceType || 'asphalt',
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
            const surf = telemetry.surfaceType || 'asphalt';
            const drifting = Boolean(telemetry.isDrifting);
            const isAirborne = Boolean(telemetry.isAirborne);
            const nitro = telemetry.nitroState || 0;

            // 1. Update discrete cylinder combustion / hybrid / EV EngineSynth (includes airborne RPM flare & landing catch)
            this.engineSynth.update(telemetry);

            // During 3-2-1 grid countdown, keep engine idle hum active while muting road/nitro buses
            if (telemetry.countdown) {
                this.surfaceGain.gain.setTargetAtTime(0.0, now, 0.04);
                this.riverChurnDepth.gain.setTargetAtTime(0.0, now, 0.04);
                this.driftToneGain.gain.setTargetAtTime(0.0, now, 0.04);
                this.nitroGain.gain.setTargetAtTime(0.0, now, 0.04);
                this.nitroSubGain.gain.setTargetAtTime(0.0, now, 0.04);
                return;
            }

            // 2. Dynamic Borneo terrain surface audio (silenced cleanly while airborne)
            if (isAirborne) {
                this.surfaceGain.gain.setTargetAtTime(0.0, now, 0.035);
                this.riverChurnDepth.gain.setTargetAtTime(0.0, now, 0.035);
                this.driftToneGain.gain.setTargetAtTime(0.0, now, 0.035);
            } else if (surf === 'river' && speedRatio > 0.08) {
                const intensity = Math.min(1, speedRatio * 1.55);
                this.surfaceBandpass.frequency.setTargetAtTime(640 + speedRatio * 260, now, 0.04);
                this.surfaceBandpass.Q.setTargetAtTime(1.15, now, 0.05);
                this.surfaceLowpass.frequency.setTargetAtTime(2400, now, 0.05);
                this.riverChurnDepth.gain.setTargetAtTime(135 * intensity, now, 0.05);
                this.surfaceGain.gain.setTargetAtTime(0.22 * intensity, now, 0.045);
                this.driftToneGain.gain.setTargetAtTime(0.0, now, 0.05);
            } else if ((surf === 'gravel' || surf === 'dirt') && speedRatio > 0.12) {
                const crunchFreq = drifting ? 1520 : (surf === 'gravel' ? 1240 : 1020);
                const crunchVol = (drifting ? 0.16 : 0.085) * Math.min(1, speedRatio * 1.4);
                this.surfaceBandpass.frequency.setTargetAtTime(crunchFreq, now, 0.04);
                this.surfaceBandpass.Q.setTargetAtTime(1.65, now, 0.05);
                this.surfaceLowpass.frequency.setTargetAtTime(4200, now, 0.05);
                this.riverChurnDepth.gain.setTargetAtTime(0.0, now, 0.05);
                this.surfaceGain.gain.setTargetAtTime(crunchVol, now, 0.045);
                this.driftToneGain.gain.setTargetAtTime(0.0, now, 0.05);
            } else if (drifting && speedRatio > 0.22) {
                const slip = Math.min(1, (speedRatio - 0.20) * 1.5);
                this.surfaceBandpass.frequency.setTargetAtTime(1780, now, 0.04);
                this.surfaceBandpass.Q.setTargetAtTime(3.2, now, 0.05);
                this.surfaceLowpass.frequency.setTargetAtTime(4800, now, 0.05);
                this.riverChurnDepth.gain.setTargetAtTime(0.0, now, 0.05);
                this.surfaceGain.gain.setTargetAtTime(0.12 * slip, now, 0.045);
                this.driftToneOsc.frequency.setTargetAtTime(1380 + speedRatio * 240, now, 0.04);
                this.driftToneGain.gain.setTargetAtTime(0.022 * slip, now, 0.05);
            } else {
                this.surfaceGain.gain.setTargetAtTime(0.0, now, 0.06);
                this.riverChurnDepth.gain.setTargetAtTime(0.0, now, 0.06);
                this.driftToneGain.gain.setTargetAtTime(0.0, now, 0.05);
            }

            // 3. Nitro Boost & Shockwave Afterburner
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
        env.connect(this.masterGain);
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

    playMathWrong() {
        if (!this.initialized || !this.enabled) return;
        try {
            // Heavy low membrane thud + dissonant warning cluster (F3, F#3, C4)
            this._triggerVoice(136.0, 0.30, 'sine', 0.24, 0, 36.0);
            this._triggerVoice(174.61, 0.34, 'triangle', 0.11, 0, 158.0);
            this._triggerVoice(185.00, 0.34, 'triangle', 0.11, 0, 166.0);
            this._triggerVoice(261.63, 0.30, 'triangle', 0.08, 0, 238.0);
        } catch (_) {}
    }

    playPothole() {
        if (!this.initialized || !this.enabled || !this.ctx) return;
        try {
            this.resume();
            // Suspension bottom-out membrane thump + short chassis/gravel crunch burst
            this._triggerVoice(152.0, 0.16, 'sine', 0.26, 0, 40.0);
            this._triggerVoice(92.0, 0.12, 'triangle', 0.12, 0, 34.0);

            if (this.noiseBuffer) {
                const ctx = this.ctx;
                const now = ctx.currentTime;
                const src = ctx.createBufferSource();
                src.buffer = this.noiseBuffer;
                src.loop = true;

                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(520, now);
                bp.frequency.exponentialRampToValueAtTime(210, now + 0.075);
                bp.Q.value = 1.9;

                const gain = ctx.createGain();
                gain.gain.setValueAtTime(0.001, now);
                gain.gain.linearRampToValueAtTime(0.18, now + 0.005);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

                src.connect(bp);
                bp.connect(gain);
                gain.connect(this.masterGain);
                src.onended = () => {
                    try { src.disconnect(); bp.disconnect(); gain.disconnect(); } catch (_) {}
                };
                src.start(now, (now * 0.61) % 1.4, 0.085);
            }
        } catch (_) {}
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
}

export { BorneoAudio as RallyAudio, EngineSynth, ENGINE_ACOUSTIC_PROFILES };
export const audio = new BorneoAudio();
