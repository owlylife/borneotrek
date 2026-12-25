/* ============================================================================
   BORNEOTREK — 100% PROCEDURAL WEB AUDIO COMBUSTION-PULSE SYNTHESIZER
   Discrete 4-stroke cylinder firing impulse physical model (I3 / I4 / V6),
   dual-stage EV-to-ICE hybrid blending, 23,000 RPM pure-EV inverter whine,
   and airborne RPM flare + landing driveline catch across all 21 vehicles.
   Zero external audio samples. Zero external synth libraries.
   ============================================================================ */

const LEGACY_VEHICLE_ID_MAP = {
    hilux: 'toyota_hilux_rogue',
    dmax: 'isuzu_dmax_xterrain',
    triton: 'mitsubishi_triton_athlete',
    shark6: 'byd_shark_6',
    ranger: 'ford_ranger_wildtrak',
    x50: 'proton_x50',
    x70: 'proton_x70',
    ativa: 'perodua_ativa_turbo',
    myvi: 'perodua_myvi_av',
    axia: 'perodua_axia_av',
    saga: 'proton_saga_premium'
};

function createProfile(id, label, cfg) {
    const isEV = cfg.cylinders === 0;
    const isDiesel = cfg.diesel_clatter_gain > 0.01;
    const isHybrid = !isEV && cfg.generator_engage_throttle !== undefined && cfg.generator_engage_throttle !== null;
    const lpRange = cfg.exhaust_lowpass_range_hz || [320, 2200];
    const lpIdleHz = lpRange[0];
    const lpMaxHz = lpRange[1];
    const turboSpoolHz = cfg.turbo_spool_hz || 0;
    const hasTurbo = !isEV && (cfg.turbo_whistle_gain || 0) > 0.001 && turboSpoolHz > 0;
    let turboMinHz = 0;
    let turboMaxHz = 0;
    let turboBandpassQ = 4.0;
    let turboLowpassHz = 3000;
    let turboMixScale = 0.0;
    if (hasTurbo) {
        if (isDiesel) {
            turboMinHz = Math.max(1580, Math.min(1850, Math.round(turboSpoolHz * 0.68)));
            turboMaxHz = Math.max(2450, Math.min(2800, Math.round(turboSpoolHz * 1.02)));
            turboBandpassQ = 4.6;
            turboLowpassHz = 2950;
            turboMixScale = 0.52;
        } else {
            turboMinHz = Math.max(2150, Math.min(2450, Math.round(turboSpoolHz * 0.68)));
            turboMaxHz = Math.max(3750, Math.min(4200, Math.round(turboSpoolHz * 1.15)));
            turboBandpassQ = 7.8;
            turboLowpassHz = 4800;
            turboMixScale = 1.0;
        }
    }

    return {
        id,
        label,
        // Exact NEW CAR SPECS.txt engine_audio contract fields
        architecture: cfg.architecture,
        cylinders: cfg.cylinders,
        idle_rpm: cfg.idle_rpm,
        redline_rpm: cfg.redline_rpm,
        firing_order: cfg.firing_order,
        pulse_hardness: cfg.pulse_hardness,
        diesel_clatter_gain: cfg.diesel_clatter_gain,
        sub_bass_rumble: cfg.sub_bass_rumble,
        turbo_spool_hz: turboSpoolHz,
        turbo_whistle_gain: cfg.turbo_whistle_gain,
        blowoff_chirp: Boolean(cfg.blowoff_chirp),
        ev_whine_gain: cfg.ev_whine_gain || 0.0,
        ev_inverter_base_hz: cfg.ev_inverter_base_hz || 0,
        ev_harmonic_ratio: cfg.ev_harmonic_ratio || 3.0,
        generator_engage_throttle: cfg.generator_engage_throttle !== undefined ? cfg.generator_engage_throttle : null,
        exhaust_lowpass_range_hz: [lpIdleHz, lpMaxHz],
        shift_cut_ms: cfg.shift_cut_ms || 0,
        overrun_crackle: cfg.overrun_crackle || 0.0,

        // Internal DSP & transmission parameters derived from exact spec
        idleRpm: cfg.idle_rpm,
        redlineRpm: cfg.redline_rpm,
        iceMinRpm: cfg.idle_rpm > 0 ? cfg.idle_rpm : (isEV ? 0 : (cfg.iceMinRpm || 1050)),
        fuelType: isEV ? 'pure_ev' : (isDiesel ? 'diesel_turbo' : (isHybrid ? 'hybrid' : (cfg.turbo_whistle_gain > 0 ? 'petrol_turbo' : 'petrol_na'))),
        transType: cfg.transType || 'at',
        gearCount: cfg.gearCount || 6,
        shiftCutMs: cfg.shift_cut_ms || 0,
        subBassHz: cfg.subBassHz || (isDiesel ? 100 : (cfg.cylinders === 6 ? 108 : 144)),
        subBassGain: cfg.sub_bass_rumble,
        lowShelfDb: cfg.lowShelfDb !== undefined ? cfg.lowShelfDb : (2.0 + cfg.sub_bass_rumble * 7.0),
        intakeResHz: cfg.intakeResHz || (isDiesel ? 760 : (cfg.cylinders === 6 ? 980 : 1240)),
        vvtiRaspGain: cfg.vvtiRaspGain !== undefined ? cfg.vvtiRaspGain : (isDiesel ? 0.14 : (isEV ? 0.0 : 0.44)),
        clatterHz: cfg.clatterHz || 2320,
        clatterGain: cfg.diesel_clatter_gain,
        pulseHardness: cfg.pulse_hardness,
        turboWhistleGain: hasTurbo ? cfg.turbo_whistle_gain : 0.0,
        hasTurbo,
        turboMinHz,
        turboMaxHz,
        turboBandpassQ,
        turboLowpassHz,
        turboMixScale,
        blowoffChirp: hasTurbo && Boolean(cfg.blowoff_chirp),
        bovStyle: hasTurbo && cfg.blowoff_chirp ? (cfg.bovStyle || 'bov_hiss') : 'none',
        bovGain: hasTurbo && cfg.blowoff_chirp ? (cfg.bovGain || 0.46) : 0.0,
        evWhineGain: cfg.ev_whine_gain || 0.0,
        evInverterBaseHz: cfg.ev_inverter_base_hz || 380,
        evHarmonicRatio: cfg.ev_harmonic_ratio || 3.0,
        generatorEngageThrottle: cfg.generator_engage_throttle !== undefined ? cfg.generator_engage_throttle : null,
        isHybrid,
        isEV,
        overrunCrackle: cfg.overrun_crackle || 0.0,
        driveCurve: cfg.driveCurve !== undefined ? cfg.driveCurve : (1.85 + cfg.pulse_hardness * 1.55),
        lpIdleHz,
        lpMaxHz,
        jitterBase: cfg.jitterBase !== undefined ? cfg.jitterBase : (isDiesel ? 0.048 : (cfg.cylinders === 3 ? 0.040 : (cfg.cylinders === 6 ? 0.032 : 0.028))),
        revUpRate: cfg.revUpRate || (isEV ? 12.0 : (isDiesel ? 7.6 : 9.6)),
        revDownRate: cfg.revDownRate || (isEV ? 9.5 : (isDiesel ? 5.3 : 6.6)),
        convolverWet: cfg.convolverWet !== undefined ? cfg.convolverWet : (isEV ? 0.14 : (isDiesel ? 0.29 : 0.25))
    };
}

// Complete 21-Vehicle Acoustic Profile Table (1-to-1 with NEW CAR SPECS.txt & src/data/catalog.js)
export const ENGINE_ACOUSTIC_PROFILES = {
    // [01] TOYOTA HILUX 2.8 ROGUE
    toyota_hilux_rogue: createProfile('toyota_hilux_rogue', '2.8L I4 VNT Turbo Diesel (6AT)', {
        architecture: '2.8L_I4_Turbo_Diesel',
        cylinders: 4,
        idle_rpm: 750,
        redline_rpm: 4400,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.85,
        diesel_clatter_gain: 0.78,
        sub_bass_rumble: 0.85,
        turbo_spool_hz: 2400,
        turbo_whistle_gain: 0.35,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [240, 1450],
        shift_cut_ms: 140,
        overrun_crackle: 0.05,
        transType: 'at',
        gearCount: 6,
        subBassHz: 98,
        intakeResHz: 750,
        clatterHz: 2280,
        revUpRate: 7.4,
        revDownRate: 5.2
    }),

    // [02] ISUZU D-MAX 3.0 X-TERRAIN
    isuzu_dmax_xterrain: createProfile('isuzu_dmax_xterrain', '3.0L I4 VGS Turbo Diesel (6AT)', {
        architecture: '3.0L_I4_VGS_Turbo_Diesel',
        cylinders: 4,
        idle_rpm: 700,
        redline_rpm: 4200,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.92,
        diesel_clatter_gain: 0.90,
        sub_bass_rumble: 0.92,
        turbo_spool_hz: 2150,
        turbo_whistle_gain: 0.42,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [210, 1350],
        shift_cut_ms: 145,
        overrun_crackle: 0.05,
        transType: 'at',
        gearCount: 6,
        subBassHz: 92,
        intakeResHz: 720,
        clatterHz: 2180,
        revUpRate: 7.2,
        revDownRate: 5.0
    }),

    // [03] MITSUBISHI TRITON ATHLETE
    mitsubishi_triton_athlete: createProfile('mitsubishi_triton_athlete', '2.4L I4 Bi-Turbo Diesel (6AT)', {
        architecture: '2.4L_I4_BiTurbo_Diesel',
        cylinders: 4,
        idle_rpm: 760,
        redline_rpm: 4500,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.80,
        diesel_clatter_gain: 0.72,
        sub_bass_rumble: 0.80,
        turbo_spool_hz: 2650,
        turbo_whistle_gain: 0.45,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [250, 1550],
        shift_cut_ms: 135,
        overrun_crackle: 0.08,
        transType: 'at',
        gearCount: 6,
        subBassHz: 102,
        intakeResHz: 790,
        clatterHz: 2420,
        revUpRate: 7.9,
        revDownRate: 5.5
    }),

    // [04] BYD SHARK 6
    byd_shark_6: createProfile('byd_shark_6', '1.5T DMO Dual-Motor PHEV (E-CVT)', {
        architecture: '1.5T_DMO_Dual_Motor_PHEV',
        cylinders: 4,
        idle_rpm: 0,
        redline_rpm: 5200,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.35,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.45,
        turbo_spool_hz: 3100,
        turbo_whistle_gain: 0.25,
        blowoff_chirp: false,
        ev_whine_gain: 0.75,
        ev_inverter_base_hz: 155,
        ev_harmonic_ratio: 1.5,
        generator_engage_throttle: 0.55,
        exhaust_lowpass_range_hz: [300, 1600],
        shift_cut_ms: 0,
        overrun_crackle: 0.0,
        transType: 'ecvt_phev',
        gearCount: 1,
        iceMinRpm: 1100,
        subBassHz: 134,
        intakeResHz: 1100,
        vvtiRaspGain: 0.24,
        revUpRate: 7.2,
        revDownRate: 5.4
    }),

    // [05] FORD RANGER 2.0 BI-TURBO WILDTRAK
    ford_ranger_wildtrak: createProfile('ford_ranger_wildtrak', '2.0L I4 Bi-Turbo Diesel (10AT)', {
        architecture: '2.0L_I4_BiTurbo_Diesel',
        cylinders: 4,
        idle_rpm: 780,
        redline_rpm: 4600,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.78,
        diesel_clatter_gain: 0.68,
        sub_bass_rumble: 0.82,
        turbo_spool_hz: 2800,
        turbo_whistle_gain: 0.48,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [260, 1650],
        shift_cut_ms: 95,
        overrun_crackle: 0.05,
        transType: 'at',
        gearCount: 10,
        subBassHz: 104,
        intakeResHz: 780,
        clatterHz: 2380,
        revUpRate: 7.8,
        revDownRate: 5.4
    }),

    // [06] FORD RANGER RAPTOR 3.0L V6 TWIN-TURBO
    ford_ranger_raptor_v6: createProfile('ford_ranger_raptor_v6', '3.0L V6 Twin-Turbo EcoBoost (10AT Baja)', {
        architecture: '3.0L_V6_TwinTurbo_EcoBoost',
        cylinders: 6,
        idle_rpm: 820,
        redline_rpm: 6250,
        firing_order: '1-4-2-5-3-6',
        pulse_hardness: 0.76,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.88,
        turbo_spool_hz: 3400,
        turbo_whistle_gain: 0.62,
        blowoff_chirp: true,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [360, 2900],
        shift_cut_ms: 80,
        overrun_crackle: 0.85,
        transType: 'at_sport',
        gearCount: 10,
        subBassHz: 106,
        lowShelfDb: 7.2,
        intakeResHz: 1020,
        vvtiRaspGain: 0.56,
        bovStyle: 'flutter_chirp',
        bovGain: 0.56,
        revUpRate: 10.6,
        revDownRate: 7.4,
        convolverWet: 0.31
    }),

    // [07] BYD SHARK 6 PERFORMANCE 2.0T DMO
    byd_shark_6_performance: createProfile('byd_shark_6_performance', '2.0T DMO High-Output PHEV (E-CVT)', {
        architecture: '2.0T_DMO_HighOutput_PHEV',
        cylinders: 4,
        idle_rpm: 0,
        redline_rpm: 5800,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.52,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.62,
        turbo_spool_hz: 3300,
        turbo_whistle_gain: 0.42,
        blowoff_chirp: true,
        ev_whine_gain: 0.85,
        ev_inverter_base_hz: 165,
        ev_harmonic_ratio: 1.5,
        generator_engage_throttle: 0.38,
        exhaust_lowpass_range_hz: [340, 2100],
        shift_cut_ms: 0,
        overrun_crackle: 0.25,
        transType: 'ecvt_phev',
        gearCount: 1,
        iceMinRpm: 1150,
        subBassHz: 124,
        intakeResHz: 1160,
        vvtiRaspGain: 0.34,
        bovStyle: 'bov_hiss',
        bovGain: 0.44,
        revUpRate: 8.6,
        revDownRate: 6.2
    }),

    // [08] TOYOTA HILUX GR SPORT 2.8
    toyota_hilux_gr_sport: createProfile('toyota_hilux_gr_sport', '2.8L I4 GR-Tuned Turbo Diesel (6AT Paddle)', {
        architecture: '2.8L_I4_GR_Tuned_Turbo_Diesel',
        cylinders: 4,
        idle_rpm: 780,
        redline_rpm: 4600,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.88,
        diesel_clatter_gain: 0.75,
        sub_bass_rumble: 0.90,
        turbo_spool_hz: 2600,
        turbo_whistle_gain: 0.52,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [280, 1750],
        shift_cut_ms: 115,
        overrun_crackle: 0.15,
        transType: 'at_sport',
        gearCount: 6,
        subBassHz: 96,
        intakeResHz: 810,
        clatterHz: 2340,
        revUpRate: 8.2,
        revDownRate: 5.8
    }),

    // [09] SUZUKI JIMNY 5-DOOR 1.5 ALLGRIP PRO
    suzuki_jimny_5door: createProfile('suzuki_jimny_5door', '1.5L K15B I4 NA + Transfer Case (4AT)', {
        architecture: '1.5L_K15B_I4_NA_TransferCase',
        cylinders: 4,
        idle_rpm: 800,
        redline_rpm: 6000,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.58,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.35,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 0.22,
        ev_inverter_base_hz: 290,
        ev_harmonic_ratio: 2.0,
        exhaust_lowpass_range_hz: [380, 2400],
        shift_cut_ms: 160,
        overrun_crackle: 0.10,
        transType: 'at',
        gearCount: 4,
        subBassHz: 146,
        intakeResHz: 1280,
        vvtiRaspGain: 0.44,
        revUpRate: 8.6,
        revDownRate: 5.8
    }),

    // [10] GWM TANK 300 2.0T HEV
    gwm_tank_300_hev: createProfile('gwm_tank_300_hev', '2.0L I4 Turbo Hybrid (9HAT)', {
        architecture: '2.0L_I4_Turbo_Hybrid',
        cylinders: 4,
        idle_rpm: 750,
        redline_rpm: 5800,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.65,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.72,
        turbo_spool_hz: 2950,
        turbo_whistle_gain: 0.45,
        blowoff_chirp: true,
        ev_whine_gain: 0.35,
        ev_inverter_base_hz: 145,
        ev_harmonic_ratio: 1.5,
        generator_engage_throttle: 0.28,
        exhaust_lowpass_range_hz: [310, 2150],
        shift_cut_ms: 110,
        overrun_crackle: 0.20,
        transType: 'at',
        gearCount: 9,
        subBassHz: 118,
        intakeResHz: 1080,
        vvtiRaspGain: 0.36,
        bovStyle: 'bov_hiss',
        bovGain: 0.42,
        revUpRate: 8.8,
        revDownRate: 6.0
    }),

    // [11] PROTON X50
    proton_x50: createProfile('proton_x50', '1.5L I3 TGDi Turbo (7DCT)', {
        architecture: '1.5L_I3_TGDI_Turbo',
        cylinders: 3,
        idle_rpm: 850,
        redline_rpm: 6000,
        firing_order: '1-2-3',
        pulse_hardness: 0.68,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.52,
        turbo_spool_hz: 3500,
        turbo_whistle_gain: 0.55,
        blowoff_chirp: true,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [380, 2600],
        shift_cut_ms: 65,
        overrun_crackle: 0.35,
        transType: 'dct7',
        gearCount: 7,
        subBassHz: 132,
        intakeResHz: 1150,
        vvtiRaspGain: 0.48,
        bovStyle: 'bov_hiss',
        bovGain: 0.48,
        revUpRate: 10.4,
        revDownRate: 7.2
    }),

    // [12] PROTON X70
    proton_x70: createProfile('proton_x70', '1.5L I3 TGDi Refined Turbo (7DCT)', {
        architecture: '1.5L_I3_TGDI_Refined_Turbo',
        cylinders: 3,
        idle_rpm: 800,
        redline_rpm: 5800,
        firing_order: '1-2-3',
        pulse_hardness: 0.55,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.48,
        turbo_spool_hz: 3250,
        turbo_whistle_gain: 0.40,
        blowoff_chirp: true,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [320, 2100],
        shift_cut_ms: 75,
        overrun_crackle: 0.15,
        transType: 'dct7',
        gearCount: 7,
        subBassHz: 126,
        intakeResHz: 1090,
        vvtiRaspGain: 0.40,
        bovStyle: 'bov_hiss',
        bovGain: 0.40,
        revUpRate: 9.4,
        revDownRate: 6.6
    }),

    // [13] OMODA C9 PHEV 1.5 TGDi
    omoda_c9_phev: createProfile('omoda_c9_phev', '1.5 TGDi Tri-Motor SuperHybrid (3DHT)', {
        architecture: '1.5TGDI_TriMotor_SuperHybrid',
        cylinders: 4,
        idle_rpm: 0,
        redline_rpm: 6000,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.50,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.58,
        turbo_spool_hz: 3450,
        turbo_whistle_gain: 0.46,
        blowoff_chirp: true,
        ev_whine_gain: 0.80,
        ev_inverter_base_hz: 168,
        ev_harmonic_ratio: 1.5,
        generator_engage_throttle: 0.35,
        exhaust_lowpass_range_hz: [350, 2350],
        shift_cut_ms: 55,
        overrun_crackle: 0.25,
        transType: 'dct7',
        gearCount: 3,
        iceMinRpm: 1120,
        subBassHz: 128,
        intakeResHz: 1180,
        vvtiRaspGain: 0.38,
        bovStyle: 'bov_hiss',
        bovGain: 0.44,
        revUpRate: 9.8,
        revDownRate: 6.8
    }),

    // [14] BYD SEALION 7 PERFORMANCE (PURE EV)
    byd_sealion_7_perf: createProfile('byd_sealion_7_perf', 'Dual-Motor 23,000 RPM Pure EV', {
        architecture: 'Dual_Motor_23000RPM_Pure_EV',
        cylinders: 0,
        idle_rpm: 0,
        redline_rpm: 23000,
        firing_order: 'none',
        pulse_hardness: 0.0,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.20,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 1.0,
        ev_inverter_base_hz: 160,
        ev_harmonic_ratio: 1.5,
        exhaust_lowpass_range_hz: [550, 980],
        shift_cut_ms: 0,
        overrun_crackle: 0.0,
        transType: 'ev_single',
        gearCount: 1,
        revUpRate: 13.0,
        revDownRate: 10.0,
        convolverWet: 0.12
    }),

    // [15] PERODUA ATIVA 1.0 TURBO AV
    perodua_ativa_turbo: createProfile('perodua_ativa_turbo', '1.0L 1KR-VET I3 Turbo (D-CVT)', {
        architecture: '1.0L_1KR_VET_I3_Turbo',
        cylinders: 3,
        idle_rpm: 880,
        redline_rpm: 6200,
        firing_order: '1-2-3',
        pulse_hardness: 0.72,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.35,
        turbo_spool_hz: 3800,
        turbo_whistle_gain: 0.58,
        blowoff_chirp: true,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [400, 2700],
        shift_cut_ms: 0,
        overrun_crackle: 0.22,
        transType: 'dcvt',
        gearCount: 7,
        subBassHz: 148,
        intakeResHz: 1240,
        vvtiRaspGain: 0.54,
        bovStyle: 'flutter_chirp',
        bovGain: 0.46,
        revUpRate: 9.4,
        revDownRate: 6.4
    }),

    // [16] PERODUA MYVI 1.5 AV
    perodua_myvi_av: createProfile('perodua_myvi_av', '1.5L 2NR-VE I4 Dual VVT-i NA (D-CVT)', {
        architecture: '1.5L_2NR_VE_I4_DualVVTi_NA',
        cylinders: 4,
        idle_rpm: 750,
        redline_rpm: 6400,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.55,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.30,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [420, 2850],
        shift_cut_ms: 0,
        overrun_crackle: 0.12,
        transType: 'dcvt',
        gearCount: 7,
        subBassHz: 156,
        intakeResHz: 1340,
        vvtiRaspGain: 0.62,
        revUpRate: 9.5,
        revDownRate: 6.4
    }),

    // [17] PERODUA AXIA 1.0 AV
    perodua_axia_av: createProfile('perodua_axia_av', '1.0L 1KR-VE I3 NA (D-CVT)', {
        architecture: '1.0L_1KR_VE_I3_NA',
        cylinders: 3,
        idle_rpm: 900,
        redline_rpm: 6300,
        firing_order: '1-2-3',
        pulse_hardness: 0.62,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.22,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [450, 2750],
        shift_cut_ms: 0,
        overrun_crackle: 0.05,
        transType: 'dcvt',
        gearCount: 7,
        subBassHz: 174,
        intakeResHz: 1420,
        vvtiRaspGain: 0.56,
        revUpRate: 9.8,
        revDownRate: 6.8
    }),

    // [18] PERODUA TRAZ 1.5
    perodua_traz: createProfile('perodua_traz', '1.5L 2NR-VE I4 NA Crossover (D-CVT)', {
        architecture: '1.5L_2NR_VE_I4_NA_Crossover',
        cylinders: 4,
        idle_rpm: 760,
        redline_rpm: 6300,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.50,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.34,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [390, 2550],
        shift_cut_ms: 0,
        overrun_crackle: 0.08,
        transType: 'dcvt',
        gearCount: 7,
        subBassHz: 152,
        intakeResHz: 1290,
        vvtiRaspGain: 0.52,
        revUpRate: 9.2,
        revDownRate: 6.2
    }),

    // [19] PROTON SAGA 1.5 PREMIUM
    proton_saga_premium: createProfile('proton_saga_premium', '1.5L I4 VVT-i NA Sedan (CVT)', {
        architecture: '1.5L_I4_VVTi_NA_Sedan',
        cylinders: 4,
        idle_rpm: 780,
        redline_rpm: 6200,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.58,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.36,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [400, 2650],
        shift_cut_ms: 0,
        overrun_crackle: 0.10,
        transType: 'cvt_stepped',
        gearCount: 6,
        subBassHz: 150,
        intakeResHz: 1260,
        vvtiRaspGain: 0.52,
        revUpRate: 8.8,
        revDownRate: 5.8
    }),

    // [20] PROTON S70 RS 1.5T
    proton_s70_rs: createProfile('proton_s70_rs', '1.5L I3 TGDi Sport Sedan (7DCT)', {
        architecture: '1.5L_I3_TGDI_Sport_Sedan',
        cylinders: 3,
        idle_rpm: 830,
        redline_rpm: 6200,
        firing_order: '1-2-3',
        pulse_hardness: 0.72,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.56,
        turbo_spool_hz: 3600,
        turbo_whistle_gain: 0.58,
        blowoff_chirp: true,
        ev_whine_gain: 0.0,
        exhaust_lowpass_range_hz: [390, 2850],
        shift_cut_ms: 60,
        overrun_crackle: 0.45,
        transType: 'dct7',
        gearCount: 7,
        subBassHz: 130,
        intakeResHz: 1180,
        vvtiRaspGain: 0.54,
        bovStyle: 'flutter_chirp',
        bovGain: 0.50,
        revUpRate: 10.8,
        revDownRate: 7.5
    }),

    // [21] HONDA CIVIC RS e:HEV
    honda_civic_rs: createProfile('honda_civic_rs', '2.0L Atkinson I4 e:HEV (Linear Shift)', {
        architecture: '2.0L_Atkinson_I4_eHEV_LinearShift',
        cylinders: 4,
        idle_rpm: 0,
        redline_rpm: 6500,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.62,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.44,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 0.48,
        ev_inverter_base_hz: 160,
        ev_harmonic_ratio: 1.5,
        generator_engage_throttle: 0.30,
        exhaust_lowpass_range_hz: [410, 3100],
        shift_cut_ms: 50,
        overrun_crackle: 0.18,
        transType: 'linear_shift_hev',
        gearCount: 6,
        iceMinRpm: 1150,
        subBassHz: 138,
        intakeResHz: 1360,
        vvtiRaspGain: 0.58,
        revUpRate: 10.5,
        revDownRate: 7.2
    }),

    // [22] PROTON X30 1.5 i-HEV
    proton_x30_ihev: createProfile('proton_x30_ihev', '1.5L Atkinson I4 i-HEV (11-in-1 DHT)', {
        architecture: '1.5L_Atkinson_I4_iHEV_DHT',
        cylinders: 4,
        idle_rpm: 0,
        redline_rpm: 5600,
        firing_order: '1-3-4-2',
        pulse_hardness: 0.46,
        diesel_clatter_gain: 0.0,
        sub_bass_rumble: 0.38,
        turbo_spool_hz: 0,
        turbo_whistle_gain: 0.0,
        blowoff_chirp: false,
        ev_whine_gain: 0.36,
        ev_inverter_base_hz: 150,
        ev_harmonic_ratio: 1.5,
        generator_engage_throttle: 0.32,
        exhaust_lowpass_range_hz: [340, 2250],
        shift_cut_ms: 0,
        overrun_crackle: 0.0,
        transType: 'ecvt_phev',
        gearCount: 1,
        iceMinRpm: 1100,
        subBassHz: 142,
        intakeResHz: 1220,
        vvtiRaspGain: 0.36,
        revUpRate: 8.8,
        revDownRate: 6.2
    })
};

// Inline AudioWorkletProcessor source generating discrete 4-stroke cylinder firing pulses (I3, I4, V6; 0-cyl pure EV silent)
const ENGINE_SYNTH_WORKLET_CODE = [
    'class BorneoCombustionProcessor extends AudioWorkletProcessor {',
    '    constructor() {',
    '        super();',
    '        this.sr = sampleRate || 48000;',
    '        this.invSr = 1.0 / this.sr;',
    '        this.firingPhase = 0.0;',
    '        this.lopePhase = 0.0;',
    '        this.cylIdx = 0;',
    '        this.periodJitter = 1.0;',
    '        this.rng = 0x5a7f3c91;',
    '        this.dcX1 = 0.0;',
    '        this.dcY1 = 0.0;',
    '        this.voicePtr = 0;',
    '        this.voices = [];',
    '        for (let i = 0; i < 8; i++) {',
    '            this.voices.push({',
    '                active: false, age: 0, amp: 0, attack: 0.0006, decay: 0.012,',
    '                f1: 120, f2: 1100, fK1: 2200, fK2: 3200, clatterAmp: 0',
    '            });',
    '        }',
    '        this.p = {',
    '            rpm: 750, idleRpm: 750, cylinders: 4, throttle: 0, load: 0.2,',
    '            subBassHz: 120, subBassGain: 0.5, intakeHz: 1100, intakeGain: 0.2,',
    '            clatterHz: 2300, clatterGain: 0.0, pulseHardness: 0.65, isDiesel: 0,',
    '            jitter: 0.03, shiftCutGain: 1.0, overrun: 0.0, pulseGain: 0.0',
    '        };',
    '        this.sRpm = 750;',
    '        this.sLoad = 0.2;',
    '        this.sGain = 0.0;',
    '        this.sCut = 1.0;',
    '        this.port.onmessage = (ev) => {',
    '            const d = ev.data;',
    '            if (d) Object.assign(this.p, d);',
    '        };',
    '    }',
    '    rand() {',
    '        let x = this.rng | 0;',
    '        x ^= x << 13;',
    '        x ^= x >> 17;',
    '        x ^= x << 5;',
    '        this.rng = x;',
    '        return (x / 2147483648.0);',
    '    }',
    '    process(inputs, outputs) {',
    '        const out = outputs[0];',
    '        if (!out || !out[0]) return true;',
    '        const ch0 = out[0];',
    '        const n = ch0.length;',
    '        const p = this.p;',
    '        const invSr = this.invSr;',
    '        const TWO_PI = 6.283185307179586;',
    '        const cyls = p.cylinders <= 0 ? 0 : (p.cylinders === 3 ? 3 : (p.cylinders === 6 ? 6 : 4));',
    '        if (cyls === 0) {',
    '            this.sGain *= 0.92;',
    '            for (let i = 0; i < n; i++) ch0[i] = 0.0;',
    '            return true;',
    '        }',
    '        const C3_AMP = [1.09, 0.88, 1.03];',
    '        const C3_PIT = [0.965, 1.042, 0.993];',
    '        const C3_TIM = [1.038, 0.958, 1.004];',
    '        const C4_AMP = [1.025, 0.978, 1.018, 0.979];',
    '        const C4_PIT = [0.992, 1.008, 0.996, 1.004];',
    '        const C6_AMP = [1.05, 0.96, 1.03, 0.95, 1.04, 0.97];',
    '        const C6_PIT = [0.985, 1.016, 0.992, 1.012, 0.988, 1.010];',
    '        const C6_TIM = [1.014, 0.986, 1.010, 0.990, 1.012, 0.988];',
    '        const hardness = Math.max(0.1, Math.min(1.0, p.pulseHardness || 0.6));',
    '        for (let i = 0; i < n; i++) {',
    '            this.sRpm += (p.rpm - this.sRpm) * 0.0045;',
    '            this.sLoad += (p.load - this.sLoad) * 0.0045;',
    '            this.sGain += (p.pulseGain - this.sGain) * 0.005;',
    '            this.sCut += (p.shiftCutGain - this.sCut) * 0.018;',
    '            const idleFloor = p.idleRpm > 100 ? p.idleRpm : 950;',
    '            const idleProx = Math.max(0.0, Math.min(1.0, 1.0 - (this.sRpm - idleFloor) / 980.0));',
    '            this.lopePhase += (2.45 * TWO_PI) * invSr;',
    '            if (this.lopePhase > TWO_PI) this.lopePhase -= TWO_PI;',
    '            const lopeMod = 1.0 + Math.sin(this.lopePhase) * 0.042 * idleProx;',
    '            const firingHz = Math.max(6.0, (this.sRpm / 60.0) * (cyls / 2.0));',
    '            this.firingPhase += (firingHz * lopeMod * this.periodJitter) * invSr;',
    '            if (this.firingPhase >= 1.0) {',
    '                this.firingPhase -= Math.floor(this.firingPhase);',
    '                this.cylIdx = (this.cylIdx + 1) % cyls;',
    '                let cAmp = 1.0, cPit = 1.0, cTim = 1.0;',
    '                if (cyls === 3) { cAmp = C3_AMP[this.cylIdx]; cPit = C3_PIT[this.cylIdx]; cTim = C3_TIM[this.cylIdx]; }',
    '                else if (cyls === 6) { cAmp = C6_AMP[this.cylIdx]; cPit = C6_PIT[this.cylIdx]; cTim = C6_TIM[this.cylIdx]; }',
    '                else { cAmp = C4_AMP[this.cylIdx]; cPit = C4_PIT[this.cylIdx]; }',
    '                const jAmt = p.jitter * (0.42 + 0.95 * idleProx);',
    '                this.periodJitter = Math.max(0.82, Math.min(1.18, cTim * (1.0 + this.rand() * jAmt)));',
    '                const ampJitter = Math.max(0.68, 1.0 + this.rand() * (jAmt * 1.55));',
    '                let strokeScale = (0.38 + 0.14 * hardness) + 0.72 * this.sLoad;',
    '                let crackleAttackBoost = 1.0;',
    '                if (p.throttle < 0.14 && p.overrun > 0.04) {',
    '                    const thresh = Math.max(0.56, 0.91 - p.overrun * 0.34);',
    '                    if (Math.abs(this.rand()) > thresh) {',
    '                        strokeScale = 0.68 + 0.95 * p.overrun;',
    '                        crackleAttackBoost = 0.55;',
    '                    } else {',
    '                        strokeScale = 0.24;',
    '                    }',
    '                }',
    '                const v = this.voices[this.voicePtr];',
    '                this.voicePtr = (this.voicePtr + 1) % 8;',
    '                v.active = true;',
    '                v.age = 0.0;',
    '                v.amp = strokeScale * cAmp * ampJitter;',
    '                const baseAtk = p.isDiesel > 0.5 ? 0.00034 : (0.00088 - hardness * 0.00046 + (1.0 - p.throttle) * 0.00036);',
    '                v.attack = Math.max(0.00024, baseAtk * crackleAttackBoost);',
    '                v.decay = Math.max(0.0028, Math.min(0.0175, 0.62 / Math.max(16.0, firingHz)));',
    '                v.f1 = p.subBassHz * cPit;',
    '                v.f2 = p.intakeHz * cPit * (0.90 + 0.18 * (this.sRpm / 6000.0));',
    '                const kSpread = 0.92 + 0.16 * Math.abs(this.rand());',
    '                v.fK1 = Math.max(1800.0, Math.min(2750.0, p.clatterHz * 0.92 * kSpread));',
    '                v.fK2 = Math.max(2550.0, Math.min(3600.0, p.clatterHz * 1.38 * kSpread));',
    '                v.clatterAmp = p.clatterGain * (0.42 + 0.58 * idleProx + 0.22 * p.throttle);',
    '            }',
    '            let sum = 0.0;',
    '            for (let k = 0; k < 8; k++) {',
    '                const v = this.voices[k];',
    '                if (!v.active) continue;',
    '                const t = v.age;',
    '                v.age = t + invSr;',
    '                if (t > 0.044) { v.active = false; continue; }',
    '                const u = t / v.attack;',
    '                const rise = u < 1.0 ? u : Math.exp(-(u - 1.0) * 0.72);',
    '                const envMain = Math.exp(-t / v.decay);',
    '                const spike = rise * envMain;',
    '                const blowdown = -0.46 * Math.exp(-t / (v.decay * 1.48)) * Math.sin(TWO_PI * v.f1 * t);',
    '                const chest = p.subBassGain * Math.exp(-t / (v.decay * 1.92)) * Math.sin(TWO_PI * v.f1 * t + 0.32);',
    '                const intake = p.intakeGain * Math.exp(-t / 0.0044) * Math.sin(TWO_PI * v.f2 * t);',
    '                let clatter = 0.0;',
    '                if (v.clatterAmp > 0.005 && t < 0.0058) {',
    '                    const kEnv = Math.exp(-t / 0.00135);',
    '                    clatter = v.clatterAmp * kEnv * (0.56 * Math.sin(TWO_PI * v.fK1 * t) + 0.44 * Math.sin(TWO_PI * v.fK2 * t) + 0.24 * this.rand());',
    '                }',
    '                sum += v.amp * (0.64 * (spike + blowdown) + chest + intake + clatter);',
    '            }',
    '            const dcOut = sum - this.dcX1 + 0.9975 * this.dcY1;',
    '            this.dcX1 = sum;',
    '            this.dcY1 = dcOut;',
    '            const scaled = dcOut * this.sCut * this.sGain;',
    '            ch0[i] = Math.max(-1.4, Math.min(1.4, scaled));',
    '        }',
    '        return true;',
    '    }',
    '}',
    'registerProcessor("borneo-combustion-processor", BorneoCombustionProcessor);'
].join('\n');

export class EngineSynth {
    constructor() {
        this.ctx = null;
        this.destination = null;
        this.ready = false;
        this._initPromise = null;
        this._initCtx = null;
        this.profile = ENGINE_ACOUSTIC_PROFILES.toyota_hilux_rogue;

        // Telemetry & transmission state
        this.rpm = this.profile.idleRpm;
        this.firingHz = (this.rpm / 60) * (this.profile.cylinders / 2);
        this.currentGear = 1;
        this.shiftCutTimer = 0;
        this.shiftCutTotal = 0.068;
        this.shiftCutDepth = 0.84;
        this.prevThrottle = 0;
        this.boostPressure = 0;
        this.boostHoldTimer = 0;
        this.peakBoostHeld = 0;
        this.peakRpmRatioHeld = 0;
        this.bovCooldown = 0;
        this.crackleCooldown = 0;
        this.prevNitroState = 0;
        this.nitroSurgeCooldown = 0;

        // Hybrid EV-to-ICE blending state
        this.iceBlend = 1.0;

        // Airborne RPM flare & landing driveline catch state
        this.wasAirborne = false;
        this.airborneFlare = 0;
        this.lastAirborneTime = 0;
        this.landingCatchTimer = 0;
        this.landingCatchDuration = 0.26;

        // Impact debounce & telemetry debug state
        this._lastImpactTime = -1;
        this._impactDebounceSec = 0.095;
        this.surfaceDebugState = {
            wheelSurface: 'asphalt',
            boostPressure: 0,
            turboHz: 0,
            bovCount: 0,
            lastImpactType: null,
            tarmacHumGain: 0,
            tarmacScreechGain: 0,
            gravelCrunchGain: 0,
            mudSquelchGain: 0,
            mudSprayGain: 0
        };

        // Core Web Audio DSP nodes
        this.pulseWorkletNode = null;
        this.fallbackScriptNode = null;
        this.fallbackKernel = null;

        this.preDriveFilter = null;
        this.waveShaper = null;
        this.throttleLowpass = null;
        this.convolver = null;
        this.dryGain = null;
        this.wetGain = null;
        this.engineBusGain = null;

        // Forced-induction & EV traction-inverter nodes
        this.sharedNoiseBuffer = null;
        this.whiteNoiseBuffer = null;
        this.granularNoiseBuffer = null;
        this.impactDriveCurve = null;

        this.turboNoiseSource = null;
        this.turboBandpass = null;
        this.turboLowpass = null;
        this.turboNoiseGain = null;
        this.turboWhineOsc = null;
        this.turboWhineGain = null;

        // Surface-aware tire, gravel & mud continuous buses
        this.tarmacHumSource = null;
        this.tarmacHumBandpass = null;
        this.tarmacHumLowpass = null;
        this.tarmacHumGain = null;

        this.tarmacScreechSource = null;
        this.tarmacScreechBp1 = null;
        this.tarmacScreechBp2 = null;
        this.tarmacScreechOsc = null;
        this.tarmacScreechOscGain = null;
        this.tarmacScreechGain = null;

        this.gravelCrunchSource = null;
        this.gravelSubSource = null;
        this.gravelCrunchBp = null;
        this.gravelCrunchLp = null;
        this.gravelSubBp = null;
        this.gravelCrunchGain = null;

        this.mudSquelchSource = null;
        this.mudSquelchBp = null;
        this.mudSquelchLfo = null;
        this.mudSquelchLfoDepth = null;
        this.mudSquelchGain = null;

        this.mudSpraySource = null;
        this.mudSprayBp = null;
        this.mudSprayGain = null;

        this.evOscPrimary = null;
        this.evOscHarmonic = null;
        this.evSubOsc = null;
        this.evSubGain = null;
        this.evFilter = null;
        this.evGain = null;

        this._engineVolume = 1.0;
        this._envVolume = 1.0;
        this.engineGain = null;
        this.envGain = null;
        this.outputGain = null;
    }

    static resolveProfileId(spec) {
        const rawId = typeof spec === 'string' ? spec : (spec && spec.id);
        if (rawId && ENGINE_ACOUSTIC_PROFILES[rawId]) return rawId;
        if (rawId && LEGACY_VEHICLE_ID_MAP[rawId]) return LEGACY_VEHICLE_ID_MAP[rawId];
        return 'toyota_hilux_rogue';
    }

    static createExhaustSaturationCurve(drive = 2.6) {
        const samples = 2048;
        const curve = new Float32Array(samples);
        const posNorm = Math.tanh(drive);
        const negNorm = Math.tanh(drive * 0.82);
        for (let i = 0; i < samples; i++) {
            const x = (i * 2) / (samples - 1) - 1;
            // Asymmetric exhaust manifold soft-clipping (rich even + odd harmonics)
            if (x >= 0) {
                curve[i] = Math.tanh(x * drive) / posNorm;
            } else {
                curve[i] = (Math.tanh(x * drive * 0.82) / negNorm) * 0.94;
            }
        }
        return curve;
    }

    static createStereoExhaustValleyIR(ctx) {
        const sr = ctx.sampleRate;
        const duration = 0.36;
        const length = Math.floor(sr * duration);
        const ir = ctx.createBuffer(2, length, sr);
        const left = ir.getChannelData(0);
        const right = ir.getChannelData(1);

        // Deterministic PRNG so stereo impulse response is crisp, repeatable & click-free
        let seedL = 0x13579bdf;
        let seedR = 0x2468ace1;
        const nextRandL = () => {
            seedL ^= seedL << 13; seedL ^= seedL >> 17; seedL ^= seedL << 5;
            return seedL / 2147483648.0;
        };
        const nextRandR = () => {
            seedR ^= seedR << 13; seedR ^= seedR >> 17; seedR ^= seedR << 5;
            return seedR / 2147483648.0;
        };

        // Early stereo exhaust tailpipe / undercarriage cavity taps (first 26ms)
        const earlyTapsL = [
            [0.0014, 0.62], [0.0039, -0.44], [0.0078, 0.34], [0.0132, -0.24], [0.0215, 0.18]
        ];
        const earlyTapsR = [
            [0.0019, 0.58], [0.0046, -0.42], [0.0089, 0.32], [0.0151, -0.22], [0.0238, 0.17]
        ];
        for (let t = 0; t < earlyTapsL.length; t++) {
            const idxL = Math.min(length - 1, Math.floor(earlyTapsL[t][0] * sr));
            const idxR = Math.min(length - 1, Math.floor(earlyTapsR[t][0] * sr));
            left[idxL] += earlyTapsL[t][1];
            right[idxR] += earlyTapsR[t][1];
        }

        // Short exhaust resonator body + Borneo rainforest valley diffuse stereo tail
        let lpL = 0;
        let lpR = 0;
        for (let i = 0; i < length; i++) {
            const t = i / sr;
            const cavityEnv = Math.exp(-t / 0.024) * 0.38;
            const valleyEnv = Math.exp(-t / 0.135) * 0.18 * Math.min(1, t / 0.016);
            const damp = Math.max(0.14, 0.62 - t * 1.15);

            lpL += (nextRandL() - lpL) * damp;
            lpR += (nextRandR() - lpR) * damp;

            const pipeMode = Math.exp(-t / 0.019) * Math.sin(6.2831853 * 142 * t) * 0.12;
            left[i] += lpL * (cavityEnv + valleyEnv) + pipeMode;
            right[i] += lpR * (cavityEnv + valleyEnv) - pipeMode * 0.85;
        }
        return ir;
    }

    static createNoiseBuffer(ctx, seconds = 2.0) {
        const sr = ctx.sampleRate;
        const len = Math.floor(sr * seconds);
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        let seed = 0x7f4a7c15;
        for (let i = 0; i < len; i++) {
            seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5;
            const white = seed / 2147483648.0;
            b0 = 0.99765 * b0 + white * 0.099046;
            b1 = 0.96300 * b1 + white * 0.296516;
            b2 = 0.57000 * b2 + white * 1.052691;
            data[i] = Math.max(-0.98, Math.min(0.98, (b0 + b1 + b2 + white * 0.28) * 0.24));
        }
        return buf;
    }

    static createWhiteNoiseBuffer(ctx, seconds = 1.6) {
        const sr = ctx.sampleRate;
        const len = Math.floor(sr * seconds);
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let seed = 0x3a91c5d7;
        for (let i = 0; i < len; i++) {
            seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5;
            data[i] = (seed / 2147483648.0) * 0.92;
        }
        return buf;
    }

    static createGranularCrunchBuffer(ctx, seconds = 2.4) {
        const sr = ctx.sampleRate;
        const len = Math.floor(sr * seconds);
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let seed = 0x6c8e9b13;
        const nextRand = () => {
            seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5;
            return seed / 2147483648.0;
        };

        // Base fine grit texture
        let prev = 0;
        for (let i = 0; i < len; i++) {
            const w = nextRand();
            const hp = w - prev * 0.55;
            prev = w;
            data[i] = hp * 0.22;
        }

        // High-density randomized 1-3ms stone & pebble micro-impulses
        const impulseCount = Math.floor(seconds * 145);
        for (let p = 0; p < impulseCount; p++) {
            const start = Math.floor(Math.abs(nextRand()) * (len - Math.floor(sr * 0.005)));
            const grainLen = Math.max(24, Math.floor((0.001 + Math.abs(nextRand()) * 0.0022) * sr));
            const amp = 0.35 + Math.abs(nextRand()) * 0.55;
            const ringHz = 650 + Math.abs(nextRand()) * 1150;
            const omega = (6.2831853 * ringHz) / sr;
            for (let k = 0; k < grainLen && (start + k) < len; k++) {
                const env = Math.exp(-k / (grainLen * 0.32));
                const ping = Math.sin(omega * k) * 0.55 + nextRand() * 0.45;
                data[start + k] = Math.max(-0.98, Math.min(0.98, data[start + k] + ping * env * amp));
            }
        }
        return buf;
    }

    static createImpactDriveCurve(drive = 4.2) {
        const samples = 1024;
        const curve = new Float32Array(samples);
        const norm = Math.tanh(drive);
        for (let i = 0; i < samples; i++) {
            const x = (i * 2) / (samples - 1) - 1;
            const asym = x >= 0 ? x * drive : x * drive * 0.86;
            curve[i] = Math.tanh(asym) / norm;
        }
        return curve;
    }

    dispose() {
        const stopAndDisconnect = (node) => {
            if (!node) return;
            try { if (typeof node.stop === 'function') node.stop(); } catch (_) {}
            try { node.disconnect(); } catch (_) {}
        };
        if (this.fallbackScriptNode) {
            try { this.fallbackScriptNode.onaudioprocess = null; } catch (_) {}
            stopAndDisconnect(this.fallbackScriptNode);
        }
        stopAndDisconnect(this.pulseWorkletNode);
        stopAndDisconnect(this.turboNoiseSource);
        stopAndDisconnect(this.turboWhineOsc);
        stopAndDisconnect(this.tarmacHumSource);
        stopAndDisconnect(this.tarmacScreechSource);
        stopAndDisconnect(this.tarmacScreechOsc);
        stopAndDisconnect(this.gravelCrunchSource);
        stopAndDisconnect(this.gravelSubSource);
        stopAndDisconnect(this.mudSquelchSource);
        stopAndDisconnect(this.mudSquelchLfo);
        stopAndDisconnect(this.mudSpraySource);
        stopAndDisconnect(this.evOscPrimary);
        stopAndDisconnect(this.evOscHarmonic);
        stopAndDisconnect(this.evSubOsc);
        stopAndDisconnect(this.preDriveFilter);
        stopAndDisconnect(this.waveShaper);
        stopAndDisconnect(this.throttleLowpass);
        stopAndDisconnect(this.convolver);
        stopAndDisconnect(this.dryGain);
        stopAndDisconnect(this.wetGain);
        stopAndDisconnect(this.engineBusGain);
        stopAndDisconnect(this.turboBandpass);
        stopAndDisconnect(this.turboLowpass);
        stopAndDisconnect(this.turboNoiseGain);
        stopAndDisconnect(this.turboWhineGain);
        stopAndDisconnect(this.tarmacHumBandpass);
        stopAndDisconnect(this.tarmacHumLowpass);
        stopAndDisconnect(this.tarmacHumGain);
        stopAndDisconnect(this.tarmacScreechBp1);
        stopAndDisconnect(this.tarmacScreechBp2);
        stopAndDisconnect(this.tarmacScreechOscGain);
        stopAndDisconnect(this.tarmacScreechGain);
        stopAndDisconnect(this.gravelCrunchBp);
        stopAndDisconnect(this.gravelCrunchLp);
        stopAndDisconnect(this.gravelSubBp);
        stopAndDisconnect(this.gravelCrunchGain);
        stopAndDisconnect(this.mudSquelchBp);
        stopAndDisconnect(this.mudSquelchLfoDepth);
        stopAndDisconnect(this.mudSquelchGain);
        stopAndDisconnect(this.mudSprayBp);
        stopAndDisconnect(this.mudSprayGain);
        stopAndDisconnect(this.evFilter);
        stopAndDisconnect(this.evGain);
        stopAndDisconnect(this.evSubGain);
        stopAndDisconnect(this.engineGain);
        stopAndDisconnect(this.envGain);
        stopAndDisconnect(this.outputGain);

        this.pulseWorkletNode = null;
        this.fallbackScriptNode = null;
        this.fallbackKernel = null;
        this.turboNoiseSource = null;
        this.turboLowpass = null;
        this.turboWhineOsc = null;
        this.tarmacHumSource = null;
        this.tarmacScreechSource = null;
        this.tarmacScreechOsc = null;
        this.gravelCrunchSource = null;
        this.gravelSubSource = null;
        this.mudSquelchSource = null;
        this.mudSquelchLfo = null;
        this.mudSpraySource = null;
        this.evOscPrimary = null;
        this.evOscHarmonic = null;
        this.evSubOsc = null;
        this.engineGain = null;
        this.envGain = null;
        this.outputGain = null;
        this.ready = false;
        this._initPromise = null;
        this._initCtx = null;
        this.ctx = null;
    }

    init(ctx, destination, sharedNoiseBuffer = null) {
        if (!ctx || !destination) return Promise.resolve();
        if (this.ready && this.ctx === ctx) return this._initPromise || Promise.resolve();
        if (this._initPromise && this._initCtx === ctx) return this._initPromise;
        if (this.ctx && this.ctx !== ctx) this.dispose();

        this._initCtx = ctx;
        this._initPromise = this._initGraph(ctx, destination, sharedNoiseBuffer).catch((err) => {
            this.ready = false;
            this._initPromise = null;
            this._initCtx = null;
            throw err;
        });
        return this._initPromise;
    }

    async _initGraph(ctx, destination, sharedNoiseBuffer = null) {
        this.ctx = ctx;
        this.destination = destination;
        this.sharedNoiseBuffer = sharedNoiseBuffer || EngineSynth.createNoiseBuffer(ctx, 2.2);
        this.whiteNoiseBuffer = EngineSynth.createWhiteNoiseBuffer(ctx, 1.6);
        this.granularNoiseBuffer = EngineSynth.createGranularCrunchBuffer(ctx, 2.4);
        this.impactDriveCurve = EngineSynth.createImpactDriveCurve(4.2);

        // Master output for EngineSynth
        this.outputGain = ctx.createGain();
        this.outputGain.gain.value = 0.88;
        this.outputGain.connect(destination);

        // Separate sub-buses for engine/drivetrain/boost vs surface/environment/impact
        this.engineGain = ctx.createGain();
        this.engineGain.gain.value = this._engineVolume;
        this.engineGain.connect(this.outputGain);

        this.envGain = ctx.createGain();
        this.envGain.gain.value = this._envVolume;
        this.envGain.connect(this.outputGain);

        // 1. Sub-bass chest resonance shelf before nonlinear exhaust saturation
        this.preDriveFilter = ctx.createBiquadFilter();
        this.preDriveFilter.type = 'lowshelf';
        this.preDriveFilter.frequency.value = 122;
        this.preDriveFilter.gain.value = this.profile.lowShelfDb;

        // 2. WaveShaperNode soft-clipping (asymmetric tanh exhaust saturation)
        this.waveShaper = ctx.createWaveShaper();
        this.waveShaper.curve = EngineSynth.createExhaustSaturationCurve(this.profile.driveCurve);
        this.waveShaper.oversample = '2x';

        // 3. Throttle-Modulated Low-Pass BiquadFilterNode
        this.throttleLowpass = ctx.createBiquadFilter();
        this.throttleLowpass.type = 'lowpass';
        this.throttleLowpass.frequency.value = this.profile.lpIdleHz;
        this.throttleLowpass.Q.value = 1.15;

        // 4. Stereo ConvolverNode with procedural stereo exhaust + Borneo valley IR
        this.convolver = ctx.createConvolver();
        this.convolver.normalize = false;
        this.convolver.buffer = EngineSynth.createStereoExhaustValleyIR(ctx);

        this.dryGain = ctx.createGain();
        this.dryGain.gain.value = 0.76;

        this.wetGain = ctx.createGain();
        this.wetGain.gain.value = this.profile.convolverWet;

        this.engineBusGain = ctx.createGain();
        this.engineBusGain.gain.value = 0.0;

        this.preDriveFilter.connect(this.waveShaper);
        this.waveShaper.connect(this.throttleLowpass);
        this.throttleLowpass.connect(this.dryGain);
        this.throttleLowpass.connect(this.convolver);
        this.convolver.connect(this.wetGain);
        this.dryGain.connect(this.engineBusGain);
        this.wetGain.connect(this.engineBusGain);
        this.engineBusGain.connect(this.engineGain);

        // 5. Procedural Turbocharger Spool Whistle (High-Q airflow bandpass + soft lowpass + turbine vane sine)
        this.turboBandpass = ctx.createBiquadFilter();
        this.turboBandpass.type = 'bandpass';
        this.turboBandpass.frequency.value = this.profile.hasTurbo ? this.profile.turboMinHz : 2400;
        this.turboBandpass.Q.value = this.profile.turboBandpassQ || 6.0;

        this.turboLowpass = ctx.createBiquadFilter();
        this.turboLowpass.type = 'lowpass';
        this.turboLowpass.frequency.value = this.profile.turboLowpassHz || 3600;
        this.turboLowpass.Q.value = 0.7;

        this.turboNoiseGain = ctx.createGain();
        this.turboNoiseGain.gain.value = 0.0;

        this.turboNoiseSource = ctx.createBufferSource();
        this.turboNoiseSource.buffer = this.sharedNoiseBuffer;
        this.turboNoiseSource.loop = true;
        this.turboNoiseSource.connect(this.turboBandpass);
        this.turboBandpass.connect(this.turboLowpass);
        this.turboLowpass.connect(this.turboNoiseGain);
        this.turboNoiseGain.connect(this.engineGain);
        this.turboNoiseSource.start();

        this.turboWhineOsc = ctx.createOscillator();
        this.turboWhineOsc.type = 'sine';
        this.turboWhineOsc.frequency.value = this.profile.hasTurbo ? this.profile.turboMinHz : 2400;
        this.turboWhineGain = ctx.createGain();
        this.turboWhineGain.gain.value = 0.0;
        this.turboWhineOsc.connect(this.turboWhineGain);
        this.turboWhineGain.connect(this.engineGain);
        this.turboWhineOsc.start();

        // 5b. Surface-Aware Tire, Gravel, Dirt, Mud & River Synthesis Buses
        // (a) Tarmac Rolling Tire Hum (140-380 Hz)
        this.tarmacHumBandpass = ctx.createBiquadFilter();
        this.tarmacHumBandpass.type = 'bandpass';
        this.tarmacHumBandpass.frequency.value = 185;
        this.tarmacHumBandpass.Q.value = 1.1;

        this.tarmacHumLowpass = ctx.createBiquadFilter();
        this.tarmacHumLowpass.type = 'lowpass';
        this.tarmacHumLowpass.frequency.value = 520;

        this.tarmacHumGain = ctx.createGain();
        this.tarmacHumGain.gain.value = 0.0;

        this.tarmacHumSource = ctx.createBufferSource();
        this.tarmacHumSource.buffer = this.sharedNoiseBuffer;
        this.tarmacHumSource.loop = true;
        this.tarmacHumSource.connect(this.tarmacHumBandpass);
        this.tarmacHumBandpass.connect(this.tarmacHumLowpass);
        this.tarmacHumLowpass.connect(this.tarmacHumGain);
        this.tarmacHumGain.connect(this.envGain);
        this.tarmacHumSource.start();

        // (b) Tarmac Rubber Tire-Screech Harmonic (750-1,150 Hz, slip-gated)
        this.tarmacScreechBp1 = ctx.createBiquadFilter();
        this.tarmacScreechBp1.type = 'bandpass';
        this.tarmacScreechBp1.frequency.value = 880;
        this.tarmacScreechBp1.Q.value = 9.0;

        this.tarmacScreechBp2 = ctx.createBiquadFilter();
        this.tarmacScreechBp2.type = 'bandpass';
        this.tarmacScreechBp2.frequency.value = 1040;
        this.tarmacScreechBp2.Q.value = 10.5;

        this.tarmacScreechGain = ctx.createGain();
        this.tarmacScreechGain.gain.value = 0.0;

        this.tarmacScreechSource = ctx.createBufferSource();
        this.tarmacScreechSource.buffer = this.whiteNoiseBuffer;
        this.tarmacScreechSource.loop = true;
        this.tarmacScreechSource.connect(this.tarmacScreechBp1);
        this.tarmacScreechSource.connect(this.tarmacScreechBp2);
        this.tarmacScreechBp1.connect(this.tarmacScreechGain);
        this.tarmacScreechBp2.connect(this.tarmacScreechGain);

        this.tarmacScreechOsc = ctx.createOscillator();
        this.tarmacScreechOsc.type = 'sine';
        this.tarmacScreechOsc.frequency.value = 940;
        this.tarmacScreechOscGain = ctx.createGain();
        this.tarmacScreechOscGain.gain.value = 0.14;
        this.tarmacScreechOsc.connect(this.tarmacScreechOscGain);
        this.tarmacScreechOscGain.connect(this.tarmacScreechGain);

        this.tarmacScreechGain.connect(this.envGain);
        this.tarmacScreechSource.start();
        this.tarmacScreechOsc.start();

        // (c) Gravel, Dirt & Shoulder Granular Stone Crunch (450-1,400 Hz)
        this.gravelCrunchBp = ctx.createBiquadFilter();
        this.gravelCrunchBp.type = 'bandpass';
        this.gravelCrunchBp.frequency.value = 820;
        this.gravelCrunchBp.Q.value = 1.55;

        this.gravelCrunchLp = ctx.createBiquadFilter();
        this.gravelCrunchLp.type = 'lowpass';
        this.gravelCrunchLp.frequency.value = 3600;

        this.gravelSubBp = ctx.createBiquadFilter();
        this.gravelSubBp.type = 'bandpass';
        this.gravelSubBp.frequency.value = 680;
        this.gravelSubBp.Q.value = 1.2;

        this.gravelCrunchGain = ctx.createGain();
        this.gravelCrunchGain.gain.value = 0.0;

        this.gravelCrunchSource = ctx.createBufferSource();
        this.gravelCrunchSource.buffer = this.granularNoiseBuffer;
        this.gravelCrunchSource.loop = true;
        this.gravelCrunchSource.connect(this.gravelCrunchBp);
        this.gravelCrunchBp.connect(this.gravelCrunchLp);
        this.gravelCrunchLp.connect(this.gravelCrunchGain);

        this.gravelSubSource = ctx.createBufferSource();
        this.gravelSubSource.buffer = this.sharedNoiseBuffer;
        this.gravelSubSource.loop = true;
        this.gravelSubSource.connect(this.gravelSubBp);
        this.gravelSubBp.connect(this.gravelCrunchGain);

        this.gravelCrunchGain.connect(this.envGain);
        this.gravelCrunchSource.start();
        this.gravelSubSource.start();

        // (d) Wet Mud Squelch / Spray & River Ford Churn
        this.mudSquelchBp = ctx.createBiquadFilter();
        this.mudSquelchBp.type = 'bandpass';
        this.mudSquelchBp.frequency.value = 340;
        this.mudSquelchBp.Q.value = 2.4;

        this.mudSquelchGain = ctx.createGain();
        this.mudSquelchGain.gain.value = 0.0;

        this.mudSquelchSource = ctx.createBufferSource();
        this.mudSquelchSource.buffer = this.sharedNoiseBuffer;
        this.mudSquelchSource.loop = true;
        this.mudSquelchSource.connect(this.mudSquelchBp);
        this.mudSquelchBp.connect(this.mudSquelchGain);
        this.mudSquelchGain.connect(this.envGain);
        this.mudSquelchSource.start();

        this.mudSquelchLfo = ctx.createOscillator();
        this.mudSquelchLfo.type = 'sine';
        this.mudSquelchLfo.frequency.value = 8.5;
        this.mudSquelchLfoDepth = ctx.createGain();
        this.mudSquelchLfoDepth.gain.value = 0.0;
        this.mudSquelchLfo.connect(this.mudSquelchLfoDepth);
        this.mudSquelchLfoDepth.connect(this.mudSquelchBp.frequency);
        this.mudSquelchLfo.start();

        this.mudSprayBp = ctx.createBiquadFilter();
        this.mudSprayBp.type = 'bandpass';
        this.mudSprayBp.frequency.value = 1280;
        this.mudSprayBp.Q.value = 1.25;

        this.mudSprayGain = ctx.createGain();
        this.mudSprayGain.gain.value = 0.0;

        this.mudSpraySource = ctx.createBufferSource();
        this.mudSpraySource.buffer = this.whiteNoiseBuffer;
        this.mudSpraySource.loop = true;
        this.mudSpraySource.connect(this.mudSprayBp);
        this.mudSprayBp.connect(this.mudSprayGain);
        this.mudSprayGain.connect(this.envGain);
        this.mudSpraySource.start();

        // 6. Pure EV / PHEV / HEV Traction-Inverter & Transfer-Case Harmonic Whine Bus
        this.evFilter = ctx.createBiquadFilter();
        this.evFilter.type = 'lowpass';
        this.evFilter.frequency.value = 780;
        this.evFilter.Q.value = 1.85;

        this.evGain = ctx.createGain();
        this.evGain.gain.value = 0.0;

        this.evOscPrimary = ctx.createOscillator();
        this.evOscPrimary.type = 'sine';
        this.evOscPrimary.frequency.value = 120;

        this.evOscHarmonic = ctx.createOscillator();
        this.evOscHarmonic.type = 'triangle';
        this.evOscHarmonic.frequency.value = 180;

        const evHarmSubGain = ctx.createGain();
        evHarmSubGain.gain.value = 0.36;

        // Subtle pure-sine sub-bass stator hum for pure EV torque feel (zero combustion pulse)
        this.evSubOsc = ctx.createOscillator();
        this.evSubOsc.type = 'sine';
        this.evSubOsc.frequency.value = 95;
        this.evSubGain = ctx.createGain();
        this.evSubGain.gain.value = 0.0;

        this.evOscPrimary.connect(this.evFilter);
        this.evOscHarmonic.connect(evHarmSubGain);
        evHarmSubGain.connect(this.evFilter);
        this.evSubOsc.connect(this.evSubGain);
        this.evSubGain.connect(this.evFilter);
        this.evFilter.connect(this.evGain);
        this.evGain.connect(this.engineGain);

        this.evOscPrimary.start();
        this.evOscHarmonic.start();
        this.evSubOsc.start();

        this.ready = true;

        // 7. Attach discrete cylinder firing impulse generator (AudioWorklet with ScriptProcessor fallback)
        await this._initPulseGeneratorNode(ctx);
    }

    async _initPulseGeneratorNode(ctx) {
        if (ctx.audioWorklet && typeof ctx.audioWorklet.addModule === 'function' && typeof AudioWorkletNode === 'function' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
            let blobUrl = null;
            let timeoutId = null;
            try {
                const blob = new Blob([ENGINE_SYNTH_WORKLET_CODE], { type: 'application/javascript' });
                blobUrl = URL.createObjectURL(blob);
                const timeoutPromise = new Promise((_, reject) => {
                    timeoutId = setTimeout(() => reject(new Error('AudioWorklet addModule timeout')), 2500);
                });
                await Promise.race([ctx.audioWorklet.addModule(blobUrl), timeoutPromise]);
                if (this.ctx !== ctx || !this.preDriveFilter) return;
                this.pulseWorkletNode = new AudioWorkletNode(ctx, 'borneo-combustion-processor', {
                    numberOfInputs: 0,
                    numberOfOutputs: 1,
                    outputChannelCount: [1]
                });
                this.pulseWorkletNode.connect(this.preDriveFilter);
                this._pushPulseParams(0);
                return;
            } catch (_) {
                // Fall through cleanly to ScriptProcessorNode per-sample kernel
            } finally {
                if (timeoutId !== null) clearTimeout(timeoutId);
                if (blobUrl) URL.revokeObjectURL(blobUrl);
            }
        }
        this._initFallbackScriptProcessor(ctx);
    }

    _initFallbackScriptProcessor(ctx) {
        if (!ctx || typeof ctx.createScriptProcessor !== 'function' || !this.preDriveFilter) return;
        const sr = ctx.sampleRate || 48000;
        const voices = [];
        for (let i = 0; i < 8; i++) {
            voices.push({
                active: false, age: 0, amp: 0, attack: 0.0006, decay: 0.012,
                f1: 120, f2: 1100, fK1: 2200, fK2: 3200, clatterAmp: 0
            });
        }
        const kernel = {
            sr,
            invSr: 1 / sr,
            firingPhase: 0,
            lopePhase: 0,
            cylIdx: 0,
            periodJitter: 1,
            rng: 0x5a7f3c91,
            dcX1: 0,
            dcY1: 0,
            voicePtr: 0,
            voices,
            sRpm: this.profile.iceMinRpm || 750,
            sLoad: 0.2,
            sGain: 0,
            sCut: 1,
            p: {
                rpm: this.profile.iceMinRpm || 750,
                idleRpm: this.profile.idleRpm,
                cylinders: this.profile.cylinders,
                throttle: 0,
                load: 0.2,
                subBassHz: this.profile.subBassHz,
                subBassGain: this.profile.subBassGain,
                intakeHz: this.profile.intakeResHz,
                intakeGain: 0.15,
                clatterHz: this.profile.clatterHz,
                clatterGain: this.profile.clatterGain,
                pulseHardness: this.profile.pulseHardness,
                isDiesel: this.profile.fuelType === 'diesel_turbo' ? 1 : 0,
                jitter: this.profile.jitterBase,
                shiftCutGain: 1,
                overrun: 0,
                pulseGain: 0
            }
        };
        const rand = () => {
            let x = kernel.rng | 0;
            x ^= x << 13; x ^= x >> 17; x ^= x << 5;
            kernel.rng = x;
            return x / 2147483648.0;
        };

        const C3_AMP = [1.09, 0.88, 1.03];
        const C3_PIT = [0.965, 1.042, 0.993];
        const C3_TIM = [1.038, 0.958, 1.004];
        const C4_AMP = [1.025, 0.978, 1.018, 0.979];
        const C4_PIT = [0.992, 1.008, 0.996, 1.004];
        const C6_AMP = [1.05, 0.96, 1.03, 0.95, 1.04, 0.97];
        const C6_PIT = [0.985, 1.016, 0.992, 1.012, 0.988, 1.010];
        const C6_TIM = [1.014, 0.986, 1.010, 0.990, 1.012, 0.988];

        const sp = ctx.createScriptProcessor(512, 0, 1);
        sp.onaudioprocess = (ev) => {
            const ch0 = ev.outputBuffer.getChannelData(0);
            const p = kernel.p;
            const invSr = kernel.invSr;
            const TWO_PI = 6.283185307179586;
            const cyls = p.cylinders <= 0 ? 0 : (p.cylinders === 3 ? 3 : (p.cylinders === 6 ? 6 : 4));

            if (cyls === 0) {
                kernel.sGain *= 0.92;
                for (let i = 0; i < ch0.length; i++) ch0[i] = 0;
                return;
            }

            const hardness = Math.max(0.1, Math.min(1.0, p.pulseHardness || 0.6));

            for (let i = 0; i < ch0.length; i++) {
                kernel.sRpm += (p.rpm - kernel.sRpm) * 0.0045;
                kernel.sLoad += (p.load - kernel.sLoad) * 0.0045;
                kernel.sGain += (p.pulseGain - kernel.sGain) * 0.005;
                kernel.sCut += (p.shiftCutGain - kernel.sCut) * 0.018;

                const idleFloor = p.idleRpm > 100 ? p.idleRpm : 950;
                const idleProx = Math.max(0, Math.min(1, 1 - (kernel.sRpm - idleFloor) / 980));
                kernel.lopePhase += (2.45 * TWO_PI) * invSr;
                if (kernel.lopePhase > TWO_PI) kernel.lopePhase -= TWO_PI;
                const lopeMod = 1 + Math.sin(kernel.lopePhase) * 0.042 * idleProx;

                const firingHz = Math.max(6, (kernel.sRpm / 60) * (cyls / 2));
                kernel.firingPhase += (firingHz * lopeMod * kernel.periodJitter) * invSr;

                if (kernel.firingPhase >= 1) {
                    kernel.firingPhase -= Math.floor(kernel.firingPhase);
                    kernel.cylIdx = (kernel.cylIdx + 1) % cyls;
                    let cAmp = 1, cPit = 1, cTim = 1;
                    if (cyls === 3) {
                        cAmp = C3_AMP[kernel.cylIdx]; cPit = C3_PIT[kernel.cylIdx]; cTim = C3_TIM[kernel.cylIdx];
                    } else if (cyls === 6) {
                        cAmp = C6_AMP[kernel.cylIdx]; cPit = C6_PIT[kernel.cylIdx]; cTim = C6_TIM[kernel.cylIdx];
                    } else {
                        cAmp = C4_AMP[kernel.cylIdx]; cPit = C4_PIT[kernel.cylIdx];
                    }
                    const jAmt = p.jitter * (0.42 + 0.95 * idleProx);
                    kernel.periodJitter = Math.max(0.82, Math.min(1.18, cTim * (1 + rand() * jAmt)));
                    const ampJitter = Math.max(0.68, 1 + rand() * (jAmt * 1.55));
                    let strokeScale = (0.38 + 0.14 * hardness) + 0.72 * kernel.sLoad;
                    let crackleAttackBoost = 1.0;
                    if (p.throttle < 0.14 && p.overrun > 0.04) {
                        const thresh = Math.max(0.56, 0.91 - p.overrun * 0.34);
                        if (Math.abs(rand()) > thresh) {
                            strokeScale = 0.68 + 0.95 * p.overrun;
                            crackleAttackBoost = 0.55;
                        } else {
                            strokeScale = 0.24;
                        }
                    }
                    const v = kernel.voices[kernel.voicePtr];
                    kernel.voicePtr = (kernel.voicePtr + 1) % 8;
                    v.active = true;
                    v.age = 0;
                    v.amp = strokeScale * cAmp * ampJitter;
                    const baseAtk = p.isDiesel > 0.5 ? 0.00034 : (0.00088 - hardness * 0.00046 + (1 - p.throttle) * 0.00036);
                    v.attack = Math.max(0.00024, baseAtk * crackleAttackBoost);
                    v.decay = Math.max(0.0028, Math.min(0.0175, 0.62 / Math.max(16, firingHz)));
                    v.f1 = p.subBassHz * cPit;
                    v.f2 = p.intakeHz * cPit * (0.90 + 0.18 * (kernel.sRpm / 6000));
                    const kSpread = 0.92 + 0.16 * Math.abs(rand());
                    v.fK1 = Math.max(1800, Math.min(2750, p.clatterHz * 0.92 * kSpread));
                    v.fK2 = Math.max(2550, Math.min(3600, p.clatterHz * 1.38 * kSpread));
                    v.clatterAmp = p.clatterGain * (0.42 + 0.58 * idleProx + 0.22 * p.throttle);
                }

                let sum = 0;
                for (let k = 0; k < 8; k++) {
                    const v = kernel.voices[k];
                    if (!v.active) continue;
                    const t = v.age;
                    v.age = t + invSr;
                    if (t > 0.044) { v.active = false; continue; }
                    const u = t / v.attack;
                    const rise = u < 1 ? u : Math.exp(-(u - 1) * 0.72);
                    const envMain = Math.exp(-t / v.decay);
                    const spike = rise * envMain;
                    const blowdown = -0.46 * Math.exp(-t / (v.decay * 1.48)) * Math.sin(TWO_PI * v.f1 * t);
                    const chest = p.subBassGain * Math.exp(-t / (v.decay * 1.92)) * Math.sin(TWO_PI * v.f1 * t + 0.32);
                    const intake = p.intakeGain * Math.exp(-t / 0.0044) * Math.sin(TWO_PI * v.f2 * t);
                    let clatter = 0;
                    if (v.clatterAmp > 0.005 && t < 0.0058) {
                        const kEnv = Math.exp(-t / 0.00135);
                        clatter = v.clatterAmp * kEnv * (0.56 * Math.sin(TWO_PI * v.fK1 * t) + 0.44 * Math.sin(TWO_PI * v.fK2 * t) + 0.24 * rand());
                    }
                    sum += v.amp * (0.64 * (spike + blowdown) + chest + intake + clatter);
                }

                const dcOut = sum - kernel.dcX1 + 0.9975 * kernel.dcY1;
                kernel.dcX1 = sum;
                kernel.dcY1 = dcOut;
                ch0[i] = Math.max(-1.4, Math.min(1.4, dcOut * kernel.sCut * kernel.sGain));
            }
        };

        sp.connect(this.preDriveFilter);
        this.fallbackScriptNode = sp;
        this.fallbackKernel = kernel;
    }

    setVehicle(spec) {
        const id = EngineSynth.resolveProfileId(spec);
        this.profile = ENGINE_ACOUSTIC_PROFILES[id];
        this.rpm = this.profile.idleRpm;
        this.firingHz = this.profile.cylinders > 0 ? (this.rpm / 60) * (this.profile.cylinders / 2) : 0;
        this.currentGear = 1;
        this.shiftCutTimer = 0;
        this.prevThrottle = 0;
        this.boostPressure = 0;
        this.boostHoldTimer = 0;
        this.peakBoostHeld = 0;
        this.peakRpmRatioHeld = 0;
        this.bovCooldown = 0;
        this.crackleCooldown = 0;
        this.prevNitroState = 0;
        this.nitroSurgeCooldown = 0;
        this.iceBlend = this.profile.isEV ? 0.0 : (this.profile.idleRpm === 0 ? 0.0 : 1.0);
        this.wasAirborne = false;
        this.airborneFlare = 0;
        this.lastAirborneTime = 0;
        this.landingCatchTimer = 0;

        if (!this.ready || !this.ctx) return;
        const now = this.ctx.currentTime;
        this.preDriveFilter.gain.setTargetAtTime(this.profile.lowShelfDb, now, 0.04);
        this.waveShaper.curve = EngineSynth.createExhaustSaturationCurve(this.profile.driveCurve);
        this.wetGain.gain.setTargetAtTime(this.profile.convolverWet, now, 0.05);
        this.dryGain.gain.setTargetAtTime(1.0 - this.profile.convolverWet * 0.65, now, 0.05);
        if (this.turboBandpass && this.turboLowpass) {
            this.turboBandpass.Q.setTargetAtTime(this.profile.turboBandpassQ || 6.0, now, 0.04);
            this.turboLowpass.frequency.setTargetAtTime(this.profile.turboLowpassHz || 3600, now, 0.04);
        }
        if (!this.profile.hasTurbo || this.profile.turboWhistleGain <= 0.001) {
            this.turboNoiseGain.gain.setTargetAtTime(0, now, 0.025);
            this.turboWhineGain.gain.setTargetAtTime(0, now, 0.025);
        }
        if (this.profile.evWhineGain <= 0.001) {
            this.evGain.gain.setTargetAtTime(0, now, 0.03);
            this.evSubGain.gain.setTargetAtTime(0, now, 0.03);
        }
        if (this.profile.isEV || this.profile.idleRpm === 0) {
            this.engineBusGain.gain.setTargetAtTime(0, now, 0.03);
            this._pushPulseParams(0);
        }
        this.surfaceDebugState.boostPressure = 0;
        this.surfaceDebugState.turboHz = 0;
    }

    setEngineVolume(vol) {
        const v = Number(vol);
        const clamped = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1.0;
        this._engineVolume = clamped;
        if (!this.ready || !this.ctx || !this.engineGain) return;
        this.engineGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.025);
    }

    setEnvVolume(vol) {
        const v = Number(vol);
        const clamped = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1.0;
        this._envVolume = clamped;
        if (!this.ready || !this.ctx || !this.envGain) return;
        this.envGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.025);
    }

    mute() {
        if (!this.ready || !this.ctx) return;
        const now = this.ctx.currentTime;
        this.boostPressure = 0;
        this.boostHoldTimer = 0;
        this.peakBoostHeld = 0;
        this.prevNitroState = 0;
        this.nitroSurgeCooldown = 0;
        this.engineBusGain.gain.setTargetAtTime(0, now, 0.045);
        this.turboNoiseGain.gain.setTargetAtTime(0, now, 0.045);
        this.turboWhineGain.gain.setTargetAtTime(0, now, 0.045);
        this.tarmacHumGain.gain.setTargetAtTime(0, now, 0.045);
        this.tarmacScreechGain.gain.setTargetAtTime(0, now, 0.045);
        this.gravelCrunchGain.gain.setTargetAtTime(0, now, 0.045);
        this.mudSquelchGain.gain.setTargetAtTime(0, now, 0.045);
        this.mudSquelchLfoDepth.gain.setTargetAtTime(0, now, 0.045);
        this.mudSprayGain.gain.setTargetAtTime(0, now, 0.045);
        this.evGain.gain.setTargetAtTime(0, now, 0.045);
        this.evSubGain.gain.setTargetAtTime(0, now, 0.045);
        this._pushPulseParams(0);
    }

    _pushPulseParams(pulseGain, extras = {}) {
        const p = this.profile;
        const payload = {
            rpm: extras.rpm !== undefined ? extras.rpm : this.rpm,
            idleRpm: p.iceMinRpm || p.idleRpm,
            cylinders: p.cylinders,
            throttle: extras.throttle !== undefined ? extras.throttle : 0,
            load: extras.load !== undefined ? extras.load : 0.2,
            subBassHz: p.subBassHz,
            subBassGain: p.subBassGain,
            intakeHz: p.intakeResHz,
            intakeGain: extras.intakeGain !== undefined ? extras.intakeGain : 0.1,
            clatterHz: p.clatterHz,
            clatterGain: p.clatterGain,
            pulseHardness: p.pulseHardness,
            isDiesel: p.fuelType === 'diesel_turbo' ? 1 : 0,
            jitter: p.jitterBase,
            shiftCutGain: extras.shiftCutGain !== undefined ? extras.shiftCutGain : 1.0,
            overrun: extras.overrun !== undefined ? extras.overrun : 0.0,
            pulseGain: p.cylinders > 0 ? pulseGain : 0.0
        };

        if (this.pulseWorkletNode) {
            this.pulseWorkletNode.port.postMessage(payload);
        } else if (this.fallbackKernel) {
            Object.assign(this.fallbackKernel.p, payload);
        }
    }

    update(telemetry) {
        if (!this.ready || !this.ctx) return;

        if (telemetry.spec && telemetry.spec.id) {
            const resolvedId = EngineSynth.resolveProfileId(telemetry.spec);
            if (resolvedId !== this.profile.id) {
                this.setVehicle(telemetry.spec);
            }
        }

        if (!telemetry.active) {
            this.mute();
            return;
        }

        const p = this.profile;
        const rawDt = Number(telemetry.dt);
        const dt = Math.min(0.08, Math.max(0.001, Number.isFinite(rawDt) ? rawDt : 0.016));
        const now = this.ctx.currentTime;

        const rawSpeedRatio = Number(telemetry.speedRatio);
        const speedRatio = Math.max(0, Math.min(1.35, Number.isFinite(rawSpeedRatio) ? rawSpeedRatio : 0));
        const rawThrottle = telemetry.throttleInput !== undefined ? Number(telemetry.throttleInput) : (speedRatio > 0.04 ? 0.85 : 0);
        const throttle = Math.max(0, Math.min(1, Number.isFinite(rawThrottle) ? rawThrottle : 0));
        const rawBrake = Number(telemetry.brakeInput);
        const brake = Math.max(0, Math.min(1, Number.isFinite(rawBrake) ? rawBrake : 0));
        const nitroState = Number(telemetry.nitroState) || 0;
        const isAirborne = Boolean(telemetry.isAirborne);
        const rawAirTime = Number(telemetry.airborneTime);
        const airborneTime = Math.max(0, Number.isFinite(rawAirTime) ? rawAirTime : 0);
        const rawBoostVal = telemetry.boostLevel !== undefined ? Number(telemetry.boostLevel) : (throttle * 0.85);
        const rawBoost = Number.isFinite(rawBoostVal) ? rawBoostVal : 0;
        const rawBoostNorm = Math.max(0, Math.min(1, rawBoost));
        const boost = Math.max(0, Math.min(1.2, rawBoost + (nitroState === 2 ? 0.22 : (nitroState === 1 ? 0.12 : 0))));
        const isCountdown = Boolean(telemetry.countdown);
        const surfRaw = telemetry.wheelSurface || telemetry.surfaceType || 'asphalt';
        const onVerge = Boolean(telemetry.onVerge);
        const wheelSurface = onVerge ? 'shoulder' : surfRaw;
        const mudFactor = Math.max(0, Math.min(1, Number(telemetry.mudFactor) || (wheelSurface === 'mud' ? 0.85 : (wheelSurface === 'dirt' ? 0.35 : (wheelSurface === 'river' ? 0.60 : 0)))));
        const rawSlip = Number(telemetry.lateralSlip);
        const lateralSlip = Math.max(0, Math.min(1, Number.isFinite(rawSlip) ? rawSlip : 0));

        if (this.bovCooldown > 0) this.bovCooldown -= dt;
        if (this.crackleCooldown > 0) this.crackleCooldown -= dt;
        if (this.nitroSurgeCooldown > 0) this.nitroSurgeCooldown -= dt;
        if (this.shiftCutTimer > 0) this.shiftCutTimer = Math.max(0, this.shiftCutTimer - dt);
        if (this.landingCatchTimer > 0) this.landingCatchTimer = Math.max(0, this.landingCatchTimer - dt);

        if (!isCountdown && nitroState > 0 && nitroState > this.prevNitroState && this.nitroSurgeCooldown <= 0) {
            this._triggerBoostSurge(nitroState === 2);
            this.nitroSurgeCooldown = 0.28;
        }
        this.prevNitroState = isCountdown ? 0 : nitroState;

        // --- 0. AIRBORNE STATE & LANDING CATCH DETECTION ---
        let justLanded = false;
        let landingIntensity = 0;
        if (isAirborne) {
            this.lastAirborneTime = Math.max(this.lastAirborneTime, airborneTime + dt);
            if (throttle > 0.12) {
                // Free-revving driveline: RPM flares upward toward redline
                this.airborneFlare = Math.min(1.0, this.airborneFlare + dt * (2.6 + throttle * 3.4));
            } else {
                this.airborneFlare = Math.max(0.0, this.airborneFlare - dt * 2.4);
            }
        } else {
            if (this.wasAirborne && this.lastAirborneTime > 0.08) {
                justLanded = true;
                landingIntensity = Math.min(1.0, 0.35 + this.lastAirborneTime * 0.85 + this.airborneFlare * 0.35);
                this.landingCatchDuration = 0.24 + landingIntensity * 0.10;
                this.landingCatchTimer = this.landingCatchDuration;
                this._triggerLandingLoadThump(landingIntensity);
            }
            this.airborneFlare = Math.max(0.0, this.airborneFlare - dt * 6.5);
            this.lastAirborneTime = 0;
        }
        this.wasAirborne = isAirborne;

        // --- 1. DUAL-STAGE EV-TO-ICE BLENDING (PHEV / HEV) ---
        if (p.isEV) {
            this.iceBlend = 0.0;
        } else if (p.isHybrid && p.generatorEngageThrottle !== null) {
            const thresh = p.generatorEngageThrottle;
            const throttleOver = Math.max(0, (throttle - thresh) / Math.max(0.18, 1.0 - thresh));
            const speedEngage = speedRatio > 0.42 ? Math.min(1, (speedRatio - 0.42) / 0.38) : 0;
            const nitroEngage = nitroState > 0 ? 1.0 : 0.0;
            const airEngage = (isAirborne && throttle > 0.25) ? 0.85 : 0.0;
            const minFloor = p.idleRpm > 0 ? 0.24 : 0.0;
            const targetBlend = Math.max(minFloor, Math.min(1.0, Math.max(throttleOver * 1.15, speedEngage * 0.88, nitroEngage, airEngage)));
            const blendRate = targetBlend > this.iceBlend ? 4.8 : 2.6;
            this.iceBlend += (targetBlend - this.iceBlend) * Math.min(1, dt * blendRate);
        } else {
            this.iceBlend = 1.0;
        }

        // --- 2. TRANSMISSION GEAR & RPM SIMULATION ---
        const baseIdleRpm = p.isEV ? 0 : (p.idleRpm > 0 ? p.idleRpm : p.iceMinRpm);
        const rpmSpan = Math.max(500, p.redlineRpm - baseIdleRpm);
        let groundedTargetRpm = baseIdleRpm;

        if (p.transType === 'ev_single' || p.isEV) {
            // Pure EV (BYD Sealion 7 Performance): direct single-speed up to 23,000 RPM
            const evNorm = Math.min(1.0, speedRatio * 0.90 + throttle * 0.08 + (nitroState === 2 ? 0.08 : (nitroState === 1 ? 0.04 : 0)));
            groundedTargetRpm = p.redlineRpm * evNorm;
        } else if (p.transType === 'ecvt_phev') {
            // BYD Shark 6 / Shark 6 Performance DMO PHEV: generator RPM scales with load + road speed
            const genDemand = Math.max(
                throttle * (0.46 + 0.46 * Math.min(1, speedRatio)),
                speedRatio > 0.35 ? (speedRatio - 0.20) * 0.68 : 0,
                nitroState > 0 ? 0.90 : 0
            );
            groundedTargetRpm = baseIdleRpm + rpmSpan * Math.min(0.96, genDemand);
        } else {
            const gears = Math.max(1, p.gearCount || 6);
            const normV = Math.min(1.18, speedRatio * 1.04);
            const scaledGear = 1 + Math.pow(Math.min(1, normV / 0.96), 0.86) * (gears - 0.02);
            let desiredGear = Math.max(1, Math.min(gears, Math.floor(scaledGear)));

            // Hysteresis prevents rapid hunting right on a shift threshold
            const gearFracRaw = scaledGear - Math.floor(scaledGear);
            if (desiredGear > this.currentGear && gearFracRaw < 0.08) {
                desiredGear = this.currentGear;
            } else if (desiredGear < this.currentGear && gearFracRaw > 0.88) {
                desiredGear = this.currentGear;
            }

            // Hold gear while airborne so wheels free-rev rather than hunting gears in mid-air
            if (!isAirborne && desiredGear !== this.currentGear) {
                const isUpshift = desiredGear > this.currentGear;
                this.currentGear = desiredGear;

                if (isUpshift && throttle > 0.25 && speedRatio > 0.08 && this.iceBlend > 0.25) {
                    if (p.hasTurbo && p.blowoffChirp && !p.isEV && this.bovCooldown <= 0 && throttle > 0.32 && speedRatio > 0.10 && this.boostPressure >= 0.54) {
                        const shiftBovInt = Math.max(0.38, Math.min(0.85, this.boostPressure * 0.78));
                        this._triggerBlowOffOrChirp(shiftBovInt, true);
                        this.bovCooldown = 0.55;
                        this.boostPressure *= 0.50;
                        this.peakBoostHeld = 0.20;
                    }
                    if (p.transType === 'dct7' || p.transType === 'linear_shift_hev') {
                        // Crisp 50-75ms 7DCT / 3DHT / e:HEV Linear Shift torque-cut dip + subtle exhaust pop
                        const cutSec = Math.max(0.045, (p.shiftCutMs || 65) * 0.001);
                        this.shiftCutTotal = cutSec;
                        this.shiftCutTimer = cutSec;
                        this.shiftCutDepth = p.transType === 'linear_shift_hev' ? 0.64 : 0.84;
                        if (p.overrunCrackle >= 0.15) {
                            this._triggerDctUpshiftPop(boost, p.overrunCrackle);
                        }
                    } else if (p.transType === 'at_sport') {
                        // Crisp Baja 10AT / GR-Sport paddle shift with sporty bark
                        const cutSec = Math.max(0.060, (p.shiftCutMs || 85) * 0.001);
                        this.shiftCutTotal = cutSec;
                        this.shiftCutTimer = cutSec;
                        this.shiftCutDepth = 0.56;
                        if (p.overrunCrackle >= 0.15) {
                            this._triggerDctUpshiftPop(boost, p.overrunCrackle);
                        }
                    } else if (p.transType === 'at' && p.shiftCutMs > 0) {
                        // Smooth torque-converter automatic step
                        const cutSec = (p.shiftCutMs || 110) * 0.001;
                        this.shiftCutTotal = cutSec;
                        this.shiftCutTimer = cutSec;
                        this.shiftCutDepth = 0.32;
                    }
                }
            }

            // Compute in-gear RPM curve
            const gLow = Math.pow((this.currentGear - 1) / gears, 1 / 0.86) * 0.96;
            const gHigh = Math.pow(this.currentGear / gears, 1 / 0.86) * 0.96;
            const inGearFrac = Math.max(0, Math.min(1.12, (normV - gLow) / Math.max(0.08, gHigh - gLow)));

            const shiftFloorFrac = this.currentGear === 1 ? 0.06 : ((p.transType === 'dct7' || p.transType === 'linear_shift_hev') ? 0.44 : 0.38);
            let rpmNorm = shiftFloorFrac + inGearFrac * (0.94 - shiftFloorFrac);

            // D-CVT / Stepped CVT smoothly blends elastic belt glide at partial throttle with stepped feel at WOT
            if (p.transType === 'dcvt' || p.transType === 'cvt_stepped') {
                const cvtGlide = 0.14 + 0.56 * throttle + 0.30 * Math.min(1, speedRatio);
                rpmNorm = throttle > 0.62 ? (0.68 * rpmNorm + 0.32 * cvtGlide) : cvtGlide;
            }

            // Launch slip + nitro over-rev
            const launchSlip = (speedRatio < 0.22 && throttle > 0.3) ? (1 - speedRatio / 0.22) * 0.26 * throttle : 0;
            const nitroFlare = nitroState === 2 ? 0.16 : (nitroState === 1 ? 0.10 : 0);

            rpmNorm = Math.max(0, Math.min(0.99, rpmNorm + launchSlip + nitroFlare));
            if (speedRatio < 0.015 && throttle < 0.08) rpmNorm = 0;

            groundedTargetRpm = baseIdleRpm + rpmSpan * rpmNorm;
        }

        // Apply airborne RPM flare when airborne + throttle applied, and landing catch drop on touchdown
        let targetRpm = groundedTargetRpm;
        if (isAirborne && this.airborneFlare > 0.01) {
            const flareCeiling = p.redlineRpm * (0.93 + 0.07 * throttle);
            const flareTarget = Math.max(groundedTargetRpm, flareCeiling);
            targetRpm = groundedTargetRpm + (flareTarget - groundedTargetRpm) * this.airborneFlare;
        }

        if (justLanded) {
            // Sudden driveline load catch pulls flared RPM down toward road-speed RPM
            const catchPull = 0.42 + 0.28 * landingIntensity;
            this.rpm = this.rpm + (groundedTargetRpm * 0.92 - this.rpm) * catchPull;
        }

        const airRevBoost = (isAirborne && throttle > 0.12) ? 1.85 : 1.0;
        const revRate = (targetRpm >= this.rpm ? p.revUpRate : p.revDownRate) * airRevBoost;
        this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * revRate);
        const minClampRpm = p.isEV ? 0 : baseIdleRpm * 0.94;
        this.rpm = Math.max(minClampRpm, Math.min(p.redlineRpm * 1.02, this.rpm));

        // Exact 4-stroke cylinder firing frequency: (rpm / 60) * (cylinders / 2)
        const rpmRatio = p.isEV
            ? Math.max(0, Math.min(1, this.rpm / Math.max(1000, p.redlineRpm)))
            : Math.max(0, Math.min(1, (this.rpm - baseIdleRpm) / Math.max(200, rpmSpan)));
        this.firingHz = p.cylinders > 0 ? (this.rpm / 60) * (p.cylinders / 2) : 0;

        // --- 3. BOOST PRESSURE BUILD-UP, THROTTLE-LIFT BOV & OVERRUN CRACKLE DETECTOR ---
        if (!p.hasTurbo || p.isEV) {
            this.boostPressure = 0;
            this.boostHoldTimer = 0;
            this.peakBoostHeld = 0;
        } else {
            const isDieselTurbo = p.fuelType === 'diesel_turbo';
            let targetBoost = 0;
            if (throttle > 0.12) {
                if (isDieselTurbo) {
                    const rpmFactor = Math.max(0, Math.min(1, (rpmRatio - 0.08) / 0.60));
                    targetBoost = (0.28 + 0.72 * rpmFactor) * (0.45 + 0.55 * throttle) * (0.55 + 0.45 * rawBoostNorm) + (nitroState > 0 ? 0.15 : 0);
                } else {
                    const rpmFactor = Math.max(0, Math.min(1, (rpmRatio - 0.12) / 0.66));
                    targetBoost = (0.22 + 0.78 * rpmFactor) * (0.40 + 0.60 * throttle) * (0.50 + 0.50 * rawBoostNorm) + (nitroState > 0 ? 0.18 : 0);
                }
                targetBoost = Math.max(0, Math.min(1, targetBoost)) * this.iceBlend;
            }
            const upRate = isDieselTurbo ? 2.3 : (p.id === 'ford_ranger_raptor_v6' ? 4.6 : 3.6);
            const downRate = isDieselTurbo ? 3.2 : 4.5;
            const spoolSmooth = targetBoost >= this.boostPressure ? upRate : downRate;
            this.boostPressure += (targetBoost - this.boostPressure) * Math.min(1, dt * spoolSmooth);
            this.boostPressure = Math.max(0, Math.min(1, this.boostPressure));
        }

        if (throttle > 0.42) {
            if (p.hasTurbo) {
                this.peakBoostHeld = Math.max(this.peakBoostHeld * (1 - dt * 0.8), this.boostPressure);
                if (this.boostPressure > 0.45) {
                    this.boostHoldTimer += dt;
                } else {
                    this.boostHoldTimer = Math.max(0, this.boostHoldTimer - dt * 1.5);
                }
            }
            this.peakRpmRatioHeld = Math.max(this.peakRpmRatioHeld * 0.96, rpmRatio);
        } else {
            this.peakBoostHeld = Math.max(0, this.peakBoostHeld * Math.max(0, 1 - dt * 1.6));
            this.boostHoldTimer = Math.max(0, this.boostHoldTimer - dt * 2.2);
            this.peakRpmRatioHeld *= Math.max(0, 1 - dt * 1.4);
        }

        const liftedOffThrottle = (this.prevThrottle > 0.42 && throttle < 0.16) || (this.prevThrottle > 0.35 && brake > 0.45 && throttle < 0.2);
        if (liftedOffThrottle && !p.isEV && this.iceBlend > 0.25) {
            if (p.hasTurbo && p.blowoffChirp && this.bovCooldown <= 0 && this.peakBoostHeld >= 0.56 && this.boostHoldTimer >= 0.18) {
                const intensity = Math.max(0.45, Math.min(1.0, 0.72 * this.peakBoostHeld + 0.28 * this.peakRpmRatioHeld));
                this._triggerBlowOffOrChirp(intensity, false);
                this.bovCooldown = 0.55;
                this.boostPressure *= 0.35;
                this.peakBoostHeld = 0.15;
                this.boostHoldTimer = 0;
            }
            if (p.overrunCrackle >= 0.30 && this.crackleCooldown <= 0 && this.peakRpmRatioHeld > 0.42) {
                this._triggerOverrunCrackleBurst(p.overrunCrackle * this.peakRpmRatioHeld);
                this.crackleCooldown = 0.55;
            }
        }
        this.prevThrottle = throttle;

        // --- 4. TORQUE-CUT ENVELOPE ---
        let shiftCutGain = 1.0;
        if (this.shiftCutTimer > 0 && this.shiftCutTotal > 0.005) {
            const phase = 1.0 - (this.shiftCutTimer / this.shiftCutTotal);
            const windowShape = Math.sin(Math.min(1, Math.max(0, phase)) * Math.PI);
            shiftCutGain = 1.0 - this.shiftCutDepth * windowShape;
        }

        // --- 5. UPDATE COMBUSTION WORKLET & WEB AUDIO DSP FILTER CHAIN ---
        const landingCatchFrac = this.landingCatchTimer > 0 ? (this.landingCatchTimer / Math.max(0.05, this.landingCatchDuration)) : 0;
        const airLoadRelief = isAirborne ? (1.0 - 0.32 * this.airborneFlare) : 1.0;
        const nitroLoadBonus = nitroState === 2 ? 0.22 : (nitroState === 1 ? 0.14 : 0);
        const load = Math.max(0.14, Math.min(1.25, (0.18 + 0.82 * throttle * (0.62 + 0.38 * boost)) * airLoadRelief + landingCatchFrac * 0.26 + nitroLoadBonus));

        if (p.isEV || p.cylinders <= 0) {
            // Pure EV: zero combustion pulse noise
            this._pushPulseParams(0);
            this.engineBusGain.gain.setTargetAtTime(0.0, now, 0.03);
        } else {
            const vvtiZone = Math.pow(Math.max(0, rpmRatio - 0.30) / 0.70, 1.35);
            const intakeGain = p.vvtiRaspGain * (0.18 + 0.82 * vvtiZone) * (0.30 + 0.70 * throttle);
            const overrun = (throttle < 0.14 && rpmRatio > 0.28 && p.overrunCrackle > 0.01)
                ? Math.min(1.0, rpmRatio * 1.15 * p.overrunCrackle)
                : 0.0;

            let pulseLevel = (0.76 + 0.24 * rpmRatio) * this.iceBlend;
            if (p.transType === 'ecvt_phev') {
                pulseLevel *= 0.88;
            }

            this._pushPulseParams(pulseLevel, {
                rpm: this.rpm,
                throttle,
                load,
                intakeGain,
                shiftCutGain,
                overrun
            });

            // Throttle-modulated Low-Pass BiquadFilterNode using exact exhaust_lowpass_range_hz
            const nitroCutoffBonus = nitroState === 2 ? 1250 : (nitroState === 1 ? 720 : 0);
            const airBrightBonus = isAirborne ? (this.airborneFlare * 320) : 0;
            const landingDarken = landingCatchFrac * 240;
            const cutoffHz = p.lpIdleHz
                + (p.lpMaxHz - p.lpIdleHz) * (0.24 * rpmRatio + 0.58 * throttle * (0.45 + 0.55 * rpmRatio) + 0.18 * boost)
                + nitroCutoffBonus + airBrightBonus - landingDarken;
            const filterQ = 0.95 + 1.40 * throttle * rpmRatio;

            this.throttleLowpass.frequency.setTargetAtTime(Math.min(8500, Math.max(180, cutoffHz)), now, 0.032);
            this.throttleLowpass.Q.setTargetAtTime(filterQ, now, 0.04);

            const busVol = (0.26 + 0.14 * throttle + 0.10 * rpmRatio + (nitroState === 2 ? 0.10 : (nitroState === 1 ? 0.065 : 0))) * this.iceBlend;
            this.engineBusGain.gain.setTargetAtTime(busVol, now, 0.035);
        }

        // --- 6. TURBOCHARGER SPOOL WHISTLE (NA & pure EV strictly silent; diesel subtle 1.6-2.8kHz; petrol crisp 2.2-4.2kHz) ---
        if (p.hasTurbo && !p.isEV && p.turboWhistleGain > 0.001 && this.iceBlend > 0.05) {
            const isDieselTurbo = p.fuelType === 'diesel_turbo';
            const spoolHz = p.turboMinHz + (p.turboMaxHz - p.turboMinHz) * (0.76 * this.boostPressure + 0.24 * rpmRatio);
            let airAmp = 0;
            let vaneAmp = 0;
            if (isDieselTurbo) {
                airAmp = p.turboWhistleGain * p.turboMixScale * Math.pow(this.boostPressure, 1.25) * (0.25 + 0.75 * throttle) * 0.22 * shiftCutGain;
                vaneAmp = p.turboWhistleGain * p.turboMixScale * Math.pow(this.boostPressure, 1.45) * 0.032 * shiftCutGain;
            } else {
                airAmp = p.turboWhistleGain * Math.pow(this.boostPressure, 1.1) * (0.30 + 0.70 * throttle) * 0.23 * shiftCutGain;
                vaneAmp = p.turboWhistleGain * Math.pow(this.boostPressure, 1.25) * 0.052 * shiftCutGain;
            }

            this.turboBandpass.frequency.setTargetAtTime(spoolHz, now, 0.035);
            this.turboNoiseGain.gain.setTargetAtTime(airAmp, now, 0.04);
            this.turboWhineOsc.frequency.setTargetAtTime(spoolHz, now, 0.035);
            this.turboWhineGain.gain.setTargetAtTime(vaneAmp, now, 0.04);
            this.surfaceDebugState.boostPressure = this.boostPressure;
            this.surfaceDebugState.turboHz = spoolHz;
        } else {
            this.turboNoiseGain.gain.setTargetAtTime(0, now, 0.025);
            this.turboWhineGain.gain.setTargetAtTime(0, now, 0.025);
            this.surfaceDebugState.boostPressure = 0;
            this.surfaceDebugState.turboHz = 0;
        }

        // --- 6b. SURFACE-AWARE TIRE, GRAVEL, MUD & RIVER SYNTHESIS ---
        this.surfaceDebugState.wheelSurface = wheelSurface;
        if (isAirborne || isCountdown || speedRatio <= 0.03) {
            this.tarmacHumGain.gain.setTargetAtTime(0, now, 0.04);
            this.tarmacScreechGain.gain.setTargetAtTime(0, now, 0.035);
            this.gravelCrunchGain.gain.setTargetAtTime(0, now, 0.04);
            this.mudSquelchGain.gain.setTargetAtTime(0, now, 0.04);
            this.mudSquelchLfoDepth.gain.setTargetAtTime(0, now, 0.04);
            this.mudSprayGain.gain.setTargetAtTime(0, now, 0.04);
            this.surfaceDebugState.tarmacHumGain = 0;
            this.surfaceDebugState.tarmacScreechGain = 0;
            this.surfaceDebugState.gravelCrunchGain = 0;
            this.surfaceDebugState.mudSquelchGain = 0;
            this.surfaceDebugState.mudSprayGain = 0;
        } else {
            const vNorm = Math.min(1.2, speedRatio);
            const isAsphalt = wheelSurface === 'asphalt';
            const isGravel = wheelSurface === 'gravel';
            const isRoughGravel = wheelSurface === 'rough_gravel';
            const isDirt = wheelSurface === 'dirt';
            const isMud = wheelSurface === 'mud';
            const isShoulder = wheelSurface === 'shoulder';
            const isRiver = wheelSurface === 'river';

            // (1) Tarmac rolling tire hum (140-380 Hz)
            const humWeight = isAsphalt ? 1.0 : (isShoulder ? 0.18 : 0.0);
            const humHz = Math.min(380, 142 + vNorm * 215);
            const humVol = humWeight * (0.018 + 0.068 * Math.pow(Math.min(1, vNorm), 0.85));
            this.tarmacHumBandpass.frequency.setTargetAtTime(humHz, now, 0.05);
            this.tarmacHumGain.gain.setTargetAtTime(humVol, now, 0.055);

            // (2) Tarmac rubber tire-screech harmonic (750-1,150 Hz) ONLY when natural hard-cornering slip exceeds threshold on asphalt
            let screechVol = 0.0;
            if (isAsphalt && speedRatio > 0.16 && lateralSlip > 0.18) {
                const slipIntensity = Math.min(1, Math.max(0, (lateralSlip - 0.16) / 0.68));
                const speedScale = Math.min(1, (speedRatio - 0.14) / 0.45);
                const bp1Hz = Math.min(1020, 780 + slipIntensity * 145 + vNorm * 75);
                const bp2Hz = Math.min(1150, 960 + slipIntensity * 120 + vNorm * 55);
                const oscHz = Math.min(1100, 860 + slipIntensity * 150 + vNorm * 70);
                screechVol = 0.115 * slipIntensity * speedScale;
                this.tarmacScreechBp1.frequency.setTargetAtTime(bp1Hz, now, 0.035);
                this.tarmacScreechBp2.frequency.setTargetAtTime(bp2Hz, now, 0.035);
                this.tarmacScreechOsc.frequency.setTargetAtTime(oscHz, now, 0.035);
            }
            this.tarmacScreechGain.gain.setTargetAtTime(screechVol, now, 0.04);

            // (3) Gravel, Super-Rough Gravel, Dirt & Shoulder granular stone crunch
            const gravelWeight = isRoughGravel ? 1.65 : (isGravel ? 1.0 : (isDirt ? 0.82 : (isShoulder ? 0.72 : (isMud ? 0.48 : 0.0))));
            const slipBoost = 1.0 + lateralSlip * 0.90;
            const gravelHz = isRoughGravel
                ? Math.min(1150, 520 + vNorm * 380 + lateralSlip * 190)
                : (isGravel
                    ? Math.min(1400, 680 + vNorm * 460 + lateralSlip * 210)
                    : (isShoulder ? Math.min(1200, 520 + vNorm * 360 + lateralSlip * 160) : Math.min(1300, 560 + vNorm * 400 + lateralSlip * 180)));
            const subGritHz = isRoughGravel
                ? Math.min(820, 320 + vNorm * 240 + lateralSlip * 120)
                : Math.min(1100, 520 + vNorm * 340 + lateralSlip * 140);
            const crunchRate = isRoughGravel
                ? Math.max(0.48, Math.min(1.85, 0.56 + vNorm * 0.78 + lateralSlip * 0.25))
                : Math.max(0.55, Math.min(2.1, 0.68 + vNorm * 0.92 + lateralSlip * 0.28));
            const gravelVol = Math.min(0.26, gravelWeight * (0.032 + 0.095 * Math.min(1, vNorm * 1.1)) * slipBoost);
            this.gravelCrunchSource.playbackRate.setTargetAtTime(crunchRate, now, 0.06);
            this.gravelCrunchBp.frequency.setTargetAtTime(gravelHz, now, 0.05);
            this.gravelSubBp.frequency.setTargetAtTime(subGritHz, now, 0.05);
            this.gravelCrunchGain.gain.setTargetAtTime(gravelVol, now, 0.055);

            // (4) Wet Mud Squelch / Spray & River Ford Churn
            let squelchVol = 0.0;
            let squelchHz = 320;
            let lfoRate = 8.5;
            let lfoDepth = 0.0;
            let sprayVol = 0.0;
            let sprayHz = 1240;

            if (isRiver) {
                const riverIntensity = Math.min(1.0, vNorm * 1.35);
                squelchHz = Math.min(980, 620 + vNorm * 280);
                lfoRate = 6.8 + vNorm * 4.5;
                lfoDepth = 125 * riverIntensity;
                squelchVol = 0.16 * riverIntensity;
                sprayHz = Math.min(1950, 1180 + vNorm * 480);
                sprayVol = 0.145 * riverIntensity * (1.0 + lateralSlip * 0.35);
                this.mudSquelchBp.Q.setTargetAtTime(1.25, now, 0.05);
            } else if (isMud || (isDirt && mudFactor > 0.05)) {
                const mudWeight = isMud ? Math.max(0.75, mudFactor) : mudFactor * 0.42;
                const speedScale = Math.min(1.0, vNorm * 1.15);
                squelchHz = Math.min(580, 240 + vNorm * 220 + lateralSlip * 80);
                lfoRate = 7.2 + vNorm * 7.2;
                lfoDepth = 95 * mudWeight * speedScale;
                squelchVol = 0.115 * mudWeight * speedScale * (1.0 + lateralSlip * 0.45);
                sprayHz = Math.min(1850, 960 + vNorm * 520 + lateralSlip * 220);
                sprayVol = 0.075 * mudWeight * speedScale * (1.0 + lateralSlip * 0.65);
                this.mudSquelchBp.Q.setTargetAtTime(2.4, now, 0.05);
            }

            this.mudSquelchBp.frequency.setTargetAtTime(squelchHz, now, 0.05);
            this.mudSquelchLfo.frequency.setTargetAtTime(lfoRate, now, 0.06);
            this.mudSquelchLfoDepth.gain.setTargetAtTime(lfoDepth, now, 0.05);
            this.mudSquelchGain.gain.setTargetAtTime(squelchVol, now, 0.055);
            this.mudSprayBp.frequency.setTargetAtTime(sprayHz, now, 0.05);
            this.mudSprayGain.gain.setTargetAtTime(sprayVol, now, 0.055);

            this.surfaceDebugState.tarmacHumGain = humVol;
            this.surfaceDebugState.tarmacScreechGain = screechVol;
            this.surfaceDebugState.gravelCrunchGain = gravelVol;
            this.surfaceDebugState.mudSquelchGain = squelchVol;
            this.surfaceDebugState.mudSprayGain = sprayVol;
        }

        // --- 7. PURE EV / PHEV / HEV TRACTION-INVERTER & TRANSFER-CASE HARMONIC WHINE ---
        if (p.evWhineGain > 0.001) {
            const baseHz = p.evInverterBaseHz || 380;
            const harmRatio = p.evHarmonicRatio || 3.0;
            const regenActive = (brake > 0.18 && speedRatio > 0.06) ? brake * 0.58 : 0;

            if (p.isEV) {
                // Warm Pure EV inverter whine (BYD Sealion 7 Performance) clamped to 95-440 Hz / 1.5x harmonic
                const rawEvFreq = baseHz * 0.60 + rpmRatio * (baseHz * 1.45) + throttle * 45 + (nitroState === 2 ? 75 : (nitroState === 1 ? 45 : 0));
                const evFreq = Math.max(95, Math.min(440, rawEvFreq));
                const evHarmFreq = Math.max(142, Math.min(660, evFreq * 1.5));
                const torqueLoad = Math.max(throttle, regenActive, speedRatio * 0.32);
                const evVol = p.evWhineGain * (0.045 + 0.175 * torqueLoad) * Math.min(1, 0.20 + rpmRatio * 2.4 + throttle * 0.45) * (nitroState === 2 ? 1.24 : (nitroState === 1 ? 1.12 : 1.0));
                const rawCutoff = 550 + 430 * Math.min(1, 0.25 + 0.55 * rpmRatio + 0.25 * throttle);
                const evCutoff = Math.max(550, Math.min(980, rawCutoff));

                this.evOscPrimary.frequency.setTargetAtTime(evFreq, now, 0.025);
                this.evOscHarmonic.frequency.setTargetAtTime(evHarmFreq, now, 0.025);
                this.evFilter.frequency.setTargetAtTime(evCutoff, now, 0.035);
                this.evGain.gain.setTargetAtTime(evVol, now, 0.035);

                // Clean pure-sine stator sub-bass torque hum (64-185 Hz, zero combustion noise)
                const evSubFreq = Math.max(64, Math.min(185, 64 + Math.min(1, rpmRatio) * 121));
                this.evSubOsc.frequency.setTargetAtTime(evSubFreq, now, 0.03);
                this.evSubGain.gain.setTargetAtTime(p.subBassGain * (0.12 + 0.42 * torqueLoad), now, 0.04);
            } else if (p.isHybrid) {
                // Hybrid EV inverter whine (Shark 6, Omoda C9, Tank 300, Civic RS, Proton X30) clamped to warm range
                const airPitch = isAirborne ? (this.airborneFlare * 70) : 0;
                const rawEvFreq = baseHz * 0.70 + speedRatio * (baseHz * 1.10) + throttle * 42 + airPitch;
                const evFreq = Math.max(105, Math.min(360, rawEvFreq));
                const evHarmFreq = Math.max(158, Math.min(540, evFreq * Math.min(1.5, harmRatio)));
                const evCutoff = Math.min(840, 440 + speedRatio * 290 + throttle * 110);
                const torqueLoad = Math.max(throttle, regenActive, speedRatio * 0.35);
                // Slightly more prominent when running in low-load EV mode before ICE engages
                const evModePresence = 1.0 - 0.22 * this.iceBlend;
                const evVol = p.evWhineGain * evModePresence * (0.035 + 0.135 * torqueLoad) * Math.min(1, 0.24 + speedRatio * 2.2);

                this.evOscPrimary.frequency.setTargetAtTime(evFreq, now, 0.03);
                this.evOscHarmonic.frequency.setTargetAtTime(evHarmFreq, now, 0.03);
                this.evFilter.frequency.setTargetAtTime(evCutoff, now, 0.04);
                this.evGain.gain.setTargetAtTime(evVol, now, 0.04);
                this.evSubGain.gain.setTargetAtTime(0, now, 0.04);
            } else {
                // Mechanical transfer-case whine (e.g. Suzuki Jimny)
                const airPitch = isAirborne ? (this.airborneFlare * 240) : 0;
                const evFreq = baseHz * 0.44 + speedRatio * (baseHz * 2.4) + throttle * 65 + airPitch;
                const torqueLoad = Math.max(throttle, regenActive, speedRatio * 0.35);
                const evVol = p.evWhineGain * (0.035 + 0.135 * torqueLoad) * Math.min(1, 0.24 + speedRatio * 2.2);

                this.evOscPrimary.frequency.setTargetAtTime(evFreq, now, 0.03);
                this.evOscHarmonic.frequency.setTargetAtTime(Math.min(1600, evFreq * harmRatio), now, 0.03);
                this.evFilter.frequency.setTargetAtTime(750 + speedRatio * 1400 + throttle * 450, now, 0.04);
                this.evGain.gain.setTargetAtTime(evVol, now, 0.04);
                this.evSubGain.gain.setTargetAtTime(0, now, 0.04);
            }
        } else {
            this.evGain.gain.setTargetAtTime(0, now, 0.04);
            this.evSubGain.gain.setTargetAtTime(0, now, 0.04);
        }
    }

    _triggerBoostSurge(isShockwave = false) {
        const dest = this.engineGain || this.outputGain;
        if (!this.ready || !this.ctx || !dest) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        // Exhaust ignition surge punch
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(92, now);
        osc.frequency.exponentialRampToValueAtTime(isShockwave ? 190 : 175, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);

        const gain = ctx.createGain();
        const peak = isShockwave ? 0.30 : 0.24;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        osc.connect(gain);
        gain.connect(dest);
        osc.onended = () => {
            try { osc.disconnect(); gain.disconnect(); } catch (_) {}
        };
        osc.start(now);
        osc.stop(now + 0.30);

        if (this.sharedNoiseBuffer) {
            const noise = ctx.createBufferSource();
            noise.buffer = this.sharedNoiseBuffer;
            noise.loop = true;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.Q.value = 1.6;
            bp.frequency.setValueAtTime(240, now);
            bp.frequency.exponentialRampToValueAtTime(isShockwave ? 1850 : 1450, now + 0.34);

            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(0.001, now);
            nGain.gain.linearRampToValueAtTime(isShockwave ? 0.24 : 0.18, now + 0.025);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

            noise.connect(bp);
            bp.connect(nGain);
            nGain.connect(dest);
            noise.onended = () => {
                try { noise.disconnect(); bp.disconnect(); nGain.disconnect(); } catch (_) {}
            };
            noise.start(now, (now * 0.31) % 1.4, 0.36);
        }
    }

    _triggerLandingLoadThump(intensity = 0.6) {
        const dest = this.envGain || this.outputGain;
        if (!this.ready || !this.ctx || !dest) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const amp = Math.max(0.25, Math.min(1.0, intensity));

        // Driveline / suspension load-catch membrane thump on touchdown
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118 + amp * 28, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.22 * amp, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(dest);
        osc.onended = () => {
            try { osc.disconnect(); gain.disconnect(); } catch (_) {}
        };
        osc.start(now);
        osc.stop(now + 0.16);

        if (this.sharedNoiseBuffer) {
            const noise = ctx.createBufferSource();
            noise.buffer = this.sharedNoiseBuffer;
            noise.loop = true;

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(420, now);
            lp.frequency.exponentialRampToValueAtTime(140, now + 0.11);

            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(0.001, now);
            nGain.gain.linearRampToValueAtTime(0.16 * amp, now + 0.006);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

            noise.connect(lp);
            lp.connect(nGain);
            nGain.connect(dest);
            noise.onended = () => {
                try { noise.disconnect(); lp.disconnect(); nGain.disconnect(); } catch (_) {}
            };
            noise.start(now, (now * 0.47) % 1.4, 0.13);
        }
    }

    _triggerOverrunCrackleBurst(intensity = 0.5) {
        if (!this.ready || !this.ctx || !this.sharedNoiseBuffer) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const count = intensity > 0.65 ? 4 : 2;

        for (let i = 0; i < count; i++) {
            const t0 = now + 0.04 + i * (0.065 + (i % 2) * 0.035);
            const noise = ctx.createBufferSource();
            noise.buffer = this.sharedNoiseBuffer;
            noise.loop = true;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(340 + (i % 3) * 140, t0);
            bp.frequency.exponentialRampToValueAtTime(110, t0 + 0.045);
            bp.Q.value = 3.2;

            const popGain = ctx.createGain();
            const peak = (0.14 + 0.18 * Math.min(1, intensity)) * Math.pow(0.82, i);
            popGain.gain.setValueAtTime(0.001, t0);
            popGain.gain.linearRampToValueAtTime(peak, t0 + 0.004);
            popGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.052);

            noise.connect(bp);
            bp.connect(popGain);
            popGain.connect(this.waveShaper);
            noise.onended = () => {
                try { noise.disconnect(); bp.disconnect(); popGain.disconnect(); } catch (_) {}
            };
            noise.start(t0, ((now + i * 0.23) * 0.51) % 1.4, 0.06);
        }
    }

    _triggerDctUpshiftPop(boost, crackleScale = 0.35) {
        if (!this.ready || !this.ctx || !this.sharedNoiseBuffer) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;

        // Resonant manifold exhaust thump-pop during DCT / Baja 10AT ignition torque cut
        const noise = ctx.createBufferSource();
        noise.buffer = this.sharedNoiseBuffer;
        noise.loop = true;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(195, now);
        bp.frequency.exponentialRampToValueAtTime(92, now + 0.075);
        bp.Q.value = 2.6;

        const popGain = ctx.createGain();
        const peak = (0.12 + 0.14 * Math.min(1, boost)) * (0.75 + 0.55 * Math.min(1, crackleScale));
        popGain.gain.setValueAtTime(0.001, now);
        popGain.gain.linearRampToValueAtTime(peak, now + 0.008);
        popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

        noise.connect(bp);
        bp.connect(popGain);
        popGain.connect(this.waveShaper);
        noise.onended = () => {
            try { noise.disconnect(); bp.disconnect(); popGain.disconnect(); } catch (_) {}
        };

        const offset = (now * 0.37) % 1.4;
        noise.start(now, offset, 0.095);
    }

    _triggerBlowOffOrChirp(intensity, isUpshift = false) {
        const dest = this.engineGain || this.outputGain;
        if (!this.ready || !this.ctx || !dest) return;
        const p = this.profile;
        if (!p.hasTurbo || !p.bovGain || p.bovGain <= 0.001) return;

        const ctx = this.ctx;
        const now = ctx.currentTime;
        const style = p.bovStyle || 'bov_hiss';
        const amp = p.bovGain * Math.max(0.25, Math.min(1.0, intensity));
        const noiseBuf = this.whiteNoiseBuffer || this.sharedNoiseBuffer;
        if (!noiseBuf) return;

        this.surfaceDebugState.bovCount = (this.surfaceDebugState.bovCount || 0) + 1;

        if (style === 'flutter_chirp' || style === 'sport_chirp') {
            // High-boost turbo wastegate flutter + 1.8-2.5 kHz air-release chirp
            const dur = isUpshift ? 0.17 : (style === 'flutter_chirp' ? 0.25 : 0.18);
            const pulses = isUpshift ? 3 : (style === 'flutter_chirp' ? 4 : 3);

            const noise = ctx.createBufferSource();
            noise.buffer = noiseBuf;
            noise.loop = true;

            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 1150;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.Q.value = style === 'flutter_chirp' ? 6.2 : 5.2;
            bp.frequency.setValueAtTime(3600, now);
            bp.frequency.exponentialRampToValueAtTime(1700, now + dur);

            const env = ctx.createGain();
            env.gain.setValueAtTime(0.001, now);
            const step = dur / pulses;
            for (let i = 0; i < pulses; i++) {
                const t0 = now + i * step;
                const pulsePeak = amp * 0.29 * Math.pow(0.72, i);
                env.gain.linearRampToValueAtTime(Math.max(0.002, pulsePeak), t0 + step * 0.22);
                env.gain.exponentialRampToValueAtTime(Math.max(0.001, pulsePeak * 0.22), t0 + step * 0.92);
            }
            env.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.02);

            // Brief 1.8-2.5 kHz pneumatic air-release chirp
            const chirpDur = Math.min(0.14, dur * 0.68);
            const chirpOsc = ctx.createOscillator();
            chirpOsc.type = 'sine';
            chirpOsc.frequency.setValueAtTime(2480, now);
            chirpOsc.frequency.exponentialRampToValueAtTime(1820, now + chirpDur);

            const chirpGain = ctx.createGain();
            chirpGain.gain.setValueAtTime(0.0008, now);
            const chirpPulses = Math.min(3, pulses);
            const cStep = chirpDur / chirpPulses;
            for (let i = 0; i < chirpPulses; i++) {
                const ct = now + i * cStep;
                const cp = amp * 0.055 * Math.pow(0.70, i);
                chirpGain.gain.linearRampToValueAtTime(Math.max(0.001, cp), ct + cStep * 0.22);
                chirpGain.gain.exponentialRampToValueAtTime(0.0009, ct + cStep * 0.94);
            }

            noise.connect(hp);
            hp.connect(bp);
            bp.connect(env);
            env.connect(dest);
            noise.onended = () => {
                try { noise.disconnect(); hp.disconnect(); bp.disconnect(); env.disconnect(); } catch (_) {}
            };

            chirpOsc.connect(chirpGain);
            chirpGain.connect(dest);
            chirpOsc.onended = () => {
                try { chirpOsc.disconnect(); chirpGain.disconnect(); } catch (_) {}
            };

            noise.start(now, (now * 0.53) % 1.1, dur + 0.04);
            chirpOsc.start(now);
            chirpOsc.stop(now + chirpDur + 0.015);
        } else if (style === 'bov_hiss') {
            // Crisp BOV 'psshh' filtered white-noise burst + brief 1.8-2.5 kHz air-release chirp
            const dur = isUpshift ? 0.16 : 0.24;
            const noise = ctx.createBufferSource();
            noise.buffer = noiseBuf;
            noise.loop = true;

            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 1100;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.Q.value = 3.2;
            bp.frequency.setValueAtTime(3900, now);
            bp.frequency.exponentialRampToValueAtTime(1650, now + dur);

            const env = ctx.createGain();
            env.gain.setValueAtTime(0.001, now);
            env.gain.linearRampToValueAtTime(amp * 0.30, now + 0.012);
            env.gain.exponentialRampToValueAtTime(0.001, now + dur);

            const chirpDur = 0.11;
            const chirpOsc = ctx.createOscillator();
            chirpOsc.type = 'sine';
            chirpOsc.frequency.setValueAtTime(2450, now);
            chirpOsc.frequency.exponentialRampToValueAtTime(1820, now + chirpDur);

            const chirpGain = ctx.createGain();
            chirpGain.gain.setValueAtTime(0.0008, now);
            chirpGain.gain.linearRampToValueAtTime(amp * 0.052, now + 0.010);
            chirpGain.gain.exponentialRampToValueAtTime(0.0008, now + chirpDur);

            noise.connect(hp);
            hp.connect(bp);
            bp.connect(env);
            env.connect(dest);
            noise.onended = () => {
                try { noise.disconnect(); hp.disconnect(); bp.disconnect(); env.disconnect(); } catch (_) {}
            };

            chirpOsc.connect(chirpGain);
            chirpGain.connect(dest);
            chirpOsc.onended = () => {
                try { chirpOsc.disconnect(); chirpGain.disconnect(); } catch (_) {}
            };

            noise.start(now, (now * 0.41) % 1.1, dur + 0.03);
            chirpOsc.start(now);
            chirpOsc.stop(now + chirpDur + 0.015);
        }
    }

    playImpact(intensity = 0.6, surfaceOrObjectType = 'rock') {
        const dest = this.envGain || this.outputGain;
        if (!this.ready || !this.ctx || !dest) return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        if (this._lastImpactTime >= 0 && (now - this._lastImpactTime) < this._impactDebounceSec) {
            return;
        }
        this._lastImpactTime = now;

        const rawInt = Number(intensity);
        const amp = Math.max(0.12, Math.min(1.0, Number.isFinite(rawInt) ? rawInt : 0.6));
        const type = String(surfaceOrObjectType || 'rock').toLowerCase();
        this.surfaceDebugState.lastImpactType = type;

        const whiteBuf = this.whiteNoiseBuffer || this.sharedNoiseBuffer;
        const granBuf = this.granularNoiseBuffer || whiteBuf;

        const isPotholeLike = type === 'pothole' || type === 'rut' || type === 'suspension' || type === 'bottomout';
        if (isPotholeLike) {
            // Deep punchy low-end thud (45-95 Hz pitch-dropping sine/triangle)
            const thudDur = 0.15 + amp * 0.06;
            const sineOsc = ctx.createOscillator();
            sineOsc.type = 'sine';
            sineOsc.frequency.setValueAtTime(78 + amp * 17, now);
            sineOsc.frequency.exponentialRampToValueAtTime(45, now + thudDur);

            const sineGain = ctx.createGain();
            sineGain.gain.setValueAtTime(0.001, now);
            sineGain.gain.linearRampToValueAtTime(0.24 + amp * 0.24, now + 0.008);
            sineGain.gain.exponentialRampToValueAtTime(0.001, now + thudDur);

            sineOsc.connect(sineGain);
            sineGain.connect(dest);
            sineOsc.onended = () => {
                try { sineOsc.disconnect(); sineGain.disconnect(); } catch (_) {}
            };
            sineOsc.start(now);
            sineOsc.stop(now + thudDur + 0.015);

            const triDur = 0.11 + amp * 0.04;
            const triOsc = ctx.createOscillator();
            triOsc.type = 'triangle';
            triOsc.frequency.setValueAtTime(68 + amp * 12, now);
            triOsc.frequency.exponentialRampToValueAtTime(42, now + triDur);

            const triGain = ctx.createGain();
            triGain.gain.setValueAtTime(0.001, now);
            triGain.gain.linearRampToValueAtTime(0.12 + amp * 0.14, now + 0.006);
            triGain.gain.exponentialRampToValueAtTime(0.001, now + triDur);

            triOsc.connect(triGain);
            triGain.connect(dest);
            triOsc.onended = () => {
                try { triOsc.disconnect(); triGain.disconnect(); } catch (_) {}
            };
            triOsc.start(now);
            triOsc.stop(now + triDur + 0.015);

            // Brief suspension spring / chassis rattle
            if (whiteBuf) {
                const rattleDur = 0.09 + amp * 0.04;
                const rattle = ctx.createBufferSource();
                rattle.buffer = whiteBuf;
                rattle.loop = true;

                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(360 + amp * 180, now);
                bp.frequency.exponentialRampToValueAtTime(190, now + rattleDur);
                bp.Q.value = 2.5;

                const rGain = ctx.createGain();
                rGain.gain.setValueAtTime(0.001, now);
                rGain.gain.linearRampToValueAtTime(0.09 + amp * 0.10, now + 0.006);
                rGain.gain.exponentialRampToValueAtTime(0.001, now + rattleDur);

                rattle.connect(bp);
                bp.connect(rGain);
                rGain.connect(dest);
                rattle.onended = () => {
                    try { rattle.disconnect(); bp.disconnect(); rGain.disconnect(); } catch (_) {}
                };
                rattle.start(now, (now * 0.61) % 1.1, rattleDur + 0.02);

                // Two short staggered damped spring clacks
                const clackOffsets = [0.020, 0.054];
                for (let c = 0; c < clackOffsets.length; c++) {
                    const ct = now + clackOffsets[c];
                    const clackOsc = ctx.createOscillator();
                    clackOsc.type = 'triangle';
                    clackOsc.frequency.setValueAtTime(c === 0 ? 410 : 295, ct);
                    clackOsc.frequency.exponentialRampToValueAtTime(160, ct + 0.032);

                    const clackGain = ctx.createGain();
                    clackGain.gain.setValueAtTime(0.001, ct);
                    clackGain.gain.linearRampToValueAtTime((c === 0 ? 0.075 : 0.048) * amp, ct + 0.003);
                    clackGain.gain.exponentialRampToValueAtTime(0.001, ct + 0.036);

                    clackOsc.connect(clackGain);
                    clackGain.connect(dest);
                    clackOsc.onended = () => {
                        try { clackOsc.disconnect(); clackGain.disconnect(); } catch (_) {}
                    };
                    clackOsc.start(ct);
                    clackOsc.stop(ct + 0.042);
                }

                // Short puddle splash ONLY on pothole craters
                if (type === 'pothole') {
                    const splash = ctx.createBufferSource();
                    splash.buffer = whiteBuf;
                    splash.loop = true;

                    const sBp = ctx.createBiquadFilter();
                    sBp.type = 'bandpass';
                    sBp.frequency.setValueAtTime(920, now);
                    sBp.frequency.exponentialRampToValueAtTime(540, now + 0.055);
                    sBp.Q.value = 1.4;

                    const sGain = ctx.createGain();
                    sGain.gain.setValueAtTime(0.001, now);
                    sGain.gain.linearRampToValueAtTime(0.06 + amp * 0.07, now + 0.008);
                    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.060);

                    splash.connect(sBp);
                    sBp.connect(sGain);
                    sGain.connect(dest);
                    splash.onended = () => {
                        try { splash.disconnect(); sBp.disconnect(); sGain.disconnect(); } catch (_) {}
                    };
                    splash.start(now, (now * 0.29) % 1.1, 0.065);
                }
            }
            return;
        }

        // Hard obstacles: rock, barrier, pillar, divider, tree, prop, car
        const isTree = type === 'tree' || type === 'prop';
        const isMetal = type === 'barrier' || type === 'pillar' || type === 'divider' || type === 'car';

        if (amp < 0.38) {
            // Soft bump: dull knock + muted scrape
            const knockDur = 0.09;
            const knockOsc = ctx.createOscillator();
            knockOsc.type = 'triangle';
            knockOsc.frequency.setValueAtTime(isTree ? 145 : (isMetal ? 205 : 175), now);
            knockOsc.frequency.exponentialRampToValueAtTime(68, now + knockDur);

            const knockGain = ctx.createGain();
            knockGain.gain.setValueAtTime(0.001, now);
            knockGain.gain.linearRampToValueAtTime(0.16 * (0.65 + amp), now + 0.006);
            knockGain.gain.exponentialRampToValueAtTime(0.001, now + knockDur);

            knockOsc.connect(knockGain);
            knockGain.connect(dest);
            knockOsc.onended = () => {
                try { knockOsc.disconnect(); knockGain.disconnect(); } catch (_) {}
            };
            knockOsc.start(now);
            knockOsc.stop(now + knockDur + 0.015);

            if (whiteBuf) {
                const scrape = ctx.createBufferSource();
                scrape.buffer = whiteBuf;
                scrape.loop = true;

                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(isMetal ? 1120 : 780, now);
                bp.frequency.exponentialRampToValueAtTime(600, now + 0.06);
                bp.Q.value = isMetal ? 2.6 : 1.7;

                const sGain = ctx.createGain();
                sGain.gain.setValueAtTime(0.001, now);
                sGain.gain.linearRampToValueAtTime(0.075 * (0.6 + amp), now + 0.005);
                sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.062);

                scrape.connect(bp);
                bp.connect(sGain);
                sGain.connect(dest);
                scrape.onended = () => {
                    try { scrape.disconnect(); bp.disconnect(); sGain.disconnect(); } catch (_) {}
                };
                scrape.start(now, (now * 0.43) % 1.1, 0.07);
            }
            return;
        }

        // Medium & heavy collision: distorted low-mid chassis crunch (110-320 Hz) + metallic/gravel scrape burst (600-2,200 Hz)
        const crunchDur = 0.14 + amp * 0.09;
        const punchOsc = ctx.createOscillator();
        punchOsc.type = isMetal ? 'sawtooth' : 'triangle';
        const punchStartHz = isTree ? 220 : (isMetal ? 315 : 260);
        const punchEndHz = isTree ? 110 : 112;
        punchOsc.frequency.setValueAtTime(punchStartHz, now);
        punchOsc.frequency.exponentialRampToValueAtTime(punchEndHz, now + crunchDur);

        const punchGain = ctx.createGain();
        punchGain.gain.setValueAtTime(0.001, now);
        punchGain.gain.linearRampToValueAtTime(0.22 + amp * 0.22, now + 0.006);
        punchGain.gain.exponentialRampToValueAtTime(0.001, now + crunchDur);

        const shaper = ctx.createWaveShaper();
        shaper.curve = this.impactDriveCurve || EngineSynth.createImpactDriveCurve(2.2 + amp * 3.5);
        shaper.oversample = '2x';

        const crunchLp = ctx.createBiquadFilter();
        crunchLp.type = 'lowpass';
        crunchLp.frequency.setValueAtTime(460, now);

        const crunchOut = ctx.createGain();
        crunchOut.gain.value = 0.72;

        punchOsc.connect(punchGain);
        punchGain.connect(shaper);
        shaper.connect(crunchLp);
        crunchLp.connect(crunchOut);
        crunchOut.connect(dest);
        punchOsc.onended = () => {
            try { punchOsc.disconnect(); punchGain.disconnect(); shaper.disconnect(); crunchLp.disconnect(); crunchOut.disconnect(); } catch (_) {}
        };
        punchOsc.start(now);
        punchOsc.stop(now + crunchDur + 0.02);

        if (whiteBuf) {
            // Low-mid noise transient into the same distorted crunch stage
            const transient = ctx.createBufferSource();
            transient.buffer = whiteBuf;
            transient.loop = true;

            const tBp = ctx.createBiquadFilter();
            tBp.type = 'bandpass';
            tBp.frequency.setValueAtTime(240, now);
            tBp.Q.value = 1.4;

            const tGain = ctx.createGain();
            tGain.gain.setValueAtTime(0.001, now);
            tGain.gain.linearRampToValueAtTime(0.18 * amp, now + 0.004);
            tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

            transient.connect(tBp);
            tBp.connect(tGain);
            tGain.connect(shaper);
            transient.onended = () => {
                try { transient.disconnect(); tBp.disconnect(); tGain.disconnect(); } catch (_) {}
            };
            transient.start(now, (now * 0.37) % 1.1, 0.10);

            // Metallic / gravel scrape noise burst (600-2,200 Hz)
            const scrapeDur = 0.11 + amp * 0.11;
            const scrape = ctx.createBufferSource();
            scrape.buffer = whiteBuf;
            scrape.loop = true;

            const sBp = ctx.createBiquadFilter();
            sBp.type = 'bandpass';
            sBp.Q.value = isMetal ? 3.4 : 1.9;
            const scrapeHi = isTree ? 1450 : (isMetal ? 2180 : 1920);
            const scrapeLo = isTree ? 650 : (isMetal ? 850 : 700);
            sBp.frequency.setValueAtTime(scrapeHi, now);
            sBp.frequency.exponentialRampToValueAtTime(scrapeLo, now + scrapeDur);

            const sGain = ctx.createGain();
            sGain.gain.setValueAtTime(0.001, now);
            sGain.gain.linearRampToValueAtTime(0.16 + amp * 0.16, now + 0.007);
            sGain.gain.exponentialRampToValueAtTime(0.001, now + scrapeDur);

            scrape.connect(sBp);
            sBp.connect(sGain);
            sGain.connect(dest);
            scrape.onended = () => {
                try { scrape.disconnect(); sBp.disconnect(); sGain.disconnect(); } catch (_) {}
            };
            scrape.start(now, (now * 0.59) % 1.1, scrapeDur + 0.02);

            // High-speed crashes: brief skid hiss + 3-5 staggered debris scatter clicks
            if (amp >= 0.58) {
                const skidStart = now + 0.020;
                const skidDur = 0.14 + (amp - 0.58) * 0.18;
                const skid = ctx.createBufferSource();
                skid.buffer = whiteBuf;
                skid.loop = true;

                const skidBp = ctx.createBiquadFilter();
                skidBp.type = 'bandpass';
                skidBp.frequency.setValueAtTime(1080, skidStart);
                skidBp.frequency.exponentialRampToValueAtTime(840, skidStart + skidDur);
                skidBp.Q.value = 4.2;

                const skidGain = ctx.createGain();
                skidGain.gain.setValueAtTime(0.001, skidStart);
                skidGain.gain.linearRampToValueAtTime(0.075 * amp, skidStart + 0.014);
                skidGain.gain.exponentialRampToValueAtTime(0.001, skidStart + skidDur);

                skid.connect(skidBp);
                skidBp.connect(skidGain);
                skidGain.connect(dest);
                skid.onended = () => {
                    try { skid.disconnect(); skidBp.disconnect(); skidGain.disconnect(); } catch (_) {}
                };
                skid.start(skidStart, (now * 0.71) % 1.1, skidDur + 0.02);

                if (granBuf) {
                    const debrisCount = amp >= 0.80 ? 5 : 3;
                    for (let d = 0; d < debrisCount; d++) {
                        const dt0 = now + 0.045 + d * 0.042;
                        const dSrc = ctx.createBufferSource();
                        dSrc.buffer = granBuf;
                        dSrc.loop = true;

                        const dBp = ctx.createBiquadFilter();
                        dBp.type = 'bandpass';
                        dBp.frequency.setValueAtTime(1250 + ((d * 310) % 1050), dt0);
                        dBp.Q.value = 3.2;

                        const dGain = ctx.createGain();
                        dGain.gain.setValueAtTime(0.001, dt0);
                        dGain.gain.linearRampToValueAtTime((0.055 + 0.025 * (debrisCount - d) / debrisCount) * amp, dt0 + 0.004);
                        dGain.gain.exponentialRampToValueAtTime(0.001, dt0 + 0.036);

                        dSrc.connect(dBp);
                        dBp.connect(dGain);
                        dGain.connect(dest);
                        dSrc.onended = () => {
                            try { dSrc.disconnect(); dBp.disconnect(); dGain.disconnect(); } catch (_) {}
                        };
                        dSrc.start(dt0, ((now + d * 0.19) * 0.83) % 1.4, 0.042);
                    }
                }
            }
        }
    }
}
