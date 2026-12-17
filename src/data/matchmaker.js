import { VEHICLE_CATALOG } from './catalog.js';

/* =====================================================================
   SMART RIVAL MATCHMAKER & SABAH DRAFT LINEUP GENERATOR
   ===================================================================== */

const DRAFT_RIVAL_TAGS = [
    'KUNDASANG_ACE',
    'KIULU_DRIFTER',
    'TAWAU_PRO',
    'SANDAKAN_JET',
    'RANAU_RANGER',
    'KINABALU_FOX',
    'SIPITANG_4X4',
    'SEMPORNA_GT',
    'TAMPARULI_APEX',
    'TELUPID_TURBO',
    'KUDAT_RUNNER',
    'TENOM_BLITZ'
];

function draftShuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
    }
    return copy;
}

function draftScoreSimilarity(playerSpec, cand) {
    if (!playerSpec || !cand) return 0;

    let score = 0;
    if (playerSpec.cat && cand.cat === playerSpec.cat) score += 28;
    if (playerSpec.archetype && cand.archetype === playerSpec.archetype) score += 16;

    const pTop = Number(playerSpec.topSpeedKmh) || 175;
    const cTop = Number(cand.topSpeedKmh) || 175;
    score += 18 * (1 - Math.min(1, Math.abs(pTop - cTop) / 65));

    const pAccel = Number(playerSpec.zeroTo100) || 10;
    const cAccel = Number(cand.zeroTo100) || 10;
    score += 14 * (1 - Math.min(1, Math.abs(pAccel - cAccel) / 9.5));

    const pHp = Number(playerSpec.powerHp) || 160;
    const cHp = Number(cand.powerHp) || 160;
    score += 10 * (1 - Math.min(1, Math.abs(pHp - cHp) / 380));

    const pOff = Number(playerSpec.uiOffroad) || 65;
    const cOff = Number(cand.uiOffroad) || 65;
    score += 14 * (1 - Math.min(1, Math.abs(pOff - cOff) / 65));

    return score;
}

function draftBuildCandidatePool(chosenSpec, pool) {
    const decoys = draftShuffle(pool.filter(v => v.id !== chosenSpec.id)).slice(0, 4);
    while (decoys.length < 4 && pool.length > 0) {
        decoys.push(pool[decoys.length % pool.length]);
    }
    return [...decoys, chosenSpec];
}

export function generateSmartBotLineup(playerSpec, catalog = VEHICLE_CATALOG) {
    const sourceCatalog = Array.isArray(catalog) && catalog.length > 0 ? catalog : VEHICLE_CATALOG;
    const playerId = playerSpec && playerSpec.id ? playerSpec.id : null;
    const available = sourceCatalog.filter(v => v && v.id !== playerId);

    const scored = available
        .map(spec => ({
            spec,
            sim: draftScoreSimilarity(playerSpec, spec)
        }))
        .sort((a, b) => b.sim - a.sim);

    const matchedCount = Math.random() < 0.55 ? 4 : 3;
    const outlierCount = 5 - matchedCount;

    const usedIds = new Set();
    const chosenBots = [];

    // Sample matched rivals from the top similarity tier (top 8 or half of roster)
    const matchedWindowSize = Math.max(matchedCount, Math.min(scored.length, Math.max(7, Math.ceil(scored.length * 0.42))));
    const matchedPool = draftShuffle(scored.slice(0, matchedWindowSize));
    for (let i = 0; i < matchedPool.length && chosenBots.length < matchedCount; i++) {
        const spec = matchedPool[i].spec;
        if (!usedIds.has(spec.id)) {
            usedIds.add(spec.id);
            chosenBots.push({ spec, matchType: 'matched' });
        }
    }

    // Sample outlier wildcards from the bottom similarity tier (distinct class/performance profile)
    const outlierStart = Math.max(0, scored.length - Math.max(outlierCount + 4, Math.ceil(scored.length * 0.40)));
    const outlierPool = draftShuffle(scored.slice(outlierStart));
    let addedOutliers = 0;
    for (let i = 0; i < outlierPool.length && addedOutliers < outlierCount; i++) {
        const spec = outlierPool[i].spec;
        if (!usedIds.has(spec.id)) {
            usedIds.add(spec.id);
            chosenBots.push({ spec, matchType: 'outlier' });
            addedOutliers++;
        }
    }

    // Safety backfill if catalog was unusually small
    for (let i = 0; i < scored.length && chosenBots.length < 5; i++) {
        const spec = scored[i].spec;
        if (!usedIds.has(spec.id)) {
            usedIds.add(spec.id);
            chosenBots.push({ spec, matchType: chosenBots.length < matchedCount ? 'matched' : 'outlier' });
        }
    }

    // Shuffle slot order slightly so wildcards can appear in dramatic middle/late draft slots
    const orderedBots = draftShuffle(chosenBots);
    const rivalTags = draftShuffle(DRAFT_RIVAL_TAGS);

    return orderedBots.map((entry, idx) => ({
        botIndex: idx,
        rivalName: rivalTags[idx % rivalTags.length],
        spec: entry.spec,
        matchType: entry.matchType,
        candidatePool: draftBuildCandidatePool(entry.spec, available)
    }));
}
