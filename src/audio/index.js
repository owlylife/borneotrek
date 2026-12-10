/* =====================================================================
   2. PROCEDURAL AUDIO ENGINE (ENGINE, WATER SPLASH, GRAVEL, MATH & FUEL SFX)
   ===================================================================== */
export class RallyAudio {
    constructor() {
        this.enabled = true;
        this.initialized = false;
        this.engineOsc1 = null;
        this.engineOsc2 = null;
        this.engineFilter = null;
        this.engineGain = null;
        this.surfaceNoise = null;
        this.surfaceFilter = null;
        this.surfaceGain = null;
        this.nitroNoise = null;
        this.nitroGain = null;
        this.synth = null;
        this.drum = null;
    }

    async init() {
        if (this.initialized || typeof Tone === 'undefined') return;
        try {
            await Tone.start();
            const master = new Tone.Gain(0.55).toDestination();

            // Dual-oscillator Engine Synth
            this.engineGain = new Tone.Gain(0).connect(master);
            this.engineFilter = new Tone.Filter(340, 'lowpass').connect(this.engineGain);
            this.engineOsc1 = new Tone.Oscillator(62, 'sawtooth').connect(this.engineFilter).start();
            this.engineOsc2 = new Tone.Oscillator(124, 'triangle').connect(this.engineFilter).start();

            // Surface / Drift / River Water Splash Noise
            this.surfaceGain = new Tone.Gain(0).connect(master);
            this.surfaceFilter = new Tone.Filter(950, 'bandpass').connect(this.surfaceGain);
            this.surfaceFilter.Q.value = 1.6;
            this.surfaceNoise = new Tone.Noise('pink').connect(this.surfaceFilter).start();

            // Nitro Afterburner Whoosh
            this.nitroGain = new Tone.Gain(0).connect(master);
            const nitroFilter = new Tone.Filter(580, 'bandpass').connect(this.nitroGain);
            this.nitroNoise = new Tone.Noise('white').connect(nitroFilter).start();

            // Melodic Chime / Buzzer PolySynth
            this.synth = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: 'triangle' },
                envelope: { attack: 0.01, decay: 0.18, sustain: 0.06, release: 0.25 }
            }).connect(master);

            // Pothole Thud & Collision Membrane Drum
            this.drum = new Tone.MembraneSynth({
                pitchDecay: 0.06,
                octaves: 5,
                envelope: { attack: 0.005, decay: 0.28, sustain: 0.01, release: 0.3 }
            }).connect(master);

            this.initialized = true;
        } catch (err) {
            console.warn('Audio init skipped:', err);
        }
    }

    setEnabled(flag) {
        this.enabled = flag;
        if (!flag) this.muteContinuous();
    }

    muteContinuous() {
        if (!this.initialized) return;
        try {
            this.engineGain.gain.rampTo(0, 0.08);
            this.surfaceGain.gain.rampTo(0, 0.08);
            this.nitroGain.gain.rampTo(0, 0.08);
        } catch (_) {}
    }

    update(speedRatio, isDrifting, nitroState, surfaceType, isDiesel, active) {
        if (!this.initialized || !this.enabled || !active) {
            this.muteContinuous();
            return;
        }
        try {
            const gearFloat = Math.min(5.99, speedRatio * 5.5);
            const gearFrac = gearFloat - Math.floor(gearFloat);
            // Deeper rumble for 4x4 diesel utes, higher rev for hatchbacks/SUVs
            const pitchScale = isDiesel ? 0.78 : 1.05;
            const basePitch = (48 + speedRatio * 88 + gearFrac * 52 + (nitroState > 0 ? 24 : 0)) * pitchScale;

            this.engineOsc1.frequency.rampTo(basePitch, 0.05);
            this.engineOsc2.frequency.rampTo(basePitch * 1.98, 0.05);
            this.engineFilter.frequency.rampTo(260 + speedRatio * 1250 + (nitroState === 2 ? 750 : 0), 0.06);
            this.engineGain.gain.rampTo(0.11 + speedRatio * 0.11, 0.08);

            // Dynamic terrain sound (water rushing, gravel crunch, or drift screech)
            if (surfaceType === 'river' && speedRatio > 0.1) {
                this.surfaceFilter.frequency.rampTo(720, 0.05);
                this.surfaceGain.gain.rampTo(0.16 * Math.min(1, speedRatio * 1.6), 0.06);
            } else if ((surfaceType === 'gravel' || surfaceType === 'dirt') && speedRatio > 0.15) {
                this.surfaceFilter.frequency.rampTo(isDrifting ? 1500 : 1100, 0.05);
                this.surfaceGain.gain.rampTo(isDrifting ? 0.13 : 0.065, 0.06);
            } else if (isDrifting && speedRatio > 0.25) {
                this.surfaceFilter.frequency.rampTo(1750, 0.05);
                this.surfaceGain.gain.rampTo(0.11, 0.06);
            } else {
                this.surfaceGain.gain.rampTo(0, 0.08);
            }

            const nVol = nitroState === 2 ? 0.21 : (nitroState === 1 ? 0.12 : 0);
            this.nitroGain.gain.rampTo(nVol, 0.08);
        } catch (_) {}
    }

    playCountdown(isGo) {
        if (!this.initialized || !this.enabled) return;
        try {
            if (isGo) this.synth.triggerAttackRelease(['C5', 'E5', 'G5', 'C6'], '0.32');
            else this.synth.triggerAttackRelease('G4', '0.16');
        } catch (_) {}
    }

    playMathCorrect() {
        if (!this.initialized || !this.enabled) return;
        try {
            this.synth.triggerAttackRelease(['C5', 'E5', 'G5', 'B5'], '0.28');
            setTimeout(() => {
                if (this.enabled) this.synth.triggerAttackRelease(['E5', 'G5', 'C6'], '0.26');
            }, 110);
        } catch (_) {}
    }

    playMathWrong() {
        if (!this.initialized || !this.enabled) return;
        try {
            this.drum.triggerAttackRelease('C1', '0.32');
            this.synth.triggerAttackRelease(['F3', 'F#3', 'C4'], '0.35');
        } catch (_) {}
    }

    playPothole() {
        if (!this.initialized || !this.enabled) return;
        try {
            this.drum.triggerAttackRelease('G1', '0.14');
        } catch (_) {}
    }

    playPickup() {
        if (!this.initialized || !this.enabled) return;
        try {
            this.synth.triggerAttackRelease(['E5', 'A5'], '0.16');
        } catch (_) {}
    }

    playFuelPickup() {
        if (!this.initialized || !this.enabled) return;
        try {
            this.synth.triggerAttackRelease(['D5', 'F#5', 'A5'], '0.18');
            setTimeout(() => {
                if (this.enabled) this.synth.triggerAttackRelease(['A5', 'D6'], '0.18');
            }, 95);
        } catch (_) {}
    }
}

export const audio = new RallyAudio();

