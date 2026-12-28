import { SABAH_STAGES, WEATHER_PRESETS } from '../data/stages.js';
import { GATE_PACKS } from '../data/gatePacks.js';
import { CHANGELOG_RELEASES } from '../data/changelog.js';
import { EXTREME_GFX_WARNING_MESSAGE } from '../world/extremeGraphics.js';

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
    map: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
    weather: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`,
    history: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
    ghost: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/></svg>`,
    scholar: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
    wrench: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    edit: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    music: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    musicOff: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`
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
            if (kind === 'Improved' || kind === 'Changed') return 'is-improved';
            return 'is-fixed';
        };
        const latestVersion = (Array.isArray(CHANGELOG_RELEASES) && CHANGELOG_RELEASES[0])
            ? CHANGELOG_RELEASES[0].version
            : '4.2';
        const isLatest = rel.version === latestVersion;
        const sectionsHtml = rel.sections.map(sec => `
            <div class="cl-section flex flex-col gap-1.5">
                <div class="flex items-center gap-2">
                    <span class="cl-kind-badge ${kindClass(sec.kind)} text-[10px] font-bold tracking-wide px-2 py-0.5">${changelogEscHtml(sec.kind)}</span>
                    <span class="h-px flex-1 bg-white/10"></span>
                </div>
                <ul class="cl-item-list flex flex-col gap-1.5 pl-1">
                    ${sec.items.map(item => `
                        <li class="cl-item flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                            <span class="cl-bullet mt-1.5 w-1.5 h-1.5 shrink-0" style="background:${changelogEscHtml(rel.accent || '#06b6d4')};"></span>
                            <span class="min-w-0 break-words">
                                <strong class="text-white font-semibold">${changelogEscHtml(item.lead)}:</strong>
                                ${changelogEscHtml(item.text)}
                            </span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `).join('');

        return `
            <article class="cl-release-card flex flex-col gap-2.5 p-3.5 sm:p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2 min-w-0">
                        <span class="font-display italic text-base sm:text-lg font-extrabold tracking-wide uppercase" style="color:${changelogEscHtml(rel.accent || '#06b6d4')};">${changelogEscHtml(rel.tag)}</span>
                        <span class="cl-badge-pill ${isLatest ? 'is-latest' : ''} text-[10px] font-bold tracking-wide uppercase px-2 py-0.5">${changelogEscHtml(rel.badge)}</span>
                    </div>
                    <span class="font-mono-tech text-[11px] font-semibold text-slate-400">${changelogEscHtml(rel.date)}</span>
                </div>
                <h3 class="font-display text-sm sm:text-base font-bold tracking-wide text-white uppercase break-words">${changelogEscHtml(rel.title)}</h3>
                <p class="text-xs text-slate-300 leading-relaxed break-words">${changelogEscHtml(rel.summary)}</p>
                <div class="a8-hairline-h"></div>
                <div class="flex flex-col gap-2.5">
                    ${sectionsHtml}
                </div>
            </article>
        `;
    }).join('');
}

function uiSanitizeHex(raw, fallback = '#f97316') {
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
    const clean = uiSanitizeHex(hex, '#f97316').slice(1);
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function ui3BuildStageTrackSvg(stage) {
    const pts = stage && Array.isArray(stage.controlPts) ? stage.controlPts : null;
    if (!pts || pts.length < 3) {
        return `<svg class="ui3-stage-svg" viewBox="0 0 120 56" aria-hidden="true"><path d="M18,28 C18,12 42,10 64,14 C92,20 104,12 104,28 C104,44 80,46 56,42 C32,38 18,44 18,28 Z" fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="18" cy="28" r="2.8" fill="#06b6d4"/></svg>`;
    }
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pts.length; i++) {
        const x = Number(pts[i][0]) || 0;
        const z = Number(pts[i][2]) || 0;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
    }
    const w = 120;
    const h = 56;
    const pad = 8;
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
    const offX = (w - spanX * scale) * 0.5;
    const offZ = (h - spanZ * scale) * 0.5;
    const coords = pts.map(p => {
        const px = (offX + ((Number(p[0]) || 0) - minX) * scale).toFixed(1);
        const pz = (offZ + ((Number(p[2]) || 0) - minZ) * scale).toFixed(1);
        return [px, pz];
    });
    const d = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c[0]},${c[1]}`).join(' ') + ' Z';
    const start = coords[0];
    return `<svg class="ui3-stage-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">
        <path d="${d}" fill="none" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${start[0]}" cy="${start[1]}" r="2.8" fill="#06b6d4" stroke="#0b0f17" stroke-width="1"/>
    </svg>`;
}

export function getCarCardThumbSvg(vehicle, className = 'car-thumb-svg') {
    const v = vehicle || {};
    const bodyHex = uiSanitizeHex(v.colorHex || v.bodyColor, '#f97316');
    const roofHex = v.roofColor !== null && v.roofColor !== undefined
        ? uiSanitizeHex(v.roofColor, bodyHex)
        : bodyHex;
    const hasTwoTone = roofHex.toLowerCase() !== bodyHex.toLowerCase();
    const archetype = v.archetype || (v.cat === 'ute' ? 'ute' : (v.cat === 'suv' ? 'suv' : 'sedan'));
    const rimHex = v.caliperColor ? uiSanitizeHex(v.caliperColor, '#06b6d4') : '#94a3b8';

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
            { id: 'kundasang_hillclimb', shortName: 'KUNDASANG', name: 'KUNDASANG HIGHLAND CLIMB', badge: '4.8 KM · 180M CLIMB', description: 'Steep Kinabalu highland switchbacks climbing 180 m above the valley with 18% gradients & 1 mountain stream.' },
            { id: 'tongod_mud_trail', shortName: 'TONGOD MUD', name: 'TONGOD TIMBER MUD TRAIL', badge: '5.2 KM 4X4 MUD', description: 'Deep red laterite clay ruts, dense boulders & 4 river crossings.' }
        ];
    return list.map((s, i) => `
        <button type="button" data-stage-id="${s.id}" aria-pressed="${i === 0 ? 'true' : 'false'}" class="rs-choice-card rs-choice-stage ${i === 0 ? 'is-active' : ''} p-2 sm:p-2.5 text-left flex flex-col justify-between gap-1">
            <div class="flex items-center justify-between gap-2 w-full">
                <span class="text-[10px] font-semibold text-[#fb923c] tracking-wide">${s.badge || 'Sabah Stage'}</span>
            </div>
            <div class="w-full">
                ${ui3BuildStageTrackSvg(s)}
            </div>
            <div class="font-display italic text-sm font-extrabold text-white tracking-wide uppercase leading-tight">
                ${s.name || s.shortName}
            </div>
            <p class="rs-card-desc text-[10px] text-slate-400 leading-snug">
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
        const cond = w.rainEnabled ? 'Monsoon rain' : (w.id === 'morning_mist' ? 'Cool mist' : 'Clear dusk');
        return `
        <button type="button" data-weather-id="${w.id}" aria-pressed="${i === 0 ? 'true' : 'false'}" class="rs-choice-card rs-choice-weather ${i === 0 ? 'is-active' : ''} p-2 sm:p-2.5 text-left flex flex-col justify-between gap-1">
            <span class="font-mono-tech text-[10px] font-semibold text-[#22d3ee]">${gripPct}% grip · ${cond}</span>
            <div class="font-display italic text-sm font-extrabold text-white tracking-wide uppercase leading-tight">
                ${w.name || w.shortName}
            </div>
        </button>
        `;
    }).join('');
}

function uiBuildRaceLapsCardsHtml() {
    const choices = [
        { laps: 1, tag: 'Sprint' },
        { laps: 2, tag: 'Short' },
        { laps: 3, tag: 'Standard' },
        { laps: 5, tag: 'Endurance' }
    ];
    return choices.map(c => {
        const isDef = c.laps === 3;
        return `
        <button type="button" data-race-laps="${c.laps}" aria-pressed="${isDef ? 'true' : 'false'}" class="rs-choice-card rs-choice-laps ${isDef ? 'is-active' : ''} px-2.5 py-2 text-center flex flex-col items-center justify-center gap-0.5">
            <span class="font-display italic text-base sm:text-lg font-extrabold text-white tracking-wide leading-none">${c.laps} ${c.laps === 1 ? 'Lap' : 'Laps'}</span>
            <span class="text-[10px] font-semibold text-[#fbbf24]">${c.tag}</span>
        </button>
        `;
    }).join('');
}

function uiBuildRaceGatePackCardsHtml() {
    const list = Array.isArray(GATE_PACKS) && GATE_PACKS.length
        ? GATE_PACKS
        : [
            { id: 'math_junior', shortLabel: 'MATH JR', label: 'Junior Math (Add & Sub)', description: 'Quick 1-digit addition and positive subtraction.' },
            { id: 'math_senior', shortLabel: 'MATH SR', label: 'Senior Math (× ÷ Metric)', description: 'Times tables, clean division, and metric conversions.' },
            { id: 'english_grammar', shortLabel: 'ENGLISH', label: 'Year 5-6 English Grammar', description: 'Fast 3-choice tense, preposition, and agreement blanks.' },
            { id: 'science_y6', shortLabel: 'SAINS', label: 'Sains KSSR (Tahun 4-6)', description: 'Fotosintesis, daya geseran, sumber tenaga, dan gerhana.' }
        ];
    return list.map((g, i) => `
        <button type="button" data-gate-pack="${g.id}" aria-pressed="${i === 0 ? 'true' : 'false'}" class="rs-choice-card rs-choice-gatepack ${i === 0 ? 'is-active' : ''} px-2.5 py-2 text-left flex flex-col justify-between gap-0.5">
            <span class="font-display italic text-sm sm:text-base font-extrabold text-white tracking-wide uppercase leading-none">${g.shortLabel || g.label}</span>
            <span class="text-[10px] font-medium text-emerald-300 truncate">${g.label || g.shortLabel}</span>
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
            { id: 'science_y6', shortLabel: 'SAINS', label: 'Sains KSSR' }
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
            { id: 'science_y6', shortLabel: 'SAINS', label: 'Sains KSSR' }
        ];
    return list.map(g => `<option value="${g.id}">${g.shortLabel || g.label}</option>`).join('');
}

function EXTREME_GFX_buildQualitySelectorHtml(groupId) {
    const presets = [
        { id: 'low', label: 'LOW' },
        { id: 'medium', label: 'MEDIUM' },
        { id: 'high', label: 'HIGH' },
        { id: 'ultra', label: 'ULTRA' },
        { id: 'extreme', label: 'EXTREME' }
    ];
    return `<div id="${groupId}" class="extreme-gfx-selector-grid grid grid-cols-5 gap-1.5">
        ${presets.map(p => `
            <button type="button" data-gfx-quality="${p.id}" aria-pressed="${p.id === 'medium' ? 'true' : 'false'}" class="a8-btn a8-quality-btn ${p.id === 'extreme' ? 'a8-quality-btn-extreme' : ''} ${p.id === 'medium' ? 'is-active' : ''} py-1.5 px-1 text-[11px] sm:text-xs">
                <span class="a8-unskew">${p.label}</span>
            </button>
        `).join('')}
    </div>`;
}

export function getUITemplate() {
    return `    <div id="shockwave-vignette"></div>
    <div id="impact-flash"></div>

    <!-- COMPACT NON-BLOCKING FLAT METRO EXTREME PRE-ACTIVATION WARNING STRIP -->
    <div id="extreme-gfx-warning" class="fixed top-2 sm:top-3 left-1/2 -translate-x-1/2 z-[60] hidden w-[calc(100vw-16px)] max-w-2xl pointer-events-none" role="region" aria-live="polite" aria-label="EXTREME Graphics Preset Warning">
        <div id="extreme-gfx-warning-strip" class="extreme-gfx-warning-strip w-full px-3 py-2 sm:px-3.5 sm:py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 pointer-events-auto">
            <div class="flex items-center gap-2 min-w-0 flex-1">
                <span class="font-display italic text-xs font-black tracking-wider text-[#fbbf24] uppercase shrink-0">EXTREME</span>
                <span class="h-3.5 w-px bg-white/20 shrink-0"></span>
                <p id="extreme-gfx-warning-text" class="text-[11px] sm:text-xs text-slate-200 leading-snug min-w-0">
                    ${changelogEscHtml(EXTREME_GFX_WARNING_MESSAGE)}
                </p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0 ml-auto">
                <button id="btn-extreme-gfx-cancel" type="button" class="a8-btn-secondary px-2.5 py-1.5 text-xs">
                    <span>Cancel</span>
                </button>
                <button id="btn-extreme-gfx-confirm" type="button" class="a8-btn-race w-auto px-3 py-1.5 text-xs">
                    <span>Activate EXTREME</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         IN-RACE MOTORSPORT HUD + PROJECTOR SPECTATOR OVERLAY
         ===================================================================== -->
    <div id="hud-layer" class="fixed inset-0 z-10 hidden flex-col justify-between p-2.5 sm:p-4 pointer-events-none">

        <!-- HALF-SCREEN MULTI-TOUCH STEERING ZONES (TOUCH MODE ONLY) -->
        <div id="touch-steer-zones" class="hidden fixed inset-0 z-[1] grid-cols-2 pointer-events-none" aria-hidden="true">
            <div id="touch-zone-left" class="touch-steer-zone touch-steer-zone-left flex items-center justify-start">
                <div class="touch-steer-indicator flex flex-col items-center gap-1">
                    <div class="flex items-center -space-x-2 text-[#06b6d4]">
                        ${ICONS.chevLeft}${ICONS.chevLeft}
                    </div>
                    <span class="font-display italic text-[11px] font-bold tracking-[0.18em] text-[#67e8f9]/85">LEFT</span>
                </div>
            </div>
            <div id="touch-zone-right" class="touch-steer-zone touch-steer-zone-right flex items-center justify-end">
                <div class="touch-steer-indicator flex flex-col items-center gap-1">
                    <div class="flex items-center -space-x-2 text-[#06b6d4]">
                        ${ICONS.chevRight}${ICONS.chevRight}
                    </div>
                    <span class="font-display italic text-[11px] font-bold tracking-[0.18em] text-[#67e8f9]/85">RIGHT</span>
                </div>
            </div>
        </div>

        <!-- TOP HUD ROW -->
        <div class="relative z-20 w-full flex items-start justify-between gap-2">

            <!-- TOP LEFT: Borderless Position, Lap, Timer & Surface/Gate Pills -->
            <div id="hud-player-topleft" class="ui3-hud-topleft flex flex-col gap-1.5 min-w-0">
                <div class="flex items-center gap-2.5 sm:gap-3 px-1">
                    <div class="flex items-baseline gap-0.5">
                        <span id="hud-pos" class="font-display italic text-3xl sm:text-4xl font-black text-[#f97316] leading-none">6TH</span>
                        <span id="hud-total-racers" class="font-mono-tech text-xs font-semibold text-slate-300">/6</span>
                    </div>
                    <div class="h-7 w-px bg-white/15"></div>
                    <div class="flex flex-col leading-tight">
                        <div class="flex items-center gap-1.5">
                            <span id="hud-lap" class="font-display text-xs sm:text-sm font-bold text-white tracking-wide uppercase">LAP 1/3</span>
                            <span id="hud-cup-badge" class="hidden bg-[#f59e0b]/25 text-[#fbbf24] px-1.5 py-0.5 font-mono-tech text-[9px] font-extrabold uppercase">CUP S1/3</span>
                        </div>
                        <span id="hud-time" class="font-mono-tech text-xs sm:text-sm font-semibold text-[#22d3ee]">00:00.00</span>
                    </div>
                </div>

                <!-- Lightweight Surface & Gate Score Pills -->
                <div class="flex items-center gap-1.5 flex-wrap">
                    <div class="ui3-hud-pill px-2.5 py-0.5 flex items-center gap-1.5">
                        <span id="surface-dot" class="w-2 h-2 bg-[#f59e0b] inline-block shrink-0"></span>
                        <span id="hud-surface" class="text-[11px] font-semibold text-slate-200 truncate max-w-[125px] sm:max-w-none">Asphalt</span>
                    </div>
                    <div class="ui3-hud-pill px-2.5 py-0.5 flex items-center gap-1 text-[#22d3ee]">
                        ${ICONS.math}
                        <span id="hud-math-score" class="font-mono-tech text-[11px] font-bold text-white">0/0</span>
                        <span id="hud-gate-streak" class="hidden font-mono-tech text-[10px] font-extrabold text-[#fbbf24] ml-0.5">1X</span>
                    </div>
                </div>

                <!-- Sector / Gate Split-Time Delta Readout (~2.2s flash) -->
                <div id="hud-split-delta" class="hidden ui3-split-delta px-2.5 py-1 items-center gap-2">
                    <span id="hud-split-label" class="font-display italic text-[11px] font-bold tracking-wide text-slate-200 uppercase">S1 · BEST</span>
                    <span id="hud-split-val" class="font-mono-tech text-xs sm:text-sm font-extrabold text-emerald-300">-0.84s</span>
                </div>
            </div>

            <!-- TOP CENTER: Slim Frosted Nitro + HP/Fuel Bar + Shockwave 3X Overdrive -->
            <div class="flex flex-col items-center gap-1 shrink-0">
                <div id="bars-panel" class="a8-panel px-2.5 sm:px-3.5 py-1.5 sm:py-2 w-[36vw] min-w-[130px] sm:w-[270px] md:w-[300px] flex flex-col gap-1.5 shrink-0">
                    <div>
                        <div class="flex items-center justify-between text-[10px] sm:text-[11px] leading-none mb-1">
                            <span class="flex items-center gap-1 font-semibold text-[#22d3ee]">
                                ${ICONS.nitro}
                                <span id="nitro-label" class="truncate">Nitro</span>
                            </span>
                            <span id="nitro-pct" class="font-mono-tech font-bold text-white">40%</span>
                        </div>
                        <div class="a8-bar-track a8-bar-track-lg">
                            <div id="nitro-fill" class="a8-bar-fill a8-fill-cyan" style="width:40%;"></div>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <div class="flex items-center justify-between text-[10px] leading-none mb-1 text-emerald-400">
                                <span class="flex items-center gap-1 font-semibold">${ICONS.shield}</span>
                                <span id="health-pct" class="font-mono-tech font-bold text-slate-200">100%</span>
                            </div>
                            <div class="a8-bar-track a8-bar-track-sm">
                                <div id="health-fill" class="a8-bar-fill a8-fill-green" style="width:100%;"></div>
                            </div>
                        </div>

                        <div id="fuel-row" class="px-1 -mx-1 transition-colors">
                            <div class="flex items-center justify-between text-[10px] leading-none mb-1 text-[#fbbf24]">
                                <span class="flex items-center gap-1 font-semibold">
                                    ${ICONS.fuel}
                                    <span id="fuel-label" class="hidden sm:inline text-[10px]">Fuel</span>
                                </span>
                                <span id="fuel-pct" class="font-mono-tech font-bold text-slate-200">100%</span>
                            </div>
                            <div class="a8-bar-track a8-bar-track-sm">
                                <div id="fuel-fill" class="a8-bar-fill a8-fill-amber" style="width:100%;"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 3X+ Gate Streak Shockwave Overdrive Indicator -->
                <div id="hud-shockwave-banner" class="hidden w-[36vw] min-w-[130px] sm:w-[270px] md:w-[300px] flex-col px-2.5 py-1">
                    <div class="flex items-center justify-between gap-2">
                        <span id="hud-shockwave-label" class="font-display italic text-xs sm:text-sm font-black tracking-wider text-white uppercase">SHOCKWAVE 3X!</span>
                        <span id="hud-shockwave-timer" class="font-mono-tech text-[10px] sm:text-[11px] font-bold text-[#fde047]">IMMUNE · 3.0s</span>
                    </div>
                    <div class="w-full h-[2px] bg-white/20 mt-1">
                        <div id="hud-shockwave-fill" class="h-full bg-[#fde047]" style="width:100%;"></div>
                    </div>
                </div>
            </div>

            <!-- TOP RIGHT: Minimal Camera (C) & Pause (II) + Optional FPS Badge -->
            <div class="flex flex-col items-end gap-2 shrink-0 ml-auto">
                <div class="hud-quick-actions flex items-center gap-1.5 pointer-events-auto">
                    <button id="btn-cam" title="Camera (C)" aria-label="Cycle Camera Angle" class="a8-btn hud-quick-btn px-2.5 py-1.5 text-xs">
                        <span class="a8-unskew flex items-center gap-1.5">
                            ${ICONS.cam}
                            <span id="cam-mode-badge" class="font-mono-tech text-[10px] font-bold text-[#22d3ee] leading-none">CHASE</span>
                        </span>
                    </button>
                    <button id="btn-pause" title="Pause (Esc)" aria-label="Pause Race" class="a8-btn hud-quick-btn px-2.5 py-1.5 text-xs text-[#fb923c]">
                        <span class="a8-unskew">${ICONS.pause}</span>
                    </button>
                </div>

                <!-- Optional FPS Counter -->
                <div id="hud-fps-badge" class="hidden a8-tile a8-fps-badge px-2 py-0.5">
                    <span class="a8-unskew font-mono-tech text-[10px] font-bold">60 FPS</span>
                </div>

                <!-- Automatic One-Click Step-Down Pill when FPS tanks on EXTREME -->
                <div id="hud-extreme-stepdown" class="hidden extreme-gfx-hud-stepdown px-2 py-1 items-center gap-1.5 pointer-events-auto">
                    <span class="font-mono-tech text-[10px] font-bold text-[#fbbf24]">FPS LOW</span>
                    <button type="button" data-gfx-stepdown="ultra" class="a8-btn px-1.5 py-0.5 text-[10px] text-[#22d3ee]">
                        <span class="a8-unskew">ULTRA</span>
                    </button>
                    <button type="button" data-gfx-stepdown="high" class="a8-btn px-1.5 py-0.5 text-[10px] text-slate-200">
                        <span class="a8-unskew">HIGH</span>
                    </button>
                </div>
            </div>
        </div>

        <!-- PROJECTOR SPECTATOR BROADCAST OVERLAY (Shown ONLY in Spectator Mode) -->
        <div id="spectator-hud" class="hidden fixed inset-0 z-[18] pointer-events-none p-2.5 sm:p-4 flex-col justify-between">
            <div class="flex items-start justify-between gap-2 pr-0 sm:pr-44">
                <div class="flex flex-col gap-1.5 pointer-events-auto max-w-[260px] sm:max-w-[300px]">
                    <div class="a8-tile a8-tile-accent-orange px-3 py-1.5 flex items-center gap-2">
                        <span class="w-2 h-2 bg-[#f43f5e] animate-pulse shrink-0"></span>
                        <span class="font-display italic text-xs sm:text-sm font-extrabold text-white tracking-wide">TV BROADCAST</span>
                        <span class="text-white/25">·</span>
                        <span id="spec-stage-label" class="text-[11px] font-semibold text-[#22d3ee]">Borneo Loop</span>
                    </div>
                    <div class="a8-tile px-3 py-1 flex items-center justify-between gap-3">
                        <span id="spec-lap-time" class="font-mono-tech text-xs font-bold text-white">LAP 1/3 · 00:00.00</span>
                    </div>
                    <div id="spec-standings-tower" class="flex flex-col gap-1 mt-0.5 pointer-events-auto"></div>
                </div>

                <!-- Giant 6-Digit ROOM CODE Badge -->
                <div id="spec-room-badge" class="a8-panel-solid px-3 sm:px-4 py-1.5 sm:py-2 flex flex-col items-center mr-12 sm:mr-0">
                    <span class="text-[10px] font-semibold tracking-widest text-[#22d3ee] uppercase">Room Code</span>
                    <span id="spec-room-code" class="font-mono-tech text-xl sm:text-3xl font-extrabold tracking-[0.16em] text-white leading-tight">000 000</span>
                </div>
            </div>

            <!-- Bottom Broadcast Camera Bar -->
            <div class="flex flex-col items-center gap-1 pointer-events-auto mx-auto pb-0.5">
                <div id="spec-cam-bar" class="a8-panel px-2 py-1.5 flex items-center gap-1.5">
                    <button type="button" data-spec-cam="auto" class="a8-btn is-active px-3 py-1.5 text-xs">
                        <span class="a8-unskew flex items-center gap-1.5">${ICONS.tv}<span>TV Auto</span></span>
                    </button>
                    <button type="button" data-spec-cam="heli" class="a8-btn px-3 py-1.5 text-xs">
                        <span class="a8-unskew">Heli Cam</span>
                    </button>
                    <button type="button" data-spec-cam="driver" class="a8-btn px-3 py-1.5 text-xs">
                        <span class="a8-unskew flex items-center gap-1.5">${ICONS.cam}<span>Driver Cam</span></span>
                    </button>
                </div>
                <span class="text-[11px] font-medium text-slate-300 bg-[#0b0f17]/75 px-3 py-0.5">
                    Click standings tower or press 1–6 to follow a driver
                </span>
            </div>
        </div>

        <!-- CENTER COUNTDOWN + EVENT CALLOUTS -->
        <div class="relative z-[15] flex flex-col items-center justify-start flex-1 min-h-0 pointer-events-none pt-1 sm:pt-2">
            <div id="countdown-display" class="hidden mt-4 sm:mt-8 a8-panel-solid px-8 sm:px-11 py-2 sm:py-3 flex-col items-center gap-0.5">
                <span id="countdown-num" class="font-display italic text-6xl sm:text-8xl font-black text-white leading-none">3</span>
                <span id="countdown-sub" class="text-[11px] font-bold tracking-[0.2em] text-[#22d3ee] uppercase">Engines Ready</span>
            </div>
            <div id="event-banners" class="flex flex-col items-center gap-1.5 mt-2"></div>
        </div>

        <!-- UNOBSTRUCTED BOTTOM-CENTER MATH GATE POPUP -->
        <div id="math-popup-wrap" class="fixed left-1/2 -translate-x-1/2 bottom-24 lg:bottom-4 z-20 pointer-events-none flex justify-center w-auto max-w-[92vw]">
            <div id="math-popup" class="hidden flex-col a8-panel-solid min-w-[225px] sm:min-w-[290px] overflow-hidden">
                <div class="flex items-stretch">
                    <div class="bg-[#f97316] text-white px-3 py-2 flex items-center justify-center">
                        ${ICONS.math}
                    </div>
                    <div id="math-question-text" class="flex-1 px-4 py-1.5 font-display italic text-xl sm:text-2xl font-extrabold text-white tracking-wide text-center">
                        5 + 5 = ?
                    </div>
                </div>
                <div class="px-2.5 py-1.5 bg-[#0b0f17]/80">
                    <div class="a8-bar-track a8-bar-track-sm">
                        <div id="math-approach-bar" class="a8-bar-fill a8-fill-cyan" style="width:100%;"></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- BOTTOM HUD ROW: Bottom-Left 2D Minimap + Controls Hint / Touch Brake | SVG Speedometer / Touch Boost -->
        <div class="relative z-20 w-full flex items-end justify-between gap-2">
            <!-- Left: Live 2D Minimap + Touch Brake OR Auto-Fading Desktop Key Hints -->
            <div id="hud-bottom-left" class="flex flex-col items-start gap-1.5">
                <div id="minimap-panel" class="ui3-minimap-panel pointer-events-none p-1">
                    <canvas id="minimap-canvas" width="160" height="160" class="block"></canvas>
                </div>

                <div class="flex items-end gap-2">
                    <button id="touch-brake" aria-label="Brake or Reverse" class="touch-action-btn touch-btn-brake hidden flex-col items-center justify-center pointer-events-auto">
                        <span class="flex flex-col items-center leading-tight">
                            <span class="font-display italic text-sm font-black tracking-wider">BRAKE</span>
                            <span class="text-[10px] font-semibold opacity-80">Reverse</span>
                        </span>
                    </button>

                    <div id="desktop-key-hints" class="items-center gap-2.5 a8-tile px-3 py-1.5 text-[11px] text-slate-300">
                        <div class="flex items-center gap-2.5">
                            <span><kbd class="text-white font-semibold">WASD</kbd> / <kbd class="text-white font-semibold">Arrows</kbd> Drive</span>
                            <span class="text-white/20">·</span>
                            <span><kbd class="text-[#22d3ee] font-semibold">Space</kbd> Boost</span>
                            <span class="text-white/20">·</span>
                            <span><kbd class="text-white font-semibold">R</kbd> Recover</span>
                            <span class="text-white/20">·</span>
                            <span><kbd class="text-white font-semibold">C</kbd> Cam</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right: Inline SVG RPM/Speed Arc + Digital KM/H + Bottom-Right BOOST (Touch) -->
            <div class="flex items-end gap-2">
                <div id="hud-speed-cluster" class="flex flex-col items-end gap-1.5">
                    <div id="hud-auto-wrap" class="items-center gap-1.5 pointer-events-auto">
                        <button id="hud-auto-btn" type="button" title="Toggle Auto-Gas (Manual Steering)" aria-pressed="true" class="a8-btn is-active px-2.5 py-1 text-[11px]">
                            <span class="a8-unskew">
                                ${ICONS.pedal}
                                <span id="hud-auto-label">Auto-Gas: ON</span>
                            </span>
                        </button>
                    </div>

                    <div id="hud-speed-tile" class="ui3-speed-gauge flex items-center justify-center">
                        <svg class="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 160 112" aria-hidden="true">
                            <path d="M 42.85 97.17 A 48.5 48.5 0 1 1 117.15 97.17" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="6.5" stroke-linecap="round"/>
                            <path id="hud-rpm-arc" d="M 42.85 97.17 A 48.5 48.5 0 1 1 117.15 97.17" fill="none" stroke="#06b6d4" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="220" stroke-dashoffset="220"/>
                        </svg>
                        <div class="relative z-10 flex flex-col items-center justify-center pt-1">
                            <span id="hud-speed" class="font-display italic text-4xl font-black text-white leading-none tabular-nums">0</span>
                            <span class="text-[9px] font-bold tracking-widest text-[#22d3ee] mt-0.5">KM/H</span>
                            <div class="mt-0.5 px-2 py-0.5 bg-white/10">
                                <span id="hud-gear" class="font-display italic text-xs font-extrabold text-[#fb923c] leading-none">G1</span>
                            </div>
                        </div>
                    </div>

                    <div id="hud-boost-col" class="hidden sm:flex a8-tile px-2.5 py-1 flex-col w-[158px]">
                        <div class="flex justify-between items-center text-[10px] font-semibold mb-1">
                            <span id="hud-boost-tag" class="text-[#fbbf24]">Turbo</span>
                            <span id="hud-boost-val" class="font-mono-tech text-white">0%</span>
                        </div>
                        <div class="a8-bar-track a8-bar-track-sm">
                            <div id="hud-boost-bar" class="a8-bar-fill a8-fill-orange" style="width:0%;"></div>
                        </div>
                    </div>
                </div>

                <button id="touch-boost" aria-label="Activate Boost or Nitro" class="touch-action-btn touch-btn-boost hidden flex-col items-center justify-center pointer-events-auto relative overflow-hidden">
                    <span class="flex flex-col items-center leading-tight">
                        <span class="flex items-center gap-1 font-display italic text-sm font-black tracking-wider">
                            ${ICONS.nitro}
                            <span>BOOST</span>
                        </span>
                        <span id="touch-boost-sub" class="font-mono-tech text-[10px] font-semibold opacity-90">Nitro</span>
                    </span>
                    <span class="touch-boost-track">
                        <span id="touch-boost-bar" class="touch-boost-fill" style="width:40%;"></span>
                    </span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         VERSION 3.0 GARAGE OVERLAY (22 MALAYSIAN VEHICLES)
         ===================================================================== -->
    <div id="menu-overlay" class="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">

        <!-- CLEAN FLOATING TOP BAR -->
        <div class="garage-topbar w-full px-3 py-2 sm:px-5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
            <div class="flex items-center gap-2.5 min-w-0 shrink-0">
                <h1 class="font-display italic text-xl sm:text-2xl font-black tracking-wide leading-none uppercase">
                    <span class="text-white">BORNEO</span><span class="text-[#f97316]">TREK</span>
                </h1>
                <button id="app-version-badge" type="button" class="a8-version-badge a8-version-btn text-[11px] font-semibold text-[#22d3ee] bg-white/[0.08] px-2.5 py-1 shrink-0" title="View Changelog (v4.2 · v4.1 · v4.0 · v3.1 · v3.0 · v2.0 · v1.2 · v1.0)" aria-label="View Changelog Version 4.2 (Improve Graphics)">
                    <span class="inline-flex items-center gap-1">
                        <span>Version 4.2</span><span class="hidden xl:inline text-slate-300 font-normal">· Improve Graphics</span>
                        ${ICONS.history}
                    </span>
                </button>
            </div>

            <!-- Category Filter Pills -->
            <div class="flex items-center gap-1.5 order-3 sm:order-2 w-full sm:w-auto justify-center sm:justify-start">
                <button data-cat="all" class="cat-tab active px-2.5 sm:px-3 py-1.5 text-xs" title="All Vehicles">
                    <span class="a8-unskew flex items-center gap-1.5">
                        <span>All</span>
                        <span id="cat-count-all" class="cat-count">22</span>
                    </span>
                </button>
                <button data-cat="ute" class="cat-tab px-2.5 sm:px-3 py-1.5 text-xs" title="4x4 Pickups">
                    <span class="a8-unskew flex items-center gap-1.5">
                        ${ICONS.ute}
                        <span class="hidden md:inline">Ute</span>
                        <span id="cat-count-ute" class="cat-count">8</span>
                    </span>
                </button>
                <button data-cat="suv" class="cat-tab px-2.5 sm:px-3 py-1.5 text-xs" title="SUVs & EVs">
                    <span class="a8-unskew flex items-center gap-1.5">
                        ${ICONS.suv}
                        <span class="hidden md:inline">SUV</span>
                        <span id="cat-count-suv" class="cat-count">9</span>
                    </span>
                </button>
                <button data-cat="car" class="cat-tab px-2.5 sm:px-3 py-1.5 text-xs" title="Road Cars">
                    <span class="a8-unskew flex items-center gap-1.5">
                        ${ICONS.car}
                        <span class="hidden md:inline">Car</span>
                        <span id="cat-count-car" class="cat-count">5</span>
                    </span>
                </button>
            </div>

            <!-- Compact Icon Toggles -->
            <div class="garage-topbar-toggles flex items-center gap-1.5 order-2 sm:order-3">
                <button id="toggle-leaderboard" title="Track Leaderboard" class="a8-btn px-2.5 py-1.5 text-xs">
                    <span class="a8-unskew">
                        <span class="text-[#f59e0b]">${ICONS.trophy}</span>
                        <span class="hidden sm:inline font-mono-tech">Leaderboard</span>
                    </span>
                </button>
                <button id="toggle-auto" type="button" title="Toggle Auto-Gas (Manual Steering)" aria-pressed="true" class="a8-btn is-active px-2.5 py-1.5 text-xs">
                    <span class="a8-unskew">
                        ${ICONS.pedal}
                        <span id="auto-label" class="font-mono-tech">Auto-Gas: ON</span>
                    </span>
                </button>
                <button id="toggle-music-garage" type="button" title="Toggle Lobby Music" aria-label="Toggle Lobby Music" aria-pressed="true" class="a8-btn is-active px-2.5 py-1.5 text-xs">
                    <span id="garage-music-icon" class="a8-unskew">${ICONS.music}</span>
                </button>
                <button id="toggle-sound-garage" title="Mute Audio (M)" class="a8-btn px-2.5 py-1.5 text-xs">
                    <span id="garage-sound-icon" class="a8-unskew">${ICONS.soundOn}</span>
                </button>
                <button id="btn-fullscreen-garage" title="Fullscreen (F)" aria-label="Toggle Fullscreen" class="a8-btn px-2.5 py-1.5 text-xs">
                    <span id="garage-fs-icon" class="a8-unskew">${ICONS.fullscreenEnter}</span>
                </button>
                <button id="btn-settings-garage" title="Settings" aria-label="Open Settings" class="a8-btn px-2.5 py-1.5 text-xs">
                    <span class="a8-unskew">${ICONS.settings}</span>
                </button>
            </div>
        </div>

        <!-- MIDDLE SHOWCASE STAGE: Unclipped Leaderboard Drawer + Center 3D Car + Right Telemetry Card -->
        <div class="relative flex-1 flex items-end md:items-center justify-end gap-3 px-3 sm:px-5 py-1.5 min-h-0">

            <!-- LEFT FLOATING LEADERBOARD DRAWER (Collapsed by default) -->
            <div id="leaderboard-panel" class="a8-panel ui3-lb-drawer max-h-full pointer-events-auto hidden flex-col gap-2 p-3">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="text-[#f59e0b]">${ICONS.trophy}</span>
                        <h2 class="font-display italic text-base font-extrabold tracking-wide text-white uppercase truncate">LEADERBOARD</h2>
                        <span id="lb-count-badge" class="font-mono-tech text-[10px] font-bold text-[#22d3ee] bg-[#06b6d4]/15 px-1.5 py-0.5">0</span>
                        <span id="lb-sync-status" class="lb-status-pill lb-status-syncing text-[9px] font-bold px-1.5 py-0.5 uppercase shrink-0">Sync</span>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                        <button id="btn-refresh-leaderboard" title="Sync Online Leaderboard" class="a8-btn px-1.5 py-1 text-[10px] text-[#22d3ee]">
                            <span class="a8-unskew">${ICONS.refresh}</span>
                        </button>
                        <button id="btn-clear-leaderboard" title="Clear Local Cache" class="a8-btn px-1.5 py-1 text-[10px] text-rose-300">
                            <span class="a8-unskew">${ICONS.trash}</span>
                        </button>
                        <button id="btn-close-leaderboard" title="Collapse Leaderboard" class="a8-btn px-1.5 py-1 text-[10px]">
                            <span class="a8-unskew">${ICONS.close}</span>
                        </button>
                    </div>
                </div>

                <!-- Editable Driver Tag Row -->
                <div class="flex items-center gap-2 py-0.5">
                    <span class="text-[#22d3ee]" title="Driver Tag">${ICONS.tag}</span>
                    <span class="text-[11px] font-semibold text-slate-400 shrink-0">Driver</span>
                    <input id="driver-tag-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="SABAH_ACE" class="a8-lb-input flex-1 min-w-0 px-2 py-1" />
                </div>

                <!-- Lap Count Filter Tabs -->
                <div id="lb-lap-filters" class="grid grid-cols-5 gap-1">
                    <button data-lb-laps="all" class="lb-tab active py-1"><span class="a8-unskew">All</span></button>
                    <button data-lb-laps="1" class="lb-tab py-1"><span class="a8-unskew">1L</span></button>
                    <button data-lb-laps="2" class="lb-tab py-1"><span class="a8-unskew">2L</span></button>
                    <button data-lb-laps="3" class="lb-tab py-1"><span class="a8-unskew">3L</span></button>
                    <button data-lb-laps="5" class="lb-tab py-1"><span class="a8-unskew">5L</span></button>
                </div>

                <!-- Stage Filter Tabs -->
                <div id="lb-stage-filters" class="grid grid-cols-5 gap-1">
                    <button data-lb-stage="all" class="lb-tab lb-stage-tab active py-1 text-[10px]"><span class="a8-unskew">All</span></button>
                    <button data-lb-stage="borneo_classic" class="lb-tab lb-stage-tab py-1 text-[10px]"><span class="a8-unskew">Borneo</span></button>
                    <button data-lb-stage="kundasang_hillclimb" class="lb-tab lb-stage-tab py-1 text-[10px]"><span class="a8-unskew">Kundasang</span></button>
                    <button data-lb-stage="tongod_mud_trail" class="lb-tab lb-stage-tab py-1 text-[10px]"><span class="a8-unskew">Tongod</span></button>
                    <button data-lb-stage="offroad_forest" class="lb-tab lb-stage-tab py-1 text-[10px]"><span class="a8-unskew">Off Road</span></button>
                </div>

                <div class="a8-hairline-h"></div>

                <div id="leaderboard-list" class="flex-1 min-h-0 overflow-y-auto lb-scroll flex flex-col gap-1.5 pr-1"></div>
            </div>

            <!-- RIGHT: Sleek Frosted Telemetry Card -->
            <div id="selected-car-summary" class="a8-panel ml-auto w-[264px] md:w-[280px] lg:w-[308px] max-h-full overflow-y-auto lb-scroll pointer-events-auto flex flex-col gap-2 sm:gap-2.5 p-3 sm:p-3.5">
                <div class="flex flex-col gap-1">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-1.5">
                            <span id="sel-color-dot" class="w-4 h-2 inline-block" style="background:#7c7240;"></span>
                            <span id="sel-drivetrain" class="bg-[#06b6d4]/18 text-[#22d3ee] px-2 py-0.5 text-[10px] font-bold">
                                <span>4WD</span>
                            </span>
                            <span id="sel-power-tag" class="hidden bg-[#f59e0b]/18 text-[#fbbf24] px-1.5 py-0.5 text-[10px] font-bold">
                                <span>EV</span>
                            </span>
                        </div>
                        <span id="sel-chassis-idx" class="font-mono-tech text-[11px] font-bold text-slate-400">#01</span>
                    </div>
                    <h2 id="sel-name" class="font-display italic text-lg sm:text-xl font-extrabold text-white leading-tight tracking-wide uppercase">
                        TOYOTA HILUX 2.8 ROGUE
                    </h2>
                </div>

                <div class="a8-hairline-h"></div>

                <!-- 5 Sentence Case Telemetry Rows -->
                <div class="car-stats-grid flex flex-col gap-1.5 sm:gap-2">
                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#22d3ee]">
                                ${ICONS.speed}
                                <span class="text-[11px] font-medium text-slate-300">Top speed</span>
                            </span>
                            <span id="a8-val-top" class="font-mono-tech text-xs font-bold text-white">175 km/h</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-top" class="a8-bar-fill a8-fill-cyan" style="width:65%;"></div>
                        </div>
                    </div>

                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#fb923c]">
                                ${ICONS.stopwatch}
                                <span class="text-[11px] font-medium text-slate-300">0–100 km/h</span>
                            </span>
                            <span id="a8-val-accel" class="font-mono-tech text-xs font-bold text-white">10.0s</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-accel" class="a8-bar-fill a8-fill-orange" style="width:55%;"></div>
                        </div>
                    </div>

                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-emerald-400">
                                ${ICONS.road}
                                <span class="text-[11px] font-medium text-slate-300">On-road grip</span>
                            </span>
                            <span id="a8-val-road" class="font-mono-tech text-xs font-bold text-white">58</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-road" class="a8-bar-fill a8-fill-green" style="width:58%;"></div>
                        </div>
                    </div>

                    <div class="flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#fbbf24]">
                                ${ICONS.offroad}
                                <span class="text-[11px] font-medium text-slate-300">Off-road grip</span>
                            </span>
                            <span id="a8-val-offroad" class="font-mono-tech text-xs font-bold text-white">100</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-offroad" class="a8-bar-fill a8-fill-amber" style="width:100%;"></div>
                        </div>
                    </div>

                    <div class="car-stat-power flex flex-col gap-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="flex items-center gap-1.5 text-[#22d3ee]">
                                ${ICONS.power}
                                <span class="text-[11px] font-medium text-slate-300">Power</span>
                            </span>
                            <span id="a8-val-power" class="font-mono-tech text-[11px] font-bold text-white">201 HP · 500 Nm</span>
                        </div>
                        <div class="a8-bar-track">
                            <div id="a8-bar-power" class="a8-bar-fill a8-fill-cyan" style="width:60%;"></div>
                        </div>
                    </div>
                </div>

                <!-- Primary RACE + Multiplayer + Sabah Cup Action Buttons -->
                <div class="grid grid-cols-2 gap-2 mt-0.5">
                    <button id="btn-start-race" class="a8-btn-race py-2 sm:py-2.5 text-sm sm:text-base">
                        <span class="flex items-center justify-center gap-1.5">
                            <span>RACE</span>
                            <span class="text-xs leading-none">&#9654;</span>
                        </span>
                    </button>
                    <button id="btn-open-multiplayer" type="button" class="a8-btn-mp py-2 sm:py-2.5 text-xs sm:text-sm">
                        <span class="flex items-center justify-center gap-1.5">
                            ${ICONS.multiplayer}
                            <span>Multiplayer</span>
                        </span>
                    </button>
                </div>
                <button id="btn-start-sabah-cup" type="button" class="ui3-btn-cup py-1.5 sm:py-2 text-xs sm:text-sm">
                    <span class="flex items-center justify-center gap-1.5">
                        ${ICONS.trophy}
                        <span>SABAH CUP (3-STAGE)</span>
                    </span>
                </button>
            </div>
        </div>

        <!-- BOTTOM SLIM EVENT BAR + SINGLE-ROW HORIZONTAL CAR DOCK -->
        <div class="garage-selector-bar pointer-events-auto px-3 sm:px-5 pt-1.5 pb-2.5 flex flex-col gap-2">
            <!-- Slim Event Bar -->
            <button id="btn-open-race-setting" type="button" class="race-setting-launcher w-full flex flex-wrap items-center justify-between gap-2 px-3 py-1">
                <span class="flex items-center gap-2 shrink-0">
                    <span class="text-[#fb923c] shrink-0">${ICONS.flag}</span>
                    <span class="font-display italic text-xs sm:text-sm font-bold tracking-wide text-slate-200 uppercase">Event Setup</span>
                </span>

                <span class="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                    <span class="rs-summary-chip rs-summary-stage">
                        <span class="text-slate-400">Stage</span>
                        <strong id="rs-summary-stage">CLASSIC</strong>
                    </span>
                    <span class="text-white/20 text-xs">·</span>
                    <span class="rs-summary-chip rs-summary-weather">
                        <span class="text-slate-400">Weather</span>
                        <strong id="rs-summary-weather">DUSK</strong>
                    </span>
                    <span class="text-white/20 text-xs">·</span>
                    <span class="rs-summary-chip rs-summary-laps">
                        <span class="text-slate-400">Laps</span>
                        <strong id="rs-summary-laps">3 Laps</strong>
                    </span>
                    <span class="text-white/20 text-xs">·</span>
                    <span class="rs-summary-chip rs-summary-gate">
                        <span class="text-slate-400">Gates</span>
                        <strong id="rs-summary-gatepack">MATH JR</strong>
                    </span>
                    <span class="text-white/20 text-xs">·</span>
                    <span class="rs-summary-chip rs-summary-ghost">
                        <span class="text-slate-400">Ghost</span>
                        <strong id="rs-summary-ghost">MY BEST</strong>
                    </span>
                </span>

                <span class="rs-change-cta text-xs font-semibold text-[#fb923c] shrink-0">
                    Configure &#9656;
                </span>
            </button>

            <!-- Single-Row Horizontal Car Dock -->
            <div class="flex items-center gap-2">
                <button id="btn-prev-car" title="Previous Vehicle" aria-label="Previous Vehicle" class="a8-btn w-8 sm:w-9 h-[78px] sm:h-[82px] shrink-0">
                    <span class="a8-unskew">${ICONS.chevLeft}</span>
                </button>

                <div id="garage-cards" class="garage-scroll ui3-car-dock flex-1 py-0.5 px-0.5">
                    <!-- Populated dynamically with single-row car cards -->
                </div>

                <button id="btn-next-car" title="Next Vehicle" aria-label="Next Vehicle" class="a8-btn w-8 sm:w-9 h-[78px] sm:h-[82px] shrink-0">
                    <span class="a8-unskew">${ICONS.chevRight}</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         RACE SETUP MODAL OVERLAY (STAGE SVGs, WEATHER TINTS, LAPS, GATES)
         ===================================================================== -->
    <div id="race-setting-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0f17]/82 backdrop-blur-md p-2 sm:p-4 pointer-events-auto">
        <div id="race-setting-modal-card" class="a8-panel-solid max-w-3xl w-full max-h-[95dvh] overflow-y-auto lb-scroll p-3.5 sm:p-4 flex flex-col gap-2.5">
            <div class="flex items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="text-[#fb923c] shrink-0">${ICONS.flag}</span>
                    <div class="flex flex-col leading-tight">
                        <h2 class="font-display italic text-lg sm:text-xl font-black text-white tracking-wide uppercase">RACE SETUP</h2>
                        <span class="text-xs text-slate-400">Select Sabah rally stage, weather, race distance, and classroom gate pack</span>
                    </div>
                </div>
                <button id="btn-close-race-setting" type="button" title="Close Race Setup (Esc)" aria-label="Close Race Setup" class="a8-btn px-2.5 py-1.5 text-xs">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- 1. STAGE CHOICE (with inline SVG layout silhouettes) -->
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 text-xs font-semibold text-[#fb923c]">
                        ${ICONS.map}<span>Sabah rally stage</span>
                    </span>
                    <span class="text-[11px] text-slate-400">4 circuits</span>
                </div>
                <div id="race-stage-grid" class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    ${uiBuildRaceStageCardsHtml()}
                </div>
            </div>

            <!-- 2. WEATHER CHOICE (atmospheric tints) -->
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 text-xs font-semibold text-[#22d3ee]">
                        ${ICONS.weather}<span>Weather &amp; surface grip</span>
                    </span>
                    <span class="text-[11px] text-slate-400">Affects handling &amp; lighting</span>
                </div>
                <div id="race-weather-grid" class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    ${uiBuildRaceWeatherCardsHtml()}
                </div>
            </div>

            <!-- 3. LAPS CHOICE -->
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 text-xs font-semibold text-[#fbbf24]">
                        ${ICONS.flag}<span>Race distance</span>
                    </span>
                    <span class="text-[11px] text-slate-400">1 – 5 laps</span>
                </div>
                <div id="race-laps-grid" class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    ${uiBuildRaceLapsCardsHtml()}
                </div>
            </div>

            <!-- 4. MANDATORY GATE PACK CHOICE -->
            <div class="flex flex-col gap-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                        ${ICONS.math}<span>Classroom gate pack</span>
                    </span>
                    <div class="flex items-center gap-2">
                        <span id="rs-custom-pack-status" class="font-mono-tech text-[10px] text-slate-400">No custom pack</span>
                        <button id="btn-open-custom-pack-rs" type="button" class="a8-btn px-2 py-1 text-[11px] text-[#22d3ee]">
                            <span class="a8-unskew flex items-center gap-1">${ICONS.edit}<span>Edit Custom Pack</span></span>
                        </button>
                    </div>
                </div>
                <div id="race-gatepack-grid" class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    ${uiBuildRaceGatePackCardsHtml()}
                </div>
            </div>

            <!-- 5. TIME-TRIAL GHOST ("BEAT THE TEACHER") -->
            <div class="flex flex-col gap-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 text-xs font-semibold text-[#22d3ee]">
                        ${ICONS.ghost}<span>Time-trial ghost</span>
                    </span>
                    <span id="ghost-status-note" class="font-mono-tech text-[11px] text-slate-400">No personal best yet</span>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div id="ghost-mode-group" class="grid grid-cols-3 gap-1.5 flex-1 min-w-[210px]">
                        <button type="button" data-ghost-mode="off" aria-pressed="false" class="a8-btn py-1.5 px-2 text-xs">
                            <span class="a8-unskew">OFF</span>
                        </button>
                        <button type="button" data-ghost-mode="pb" aria-pressed="true" class="a8-btn is-active py-1.5 px-2 text-xs">
                            <span class="a8-unskew">MY BEST</span>
                        </button>
                        <button id="btn-ghost-mode-teacher" type="button" data-ghost-mode="imported" aria-pressed="false" class="a8-btn py-1.5 px-2 text-xs">
                            <span class="a8-unskew">TEACHER</span>
                        </button>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button id="btn-ghost-export" type="button" class="a8-btn py-1.5 px-2.5 text-xs text-[#22d3ee]">
                            <span class="a8-unskew">Export Ghost</span>
                        </button>
                        <button id="btn-ghost-import-toggle" type="button" class="a8-btn py-1.5 px-2.5 text-xs text-[#fbbf24]">
                            <span class="a8-unskew">Import Ghost</span>
                        </button>
                    </div>
                </div>
                <div id="ghost-io-bar" class="hidden flex-col gap-1.5 pt-1">
                    <div class="flex items-center gap-1.5">
                        <input id="ghost-code-input" type="text" autocomplete="off" spellcheck="false" placeholder="Paste teacher ghost code or JSON..." class="a8-lb-input flex-1 min-w-0 px-2.5 py-1.5 text-xs" />
                        <button id="btn-ghost-import-apply" type="button" class="a8-btn-submit w-auto px-3.5 py-1.5 text-xs shrink-0">
                            <span>LOAD</span>
                        </button>
                        <button id="btn-ghost-copy" type="button" class="a8-btn px-2.5 py-1.5 text-xs text-[#22d3ee] shrink-0">
                            <span class="a8-unskew">Copy</span>
                        </button>
                    </div>
                    <div id="ghost-io-feedback" class="hidden font-mono-tech text-[11px] text-[#22d3ee]"></div>
                </div>
            </div>

            <!-- 6. GRAPHICS QUALITY PRESET -->
            <div class="flex flex-col gap-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 text-xs font-semibold text-[#fb923c]">
                        ${ICONS.settings}<span>Graphics quality</span>
                    </span>
                    <span class="text-[11px] text-slate-400">Draw distance · Shadows · Foliage</span>
                </div>
                ${EXTREME_GFX_buildQualitySelectorHtml('race-quality-grid')}
                <div data-extreme-stepdown-bar class="hidden items-center justify-between gap-2 pt-0.5">
                    <span class="text-[11px] text-[#fbbf24] font-medium">EXTREME active · Drop if FPS lags:</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" data-gfx-stepdown="ultra" class="a8-btn px-2 py-1 text-[10px] text-[#22d3ee]">
                            <span class="a8-unskew">Step down &#8594; ULTRA</span>
                        </button>
                        <button type="button" data-gfx-stepdown="high" class="a8-btn px-2 py-1 text-[10px] text-slate-200">
                            <span class="a8-unskew">Step down &#8594; HIGH</span>
                        </button>
                    </div>
                </div>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <div class="flex items-center justify-end gap-2 shrink-0">
                <button id="btn-race-setting-done" type="button" class="a8-btn-race w-full sm:w-auto sm:min-w-[200px] py-2.5 px-5 text-sm">
                    <span class="flex items-center justify-center gap-2"><span>APPLY SETUP</span><span>&#9654;</span></span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         STARTING GRID OVERLAY (FULL-WIDTH 5 RIVAL CARDS P2-P6)
         ===================================================================== -->
    <div id="opponent-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0f17]/82 backdrop-blur-md p-2 sm:p-4 pointer-events-auto">
        <div id="opponent-modal-card" class="a8-panel-solid max-w-5xl w-full max-h-[95dvh] flex flex-col gap-2.5 p-3 sm:p-4 overflow-hidden">
            <div class="opp-header flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2.5 flex-wrap min-w-0">
                    <div class="flex items-center gap-2 shrink-0">
                        <h2 id="opp-modal-title" class="font-display italic text-lg sm:text-xl font-black text-white tracking-wide uppercase">STARTING GRID</h2>
                        <span id="opp-cup-badge" class="hidden bg-[#f59e0b]/20 text-[#fbbf24] px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase">3-STAGE CHAMPIONSHIP</span>
                    </div>

                    <div class="opp-driver-wrap flex items-center gap-1.5 py-0.5">
                        <span class="text-[#22d3ee] shrink-0">${ICONS.tag}</span>
                        <label for="opp-driver-input" class="text-[11px] font-semibold text-slate-300 shrink-0">Driver</label>
                        <input id="opp-driver-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="SABAH_ACE" class="a8-lb-input opp-driver-input w-28 sm:w-40 px-2 py-0.5 text-xs" />
                    </div>
                </div>

                <div class="flex items-center gap-2 flex-wrap">
                    <div class="flex items-center gap-1">
                        <span class="text-[11px] font-semibold text-[#fbbf24] mr-0.5">Gates</span>
                        <div id="opp-gate-packs" class="flex items-center gap-1 flex-wrap">
                            ${uiBuildGatePackPillsHtml()}
                        </div>
                    </div>
                    <span id="opp-player-pill" class="bg-white/[0.06] px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-slate-100">
                        <span>P1 · [01] HILUX ROGUE · 4WD</span>
                    </span>
                </div>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- Full-Width 5 Rival Cards (P2-P6) -->
            <div id="opponent-rows" class="opp-draft-grid flex-1 min-h-0 overflow-y-auto lb-scroll grid grid-cols-2 sm:grid-cols-5 gap-2 pr-0.5">
                <!-- Populated dynamically by src/ui/index.js -->
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- Bottom Actions -->
            <div class="opp-footer grid grid-cols-2 sm:grid-cols-12 gap-2 shrink-0">
                <button id="btn-opponents-back" type="button" class="a8-btn-secondary sm:col-span-4 py-2 px-3 text-xs">
                    <span class="flex items-center justify-center gap-1.5">${ICONS.chevLeft}<span>Back to Garage</span></span>
                </button>
                <button id="btn-opponents-random" type="button" class="a8-btn-secondary sm:col-span-4 py-2 px-3 text-xs text-[#22d3ee]">
                    <span class="flex items-center justify-center gap-1.5">${ICONS.refresh}<span>Re-Draft Grid</span></span>
                </button>
                <button id="btn-opponents-start" type="button" class="a8-btn-race col-span-2 sm:col-span-4 py-2 px-3 text-sm">
                    <span class="flex items-center justify-center gap-2"><span>START RACE</span><span class="text-xs leading-none">&#9654;</span></span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         MULTIPLAYER 6-PLAYER & TEACHER SPECTATOR LOBBY OVERLAY
         ===================================================================== -->
    <div id="multiplayer-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0f17]/82 backdrop-blur-md p-2 sm:p-4 pointer-events-auto">
        <div id="multiplayer-modal-card" class="a8-panel-solid max-w-4xl w-full max-h-[95dvh] flex flex-col gap-3 p-4 sm:p-5 overflow-y-auto lb-scroll">
            <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="text-[#22d3ee]">${ICONS.multiplayer}</span>
                    <h2 class="font-display italic text-lg sm:text-xl font-black text-white tracking-wide uppercase">MULTIPLAYER LOBBY</h2>
                    <span class="text-[11px] font-medium text-slate-400">
                        One-time room · 1 rematch · Auto-closes
                    </span>
                </div>
                <button id="btn-mp-close" type="button" aria-label="Close Multiplayer Lobby" class="a8-btn px-2.5 py-1.5 text-xs">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <!-- Driver Name Input -->
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5 shrink-0">
                <div class="flex items-center gap-2 flex-1 min-w-[210px]">
                    <span class="text-[#22d3ee] shrink-0">${ICONS.tag}</span>
                    <label for="mp-driver-input" class="text-xs font-semibold text-slate-300 shrink-0">Driver name</label>
                    <input id="mp-driver-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="SABAH_ACE" class="a8-lb-input flex-1 min-w-0 px-2.5 py-1 text-xs sm:text-sm" />
                </div>
                <span id="mp-your-car-pill" class="font-mono-tech text-xs font-semibold text-slate-400"></span>
            </div>

            <!-- Error Banner -->
            <div id="mp-error-banner" class="hidden bg-rose-950/70 text-rose-200 px-3 py-1.5 text-xs font-semibold"></div>

            <!-- PRE-ROOM SETUP VIEW (CREATE OR JOIN) -->
            <div id="mp-setup-view" class="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-0 min-h-0">
                <!-- CREATE ROOM COLUMN -->
                <div class="flex flex-col gap-2.5 sm:pr-5">
                    <div class="flex items-center justify-between">
                        <h3 class="font-display italic text-base font-extrabold text-white tracking-wide uppercase">CREATE ROOM</h3>
                        <span class="text-[11px] text-[#fb923c] font-semibold">Up to 6 racers</span>
                    </div>

                    <button id="mp-spectator-toggle" type="button" aria-pressed="false" class="a8-btn w-full justify-between px-3 py-2 text-xs">
                        <span class="a8-unskew flex items-center justify-between w-full gap-2">
                            <span class="flex items-center gap-1.5">${ICONS.tv}<span>Host as spectator (Projector TV)</span></span>
                            <span id="mp-spectator-state" class="font-mono-tech font-bold text-slate-400">OFF</span>
                        </span>
                    </button>

                    <div class="grid grid-cols-2 gap-2">
                        <label class="flex flex-col gap-1">
                            <span class="text-[11px] font-medium text-slate-400">Stage</span>
                            <select id="mp-create-stage" class="a8-opp-select w-full">${uiBuildStageOptionsHtml()}</select>
                        </label>
                        <label class="flex flex-col gap-1">
                            <span class="text-[11px] font-medium text-slate-400">Weather</span>
                            <select id="mp-create-weather" class="a8-opp-select w-full">${uiBuildWeatherOptionsHtml()}</select>
                        </label>
                        <label class="flex flex-col gap-1">
                            <span class="text-[11px] font-medium text-slate-400">Gate pack</span>
                            <select id="mp-create-gatepack" class="a8-opp-select w-full">${uiBuildGatePackOptionsHtml()}</select>
                        </label>
                        <label class="flex flex-col gap-1">
                            <span class="text-[11px] font-medium text-slate-400">Laps</span>
                            <select id="mp-create-laps" class="a8-opp-select w-full">
                                <option value="1">1 Lap</option>
                                <option value="2">2 Laps</option>
                                <option value="3" selected>3 Laps</option>
                                <option value="5">5 Laps</option>
                            </select>
                        </label>
                    </div>

                    <label class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-medium text-slate-400 shrink-0">AI Backfill</span>
                        <select id="mp-create-aicount" class="a8-opp-select w-40">
                            <option value="auto" selected>Auto (Fill to 6)</option>
                            <option value="0">0 (Humans Only)</option>
                            <option value="1">1 AI Bot</option>
                            <option value="2">2 AI Bots</option>
                            <option value="3">3 AI Bots</option>
                            <option value="4">4 AI Bots</option>
                            <option value="5">5 AI Bots</option>
                            <option value="6">6 AI Bots</option>
                        </select>
                    </label>

                    <button id="btn-open-custom-pack-mp" type="button" class="a8-btn w-full justify-between px-3 py-1.5 text-xs text-[#22d3ee]">
                        <span class="a8-unskew flex items-center justify-between w-full gap-2">
                            <span class="flex items-center gap-1.5">${ICONS.edit}<span>Custom Pack Builder</span></span>
                            <span id="mp-custom-pack-badge" class="font-mono-tech text-[10px] font-bold text-slate-400">NOT SET</span>
                        </span>
                    </button>

                    <button id="btn-mp-create" type="button" class="a8-btn-race py-2.5 text-sm mt-auto">
                        <span class="flex items-center justify-center gap-2"><span>CREATE ROOM</span><span>&#9654;</span></span>
                    </button>
                </div>

                <!-- JOIN ROOM COLUMN -->
                <div class="flex flex-col gap-2.5 sm:pl-5 sm:border-l sm:border-white/[0.08] pt-3 sm:pt-0 border-t sm:border-t-0 border-white/[0.08]">
                    <div class="flex items-center justify-between">
                        <h3 class="font-display italic text-base font-extrabold text-white tracking-wide uppercase">JOIN ROOM</h3>
                        <span class="text-[11px] text-[#22d3ee] font-semibold">6-digit PIN</span>
                    </div>
                    <p class="text-xs text-slate-400 leading-relaxed">
                        Enter the 6-digit room code shown on the host screen or projector TV.
                    </p>
                    <div class="flex flex-col gap-1.5 my-auto">
                        <label for="mp-join-code-input" class="text-xs font-semibold text-[#22d3ee]">Room code</label>
                        <input id="mp-join-code-input" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" spellcheck="false" placeholder="482915" class="a8-lb-input w-full py-2.5 px-3 text-center text-2xl sm:text-3xl font-bold tracking-[0.26em]" />
                    </div>
                    <button id="btn-mp-join" type="button" class="a8-btn-submit py-2.5 text-sm mt-auto">
                        <span class="flex items-center justify-center gap-2"><span>JOIN ROOM</span><span>&#9654;</span></span>
                    </button>
                </div>
            </div>

            <!-- ACTIVE ROOM VIEW (HIDDEN UNTIL JOINED/CREATED) -->
            <div id="mp-room-view" class="hidden flex-col gap-3 min-h-0">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
                    <div class="flex items-center gap-3">
                        <div class="flex flex-col leading-tight">
                            <span class="text-[10px] font-semibold tracking-wider text-[#22d3ee] uppercase">Room Code</span>
                            <span id="mp-room-code-display" class="font-mono-tech text-2xl sm:text-3xl font-extrabold tracking-[0.18em] text-white">000 000</span>
                        </div>
                        <button id="btn-mp-copy-code" type="button" class="a8-btn px-2.5 py-1.5 text-xs text-[#22d3ee]">
                            <span class="a8-unskew flex items-center gap-1.5">${ICONS.copy}<span id="mp-copy-label">Copy</span></span>
                        </button>
                    </div>
                    <div id="mp-room-meta" class="flex flex-wrap items-center gap-1.5 font-mono-tech text-[11px] font-semibold text-slate-200"></div>
                </div>

                <!-- Live 6-Slot Roster Grid -->
                <div id="mp-roster-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-2"></div>

                <!-- Lobby Actions -->
                <div class="grid grid-cols-2 sm:grid-cols-12 gap-2 pt-1">
                    <button id="btn-mp-leave" type="button" class="a8-btn-secondary sm:col-span-3 py-2.5 px-2 text-xs text-rose-300">
                        <span>Leave Lobby</span>
                    </button>
                    <button id="btn-mp-ready" type="button" class="a8-btn sm:col-span-4 py-2.5 px-2 text-xs">
                        <span class="a8-unskew">Ready</span>
                    </button>
                    <button id="btn-mp-start" type="button" class="a8-btn-race col-span-2 sm:col-span-5 py-2.5 px-3 text-sm">
                        <span class="flex items-center justify-center gap-2"><span>START RACE</span><span>&#9654;</span></span>
                    </button>
                    <div id="mp-wait-host-note" class="hidden col-span-2 sm:col-span-5 flex items-center justify-center text-xs font-semibold text-[#22d3ee] bg-[#06b6d4]/12 px-2 py-2">
                        Waiting for host to start...
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         PAUSE MODAL OVERLAY (Includes Audio, Fullscreen, Touch, Recover, Settings)
         ===================================================================== -->
    <div id="pause-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0f17]/78 backdrop-blur-md p-4">
        <div class="a8-panel-solid max-w-sm w-full p-5 flex flex-col gap-3.5">
            <div class="flex items-center justify-between">
                <h2 class="font-display italic text-2xl font-black text-white tracking-wide uppercase">PAUSED</h2>
                <span class="font-mono-tech text-[11px] font-semibold text-slate-400">Esc</span>
            </div>
            <div class="a8-hairline-h"></div>

            <!-- Moved In-Race Utilities Row -->
            <div class="grid grid-cols-4 gap-1.5">
                <button id="btn-sound" title="Audio (M)" aria-label="Toggle Sound" class="a8-btn py-2 text-xs flex-col gap-1">
                    <span id="sound-icon" class="a8-unskew">${ICONS.soundOn}</span>
                </button>
                <button id="btn-fullscreen-hud" title="Fullscreen (F)" aria-label="Toggle Fullscreen" class="a8-btn py-2 text-xs flex-col gap-1">
                    <span id="hud-fs-icon" class="a8-unskew">${ICONS.fullscreenEnter}</span>
                </button>
                <button id="btn-touch-toggle" title="Toggle Touch Controls" aria-label="Toggle Touch Controls" class="a8-btn py-2 text-xs flex-col gap-1">
                    <span class="a8-unskew">${ICONS.gamepad}</span>
                </button>
                <button id="btn-recover-hud" title="Reset Car to Track (R)" aria-label="Reset Car to Track" class="a8-btn py-2 text-xs text-[#fbbf24] flex-col gap-1">
                    <span class="a8-unskew">${ICONS.recover}</span>
                </button>
            </div>

            <div data-extreme-stepdown-bar class="hidden items-center justify-between gap-2 py-1 border-b border-white/[0.08]">
                <span class="text-[11px] font-semibold text-[#fbbf24]">EXTREME GFX</span>
                <div class="flex items-center gap-1.5">
                    <button type="button" data-gfx-stepdown="ultra" class="a8-btn px-2 py-1 text-[10px] text-[#22d3ee]">
                        <span class="a8-unskew">Step &#8594; ULTRA</span>
                    </button>
                    <button type="button" data-gfx-stepdown="high" class="a8-btn px-2 py-1 text-[10px] text-slate-200">
                        <span class="a8-unskew">Step &#8594; HIGH</span>
                    </button>
                </div>
            </div>

            <div class="flex flex-col gap-2">
                <button id="btn-resume" class="a8-btn-race py-2.5 text-base">
                    <span class="flex items-center gap-2">RESUME &#9654;</span>
                </button>
                <button id="btn-restart-pause" class="a8-btn-secondary py-2.5 text-xs sm:text-sm w-full">
                    <span>Restart Stage</span>
                </button>
                <button id="btn-settings-pause" type="button" class="a8-btn-secondary py-2.5 text-xs sm:text-sm w-full text-[#22d3ee]">
                    <span class="flex items-center justify-center gap-2">${ICONS.settings}<span>Settings</span></span>
                </button>
                <button id="btn-back-garage" class="a8-btn-secondary py-2.5 text-xs sm:text-sm w-full text-slate-300">
                    <span>Return to Garage</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         STAGE FINISH / RACE COMPLETE LEADERBOARD MODAL OVERLAY
         ===================================================================== -->
    <div id="finish-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0f17]/82 backdrop-blur-md p-3 sm:p-4">
        <div class="a8-panel-solid max-w-2xl w-full max-h-[92vh] overflow-y-auto lb-scroll p-4 sm:p-5 flex flex-col gap-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex flex-col gap-0.5 min-w-0">
                    <span id="finish-subtitle" class="text-[11px] font-semibold tracking-wider text-[#22d3ee] uppercase">BorneoTrek Stage Complete</span>
                    <div class="flex flex-wrap items-center gap-2">
                        <h2 id="finish-rank-title" class="font-display italic text-2xl sm:text-3xl font-black text-[#f97316] tracking-wide uppercase leading-none">
                            1ST PLACE!
                        </h2>
                        <span id="finish-scholar-badge" class="hidden ui3-scholar-badge px-2.5 py-0.5 font-display italic text-xs font-black tracking-wider uppercase inline-flex items-center gap-1">
                            ${ICONS.scholar}
                            <span>SCHOLAR · 100% GATES</span>
                        </span>
                    </div>
                </div>
                <div class="flex flex-col items-end gap-1 shrink-0">
                    <div class="flex items-center gap-1.5">
                        <button id="btn-finish-export-ghost" type="button" class="hidden a8-btn px-2.5 py-0.5 text-[11px] text-[#22d3ee]">
                            <span class="a8-unskew flex items-center gap-1">${ICONS.ghost}<span id="finish-export-ghost-label">Export Ghost</span></span>
                        </button>
                        <span id="finish-car-pill" class="bg-white/[0.06] px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-slate-200">
                            <span>[01] VEHICLE · 4WD</span>
                        </span>
                    </div>
                    <div class="flex items-center gap-2 font-mono-tech text-[11px] text-slate-400">
                        <span>Avg <strong id="stat-avg-speed" class="text-slate-200">0 km/h</strong></span>
                        <span class="text-white/20">·</span>
                        <span>Fuel <strong id="stat-fuel" class="text-[#fbbf24]">100% (0)</strong></span>
                    </div>
                </div>
            </div>

            <div class="a8-hairline-h"></div>

            <!-- Compact 4-Tile Telemetry Strip -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div class="bg-white/[0.04] px-3 py-2">
                    <div class="flex items-center gap-1 text-[#fb923c] text-[11px] font-semibold">
                        ${ICONS.stopwatch} <span>Total time</span>
                    </div>
                    <div id="stat-time" class="font-mono-tech text-sm sm:text-base font-bold text-white mt-0.5">00:00.00</div>
                </div>
                <div class="bg-white/[0.04] px-3 py-2">
                    <div class="flex items-center gap-1 text-[#22d3ee] text-[11px] font-semibold">
                        ${ICONS.flag} <span>Best lap</span>
                    </div>
                    <div id="stat-best-lap" class="font-mono-tech text-sm sm:text-base font-bold text-white mt-0.5">--:--.--</div>
                </div>
                <div class="bg-white/[0.04] px-3 py-2">
                    <div class="flex items-center gap-1 text-[#fbbf24] text-[11px] font-semibold">
                        ${ICONS.speed} <span>Top speed</span>
                    </div>
                    <div id="stat-speed" class="font-mono-tech text-sm sm:text-base font-bold text-white mt-0.5">0 km/h</div>
                </div>
                <div class="bg-white/[0.04] px-3 py-2">
                    <div class="flex items-center gap-1 text-emerald-400 text-[11px] font-semibold">
                        ${ICONS.math} <span>Gates</span>
                    </div>
                    <div id="stat-math" class="font-mono-tech text-sm sm:text-base font-bold text-white mt-0.5">0/0 (0%)</div>
                </div>
            </div>

            <!-- COLLAPSIBLE MISSED GATES REVIEW ACCORDION -->
            <div id="finish-missed-gates-section" class="hidden bg-rose-950/25 flex-col">
                <button id="btn-toggle-missed-gates" type="button" aria-expanded="false" class="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-white/5 transition-colors">
                    <span class="flex items-center gap-2 text-xs font-semibold text-rose-300">
                        ${ICONS.math}
                        <span id="missed-gates-label">Review missed gates (0)</span>
                    </span>
                    <span id="missed-gates-chevron" class="text-rose-300 transition-transform">${ICONS.chevDown}</span>
                </button>
                <div id="finish-missed-gates-body" class="hidden border-t border-white/[0.08] p-2.5 flex flex-col gap-1.5 max-h-[170px] overflow-y-auto lb-scroll"></div>
            </div>

            <!-- CURRENT RACE STANDINGS -->
            <div id="finish-leaderboard-section" class="flex flex-col gap-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5">
                        <span class="text-[#f59e0b]">${ICONS.trophy}</span>
                        <h3 class="font-display italic text-sm sm:text-base font-extrabold tracking-wide text-white uppercase">RACE STANDINGS</h3>
                        <span id="finish-lb-lap-badge" class="font-mono-tech text-[10px] font-bold text-[#22d3ee] bg-[#06b6d4]/15 px-2 py-0.5">3L</span>
                    </div>
                    <span id="finish-standings-note" class="text-[11px] text-slate-400">
                        Single-race standings · <span class="text-slate-200 font-semibold">Active grid</span>
                    </span>
                </div>

                <div class="finish-lb-grid finish-lb-header px-2 py-1 text-[10px] font-semibold text-slate-400 border-b border-white/[0.08]">
                    <span>Rank</span>
                    <span>Driver</span>
                    <span class="hidden sm:block">Vehicle</span>
                    <span class="text-right">Total</span>
                    <span class="text-right">Best lap</span>
                    <span class="text-right hidden sm:block">Top</span>
                </div>

                <div id="finish-leaderboard-list" class="max-h-[240px] overflow-y-auto lb-scroll flex flex-col gap-1 pr-1"></div>
            </div>

            <!-- Inline Driver Name + Global Submit Status Bar -->
            <div id="finish-submit-bar" class="border-t border-white/[0.08] pt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-1 min-w-0">
                    <span class="text-[#22d3ee] shrink-0">${ICONS.tag}</span>
                    <label for="finish-driver-input" class="text-xs font-semibold text-slate-300 shrink-0">Driver</label>
                    <input id="finish-driver-input" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Enter driver name" class="a8-lb-input flex-1 min-w-0 px-2.5 py-1" />
                </div>
                <span id="stat-lb-rank" class="font-mono-tech text-xs font-bold text-[#fbbf24] shrink-0">Ready to submit</span>
            </div>

            <!-- Post-Stage Actions -->
            <div id="finish-actions-row" class="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-0.5">
                <button id="btn-submit-score" class="a8-btn-submit sm:col-span-6 py-2.5 px-2 text-xs leading-tight">
                    <span class="flex items-center justify-center gap-1.5">${ICONS.trophy}<span>SUBMIT TO LEADERBOARD</span></span>
                </button>
                <button id="btn-mp-rematch" type="button" class="hidden a8-btn-race sm:col-span-6 py-2.5 px-2 text-sm">
                    <span class="flex items-center justify-center gap-1.5">${ICONS.refresh}<span>INSTANT REMATCH (1 LEFT)</span></span>
                </button>
                <button id="btn-restart-finish" class="a8-btn-race sm:col-span-3 py-2.5 text-sm">
                    <span class="flex items-center justify-center gap-1.5">RETRY &#9654;</span>
                </button>
                <button id="btn-garage-finish" class="a8-btn-secondary sm:col-span-3 py-2.5 text-xs sm:text-sm">
                    <span>Main Garage</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         GRAPHICS & AUDIO SETTINGS MODAL OVERLAY (THIN SLIDERS)
         ===================================================================== -->
    <div id="settings-overlay" class="fixed inset-0 z-40 hidden items-center justify-center bg-[#0b0f17]/80 backdrop-blur-md p-3 sm:p-4 pointer-events-auto">
        <div id="settings-modal-card" class="a8-panel-solid max-w-md w-full max-h-[92vh] overflow-y-auto lb-scroll p-4 sm:p-5 flex flex-col gap-3.5">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[#22d3ee]">${ICONS.settings}</span>
                    <div class="flex flex-col leading-tight">
                        <h2 class="font-display italic text-xl font-black text-white tracking-wide uppercase">SETTINGS</h2>
                        <span class="text-[11px] text-slate-400">Audio mixer &amp; render quality</span>
                    </div>
                </div>
                <button id="btn-close-settings" type="button" title="Close Settings (Esc)" aria-label="Close Settings" class="a8-btn px-2.5 py-1.5 text-xs">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <div class="a8-hairline-h"></div>

            <!-- AUDIO SECTION -->
            <div class="flex flex-col">
                <div class="flex items-center justify-between pb-1.5">
                    <span class="text-xs font-semibold text-[#fb923c]">Audio</span>
                    <span class="text-[11px] text-slate-400">Live DSP mixer</span>
                </div>

                <div class="flex items-center justify-between gap-3 py-2 border-b border-white/[0.06]">
                    <div class="flex flex-col leading-tight">
                        <span class="text-xs font-semibold text-white">Master sound</span>
                        <span class="text-[11px] text-slate-400">Global audio output (M)</span>
                    </div>
                    <button id="setting-master-mute" type="button" class="a8-btn is-active min-w-[74px] px-3 py-1.5 text-xs">
                        <span class="a8-unskew">ON</span>
                    </button>
                </div>

                <div class="flex flex-col gap-2 py-2.5 border-b border-white/[0.06]">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-white">Engine volume</span>
                        <span id="setting-engine-vol-val" class="font-mono-tech text-xs font-bold text-[#22d3ee]">100%</span>
                    </div>
                    <input id="setting-engine-vol" type="range" min="0" max="100" step="1" value="100" aria-label="Engine Volume" class="a8-range w-full" />
                </div>

                <div class="flex flex-col gap-2 py-2.5 border-b border-white/[0.06]">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-white">Environment &amp; SFX</span>
                        <span id="setting-env-vol-val" class="font-mono-tech text-xs font-bold text-[#22d3ee]">100%</span>
                    </div>
                    <input id="setting-env-vol" type="range" min="0" max="100" step="1" value="100" aria-label="Environment and SFX Volume" class="a8-range w-full" />
                </div>

                <div class="flex items-center justify-between gap-3 py-2 border-b border-white/[0.06]">
                    <div class="flex flex-col leading-tight">
                        <span class="text-xs font-semibold text-white">Lobby music</span>
                        <span class="text-[11px] text-slate-400">Garage, Setup, Lobby &amp; Cup</span>
                    </div>
                    <button id="setting-lobby-music" type="button" aria-pressed="true" class="a8-btn is-active min-w-[74px] px-3 py-1.5 text-xs">
                        <span class="a8-unskew">ON</span>
                    </button>
                </div>

                <div class="flex flex-col gap-2 pt-2.5 pb-1">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-white">Lobby music volume</span>
                        <span id="setting-music-vol-val" class="font-mono-tech text-xs font-bold text-[#22d3ee]">65%</span>
                    </div>
                    <input id="setting-music-vol" type="range" min="0" max="100" step="1" value="65" aria-label="Lobby Music Volume" class="a8-range w-full" />
                </div>
            </div>

            <div class="a8-hairline-h"></div>

            <!-- GRAPHICS SECTION -->
            <div class="flex flex-col">
                <div class="flex items-center justify-between pb-1.5">
                    <span class="text-xs font-semibold text-[#22d3ee]">Graphics</span>
                    <span class="text-[11px] text-slate-400">Render &amp; telemetry</span>
                </div>

                <div class="flex flex-col gap-2 py-2 border-b border-white/[0.06]">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-white">Quality preset</span>
                        <span class="text-[11px] text-slate-400">DPR · Draw · Foliage</span>
                    </div>
                    ${EXTREME_GFX_buildQualitySelectorHtml('settings-quality-grid')}
                    <div data-extreme-stepdown-bar class="hidden items-center justify-between gap-2 pt-1">
                        <span class="text-[11px] text-[#fbbf24] font-medium">EXTREME active · Quick step-down:</span>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" data-gfx-stepdown="ultra" class="a8-btn px-2 py-1 text-[10px] text-[#22d3ee]">
                                <span class="a8-unskew">ULTRA</span>
                            </button>
                            <button type="button" data-gfx-stepdown="high" class="a8-btn px-2 py-1 text-[10px] text-slate-200">
                                <span class="a8-unskew">HIGH</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5">
                    <div class="flex items-center justify-between gap-2 py-1">
                        <div class="flex flex-col leading-tight">
                            <span class="text-xs font-semibold text-white">Shadows</span>
                            <span class="text-[10px] text-slate-400">Sun casting</span>
                        </div>
                        <button id="setting-shadows" type="button" class="a8-btn is-active min-w-[60px] px-2.5 py-1 text-xs">
                            <span class="a8-unskew">ON</span>
                        </button>
                    </div>

                    <div class="flex items-center justify-between gap-2 py-1 sm:pl-3 sm:border-l sm:border-white/[0.06]">
                        <div class="flex flex-col leading-tight">
                            <span class="text-xs font-semibold text-white">FPS counter</span>
                            <span class="text-[10px] text-slate-400">Top HUD badge</span>
                        </div>
                        <button id="setting-show-fps" type="button" class="a8-btn min-w-[60px] px-2.5 py-1 text-xs">
                            <span class="a8-unskew">OFF</span>
                        </button>
                    </div>
                </div>

                <div class="flex items-center justify-between gap-3 pt-2.5 mt-2 border-t border-white/[0.06]">
                    <div class="flex flex-col leading-tight">
                        <span class="text-xs font-semibold text-white">Auto-Gas</span>
                        <span class="text-[10px] text-slate-400">Throttle only · 100% manual steering</span>
                    </div>
                    <button id="setting-auto-gas" type="button" aria-pressed="true" class="a8-btn is-active min-w-[60px] px-2.5 py-1 text-xs">
                        <span class="a8-unskew">ON</span>
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         RELEASE CHANGELOG MODAL OVERLAY (V4.2 -> V4.1 -> V4.0 -> V3.1 -> V3.0 -> V2.0 -> V1.2 -> V1.0)
         ===================================================================== -->
    <div id="changelog-overlay" class="fixed inset-0 z-40 hidden items-center justify-center bg-[#0b0f17]/82 backdrop-blur-md p-2 sm:p-4 pointer-events-auto" role="dialog" aria-modal="true" aria-labelledby="changelog-modal-title">
        <div id="changelog-modal-card" class="a8-panel-solid max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden p-3.5 sm:p-5 gap-2.5 sm:gap-3">
            <div class="flex items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[#22d3ee]">${ICONS.history}</span>
                    <div class="flex flex-col leading-tight min-w-0">
                        <h2 id="changelog-modal-title" class="font-display italic text-xl font-black text-white tracking-wide uppercase truncate">CHANGELOG</h2>
                        <span class="text-[11px] text-slate-400 truncate">BorneoTrek release history · v1.0 &#8594; v4.2</span>
                    </div>
                </div>
                <button id="btn-close-changelog" type="button" title="Close Changelog (Esc)" aria-label="Close Changelog" class="a8-btn px-2.5 py-1.5 text-xs shrink-0">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <div id="changelog-tabs" class="grid grid-cols-3 sm:grid-cols-9 gap-1.5 shrink-0">
                <button type="button" data-cl-version="all" class="a8-btn cl-tab-btn is-active py-1.5 text-xs">
                    <span class="a8-unskew">All</span>
                </button>
                <button type="button" data-cl-version="4.2" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v4.2</span>
                </button>
                <button type="button" data-cl-version="4.1" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v4.1</span>
                </button>
                <button type="button" data-cl-version="4.0" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v4.0</span>
                </button>
                <button type="button" data-cl-version="3.1" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v3.1</span>
                </button>
                <button type="button" data-cl-version="3.0" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v3.0</span>
                </button>
                <button type="button" data-cl-version="2.0" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v2.0</span>
                </button>
                <button type="button" data-cl-version="1.2" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v1.2</span>
                </button>
                <button type="button" data-cl-version="1.0" class="a8-btn cl-tab-btn py-1.5 text-xs">
                    <span class="a8-unskew">v1.0</span>
                </button>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <div id="changelog-body" class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden lb-scroll pr-1 flex flex-col gap-3">
                ${changelogRenderReleasesHtml('all')}
            </div>
        </div>
    </div>

    <!-- =====================================================================
         CUSTOM TEACHER QUESTION PACK BUILDER (#custom-pack-overlay)
         ===================================================================== -->
    <div id="custom-pack-overlay" class="fixed inset-0 z-40 hidden items-center justify-center bg-[#0b0f17]/84 backdrop-blur-md p-2 sm:p-4 pointer-events-auto" role="dialog" aria-modal="true" aria-labelledby="custom-pack-title">
        <div id="custom-pack-modal-card" class="a8-panel-solid max-w-2xl w-full max-h-[94dvh] flex flex-col gap-2.5 p-3.5 sm:p-5 overflow-y-auto lb-scroll">
            <div class="flex items-center justify-between gap-2 shrink-0">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="text-[#22d3ee] shrink-0">${ICONS.edit}</span>
                    <div class="flex flex-col leading-tight min-w-0">
                        <div class="flex items-center gap-2">
                            <h2 id="custom-pack-title" class="font-display italic text-lg sm:text-xl font-black text-white tracking-wide uppercase truncate">CUSTOM TEACHER PACK</h2>
                            <span id="custom-pack-count-badge" class="font-mono-tech text-[10px] font-bold px-2 py-0.5 bg-[#06b6d4]/18 text-[#22d3ee] shrink-0">0 / 30</span>
                        </div>
                        <span class="text-[11px] text-slate-400">6–30 questions · Format: Question | Correct Answer | Wrong Option</span>
                    </div>
                </div>
                <button id="btn-close-custom-pack" type="button" title="Close Custom Pack Builder (Esc)" aria-label="Close Custom Pack Builder" class="a8-btn px-2.5 py-1.5 text-xs shrink-0">
                    <span class="a8-unskew">${ICONS.close}</span>
                </button>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <div class="flex flex-col gap-1 shrink-0">
                <label for="custom-pack-title-input" class="text-[11px] font-semibold text-[#fb923c]">Pack Title</label>
                <input id="custom-pack-title-input" type="text" maxlength="36" autocomplete="off" spellcheck="false" placeholder="e.g. YEAR 5 SABAH SCIENCE" class="a8-lb-input w-full px-2.5 py-1.5 text-xs sm:text-sm" />
            </div>

            <div class="flex flex-col gap-1 flex-1 min-h-0">
                <div class="flex items-center justify-between gap-2">
                    <label for="custom-pack-lines-input" class="text-[11px] font-semibold text-[#22d3ee]">Questions (one per line)</label>
                    <span class="font-mono-tech text-[10px] text-slate-400">Concise text for fast classroom Wi-Fi sync</span>
                </div>
                <textarea id="custom-pack-lines-input" rows="8" spellcheck="false" placeholder="Capital of Sabah? | Kota Kinabalu | Sandakan&#10;7 × 8 = ? | 56 | 54&#10;Force pulling us down | Gravity | Friction" class="ui3-metro-textarea w-full flex-1 min-h-[150px] p-2.5 text-xs leading-relaxed"></textarea>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-1.5 shrink-0">
                <div class="flex flex-wrap items-center gap-1.5">
                    <button id="btn-custom-pack-sample" type="button" class="a8-btn px-2.5 py-1.5 text-xs text-[#fbbf24]">
                        <span class="a8-unskew">Load Sample</span>
                    </button>
                    <button id="btn-custom-pack-export" type="button" class="a8-btn px-2.5 py-1.5 text-xs text-[#22d3ee]">
                        <span class="a8-unskew">Export JSON</span>
                    </button>
                    <button id="btn-custom-pack-import-toggle" type="button" class="a8-btn px-2.5 py-1.5 text-xs">
                        <span class="a8-unskew">Import JSON</span>
                    </button>
                    <button id="btn-custom-pack-file" type="button" class="a8-btn px-2.5 py-1.5 text-xs">
                        <span class="a8-unskew">File .JSON</span>
                    </button>
                    <input id="custom-pack-file-input" type="file" accept=".json,application/json" class="hidden" />
                </div>
                <button id="btn-custom-pack-clear" type="button" class="a8-btn px-2.5 py-1.5 text-xs text-rose-300">
                    <span class="a8-unskew">Clear</span>
                </button>
            </div>

            <div id="custom-pack-json-bar" class="hidden flex-col gap-1.5 shrink-0">
                <div class="flex items-center gap-1.5">
                    <input id="custom-pack-json-input" type="text" autocomplete="off" spellcheck="false" placeholder="Paste custom pack JSON here..." class="a8-lb-input flex-1 min-w-0 px-2.5 py-1.5 text-xs" />
                    <button id="btn-custom-pack-json-apply" type="button" class="a8-btn-submit w-auto px-3.5 py-1.5 text-xs shrink-0">
                        <span>LOAD</span>
                    </button>
                    <button id="btn-custom-pack-json-copy" type="button" class="a8-btn px-2.5 py-1.5 text-xs text-[#22d3ee] shrink-0">
                        <span class="a8-unskew">Copy</span>
                    </button>
                </div>
            </div>

            <div id="custom-pack-feedback" class="hidden font-mono-tech text-[11px] text-[#22d3ee] shrink-0"></div>

            <div class="a8-hairline-h shrink-0"></div>

            <div class="flex items-center justify-end gap-2 shrink-0">
                <button id="btn-custom-pack-cancel" type="button" class="a8-btn-secondary px-4 py-2 text-xs">
                    <span>Cancel</span>
                </button>
                <button id="btn-custom-pack-save" type="button" class="a8-btn-race w-auto min-w-[210px] px-5 py-2 text-sm">
                    <span class="flex items-center justify-center gap-2"><span>SAVE &amp; USE CUSTOM PACK</span><span>&#9654;</span></span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         SABAH CUP SERVICE PARK OVERLAY (#service-park-overlay)
         ===================================================================== -->
    <div id="service-park-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0f17]/84 backdrop-blur-md p-2 sm:p-4 pointer-events-auto" role="dialog" aria-modal="true">
        <div id="service-park-modal-card" class="a8-panel-solid max-w-4xl w-full max-h-[94dvh] flex flex-col gap-3 p-3.5 sm:p-5 overflow-y-auto lb-scroll">
            <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div class="flex flex-col gap-0.5 min-w-0">
                    <div class="flex items-center gap-2">
                        <span class="text-[#fb923c]">${ICONS.wrench}</span>
                        <h2 class="font-display italic text-lg sm:text-2xl font-black text-white tracking-wide uppercase">SABAH CUP · SERVICE PARK</h2>
                        <span id="sp-scholar-bonus" class="hidden ui3-scholar-pill">SCHOLAR +1 PT</span>
                    </div>
                    <span id="sp-stage-subtitle" class="text-xs text-[#22d3ee] font-semibold">STAGE 1/3 COMPLETE · BORNEO CLASSIC</span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span id="sp-credits-badge" class="bg-[#06b6d4]/20 text-[#22d3ee] px-3 py-1 font-mono-tech text-xs font-extrabold">0 CR AVAILABLE</span>
                </div>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-0 min-h-0 flex-1">
                <!-- LEFT: 6-Driver Championship Points Table -->
                <div class="sm:col-span-7 sm:pr-4 flex flex-col gap-2 min-w-0">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-display italic text-sm font-extrabold tracking-wide text-white uppercase">CHAMPIONSHIP STANDINGS</span>
                        <span class="font-mono-tech text-[10px] text-slate-400">10-8-6-4-2-1 + 1 SCHOLAR</span>
                    </div>
                    <div class="cup-table-grid px-2 py-1 text-[10px] font-semibold text-slate-400 border-b border-white/[0.08]">
                        <span>POS</span>
                        <span>DRIVER</span>
                        <span class="text-right">S1</span>
                        <span class="text-right">S2</span>
                        <span class="text-right">S3</span>
                        <span class="text-right text-[#fbbf24]">PTS</span>
                    </div>
                    <div id="sp-standings-list" class="flex flex-col gap-1 overflow-y-auto lb-scroll max-h-[240px]"></div>
                </div>

                <!-- RIGHT: Hull Integrity, Gate-Accuracy Credits & Repair Action -->
                <div class="sm:col-span-5 sm:pl-4 sm:border-l sm:border-white/[0.08] pt-3 sm:pt-0 border-t sm:border-t-0 border-white/[0.08] flex flex-col justify-between gap-3">
                    <div class="flex flex-col gap-2.5">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">${ICONS.shield}<span>Vehicle Hull HP</span></span>
                            <span id="sp-hull-pct" class="font-mono-tech text-base font-extrabold text-white">100%</span>
                        </div>
                        <div class="a8-bar-track a8-bar-track-lg">
                            <div id="sp-hull-bar" class="a8-bar-fill a8-fill-green" style="width:100%;"></div>
                        </div>
                        <p id="sp-gate-note" class="text-[11px] text-slate-300 leading-snug">
                            Earned +0 repair credits from classroom gate accuracy.
                        </p>

                        <div class="grid grid-cols-2 gap-2">
                            <button id="btn-cup-repair-step" type="button" class="a8-btn py-2 px-2 text-xs text-emerald-300">
                                <span class="a8-unskew">+15% HP (1 CR)</span>
                            </button>
                            <button id="btn-cup-repair-max" type="button" class="a8-btn py-2 px-2 text-xs text-[#22d3ee]">
                                <span class="a8-unskew">MAX REPAIR</span>
                            </button>
                        </div>
                    </div>

                    <div class="flex flex-col gap-2 pt-2 border-t border-white/[0.08]">
                        <div class="flex flex-col leading-tight">
                            <span class="text-[10px] font-semibold text-[#fb923c] uppercase">Next Stage</span>
                            <span id="sp-next-stage-label" class="font-display italic text-base font-extrabold text-white uppercase">STAGE 2/3 · KUNDASANG · MIST</span>
                        </div>
                        <button id="btn-cup-next-stage" type="button" class="a8-btn-race py-2.5 text-sm">
                            <span class="flex items-center justify-center gap-2"><span>LAUNCH NEXT STAGE</span><span>&#9654;</span></span>
                        </button>
                        <button id="btn-cup-abandon" type="button" class="a8-btn-secondary py-1.5 text-xs text-slate-300">
                            <span>Exit Cup to Garage</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         SABAH CUP PODIUM & FINAL STANDINGS OVERLAY (#cup-podium-overlay)
         ===================================================================== -->
    <div id="cup-podium-overlay" class="fixed inset-0 z-30 hidden items-center justify-center bg-[#0b0f17]/86 backdrop-blur-md p-2 sm:p-4 pointer-events-auto" role="dialog" aria-modal="true">
        <div id="cup-podium-modal-card" class="a8-panel-solid max-w-3xl w-full max-h-[94dvh] flex flex-col gap-3 p-4 sm:p-5 overflow-y-auto lb-scroll">
            <div class="flex flex-wrap items-start justify-between gap-2 shrink-0">
                <div class="flex flex-col gap-0.5 min-w-0">
                    <span class="text-[11px] font-semibold tracking-wider text-[#22d3ee] uppercase">Sabah Rally Championship · 3 Stages Complete</span>
                    <h2 id="cup-podium-headline" class="font-display italic text-2xl sm:text-3xl font-black text-[#f97316] tracking-wide uppercase leading-none">
                        SABAH CUP CHAMPION!
                    </h2>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span id="cup-podium-pts-pill" class="bg-[#f59e0b]/20 text-[#fbbf24] px-3 py-1 font-mono-tech text-xs font-extrabold">0 PTS</span>
                </div>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <!-- Flat Metro Top-3 Podium Strip -->
            <div id="cup-podium-top3" class="grid grid-cols-3 gap-2 shrink-0"></div>

            <!-- Complete 6-Driver Final Championship Table -->
            <div class="flex flex-col gap-1.5 min-h-0">
                <div class="cup-table-grid px-2 py-1 text-[10px] font-semibold text-slate-400 border-b border-white/[0.08]">
                    <span>POS</span>
                    <span>DRIVER</span>
                    <span class="text-right">S1</span>
                    <span class="text-right">S2</span>
                    <span class="text-right">S3</span>
                    <span class="text-right text-[#fbbf24]">PTS</span>
                </div>
                <div id="cup-podium-standings" class="flex flex-col gap-1 max-h-[210px] overflow-y-auto lb-scroll"></div>
            </div>

            <div class="a8-hairline-h shrink-0"></div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
                <button id="btn-cup-replay" type="button" class="a8-btn-race py-2.5 text-sm">
                    <span class="flex items-center justify-center gap-2">${ICONS.trophy}<span>REPLAY SABAH CUP</span><span>&#9654;</span></span>
                </button>
                <button id="btn-cup-garage" type="button" class="a8-btn-secondary py-2.5 text-xs sm:text-sm">
                    <span>Return to Garage</span>
                </button>
            </div>
        </div>
    </div>

    <!-- =====================================================================
         FORCED LANDSCAPE OVERLAY (SMARTPHONE PORTRAIT LOCK GUARD)
         ===================================================================== -->
    <div id="rotate-overlay" class="fixed inset-0 z-[999] hidden flex-col items-center justify-center bg-[#0b0f17]/95 backdrop-blur-md p-6 text-center pointer-events-auto">
        <div class="a8-panel-solid max-w-sm w-full p-6 flex flex-col items-center gap-4">
            <div class="rotate-phone-anim text-[#22d3ee]">
                ${ICONS.rotatePhone}
            </div>
            <div class="flex flex-col gap-1.5">
                <span class="text-xs font-semibold text-[#fbbf24] uppercase tracking-wider">Landscape mode required</span>
                <h2 class="font-display italic text-2xl font-black text-white tracking-wide uppercase">ROTATE YOUR PHONE</h2>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Turn your device horizontally for full BorneoTrek cockpit and multi-touch controls.
                </p>
            </div>
            <button id="btn-lock-landscape" class="a8-btn-race py-2.5 text-sm">
                <span>LOCK LANDSCAPE &#9654;</span>
            </button>
        </div>
    </div>
`;
}
