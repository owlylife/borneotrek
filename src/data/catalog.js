/* =====================================================================
   1. WORLD CONSTANTS, TERRAIN ZONES & MALAYSIAN VEHICLE CATALOG
   ===================================================================== */
export const ROAD_WIDTH = 24;
export const HALF_ROAD = ROAD_WIDTH / 2;
export const TRACK_SAMPLES = 780;
export const GRAVITY = 44;

// Surface terrain definitions around the Borneo Rally loop (by track fraction 0..1)
export const SURFACE_ZONES = [
    { start: 0.00, end: 0.21, type: 'asphalt', label: 'POTHOLE ASPHALT', color: '#94a3b8', dot: '#fbbf24' },
    { start: 0.21, end: 0.42, type: 'dirt',    label: 'SABAH RED DIRT',  color: '#b45309', dot: '#f97316' },
    { start: 0.42, end: 0.51, type: 'river',   label: 'RIVER CROSSING',  color: '#06b6d4', dot: '#22d3ee' },
    { start: 0.51, end: 0.72, type: 'gravel',  label: 'HIGHLAND GRAVEL', color: '#a8a29e', dot: '#d6d3d1' },
    { start: 0.72, end: 0.81, type: 'river',   label: 'DEEP RIVER FORD', color: '#0284c7', dot: '#38bdf8' },
    { start: 0.81, end: 1.00, type: 'asphalt', label: 'POTHOLE HIGHWAY', color: '#94a3b8', dot: '#fbbf24' }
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
export const srgb = hex => new THREE.Color(hex).convertSRGBToLinear();

// Complete Malaysian Vehicle Roster (11 Distinct Vivid Colors + Real-World Specs!)
export const VEHICLE_CATALOG = [
    // --- DOUBLE-CAB 4x4 UTES (5) ---
    {
        id: 'hilux', name: 'TOYOTA HILUX 2.8 ROGUE', badge: '4x4 UTE', cat: 'ute', archetype: 'ute',
        colorName: 'Bronze Oxide', colorHex: '#7c7240',
        plate: 'SAB 2800', drivetrain: '4WD', transmission: '6AT', gearCount: 6,
        engineLabel: '2.8L VNT Turbo Diesel (6AT)', suspLabel: 'Double Wishbone / Stiff Leaf',
        desc: 'Bronze Oxide Rogue! Strong low-end grunt, rear LSD traction & rugged off-road durability.',
        bodyColor: 0x7c7240, accentColor: 0x14171c, trimColor: 0xd1d5db, wheelColor: 0x1e232a,
        roofColor: null, caliperColor: 0xf59e0b,
        powerHp: 201, torqueNm: 500, weightKg: 2120,
        zeroTo100: 10.0, topSpeedKmh: 175,
        dimensionsMm: { length: 5325, width: 1900, height: 1815, wheelbase: 3085 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['strong_low_end_grunt', 'rear_lsd_traction', 'stiff_leaf_rear', 'offroad_grip'],
        fuelL100: 8.5, tankL: 80, turboLag: 0.40, isTurbo: true, isHybrid: false,
        suspTravel: 0.28, suspStiff: 50, suspDamp: 8.6,
        dirtMult: 0.90, gravelMult: 0.92, riverMult: 0.78, potholeResist: 0.92, maxHealth: 120,
        uiRoad: 72, uiOffroad: 96, uiFuel: 52
    },
    {
        id: 'dmax', name: 'ISUZU D-MAX 3.0 X-TERRAIN', badge: '4x4 UTE', cat: 'ute', archetype: 'ute',
        colorName: 'Valencia Orange', colorHex: '#f54e0a',
        plate: 'SAB 3000', drivetrain: '4WD', transmission: '6AT', gearCount: 6,
        engineLabel: '3.0L VGS Turbo Diesel (6AT)', suspLabel: 'Double Wishbone / Gas Leaf',
        desc: 'Valencia Orange X-Terrain! Lightest diesel ute with broad torque band & elite gravel balance.',
        bodyColor: 0xf54e0a, accentColor: 0x161a20, trimColor: 0xe2e8f0, wheelColor: 0x222730,
        roofColor: null, caliperColor: 0xf97316,
        powerHp: 187, torqueNm: 450, weightKg: 2025,
        zeroTo100: 10.5, topSpeedKmh: 175,
        dimensionsMm: { length: 5270, width: 1870, height: 1785, wheelbase: 3125 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['lightest_diesel_truck', 'broad_torque_band', 'offroad_grip'],
        fuelL100: 8.0, tankL: 76, turboLag: 0.44, isTurbo: true, isHybrid: false,
        suspTravel: 0.27, suspStiff: 44, suspDamp: 8.9,
        dirtMult: 0.91, gravelMult: 0.93, riverMult: 0.79, potholeResist: 0.91, maxHealth: 120,
        uiRoad: 71, uiOffroad: 98, uiFuel: 56
    },
    {
        id: 'triton', name: 'MITSUBISHI TRITON ATHLETE', badge: '4x4 UTE', cat: 'ute', archetype: 'ute',
        colorName: 'Jet Black Mica', colorHex: '#1d222b',
        plate: 'SAB 2400', drivetrain: 'AWD_4WD_SuperSelect', transmission: '6AT', gearCount: 6,
        engineLabel: '2.4L MIVEC Bi-Turbo (SuperSelect)', suspLabel: 'Rally Wishbone / Leaf',
        desc: 'Jet Black Athlete with vivid orange decals! Super Select AWD cornering & Active Yaw Control.',
        bodyColor: 0x1d222b, accentColor: 0x0f1217, trimColor: 0xf97316, wheelColor: 0x181b21,
        roofColor: null, caliperColor: 0xf97316,
        powerHp: 201, torqueNm: 470, weightKg: 2065,
        zeroTo100: 10.1, topSpeedKmh: 180,
        dimensionsMm: { length: 5360, width: 1930, height: 1815, wheelbase: 3130 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['tarmac_awd_cornering_advantage', 'active_yaw_control', 'offroad_grip'],
        fuelL100: 8.3, tankL: 75, turboLag: 0.26, isTurbo: true, isHybrid: false,
        suspTravel: 0.27, suspStiff: 52, suspDamp: 9.2,
        dirtMult: 0.93, gravelMult: 0.93, riverMult: 0.77, potholeResist: 0.90, maxHealth: 118,
        uiRoad: 78, uiOffroad: 96, uiFuel: 54
    },
    {
        id: 'shark6', name: 'BYD SHARK 6', badge: 'PHEV UTE', cat: 'ute', archetype: 'ute',
        colorName: 'Atlantis Blue', colorHex: '#2563eb',
        plate: 'EV 6000', drivetrain: 'AWD', transmission: 'E-CVT_Dual_Motor', gearCount: 1,
        engineLabel: '1.5T DMO Dual-Motor PHEV', suspLabel: '4-Wheel Ind. Double Wishbone',
        desc: 'Vivid Atlantis Blue PHEV beast! 430 HP & 5.7s rocket launch, coil rear & 160 km/h cap.',
        bodyColor: 0x2563eb, accentColor: 0x131720, trimColor: 0xe2e8f0, wheelColor: 0x222834,
        roofColor: null, caliperColor: 0x38bdf8,
        powerHp: 430, torqueNm: 650, weightKg: 2665,
        zeroTo100: 5.7, topSpeedKmh: 160,
        dimensionsMm: { length: 5457, width: 1971, height: 1925, wheelbase: 3260 },
        tyreWidthMm: 265, cog: 'high',
        traits: ['instant_ev_launch', 'heavy_braking_inertia', 'coil_rear_compliance', 'low_top_speed_cap'],
        fuelL100: 7.5, tankL: 60, turboLag: 0.02, isTurbo: false, isHybrid: true,
        suspTravel: 0.29, suspStiff: 42, suspDamp: 9.8,
        dirtMult: 0.92, gravelMult: 0.94, riverMult: 0.76, potholeResist: 0.91, maxHealth: 120,
        uiRoad: 82, uiOffroad: 94, uiFuel: 64
    },
    {
        id: 'ranger', name: 'FORD RANGER WILDTRAK', badge: '4x4 UTE', cat: 'ute', archetype: 'ute',
        colorName: 'Luxe Gold Yellow', colorHex: '#f5b301',
        plate: 'SAB 2010', drivetrain: '4WD', transmission: '10AT', gearCount: 10,
        engineLabel: '2.0L Bi-Turbo Diesel (10AT)', suspLabel: 'Long-WB Wishbone / Leaf',
        desc: 'Luxe Gold Yellow Wildtrak with C-clamp LEDs! Long-wheelbase stability, 10AT & 180 km/h.',
        bodyColor: 0xf5b301, accentColor: 0x161920, trimColor: 0xe2e8f0, wheelColor: 0x252a33,
        roofColor: null, caliperColor: 0xfacc15,
        powerHp: 207, torqueNm: 500, weightKg: 2227,
        zeroTo100: 9.8, topSpeedKmh: 180,
        dimensionsMm: { length: 5370, width: 1918, height: 1884, wheelbase: 3270 },
        tyreWidthMm: 255, cog: 'high',
        traits: ['long_wheelbase_stability', 'high_torque_climb', 'leaf_spring_rear_bounce', 'offroad_grip'],
        fuelL100: 8.0, tankL: 80, turboLag: 0.24, isTurbo: true, isHybrid: false,
        suspTravel: 0.29, suspStiff: 45, suspDamp: 9.4,
        dirtMult: 0.91, gravelMult: 0.93, riverMult: 0.79, potholeResist: 0.94, maxHealth: 120,
        uiRoad: 79, uiOffroad: 97, uiFuel: 58
    },

    // --- MALAYSIAN SUVs (3) ---
    {
        id: 'x50', name: 'PROTON X50', badge: 'TURBO SUV', cat: 'suv', archetype: 'suv',
        colorName: 'Passion Red', colorHex: '#e11d24',
        plate: 'W X50 G', drivetrain: 'FWD', transmission: '7DCT', gearCount: 7,
        engineLabel: '1.5L TGDi Turbo (7DCT)', suspLabel: 'MacPherson / Torsion Beam',
        desc: 'Vivid Passion Red + black roof! Blistering 7.6s sprint, fast 7DCT shifts & 195 km/h top speed.',
        bodyColor: 0xe11d24, accentColor: 0x14171d, trimColor: 0xf43f5e, wheelColor: 0x262d38,
        roofColor: 0x14171d, caliperColor: 0xef4444,
        powerHp: 178, torqueNm: 290, weightKg: 1351,
        zeroTo100: 7.6, topSpeedKmh: 195,
        dimensionsMm: { length: 4380, width: 1795, height: 1609, wheelbase: 2600 },
        tyreWidthMm: 215, cog: 'medium',
        traits: ['fast_dct_shifts', 'strong_power_to_weight', 'moderate_body_roll', 'front_wheel_slip_on_launch'],
        fuelL100: 6.4, tankL: 45, turboLag: 0.34, isTurbo: true, isHybrid: false,
        suspTravel: 0.17, suspStiff: 68, suspDamp: 7.4,
        dirtMult: 0.76, gravelMult: 0.80, riverMult: 0.62, potholeResist: 0.66, maxHealth: 100,
        uiRoad: 98, uiOffroad: 68, uiFuel: 72
    },
    {
        id: 'x70', name: 'PROTON X70', badge: 'EXEC SUV', cat: 'suv', archetype: 'suv',
        colorName: 'Armour Silver', colorHex: '#cbd5e1',
        plate: 'W X70 P', drivetrain: 'FWD', transmission: '7DCT', gearCount: 7,
        engineLabel: '1.5L TGDi Turbo (7DCT)', suspLabel: 'MacPherson / Multi-Link Ind.',
        desc: 'Armour Silver executive SUV! High-speed 190 km/h stability & compliant multi-link rear grip.',
        bodyColor: 0xcbd5e1, accentColor: 0x161a21, trimColor: 0xf1f5f9, wheelColor: 0x94a3b8,
        roofColor: null, caliperColor: 0x38bdf8,
        powerHp: 178, torqueNm: 290, weightKg: 1575,
        zeroTo100: 8.9, topSpeedKmh: 190,
        dimensionsMm: { length: 4532, width: 1831, height: 1694, wheelbase: 2670 },
        tyreWidthMm: 225, cog: 'medium_high',
        traits: ['high_speed_stability', 'multilink_rear_grip', 'noticeable_corner_roll'],
        fuelL100: 7.4, tankL: 60, turboLag: 0.38, isTurbo: true, isHybrid: false,
        suspTravel: 0.21, suspStiff: 54, suspDamp: 8.6,
        dirtMult: 0.80, gravelMult: 0.84, riverMult: 0.68, potholeResist: 0.76, maxHealth: 105,
        uiRoad: 92, uiOffroad: 78, uiFuel: 64
    },
    {
        id: 'ativa', name: 'PERODUA ATIVA 1.0 TURBO AV', badge: 'TURBO SUV', cat: 'suv', archetype: 'suv',
        colorName: 'Pearl White 2-Tone', colorHex: '#f1f5f9',
        plate: 'V ATV 10', drivetrain: 'FWD', transmission: 'D-CVT', gearCount: 7,
        engineLabel: '1.0L Turbo 3-Cyl (D-CVT)', suspLabel: 'DNGA Tall Strut / Torsion',
        desc: 'Crisp Pearl White + gloss black roof! Early turbo midrange punch, 200mm clearance & 205mm tyres.',
        bodyColor: 0xf1f5f9, accentColor: 0x15181e, trimColor: 0xe2e8f0, wheelColor: 0x2c3340,
        roofColor: 0x13161c, caliperColor: 0xef4444,
        powerHp: 98, torqueNm: 140, weightKg: 1035,
        zeroTo100: 11.5, topSpeedKmh: 165,
        dimensionsMm: { length: 4065, width: 1710, height: 1635, wheelbase: 2525 },
        tyreWidthMm: 205, cog: 'medium',
        traits: ['early_turbo_midrange_punch', 'wider_tyre_patch', 'higher_ride_height_roll'],
        fuelL100: 5.3, tankL: 36, turboLag: 0.25, isTurbo: true, isHybrid: false,
        suspTravel: 0.19, suspStiff: 60, suspDamp: 7.8,
        dirtMult: 0.78, gravelMult: 0.82, riverMult: 0.64, potholeResist: 0.72, maxHealth: 98,
        uiRoad: 76, uiOffroad: 74, uiFuel: 86
    },

    // --- MALAYSIAN HATCHBACKS & SEDANS (3) ---
    {
        id: 'myvi', name: 'PERODUA MYVI 1.5 AV', badge: 'KING OF ROAD', cat: 'car', archetype: 'hatchback',
        colorName: 'Mystical Purple', colorHex: '#7e22ce',
        plate: 'B MYV 15', drivetrain: 'FWD', transmission: 'D-CVT', gearCount: 7,
        engineLabel: '1.5L Dual VVT-i NA (D-CVT)', suspLabel: 'Sport MacPherson / Torsion',
        desc: 'Iconic Mystical Purple King of the Road! Agile turn-in, light braking & high-rpm NA punch.',
        bodyColor: 0x7e22ce, accentColor: 0x14171d, trimColor: 0xe2e8f0, wheelColor: 0x333a47,
        roofColor: null, caliperColor: 0xe879f9,
        powerHp: 102, torqueNm: 137, weightKg: 1025,
        zeroTo100: 11.2, topSpeedKmh: 170,
        dimensionsMm: { length: 3895, width: 1735, height: 1515, wheelbase: 2500 },
        tyreWidthMm: 185, cog: 'low',
        traits: ['agile_turn_in', 'lightweight_braking', 'high_rpm_na_powerband'],
        fuelL100: 5.6, tankL: 36, turboLag: 0.06, isTurbo: false, isHybrid: false,
        suspTravel: 0.12, suspStiff: 76, suspDamp: 6.8,
        dirtMult: 0.65, gravelMult: 0.70, riverMult: 0.46, potholeResist: 0.36, maxHealth: 90,
        uiRoad: 82, uiOffroad: 42, uiFuel: 84
    },
    {
        id: 'axia', name: 'PERODUA AXIA 1.0 AV', badge: 'ECO CHAMP', cat: 'car', archetype: 'hatchback',
        colorName: 'Coral Turquoise', colorHex: '#06b6d4',
        plate: 'V AXI 10', drivetrain: 'FWD', transmission: 'D-CVT', gearCount: 7,
        engineLabel: '1.0L 3-Cyl VVT-i NA (D-CVT)', suspLabel: 'DNGA Compact Strut / Torsion',
        desc: 'Vivid Coral Turquoise 890 kg eco champ! Tightest turning circle & 3.95 L/100km sipping.',
        bodyColor: 0x06b6d4, accentColor: 0x14171d, trimColor: 0xe0f2fe, wheelColor: 0xcbd5e1,
        roofColor: null, caliperColor: 0x22d3ee,
        powerHp: 67, torqueNm: 91, weightKg: 890,
        zeroTo100: 14.5, topSpeedKmh: 150,
        dimensionsMm: { length: 3760, width: 1665, height: 1505, wheelbase: 2525 },
        tyreWidthMm: 175, cog: 'low',
        traits: ['ultra_light_momentum', 'tight_turning_circle', 'narrow_tyre_grip_limit', 'slow_straight_acceleration'],
        fuelL100: 3.95, tankL: 36, turboLag: 0.05, isTurbo: false, isHybrid: false,
        suspTravel: 0.11, suspStiff: 72, suspDamp: 6.4,
        dirtMult: 0.62, gravelMult: 0.66, riverMult: 0.42, potholeResist: 0.30, maxHealth: 85,
        uiRoad: 64, uiOffroad: 36, uiFuel: 99
    },
    {
        id: 'saga', name: 'PROTON SAGA 1.5 PREMIUM', badge: 'SEDAN', cat: 'car', archetype: 'sedan',
        colorName: 'Borneo Emerald', colorHex: '#059669',
        plate: 'W SAG 15', drivetrain: 'FWD', transmission: 'CVT', gearCount: 6,
        engineLabel: '1.5L i-GT NA (CVT)', suspLabel: 'Lotus-Tuned Strut / Torsion',
        desc: 'Vivid Borneo Emerald sedan with Ethereal Bow! Sharp chassis balance, low drag & 175 km/h.',
        bodyColor: 0x059669, accentColor: 0x161a21, trimColor: 0xe2e8f0, wheelColor: 0x9ca3af,
        roofColor: null, caliperColor: 0x34d399,
        powerHp: 118, torqueNm: 150, weightKg: 1085,
        zeroTo100: 10.8, topSpeedKmh: 175,
        dimensionsMm: { length: 4390, width: 1690, height: 1525, wheelbase: 2465 },
        tyreWidthMm: 185, cog: 'low',
        traits: ['sharp_chassis_balance', 'low_aero_drag', 'predictable_fwd_understeer'],
        fuelL100: 4.9, tankL: 40, turboLag: 0.07, isTurbo: false, isHybrid: false,
        suspTravel: 0.14, suspStiff: 62, suspDamp: 7.8,
        dirtMult: 0.66, gravelMult: 0.70, riverMult: 0.47, potholeResist: 0.40, maxHealth: 95,
        uiRoad: 85, uiOffroad: 42, uiFuel: 90
    }
];

