/* =====================================================================
   BORNEOTREK v4.0 TRIAL — NANO BANANA VEHICLE ASSET MANIFEST & RENDERER
   ===================================================================== */

export const ASSET_CAR_ANGLES = Object.freeze(['rear', 'rear34', 'side', 'front34']);

export const ASSET_CAR_IDS = Object.freeze([
    'toyota_hilux_rogue',
    'isuzu_dmax_xterrain',
    'mitsubishi_triton_athlete',
    'byd_shark_6',
    'ford_ranger_wildtrak',
    'ford_ranger_raptor_v6',
    'byd_shark_6_performance',
    'toyota_hilux_gr_sport',
    'suzuki_jimny_5door',
    'gwm_tank_300_hev',
    'proton_x50',
    'proton_x70',
    'omoda_c9_phev',
    'byd_sealion_7_perf',
    'perodua_ativa_turbo',
    'perodua_myvi_av',
    'perodua_axia_av',
    'perodua_traz',
    'proton_saga_premium',
    'proton_s70_rs',
    'honda_civic_rs',
    'proton_x30_ihev'
]);

export const V4_CAR_WEATHER_TINTS = Object.freeze({
    dusk: Object.freeze({ hex: 0xf4d6be, showcaseHex: 0xfae6d8 }),
    morning_mist: Object.freeze({ hex: 0xe2ecf5, showcaseHex: 0xedf4fa }),
    tropical_rain: Object.freeze({ hex: 0xa6bad0, showcaseHex: 0xc8d8e8 })
});

const V4_CAR_PRELOAD_CACHE = new Set();

function v4CarEscapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\x22/g, '&quot;')
        .replace(/\x27/g, '&#39;');
}

export function ASSET_CAR_getBasePath() {
    if (typeof window !== 'undefined' && typeof window.BORNEOTREK_ASSET_BASE === 'string' && window.BORNEOTREK_ASSET_BASE.trim()) {
        return window.BORNEOTREK_ASSET_BASE.trim().replace(/\/+$/, '');
    }
    return './assets/cars';
}

export function ASSET_CAR_resolveUrl(carId, angle = 'side') {
    const safeId = ASSET_CAR_IDS.includes(carId) ? carId : ASSET_CAR_IDS[0];
    const safeAngle = ASSET_CAR_ANGLES.includes(angle) ? angle : 'side';
    return `${ASSET_CAR_getBasePath()}/${safeId}/${safeAngle}.png`;
}

export function ASSET_CAR_getShadowUrl() {
    return `${ASSET_CAR_getBasePath()}/_shadow.png`;
}

export function V4_CAR_getWeatherTintHex(weatherId, isShowcase = false) {
    const entry = V4_CAR_WEATHER_TINTS[weatherId] || V4_CAR_WEATHER_TINTS.dusk;
    return isShowcase ? entry.showcaseHex : entry.hex;
}

export function V4_CAR_renderCardImgHtml(vehicle, angle = 'side', extraClass = 'v4-car-thumb') {
    const v = vehicle && typeof vehicle === 'object' ? vehicle : { id: ASSET_CAR_IDS[0], name: 'BorneoTrek Vehicle' };
    const carId = v.id || ASSET_CAR_IDS[0];
    const url = ASSET_CAR_resolveUrl(carId, angle);
    const alt = v4CarEscapeHtml(v.shortName || v.name || carId);
    const cls = v4CarEscapeHtml(extraClass || 'v4-car-thumb');
    return `<img src="${url}" alt="${alt}" class="${cls}" loading="eager" decoding="async" draggable="false" />`;
}

export function V4_CAR_preloadRosterAssets(catalog) {
    if (typeof Image === 'undefined' || !Array.isArray(catalog)) return;
    const anglesToPreload = ['side', 'front34'];
    for (let i = 0; i < catalog.length; i++) {
        const spec = catalog[i];
        if (!spec || !spec.id) continue;
        for (let a = 0; a < anglesToPreload.length; a++) {
            const url = ASSET_CAR_resolveUrl(spec.id, anglesToPreload[a]);
            if (V4_CAR_PRELOAD_CACHE.has(url)) continue;
            V4_CAR_PRELOAD_CACHE.add(url);
            const img = new Image();
            img.decoding = 'async';
            img.src = url;
        }
    }
}
