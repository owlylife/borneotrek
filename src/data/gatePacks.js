/* =====================================================================
   EDUCATIONAL NITRO GATE QUESTION PACKS (MATH, ENGLISH, SCIENCE, OFF)
   ===================================================================== */

export const GATE_PACKS = [
    {
        id: 'math_junior',
        label: 'JUNIOR MATH (ADD & SUB)',
        shortLabel: 'MATH JR',
        description: 'Quick 1-digit addition and positive subtraction for fast nitro boosts.',
        isTextPack: false
    },
    {
        id: 'math_senior',
        label: 'SENIOR MATH (× ÷ METRIC)',
        shortLabel: 'MATH SR',
        description: 'Times tables, clean division, and km/m/cm/kg/g metric conversions.',
        isTextPack: false
    },
    {
        id: 'english_grammar',
        label: 'YEAR 5-6 ENGLISH GRAMMAR',
        shortLabel: 'ENGLISH',
        description: 'Fast 3-choice tense, preposition, article, and agreement blanks.',
        isTextPack: true
    },
    {
        id: 'science_y6',
        label: 'YEAR 6 SCIENCE RALLY',
        shortLabel: 'SCIENCE',
        description: 'Forces, simple machines, light, heat, and planets on the trail.',
        isTextPack: true
    }
];

const GATE_VALID_IDS = new Set(GATE_PACKS.map(p => p.id));

export function normalizeGatePackId(packId = 'math_junior') {
    const clean = typeof packId === 'string' ? packId.trim() : '';
    return GATE_VALID_IDS.has(clean) ? clean : 'math_junior';
}

const GATE_ENGLISH_BANK = [
    { prompt: 'She ___ fast.', answer: 'drives', distractors: ['drive', 'driving'], explanation: 'Singular subject "She" takes "drives".' },
    { prompt: 'They ___ to Sabah.', answer: 'went', distractors: ['goed', 'going'], explanation: 'Past tense of "go" is "went".' },
    { prompt: 'He ___ the race.', answer: 'won', distractors: ['win', 'winning'], explanation: 'Completed past action uses "won".' },
    { prompt: 'We saw ___ eagle.', answer: 'an', distractors: ['a', 'two'], explanation: 'Use "an" before a vowel sound.' },
    { prompt: 'The car stopped ___ rain.', answer: 'during', distractors: ['between', 'among'], explanation: '"During" shows when something happened.' },
    { prompt: 'Myvi is ___ than Axia.', answer: 'faster', distractors: ['fast', 'fastest'], explanation: 'Compare two cars with "-er": "faster".' },
    { prompt: 'Yesterday I ___ my bike.', answer: 'rode', distractors: ['ride', 'ridden'], explanation: '"Yesterday" calls for past tense "rode".' },
    { prompt: 'The cat hid ___ the bed.', answer: 'under', distractors: ['into', 'since'], explanation: '"Under" describes position below.' },
    { prompt: 'Ali and Siti ___ ready.', answer: 'are', distractors: ['is', 'was'], explanation: 'Plural subject "Ali and Siti" takes "are".' },
    { prompt: 'He bought ___ umbrella.', answer: 'an', distractors: ['a', 'thee'], explanation: 'Use "an" before the vowel sound in umbrella.' },
    { prompt: 'The drivers ___ cheering.', answer: 'were', distractors: ['was', 'is'], explanation: 'Plural "drivers" takes "were".' },
    { prompt: 'She ran ___ the bridge.', answer: 'across', distractors: ['among', 'while'], explanation: '"Across" means from one side to the other.' },
    { prompt: 'Wait ___ the green light.', answer: 'until', distractors: ['between', 'beside'], explanation: '"Until" marks time up to an event.' },
    { prompt: 'Kinabalu is the ___ peak.', answer: 'highest', distractors: ['higher', 'high'], explanation: 'Superlative "the highest" compares all peaks.' },
    { prompt: 'Each racer ___ a helmet.', answer: 'wears', distractors: ['wear', 'wearing'], explanation: '"Each" is singular and takes "wears".' },
    { prompt: 'They ___ their homework.', answer: 'did', distractors: ['done', 'doing'], explanation: 'Simple past tense of "do" is "did".' },
    { prompt: 'I sat ___ two friends.', answer: 'between', distractors: ['among', 'under'], explanation: 'Use "between" for two people.' },
    { prompt: 'The mud ___ very deep.', answer: 'was', distractors: ['were', 'are'], explanation: 'Uncountable singular "mud" takes "was".' },
    { prompt: 'Look! The rain ___ stopped.', answer: 'has', distractors: ['have', 'are'], explanation: 'Singular "rain" pairs with "has".' },
    { prompt: 'Drive ___ on wet roads.', answer: 'carefully', distractors: ['careful', 'care'], explanation: 'Adverb "carefully" modifies the verb "Drive".' },
    { prompt: 'She gave the map to ___.', answer: 'me', distractors: ['I', 'my'], explanation: 'Object pronoun after "to" is "me".' },
    { prompt: 'It was ___ honest win.', answer: 'an', distractors: ['a', 'the'], explanation: '"Honest" starts with a vowel sound, so use "an".' },
    { prompt: 'The river ___ swiftly.', answer: 'flows', distractors: ['flow', 'flowing'], explanation: 'Singular "river" takes "flows".' },
    { prompt: 'Neither boy ___ late.', answer: 'was', distractors: ['were', 'are'], explanation: '"Neither" takes singular verb "was".' }
];

const GATE_SCIENCE_BANK = [
    { prompt: 'Force that slows tyres', answer: 'Friction', distractors: ['Gravity', 'Magnet'], explanation: 'Friction opposes motion between tyres and road.' },
    { prompt: 'Force pulling us down', answer: 'Gravity', distractors: ['Friction', 'Buoyancy'], explanation: 'Earth’s gravity pulls objects downward.' },
    { prompt: 'Planet closest to Sun', answer: 'Mercury', distractors: ['Mars', 'Venus'], explanation: 'Mercury is the first planet from the Sun.' },
    { prompt: 'Largest planet in orbit', answer: 'Jupiter', distractors: ['Saturn', 'Neptune'], explanation: 'Jupiter is the biggest planet in our solar system.' },
    { prompt: 'Red planet in our sky', answer: 'Mars', distractors: ['Venus', 'Uranus'], explanation: 'Iron oxide dust makes Mars appear red.' },
    { prompt: 'Ramp is an inclined ___', answer: 'Plane', distractors: ['Pulley', 'Lever'], explanation: 'A ramp is a classic inclined plane.' },
    { prompt: 'Flagpole uses a ___', answer: 'Pulley', distractors: ['Wedge', 'Screw'], explanation: 'A pulley lifts loads with a grooved wheel and rope.' },
    { prompt: 'See-saw is a simple ___', answer: 'Lever', distractors: ['Pulley', 'Axle'], explanation: 'A see-saw pivots on a fulcrum like a lever.' },
    { prompt: 'Axe blade is a ___', answer: 'Wedge', distractors: ['Pulley', 'Gear'], explanation: 'A wedge splits objects apart.' },
    { prompt: 'Copper carries heat well', answer: 'Conductor', distractors: ['Insulator', 'Filter'], explanation: 'Metals like copper are thermal conductors.' },
    { prompt: 'Rubber stops electricity', answer: 'Insulator', distractors: ['Conductor', 'Magnet'], explanation: 'Rubber is an electrical insulator.' },
    { prompt: 'Light bouncing off mirror', answer: 'Reflection', distractors: ['Refraction', 'Shadow'], explanation: 'Mirrors bounce light back via reflection.' },
    { prompt: 'Light bending in water', answer: 'Refraction', distractors: ['Reflection', 'Friction'], explanation: 'Light bends when entering water: refraction.' },
    { prompt: 'Blocked light forms a ___', answer: 'Shadow', distractors: ['Prism', 'Echo'], explanation: 'Opaque objects block light to cast a shadow.' },
    { prompt: 'Plant food-making process', answer: 'Photosynthesis', distractors: ['Evaporation', 'Friction'], explanation: 'Leaves use sunlight in photosynthesis.' },
    { prompt: 'Liquid turning to vapour', answer: 'Evaporation', distractors: ['Melting', 'Freezing'], explanation: 'Heating liquid water causes evaporation.' },
    { prompt: 'Gas plants absorb by day', answer: 'Carbon dioxide', distractors: ['Nitrogen', 'Helium'], explanation: 'Plants take in carbon dioxide for photosynthesis.' },
    { prompt: 'Gas humans need to breathe', answer: 'Oxygen', distractors: ['Carbon dioxide', 'Argon'], explanation: 'Humans and animals breathe oxygen.' },
    { prompt: 'Earth’s natural satellite', answer: 'Moon', distractors: ['Comet', 'Asteroid'], explanation: 'The Moon orbits Earth.' },
    { prompt: 'Planet famous for rings', answer: 'Saturn', distractors: ['Mercury', 'Mars'], explanation: 'Saturn has bright icy rings.' },
    { prompt: 'Metal attracted to magnet', answer: 'Iron', distractors: ['Plastic', 'Wood'], explanation: 'Iron is magnetic.' },
    { prompt: 'Tool to measure temperature', answer: 'Thermometer', distractors: ['Barometer', 'Compass'], explanation: 'A thermometer measures temperature.' },
    { prompt: 'Energy from moving air', answer: 'Wind energy', distractors: ['Solar heat', 'Sound wave'], explanation: 'Moving air powers wind turbines.' },
    { prompt: 'Teeth on wheels that mesh', answer: 'Gears', distractors: ['Springs', 'Mirrors'], explanation: 'Gears transfer turning force and speed.' }
];

const GATE_METRIC_CONVERSIONS = [
    { prompt: '2.5 km = ? m', answer: 2500, distractors: [250, 25000], explanation: '1 km = 1,000 m, so 2.5 × 1,000 = 2,500 m.' },
    { prompt: '1,200 g = ? kg', answer: 1.2, distractors: [12, 0.12], explanation: '1,000 g = 1 kg, so 1,200 ÷ 1,000 = 1.2 kg.' },
    { prompt: '3 m = ? cm', answer: 300, distractors: [30, 3000], explanation: '1 m = 100 cm, so 3 × 100 = 300 cm.' },
    { prompt: '4.5 km = ? m', answer: 4500, distractors: [450, 45000], explanation: '1 km = 1,000 m, so 4.5 × 1,000 = 4,500 m.' },
    { prompt: '3,500 m = ? km', answer: 3.5, distractors: [35, 0.35], explanation: 'Divide metres by 1,000: 3,500 ÷ 1,000 = 3.5 km.' },
    { prompt: '1.8 kg = ? g', answer: 1800, distractors: [180, 18000], explanation: '1 kg = 1,000 g, so 1.8 × 1,000 = 1,800 g.' },
    { prompt: '250 cm = ? m', answer: 2.5, distractors: [25, 0.25], explanation: '100 cm = 1 m, so 250 ÷ 100 = 2.5 m.' },
    { prompt: '1.5 L = ? ml', answer: 1500, distractors: [150, 15000], explanation: '1 L = 1,000 ml, so 1.5 × 1,000 = 1,500 ml.' },
    { prompt: '4,000 ml = ? L', answer: 4, distractors: [40, 0.4], explanation: '1,000 ml = 1 L, so 4,000 ÷ 1,000 = 4 L.' },
    { prompt: '6 cm = ? mm', answer: 60, distractors: [600, 6], explanation: '1 cm = 10 mm, so 6 × 10 = 60 mm.' }
];

function gateRandInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
}

function gateShuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
    }
    return copy;
}

function gateBuildNumericDistractors(answer, minVal = 1, offsets = [-3, -2, -1, 1, 2, 3, 4]) {
    const picked = new Set([answer]);
    const shuffledOffsets = gateShuffle(offsets);
    for (let i = 0; i < shuffledOffsets.length && picked.size < 3; i++) {
        const candidate = answer + shuffledOffsets[i];
        if (candidate >= minVal && !picked.has(candidate)) {
            picked.add(candidate);
        }
    }
    let fallback = minVal;
    while (picked.size < 3) {
        if (!picked.has(fallback)) picked.add(fallback);
        fallback++;
    }
    return gateShuffle(Array.from(picked));
}

function gateGenMathJunior() {
    const isAdd = Math.random() < 0.55;
    if (isAdd) {
        const a = gateRandInt(1, 9);
        const b = gateRandInt(1, 9);
        const answer = a + b;
        return {
            prompt: `${a} + ${b} = ?`,
            answer,
            options: gateBuildNumericDistractors(answer, 2, [-3, -2, -1, 1, 2, 3]),
            explanation: `${a} + ${b} = ${answer}.`,
            isTextPack: false
        };
    }
    const a = gateRandInt(3, 9);
    const b = gateRandInt(1, a - 1);
    const answer = a - b;
    return {
        prompt: `${a} - ${b} = ?`,
        answer,
        options: gateBuildNumericDistractors(answer, 1, [-2, -1, 1, 2, 3, 4]),
        explanation: `${a} - ${b} = ${answer}.`,
        isTextPack: false
    };
}

function gateGenMathSenior() {
    const roll = Math.random();
    if (roll < 0.42) {
        const a = gateRandInt(3, 12);
        const b = gateRandInt(3, 12);
        const answer = a * b;
        return {
            prompt: `${a} × ${b} = ?`,
            answer,
            options: gateBuildNumericDistractors(answer, 4, [-a, a, -b, b, -4, 4, -2, 2]),
            explanation: `${a} × ${b} = ${answer}.`,
            isTextPack: false
        };
    }
    if (roll < 0.72) {
        const b = gateRandInt(3, 12);
        const answer = gateRandInt(3, 12);
        const a = b * answer;
        return {
            prompt: `${a} ÷ ${b} = ?`,
            answer,
            options: gateBuildNumericDistractors(answer, 2, [-3, -2, -1, 1, 2, 3]),
            explanation: `${a} ÷ ${b} = ${answer}.`,
            isTextPack: false
        };
    }
    const item = GATE_METRIC_CONVERSIONS[gateRandInt(0, GATE_METRIC_CONVERSIONS.length - 1)];
    return {
        prompt: item.prompt,
        answer: item.answer,
        options: gateShuffle([item.answer, item.distractors[0], item.distractors[1]]),
        explanation: item.explanation,
        isTextPack: false
    };
}

function gateGenFromBank(bank) {
    const item = bank[gateRandInt(0, bank.length - 1)];
    return {
        prompt: item.prompt,
        answer: item.answer,
        options: gateShuffle([item.answer, item.distractors[0], item.distractors[1]]),
        explanation: item.explanation,
        isTextPack: true
    };
}

export function generateGateQuestion(packId = 'math_junior') {
    const id = normalizeGatePackId(packId);
    if (id === 'math_senior') return gateGenMathSenior();
    if (id === 'english_grammar') return gateGenFromBank(GATE_ENGLISH_BANK);
    if (id === 'science_y6') return gateGenFromBank(GATE_SCIENCE_BANK);
    return gateGenMathJunior();
}
