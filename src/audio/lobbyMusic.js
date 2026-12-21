/* ============================================================================
   BORNEOTREK v3.1 — PROCEDURAL WEB AUDIO LOBBY MUSIC (ZERO-ASSET SYNTH LOOP)
   Flat-IIFE safe identifier prefix: LOBBY_MUSIC_*
   Warm low-mid Sabah twilight pads + soft marimba/Rhodes arpeggio (< 940 Hz LP)
   ============================================================================ */

export const LOBBY_MUSIC_STORAGE_KEY = 'borneotrek_lobby_music_v31';
export const LOBBY_MUSIC_DEFAULT_ENABLED = true;
export const LOBBY_MUSIC_DEFAULT_VOLUME = 0.65;

const LOBBY_MUSIC_STEP_SEC = 0.34; // ~88 BPM eighth-notes (8 steps/bar, 4-bar 10.88s phrase)
const LOBBY_MUSIC_LOOKAHEAD_SEC = 0.16;
const LOBBY_MUSIC_TICK_MS = 75;
const LOBBY_MUSIC_MAX_GAIN = 0.30;

// 4-bar warm low-mid progression: Dm9 -> Bbmaj7 -> Fmaj9 -> C6sus2
const LOBBY_MUSIC_CHORDS = Object.freeze([
    {
        bassHz: 73.42, // D2
        altBassHz: 110.00, // A2
        padHz: [146.83, 174.61, 220.00, 261.63, 329.63], // D3, F3, A3, C4, E4
        arpHz: [220.00, 261.63, 293.66, 329.63, 349.23, 329.63, 293.66, 261.63]
    },
    {
        bassHz: 58.27, // Bb1
        altBassHz: 87.31, // F2
        padHz: [116.54, 146.83, 174.61, 220.00, 293.66], // Bb2, D3, F3, A3, D4
        arpHz: [174.61, 233.08, 293.66, 349.23, 440.00, 349.23, 293.66, 233.08]
    },
    {
        bassHz: 87.31, // F2
        altBassHz: 130.81, // C3
        padHz: [174.61, 220.00, 261.63, 329.63, 392.00], // F3, A3, C4, E4, G4
        arpHz: [261.63, 329.63, 349.23, 392.00, 440.00, 392.00, 329.63, 261.63]
    },
    {
        bassHz: 65.41, // C2
        altBassHz: 98.00, // G2
        padHz: [130.81, 196.00, 220.00, 293.66, 329.63], // C3, G3, A3, D4, E4
        arpHz: [196.00, 261.63, 293.66, 329.63, 392.00, 329.63, 293.66, 220.00]
    }
]);

// Gentle syncopated velocity weights per 8-step bar (0 = rest for breathing space)
const LOBBY_MUSIC_ARP_VEL = Object.freeze([0.85, 0.0, 0.62, 0.74, 0.0, 0.68, 0.56, 0.48]);

function LOBBY_MUSIC_clampVol(val, fallback = LOBBY_MUSIC_DEFAULT_VOLUME) {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0, Math.min(1, Math.round(num * 100) / 100));
}

export function LOBBY_MUSIC_loadPrefs() {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(LOBBY_MUSIC_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return {
                        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : LOBBY_MUSIC_DEFAULT_ENABLED,
                        volume: LOBBY_MUSIC_clampVol(parsed.volume, LOBBY_MUSIC_DEFAULT_VOLUME)
                    };
                }
            }
        }
    } catch (_) {}
    return {
        enabled: LOBBY_MUSIC_DEFAULT_ENABLED,
        volume: LOBBY_MUSIC_DEFAULT_VOLUME
    };
}

export function LOBBY_MUSIC_savePrefs(prefs = {}) {
    try {
        if (typeof localStorage !== 'undefined') {
            const payload = {
                enabled: typeof prefs.enabled === 'boolean' ? prefs.enabled : LOBBY_MUSIC_DEFAULT_ENABLED,
                volume: LOBBY_MUSIC_clampVol(prefs.volume, LOBBY_MUSIC_DEFAULT_VOLUME)
            };
            localStorage.setItem(LOBBY_MUSIC_STORAGE_KEY, JSON.stringify(payload));
        }
    } catch (_) {}
}

export class LOBBY_MUSIC_Controller {
    constructor() {
        const prefs = LOBBY_MUSIC_loadPrefs();
        this.ctx = null;
        this.voiceInput = null;
        this.highpass = null;
        this.warmthEq = null;
        this.lowpass = null;
        this.busGain = null;

        this.masterEnabled = true;
        this.musicEnabled = prefs.enabled;
        this.musicVolume = prefs.volume;
        this.envScale = 1.0;
        this.contextActive = true;
        this.suspendedByVisibility = false;

        this._schedulerTimer = null;
        this._pauseDrainTimer = null;
        this._nextNoteTime = 0;
        this._stepIndex = 0;
        this._isPlaying = false;
    }

    attach(ctx, destinationNode) {
        if (!ctx || !destinationNode || this.ctx === ctx) return;
        this.ctx = ctx;

        this.voiceInput = ctx.createGain();
        this.voiceInput.gain.value = 1.0;

        // Clean sub-rumble below 45 Hz
        this.highpass = ctx.createBiquadFilter();
        this.highpass.type = 'highpass';
        this.highpass.frequency.value = 45;
        this.highpass.Q.value = 0.6;

        // Warm low-mid body boost around 240 Hz
        this.warmthEq = ctx.createBiquadFilter();
        this.warmthEq.type = 'peaking';
        this.warmthEq.frequency.value = 240;
        this.warmthEq.Q.value = 0.75;
        this.warmthEq.gain.value = 2.4;

        // Smooth non-resonant lowpass at 920 Hz eliminates any upper-mid/treble harshness
        this.lowpass = ctx.createBiquadFilter();
        this.lowpass.type = 'lowpass';
        this.lowpass.frequency.value = 920;
        this.lowpass.Q.value = 0.52;

        this.busGain = ctx.createGain();
        this.busGain.gain.value = 0.0;

        this.voiceInput.connect(this.highpass);
        this.highpass.connect(this.warmthEq);
        this.warmthEq.connect(this.lowpass);
        this.lowpass.connect(this.busGain);
        this.busGain.connect(destinationNode);

        this.refreshPlayback();
    }

    _computeTargetGain() {
        if (!this.masterEnabled || !this.musicEnabled || !this.contextActive || this.suspendedByVisibility) {
            return 0.0;
        }
        const envFactor = 0.35 + 0.65 * Math.max(0, Math.min(1, this.envScale));
        return LOBBY_MUSIC_MAX_GAIN * this.musicVolume * envFactor;
    }

    shouldPlay() {
        return Boolean(
            this.ctx
            && this.voiceInput
            && this.busGain
            && this.ctx.state === 'running'
            && this.masterEnabled
            && this.musicEnabled
            && this.musicVolume > 0.005
            && this.contextActive
            && !this.suspendedByVisibility
        );
    }

    setContextActive(active) {
        const next = Boolean(active);
        if (this.contextActive === next) return;
        this.contextActive = next;
        this.refreshPlayback();
    }

    setMasterEnabled(enabled) {
        this.masterEnabled = Boolean(enabled);
        this.refreshPlayback();
    }

    setMusicEnabled(enabled, persist = true) {
        this.musicEnabled = Boolean(enabled);
        if (persist) {
            LOBBY_MUSIC_savePrefs({ enabled: this.musicEnabled, volume: this.musicVolume });
        }
        this.refreshPlayback();
    }

    setMusicVolume(vol, persist = true) {
        this.musicVolume = LOBBY_MUSIC_clampVol(vol, this.musicVolume);
        if (persist) {
            LOBBY_MUSIC_savePrefs({ enabled: this.musicEnabled, volume: this.musicVolume });
        }
        this.refreshPlayback();
    }

    setEnvVolumeScale(vol) {
        const num = Number(vol);
        this.envScale = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 1.0;
        if (this._isPlaying && this.ctx && this.busGain) {
            const now = this.ctx.currentTime;
            this.busGain.gain.cancelScheduledValues(now);
            this.busGain.gain.setValueAtTime(Math.max(0, this.busGain.gain.value), now);
            this.busGain.gain.setTargetAtTime(this._computeTargetGain(), now, 0.12);
        }
    }

    setVisibilitySuspended(suspended) {
        this.suspendedByVisibility = Boolean(suspended);
        this.refreshPlayback();
    }

    getState() {
        return {
            enabled: this.musicEnabled,
            volume: this.musicVolume,
            contextActive: this.contextActive,
            isPlaying: this._isPlaying
        };
    }

    refreshPlayback() {
        if (!this.ctx || !this.busGain) return;
        const now = this.ctx.currentTime;
        const wantPlay = this.shouldPlay();

        if (wantPlay) {
            if (this._pauseDrainTimer) {
                clearTimeout(this._pauseDrainTimer);
                this._pauseDrainTimer = null;
            }
            const target = this._computeTargetGain();
            this.busGain.gain.cancelScheduledValues(now);
            this.busGain.gain.setValueAtTime(Math.max(0, this.busGain.gain.value), now);
            this.busGain.gain.setTargetAtTime(target, now, 0.20);

            if (!this._isPlaying) {
                this._isPlaying = true;
                this._nextNoteTime = now + 0.05;
                this._tickScheduler();
                if (!this._schedulerTimer) {
                    this._schedulerTimer = setInterval(() => this._tickScheduler(), LOBBY_MUSIC_TICK_MS);
                }
            }
        } else {
            this.busGain.gain.cancelScheduledValues(now);
            this.busGain.gain.setValueAtTime(Math.max(0, this.busGain.gain.value), now);
            this.busGain.gain.setTargetAtTime(0.0, now, 0.10);

            if (this._schedulerTimer) {
                clearInterval(this._schedulerTimer);
                this._schedulerTimer = null;
            }
            if (this._isPlaying) {
                if (this._pauseDrainTimer) clearTimeout(this._pauseDrainTimer);
                this._pauseDrainTimer = setTimeout(() => {
                    this._pauseDrainTimer = null;
                    if (!this.shouldPlay()) {
                        this._isPlaying = false;
                    }
                }, 460);
            }
        }
    }

    _tickScheduler() {
        if (!this.shouldPlay()) {
            this.refreshPlayback();
            return;
        }
        const now = this.ctx.currentTime;
        if (this._nextNoteTime < now - 0.25) {
            this._nextNoteTime = now + 0.04;
        }
        while (this._nextNoteTime < now + LOBBY_MUSIC_LOOKAHEAD_SEC) {
            this._scheduleStep(this._stepIndex, this._nextNoteTime);
            this._nextNoteTime += LOBBY_MUSIC_STEP_SEC;
            this._stepIndex = (this._stepIndex + 1) % (LOBBY_MUSIC_CHORDS.length * 8);
        }
    }

    _scheduleStep(globalStep, t0) {
        const barIdx = Math.floor(globalStep / 8) % LOBBY_MUSIC_CHORDS.length;
        const stepInBar = globalStep % 8;
        const chord = LOBBY_MUSIC_CHORDS[barIdx];
        if (!chord) return;

        // 1. Sustained warm pad chord at start of every bar
        if (stepInBar === 0) {
            const barDur = LOBBY_MUSIC_STEP_SEC * 8;
            this._spawnWarmPadChord(chord.padHz, t0, barDur);
            this._spawnSubBass(chord.bassHz, t0, LOBBY_MUSIC_STEP_SEC * 4.6, 0.16);
        } else if (stepInBar === 5) {
            // Soft fifth bass pulse on beat 3.5
            this._spawnSubBass(chord.altBassHz, t0, LOBBY_MUSIC_STEP_SEC * 2.6, 0.10);
        }

        // 2. Soft low-mid Rhodes/marimba arpeggio note
        const arpVel = LOBBY_MUSIC_ARP_VEL[stepInBar] || 0;
        if (arpVel > 0) {
            const noteHz = chord.arpHz[stepInBar % chord.arpHz.length];
            this._spawnMellowArp(noteHz, t0, LOBBY_MUSIC_STEP_SEC * 1.65, 0.075 * arpVel);
        }
    }

    _spawnWarmPadChord(freqs, t0, barDur) {
        if (!this.ctx || !this.voiceInput || !Array.isArray(freqs)) return;
        const ctx = this.ctx;
        const attack = 0.44;
        const release = 0.62;
        const tEnd = t0 + barDur + release;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.048, t0 + attack);
        env.gain.setValueAtTime(0.044, t0 + barDur * 0.82);
        env.gain.exponentialRampToValueAtTime(0.0001, tEnd);
        env.connect(this.voiceInput);

        const oscs = [];
        for (let i = 0; i < freqs.length; i++) {
            const hz = freqs[i];
            const oscA = ctx.createOscillator();
            oscA.type = i < 2 ? 'sine' : 'triangle';
            oscA.frequency.setValueAtTime(hz, t0);
            oscA.detune.setValueAtTime((i % 2 === 0 ? 1 : -1) * 4.5, t0);
            oscA.connect(env);
            oscA.start(t0);
            oscA.stop(tEnd + 0.02);
            oscs.push(oscA);
        }

        const lastOsc = oscs[oscs.length - 1];
        if (lastOsc) {
            lastOsc.onended = () => {
                for (let i = 0; i < oscs.length; i++) {
                    try { oscs[i].disconnect(); } catch (_) {}
                }
                try { env.disconnect(); } catch (_) {}
            };
        }
    }

    _spawnSubBass(freqHz, t0, durSec, peakGain) {
        if (!this.ctx || !this.voiceInput) return;
        const ctx = this.ctx;
        const tEnd = t0 + durSec;

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqHz, t0);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(peakGain, t0 + 0.055);
        env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        osc.connect(env);
        env.connect(this.voiceInput);
        osc.onended = () => {
            try { osc.disconnect(); env.disconnect(); } catch (_) {}
        };
        osc.start(t0);
        osc.stop(tEnd + 0.02);
    }

    _spawnMellowArp(freqHz, t0, durSec, peakGain) {
        if (!this.ctx || !this.voiceInput) return;
        const ctx = this.ctx;
        const tEnd = t0 + durSec;

        const oscSine = ctx.createOscillator();
        oscSine.type = 'sine';
        oscSine.frequency.setValueAtTime(freqHz, t0);

        const oscTri = ctx.createOscillator();
        oscTri.type = 'triangle';
        oscTri.frequency.setValueAtTime(freqHz, t0);

        const noteLp = ctx.createBiquadFilter();
        noteLp.type = 'lowpass';
        noteLp.frequency.setValueAtTime(760, t0);
        noteLp.frequency.exponentialRampToValueAtTime(360, tEnd);
        noteLp.Q.value = 0.5;

        const triMix = ctx.createGain();
        triMix.gain.value = 0.36;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(peakGain, t0 + 0.022);
        env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        oscSine.connect(noteLp);
        oscTri.connect(triMix);
        triMix.connect(noteLp);
        noteLp.connect(env);
        env.connect(this.voiceInput);

        oscSine.onended = () => {
            try {
                oscSine.disconnect();
                oscTri.disconnect();
                triMix.disconnect();
                noteLp.disconnect();
                env.disconnect();
            } catch (_) {}
        };
        oscSine.start(t0);
        oscTri.start(t0);
        oscSine.stop(tEnd + 0.02);
        oscTri.stop(tEnd + 0.02);
    }
}
