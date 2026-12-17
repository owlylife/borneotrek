import { SABAH_STAGES, WEATHER_PRESETS } from '../data/stages.js';
import { GATE_PACKS } from '../data/gatePacks.js';
import { CHANGELOG_RELEASES } from '../data/changelog.js';

export const ICONS = {
    ute: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15h2m16 0h2v-4l-4-1-3-4H8L6 10H2v5"/><path d="M9 15h6"/><circle cx="6.5" cy="16.5" r="2.2"/><circle cx="17.5" cy="16.5" r="2.2"/></svg>`,
    suv: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15h2m16 0h2v-3.5l-3-1.5-2.5-4h-9L5 10l-3 1.5V15"/><path d="M9 15h6"/><circle cx="6.5" cy="16.5" r="2.2"/><circle cx="17.5" cy="16.5" r="2.2"/></svg>`,
    car: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15.5h2m16 0h2v-2.5l-3.5-1.2-3-3.3H9l-3 3.3-4 1.2v2.5"/><path d="M9 15.5h6"/><circle cx="6.5" cy="16.5" r="2"/><circle cx="17.5" cy="16.5" r="2"/></svg>`,
    speed: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 13l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/><circle cx="12" cy="13" r="1.5"/></svg>`,
    stopwatch: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5"/><path d="M9.5 2h5"/><path d="M12 2v3"/></svg>`,
    road: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19L8 5"/><path d="M20 19L16 5"/><path d="M12 7v2"/><path d="M12 12v2"/><path d="M12 17v2"/></svg>`,
    offroad: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l6-11 4.5 7 3-4.5L21 19H3z"/></svg>`,
    power: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 12 14 11 22 20 10 12 10 13 2"/></svg>`,
    flag: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V4"/><path d="M4 4h14l-2.5 4.5L18 13H4"/></svg>`,
    pedal: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
    soundOn: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/></svg>`,
    soundOff: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
    cam: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
    pause: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
    shield: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    fuel: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 22V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M15 10h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V9l-3-3"/><path d="M7 10h4"/><path d="M2 22h14"/></svg>`,
    nitro: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c2 4 6 6.5 6 11a6 6 0 1 1-12 0c0-2.2 1-4.2 2.5-5.8.2 1.8 1.3 2.8 2.5 2.8-.6-2.5-.2-5.4 1-8z"/></svg>`,
    math: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 4H6l6 8-6 8h12"/></svg>`,
    chevLeft: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    chevRight: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
    chevDown: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    trophy: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
    close: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    refresh: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
    trash: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    tag: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    gamepad: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="3"/></svg>`,
    recover: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
    rotatePhone: `<svg class="w-16 h-16 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
    fullscreenEnter: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>`,
    fullscreenExit: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>`,
    settings: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    multiplayer: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    tv: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>`,
    copy: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    map: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
    weather: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`,
    history: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`
};

function changelogEscHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\x22/g, '&quot;')
        .replace(/\x27/g, '&#39;');
}

export function changelogRenderReleasesHtml(filterVersion = 'all') {
    const cleanFilter = String(filterVersion || 'all');
    const list = cleanFilter === 'all'
        ? CHANGELOG_RELEASES
        : CHANGELOG_RELEASES.filter(rel => rel.version === cleanFilter);

    return list.map(rel => {
        const kindClass = kind => {
            if (kind === 'Added') return 'is-added';
            if (kind === 'Improved') return 'is-improved';
            return 'is-fixed';
        };
        const isLatest = rel.version === '2.0';
        const sectionsHtml = rel.sections.map(sec => `
            <div class="cl-section flex flex-col gap-1.5">
                <div class="flex items-center gap-2">
                    <span class="cl-kind-badge ${kindClass(sec.kind)} font-mono-tech text-[9px] font-extrabold tracking-widest uppercase px-1.5 py-0.5">${changelogEscHtml(sec.kind)}</span>
                    <span class="h-px flex-1 bg-white/10"></span>
                </div>
                <ul class="cl-item-list flex flex-col gap-1.5 pl-1">
                    ${sec.items.map(item => `
                        <li class="cl-item flex items-start gap-2 text-[11px] sm:text-xs leading-relaxed text-slate-300">
                            <span class="cl-bullet mt-1.5 w-1.5 h-1.5 shrink-0" style="background:${changelogEscHtml(rel.accent || '#00e5ff')};"></span>
                            <span class="min-w-0 break-words">
                                <strong class="text-white font-bold">${changelogEscHtml(item.lead)}:</strong>
                                ${changelogEscHtml(item.text)}
                            </span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `).join('');

        return `
            <article class="cl-release-card flex flex-col gap-2.5 p-3 sm:p-4" style="border-left: 3px solid ${changelogEscHtml(rel.accent || '#00e5ff')};">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2 min-w-0">
                        <span class="font-display italic text-sm sm:text-base font-black tracking-wider uppercase" style="color:${changelogEscHtml(rel.accent || '#00e5ff')};">${changelogEscHtml(rel.tag)}</span>
                        <span class="cl-badge-pill ${isLatest ? 'is-latest' : ''} font-mono-tech text-[9px] font-extrabold tracking-widest uppercase px-1.5 py-0.5">${changelogEscHtml(rel.badge)}</span>
                    </div>
                    <span class="font-mono-tech text-[10px] font-bold text-[#8b9bb4] tracking-wider">${changelogEscHtml(rel.date)}</span>
                </div>
                <h3 class="font-display text-xs sm:text-sm font-extrabold tracking-wider text-white uppercase break-words">${changelogEscHtml(rel.title)}</h3>
                <p class="font-mono-tech text-[10px] sm:text-[11px] text-[#94a3b8] leading-relaxed break-words">${changelogEscHtml(rel.summary)}</p>
                <div class="a8-hairline-h"></div>
                <div class="flex flex-col gap-2.5">
                    ${sectionsHtml}
                </div>
            </article>
        `;
    }).join('');
}

function uiSanitizeHex(raw, fallback = '#ff4d00') {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
        return `#${Math.max(0, Math.min(0xffffff, Math.floor(raw))).toString(16).padStart(6, '0')}`;
    }
    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
    }
    return fallback;
}

export function uiHexToRgba(hex, alpha = 0.3) {
    const clean = uiSanitizeHex(hex, '#ff4d00').slice(1);
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getCarCardThumbSvg(vehicle, className = 'car-thumb-svg') {
    const v = vehicle || {};
    const bodyHex = uiSanitizeHex(v.colorHex || v.bodyColor, '#ff4d00');
    const roofHex = v.roofColor !== null && v.roofColor !== undefined
        ? uiSanitizeHex(v.roofColor, bodyHex)
        : bodyHex;
    const hasTwoTone = roofHex.toLowerCase() !== bodyHex.toLowerCase();
    const archetype = v.archetype || (v.cat === 'ute' ? 'ute' : (v.cat === 'suv' ? 'suv' : 'sedan'));
    const rimHex = v.caliperColor ? uiSanitizeHex(v.caliperColor, '#00e5ff') : '#94a3b8';

    let bodyPaths = '';
    let wheels = '';

    if (archetype === 'ute') {
        bodyPaths = `
            <path d="M9 28 L12 22 L43 22 L47 12 L72 12 L84 20 L107 22 L111 26 L110 31 L100 31 A9 9 0 0 0 82 31 L38 31 A9 9 0 0 0 20 31 L9 31 Z" fill="${bodyHex}" stroke="#0b0e14" stroke-width="1.3" stroke-linejoin="round"/>
            ${hasTwoTone ? `<path d="M46 13.2 L71.5 13.2 L81 19.5 L47.5 19.5 Z" fill="${roofHex}" stroke="#0b0e14" stroke-width="0.9"/>` : ''}
            <path d="M49 14.5 L60 14.5 L60 21 L47.5 21 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <path d="M62.5 14.5 L71 14.5 L79.5 20.5 L62.5 21 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <path d="M13 22 L43 22 L45 14.5" fill="none" stroke="#1e293b" stroke-width="1.7" stroke-linecap="round"/>
            <rect x="105" y="23.5" width="5" height="2.4" fill="#fef08a"/>
            <rect x="9.5" y="23" width="3.5" height="3" fill="#ff2e55"/>
        `;
        wheels = `
            <g><circle cx="29" cy="31.5" r="8.2" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="29" cy="31.5" r="4.3" fill="#475569"/><circle cx="29" cy="31.5" r="1.7" fill="${rimHex}"/></g>
            <g><circle cx="91" cy="31.5" r="8.2" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="91" cy="31.5" r="4.3" fill="#475569"/><circle cx="91" cy="31.5" r="1.7" fill="${rimHex}"/></g>
        `;
    } else if (archetype === 'offroad_box') {
        bodyPaths = `
            <rect x="11" y="18" width="5" height="10" rx="1" fill="#111827" stroke="#334155" stroke-width="0.9"/>
            <path d="M16 30 L17 12 L75 11.5 L83 20.5 L105 22 L108 26 L107 31 L98 31 A8.5 8.5 0 0 0 81 31 L39 31 A8.5 8.5 0 0 0 22 31 L16 31 Z" fill="${bodyHex}" stroke="#0b0e14" stroke-width="1.3" stroke-linejoin="round"/>
            ${hasTwoTone ? `<path d="M17.5 12 L74.5 11.8 L79 16 L17.5 16 Z" fill="${roofHex}"/>` : ''}
            <rect x="21" y="14.2" width="16" height="6.8" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <rect x="40" y="14.2" width="16" height="6.8" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <path d="M59 14.2 L73.5 14.2 L79.5 21 L59 21 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <rect x="103" y="23.5" width="4.5" height="2.6" fill="#fef08a"/>
            <rect x="16" y="24" width="3.5" height="2.8" fill="#ff2e55"/>
        `;
        wheels = `
            <g><circle cx="30.5" cy="31.5" r="8" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="30.5" cy="31.5" r="4.1" fill="#475569"/><circle cx="30.5" cy="31.5" r="1.6" fill="${rimHex}"/></g>
            <g><circle cx="89.5" cy="31.5" r="8" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="89.5" cy="31.5" r="4.1" fill="#475569"/><circle cx="89.5" cy="31.5" r="1.6" fill="${rimHex}"/></g>
        `;
    } else if (archetype === 'suv') {
        bodyPaths = `
            <path d="M12 29 L14 21 L23 12.5 L67 12 L84 20 L107 22.5 L110 27 L108 31.5 L99 31.5 A8 8 0 0 0 83 31.5 L38 31.5 A8 8 0 0 0 22 31.5 L12 31.5 Z" fill="${bodyHex}" stroke="#0b0e14" stroke-width="1.3" stroke-linejoin="round"/>
            ${hasTwoTone ? `<path d="M23.5 12.5 L67 12 L81 19.5 L18 19.5 Z" fill="${roofHex}" stroke="#0b0e14" stroke-width="0.8"/>` : ''}
            <path d="M21 19.5 L26 14.5 L42 14.5 L42 20.5 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <path d="M44.5 14.5 L65.5 14.5 L78.5 20.2 L44.5 20.5 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <rect x="103" y="23.8" width="5.5" height="2.2" fill="#fef08a"/>
            <rect x="12.5" y="22.5" width="4" height="2.4" fill="#ff2e55"/>
        `;
        wheels = `
            <g><circle cx="30" cy="32" r="7.4" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="30" cy="32" r="4" fill="#475569"/><circle cx="30" cy="32" r="1.5" fill="${rimHex}"/></g>
            <g><circle cx="91" cy="32" r="7.4" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="91" cy="32" r="4" fill="#475569"/><circle cx="91" cy="32" r="1.5" fill="${rimHex}"/></g>
        `;
    } else if (archetype === 'hatchback') {
        bodyPaths = `
            <path d="M16 30 L17 21 L27 13.5 L64 13 L82 21 L104 23.5 L106 28 L104 32 L95 32 A7.5 7.5 0 0 0 80 32 L40 32 A7.5 7.5 0 0 0 25 32 L16 32 Z" fill="${bodyHex}" stroke="#0b0e14" stroke-width="1.3" stroke-linejoin="round"/>
            ${hasTwoTone ? `<path d="M27.5 13.5 L64 13 L79 20.5 L22 20.5 Z" fill="${roofHex}"/>` : ''}
            <path d="M25 20.2 L30 15.2 L45 15.2 L45 21 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <path d="M47.5 15.2 L62.5 15.2 L76 20.8 L47.5 21 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <rect x="99.5" y="24.5" width="5" height="2" fill="#fef08a"/>
            <rect x="16.5" y="23" width="3.5" height="2.4" fill="#ff2e55"/>
        `;
        wheels = `
            <g><circle cx="32.5" cy="32.5" r="6.8" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="32.5" cy="32.5" r="3.6" fill="#475569"/><circle cx="32.5" cy="32.5" r="1.4" fill="${rimHex}"/></g>
            <g><circle cx="87.5" cy="32.5" r="6.8" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="87.5" cy="32.5" r="3.6" fill="#475569"/><circle cx="87.5" cy="32.5" r="1.4" fill="${rimHex}"/></g>
        `;
    } else {
        // 'sedan'
        bodyPaths = `
            <path d="M10 30 L12 22.5 L25 21.5 L39 13.5 L69 13.5 L86 21 L108 23.5 L111 27.5 L108 32 L98 32 A7.5 7.5 0 0 0 83 32 L38 32 A7.5 7.5 0 0 0 23 32 L10 32 Z" fill="${bodyHex}" stroke="#0b0e14" stroke-width="1.3" stroke-linejoin="round"/>
            ${hasTwoTone ? `<path d="M39.5 13.5 L69 13.5 L82 20.5 L29 20.5 Z" fill="${roofHex}" stroke="#0b0e14" stroke-width="0.7"/>` : ''}
            <path d="M31 20.5 L41 15.3 L54 15.3 L54 21 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <path d="M56.5 15.3 L68 15.3 L81.5 21 L56.5 21 Z" fill="#0d1520" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="0.7"/>
            <rect x="104" y="24.5" width="5.5" height="2" fill="#fef08a"/>
            <rect x="10.5" y="23.5" width="4" height="2.3" fill="#ff2e55"/>
        `;
        wheels = `
            <g><circle cx="30.5" cy="32.5" r="6.8" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="30.5" cy="32.5" r="3.6" fill="#475569"/><circle cx="30.5" cy="32.5" r="1.4" fill="${rimHex}"/></g>
            <g><circle cx="90.5" cy="32.5" r="6.8" fill="#0b0e14" stroke="#334155" stroke-width="1.2"/><circle cx="90.5" cy="32.5" r="3.6" fill="#475569"/><circle cx="90.5" cy="32.5" r="1.4" fill="${rimHex}"/></g>
        `;
    }

    return `<svg class="${className}" viewBox="0 0 120 42" aria-hidden="true">
        <ellipse cx="60" cy="38.5" rx="46" ry="2.6" fill="rgba(0,0,0,0.48)"/>
        ${bodyPaths}
        ${wheels}
    </svg>`;
}

function uiBuildRaceStageCardsHtml() {
    const list = Array.isArray(SABAH_STAGES) && SABAH_STAGES.length
        ? SABAH_STAGES
        : [
            { id: 'borneo_classic', shortName: 'CLASSIC', name: 'BORNEO CLASSIC LOOP', badge: '5.5 KM ALL-SURFACE', description: 'Kota Kinabalu coastal tarmac, Crocker scree gravel & 3 river fords.' },
            { id: 'kundasang_hillclimb', shortName: 'KUNDASANG', name: 'KUNDASANG HIGHLAND CLIMB', badge: '4.8 KM HILLCLIMB', description: 'Tight Kinabalu switchbacks climbing 80 m above sea level.' },
            { id: 'tongod_mud_trail', shortName: 'TONGOD MUD', name: 'TONGOD TIMBER MUD TRAIL', badge: '5.2 KM 4X4 MUD', description: 'Deep red laterite clay ruts, dense boulders & 4 river crossings.' }
        ];
    return list.map((s, i) => `
        <button type="button" data-stage-id="${s.id}" aria-pressed="${i === 0 ? 'true' : 'false'}" class="rs-choice-card rs-choice-stage ${i === 0 ? 'is-active' : ''} p-2.5 sm:p-3 text-left flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between gap-1.5 w-full">
                <span class="font-mono-tech text-[9px] font-extrabold text-[#ff4d00] tracking-wider uppercase">${s.badge || 'SABAH STAGE'}</span>
                <span class="rs-selected-chip font-mono-tech text-[8px] font-black px-1.5 py-0.5 uppercase">${i === 0 ? 'SELECTED' : 'SELECT'}</span>
            </div>
            <div class="font-display italic text-xs sm:text-sm font-black text-white tracking-wide uppercase leading-tight">
                ${s.name || s.shortName}
            </div>
            <p class="rs-card-desc font-mono-tech text-[9px] text-[#8b9bb4] leading-snug">
                ${s.description || ''}
            </p>
        </button>
    `).join('');
}

function uiBuildRaceWeatherCardsHtml() {
    const list = Array.isArray(WEATHER_PRESETS) && WEATHER_PRESETS.length
        ? WEATHER_PRESETS
        : [
            { id: 'dusk', shortName: 'DUSK', name: 'BORNEO GOLDEN DUSK', gripMult: 1.0, rainEnabled: false },
            { id: 'morning_mist', shortName: 'MIST', name: 'KINABALU MORNING MIST', gripMult: 0.94, rainEnabled: false },
            { id: 'tropical_rain', shortName: 'RAIN', name: 'SABAH TROPICAL MONSOON', gripMult: 0.80, rainEnabled: true }
        ];
    return list.map((w, i) => {
        const gripPct = Math.round((Number(w.gripMult) || 1.0) * 100);
        const cond = w.rainEnabled ? 'MONSOON RAIN' : (w.id === 'morning_mist' ? 'COOL MIST' : 'CLEAR DUSK');
        return `
        <button type="button" data-weather-id="${w.id}" aria-pressed="${i === 0 ? 'true' : 'false'}" class="rs-choice-card rs-choice-weather ${i === 0 ? 'is-active' : ''} p-2.5 sm:p-3 text-left flex flex-col justify-between gap-1.5">
            <div class="flex items-center justify-between gap-1.5 w-full">
                <span class="font-mono-tech text-[9px] font-extrabold text-[#00e5ff] tracking-wider uppercase">${gripPct}% GRIP · ${cond}</span>
                <span class="rs-selected-chip font-mono-tech text-[8px] font-black px-1.5 py-0.5 uppercase">${i === 0 ? 'SELECTED' : 'SELECT'}</span>
            </div>
            <div class="font-display italic text-xs sm:text-sm font-black text-white tracking-wide uppercase leading-tight">
                ${w.name || w.shortName}
            </div>
        </button>
        `;
    }).join('');
}

function uiBuildRaceLapsCardsHtml() {
    const choices = [
        { laps: 1, tag: 'SPRINT' },
        { laps: 2, tag: 'SHORT' },
        { laps: 3, tag: 'STANDARD' },
        { laps: 5, tag: 'ENDURANCE' }
    ];
    return choices.map(c => {
        const isDef = c.laps === 3;
        return `
        <button type="button" data-race-laps="${c.laps}" aria-pressed="${isDef ? 'true' : 'false'}" class="rs-choice-card rs-choice-laps ${isDef ? 'is-active' : ''} px-2.5 py-2 sm:py-2.5 text-center flex flex-col items-center justify-center gap-0.5">
            <span class="font-display italic text-sm sm:text-base font-black text-white tracking-wider leading-none">${c.laps} ${c.laps === 1 ? 'LAP' : 'LAPS'}</span>
            <span class="font-mono-tech text-[8px] sm:text-[9px] font-extrabold text-[#ffb300] tracking-widest uppercase">${c.tag}</span>
        </button>
        `;
    }).join('');
}

function uiBuildRaceGatePackCardsHtml() {
    const list = Array.isArray(GATE_PACKS) && GATE_PACKS.length
        ? GATE_PACKS
        : [
            { id: 'math_junior', shortLabel: 'MATH JR', label: 'JUNIOR MATH (ADD & SUB)', description: 'Quick 1-digit addition and positive subtraction.' },
            { id: 'math_senior', shortLabel: 'MATH SR', label: 'SENIOR MATH (× ÷ METRIC)', description: 'Times tables, clean division, and metric conversions.' },
            { id: 'english_grammar', shortLabel: 'ENGLISH', label: 'YEAR 5-6 ENGLISH GRAMMAR', description: 'Fast 3-choice tense, preposition, and agreement blanks.' },
            { id: 'science_y6', shortLabel: 'SCIENCE', label: 'YEAR 6 SCIENCE RALLY', description: 'Forces, simple machines, light, heat, and planets.' }
        ];
    return list.map((g, i) => `
        <button type="button" data-gate-pack="${g.id}" aria-pressed="${i === 0 ? 'true' : 'false'}" class="rs-choice-card rs-choice-gatepack ${i === 0 ? 'is-active' : ''} px-2.5 py-2 sm:py-2.5 text-left flex flex-col justify-between gap-1">
            <div class="flex items-center justify-between gap-1 w-full">
                <span class="font-display italic text-xs sm:text-sm font-black text-white tracking-wider uppercase leading-none">${g.shortLabel || g.label}</span>
                <span class="rs-selected-chip font-mono-tech text-[8px] font-black px-1.5 py-0.5 uppercase">${i === 0 ? 'SELECTED' : 'SELECT'}</span>
            </div>
            <span class="font-mono-tech text-[8px] sm:text-[9px] font-bold text-emerald-300 truncate uppercase">${g.label || g.shortLabel}</span>
        </button>
    `).join('');
}

function uiBuildGatePackPillsHtml() {
    const list = Array.isArray(GATE_PACKS) && GATE_PACKS.length
        ? GATE_PACKS
        : [
            { id: 'math_junior', shortLabel: 'MATH JR', label: 'Math Junior' },
            { id: 'math_senior', shortLabel: 'MATH SR', label: 'Math Senior' },
            { id: 'english_grammar', shortLabel: 'ENGLISH', label: 'English Grammar' },
            { id: 'science_y6', shortLabel: 'SCIENCE', label: 'Science Y6' }
        ];
    return list.map((g, i) => `
        <button type="button" data-gate-pack="${g.id}" title="${g.description || g.label}" class="a8-pill-btn a8-pill-cyan ${i === 0 ? 'is-active' : ''}">
            <span class="a8-unskew">${g.shortLabel || g.label}</span>
        </button>
    `).join('');
}

function uiBuildStageOptionsHtml() {
    const list = Array.isArray(SABAH_STAGES) && SABAH_STAGES.length
        ? SABAH_STAGES
        : [
            { id: 'borneo_classic', shortName: 'BORNEO LOOP', name: 'Borneo Classic' },
            { id: 'kundasang_hillclimb', shortName: 'KUNDASANG', name: 'Kundasang Hillclimb' },
            { id: 'tongod_mud_trail', shortName: 'TONGOD MUD', name: 'Tongod Mud Trail' }
        ];
    return list.map(s => `<option value="${s.id}">${s.shortName || s.name}</option>`).join('');
}

function uiBuildWeatherOptionsHtml() {
    const list = Array.isArray(WEATHER_PRESETS) && WEATHER_PRESETS.length
        ? WEATHER_PRESETS
        : [
            { id: 'dusk', shortName: 'DUSK', name: 'Golden Dusk' },
            { id: 'morning_mist', shortName: 'MIST', name: 'Morning Mist' },
            { id: 'tropical_rain', shortName: 'RAIN', name: 'Tropical Rain' }
        ];
    return list.map(w => `<option value="${w.id}">${w.shortName || w.name}</option>`).join('');
}

function uiBuildGatePackOptionsHtml() {
    const list = Array.isArray(GATE_PACKS) && GATE_PACKS.length
        ? GATE_PACKS
        : [
            { id: 'math_junior', shortLabel: 'MATH JR', label: 'Math Junior' },
            { id: 'math_senior', shortLabel: 'MATH SR', label: 'Math Senior' },
            { id: 'english_grammar', shortLabel: 'ENGLISH', label: 'English Grammar' },
            { id: 'science_y6', shortLabel: 'SCIENCE', label: 'Science Y6' }
        ];
    return list.map(g => `<option value="${g.id}">${g.shortLabel || g.label}</option>`).join('');
}

export function getUITemplate() {
    return `    <div id="shockwave-vignette"></div>
    <div id="impact-flash"></div>

    <!-- =====================================================================
         IN-RACE ASPHALT 8: AIRBORNE-INSPIRED HUD + PROJECTOR SPECTATOR OVERLAY
         ===================================================================== -->
    <div id="hud-layer" class="fixed inset-0 z-10 hidden flex-col justify-between p-2 sm:p-4 pointer-events-none">

        <!-- ASPHALT 8 HALF-SCREEN MULTI-TOUCH STEERING ZONES (TOUCH MODE ONLY) -->
        <div id="touch-steer-zones" class="hidden fixed inset-0 z-[1] grid-cols-2 pointer-events-none" aria-hidden="true">
            <div id="touch-zone-left" class="touch-steer-zone touch-steer-zone-left flex items-center justify-start">
                <div class="touch-steer-indicator flex flex-col items-center gap-1">
                    <div class="flex items-center -space-x-2 text-[#00e5ff]">
                        ${ICONS.chevLeft}${ICONS.chevLeft}
                    </div>
                    <span class="font-display italic text-[9px] font-black tracking-[0.2em] text-[#00e5ff]/80">LEFT</span>
                </div>
            </div>
            <div id="touch-zone-right" class="touch-steer-zone touch-steer-zone-right flex items-center justify-end">
                <div class="touch-steer-indicator flex flex-col items-center gap-1">
                    <div class="flex items-center -space-x-2 text-[#00e5ff]">
                        ${ICONS.chevRight}${ICONS.chevRight}
                    </div>
                    <span class="font-display italic text-[9px] font-black tracking-[0.2em] text-[#00e5ff]/80">RIGHT</span>
                </div>
            </div>
        </div>

        <!-- TOP HUD ROW -->
        <div class="relative z-20 w-full flex items-start justify-between gap-1.5 sm:gap-2">

            <!-- TOP LEFT: Player Rank, Lap, Timer, Surface & Math (Hidden in Spectator Mode) -->
            <div id="hud-player-topleft" class="flex flex-col gap-1.5 min-w-0">
                <div class="a8-tile a8-tile-accent-orange px-2 sm:px-3 py-1 sm:py-1.5 flex items-center gap-2 sm:gap-3">
                    <div class="a8-unskew flex items-baseline gap-0.5">
                        <span id="hud-pos" class="font-display italic text-xl sm:text-3xl font-black text-[#ff4d00] leading-none">6TH</span>
                        <span id="hud-total-racers" class="font-mono-tech text-[9px] sm:text-[10px] font-bold text-[#8b9bb4]">/6</span>
                    </div>
                    <div class="a8-hairline-v h-6 sm:h-7"></div>
                    <div class="a8-unskew flex flex-col leading-tight">
                        <span id="hud-lap" class="font-display text-[10px] sm:text-[11px] font-extrabold text-white tracking-wider">LAP 1/3</span>
                        <span id="hud-time" class="font-mono-tech text-[11px] sm:text-xs font-bold text-[#00e5ff]">00:00.00</span>
                    </div>
                </div>

                <!-- Surface & Math Pills -->
                <div class="flex items-center gap-1.5 flex-wrap">
                    <div class="a8-tile px-2 sm:px-2.5 py-0.5 sm:py-1">
                        <div class="a8-unskew flex items-center gap-1.5">
                            <span id="surface-dot" class="w-2 h-2 rounded-full bg-[#ffb300] inline-block shrink-0"></span>
                            <span id="hud-surface" class="font-mono-tech text-[9px] sm:text-[10px] font-bold tracking-wider text-slate-200 uppercase truncate max-w-[110px] sm:max-w-none">ASPHALT</span>
                        </div>
                    </div>
                    <div class="a8-tile a8-tile-accent-cyan px-2 sm:px-2.5 py-0.5 sm:py-1">
                        <div class="a8-unskew flex items-center gap-1 sm:gap-1.5 text-[#00e5ff]">
                            ${ICONS.math}
                            <span id="hud-math-score" class="font-mono-tech text-[9px] sm:text-[10px] font-extrabold text-white">0/0</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TOP CENTER: Sleek Nitro + Health + Fuel Angled Bar Cluster (Hidden in Spectator Mode) -->
            <div id="bars-panel" class="a8-panel px-2 sm:px-3 py-1.5 sm:py-2 w-[34vw] min-w-[116px] sm:w-[260px] md:w-[295px] flex flex-col gap-1 sm:gap-1.5 shrink-0">
                <!-- Primary Nitro Bar -->
                <div>
                    <div class="flex items-center justify-between text-[9px] sm:text-[10px] leading-none mb-1">
                        <span class="flex items-center gap-1 font-display font-extrabold tracking-wider text-[#00e5ff]">
                            ${ICONS.nitro}
                            <span id="nitro-label" class="truncate">NITRO</span>
                        </span>
                        <span id="nitro-pct" class="font-mono-tech font-extrabold text-white">40%</span>
                    </div>
                    <div class="a8-bar-track a8-bar-track-lg">
                        <div id="nitro-fill" class="a8-bar-fill a8-fill-cyan" style="width:40%;"></div>
                    </div>
                </div>

                <!-- Secondary Health & Fuel Row -->
                <div class="grid grid-cols-2 gap-1.5 sm:gap-2.5 pt-0.5">
                    <div>
                        <div class="flex items-center justify-between text-[9px] leading-none mb-1 text-emerald-400">
                            <span class="flex items-center gap-1 font-mono-tech font-bold">
                                ${ICONS.shield}
                            </span>
                            <span id="health-pct" class="font-mono-tech font-extrabold text-slate-200">100%</span>
                        </div>
                        <div class="a8-bar-track a8-bar-track-sm">
                            <div id="health-fill" class="a8-bar-fill a8-fill-green" style="width:100%;"></div>
                        </div>
                    </div>

                    <div id="fuel-row" class="border border-transparent px-1 -mx-1 transition-colors">
                        <div class="flex items-center justify-between text-[9px] leading-none mb-1 text-[#ffb300]">
                            <span class="flex items-center gap-1 font-mono-tech font-bold">
                                ${ICONS.fuel}
                                <span id="fuel-label" class="hidden sm:inline text-[8px] tracking-wider">FUEL</span>
                            </span>
                            <span id="fuel-pct" class="font-mono-tech font-extrabold text-slate-200">100%</span>
                        </div>
                        <div class="a8-bar-track a8-bar-track-sm">
                            <div id="fuel-fill" class="a8-bar-fill a8-fill-amber" style="width:100%;"></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TOP RIGHT: Compact Icon Controls & Track Minimap -->
            <div class="flex flex-col items-end gap-2 shrink-0 ml-auto">
                <div class="hud-quick-actions flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
                    <button id="btn-touch-toggle" title="Toggle Touch Controls" aria-label="Toggle Touch Controls" class="a8-btn hud-quick-btn px-2 sm:px-2.5 py-1.5 text-[10px]">
                        <span class="a8-unskew">${ICONS.gamepad}</span>
                    </button>
                    <button id="btn-recover-hud" title="Reset Car to Track (R)" aria-label="Reset Car to Track" class="a8-btn hud-quick-btn px-2 sm:px-2.5 py-1.5 text-[10px] border-[#ffb300]/50 text-[#ffb300]">
                        <span class="a8-unskew">${ICONS.recover}</span>
                    </button>
                    <button id="btn-cam" title="Camera (C)" aria-label="Cycle Camera Angle" class="a8-btn hud-quick-btn px-2 sm:px-2.5 py-1.5 text-[10px]">
                        <span class="a8-unskew flex items-center gap-1">
                            ${ICONS.cam}
                            <span id="cam-mode-badge" class="font-mono-tech text-[8px] sm:text-[9px] font-extrabold text-[#00e5ff] leading-none">CHASE</span>
                        </span>
                    </button>
                    <button id="btn-sound" title="Audio (M)" aria-label="Toggle Sound" class="a8-btn hud-quick-btn px-2 sm:px-2.5 py-1.5 text-[10px]">
                        <span id="sound-icon" class="a8-unskew">${ICONS.soundOn}</span>
                    </button>
                    <button id="btn-fullscreen-hud" title="Fullscreen (F)" aria-label="Toggle Fullscreen" class="a8-btn hud-quick-btn px-2 sm:px-2.5 py-1.5 text-[10px]">
                        <span id="hud-fs-icon" class="a8-unskew">${ICONS.fullscreenEnter}</span>
                    </button>
                    <button id="btn-settings-hud" title="Settings" aria-label="Open Settings" class="a8-btn hud-quick-btn px-2 sm:px-2.5 py-1.5 text-[10px]">
                        <span class="a8-unskew">${ICONS.settings}</span>
                    </button>
                    <button id="btn-pause" title="Pause (Esc)" aria-label="Pause Race" class="a8-btn hud-quick-btn px-2 sm:px-2.5 py-1.5 text-[10px] border-[#ff4d00]/60 text-[#ff4d00]">
                        <span class="a8-unskew">${ICONS.pause}</span>
                    </button>
                </div>

                <!-- Optional FPS Counter + Compact Sleek Track Minimap -->
                <div class="flex items-start gap-1.5 sm:gap-2">
                    <div id="hud-fps-badge" class="hidden a8-tile a8-fps-badge px-2 py-0.5">
                        <span class="a8-unskew font-mono-tech text-[9px] sm:text-[10px] font-extrabold tracking-wider">60 FPS</span>
                    </div>

                    <div class="a8-panel hidden sm:block p-1 border-[#00e5ff]/25">
                        <canvas id="minimap-canvas" width="112" height="112" class="block bg-[#0b0e14]/80"></canvas>
                    </div>
                </div>
            </div>
        </div>

        <!-- PROJECTOR SPECTATOR BROADCAST OVERLAY (Shown ONLY in Spectator Mode) -->
        <div id="spectator-hud" class="hidden fixed inset-0 z-[18] pointer-events-none p-2 sm:p-4 flex-col justify-between">
            <!-- Top Broadcast Row: Left Live Header + Top-Right Giant 6-Digit Room Code -->
            <div class="flex items-start justify-between gap-2 pr-0 sm:pr-44">
                <div class="flex flex-col gap-1.5 pointer-events-auto max-w-[260px] sm:max-w-[300px]">
                    <div class="a8-tile a8-tile-accent-orange px-2.5 py-1.5 flex items-center gap-2">
                        <span class="a8-unskew flex items-center gap-1.5">
                            <span class="w-2 h-2 rounded-full bg-[#ff2e55] animate-pulse"></span>
                            <span class="font-display italic text-[10px] sm:text-xs font-black text-white tracking-wider">TV BROADCAST</span>
                            <span class="text-white/25">·</span>
                            <span id="spec-stage-label" class="font-mono-tech text-[9px] sm:text-[10px] font-bold text-[#00e5ff] uppercase">BORNEO LOOP</span>
                        </span>
                    </div>
                    <div class="a8-tile px-2.5 py-1 flex items-center justify-between gap-3">
                        <span id="spec-lap-time" class="a8-unskew font-mono-tech text-[10px] sm:text-[11px] font-extrabold text-white">LAP 1/3 · 00:00.00</span>
                    </div>
                    <!-- Clickable F1-Style Standings Tower (P1-P6) -->
                    <div id="spec-standings-tower" class="flex flex-col gap-1 mt-0.5 pointer-events-auto">
                        <!-- Populated dynamically by src/ui/index.js -->
                    </div>
                </div>

                <!-- Giant 6-Digit ROOM CODE Badge -->
                <div id="spec-room-badge" class="a8-panel-solid border-l-4 border-l-[#00e5ff] border-t border-t-white/20 px-3 sm:px-4 py-1.5 sm:py-2 flex flex-col items-center mr-12 sm:mr-0">
                    <span class="font-mono-tech text-[8px] sm:text-[9px] font-extrabold tracking-[0.22em] text-[#00e5ff] uppercase">ROOM CODE</span>
                    <span id="spec-room-code" class="font-mono-tech text-xl sm:text-3xl font-black tracking-[0.16em] text-white leading-tight">000 000</span>
                </div>
            </div>

            <!-- Bottom Broadcast Camera Bar -->
            <div class="flex flex-col items-center gap-1 pointer-events-auto mx-auto pb-0.5">
                <div id="spec-cam-bar" class="a8-panel px-2 py-1.5 flex items-center gap-1.5">
                    <button type="button" data-spec-cam="auto" class="a8-btn is-active px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px]">
                        <span class="a8-unskew flex items-center gap-1">${ICONS.tv}<span>TV AUTO</span></span>
                    </button>
                    <button type="button" data-spec-cam="heli" class="a8-btn px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px]">
                        <span class="a8-unskew">HELI CAM</span>
                    </button>
                    <button type="button" data-spec-cam="driver" class="a8-btn px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[11px]">
                        <span class="a8-unskew flex items-center gap-1">${ICONS.cam}<span>DRIVER CAM</span></span>
                    </button>
                </div>
                <span class="font-mono-tech text-[9px] font-bold tracking-wider text-slate-300/80 bg-[#0b0e14]/75 px-2 py-0.5">
                    CLICK STANDINGS TOWER OR PRESS 1–6 TO FOLLOW A DRIVER
                </span>
            </div>
        </div>

        <!-- CENTER COUNTDOWN + EVENT CALLOUTS -->
        <div class="relative z-[15] flex flex-col items-center justify-start flex-1 min-h-0 pointer-events-none pt-1 sm:pt-2">
            <div id="countdown-display" class="hidden mt-4 sm:mt-8 a8-panel-solid border-2 border-[#ff4d00] px-8 sm:px-11 py-2 sm:py-3 flex-col items-center gap-0.5 shadow-[0_0_40px_rgba(255,77,0,0.45)]">
                <span id="countdown-num" class="a8-unskew font-display italic text-5xl sm:text-8xl font-black text-white leading-none">3</span>
                <span id="countdown-sub" class="a8-unskew font-mono-tech text-[9px] sm:text-[11px] font-extrabold tracking-[0.22em] text-[#00e5ff] uppercase">ENGINES READY</span>
            </div>
            <div id="event-banners" class="flex flex-col items-center gap-1.5 mt-2"></div>
        </div>

        <!-- UNOBSTRUCTED BOTTOM-CENTER MATH GATE POPUP -->
        <div id="math-popup-wrap" class="fixed left-1/2 -translate-x-1/2 bottom-24 lg:bottom-4 z-20 pointer-events-none flex justify-center w-auto max-w-[92vw]">
            <div id="math-popup" class="hidden flex-col a8-panel-solid border-[#00e5ff]/70 min-w-[220px] sm:min-w-[285px] overflow-hidden">
                <div class="flex items-stretch">
                    <div class="bg-gradient-to-br from-[#ff4d00] to-[#ff7b00] text-[#0b0e14] px-3 py-2 flex items-center justify-center">
                        ${ICONS.math}
                    </div>
                    <div id="math-question-text" class="flex-1 px-4 py-1.5 font-display italic text-lg sm:text-2xl font-black text-white tracking-wider text-center">
                        5 + 5 = ?
                    </div>
                </div>
                <div class="px-2.5 py-1.5 bg-[#0b0e14]/90 border-t border-white/10">
                    <div class="a8-bar-track a8-bar-track-sm">
                        <div id="math-approach-bar" class="a8-bar-fill a8-fill-cyan" style="width:100%;"></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- BOTTOM HUD ROW: Asphalt 8 Touch Brake/Boost + Desktop Key Hints + Speedometer -->
        <div class="relative z-20 w-full flex items-end justify-between gap-2">
            <!-- Left: Bottom-Left BRAKE (Touch) OR Desktop Key Hints -->
            <div class="flex items-end gap-2">
                <button id="touch-brake" aria-label="Brake or Reverse" class="touch-action-btn touch-btn-brake hidden flex-col items-center justify-center pointer-events-auto">
                    <span class="a8-unskew flex flex-col items-center leading-tight">
                        <span class="font-display italic text-xs sm:text-sm font-black tracking-wider">BRAKE</span>
                        <span class="font-mono-tech text-[8px] sm:text-[9px] font-bold tracking-widest opacity-80">REV</span>
                    </span>
                </button>

                <div id="desktop-key-hints" class="items-center gap-2.5 a8-tile px-3 py-1 text-[10px] font-mono-tech text-[#8b9bb4] opacity-85">
                    <div class="a8-unskew flex items-center gap-2.5">
                        <span><kbd class="text-white font-bold">WASD</kbd> / <kbd class="text-white font-bold">ARROWS</kbd> DRIVE</span>
                        <span class="text-white/20">·</span>
                        <span><kbd class="text-[#00e5ff] font-bold">SPACE</kbd> / <kbd class="text-[#00e5ff] font-bold">SHIFT</kbd> BOOST</span>
                        <span class="text-white/20">·</span>
                        <span><kbd class="text-white font-bold">R</kbd> RECOVER</span>
                        <span class="text-white/20">·</span>
                        <span><kbd class="text-white font-bold">C</kbd> CAM</span>
                    </div>
                </div>
            </div>

            <!-- Right: Speedometer/Gear/Boost + Bottom-Right BOOST/NITRO (Touch) -->
            <div class="flex items-end gap-2">
                <!-- Sleek Asphalt 8 Speed / Gear / Boost Cluster -->
                <div id="hud-speed-cluster" class="flex flex-col items-end gap-1.5">
                    <div id="hud-auto-wrap" class="items-center pointer-events-auto">
                        <button id="hud-auto-btn" class="a8-btn is-active px-2.5 py-1 text-[10px]">
                            <span class="a8-unskew">
                                ${ICONS.pedal}
                                <span id="hud-auto-label">AUTO</span>
                            </span>
                        </button>
                    </div>

                    <div id="hud-speed-tile" class="a8-tile a8-tile-accent-orange px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-2 sm:gap-3">
                        <div class="a8-unskew flex flex-col items-center justify-center bg-[#ff4d00]/15 border border-[#ff4d00]/40 px-1.5 sm:px-2 py-0.5 min-w-[32px] sm:min-w-[38px]">
                            <span id="hud-gear" class="font-display italic text-sm sm:text-lg font-black text-[#ff4d00] leading-none">G1</span>
                        </div>
                        <div class="a8-unskew flex items-baseline gap-1">
                            <span id="hud-speed" class="font-display italic text-2xl sm:text-5xl font-black text-white leading-none tracking-tight">0</span>
                            <span class="font-mono-tech text-[8px] sm:text-[9px] font-extrabold text-[#00e5ff] tracking-widest">KM/H</span>
                        </div>
                        <div id="hud-boost-col" class="hidden sm:flex a8-unskew flex-col w-20 pl-2 border-l border-white/15">
                            <div class="flex justify-between items-center font-mono-tech text-[8px] font-bold mb-1">
                                <span id="hud-boost-tag" class="text-[#ffb300]">TURBO</span>
                                <span id="hud-boost-val" class="text-white">0%</span>
                            </div>
                            <div class="a8-bar-track a8-bar-track-sm">
                                <div id="hud-boost-bar" class="a8-bar-fill a8-fill-orange" style="width:0%;"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <button id="touch-boost" aria-label="Activate Boost or Nitro" class="touch-action-btn touch-btn-boost hidden flex-col items-center justify-center pointer-events-auto relative overflow-hidden">
                    <span class="a8-unskew flex flex-col items-center leading-tight">
                        <span class="flex items-center gap-1 font-display italic text-xs sm:text-sm font-black tracking-wider">
                            ${ICONS.nitro}
                            <span>BOOST</span>
                        </span>
                        <span id="touch-boost-sub" class="font-mono-tech text-[8px] sm:text-[9px] font-bold tracking-widest opacity-85">NITRO</span>
                    </span>
                    <span class="touch-boost-track">
                        <span id="touch-boost-bar" class="touch-boost-fill" style="width:40%;"></span>
                    </span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         ASPHALT 8: AIRBORNE-INSPIRED GARAGE OVERLAY (22 MALAYSIAN VEHICLES)
         ===================================================================== -->
    <div id="menu-overlay" class="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">

        <!-- SLIM FLOATING TOP BAR -->
        <div class="garage-topbar w-full px-3 py-2 sm:px-5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-auto bg-gradient-to-b from-[#0b0e14]/88 via-[#0b0e14]/45 to-transparent">
            <!-- Compact Angled Brand Wordmark + Version 2.0 Badge -->
            <div class="flex items-center gap-2 sm:gap-3 min-w-0">
                <div class="flex items-center gap-2 shrink-0">
                    <span class="w-1.5 h-6 bg-[#ff4d00] a8-skew inline-block"></span>
                    <h1 class="font-display italic text-base sm:text-2xl font-black tracking-wider leading-none uppercase">
                        <span class="text-white">BORNEO</span><span class="text-[#ff4d00]">TREK</span>
                    </h1>
                    <button id="app-version-badge" type="button" class="a8-version-badge a8-version-btn font-mono-tech text-[9px] sm:text-[10px] font-bold tracking-wider text-[#00e5ff] border border-[#00e5ff]/45 bg-[#0b0e14]/85 px-1.5 py-0.5 shrink-0 cursor-pointer" title="View Changelog (v2.0 · v1.2 · v1.0)" aria-label="View Changelog Version 2.0">
                        <span class="a8-unskew inline-flex items-center gap-1">
                            <span>Version 2.0</span>
                            ${ICONS.history}
                        </span>
                    </button>
                </div>
            </div>

            <!-- Icon-Driven Category Filter Pills -->
            <div class="flex items-center gap-1 sm:gap-1.5 order-3 sm:order-2 w-full sm:w-auto justify-center sm:justify-start">
                <button data-cat="all" class="cat-tab active px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px]" title="All Vehicles">
                    <span class="a8-unskew flex items-center gap-1 sm:gap-1.5">
                        <span>ALL</span>
                        <span id="cat-count-all" class="cat-count">22</span>
                    </span>
                </button>
                <button data-cat="ute" class="cat-tab px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px]" title="4x4 Pickups">
                    <span class="a8-unskew flex items-center gap-1 sm:gap-1.5">
                        ${ICONS.ute}
                        <span class="hidden md:inline">UTE</span>
                        <span id="cat-count-ute" class="cat-count">8</span>
                    </span>
                </button>
                <button data-cat="suv" class="cat-tab px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px]" title="SUVs & EVs">
                    <span class="a8-unskew flex items-center gap-1 sm:gap-1.5">
                        ${ICONS.suv}
                        <span class="hidden md:inline">SUV</span>
                        <span id="cat-count-suv" class="cat-count">9</span>
                    </span>
                </button>
                <button data-cat="car" class="cat-tab px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px]" title="Road Cars">
                    <span class="a8-unskew flex items-center gap-1 sm:gap-1.5">
                        ${ICONS.car}
                        <span class="hidden md:inline">CAR</span>
                        <span id="cat-count-car" class="cat-count">5</span>
                    </span>
                </button>
            </div>

            <!-- Compact Icon Toggles: Leaderboard, Auto-Gas, Audio Mute, Fullscreen, Settings -->
            <div class="garage-topbar-toggles flex items-center gap-1.5 order-2 sm:order-3">
                <button id="toggle-leaderboard" title="Track Leaderboard" class="a8-btn px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px]">
                    <span class="a8-unskew">
                        <span class="text-[#ffb300]">${ICONS.trophy}</span>
                        <span class="hidden sm:inline font-mono-tech">RANKS</span>
                    </span>
                </button>
                <button id="toggle-auto" title="Auto-Gas" class="a8-btn is-active px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px]">
                    <span class="a8-unskew">
                        ${ICONS.pedal}
                        <span id="auto-label" class="font-mono-tech">AUTO</span>
                    </span>
                </button>
                <button id="toggle-sound-garage" title="Mute Audio (M)" class="a8-btn px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px]">
                    <span id="garage-sound-icon" class="a8-unskew">${ICONS.soundOn}</span>
                </button>
                <button id="btn-fullscreen-garage" title="Fullscreen (F)" aria-label="Toggle Fullscreen" class="a8-btn px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px]">
                    <span id="garage-fs-icon" class="a8-unskew">${ICONS.fullscreenEnter}</span>
                </button>
                <button id="btn-settings-garage" title="Settings" aria-label="Open Settings" class="a8-btn px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px]">
                    <span class="a8-unskew">${ICONS.settings}</span>
                </button>
            </div>
        </div>

        <!-- MIDDLE SHOWCASE STAGE: Left Leaderboard + Open Center 3D Car + Right Floating Stat Cluster -->
        <div class="relative flex-1 flex items-end md:items-center justify-between gap-3 px-3 sm:px-6 py-1.5 min-h-0">

            <!-- LEFT: Toggleable Asphalt 8 Leaderboard Panel -->
            <div id="leaderboard-panel" class="a8-panel absolute inset-x-3 top-1.5 bottom-1.5 z-20 md:static md:inset-auto md:z-auto md:w-[278px] lg:w-[324px] xl:w-[346px] max-h-full pointer-events-auto hidden flex-col gap-1.5 p-2.5 sm:p-3 border-l-2 border-l-[#00e5ff]">
                <!-- Panel Header -->
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="text-[#ffb300]">${ICONS.trophy}</span>
                        <h2 class="font-display italic text-xs sm:text-sm font-black tracking-wider text-white uppercase truncate">LEADERBOARD</h2>
                        <span id="lb-count-badge" class="font-mono-tech text-[9px] font-extrabold text-[#00e5ff] bg-[#00e5ff]/10 border border-[#00e5ff]/35 px-1.5 py-0.5">0</span>
                        <span id="lb-sync-status" class="lb-status-pill lb-status-syncing font-mono-tech text-[8px] font-extrabold px-1.5 py-0.5 uppercase shrink-0">SYNC</span>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button id="btn-refresh-leaderboard" title="Sync Online Leaderboard" class="a8-btn px-1.5 py-1 text-[9px] border-[#00e5ff]/40 text-[#00e5ff]">
                            <span class="a8-unskew">${ICONS.refresh}</span>
                        </button>
                        <button id="btn-clear-leaderboard" title="Clear Local Cache" class="a8-btn px-1.5 sm:px-2 py-1 text-[9px] border-rose-500/40 text-rose-300 hover:border-rose-400">
                            <span class="a8-unskew">${ICONS.trash}<span class="hidden xl:inline">CLR</span></span>
                        </button>
                        <button id="btn-close-leaderboard" title="Collapse Leaderboard" class="a8-btn px-1.5 py-1 text-[10px]">
                            <span class="a8-unskew">${ICONS.close}</span>
                        </button>
                    </div>
                </div>

                <!-- Editable Driver Tag Row -->
                <div class="flex items-center gap-1.5 bg-[#0b0e14]/75 border border-white/10 px-2 py-1">
                    <span class="text-[#00e5ff]" title="Driver Tag">${ICONS.tag}</span>
                    <span class="font-display text-[9px] font-bold tracking-wider text-[#8b9bb4] shrink-0">TAG</span>
                    <input id="driver-tag-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="SABAH_ACE" class="a8-lb-input flex-1 min-w-0 px-2 py-0.5" />
                </div>

                <!-- Lap Count Filter Tabs -->
                <div id="lb-lap-filters" class="grid grid-cols-5 gap-1">
                    <button data-lb-laps="all" class="lb-tab active py-1"><span class="a8-unskew">ALL</span></button>
                    <button data-lb-laps="1" class="lb-tab py-1"><span class="a8-unskew">1L</span></button>
                    <button data-lb-laps="2" class="lb-tab py-1"><span class="a8-unskew">2L</span></button>
                    <button data-lb-laps="3" class="lb-tab py-1"><span class="a8-unskew">3L</span></button>
                    <button data-lb-laps="5" class="lb-tab py-1"><span class="a8-unskew">5L</span></button>
                </div>

                <!-- Stage Filter Tabs -->
                <div id="lb-stage-filters" class="grid grid-cols-4 gap-1">
                    <button data-lb-stage="all" class="lb-tab lb-stage-tab active py-0.5 text-[8px]"><span class="a8-unskew">ALL STAGES</span></button>
                    <button data-lb-stage="borneo_classic" class="lb-tab lb-stage-tab py-0.5 text-[8px]"><span class="a8-unskew">BORNEO</span></button>
                    <button data-lb-stage="kundasang_hillclimb" class="lb-tab lb-stage-tab py-0.5 text-[8px]"><span class="a8-unskew">KUNDASANG</span></button>
                    <button data-lb-stage="tongod_mud_trail" class="lb-tab lb-stage-tab py-0.5 text-[8px]"><span class="a8-unskew">TONGOD</span></button>
                </div>

                <div class="a8-hairline-h"></div>

                <!-- Scrollable Leaderboard Entries -->
                <div id="leaderboard-list" class="flex-1 min-h-0 overflow-y-auto lb-scroll flex flex-col gap-1.5 pr-1">
                    <!-- Populated dynamically by src/ui/index.js -->
                </div>
            </div>

            <!-- CENTER SPACER (Unobstructed 3D Car) -->
            <div class="hidden md:block flex-1 pointer-events-none"></div>

            <!-- RIGHT: Compact Floating Car Stats Card -->
            <div id="selected-car-summary" class="a8-panel ml-auto w-[264px] md:w-[274px] lg:w-[306px] max-h-full overflow-y-auto lb-scroll pointer-events-auto flex flex-col gap-2 sm:gap-2.5 p-3 sm:p-3.5 border-r-2 border-r-[#ff4d00]">
                <!-- Vehicle Name + Paint Accent + Drivetrain Badge -->
                <div class="flex flex-col gap-1">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-1.5">
                            <span id="sel-color-dot" class="w-4 h-1.5 a8-skew inline-block border border-white/20" style="background:#7c7240;"></span>
                            <span id="sel-drivetrain" class="a8-skew bg-[#00e5ff]/15 border border-[#00e5ff]/50 text-[#00e5ff] px-2 py-0.5 text-[10px] font-display font-black tracking-wider">
                                <span class="a8-unskew inline-block">4WD</span>
                            </span>
                            <span id="sel-power-tag" class="hidden a8-skew bg-[#ffb300]/15 border border-[#ffb300]/50 text-[#ffb300] px-1.5 py-0.5 text-[9px] font-mono-tech font-extrabold">
                                <span class="a8-unskew inline-block">EV</span>
                            </span>
                        </div>
                        <span id="sel-chassis-idx" class="font-mono-tech text-[10px] font-extrabold text-[#8b9bb4]">#01</span>
                    </div>
                    <h2 id="sel-name" class="font-display italic text-sm sm:text-base font-black text-white leading-tight tracking-wide uppercase">
                        TOYOTA HILUX 2.8 ROGUE
                    </h2>
                </div>

                <div class="a8-hairline-h"></div>

                <!-- 5 Labeled Icon Stat Rows with Angled Fill Bars -->
                <div class="car-stats-grid flex flex-col gap-1.5 sm:gap-2">
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#00e5ff]">
                                ${ICONS.speed}
                                <span class="font-display text-[9px] font-bold tracking-wider text-[#8b9bb4]">TOP SPEED</span>
                            </span>
                            <span id="a8-val-top" class="font-mono-tech text-xs font-extrabold text-white">175 KM/H</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-top" class="a8-bar-fill a8-fill-cyan" style="width:65%;"></div>
                        </div>
                    </div>

                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#ff4d00]">
                                ${ICONS.stopwatch}
                                <span class="font-display text-[9px] font-bold tracking-wider text-[#8b9bb4]">0-100 KM/H</span>
                            </span>
                            <span id="a8-val-accel" class="font-mono-tech text-xs font-extrabold text-white">10.0s</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-accel" class="a8-bar-fill a8-fill-orange" style="width:55%;"></div>
                        </div>
                    </div>

                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-emerald-400">
                                ${ICONS.road}
                                <span class="font-display text-[9px] font-bold tracking-wider text-[#8b9bb4]">ON-ROAD GRIP</span>
                            </span>
                            <span id="a8-val-road" class="font-mono-tech text-xs font-extrabold text-white">58</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-road" class="a8-bar-fill a8-fill-green" style="width:58%;"></div>
                        </div>
                    </div>

                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#ffb300]">
                                ${ICONS.offroad}
                                <span class="font-display text-[9px] font-bold tracking-wider text-[#8b9bb4]">OFF-ROAD GRIP</span>
                            </span>
                            <span id="a8-val-offroad" class="font-mono-tech text-xs font-extrabold text-white">100</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-offroad" class="a8-bar-fill a8-fill-amber" style="width:100%;"></div>
                        </div>
                    </div>

                    <div class="car-stat-power flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#00e5ff]">
                                ${ICONS.power}
                                <span class="font-display text-[9px] font-bold tracking-wider text-[#8b9bb4]">POWER</span>
                            </span>
                            <span id="a8-val-power" class="font-mono-tech text-[11px] font-extrabold text-white">201 HP · 500 Nm</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-power" class="a8-bar-fill a8-fill-cyan" style="width:60%;"></div>
                        </div>
                    </div>
                </div>

                <!-- Primary RACE + MULTIPLAYER Action Buttons -->
                <div class="grid grid-cols-2 gap-1.5 mt-0.5">
                    <button id="btn-start-race" class="a8-btn-race py-2 sm:py-2.5 text-xs sm:text-sm">
                        <span class="a8-unskew flex items-center justify-center gap-1.5">
                            <span>RACE</span>
                            <span class="text-[11px] leading-none">&#9654;</span>
                        </span>
                    </button>
                    <button id="btn-open-multiplayer" type="button" class="a8-btn-mp py-2 sm:py-2.5 text-[10px] sm:text-xs">
                        <span class="a8-unskew flex items-center justify-center gap-1.5">
                            ${ICONS.multiplayer}
                            <span>MULTIPLAYER</span>
                        </span>
                    </button>
                </div>
            </div>
        </div>

        <!-- BOTTOM RACE SETTING LAUNCHER + 22-CAR 2-TIER SELECTOR GRID -->
        <div class="garage-selector-bar pointer-events-auto px-2 sm:px-4 pt-1.5 pb-2 flex flex-col gap-1.5">
            <!-- Bold, Unmistakable RACE SETTING Launcher Bar (Stage + Weather + Laps) -->
            <div class="px-1 sm:px-2">
                <button id="btn-open-race-setting" type="button" class="race-setting-launcher w-full flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-1.5 sm:py-2">
                    <span class="flex items-center gap-2 shrink-0">
                        <span class="w-1.5 h-5 bg-[#ff4d00] a8-skew inline-block shrink-0"></span>
                        <span class="text-[#ffb300] shrink-0">${ICONS.flag}</span>
                        <span class="font-display italic text-xs sm:text-sm font-black tracking-wider text-white uppercase">RACE SETTING</span>
                    </span>

                    <span class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span class="rs-summary-chip rs-summary-stage">
                            <span class="text-[8px] opacity-75">STAGE</span>
                            <strong id="rs-summary-stage">CLASSIC</strong>
                        </span>
                        <span class="rs-summary-chip rs-summary-weather">
                            <span class="text-[8px] opacity-75">WEATHER</span>
                            <strong id="rs-summary-weather">DUSK</strong>
                        </span>
                        <span class="rs-summary-chip rs-summary-laps">
                            <span class="text-[8px] opacity-75">LAPS</span>
                            <strong id="rs-summary-laps">3 LAPS</strong>
                        </span>
                        <span class="rs-summary-chip rs-summary-gate">
                            <span class="text-[8px] opacity-75">GATE</span>
                            <strong id="rs-summary-gatepack">MATH JR</strong>
                        </span>
                    </span>

                    <span class="rs-change-cta font-display italic text-[10px] sm:text-xs font-black tracking-wider text-[#ff4d00] uppercase shrink-0">
                        CHANGE &#9656;
                    </span>
                </button>
            </div>

            <div class="flex items-center gap-2">
                <button id="btn-prev-car" title="Previous Vehicle" class="a8-btn w-8 sm:w-9 h-[162px] sm:h-[176px] shrink-0">
                    <span class="a8-unskew">${ICONS.chevLeft}</span>
                </button>

                <div id="garage-cards" class="garage-scroll garage-grid-2tier overflow-x-auto flex-1 py-1.5 px-3">
                    <!-- Populated dynamically with all 22 gradient + SVG car cards -->
                </div>

                <button id="btn-next-car" title="Next Vehicle" class="a8-btn w-8 sm:w-9 h-[162px] sm:h-[176px] shrink-0">
                    <span class="a8-unskew">${ICONS.chevRight}</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         RACE SETTING MODAL OVERLAY (STAGE, WEATHER & LAPS)
         ===================================================================== -->
    <div id="race-setting-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0e14]/90 backdrop-blur-sm p-2 sm:p-4 pointer-events-auto">
        <div id="race-setting-modal-card" class="a8-panel-solid border-t-2 border-t-[#ff4d00] max-w-3xl w-full max-h-[95dvh] overflow-y-auto lb-scroll p-3 sm:p-5 flex flex-col gap-3">
            <!-- Header -->
            <div class="flex items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-1.5 h-6 bg-[#ff4d00] a8-skew inline-block shrink-0"></span>
                    <span class="text-[#ffb300] shrink-0">${ICONS.flag}</span>
                    <div class="flex flex-col leading-tight">
                        <h2 class="font-display italic text-base sm:text-xl font-black text-white tracking-wider uppercase">RACE SETTING</h2>
                        <span class="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#8b9bb4] uppercase">CHOOSE SABAH STAGE, WEATHER, LAPS &amp; GATE PACK</span>
                    </div>
                </div>
                <button id="btn-close-race-setting" type="button" title="Close Race Setting (Esc)" aria-label="Close Race Setting" class="a8-btn px-2.5 py-1.5 text-[10px]">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- 1. STAGE CHOICE -->
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 font-display text-[11px] font-black tracking-[0.16em] text-[#ff4d00] uppercase">
                        ${ICONS.map}<span>SABAH RALLY STAGE</span>
                    </span>
                    <span class="font-mono-tech text-[9px] text-[#8b9bb4] uppercase">3 CIRCUITS</span>
                </div>
                <div id="race-stage-grid" class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    ${uiBuildRaceStageCardsHtml()}
                </div>
            </div>

            <!-- 2. WEATHER CHOICE -->
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 font-display text-[11px] font-black tracking-[0.16em] text-[#00e5ff] uppercase">
                        ${ICONS.weather}<span>WEATHER &amp; GRIP</span>
                    </span>
                    <span class="font-mono-tech text-[9px] text-[#8b9bb4] uppercase">AFFECTS HANDLING</span>
                </div>
                <div id="race-weather-grid" class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    ${uiBuildRaceWeatherCardsHtml()}
                </div>
            </div>

            <!-- 3. LAPS CHOICE -->
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 font-display text-[11px] font-black tracking-[0.16em] text-[#ffb300] uppercase">
                        ${ICONS.flag}<span>RACE LENGTH (LAPS)</span>
                    </span>
                    <span class="font-mono-tech text-[9px] text-[#8b9bb4] uppercase">1 – 5 LAPS</span>
                </div>
                <div id="race-laps-grid" class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    ${uiBuildRaceLapsCardsHtml()}
                </div>
            </div>

            <!-- 4. GATE PACK CHOICE -->
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 font-display text-[11px] font-black tracking-[0.16em] text-emerald-400 uppercase">
                        ${ICONS.math}<span>CLASSROOM GATE PACK</span>
                    </span>
                    <span class="font-mono-tech text-[9px] text-[#8b9bb4] uppercase">4 SUBJECT PACKS</span>
                </div>
                <div id="race-gatepack-grid" class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    ${uiBuildRaceGatePackCardsHtml()}
                </div>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- Footer -->
            <div class="flex items-center justify-end gap-2 shrink-0">
                <button id="btn-race-setting-done" type="button" class="a8-btn-race w-full sm:w-auto sm:min-w-[210px] py-2.5 px-5 text-xs sm:text-sm">
                    <span class="a8-unskew flex items-center justify-center gap-2"><span>APPLY &amp; CLOSE</span><span>&#9654;</span></span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         STEP 2: PRE-RACE ANIMATED BOT DRAFT OVERLAY (LANDSCAPE 844x390 SAFE)
         ===================================================================== -->
    <div id="opponent-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0e14]/90 backdrop-blur-sm p-2 sm:p-4 pointer-events-auto">
        <div id="opponent-modal-card" class="a8-panel-solid border-t-2 border-t-[#ff4d00] max-w-5xl w-full max-h-[95dvh] flex flex-col gap-2 sm:gap-2.5 p-2.5 sm:p-4 overflow-hidden">
            <!-- Top Row: Large Driver Name + Gate Pack Selector + Your Ride Pill -->
            <div class="opp-header flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2 flex-wrap min-w-0">
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="w-1.5 h-5 bg-[#ff4d00] a8-skew inline-block"></span>
                        <h2 class="font-display italic text-sm sm:text-lg font-black text-white tracking-wider uppercase">BOT DRAFT</h2>
                    </div>

                    <div class="opp-driver-wrap flex items-center gap-1.5 bg-[#0b0e14] border border-[#00e5ff]/55 px-2 py-1">
                        <span class="text-[#00e5ff] shrink-0">${ICONS.tag}</span>
                        <label for="opp-driver-input" class="font-display text-[8px] sm:text-[9px] font-extrabold tracking-wider text-[#00e5ff] shrink-0 uppercase">YOUR DRIVER NAME</label>
                        <input id="opp-driver-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="SABAH_ACE" class="a8-lb-input opp-driver-input w-28 sm:w-40 px-2 py-0.5 text-xs sm:text-sm" />
                    </div>
                </div>

                <div class="flex items-center gap-2 flex-wrap">
                    <div class="flex items-center gap-1">
                        <span class="font-display text-[8px] sm:text-[9px] font-extrabold tracking-wider text-[#ffb300] mr-0.5">GATES</span>
                        <div id="opp-gate-packs" class="flex items-center gap-1 flex-wrap">
                            ${uiBuildGatePackPillsHtml()}
                        </div>
                    </div>
                    <span id="opp-player-pill" class="a8-skew bg-white/5 border border-[#ff4d00]/55 px-2 py-0.5 font-mono-tech text-[9px] sm:text-[10px] font-extrabold text-slate-100 uppercase">
                        <span class="a8-unskew inline-block">[01] HILUX ROGUE · 4WD</span>
                    </span>
                </div>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- Center: Horizontal 5-Card Bot Draft Grid -->
            <div id="opponent-rows" class="opp-draft-grid flex-1 min-h-0 overflow-y-auto lb-scroll grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2 pr-0.5">
                <!-- Populated dynamically by src/ui/index.js -->
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- Bottom Actions -->
            <div class="opp-footer grid grid-cols-2 sm:grid-cols-12 gap-2 shrink-0">
                <button id="btn-opponents-back" type="button" class="a8-btn-secondary sm:col-span-4 py-2 px-2 text-[10px] sm:text-xs border-white/20 text-slate-200">
                    <span class="a8-unskew flex items-center justify-center gap-1.5">${ICONS.chevLeft}<span>BACK TO GARAGE</span></span>
                </button>
                <button id="btn-opponents-random" type="button" class="a8-btn-secondary sm:col-span-4 py-2 px-2 text-[10px] sm:text-xs border-[#00e5ff]/45 text-[#00e5ff]">
                    <span class="a8-unskew flex items-center justify-center gap-1.5">${ICONS.refresh}<span>RE-DRAFT BOTS</span></span>
                </button>
                <button id="btn-opponents-start" type="button" class="a8-btn-race col-span-2 sm:col-span-4 py-2 px-3 text-xs sm:text-sm">
                    <span class="a8-unskew flex items-center justify-center gap-2"><span>START RACE</span><span class="text-xs leading-none">&#9654;</span></span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         MULTIPLAYER 6-PLAYER & TEACHER SPECTATOR LOBBY OVERLAY
         ===================================================================== -->
    <div id="multiplayer-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0e14]/90 backdrop-blur-sm p-2 sm:p-4 pointer-events-auto">
        <div id="multiplayer-modal-card" class="a8-panel-solid border-t-2 border-t-[#00e5ff] max-w-4xl w-full max-h-[95dvh] flex flex-col gap-2.5 p-3 sm:p-4 overflow-y-auto lb-scroll">
            <!-- Header -->
            <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[#00e5ff]">${ICONS.multiplayer}</span>
                    <h2 class="font-display italic text-base sm:text-xl font-black text-white tracking-wider uppercase">MULTIPLAYER LOBBY</h2>
                    <span class="font-mono-tech text-[8px] sm:text-[9px] font-bold tracking-wider text-[#ffb300] bg-[#ffb300]/10 border border-[#ffb300]/40 px-2 py-0.5 uppercase">
                        ONE-TIME ROOM · 1 REMATCH · AUTO-CLOSES AFTER RACE
                    </span>
                </div>
                <button id="btn-mp-close" type="button" aria-label="Close Multiplayer Lobby" class="a8-btn px-2.5 py-1.5 text-[10px]">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <!-- Large Driver Name Input -->
            <div class="flex flex-wrap items-center justify-between gap-2 bg-[#0b0e14]/85 border border-[#00e5ff]/40 px-3 py-1.5 shrink-0">
                <div class="flex items-center gap-2 flex-1 min-w-[210px]">
                    <span class="text-[#00e5ff] shrink-0">${ICONS.tag}</span>
                    <label for="mp-driver-input" class="font-display text-[9px] sm:text-[10px] font-extrabold tracking-wider text-[#00e5ff] shrink-0 uppercase">YOUR DRIVER NAME</label>
                    <input id="mp-driver-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="SABAH_ACE" class="a8-lb-input flex-1 min-w-0 px-2.5 py-1 text-xs sm:text-sm" />
                </div>
                <span id="mp-your-car-pill" class="font-mono-tech text-[9px] sm:text-[10px] font-bold text-slate-300 uppercase"></span>
            </div>

            <!-- Error Banner -->
            <div id="mp-error-banner" class="hidden bg-rose-950/70 border border-rose-500/70 text-rose-200 px-3 py-1.5 font-mono-tech text-[10px] sm:text-xs font-bold"></div>

            <!-- PRE-ROOM SETUP VIEW (CREATE OR JOIN) -->
            <div id="mp-setup-view" class="grid grid-cols-1 sm:grid-cols-2 gap-3 min-h-0">
                <!-- CREATE ROOM PANEL -->
                <div class="a8-setting-row p-3 flex flex-col gap-2.5 border-l-2 border-l-[#ff4d00]">
                    <div class="flex items-center justify-between">
                        <h3 class="font-display italic text-xs sm:text-sm font-black text-white tracking-wider uppercase">CREATE ROOM</h3>
                        <span class="font-mono-tech text-[9px] text-[#ff4d00] font-bold">UP TO 6 RACERS</span>
                    </div>

                    <button id="mp-spectator-toggle" type="button" aria-pressed="false" class="a8-btn w-full justify-between px-3 py-2 text-[10px]">
                        <span class="a8-unskew flex items-center justify-between w-full gap-2">
                            <span class="flex items-center gap-1.5">${ICONS.tv}<span>HOST AS SPECTATOR (PROJECTOR TV)</span></span>
                            <span id="mp-spectator-state" class="font-mono-tech font-black text-[#8b9bb4]">OFF</span>
                        </span>
                    </button>

                    <div class="grid grid-cols-2 gap-2">
                        <label class="flex flex-col gap-1">
                            <span class="font-mono-tech text-[8px] font-bold text-[#8b9bb4] uppercase">STAGE</span>
                            <select id="mp-create-stage" class="a8-opp-select w-full">${uiBuildStageOptionsHtml()}</select>
                        </label>
                        <label class="flex flex-col gap-1">
                            <span class="font-mono-tech text-[8px] font-bold text-[#8b9bb4] uppercase">WEATHER</span>
                            <select id="mp-create-weather" class="a8-opp-select w-full">${uiBuildWeatherOptionsHtml()}</select>
                        </label>
                        <label class="flex flex-col gap-1">
                            <span class="font-mono-tech text-[8px] font-bold text-[#8b9bb4] uppercase">GATE PACK</span>
                            <select id="mp-create-gatepack" class="a8-opp-select w-full">${uiBuildGatePackOptionsHtml()}</select>
                        </label>
                        <label class="flex flex-col gap-1">
                            <span class="font-mono-tech text-[8px] font-bold text-[#8b9bb4] uppercase">LAPS</span>
                            <select id="mp-create-laps" class="a8-opp-select w-full">
                                <option value="1">1 LAP</option>
                                <option value="2">2 LAPS</option>
                                <option value="3" selected>3 LAPS</option>
                                <option value="5">5 LAPS</option>
                            </select>
                        </label>
                    </div>

                    <button id="btn-mp-create" type="button" class="a8-btn-race py-2.5 text-xs sm:text-sm mt-auto">
                        <span class="a8-unskew flex items-center justify-center gap-2"><span>CREATE ROOM</span><span>&#9654;</span></span>
                    </button>
                </div>

                <!-- JOIN ROOM PANEL -->
                <div class="a8-setting-row p-3 flex flex-col gap-2.5 border-l-2 border-l-[#00e5ff]">
                    <div class="flex items-center justify-between">
                        <h3 class="font-display italic text-xs sm:text-sm font-black text-white tracking-wider uppercase">JOIN ROOM</h3>
                        <span class="font-mono-tech text-[9px] text-[#00e5ff] font-bold">6-DIGIT PIN</span>
                    </div>
                    <p class="font-mono-tech text-[10px] text-[#8b9bb4] leading-relaxed">
                        ENTER THE 6-DIGIT ROOM CODE SHOWN ON THE HOST SCREEN OR PROJECTOR TV.
                    </p>
                    <div class="flex flex-col gap-1 my-auto">
                        <label for="mp-join-code-input" class="font-mono-tech text-[9px] font-bold text-[#00e5ff] uppercase">ROOM CODE</label>
                        <input id="mp-join-code-input" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" spellcheck="false" placeholder="482915" class="a8-lb-input w-full py-2.5 px-3 text-center text-2xl sm:text-3xl tracking-[0.28em]" />
                    </div>
                    <button id="btn-mp-join" type="button" class="a8-btn-submit py-2.5 text-xs sm:text-sm mt-auto">
                        <span class="a8-unskew flex items-center justify-center gap-2"><span>JOIN ROOM</span><span>&#9654;</span></span>
                    </button>
                </div>
            </div>

            <!-- ACTIVE ROOM VIEW (HIDDEN UNTIL JOINED/CREATED) -->
            <div id="mp-room-view" class="hidden flex-col gap-2.5 min-h-0">
                <!-- Bold Room Code Banner + Meta -->
                <div class="flex flex-wrap items-center justify-between gap-2 bg-[#0b0e14] border border-[#00e5ff]/55 px-3 py-2">
                    <div class="flex items-center gap-3">
                        <div class="flex flex-col leading-tight">
                            <span class="font-mono-tech text-[8px] font-extrabold tracking-[0.2em] text-[#00e5ff] uppercase">ROOM CODE</span>
                            <span id="mp-room-code-display" class="font-mono-tech text-2xl sm:text-3xl font-black tracking-[0.18em] text-white">000 000</span>
                        </div>
                        <button id="btn-mp-copy-code" type="button" class="a8-btn px-2.5 py-1.5 text-[10px] border-[#00e5ff]/50 text-[#00e5ff]">
                            <span class="a8-unskew flex items-center gap-1">${ICONS.copy}<span id="mp-copy-label">COPY</span></span>
                        </button>
                    </div>
                    <div id="mp-room-meta" class="flex flex-wrap items-center gap-1.5 font-mono-tech text-[9px] font-bold text-slate-200"></div>
                </div>

                <!-- Live 6-Slot Roster Grid -->
                <div id="mp-roster-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <!-- Populated dynamically by src/ui/index.js -->
                </div>

                <!-- Lobby Actions -->
                <div class="grid grid-cols-2 sm:grid-cols-12 gap-2 pt-1">
                    <button id="btn-mp-leave" type="button" class="a8-btn-secondary sm:col-span-3 py-2.5 px-2 text-[10px] sm:text-xs border-rose-500/45 text-rose-300">
                        <span class="a8-unskew">LEAVE LOBBY</span>
                    </button>
                    <button id="btn-mp-ready" type="button" class="a8-btn sm:col-span-4 py-2.5 px-2 text-[10px] sm:text-xs">
                        <span class="a8-unskew">READY</span>
                    </button>
                    <button id="btn-mp-start" type="button" class="a8-btn-race col-span-2 sm:col-span-5 py-2.5 px-3 text-xs sm:text-sm">
                        <span class="a8-unskew flex items-center justify-center gap-2"><span>START MULTIPLAYER RACE</span><span>&#9654;</span></span>
                    </button>
                    <div id="mp-wait-host-note" class="hidden col-span-2 sm:col-span-5 flex items-center justify-center font-mono-tech text-[10px] font-bold text-[#00e5ff] border border-[#00e5ff]/30 bg-[#00e5ff]/10 px-2 py-2">
                        WAITING FOR HOST TO START...
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         PAUSE MODAL OVERLAY
         ===================================================================== -->
    <div id="pause-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0e14]/80 backdrop-blur-sm p-4">
        <div class="a8-panel-solid border-t-2 border-t-[#ff4d00] max-w-sm w-full p-6 flex flex-col gap-4">
            <div class="flex items-center justify-between">
                <h2 class="font-display italic text-2xl font-black text-white tracking-wider uppercase">PAUSED</h2>
                <span class="font-mono-tech text-[10px] font-bold text-[#8b9bb4] border border-white/15 px-2 py-0.5">ESC</span>
            </div>
            <div class="a8-hairline-h"></div>
            <div class="flex flex-col gap-2.5 px-1">
                <button id="btn-resume" class="a8-btn-race py-3 text-sm">
                    <span class="a8-unskew flex items-center gap-2">RESUME &#9654;</span>
                </button>
                <button id="btn-restart-pause" class="a8-btn-secondary py-2.5 text-xs sm:text-sm w-full">
                    <span class="a8-unskew">RESTART</span>
                </button>
                <button id="btn-settings-pause" type="button" class="a8-btn-secondary py-2.5 text-xs sm:text-sm w-full border-[#00e5ff]/45 text-[#00e5ff]">
                    <span class="a8-unskew flex items-center justify-center gap-2">${ICONS.settings}<span>SETTINGS</span></span>
                </button>
                <button id="btn-back-garage" class="a8-btn-secondary py-2.5 text-xs sm:text-sm w-full border-white/15 text-[#8b9bb4]">
                    <span class="a8-unskew">GARAGE</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         STAGE FINISH / RACE COMPLETE LEADERBOARD MODAL OVERLAY
         ===================================================================== -->
    <div id="finish-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0e14]/85 backdrop-blur-sm p-3 sm:p-4">
        <div class="a8-panel-solid border-t-2 border-t-[#ff4d00] max-w-2xl w-full max-h-[92vh] overflow-y-auto lb-scroll p-4 sm:p-5 flex flex-col gap-3">
            <!-- Header: Stage Status + Car Badge -->
            <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex flex-col gap-0.5 min-w-0">
                    <span id="finish-subtitle" class="font-mono-tech text-[10px] font-bold tracking-widest text-[#00e5ff] uppercase">BORNEOTREK STAGE COMPLETE</span>
                    <h2 id="finish-rank-title" class="font-display italic text-2xl sm:text-3xl font-black text-[#ff4d00] tracking-wider uppercase leading-none">
                        1ST PLACE!
                    </h2>
                </div>
                <div class="flex flex-col items-end gap-1 shrink-0">
                    <div class="flex items-center gap-1.5">
                        <span id="finish-car-pill" class="a8-skew bg-white/5 border border-white/15 px-2 py-0.5 font-mono-tech text-[9px] sm:text-[10px] font-bold text-slate-200 uppercase">
                            <span class="a8-unskew inline-block">[01] VEHICLE · 4WD</span>
                        </span>
                    </div>
                    <div class="flex items-center gap-2 font-mono-tech text-[9px] text-[#8b9bb4]">
                        <span>AVG <strong id="stat-avg-speed" class="text-slate-200">0 KM/H</strong></span>
                        <span class="text-white/20">·</span>
                        <span>FUEL <strong id="stat-fuel" class="text-[#ffb300]">100% (0)</strong></span>
                    </div>
                </div>
            </div>

            <div class="a8-hairline-h"></div>

            <!-- Compact 4-Tile Telemetry Strip -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div class="bg-[#0b0e14]/75 border border-white/10 border-l-2 border-l-[#ff4d00] px-2.5 py-2">
                    <div class="flex items-center gap-1 text-[#ff4d00] text-[9px] font-mono-tech font-bold">
                        ${ICONS.stopwatch} <span>TOTAL TIME</span>
                    </div>
                    <div id="stat-time" class="font-mono-tech text-sm sm:text-base font-extrabold text-white mt-0.5">00:00.00</div>
                </div>
                <div class="bg-[#0b0e14]/75 border border-white/10 border-l-2 border-l-[#00e5ff] px-2.5 py-2">
                    <div class="flex items-center gap-1 text-[#00e5ff] text-[9px] font-mono-tech font-bold">
                        ${ICONS.flag} <span>BEST LAP</span>
                    </div>
                    <div id="stat-best-lap" class="font-mono-tech text-sm sm:text-base font-extrabold text-white mt-0.5">--:--.--</div>
                </div>
                <div class="bg-[#0b0e14]/75 border border-white/10 border-l-2 border-l-[#ffb300] px-2.5 py-2">
                    <div class="flex items-center gap-1 text-[#ffb300] text-[9px] font-mono-tech font-bold">
                        ${ICONS.speed} <span>TOP SPEED</span>
                    </div>
                    <div id="stat-speed" class="font-mono-tech text-sm sm:text-base font-extrabold text-white mt-0.5">0 KM/H</div>
                </div>
                <div class="bg-[#0b0e14]/75 border border-white/10 border-l-2 border-l-emerald-400 px-2.5 py-2">
                    <div class="flex items-center gap-1 text-emerald-400 text-[9px] font-mono-tech font-bold">
                        ${ICONS.math} <span>GATES</span>
                    </div>
                    <div id="stat-math" class="font-mono-tech text-sm sm:text-base font-extrabold text-white mt-0.5">0/0 (0%)</div>
                </div>
            </div>

            <!-- COLLAPSIBLE MISSED GATES REVIEW ACCORDION -->
            <div id="finish-missed-gates-section" class="hidden bg-[#0b0e14]/80 border border-rose-500/40 flex-col">
                <button id="btn-toggle-missed-gates" type="button" aria-expanded="false" class="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-white/5 transition-colors">
                    <span class="flex items-center gap-2 font-display text-[10px] sm:text-xs font-extrabold tracking-wider text-rose-300 uppercase">
                        ${ICONS.math}
                        <span id="missed-gates-label">REVIEW MISSED GATES (0)</span>
                    </span>
                    <span id="missed-gates-chevron" class="text-rose-300 transition-transform">${ICONS.chevDown}</span>
                </button>
                <div id="finish-missed-gates-body" class="hidden border-t border-white/10 p-2.5 flex flex-col gap-1.5 max-h-[170px] overflow-y-auto lb-scroll">
                    <!-- Populated dynamically by src/ui/index.js -->
                </div>
            </div>

            <!-- CURRENT RACE STANDINGS (ACTUAL ACTIVE RACERS) -->
            <div id="finish-leaderboard-section" class="bg-[#0b0e14]/75 border border-white/10 p-2.5 sm:p-3 flex flex-col gap-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5">
                        <span class="text-[#ffb300]">${ICONS.trophy}</span>
                        <h3 class="font-display italic text-xs sm:text-sm font-black tracking-wider text-white uppercase">CURRENT RACE STANDINGS</h3>
                        <span id="finish-lb-lap-badge" class="font-mono-tech text-[9px] font-extrabold text-[#00e5ff] bg-[#00e5ff]/10 border border-[#00e5ff]/35 px-1.5 py-0.5">3L</span>
                    </div>
                    <span id="finish-standings-note" class="font-mono-tech text-[9px] text-[#8b9bb4]">
                        SINGLE-RACE STANDINGS · <span class="text-slate-300 font-bold">ACTIVE GRID</span>
                    </span>
                </div>

                <!-- Column Headers -->
                <div class="finish-lb-grid finish-lb-header px-2 py-1 text-[8px] sm:text-[9px] font-mono-tech font-extrabold text-[#8b9bb4] uppercase tracking-wider border-b border-white/10">
                    <span>RANK</span>
                    <span>DRIVER</span>
                    <span class="hidden sm:block">CAR DRIVEN</span>
                    <span class="text-right">TOTAL</span>
                    <span class="text-right">BEST LAP</span>
                    <span class="text-right hidden sm:block">TOP</span>
                </div>

                <!-- Scrollable Current-Race Rows -->
                <div id="finish-leaderboard-list" class="max-h-[240px] overflow-y-auto lb-scroll flex flex-col gap-1 pr-1">
                    <!-- Populated dynamically by src/ui/index.js -->
                </div>
            </div>

            <!-- Inline Driver Name + Global Submit Status Bar -->
            <div id="finish-submit-bar" class="bg-[#0b0e14]/85 border border-[#00e5ff]/35 px-2.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-1 min-w-0">
                    <span class="text-[#00e5ff] shrink-0">${ICONS.tag}</span>
                    <label for="finish-driver-input" class="font-display text-[9px] font-bold tracking-wider text-[#8b9bb4] shrink-0 uppercase">DRIVER</label>
                    <input id="finish-driver-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="ENTER DRIVER NAME" class="a8-lb-input flex-1 min-w-0 px-2 py-1" />
                </div>
                <span id="stat-lb-rank" class="font-mono-tech text-[10px] sm:text-xs font-extrabold text-[#ffb300] uppercase shrink-0">READY TO SUBMIT</span>
            </div>

            <!-- Post-Stage Actions -->
            <div id="finish-actions-row" class="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-0.5">
                <button id="btn-submit-score" class="a8-btn-submit sm:col-span-6 py-2.5 px-2 text-[10px] sm:text-[11px] leading-tight">
                    <span class="a8-unskew flex items-center justify-center gap-1.5">${ICONS.trophy}<span>SUBMIT SCORE TO GLOBAL LEADERBOARD</span></span>
                </button>
                <button id="btn-mp-rematch" type="button" class="hidden a8-btn-race sm:col-span-6 py-2.5 px-2 text-xs sm:text-sm">
                    <span class="a8-unskew flex items-center justify-center gap-1.5">${ICONS.refresh}<span>INSTANT REMATCH (1 LEFT)</span></span>
                </button>
                <button id="btn-restart-finish" class="a8-btn-race sm:col-span-3 py-2.5 text-xs sm:text-sm">
                    <span class="a8-unskew flex items-center justify-center gap-1.5">RETRY &#9654;</span>
                </button>
                <button id="btn-garage-finish" class="a8-btn-secondary sm:col-span-3 py-2.5 text-xs sm:text-sm">
                    <span class="a8-unskew">MAIN GARAGE</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         GRAPHICS & AUDIO SETTINGS MODAL OVERLAY
         ===================================================================== -->
    <div id="settings-overlay" class="fixed inset-0 z-40 hidden items-center justify-center bg-[#0b0e14]/82 backdrop-blur-sm p-3 sm:p-4 pointer-events-auto">
        <div id="settings-modal-card" class="a8-panel-solid border-t-2 border-t-[#00e5ff] max-w-md w-full max-h-[92vh] overflow-y-auto lb-scroll p-4 sm:p-5 flex flex-col gap-3.5">
            <!-- Header -->
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[#00e5ff]">${ICONS.settings}</span>
                    <div class="flex flex-col leading-tight">
                        <h2 class="font-display italic text-lg sm:text-xl font-black text-white tracking-wider uppercase">SETTINGS</h2>
                        <span class="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#8b9bb4] uppercase">AUDIO &amp; GRAPHICS</span>
                    </div>
                </div>
                <button id="btn-close-settings" type="button" title="Close Settings (Esc)" aria-label="Close Settings" class="a8-btn px-2.5 py-1.5 text-[10px]">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <div class="a8-hairline-h"></div>

            <!-- AUDIO SECTION -->
            <div class="flex flex-col gap-2.5">
                <div class="flex items-center justify-between">
                    <span class="font-display text-[10px] font-extrabold tracking-[0.18em] text-[#ff4d00] uppercase">AUDIO</span>
                    <span class="font-mono-tech text-[9px] text-[#8b9bb4]">LIVE DSP MIXER</span>
                </div>

                <!-- Master Sound Toggle -->
                <div class="a8-setting-row flex items-center justify-between gap-3 px-3 py-2">
                    <div class="flex flex-col leading-tight">
                        <span class="font-display text-[11px] font-bold tracking-wider text-white uppercase">MASTER SOUND</span>
                        <span class="font-mono-tech text-[9px] text-[#8b9bb4]">GLOBAL AUDIO OUTPUT (M)</span>
                    </div>
                    <button id="setting-master-mute" type="button" class="a8-btn is-active min-w-[76px] px-3 py-1.5 text-[10px]">
                        <span class="a8-unskew">ON</span>
                    </button>
                </div>

                <!-- Engine Volume Slider -->
                <div class="a8-setting-row flex flex-col gap-1.5 px-3 py-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-display text-[11px] font-bold tracking-wider text-white uppercase">ENGINE VOLUME</span>
                        <span id="setting-engine-vol-val" class="font-mono-tech text-[11px] font-extrabold text-[#00e5ff]">100%</span>
                    </div>
                    <input id="setting-engine-vol" type="range" min="0" max="100" step="1" value="100" aria-label="Engine Volume" class="a8-range w-full" />
                </div>

                <!-- Environment & SFX Volume Slider -->
                <div class="a8-setting-row flex flex-col gap-1.5 px-3 py-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-display text-[11px] font-bold tracking-wider text-white uppercase">ENVIRONMENT &amp; SFX</span>
                        <span id="setting-env-vol-val" class="font-mono-tech text-[11px] font-extrabold text-[#00e5ff]">100%</span>
                    </div>
                    <input id="setting-env-vol" type="range" min="0" max="100" step="1" value="100" aria-label="Environment and SFX Volume" class="a8-range w-full" />
                </div>
            </div>

            <div class="a8-hairline-h"></div>

            <!-- GRAPHICS SECTION -->
            <div class="flex flex-col gap-2.5">
                <div class="flex items-center justify-between">
                    <span class="font-display text-[10px] font-extrabold tracking-[0.18em] text-[#00e5ff] uppercase">GRAPHICS</span>
                    <span class="font-mono-tech text-[9px] text-[#8b9bb4]">RENDER &amp; TELEMETRY</span>
                </div>

                <!-- Quality Preset Selector -->
                <div class="a8-setting-row flex flex-col gap-2 px-3 py-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-display text-[11px] font-bold tracking-wider text-white uppercase">QUALITY PRESET</span>
                        <span class="font-mono-tech text-[9px] text-[#8b9bb4]">DPR · FOG · DETAIL</span>
                    </div>
                    <div class="grid grid-cols-3 gap-2">
                        <button type="button" data-gfx-quality="low" class="a8-btn a8-quality-btn py-1.5 text-[10px] sm:text-[11px]">
                            <span class="a8-unskew">LOW</span>
                        </button>
                        <button type="button" data-gfx-quality="medium" class="a8-btn a8-quality-btn is-active py-1.5 text-[10px] sm:text-[11px]">
                            <span class="a8-unskew">MEDIUM</span>
                        </button>
                        <button type="button" data-gfx-quality="high" class="a8-btn a8-quality-btn py-1.5 text-[10px] sm:text-[11px]">
                            <span class="a8-unskew">HIGH</span>
                        </button>
                    </div>
                </div>

                <!-- Shadows & FPS Toggles -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div class="a8-setting-row flex items-center justify-between gap-2 px-3 py-2">
                        <div class="flex flex-col leading-tight">
                            <span class="font-display text-[10px] sm:text-[11px] font-bold tracking-wider text-white uppercase">SHADOWS</span>
                            <span class="font-mono-tech text-[8px] text-[#8b9bb4]">SUN CASTING</span>
                        </div>
                        <button id="setting-shadows" type="button" class="a8-btn is-active min-w-[64px] px-2.5 py-1.5 text-[10px]">
                            <span class="a8-unskew">ON</span>
                        </button>
                    </div>

                    <div class="a8-setting-row flex items-center justify-between gap-2 px-3 py-2">
                        <div class="flex flex-col leading-tight">
                            <span class="font-display text-[10px] sm:text-[11px] font-bold tracking-wider text-white uppercase">FPS COUNTER</span>
                            <span class="font-mono-tech text-[8px] text-[#8b9bb4]">TOP HUD BADGE</span>
                        </div>
                        <button id="setting-show-fps" type="button" class="a8-btn min-w-[64px] px-2.5 py-1.5 text-[10px]">
                            <span class="a8-unskew">OFF</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         RELEASE CHANGELOG MODAL OVERLAY (V2.0 -> V1.2 -> V1.0)
         ===================================================================== -->
    <div id="changelog-overlay" class="fixed inset-0 z-40 hidden items-center justify-center bg-[#0b0e14]/84 backdrop-blur-sm p-2 sm:p-4 pointer-events-auto" role="dialog" aria-modal="true" aria-labelledby="changelog-modal-title">
        <div id="changelog-modal-card" class="a8-panel-solid border-t-2 border-t-[#00e5ff] max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden p-3 sm:p-5 gap-2.5 sm:gap-3">
            <!-- Pinned Header -->
            <div class="flex items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[#00e5ff]">${ICONS.history}</span>
                    <div class="flex flex-col leading-tight min-w-0">
                        <h2 id="changelog-modal-title" class="font-display italic text-lg sm:text-xl font-black text-white tracking-wider uppercase truncate">CHANGELOG</h2>
                        <span class="font-mono-tech text-[9px] font-bold tracking-[0.14em] text-[#8b9bb4] uppercase truncate">BORNEOTREK RELEASE HISTORY · V1.0 &#8594; V2.0</span>
                    </div>
                </div>
                <button id="btn-close-changelog" type="button" title="Close Changelog (Esc)" aria-label="Close Changelog" class="a8-btn px-2.5 py-1.5 text-[10px] shrink-0">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <!-- Pinned Version Filter Tabs -->
            <div id="changelog-tabs" class="grid grid-cols-4 gap-1.5 shrink-0">
                <button type="button" data-cl-version="all" class="a8-btn cl-tab-btn is-active py-1.5 text-[10px] sm:text-[11px]">
                    <span class="a8-unskew">ALL</span>
                </button>
                <button type="button" data-cl-version="2.0" class="a8-btn cl-tab-btn py-1.5 text-[10px] sm:text-[11px]">
                    <span class="a8-unskew">v2.0</span>
                </button>
                <button type="button" data-cl-version="1.2" class="a8-btn cl-tab-btn py-1.5 text-[10px] sm:text-[11px]">
                    <span class="a8-unskew">v1.2</span>
                </button>
                <button type="button" data-cl-version="1.0" class="a8-btn cl-tab-btn py-1.5 text-[10px] sm:text-[11px]">
                    <span class="a8-unskew">v1.0</span>
                </button>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- Scrollable Releases Body -->
            <div id="changelog-body" class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden lb-scroll pr-1 flex flex-col gap-3">
                ${changelogRenderReleasesHtml('all')}
            </div>
        </div>
    </div>

    <!-- =====================================================================
         FORCED LANDSCAPE OVERLAY (SMARTPHONE PORTRAIT LOCK GUARD)
         ===================================================================== -->
    <div id="rotate-overlay" class="fixed inset-0 z-[999] hidden flex-col items-center justify-center bg-[#0b0e14]/96 backdrop-blur-md p-6 text-center pointer-events-auto">
        <div class="a8-panel-solid border-t-2 border-t-[#ff4d00] max-w-sm w-full p-6 flex flex-col items-center gap-4">
            <div class="rotate-phone-anim text-[#00e5ff]">
                ${ICONS.rotatePhone}
            </div>
            <div class="flex flex-col gap-1.5">
                <span class="font-mono-tech text-[10px] font-bold tracking-[0.22em] text-[#ffb300] uppercase">LANDSCAPE MODE REQUIRED</span>
                <h2 class="font-display italic text-2xl font-black text-white tracking-wider uppercase">ROTATE YOUR PHONE</h2>
                <p class="font-mono-tech text-[11px] text-[#8b9bb4] leading-relaxed">
                    TURN YOUR DEVICE HORIZONTALLY FOR FULL BORNEOTREK COCKPIT &amp; MULTI-TOUCH CONTROLS.
                </p>
            </div>
            <button id="btn-lock-landscape" class="a8-btn-race py-2.5 text-xs">
                <span class="a8-unskew">LOCK LANDSCAPE &#9654;</span>
            </button>
        </div>
    </div>
`;
}
