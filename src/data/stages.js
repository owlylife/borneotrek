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
    [   0,  4.0, -220], // [0] Start / Finish Straight (smooth C1 seam t = 0/1)
    [   0,  4.5,   20], // [1] Tamparuli Valley Straight
    [  70,  6.5,  235], // [2] Foothill Sweep
    [ 250,  2.2,  355], // [3] Stream Approach
    [ 445,  2.0,  320], // [4] Kundasang Shallow Stream Crossing
    [ 625,  4.0,  230], // [5] Stream Exit
    [ 765, 22.0,  350], // [6] Switchback Climb #1 Entry
    [ 955, 40.0,  230], // [7] Switchback Hairpin #1
    [ 815, 56.0,   15], // [8] Switchback Hairpin #2
    [1020, 70.0, -140], // [9] Switchback Hairpin #3
    [ 870, 79.5, -335], // [10] Kundasang Highland Crest (79.5m)
    [1055, 80.5, -525], // [11] Kinabalu Ridge Summit (80.5m)
    [ 875, 68.0, -715], // [12] Ridge Hairpin West
    [ 660, 52.0, -595], // [13] Mesilau Descent Curve
    [ 470, 38.0, -765], // [14] Switchback Descent #1
    [ 255, 24.0, -655], // [15] Switchback Descent #2
    [  45, 14.0, -805], // [16] Terrace Sweep
    [-180,  8.0, -700], // [17] Valley Return Bend
    [-230,  5.5, -510], // [18] Fast Return Chicane
    [ -95,  4.6, -490], // [19] Final Corner
    [   0,  4.1, -410]  // [20] Final Straight into Start/Finish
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
        badge: '4.8 KM HILLCLIMB',
        description: 'Tight Kinabalu switchbacks climbing 80 m above sea level with 1 shallow highland stream.',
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
    }
];

export const WEATHER_PRESETS = [
    {
        id: 'dusk',
        name: 'BORNEO GOLDEN DUSK',
        shortName: 'DUSK',
        gripMult: 1.0,
        fogColor: 0x211638,
        fogDensity: 0.00225,
        skyTop: '#070a24',
        skyMid: '#581c57',
        skyHorizon: '#f97316',
        skyBottom: '#0f172a',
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
        skyTop: '#1e3a5f',
        skyMid: '#64748b',
        skyHorizon: '#fde68a',
        skyBottom: '#334155',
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
        skyTop: '#0b1120',
        skyMid: '#1e293b',
        skyHorizon: '#475569',
        skyBottom: '#0f172a',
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
