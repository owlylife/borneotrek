/* =====================================================================
   EDUCATIONAL NITRO GATE QUESTION PACKS (MATH, ENGLISH, SCIENCE, CUSTOM TEACHER)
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
        label: 'SAINS KSSR (TAHUN 4-6)',
        shortLabel: 'SAINS',
        description: 'Fotosintesis, penyerapan air, kitar hidup, sumber tenaga, pengalir & penebat, gerhana, dan daya geseran.',
        isTextPack: true
    },
    {
        id: 'custom_teacher',
        label: 'CUSTOM TEACHER PACK',
        shortLabel: 'CUSTOM',
        description: 'Teacher-created 6–30 classroom questions with MP room sync.',
        isTextPack: true
    }
];

export const CUSTOM_PACK_ID = 'custom_teacher';
export const CUSTOM_PACK_STORAGE_KEY = 'borneotrek_custom_teacher_pack_v3';
export const CUSTOM_PACK_MIN_ITEMS = 6;
export const CUSTOM_PACK_MAX_ITEMS = 30;
export const CUSTOM_PACK_MAX_TITLE_LEN = 36;
export const CUSTOM_PACK_MAX_PROMPT_LEN = 48;
export const CUSTOM_PACK_MAX_OPT_LEN = 24;
export const CUSTOM_PACK_MAX_BYTES = 24576;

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
    // Fotosintesis
    { prompt: 'Proses tumbuhan buat makanan', answer: 'Fotosintesis', distractors: ['Penyejatan', 'Respirasi'], explanation: 'Tumbuhan hijau membuat makanan sendiri melalui fotosintesis.' },
    { prompt: 'Gas diserap semasa fotosintesis', answer: 'Karbon dioksida', distractors: ['Oksigen', 'Nitrogen'], explanation: 'Daun menyerap karbon dioksida untuk proses fotosintesis.' },
    { prompt: 'Pigmen hijau pada daun', answer: 'Klorofil', distractors: ['Nektar', 'Spora'], explanation: 'Klorofil menyerap tenaga cahaya Matahari pada daun.' },
    { prompt: 'Gas dibebas hasil fotosintesis', answer: 'Oksigen', distractors: ['Karbon dioksida', 'Hidrogen'], explanation: 'Fotosintesis membebaskan gas oksigen ke udara.' },

    // Penyerapan Air
    { prompt: 'Objek yang menyerap air', answer: 'Span', distractors: ['Sudu besi', 'Gelas kaca'], explanation: 'Span berliang dan menyerap air dengan cepat.' },
    { prompt: 'Bahan paling kuat serap air', answer: 'Kain kapas', distractors: ['Beg plastik', 'Gelang getah'], explanation: 'Kain kapas menyerap air manakala plastik dan getah kalis air.' },
    { prompt: 'Bahan kalis air baju hujan', answer: 'Plastik', distractors: ['Kertas tisu', 'Kain tuala'], explanation: 'Plastik ialah bahan tidak menyerap air (kalis air).' },

    // Kitar Hidup
    { prompt: 'Fasa selepas beluncas', answer: 'Kepompong', distractors: ['Berudu', 'Nimfa'], explanation: 'Kitar hidup rama-rama: telur -> beluncas -> kepompong -> dewasa.' },
    { prompt: 'Anak katak dalam kitar hidup', answer: 'Berudu', distractors: ['Beluncas', 'Jentik-jentik'], explanation: 'Telur katak menetas menjadi berudu di dalam air.' },
    { prompt: 'Larva nyamuk di dalam air', answer: 'Jentik-jentik', distractors: ['Berudu', 'Kepompong'], explanation: 'Kitar hidup nyamuk: telur -> jentik-jentik -> pupa -> dewasa.' },

    // Sumber Tenaga
    { prompt: 'Sumber tenaga boleh baharu', answer: 'Tenaga suria', distractors: ['Arang batu', 'Petroleum'], explanation: 'Tenaga suria daripada Matahari sentiasa boleh dibaharui.' },
    { prompt: 'Tenaga daripada air mengalir', answer: 'Tenaga hidro', distractors: ['Gas asli', 'Arang batu'], explanation: 'Empangan menjana tenaga hidro daripada aliran air deras.' },
    { prompt: 'Tenaga tidak boleh baharu', answer: 'Petroleum', distractors: ['Tenaga angin', 'Biojisim'], explanation: 'Petroleum ialah bahan api fosil yang terhad dan akan habis.' },
    { prompt: 'Tenaga daripada sisa organik', answer: 'Biojisim', distractors: ['Gas asli', 'Petroleum'], explanation: 'Sisa tumbuhan dan haiwan reput menghasilkan tenaga biojisim.' },

    // Pengalir & Penebat
    { prompt: 'Pengalir elektrik yang baik', answer: 'Kuprum', distractors: ['Getah', 'Plastik'], explanation: 'Logam kuprum mengalirkan arus elektrik dengan cekap.' },
    { prompt: 'Bahan penebat arus elektrik', answer: 'Getah', distractors: ['Besi', 'Aluminium'], explanation: 'Getah ialah penebat yang menghalang arus elektrik.' },
    { prompt: 'Penebat haba pemegang kuali', answer: 'Plastik', distractors: ['Keluli', 'Tembaga'], explanation: 'Pemegang plastik menghalang haba panas sampai ke tangan.' },
    { prompt: 'Logam pengalir haba cepat', answer: 'Aluminium', distractors: ['Kayu', 'Kain bulu'], explanation: 'Periuk aluminium mengalirkan haba dengan pantas.' },

    // Gerhana
    { prompt: 'Bumi antara Matahari & Bulan', answer: 'Gerhana Bulan', distractors: ['Gerhana Matahari', 'Anak bulan'], explanation: 'Bayang-bayang Bumi menutupi Bulan semasa gerhana Bulan.' },
    { prompt: 'Bulan halang cahaya Matahari', answer: 'Gerhana Matahari', distractors: ['Gerhana Bulan', 'Bulan purnama'], explanation: 'Bulan berada di antara Matahari dan Bumi semasa gerhana Matahari.' },
    { prompt: 'Gerhana berlaku sebab cahaya ___', answer: 'Bergerak lurus', distractors: ['Menembusi legap', 'Melengkung'], explanation: 'Cahaya bergerak lurus dan tidak menembusi objek legap.' },

    // Daya Geseran & Graviti
    { prompt: 'Daya yang menentang gerakan', answer: 'Daya geseran', distractors: ['Daya graviti', 'Daya magnet'], explanation: 'Daya geseran bertindak menentang arah pergerakan objek.' },
    { prompt: 'Bunga tayar menambah daya ___', answer: 'Geseran', distractors: ['Apungan', 'Magnet'], explanation: 'Corak bunga tayar menambah geseran supaya tidak tergelincir.' },
    { prompt: 'Minyak pelincir ___ geseran', answer: 'Kurangkan', distractors: ['Tambahkan', 'Gandakan'], explanation: 'Minyak pelincir melicinkan permukaan untuk mengurangkan geseran.' },
    { prompt: 'Daya tarik objek ke Bumi', answer: 'Daya graviti', distractors: ['Daya geseran', 'Daya tolakan'], explanation: 'Daya graviti Bumi menarik semua objek ke arah bawah.' },

    // Keperluan Asas Hidupan & Pernafasan
    { prompt: 'Keperluan asas semua hidupan', answer: 'Air & udara', distractors: ['Bateri', 'Cahaya lampu'], explanation: 'Semua hidupan memerlukan air, udara dan makanan untuk hidup.' },
    { prompt: 'Keperluan asas tumbuhan hijau', answer: 'Cahaya Matahari', distractors: ['Pasu plastik', 'Lampu suluh'], explanation: 'Tumbuhan memerlukan air, udara dan cahaya Matahari.' },
    { prompt: 'Organ pernafasan ikan', answer: 'Insang', distractors: ['Peparu', 'Spirakel'], explanation: 'Ikan bernafas di dalam air menggunakan insang.' },
    { prompt: 'Belalang bernafas melalui ___', answer: 'Spirakel', distractors: ['Insang', 'Peparu'], explanation: 'Serangga seperti belalang bernafas melalui liang spirakel.' },

    // Cahaya, Mesin Ringkas & Sistem Suria
    { prompt: 'Cahaya melantun pada cermin', answer: 'Pantulan', distractors: ['Pembiasan', 'Gerhana'], explanation: 'Permukaan cermin yang rata dan berkilat memantulkan cahaya.' },
    { prompt: 'Tiang bendera guna mesin ___', answer: 'Takal', distractors: ['Baji', 'Skru'], explanation: 'Takal mengangkat beban menggunakan roda beralur dan tali.' },
    { prompt: 'Planet paling dekat Matahari', answer: 'Utarid', distractors: ['Marikh', 'Zuhal'], explanation: 'Utarid ialah planet pertama paling hampir dengan Matahari.' },
    { prompt: 'Planet terbesar Sistem Suria', answer: 'Musytari', distractors: ['Zuhrah', 'Bumi'], explanation: 'Musytari ialah planet gergasi terbesar dalam Sistem Suria.' }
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

let CUSTOM_PACK_remoteRoomPack = null;

function CUSTOM_PACK_sanitizeStr(raw, maxLen) {
    return String(raw || '')
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLen);
}

export function CUSTOM_PACK_getSampleStarter() {
    return {
        title: 'SABAH P5 MIXED QUIZ',
        lines: [
            'Capital of Sabah? | Kota Kinabalu | Sandakan',
            'Highest peak in Malaysia? | Mount Kinabalu | Mount Tahan',
            '7 × 8 = ? | 56 | 54',
            '1 km = ? m | 1000 | 100',
            'Force that pulls us down | Gravity | Friction',
            'She ___ to school daily. | walks | walk',
            'Gas humans breathe in | Oxygen | Carbon dioxide',
            '36 ÷ 4 = ? | 9 | 8'
        ].join('\n')
    };
}

export function CUSTOM_PACK_synthesizeThirdOption(item, allItems = []) {
    const ans = String(item && item.a !== undefined ? item.a : '');
    const w1 = String(item && item.w1 !== undefined ? item.w1 : '');
    if (item && item.w2) {
        const w2 = CUSTOM_PACK_sanitizeStr(item.w2, CUSTOM_PACK_MAX_OPT_LEN);
        if (w2 && w2 !== ans && w2 !== w1) return w2;
    }

    const ansNum = Number(ans);
    const w1Num = Number(w1);
    if (ans !== '' && w1 !== '' && Number.isFinite(ansNum) && Number.isFinite(w1Num)) {
        const diffs = [1, -1, 2, -2, 3, -3, 5, 10, -5];
        for (let i = 0; i < diffs.length; i++) {
            const cand = String(ansNum + diffs[i]);
            if (cand !== ans && cand !== w1 && cand.length <= CUSTOM_PACK_MAX_OPT_LEN) {
                return cand;
            }
        }
    }

    const pool = [];
    if (Array.isArray(allItems)) {
        for (let i = 0; i < allItems.length; i++) {
            const other = allItems[i];
            if (!other) continue;
            if (other.a && other.a !== ans && other.a !== w1) pool.push(other.a);
            if (other.w1 && other.w1 !== ans && other.w1 !== w1) pool.push(other.w1);
        }
    }
    if (pool.length > 0) {
        return pool[gateRandInt(0, pool.length - 1)];
    }
    const fallbacks = ['None', 'Other', 'Skip'];
    for (let i = 0; i < fallbacks.length; i++) {
        if (fallbacks[i] !== ans && fallbacks[i] !== w1) return fallbacks[i];
    }
    return 'Other';
}

export function CUSTOM_PACK_normalizePackObject(raw) {
    if (!raw || typeof raw !== 'object') {
        return { ok: false, error: 'Pack must be a JSON object.' };
    }
    const title = CUSTOM_PACK_sanitizeStr(raw.title || 'CUSTOM LESSON', CUSTOM_PACK_MAX_TITLE_LEN) || 'CUSTOM LESSON';
    const rawItems = Array.isArray(raw.items) ? raw.items : [];
    const items = [];

    for (let i = 0; i < rawItems.length && items.length < CUSTOM_PACK_MAX_ITEMS; i++) {
        const it = rawItems[i];
        if (!it || typeof it !== 'object') continue;
        const q = CUSTOM_PACK_sanitizeStr(it.q !== undefined ? it.q : it.prompt, CUSTOM_PACK_MAX_PROMPT_LEN);
        const a = CUSTOM_PACK_sanitizeStr(it.a !== undefined ? it.a : it.answer, CUSTOM_PACK_MAX_OPT_LEN);
        const w1 = CUSTOM_PACK_sanitizeStr(it.w1 !== undefined ? it.w1 : it.wrong, CUSTOM_PACK_MAX_OPT_LEN);
        const w2 = CUSTOM_PACK_sanitizeStr(it.w2 || '', CUSTOM_PACK_MAX_OPT_LEN);
        if (!q || !a || !w1 || a.toLowerCase() === w1.toLowerCase()) continue;
        const entry = { q, a, w1 };
        if (w2 && w2.toLowerCase() !== a.toLowerCase() && w2.toLowerCase() !== w1.toLowerCase()) {
            entry.w2 = w2;
        }
        items.push(entry);
    }

    if (items.length < CUSTOM_PACK_MIN_ITEMS) {
        return { ok: false, error: `Requires ${CUSTOM_PACK_MIN_ITEMS}–${CUSTOM_PACK_MAX_ITEMS} valid questions (found ${items.length}).` };
    }
    const pack = { title, items };
    const byteSize = JSON.stringify(pack).length;
    if (byteSize > CUSTOM_PACK_MAX_BYTES) {
        return { ok: false, error: `Pack exceeds ${Math.round(CUSTOM_PACK_MAX_BYTES / 1024)} KB room sync limit.` };
    }
    return { ok: true, pack, bytes: byteSize };
}

export function CUSTOM_PACK_parseLines(titleRaw, linesText) {
    const title = CUSTOM_PACK_sanitizeStr(titleRaw || 'CUSTOM LESSON', CUSTOM_PACK_MAX_TITLE_LEN) || 'CUSTOM LESSON';
    const rawLines = String(linesText || '').split(/\r?\n/);
    const items = [];

    for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i].trim();
        if (!line || line.startsWith('#') || line.startsWith('//')) continue;
        const parts = line.split('|').map(p => p.trim());
        if (parts.length < 3) {
            return { ok: false, error: `Line ${i + 1}: use "Question | Correct Answer | Wrong Option" format.` };
        }
        const q = CUSTOM_PACK_sanitizeStr(parts[0], CUSTOM_PACK_MAX_PROMPT_LEN);
        const a = CUSTOM_PACK_sanitizeStr(parts[1], CUSTOM_PACK_MAX_OPT_LEN);
        const w1 = CUSTOM_PACK_sanitizeStr(parts[2], CUSTOM_PACK_MAX_OPT_LEN);
        const w2 = parts[3] ? CUSTOM_PACK_sanitizeStr(parts[3], CUSTOM_PACK_MAX_OPT_LEN) : '';
        if (!q || !a || !w1) {
            return { ok: false, error: `Line ${i + 1}: question, correct answer, and wrong option cannot be empty.` };
        }
        if (a.toLowerCase() === w1.toLowerCase()) {
            return { ok: false, error: `Line ${i + 1}: wrong option must differ from correct answer.` };
        }
        const entry = { q, a, w1 };
        if (w2 && w2.toLowerCase() !== a.toLowerCase() && w2.toLowerCase() !== w1.toLowerCase()) {
            entry.w2 = w2;
        }
        items.push(entry);
        if (items.length > CUSTOM_PACK_MAX_ITEMS) {
            return { ok: false, error: `Maximum ${CUSTOM_PACK_MAX_ITEMS} questions allowed.` };
        }
    }

    if (items.length < CUSTOM_PACK_MIN_ITEMS) {
        return { ok: false, error: `Enter at least ${CUSTOM_PACK_MIN_ITEMS} questions (${items.length}/${CUSTOM_PACK_MIN_ITEMS}).` };
    }

    const pack = { title, items };
    const bytes = JSON.stringify(pack).length;
    if (bytes > CUSTOM_PACK_MAX_BYTES) {
        return { ok: false, error: `Pack is ${bytes} bytes (max ${CUSTOM_PACK_MAX_BYTES} bytes for classroom Wi-Fi sync).` };
    }
    return { ok: true, pack, bytes };
}

export function CUSTOM_PACK_formatToLines(pack) {
    if (!pack || !Array.isArray(pack.items)) return '';
    return pack.items.map(it => (it.w2 ? `${it.q} | ${it.a} | ${it.w1} | ${it.w2}` : `${it.q} | ${it.a} | ${it.w1}`)).join('\n');
}

export function CUSTOM_PACK_exportJson(pack) {
    const res = CUSTOM_PACK_normalizePackObject(pack);
    if (!res.ok) return '';
    return JSON.stringify({
        v: 3,
        type: 'borneotrek_custom_pack',
        title: res.pack.title,
        items: res.pack.items
    }, null, 2);
}

export function CUSTOM_PACK_parseImportJson(rawInput) {
    let obj = null;
    if (rawInput && typeof rawInput === 'object') {
        obj = rawInput;
    } else {
        const text = String(rawInput || '').trim();
        if (!text) return { ok: false, error: 'Paste JSON or choose a .json file first.' };
        try {
            obj = JSON.parse(text);
        } catch (_) {
            return { ok: false, error: 'Invalid JSON syntax.' };
        }
    }
    return CUSTOM_PACK_normalizePackObject(obj);
}

export function CUSTOM_PACK_getLocalPack() {
    try {
        if (typeof localStorage === 'undefined') return null;
        const raw = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        const res = CUSTOM_PACK_normalizePackObject(parsed);
        return res.ok ? res.pack : null;
    } catch (_) {
        return null;
    }
}

export function CUSTOM_PACK_saveLocalPack(pack) {
    const res = CUSTOM_PACK_normalizePackObject(pack);
    if (!res.ok) return res;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, JSON.stringify(res.pack));
        }
    } catch (_) {}
    return res;
}

export function CUSTOM_PACK_clearLocalPack() {
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
        }
    } catch (_) {}
}

export function CUSTOM_PACK_hasValidPack() {
    return Boolean(CUSTOM_PACK_getLocalPack());
}

export function CUSTOM_PACK_setRemoteRoomPack(rawPack) {
    const res = CUSTOM_PACK_normalizePackObject(rawPack);
    CUSTOM_PACK_remoteRoomPack = res.ok ? res.pack : null;
    return CUSTOM_PACK_remoteRoomPack;
}

export function CUSTOM_PACK_clearRemoteRoomPack() {
    CUSTOM_PACK_remoteRoomPack = null;
}

export function CUSTOM_PACK_getActivePackSummary() {
    const active = CUSTOM_PACK_remoteRoomPack || CUSTOM_PACK_getLocalPack();
    if (!active) return null;
    return {
        title: active.title,
        count: active.items.length,
        isRemote: Boolean(CUSTOM_PACK_remoteRoomPack)
    };
}

export function CUSTOM_PACK_buildRoomPayload() {
    const local = CUSTOM_PACK_getLocalPack();
    if (!local) return null;
    return {
        title: local.title,
        items: local.items.map(it => (it.w2 ? { q: it.q, a: it.a, w1: it.w1, w2: it.w2 } : { q: it.q, a: it.a, w1: it.w1 }))
    };
}

function gateGenCustomPack() {
    const pack = CUSTOM_PACK_remoteRoomPack || CUSTOM_PACK_getLocalPack();
    if (!pack || !Array.isArray(pack.items) || pack.items.length < CUSTOM_PACK_MIN_ITEMS) {
        return gateGenMathJunior();
    }
    const item = pack.items[gateRandInt(0, pack.items.length - 1)];
    const w2 = CUSTOM_PACK_synthesizeThirdOption(item, pack.items);
    return {
        prompt: item.q,
        answer: item.a,
        options: gateShuffle([item.a, item.w1, w2]),
        explanation: `${pack.title}: ${item.q} -> ${item.a}.`,
        isTextPack: true
    };
}

export function generateGateQuestion(packId = 'math_junior') {
    const id = normalizeGatePackId(packId);
    if (id === 'math_senior') return gateGenMathSenior();
    if (id === 'english_grammar') return gateGenFromBank(GATE_ENGLISH_BANK);
    if (id === 'science_y6') return gateGenFromBank(GATE_SCIENCE_BANK);
    if (id === 'custom_teacher') return gateGenCustomPack();
    return gateGenMathJunior();
}
