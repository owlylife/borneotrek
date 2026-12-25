import { SURFACE_ZONES } from './catalog.js';

/* =====================================================================
   SABAH RALLY STAGES & WEATHER PRESETS
   ===================================================================== */

const STAGE_CLASSIC_CONTROL_PTS = [
    [   0,  4.0, -220], // [0] Start / Finish Straight (smooth C1 seam t = 0/1)
    [   0,  4.5,   20], // [1] Fast Coastal Straight
    [  70,  7.5,  245], // [2] KK Coastal Sweep
    [ 250, 12.0,  385], // [3] Sabah Red Dirt Entry
    [ 445, 16.0,  300], // [4] Technical S-Chicane Left
    [ 640,  4.0,  395], // [5] S-Chicane Right -> Kiulu River Approach
    [ 855,  2.0,  360], // [6] Kiulu River Ford (u = 0.21-0.27)
    [ 980,  2.0,  170], // [7] Kiulu River Exit
    [1050, 22.0,  -40], // [8] Crocker Scree Gravel Climb (+15%)
    [1180, 48.0, -170], // [9] Crocker Summit Crest (48m)
    [1390, 45.0,  -85], // [10] Tamparuli Switchback Hairpin #1
    [1520, 42.0, -295], // [11] Tamparuli Switchback Hairpin #2
    [1340, 34.0, -470], // [12] Switchback Exit -> Rainforest Clay
    [1190, 14.0, -640], // [13] Rainforest Clay Flowing Descent
    [1010,  2.5, -770], // [14] Kundasang Rapids Approach
    [ 790,  2.0, -830], // [15] Kundasang Rapids Ford (u = 0.57-0.63)
    [ 565,  2.5, -885], // [16] Kundasang Exit
    [ 360, 26.0, -960], // [17] Kinabalu Highlands Climb
    [ 130, 50.0, -940], // [18] Kinabalu Highlands Summit Peak (50m)
    [ -90, 22.0, -880], // [19] Ranau Laterite Trail Flowing Descent
    [-270,  3.2, -790], // [20] Ranau Valley Approach
    [-380,  2.0, -630], // [21] Deep River Crossing (u = 0.82-0.87)
    [-365,  2.0, -475], // [22] Deep River Exit
    [-250,  6.0, -455], // [23] Valley Gravel Sweep
    [ -95,  5.2, -490], // [24] Pothole Highway Curve
    [   0,  4.1, -410]  // [25] Final Straight into Start/Finish
];

const STAGE_KUNDASANG_CONTROL_PTS = [
    [   0,   4.0, -220], // [0] Start / Finish Straight (smooth C1 seam t = 0/1)
    [   0,   4.6,   20], // [1] Tamparuli Valley Straight
    [  70,   7.2,  235], // [2] Foothill Sweep
    [ 250,   2.4,  355], // [3] Stream Approach
    [ 445,   2.0,  320], // [4] Kundasang Shallow Stream Crossing
    [ 625,   5.5,  230], // [5] Stream Exit -> Highland Base
    [ 765,  38.0,  350], // [6] Switchback Climb #1 (~17.5% grade)
    [ 955,  76.0,  230], // [7] Switchback Hairpin #1 (~16.8% grade)
    [ 815, 116.0,   15], // [8] Switchback Hairpin #2 (~15.6% grade)
    [1020, 152.0, -140], // [9] Switchback Hairpin #3 (~14.0% grade)
    [ 870, 173.5, -335], // [10] Kundasang Highland Crest (173.5m)
    [1055, 180.0, -525], // [11] Kinabalu Ridge Summit (180.0m)
    [ 875, 158.0, -715], // [12] Ridge Hairpin West (smooth summit roll-off)
    [ 660, 118.0, -595], // [13] Mesilau Steep Descent (~-16.2% grade)
    [ 470,  78.0, -765], // [14] Switchback Descent #1 (~-15.7% grade)
    [ 255,  42.0, -655], // [15] Switchback Descent #2 (~-14.9% grade)
    [  45,  18.5, -805], // [16] Terrace Sweep (~-9.1% ease-out)
    [-180,   8.8, -700], // [17] Valley Return Bend
    [-230,   5.6, -510], // [18] Fast Return Chicane
    [ -95,   4.6, -490], // [19] Final Corner
    [   0,   4.1, -410]  // [20] Final Straight into Start/Finish
];

const STAGE_KUNDASANG_ZONES = [
    { start: 0.00, end: 0.08, type: 'asphalt', label: 'TAMPARULI FOOTHILLS',    color: '#94a3b8', dot: '#fbbf24', mudFactor: 0.00 },
    { start: 0.08, end: 0.14, type: 'gravel',  label: 'MESILAU GRAVEL LINK',    color: '#a8a29e', dot: '#d6d3d1', mudFactor: 0.08 },
    { start: 0.14, end: 0.19, type: 'river',   label: 'KUNDASANG STREAM',       color: '#06b6d4', dot: '#22d3ee', mudFactor: 0.45 },
    { start: 0.19, end: 0.30, type: 'asphalt', label: 'SWITCHBACK CLIMB I',     color: '#64748b', dot: '#facc15', mudFactor: 0.00 },
    { start: 0.30, end: 0.42, type: 'gravel',  label: 'CROCKER HIGHLAND SCREE', color: '#9ca3af', dot: '#e5e7eb', mudFactor: 0.10 },
    { start: 0.42, end: 0.56, type: 'asphalt', label: 'KINABALU RIDGE TARMAC',  color: '#64748b', dot: '#facc15', mudFactor: 0.00 },
    { start: 0.56, end: 0.68, type: 'gravel',  label: 'MESILAU RIDGE GRAVEL',   color: '#a8a29e', dot: '#d6d3d1', mudFactor: 0.08 },
    { start: 0.68, end: 0.78, type: 'dirt',    label: 'TERRACE CLAY BEND',      color: '#b45309', dot: '#f97316', mudFactor: 0.28 },
    { start: 0.78, end: 0.90, type: 'gravel',  label: 'VALLEY HAIRPIN GRAVEL',  color: '#9ca3af', dot: '#e5e7eb', mudFactor: 0.08 },
    { start: 0.90, end: 1.00, type: 'asphalt', label: 'KUNDASANG FINISH',       color: '#94a3b8', dot: '#fbbf24', mudFactor: 0.00 }
];

const STAGE_TONGOD_CONTROL_PTS = [
    [   0,  4.0, -220], // [0] Start / Finish Straight (smooth C1 seam t = 0/1)
    [   0,  4.2,   20], // [1] Timber Depot Straight
    [ 105,  5.0,  235], // [2] Red Laterite Entry
    [ 310,  2.0,  325], // [3] Ford 1 Approach
    [ 505,  2.0,  265], // [4] Kinabatangan Ford 1 (u = 0.135-0.185)
    [ 695, 10.5,  390], // [5] Logging Clay Climb
    [ 945, 19.0,  305], // [6] Deep Clay Bend
    [1105,  6.0,  115], // [7] Mud Hollow Approach
    [1070,  2.0, -100], // [8] Milian Ford 2 (u = 0.355-0.405)
    [1120,  2.0, -295], // [9] Ford 2 Exit
    [1295, 15.0, -475], // [10] Interior Ridge
    [1180, 24.0, -695], // [11] Timber Crest (24m)
    [ 930, 11.5, -765], // [12] Swamp Sinkhole Descent
    [ 720,  2.0, -640], // [13] Pinangah Ford 3 (u = 0.590-0.640)
    [ 520,  2.0, -765], // [14] Ford 3 Exit
    [ 335, 14.0, -935], // [15] Laterite Scree S-Bend
    [ 105, 17.0, -860], // [16] Jungle Clearing
    [-135,  6.0, -935], // [17] Quagmire Approach
    [-320,  2.0, -790], // [18] Lower Kuamut Ford 4 (u = 0.825-0.875)
    [-385,  2.0, -585], // [19] Ford 4 Exit
    [-245,  5.5, -470], // [20] Muddy Return
    [ -95,  4.8, -495], // [21] Final Sweeper
    [   0,  4.1, -410]  // [22] Final Straight into Start/Finish
];

const STAGE_TONGOD_ZONES = [
    { start: 0.000, end: 0.060, type: 'asphalt', label: 'TONGOD TIMBER DEPOT',   color: '#94a3b8', dot: '#fbbf24', mudFactor: 0.00 },
    { start: 0.060, end: 0.135, type: 'dirt',    label: 'RED LATERITE TRACK',    color: '#b45309', dot: '#f97316', mudFactor: 0.52 },
    { start: 0.135, end: 0.185, type: 'river',   label: 'KINABATANGAN FORD 1',   color: '#06b6d4', dot: '#22d3ee', mudFactor: 0.65 },
    { start: 0.185, end: 0.280, type: 'dirt',    label: 'DEEP LOGGING CLAY',     color: '#9a3412', dot: '#fb923c', mudFactor: 0.92 },
    { start: 0.280, end: 0.355, type: 'gravel',  label: 'TIMBER HAUL GRAVEL',    color: '#a8a29e', dot: '#d6d3d1', mudFactor: 0.18 },
    { start: 0.355, end: 0.405, type: 'river',   label: 'MILIAN RIVER FORD 2',   color: '#0284c7', dot: '#38bdf8', mudFactor: 0.65 },
    { start: 0.405, end: 0.515, type: 'dirt',    label: 'RED MUD RUT CLIMB',     color: '#9a3412', dot: '#fb923c', mudFactor: 0.88 },
    { start: 0.515, end: 0.590, type: 'dirt',    label: 'SWAMP CLAY SINKHOLE',   color: '#7c2d12', dot: '#f97316', mudFactor: 0.94 },
    { start: 0.590, end: 0.640, type: 'river',   label: 'PINANGAH RIVER FORD 3', color: '#0284c7', dot: '#38bdf8', mudFactor: 0.65 },
    { start: 0.640, end: 0.740, type: 'gravel',  label: 'LATERITE SCREE TRAIL',  color: '#9ca3af', dot: '#e5e7eb', mudFactor: 0.22 },
    { start: 0.740, end: 0.825, type: 'dirt',    label: 'TONGOD DEEP QUAGMIRE',  color: '#9a3412', dot: '#fb923c', mudFactor: 0.90 },
    { start: 0.825, end: 0.875, type: 'river',   label: 'LOWER KUAMUT FORD 4',   color: '#0284c7', dot: '#38bdf8', mudFactor: 0.65 },
    { start: 0.875, end: 0.940, type: 'dirt',    label: 'OUTPOST LATERITE RUN',  color: '#b45309', dot: '#f97316', mudFactor: 0.48 },
    { start: 0.940, end: 1.000, type: 'asphalt', label: 'TONGOD FINISH STRIP',   color: '#94a3b8', dot: '#fbbf24', mudFactor: 0.00 }
];

function stageCloneZones(zones) {
    return zones.map(z => ({ ...z }));
}

export const SABAH_STAGES = [
    {
        id: 'borneo_classic',
        name: 'BORNEO CLASSIC LOOP',
        shortName: 'CLASSIC',
        badge: '5.5 KM ALL-SURFACE',
        description: 'Kota Kinabalu coastal tarmac, Crocker scree gravel, Tamparuli hairpins & 3 river fords.',
        riverLevelY: 0.8,
        potholeDensity: 1.0,
        rockDensity: 1.0,
        mudDragScale: 1.0,
        controlPts: STAGE_CLASSIC_CONTROL_PTS.map(p => [...p]),
        surfaceZones: stageCloneZones(SURFACE_ZONES)
    },
    {
        id: 'kundasang_hillclimb',
        name: 'KUNDASANG HIGHLAND CLIMB',
        shortName: 'KUNDASANG',
        badge: '4.8 KM · 180M CLIMB',
        description: 'Steep Kinabalu highland switchbacks climbing 180 m above the valley with 18% gradients & 1 mountain stream.',
        riverLevelY: 1.5,
        potholeDensity: 0.25,
        rockDensity: 1.05,
        mudDragScale: 1.0,
        controlPts: STAGE_KUNDASANG_CONTROL_PTS.map(p => [...p]),
        surfaceZones: stageCloneZones(STAGE_KUNDASANG_ZONES)
    },
    {
        id: 'tongod_mud_trail',
        name: 'TONGOD TIMBER MUD TRAIL',
        shortName: 'TONGOD MUD',
        badge: '5.2 KM 4X4 MUD',
        description: 'Interior Sabah red laterite, deep clay ruts, dense boulders & 4 wide river crossings.',
        riverLevelY: 0.8,
        potholeDensity: 0.4,
        rockDensity: 1.35,
        mudDragScale: 1.25,
        controlPts: STAGE_TONGOD_CONTROL_PTS.map(p => [...p]),
        surfaceZones: stageCloneZones(STAGE_TONGOD_ZONES)
    },
    {
        id: 'offroad_forest',
        name: 'BORNEO OFF-ROAD TRAIL',
        shortName: 'OFF ROAD',
        badge: '5.0 KM FOREST TRAIL',
        description: 'Dense Sabah rainforest corridor with dynamic trail widths, boulders & super-rough gravel.',
        riverLevelY: 1.0,
        potholeDensity: 0.0,
        treeDensity: 2.35,
        rockDensity: 2.15,
        mudDragScale: 1.15,
        isForestBiome: true,
        dynamicWidth: true,
        widthKnots: [
            [0.00, 12.2],
            [0.09, 14.8],
            [0.19, 8.6],
            [0.31, 15.4],
            [0.44, 13.6],
            [0.57, 8.4],
            [0.71, 15.6],
            [0.84, 8.8],
            [0.93, 12.6],
            [1.00, 12.2]
        ],
        controlPts: [
            [0, 0, 0],
            [26, 2.5, 290],
            [150, 11, 560],
            [370, 22, 680],
            [600, 31, 540],
            [760, 38, 300],
            [840, 29, 10],
            [790, 16, -290],
            [620, 6, -540],
            [360, 2, -660],
            [120, 14, -560],
            [-95, 24, -410],
            [-160, 11, -180],
            [-68, 2, -55]
        ],
        surfaceZones: [
            { start: 0.000, end: 0.095, type: 'dirt',         label: 'FOREST TRAILHEAD',     color: '#9a3412', dot: '#fb923c', mudFactor: 0.36 },
            { start: 0.095, end: 0.255, type: 'rough_gravel', label: 'SUPER-ROUGH GRAVEL',   color: '#92400e', dot: '#d97706', mudFactor: 0.22 },
            { start: 0.255, end: 0.390, type: 'dirt',         label: 'CANOPY LATERITE CUT',  color: '#9a3412', dot: '#fb923c', mudFactor: 0.44 },
            { start: 0.390, end: 0.460, type: 'river',        label: 'FOREST STREAM FORD',   color: '#0284c7', dot: '#38bdf8', mudFactor: 0.62 },
            { start: 0.460, end: 0.640, type: 'rough_gravel', label: 'BOULDER SHALE CLIMB',  color: '#92400e', dot: '#d97706', mudFactor: 0.25 },
            { start: 0.640, end: 0.760, type: 'gravel',       label: 'TIMBER RIDGE GRAVEL',  color: '#9ca3af', dot: '#e5e7eb', mudFactor: 0.16 },
            { start: 0.760, end: 0.905, type: 'rough_gravel', label: 'DEEP CRUSHED SHALE',   color: '#92400e', dot: '#d97706', mudFactor: 0.24 },
            { start: 0.905, end: 1.000, type: 'dirt',         label: 'FOREST FINISH STRAIGHT', color: '#9a3412', dot: '#fb923c', mudFactor: 0.30 }
        ]
    }
];

export const WEATHER_PRESETS = [
    {
        id: 'dusk',
        name: 'BORNEO GOLDEN DUSK',
        shortName: 'DUSK',
        gripMult: 1.0,
        fogColor: 0x2a1b3d,
        fogDensity: 0.00225,
        skyTop: '#0b1336',
        skyMid: '#4c1d57',
        skyHorizon: '#f97316',
        skyBottom: '#2a1b3d',
        hemiSky: 0xa78bfa,
        hemiGround: 0x166534,
        hemiIntensity: 0.95,
        sunColor: 0xffa45b,
        sunIntensity: 1.95,
        fillColor: 0x818cf8,
        fillIntensity: 0.58,
        rainEnabled: false
    },
    {
        id: 'morning_mist',
        name: 'KINABALU MORNING MIST',
        shortName: 'MIST',
        gripMult: 0.94,
        fogColor: 0x7c93a6,
        fogDensity: 0.0038,
        skyTop: '#23456b',
        skyMid: '#64839f',
        skyHorizon: '#e2e8f0',
        skyBottom: '#7c93a6',
        hemiSky: 0xcbd5e1,
        hemiGround: 0x1e3a2f,
        hemiIntensity: 1.05,
        sunColor: 0xffe4b5,
        sunIntensity: 1.55,
        fillColor: 0x93c5fd,
        fillIntensity: 0.72,
        rainEnabled: false
    },
    {
        id: 'tropical_rain',
        name: 'SABAH TROPICAL MONSOON',
        shortName: 'RAIN',
        gripMult: 0.80,
        fogColor: 0x1e293b,
        fogDensity: 0.0032,
        skyTop: '#0d1526',
        skyMid: '#223044',
        skyHorizon: '#475569',
        skyBottom: '#1e293b',
        hemiSky: 0x64748b,
        hemiGround: 0x14261c,
        hemiIntensity: 0.78,
        sunColor: 0x94a3b8,
        sunIntensity: 0.95,
        fillColor: 0x475569,
        fillIntensity: 0.55,
        rainEnabled: true
    }
];

export function getStageById(id) {
    return SABAH_STAGES.find(stage => stage.id === id) || SABAH_STAGES[0];
}

export function getWeatherById(id) {
    return WEATHER_PRESETS.find(weather => weather.id === id) || WEATHER_PRESETS[0];
}
