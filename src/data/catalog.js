/* =====================================================================
   1. WORLD CONSTANTS, TERRAIN ZONES & MALAYSIAN VEHICLE CATALOG (21 CARS)
   ===================================================================== */
export const ROAD_WIDTH = 24;
export const HALF_ROAD = ROAD_WIDTH / 2;
export const TRACK_SAMPLES = 1200;
export const GRAVITY = 44;

// Surface terrain definitions around the extended Borneo Rally loop (12 varied terrain sectors, 0..1)
export const SURFACE_ZONES = [
    { start: 0.00, end: 0.11, type: 'asphalt', label: 'KK COASTAL ASPHALT',   color: '#94a3b8', dot: '#fbbf24', mudFactor: 0.00 },
    { start: 0.11, end: 0.21, type: 'dirt',    label: 'SABAH RED DIRT',       color: '#b45309', dot: '#f97316', mudFactor: 0.35 },
    { start: 0.21, end: 0.27, type: 'river',   label: 'KIULU RIVER FORD',     color: '#06b6d4', dot: '#22d3ee', mudFactor: 0.60 },
    { start: 0.27, end: 0.37, type: 'gravel',  label: 'CROCKER SCREE GRAVEL', color: '#a8a29e', dot: '#d6d3d1', mudFactor: 0.08 },
    { start: 0.37, end: 0.47, type: 'asphalt', label: 'TAMPARULI SWITCHBACK', color: '#64748b', dot: '#facc15', mudFactor: 0.00 },
    { start: 0.47, end: 0.57, type: 'dirt',    label: 'RAINFOREST CLAY',      color: '#9a3412', dot: '#fb923c', mudFactor: 0.85 },
    { start: 0.57, end: 0.63, type: 'river',   label: 'KUNDASANG RAPIDS',     color: '#0284c7', dot: '#38bdf8', mudFactor: 0.60 },
    { start: 0.63, end: 0.74, type: 'gravel',  label: 'KINABALU HIGHLANDS',   color: '#9ca3af', dot: '#e5e7eb', mudFactor: 0.08 },
    { start: 0.74, end: 0.82, type: 'dirt',    label: 'RANAU LATERITE TRAIL', color: '#b45309', dot: '#f97316', mudFactor: 0.35 },
    { start: 0.82, end: 0.87, type: 'river',   label: 'DEEP RIVER CROSSING',  color: '#0284c7', dot: '#38bdf8', mudFactor: 0.60 },
    { start: 0.87, end: 0.93, type: 'gravel',  label: 'VALLEY GRAVEL SWEEP',  color: '#a8a29e', dot: '#d6d3d1', mudFactor: 0.08 },
    { start: 0.93, end: 1.00, type: 'asphalt', label: 'POTHOLE HIGHWAY',      color: '#94a3b8', dot: '#fbbf24', mudFactor: 0.00 }
];

export function getSurfaceAtFraction(frac) {
    const f = ((frac % 1) + 1) % 1;
    for (let i = 0; i < SURFACE_ZONES.length; i++) {
        if (f >= SURFACE_ZONES[i].start && f < SURFACE_ZONES[i].end) {
            return SURFACE_ZONES[i];
        }
    }
    return SURFACE_ZONES[0];
}

// Global sRGB-to-Linear color helper (Three.js r128 sRGBEncoding needs linear material colors for vivid, true hues!)
export const srgb = hex => (typeof THREE !== 'undefined' && THREE.Color)
    ? new THREE.Color(hex).convertSRGBToLinear()
    : { r: 0, g: 0, b: 0, getHex: () => hex };

// Complete 21-Vehicle Malaysian Roster (1-to-1 with NEW CAR SPECS.txt & FULL ROSTER.jpeg)
export const VEHICLE_CATALOG = [
    // [01] TOYOTA HILUX 2.8 ROGUE
    {
        rosterIndex: 1, id: 'toyota_hilux_rogue',
        name: 'TOYOTA HILUX 2.8 ROGUE', shortName: 'HILUX ROGUE',
        badge: '4x4 UTE', category: 'pickup_4x4', cat: 'ute', archetype: 'ute',
        colorName: 'Bronze Oxide', colorHex: '#7c7240',
        plate: 'SAB 2800', drivetrain: '4WD', drivetrainShort: '4WD', transmission: '6AT', gearCount: 6,
        bodyColor: 0x7c7240, accentColor: 0x14171c, trimColor: 0xd1d5db, wheelColor: 0x1e232a,
        roofColor: null, caliperColor: 0xf59e0b,
        powerHp: 201, torqueNm: 500, weightKg: 2120,
        zeroTo100: 10.0, topSpeedKmh: 175,
        dimensionsMm: { length: 5325, width: 1900, height: 1815, wheelbase: 3085 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['strong_low_end_grunt', 'rear_lsd_traction', 'stiff_leaf_rear', 'offroad_grip'],
        fuelL100: 8.5, tankL: 80, turboLag: 0.40, isTurbo: true, turboType: 'diesel', isHybrid: false, isEV: false,
        suspTravel: 0.28, suspStiff: 50, suspDamp: 8.6,
        dirtMult: 0.96, gravelMult: 0.97, riverMult: 0.85, potholeResist: 0.94, maxHealth: 205,
        uiRoad: 58, uiOffroad: 100, uiFuel: 52
    },
    // [02] ISUZU D-MAX 3.0 X-TERRAIN
    {
        rosterIndex: 2, id: 'isuzu_dmax_xterrain',
        name: 'ISUZU D-MAX 3.0 X-TERRAIN', shortName: 'D-MAX 3.0',
        badge: '4x4 UTE', category: 'pickup_4x4', cat: 'ute', archetype: 'ute',
        colorName: 'Valencia Orange', colorHex: '#e85312',
        plate: 'SAB 3000', drivetrain: '4WD', drivetrainShort: '4WD', transmission: '6AT', gearCount: 6,
        bodyColor: 0xe85312, accentColor: 0x161a20, trimColor: 0xe2e8f0, wheelColor: 0x222730,
        roofColor: null, caliperColor: 0xf97316,
        powerHp: 187, torqueNm: 450, weightKg: 2025,
        zeroTo100: 10.5, topSpeedKmh: 175,
        dimensionsMm: { length: 5270, width: 1870, height: 1785, wheelbase: 3125 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['lightest_diesel_truck', 'broad_torque_band', 'offroad_grip'],
        fuelL100: 8.0, tankL: 76, turboLag: 0.44, isTurbo: true, turboType: 'diesel', isHybrid: false, isEV: false,
        suspTravel: 0.27, suspStiff: 44, suspDamp: 8.9,
        dirtMult: 0.96, gravelMult: 0.97, riverMult: 0.85, potholeResist: 0.93, maxHealth: 202,
        uiRoad: 60, uiOffroad: 100, uiFuel: 56
    },
    // [03] MITSUBISHI TRITON ATHLETE
    {
        rosterIndex: 3, id: 'mitsubishi_triton_athlete',
        name: 'MITSUBISHI TRITON ATHLETE', shortName: 'TRITON',
        badge: '4x4 UTE', category: 'pickup_4x4', cat: 'ute', archetype: 'ute',
        colorName: 'Yamabuki Orange', colorHex: '#eb7010',
        plate: 'SAB 2400', drivetrain: 'AWD_4WD_SuperSelect', drivetrainShort: '4WD', transmission: '6AT', gearCount: 6,
        bodyColor: 0xeb7010, accentColor: 0x12151b, trimColor: 0x1f242e, wheelColor: 0x181b21,
        roofColor: 0x12151b, caliperColor: 0xf97316,
        powerHp: 201, torqueNm: 470, weightKg: 2065,
        zeroTo100: 10.1, topSpeedKmh: 180,
        dimensionsMm: { length: 5360, width: 1930, height: 1815, wheelbase: 3130 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['tarmac_awd_cornering_advantage', 'active_yaw_control', 'offroad_grip'],
        fuelL100: 8.3, tankL: 75, turboLag: 0.26, isTurbo: true, turboType: 'diesel', isHybrid: false, isEV: false,
        suspTravel: 0.27, suspStiff: 52, suspDamp: 9.2,
        dirtMult: 0.93, gravelMult: 0.93, riverMult: 0.77, potholeResist: 0.92, maxHealth: 198,
        uiRoad: 65, uiOffroad: 95, uiFuel: 54
    },
    // [04] BYD SHARK 6
    {
        rosterIndex: 4, id: 'byd_shark_6',
        name: 'BYD SHARK 6', shortName: 'SHARK 6',
        badge: 'PHEV UTE', category: 'phev_pickup', cat: 'ute', archetype: 'ute',
        colorName: 'Atlantis Blue', colorHex: '#4a739c',
        plate: 'EV 6000', drivetrain: 'AWD', drivetrainShort: 'AWD', transmission: 'E-CVT_Dual_Motor', gearCount: 1,
        bodyColor: 0x4a739c, accentColor: 0x131720, trimColor: 0xe2e8f0, wheelColor: 0x222834,
        roofColor: null, caliperColor: 0x38bdf8,
        powerHp: 430, torqueNm: 650, weightKg: 2665,
        zeroTo100: 5.7, topSpeedKmh: 160,
        dimensionsMm: { length: 5457, width: 1971, height: 1925, wheelbase: 3260 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['instant_ev_launch', 'heavy_braking_inertia', 'coil_rear_compliance', 'low_top_speed_cap'],
        fuelL100: 7.5, tankL: 60, turboLag: 0.02, isTurbo: true, turboType: 'petrol', isHybrid: true, isEV: false,
        suspTravel: 0.29, suspStiff: 42, suspDamp: 9.8,
        dirtMult: 0.92, gravelMult: 0.94, riverMult: 0.76, potholeResist: 0.93, maxHealth: 204,
        uiRoad: 64, uiOffroad: 92, uiFuel: 64
    },
    // [05] FORD RANGER 2.0 BI-TURBO WILDTRAK
    {
        rosterIndex: 5, id: 'ford_ranger_wildtrak',
        name: 'FORD RANGER WILDTRAK', shortName: 'WILDTRAK',
        badge: '4x4 UTE', category: 'pickup_4x4', cat: 'ute', archetype: 'ute',
        colorName: 'Luxe Gold Yellow', colorHex: '#e8a810',
        plate: 'SAB 2010', drivetrain: '4WD', drivetrainShort: '4WD', transmission: '10AT', gearCount: 10,
        bodyColor: 0xe8a810, accentColor: 0x161920, trimColor: 0xe2e8f0, wheelColor: 0x252a33,
        roofColor: null, caliperColor: 0xfacc15,
        powerHp: 207, torqueNm: 500, weightKg: 2227,
        zeroTo100: 9.8, topSpeedKmh: 180,
        dimensionsMm: { length: 5370, width: 1918, height: 1884, wheelbase: 3270 },
        tyreWidthMm: 255, cog: 'high',
        traits: ['long_wheelbase_stability', 'high_torque_climb', 'leaf_spring_rear_bounce', 'offroad_grip'],
        fuelL100: 8.0, tankL: 80, turboLag: 0.24, isTurbo: true, turboType: 'diesel', isHybrid: false, isEV: false,
        suspTravel: 0.29, suspStiff: 45, suspDamp: 9.4,
        dirtMult: 0.91, gravelMult: 0.93, riverMult: 0.79, potholeResist: 0.95, maxHealth: 208,
        uiRoad: 61, uiOffroad: 95, uiFuel: 58
    },
    // [06] FORD RANGER RAPTOR 3.0L V6 TWIN-TURBO
    {
        rosterIndex: 6, id: 'ford_ranger_raptor_v6',
        name: 'FORD RANGER RAPTOR V6', shortName: 'RAPTOR V6',
        badge: 'BAJA 4x4', category: 'pickup_4x4', cat: 'ute', archetype: 'ute',
        colorName: 'Conquer Grey', colorHex: '#6b727a',
        plate: 'SAB 3060', drivetrain: '4WD_Baja_AWD', drivetrainShort: '4WD', transmission: '10AT', gearCount: 10,
        bodyColor: 0x6b727a, accentColor: 0x14171c, trimColor: 0x374151, wheelColor: 0x1a1e24,
        roofColor: null, caliperColor: 0xef4444,
        powerHp: 392, torqueNm: 583, weightKg: 2475,
        zeroTo100: 6.2, topSpeedKmh: 185,
        dimensionsMm: { length: 5381, width: 2028, height: 1922, wheelbase: 3270 },
        tyreWidthMm: 285, cog: 'high',
        traits: ['fox_live_valve_jump_soak', 'wide_track_desert_stability', 'baja_anti_lag_response', 'high_torque_climb', 'offroad_grip'],
        fuelL100: 11.5, tankL: 80, turboLag: 0.14, isTurbo: true, turboType: 'petrol', isHybrid: false, isEV: false,
        suspTravel: 0.34, suspStiff: 40, suspDamp: 10.2,
        dirtMult: 0.95, gravelMult: 0.96, riverMult: 0.83, potholeResist: 0.98, maxHealth: 220,
        uiRoad: 56, uiOffroad: 98, uiFuel: 44
    },
    // [07] BYD SHARK 6 PERFORMANCE 2.0T DMO
    {
        rosterIndex: 7, id: 'byd_shark_6_performance',
        name: 'BYD SHARK 6 PERFORMANCE', shortName: 'SHARK PERF',
        badge: 'PHEV UTE', category: 'phev_pickup', cat: 'ute', archetype: 'ute',
        colorName: 'Graphite Slate', colorHex: '#2c3a4c',
        plate: 'EV 7000', drivetrain: 'AWD', drivetrainShort: 'AWD', transmission: 'E-CVT_Dual_Motor_Performance', gearCount: 1,
        bodyColor: 0x2c3a4c, accentColor: 0x11151d, trimColor: 0x94a3b8, wheelColor: 0x1c222d,
        roofColor: null, caliperColor: 0x06b6d4,
        powerHp: 510, torqueNm: 700, weightKg: 2690,
        zeroTo100: 5.2, topSpeedKmh: 180,
        dimensionsMm: { length: 5457, width: 1985, height: 1925, wheelbase: 3260 },
        tyreWidthMm: 275, cog: 'high',
        traits: ['explosive_dual_motor_launch', 'torque_vectoring_mud_mode', 'heavy_braking_inertia', 'high_torque_climb', 'offroad_grip'],
        fuelL100: 8.2, tankL: 60, turboLag: 0.02, isTurbo: true, turboType: 'petrol', isHybrid: true, isEV: false,
        suspTravel: 0.30, suspStiff: 44, suspDamp: 10.0,
        dirtMult: 0.94, gravelMult: 0.95, riverMult: 0.79, potholeResist: 0.94, maxHealth: 212,
        uiRoad: 66, uiOffroad: 96, uiFuel: 60
    },
    // [08] TOYOTA HILUX GR SPORT 2.8
    {
        rosterIndex: 8, id: 'toyota_hilux_gr_sport',
        name: 'TOYOTA HILUX GR SPORT', shortName: 'HILUX GR-S',
        badge: 'GR 4x4', category: 'pickup_4x4', cat: 'ute', archetype: 'ute',
        colorName: 'Emotional Red', colorHex: '#dc2626',
        plate: 'GR 2800', drivetrain: '4WD', drivetrainShort: '4WD', transmission: '6AT_Paddle', gearCount: 6,
        bodyColor: 0xdc2626, accentColor: 0x12151a, trimColor: 0xf8fafc, wheelColor: 0x181c22,
        roofColor: null, caliperColor: 0xef4444,
        powerHp: 224, torqueNm: 550, weightKg: 2155,
        zeroTo100: 9.1, topSpeedKmh: 185,
        dimensionsMm: { length: 5325, width: 2020, height: 1865, wheelbase: 3085 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['monotube_gr_dampers', 'wide_track_gravel_attack', 'strong_low_end_grunt', 'high_torque_climb', 'offroad_grip'],
        fuelL100: 8.8, tankL: 80, turboLag: 0.28, isTurbo: true, turboType: 'diesel', isHybrid: false, isEV: false,
        suspTravel: 0.31, suspStiff: 48, suspDamp: 9.6,
        dirtMult: 0.97, gravelMult: 0.98, riverMult: 0.85, potholeResist: 0.96, maxHealth: 210,
        uiRoad: 64, uiOffroad: 100, uiFuel: 50
    },
    // [09] SUZUKI JIMNY 5-DOOR 1.5 ALLGRIP PRO
    {
        rosterIndex: 9, id: 'suzuki_jimny_5door',
        name: 'SUZUKI JIMNY 5-DOOR', shortName: 'JIMNY 5D',
        badge: 'MINI 4x4', category: 'mini_4x4', cat: 'suv', archetype: 'offroad_box',
        colorName: 'Jungle Green', colorHex: '#4a5d3f',
        plate: 'SAB 1500', drivetrain: '4WD_LowRange', drivetrainShort: '4WD', transmission: '4AT', gearCount: 4,
        bodyColor: 0x4a5d3f, accentColor: 0x16191e, trimColor: 0x262b33, wheelColor: 0x262b33,
        roofColor: null, caliperColor: 0x84cc16,
        powerHp: 101, torqueNm: 130, weightKg: 1195,
        zeroTo100: 13.8, topSpeedKmh: 145,
        dimensionsMm: { length: 3985, width: 1645, height: 1720, wheelbase: 2590 },
        tyreWidthMm: 195, cog: 'high',
        traits: ['unbeatable_tight_trail_agility', 'featherweight_mud_crawler', 'narrow_body_line_choice', 'offroad_grip'],
        fuelL100: 6.8, tankL: 40, turboLag: 0.05, isTurbo: false, turboType: 'none', isHybrid: false, isEV: false,
        suspTravel: 0.28, suspStiff: 44, suspDamp: 8.2,
        dirtMult: 0.95, gravelMult: 0.94, riverMult: 0.83, potholeResist: 0.93, maxHealth: 178,
        uiRoad: 54, uiOffroad: 97, uiFuel: 70
    },
    // [10] GWM TANK 300 2.0T HEV
    {
        rosterIndex: 10, id: 'gwm_tank_300_hev',
        name: 'GWM TANK 300 2.0T HEV', shortName: 'TANK 300',
        badge: 'HEV 4x4', category: 'offroad_suv', cat: 'suv', archetype: 'offroad_box',
        colorName: 'Dusk Orange', colorHex: '#d95b26',
        plate: 'SAB 300H', drivetrain: '4WD_FrontRearLockers', drivetrainShort: '4WD', transmission: '9HAT', gearCount: 9,
        bodyColor: 0xd95b26, accentColor: 0x15181e, trimColor: 0x272c35, wheelColor: 0x1d222b,
        roofColor: null, caliperColor: 0xf97316,
        powerHp: 342, torqueNm: 648, weightKg: 2310,
        zeroTo100: 7.9, topSpeedKmh: 175,
        dimensionsMm: { length: 4760, width: 1930, height: 1903, wheelbase: 2750 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['twin_diff_lock_traction', 'hybrid_rock_crawl_torque', 'boxy_aero_drag', 'high_torque_climb', 'offroad_grip'],
        fuelL100: 8.4, tankL: 75, turboLag: 0.08, isTurbo: true, turboType: 'petrol', isHybrid: true, isEV: false,
        suspTravel: 0.30, suspStiff: 46, suspDamp: 9.2,
        dirtMult: 0.95, gravelMult: 0.95, riverMult: 0.82, potholeResist: 0.95, maxHealth: 185,
        uiRoad: 58, uiOffroad: 98, uiFuel: 56
    },
    // [11] PROTON X50
    {
        rosterIndex: 11, id: 'proton_x50',
        name: 'PROTON X50 1.5 TGDi', shortName: 'PROTON X50',
        badge: 'TURBO SUV', category: 'compact_suv', cat: 'suv', archetype: 'suv',
        colorName: 'Passion Red', colorHex: '#dc2626',
        plate: 'W X50 G', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: '7DCT', gearCount: 7,
        bodyColor: 0xdc2626, accentColor: 0x14171d, trimColor: 0xf43f5e, wheelColor: 0x262d38,
        roofColor: 0x14171d, caliperColor: 0xef4444,
        powerHp: 178, torqueNm: 290, weightKg: 1351,
        zeroTo100: 7.6, topSpeedKmh: 195,
        dimensionsMm: { length: 4380, width: 1795, height: 1609, wheelbase: 2600 },
        tyreWidthMm: 215, cog: 'medium',
        traits: ['fast_dct_shifts', 'strong_power_to_weight', 'moderate_body_roll', 'front_wheel_slip_on_launch'],
        fuelL100: 6.4, tankL: 45, turboLag: 0.34, isTurbo: true, turboType: 'petrol', isHybrid: false, isEV: false,
        suspTravel: 0.17, suspStiff: 68, suspDamp: 7.4,
        dirtMult: 0.76, gravelMult: 0.80, riverMult: 0.62, potholeResist: 0.84, maxHealth: 164,
        uiRoad: 88, uiOffroad: 68, uiFuel: 72
    },
    // [12] PROTON X70
    {
        rosterIndex: 12, id: 'proton_x70',
        name: 'PROTON X70 1.5 TGDi', shortName: 'PROTON X70',
        badge: 'EXEC SUV', category: 'midsize_suv', cat: 'suv', archetype: 'suv',
        colorName: 'Armour Silver', colorHex: '#c8cfd8',
        plate: 'W X70 P', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: '7DCT', gearCount: 7,
        bodyColor: 0xc8cfd8, accentColor: 0x161a21, trimColor: 0xf1f5f9, wheelColor: 0x94a3b8,
        roofColor: null, caliperColor: 0x38bdf8,
        powerHp: 178, torqueNm: 290, weightKg: 1575,
        zeroTo100: 8.9, topSpeedKmh: 190,
        dimensionsMm: { length: 4532, width: 1831, height: 1694, wheelbase: 2670 },
        tyreWidthMm: 225, cog: 'medium_high',
        traits: ['high_speed_stability', 'multilink_rear_grip', 'noticeable_corner_roll'],
        fuelL100: 7.4, tankL: 60, turboLag: 0.38, isTurbo: true, turboType: 'petrol', isHybrid: false, isEV: false,
        suspTravel: 0.21, suspStiff: 54, suspDamp: 8.6,
        dirtMult: 0.80, gravelMult: 0.84, riverMult: 0.68, potholeResist: 0.86, maxHealth: 170,
        uiRoad: 84, uiOffroad: 74, uiFuel: 64
    },
    // [13] OMODA C9 PHEV 1.5 TGDi
    {
        rosterIndex: 13, id: 'omoda_c9_phev',
        name: 'OMODA C9 PHEV', shortName: 'OMODA C9',
        badge: 'PHEV AWD', category: 'performance_suv', cat: 'suv', archetype: 'suv',
        colorName: 'Matte Forest Emerald', colorHex: '#1f5c4a',
        plate: 'V C9 EV', drivetrain: 'AWD_TriMotor', drivetrainShort: 'AWD', transmission: '3DHT_Hybrid', gearCount: 3,
        bodyColor: 0x1f5c4a, accentColor: 0x11151b, trimColor: 0xd1d5db, wheelColor: 0x222731,
        roofColor: null, caliperColor: 0x10b981,
        powerHp: 530, torqueNm: 650, weightKg: 2195,
        zeroTo100: 4.9, topSpeedKmh: 205,
        dimensionsMm: { length: 4775, width: 1920, height: 1671, wheelbase: 2800 },
        tyreWidthMm: 245, cog: 'medium',
        traits: ['cdc_adaptive_damping', 'tri_motor_awd_launch', 'high_speed_aero_poise'],
        fuelL100: 5.4, tankL: 70, turboLag: 0.04, isTurbo: true, turboType: 'petrol', isHybrid: true, isEV: false,
        suspTravel: 0.21, suspStiff: 58, suspDamp: 9.0,
        dirtMult: 0.86, gravelMult: 0.89, riverMult: 0.72, potholeResist: 0.89, maxHealth: 176,
        uiRoad: 91, uiOffroad: 82, uiFuel: 82
    },
    // [14] BYD SEALION 7 PERFORMANCE
    {
        rosterIndex: 14, id: 'byd_sealion_7_perf',
        name: 'BYD SEALION 7 PERF', shortName: 'SEALION 7',
        badge: 'PURE EV', category: 'electric_suv', cat: 'suv', archetype: 'suv',
        colorName: 'Atlantis Blue', colorHex: '#527ea6',
        plate: 'EV 7777', drivetrain: 'AWD_DualMotor', drivetrainShort: 'AWD', transmission: 'Single_Speed_EV', gearCount: 1,
        bodyColor: 0x527ea6, accentColor: 0x12161f, trimColor: 0x38bdf8, wheelColor: 0x202733,
        roofColor: 0x11151c, caliperColor: 0xef4444,
        powerHp: 523, torqueNm: 690, weightKg: 2340,
        zeroTo100: 4.5, topSpeedKmh: 215,
        dimensionsMm: { length: 4830, width: 1925, height: 1620, wheelbase: 2930 },
        tyreWidthMm: 255, cog: 'low',
        traits: ['cell_to_body_chassis_rigidity', 'instant_690nm_catapult', 'itac_torque_control'],
        fuelL100: 4.2, tankL: 82, turboLag: 0.0, isTurbo: false, turboType: 'none', isHybrid: false, isEV: true,
        suspTravel: 0.19, suspStiff: 64, suspDamp: 9.2,
        dirtMult: 0.85, gravelMult: 0.88, riverMult: 0.70, potholeResist: 0.87, maxHealth: 174,
        uiRoad: 94, uiOffroad: 80, uiFuel: 95
    },
    // [15] PERODUA ATIVA 1.0 TURBO AV
    {
        rosterIndex: 15, id: 'perodua_ativa_turbo',
        name: 'PERODUA ATIVA 1.0T AV', shortName: 'ATIVA 1.0T',
        badge: 'TURBO SUV', category: 'subcompact_suv', cat: 'suv', archetype: 'suv',
        colorName: 'Glittering Red 2-Tone', colorHex: '#d92626',
        plate: 'V ATV 10', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: 'D-CVT', gearCount: 7,
        bodyColor: 0xd92626, accentColor: 0x15181e, trimColor: 0xe2e8f0, wheelColor: 0x2c3340,
        roofColor: 0x13161c, caliperColor: 0xef4444,
        powerHp: 98, torqueNm: 140, weightKg: 1035,
        zeroTo100: 11.5, topSpeedKmh: 165,
        dimensionsMm: { length: 4065, width: 1710, height: 1635, wheelbase: 2525 },
        tyreWidthMm: 205, cog: 'medium',
        traits: ['early_turbo_midrange_punch', 'wider_tyre_patch', 'higher_ride_height_roll'],
        fuelL100: 5.3, tankL: 36, turboLag: 0.25, isTurbo: true, turboType: 'petrol', isHybrid: false, isEV: false,
        suspTravel: 0.19, suspStiff: 60, suspDamp: 7.8,
        dirtMult: 0.78, gravelMult: 0.82, riverMult: 0.64, potholeResist: 0.84, maxHealth: 160,
        uiRoad: 79, uiOffroad: 74, uiFuel: 86
    },
    // [16] PERODUA MYVI 1.5 AV
    {
        rosterIndex: 16, id: 'perodua_myvi_av',
        name: 'PERODUA MYVI 1.5 AV', shortName: 'MYVI 1.5',
        badge: 'HATCHBACK', category: 'hatchback', cat: 'car', archetype: 'hatchback',
        colorName: 'Cranberry Red', colorHex: '#b91c2c',
        plate: 'B MYV 15', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: 'D-CVT', gearCount: 7,
        bodyColor: 0xb91c2c, accentColor: 0x14171d, trimColor: 0xe2e8f0, wheelColor: 0x333a47,
        roofColor: null, caliperColor: 0xef4444,
        powerHp: 102, torqueNm: 137, weightKg: 1025,
        zeroTo100: 11.2, topSpeedKmh: 170,
        dimensionsMm: { length: 3895, width: 1735, height: 1515, wheelbase: 2500 },
        tyreWidthMm: 185, cog: 'low',
        traits: ['agile_turn_in', 'lightweight_braking', 'high_rpm_na_powerband'],
        fuelL100: 5.6, tankL: 36, turboLag: 0.06, isTurbo: false, turboType: 'none', isHybrid: false, isEV: false,
        suspTravel: 0.12, suspStiff: 76, suspDamp: 6.8,
        dirtMult: 0.65, gravelMult: 0.70, riverMult: 0.46, potholeResist: 0.78, maxHealth: 145,
        uiRoad: 88, uiOffroad: 42, uiFuel: 84
    },
    // [17] PERODUA AXIA 1.0 AV
    {
        rosterIndex: 17, id: 'perodua_axia_av',
        name: 'PERODUA AXIA 1.0 AV', shortName: 'AXIA 1.0',
        badge: 'CITY HATCH', category: 'city_hatchback', cat: 'car', archetype: 'hatchback',
        colorName: 'Coral Blue', colorHex: '#1b82b5',
        plate: 'V AXI 10', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: 'D-CVT', gearCount: 7,
        bodyColor: 0x1b82b5, accentColor: 0x14171d, trimColor: 0xe0f2fe, wheelColor: 0xcbd5e1,
        roofColor: null, caliperColor: 0x22d3ee,
        powerHp: 67, torqueNm: 91, weightKg: 890,
        zeroTo100: 14.5, topSpeedKmh: 150,
        dimensionsMm: { length: 3760, width: 1665, height: 1505, wheelbase: 2525 },
        tyreWidthMm: 175, cog: 'low',
        traits: ['ultra_light_momentum', 'tight_turning_circle', 'narrow_tyre_grip_limit', 'slow_straight_acceleration'],
        fuelL100: 3.95, tankL: 36, turboLag: 0.05, isTurbo: false, turboType: 'none', isHybrid: false, isEV: false,
        suspTravel: 0.11, suspStiff: 72, suspDamp: 6.4,
        dirtMult: 0.62, gravelMult: 0.66, riverMult: 0.42, potholeResist: 0.76, maxHealth: 140,
        uiRoad: 80, uiOffroad: 36, uiFuel: 99
    },
    // [18] PERODUA TRAZ 1.5
    {
        rosterIndex: 18, id: 'perodua_traz',
        name: 'PERODUA TRAZ 1.5', shortName: 'TRAZ 1.5',
        badge: 'CROSSOVER', category: 'subcompact_suv', cat: 'suv', archetype: 'suv',
        colorName: 'Metallic Bronze', colorHex: '#7a6352',
        plate: 'V TRZ 15', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: 'D-CVT', gearCount: 7,
        bodyColor: 0x7a6352, accentColor: 0x15181e, trimColor: 0xd6d3d1, wheelColor: 0x2a303b,
        roofColor: 0x15181e, caliperColor: 0xf59e0b,
        powerHp: 105, torqueNm: 138, weightKg: 1140,
        zeroTo100: 11.4, topSpeedKmh: 172,
        dimensionsMm: { length: 4310, width: 1770, height: 1655, wheelbase: 2620 },
        tyreWidthMm: 215, cog: 'medium',
        traits: ['dnga_platform_composure', 'nimble_hillclimb_balance', 'high_fuel_efficiency'],
        fuelL100: 5.0, tankL: 42, turboLag: 0.06, isTurbo: false, turboType: 'none', isHybrid: false, isEV: false,
        suspTravel: 0.18, suspStiff: 60, suspDamp: 7.9,
        dirtMult: 0.77, gravelMult: 0.81, riverMult: 0.63, potholeResist: 0.84, maxHealth: 162,
        uiRoad: 81, uiOffroad: 72, uiFuel: 88
    },
    // [19] PROTON SAGA 1.5 PREMIUM
    {
        rosterIndex: 19, id: 'proton_saga_premium',
        name: 'PROTON SAGA 1.5 PREM', shortName: 'SAGA 1.5',
        badge: 'SEDAN', category: 'sedan', cat: 'car', archetype: 'sedan',
        colorName: 'Ruby Red', colorHex: '#c8232c',
        plate: 'W SAG 15', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: 'CVT', gearCount: 6,
        bodyColor: 0xc8232c, accentColor: 0x161a21, trimColor: 0xe2e8f0, wheelColor: 0x9ca3af,
        roofColor: null, caliperColor: 0xef4444,
        powerHp: 118, torqueNm: 150, weightKg: 1085,
        zeroTo100: 10.8, topSpeedKmh: 175,
        dimensionsMm: { length: 4390, width: 1690, height: 1525, wheelbase: 2465 },
        tyreWidthMm: 185, cog: 'low',
        traits: ['sharp_chassis_balance', 'low_aero_drag', 'predictable_fwd_understeer'],
        fuelL100: 4.9, tankL: 40, turboLag: 0.07, isTurbo: false, turboType: 'none', isHybrid: false, isEV: false,
        suspTravel: 0.14, suspStiff: 62, suspDamp: 7.8,
        dirtMult: 0.66, gravelMult: 0.70, riverMult: 0.47, potholeResist: 0.79, maxHealth: 148,
        uiRoad: 86, uiOffroad: 42, uiFuel: 90
    },
    // [20] PROTON S70 RS 1.5T
    {
        rosterIndex: 20, id: 'proton_s70_rs',
        name: 'PROTON S70 RS 1.5T', shortName: 'S70 RS',
        badge: 'SPORT SEDAN', category: 'sport_sedan', cat: 'car', archetype: 'sedan',
        colorName: 'Marine Blue', colorHex: '#2d3f5e',
        plate: 'W S70 RS', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: '7DCT', gearCount: 7,
        bodyColor: 0x2d3f5e, accentColor: 0x12151c, trimColor: 0xef4444, wheelColor: 0x222731,
        roofColor: null, caliperColor: 0xef4444,
        powerHp: 175, torqueNm: 255, weightKg: 1312,
        zeroTo100: 8.2, topSpeedKmh: 205,
        dimensionsMm: { length: 4602, width: 1809, height: 1466, wheelbase: 2627 },
        tyreWidthMm: 215, cog: 'low',
        traits: ['fastback_aero_stability', 'crisp_7dct_downshifts', 'planted_high_speed_cornering'],
        fuelL100: 6.2, tankL: 50, turboLag: 0.24, isTurbo: true, turboType: 'petrol', isHybrid: false, isEV: false,
        suspTravel: 0.14, suspStiff: 72, suspDamp: 8.2,
        dirtMult: 0.68, gravelMult: 0.73, riverMult: 0.48, potholeResist: 0.81, maxHealth: 152,
        uiRoad: 94, uiOffroad: 46, uiFuel: 76
    },
    // [21] HONDA CIVIC RS e:HEV
    {
        rosterIndex: 21, id: 'honda_civic_rs',
        name: 'HONDA CIVIC RS e:HEV', shortName: 'CIVIC RS',
        badge: 'e:HEV SEDAN', category: 'sport_sedan', cat: 'car', archetype: 'sedan',
        colorName: 'Platinum White Pearl', colorHex: '#f3f4f6',
        plate: 'W CIV RS', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: 'eCVT_Linear_Shift_Control', gearCount: 6,
        bodyColor: 0xf3f4f6, accentColor: 0x111419, trimColor: 0xdc2626, wheelColor: 0x1a1e26,
        roofColor: 0x111419, caliperColor: 0xdc2626,
        powerHp: 181, torqueNm: 315, weightKg: 1445,
        zeroTo100: 7.6, topSpeedKmh: 200,
        dimensionsMm: { length: 4678, width: 1802, height: 1415, wheelbase: 2735 },
        tyreWidthMm: 235, cog: 'low',
        traits: ['razor_sharp_turn_in', 'instant_315nm_corner_exit', 'wide_235_tarmac_grip'],
        fuelL100: 4.0, tankL: 40, turboLag: 0.02, isTurbo: false, turboType: 'none', isHybrid: true, isEV: false,
        suspTravel: 0.13, suspStiff: 74, suspDamp: 8.5,
        dirtMult: 0.69, gravelMult: 0.74, riverMult: 0.48, potholeResist: 0.82, maxHealth: 155,
        uiRoad: 98, uiOffroad: 48, uiFuel: 96
    },
    // [22] PROTON X30 1.5 i-HEV
    {
        rosterIndex: 22, id: 'proton_x30_ihev',
        name: 'PROTON X30 1.5 i-HEV', shortName: 'PROTON X30',
        badge: 'i-HEV SUV', category: 'subcompact_suv', cat: 'suv', archetype: 'suv',
        colorName: 'Cyber Teal 2-Tone', colorHex: '#1d9aa6',
        plate: 'V X30 H', drivetrain: 'FWD', drivetrainShort: 'FWD', transmission: '11-in-1_DHT_Hybrid', gearCount: 1,
        bodyColor: 0x1d9aa6, accentColor: 0x131720, trimColor: 0xe2e8f0, wheelColor: 0x242b36,
        roofColor: 0x131720, caliperColor: 0x22d3ee,
        powerHp: 161, torqueNm: 220, weightKg: 1280,
        zeroTo100: 8.65, topSpeedKmh: 185,
        dimensionsMm: { length: 4330, width: 1800, height: 1609, wheelbase: 2600 },
        tyreWidthMm: 215, cog: 'medium',
        traits: ['instant_ev_launch', 'high_fuel_efficiency', 'agile_turn_in'],
        fuelL100: 3.8, tankL: 42, turboLag: 0.03, isTurbo: false, turboType: 'none', isHybrid: true, isEV: false,
        suspTravel: 0.19, suspStiff: 62, suspDamp: 8.0,
        dirtMult: 0.78, gravelMult: 0.82, riverMult: 0.65, potholeResist: 0.85, maxHealth: 166,
        uiRoad: 85, uiOffroad: 74, uiFuel: 96
    }
];
