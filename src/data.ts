/** Full Quran corpus: Tanzil Quran Text (Uthmani, Version 1.1), CC BY 3.0, https://tanzil.net.
 * Generated verbatim by scripts/import-quran.mjs from the pinned files in content/tanzil/ (never edited by hand).
 * Preserve the Arabic strings; ayah numbers and the basmala heading are metadata, not part of the ayah text.
 * Editorial cross-check != certification. See docs/CONTENT-PROVENANCE.md.
 * No generated distractor text or synthetic recitation is permitted.
 */
import QURAN from './quran-data.js';
import TRANSLATION from './translation-data.js';
export interface Surah {
    id: number;
    /** Tanzil transliteration, as published. */
    name: string;
    ar: string;
    /** Tanzil English meaning of the name. */
    en: string;
    type: 'meccan' | 'medinan';
    count: number;
    /** Juz in which the surah begins. */
    juz: number;
    firstGlobal: number;
    /** Tanzil's separate basmala heading, or null (Al-Fatihah, where it is ayah 1, and At-Tawbah). */
    bismillah: string | null;
    verses: readonly string[];
    source: string;
}
export const QURAN_SOURCE = { name: QURAN.source, licence: QURAN.licence, url: QURAN.url, sha256: QURAN.sha256 } as const;
/** First ayah of each juz, [surah, ayah]. */
export const JUZ_STARTS: readonly (readonly [number, number])[] = QURAN.juz;
/** First ayah of each ruku' (the traditional thematic sections in Tanzil's metadata), [surah, ayah]. */
export const RUKU_STARTS: readonly (readonly [number, number])[] = QURAN.ruku;
/** First ayah of each Madani Mushaf page, [surah, ayah] (Tanzil quran-data.xml: page boundaries only, not the printed line layout). */
export const PAGE_STARTS: readonly (readonly [number, number])[] = QURAN.pages;
export const PAGE_COUNT = PAGE_STARTS.length;
const before = (s: number, a: number, [ps, pa]: readonly [number, number]) => ps < s || (ps === s && pa <= a);
/** The page (1–604) an ayah is on. */
export function pageOf(surah: number, ayah: number): number { let lo = 0, hi = PAGE_STARTS.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (before(surah, ayah, PAGE_STARTS[mid]!)) lo = mid; else hi = mid - 1; } return lo + 1; }
/** Every ayah on a page in order, [surah, ayah]; a page can hold the end of one surah and the start of the next. */
export function pageAyahs(page: number): [number, number][] {
    if (!Number.isInteger(page) || page < 1 || page > PAGE_COUNT) throw new Error(`Unknown page ${page}`);
    const [s0, a0] = PAGE_STARTS[page - 1]!, next = PAGE_STARTS[page], out: [number, number][] = [];
    for (let s = s0, a = a0; s <= 114;) {
        if (next && s === next[0] && a === next[1]) break;
        out.push([s, a]);
        if (a < QURAN.surahs[s - 1]!.verses.length) a++; else { s++; a = 1; }
    }
    return out;
}
/** Hizb (1–60) of an ayah: the quarter it falls in, four quarters to a hizb (Tanzil metadata). */
export function hizbOf(surah: number, ayah: number): number { let q = 1; QURAN.quarters.forEach(([s, a], i) => { if (s < surah || (s === surah && a <= ayah)) q = i + 1; }); return Math.ceil(q / 4); }
export function juzOf(surah: number, ayah: number): number { let j = 1; JUZ_STARTS.forEach(([s, a], i) => { if (s < surah || (s === surah && a <= ayah)) j = i + 1; }); return j; }
let global = 1;
export const SURAH_DATA: readonly Surah[] = QURAN.surahs.map(s => { const surah: Surah = { id: s.id, name: s.name, ar: s.ar, en: s.en, type: s.type, count: s.verses.length, juz: 0, firstGlobal: global, bismillah: s.bismillah, verses: s.verses, source: `https://tanzil.net/#${s.id}:1` }; global += s.verses.length; return surah; });
for (const s of SURAH_DATA as Surah[]) s.juz = juzOf(s.id, 1);
export const AYAH_TOTAL = global - 1;
export function chapter(id: number): Surah { const result = Number.isInteger(id) ? SURAH_DATA[id - 1] : undefined; if (!result)
    throw new Error('Unknown surah'); return result; }
export function verse(surah: number, ayah: number): string { const text = Number.isInteger(ayah) && ayah >= 1 ? chapter(surah).verses[ayah - 1] : undefined; if (!text)
    throw new Error('Ayah outside chapter'); return text; }
/** Reciters for the Quran audio (one recording per ayah, so a single verse, a passage or a surah can be played and the
 * reader can follow the ayah being recited). Streamed only after the user turns on online recitation.
 *
 * Distribution (docs/RIGHTS-INVENTORY.md, checked 2026-11-13). Offered reciters stream from Islamic Network
 * (cdn.islamic.network), whose published terms allow streaming and downloading the recitations for personal and
 * educational use; each edition and bitrate below was checked on the CDN (first and last ayah). Reciters whose only
 * source here is EveryAyah (everyayah.com), which publishes no terms for its audio, are `withheld`: kept in the code and
 * still valid as a saved choice or in a backup, but not offered and never requested; playback falls back to the default
 * reciter, and the screens say so. Removing `withheld` from an entry, once permission is in hand, offers it again.
 * Rights stay with the reciters. */
export interface QuranReciter { id: string; name: { en: string; fr: string; ar: string }; provider: 'Islamic Network' | 'EveryAyah'; folder: string; bitrate: number; withheld?: true }
const reciter = (id: string, en: string, ar: string, folder: string, bitrate: number): QuranReciter => ({ id, name: { en, fr: en, ar }, provider: 'Islamic Network', folder, bitrate });
const withheld = (id: string, en: string, ar: string, folder: string): QuranReciter => ({ id, name: { en, fr: en, ar }, provider: 'EveryAyah', folder, bitrate: 0, withheld: true });
/** Every reciter the app has known, offered or withheld (a saved choice of any of them stays valid). */
export const ALL_RECITERS: readonly QuranReciter[] = [
    reciter('alafasy', 'Mishary Alafasy', 'مشاري العفاسي', 'ar.alafasy', 128),
    withheld('ali-jaber', 'Ali Jaber', 'علي جابر', 'Ali_Jaber_64kbps'),
    reciter('shuraim', 'Saud Al-Shuraim', 'سعود الشريم', 'ar.saoodshuraym', 64),
    reciter('sudais', 'Abdul Rahman Al-Sudais', 'عبد الرحمن السديس', 'ar.abdurrahmaansudais', 192),
    reciter('maher', 'Maher Al-Muaiqly', 'ماهر المعيقلي', 'ar.mahermuaiqly', 128),
    withheld('yasser', 'Yasser Al-Dosari', 'ياسر الدوسري', 'Yasser_Ad-Dussary_128kbps'),
    withheld('juhany', 'Abdullah Al-Juhany', 'عبد الله الجهني', 'Abdullaah_3awwaad_Al-Juhaynee_128kbps'),
    withheld('qatami', 'Nasser Al-Qatami', 'ناصر القطامي', 'Nasser_Alqatami_128kbps'),
    withheld('ghamdi', 'Saad Al-Ghamdi', 'سعد الغامدي', 'Ghamadi_40kbps'),
    withheld('budair', 'Salah Al-Budair', 'صلاح البدير', 'Salah_Al_Budair_128kbps'),
    reciter('hudhaify', 'Ali Al-Hudhaify', 'علي الحذيفي', 'ar.hudhaify', 128),
    reciter('shatri', 'Abu Bakr Al-Shatri', 'أبو بكر الشاطري', 'ar.shaatree', 128),
    reciter('ajamy', 'Ahmed Al-Ajamy', 'أحمد العجمي', 'ar.ahmedajamy', 128),
    withheld('fares', 'Fares Abbad', 'فارس عباد', 'Fares_Abbad_64kbps'),
    reciter('ayyoub', 'Muhammad Ayyoub', 'محمد أيوب', 'ar.muhammadayyoub', 128),
    reciter('jibreel', 'Muhammad Jibreel', 'محمد جبريل', 'ar.muhammadjibreel', 128),
    reciter('husary', 'Mahmoud Khalil Al-Husary', 'محمود خليل الحصري', 'ar.husary', 128),
    withheld('minshawi', 'Muhammad Siddiq Al-Minshawi', 'محمد صديق المنشاوي', 'Minshawy_Murattal_128kbps'),
    reciter('abdulbasit', 'Abdul Basit Abdul Samad', 'عبد الباسط عبد الصمد', 'ar.abdulsamad', 64),
];
/** The reciters offered in this build. */
export const QURAN_RECITERS: readonly QuranReciter[] = ALL_RECITERS.filter(r => !r.withheld);
/** The reciter earlier builds always played. */
export const DEFAULT_RECITER = 'alafasy';
/** A known reciter id, offered or withheld: what a save or a backup may hold. */
export const isQuranReciter = (id: unknown): id is string => ALL_RECITERS.some(r => r.id === id);
/** A reciter that can be chosen and played in this build. */
export const isOfferedReciter = (id: unknown): id is string => QURAN_RECITERS.some(r => r.id === id);
/** The saved choice, when it is a reciter this build withholds (so the screens can explain the fallback); else null. */
export const withheldReciter = (id: string): QuranReciter | null => ALL_RECITERS.find(r => r.id === id && r.withheld) ?? null;
/** The reciter that plays for a saved choice: the choice itself when offered, otherwise the default. */
export function quranReciter(id: string): QuranReciter { return QURAN_RECITERS.find(r => r.id === id) ?? QURAN_RECITERS[0]!; }
/** Reciters published only as whole surahs (one file per surah, no ayah timings), from MP3Quran (cdn.mp3quran.net),
 * added at the owner's request. A full surah can be played in their voice; one ayah, a passage, or following the ayah
 * being recited cannot, so they are never the reciter for those. Rights stay with the reciter and the provider.
 * Distribution: MP3Quran publishes no terms for its audio or API (checked 2026-11-13), so these are withheld from this
 * build until permission is confirmed: SURAH_RECITERS, the offered list, is empty and nothing is requested from MP3Quran. */
export interface SurahReciter { id: string; name: { en: string; fr: string; ar: string }; provider: 'MP3Quran'; base: string; withheld?: true }
export const ALL_SURAH_RECITERS: readonly SurahReciter[] = [
    { id: 'badr-turki', name: { en: 'Badr Al-Turki', fr: 'Badr Al-Turki', ar: 'بدر التركي' }, provider: 'MP3Quran', base: 'https://cdn.mp3quran.net/audio/badr-turki/r1/', withheld: true },
];
export const SURAH_RECITERS: readonly SurahReciter[] = ALL_SURAH_RECITERS.filter(r => !r.withheld);
export function surahAudioUrl(surah: number, reciterId: string): string {
    chapter(surah);
    const r = SURAH_RECITERS.find(x => x.id === reciterId);
    if (!r) throw new Error('Unknown surah reciter');
    return `${r.base}${String(surah).padStart(3, '0')}.mp3`;
}
/** The ayah an audioUrl() plays (any reciter); null for any other audio (athan, own recordings). */
export function ayahOfAudioUrl(url: string): [number, number] | null {
    const m = /^https:\/\/cdn\.islamic\.network\/quran\/audio\/\d+\/ar\.[a-z]+\/(\d+)\.mp3$/.exec(url);
    if (!m) return null;
    const g = Number(m[1]), s = SURAH_DATA.find(x => g >= x.firstGlobal && g < x.firstGlobal + x.count);
    return s ? [s.id, g - s.firstGlobal + 1] : null;
}
export function audioUrl(surah: number, ayah: number, reciterId = DEFAULT_RECITER): string {
    verse(surah, ayah);
    const r = quranReciter(reciterId);
    // quranReciter() only ever returns an offered reciter, and every offered reciter streams from Islamic Network.
    return `https://cdn.islamic.network/quran/audio/${r.bitrate}/${r.folder}/${chapter(surah).firstGlobal + ayah - 1}.mp3`;
}
export type RuleId = 'ikhfa' | 'ghunnah' | 'qalqalah' | 'madd';
export interface Lesson {
    id: RuleId;
    name: string;
    ar: string;
    surah: number;
    ayah: number;
    highlight: string;
    description: {
        en: string;
        fr: string;
        ar: string;
    };
    tip: {
        en: string;
        fr: string;
        ar: string;
    };
    question: {
        en: string;
        fr: string;
        ar: string;
    };
    choices: {
        en: string[];
        fr: string[];
        ar: string[];
    };
    answer: number;
    source: string;
    reviewStatus: 'editorial-draft';
}
export const LESSONS: readonly Lesson[] = [
    { id: 'ikhfa', name: 'Ikhfa', ar: 'الإخفاء', surah: 113, ayah: 2, highlight: 'مِن شَرِّ', description: { en: 'Here, noon saakinah is followed by sheen. Conceal the noon with nasal resonance while preparing for the next letter.', fr: 'Ici, le noun sans voyelle est suivi du chin. Dissimulez le noun avec une résonance nasale en préparant la lettre suivante.', ar: 'هنا جاءت الشين بعد النون الساكنة. تُخفى النون مع الغنة استعدادًا للحرف التالي.' }, tip: { en: 'Listen to the whole phrase. Practise at the reciter’s natural pace; do not use a slowed recording to measure counts.', fr: 'Écoutez toute la phrase. Pratiquez au rythme naturel ; ne mesurez pas les temps sur un enregistrement ralenti.', ar: 'استمع إلى العبارة كاملة وتمرّن بالسرعة الطبيعية. لا تقس زمن الغنة بالتسجيل البطيء.' }, question: { en: 'Which letter follows the noon here?', fr: 'Quelle lettre suit le noun ici ?', ar: 'ما الحرف الذي يلي النون هنا؟' }, choices: { en: ['Sheen (ش)', 'Baa (ب)', 'Meem (م)'], fr: ['Chin (ش)', 'Ba (ب)', 'Mim (م)'], ar: ['الشين', 'الباء', 'الميم'] }, answer: 0, source: 'https://alquran.cloud/tajweed-guide', reviewStatus: 'editorial-draft' },
    { id: 'ghunnah', name: 'Ghunnah', ar: 'الغنة', surah: 114, ayah: 6, highlight: 'ٱلْجِنَّةِ', description: { en: 'The noon with shaddah carries a nasal sound. Listen for the ghunnah, conventionally taught as two counts at the recitation’s pace.', fr: 'Le noun avec chadda porte un son nasal. Écoutez la ghounna, enseignée sur deux temps au rythme de la récitation.', ar: 'النون المشددة فيها غنة تُعلَّم بمقدار حركتين بحسب سرعة القراءة.' }, tip: { en: 'Two counts are relative to the recitation, not two seconds. A qualified teacher can check your sound.', fr: 'Deux temps ne signifient pas deux secondes. Un enseignant qualifié peut vérifier votre son.', ar: 'الحركتان ليستا ثانيتين ثابتتين. اعرض صوتك على معلّم متقن.' }, question: { en: 'Which mark is on the noon?', fr: 'Quel signe porte le noun ?', ar: 'ما العلامة على النون؟' }, choices: { en: ['Shaddah', 'Sukoon', 'No mark'], fr: ['Chadda', 'Soukoun', 'Aucun signe'], ar: ['شدة', 'سكون', 'لا علامة'] }, answer: 0, source: 'https://alquran.cloud/tajweed-guide', reviewStatus: 'editorial-draft' },
    { id: 'qalqalah', name: 'Qalqalah', ar: 'القلقلة', surah: 112, ayah: 1, highlight: 'أَحَدٌ', description: { en: 'When stopping at the end of this ayah, the daal becomes saakin. Give it a controlled release, without adding an extra vowel.', fr: 'À l’arrêt en fin de cette aya, le dal devient sans voyelle. Relâchez le son sans ajouter de voyelle.', ar: 'عند الوقف على نهاية الآية تسكن الدال. اقلقلها دون إضافة حركة.' }, tip: { en: 'This example is specifically for stopping. The instruction is not a general rule for continuing into the next ayah.', fr: 'Cet exemple concerne l’arrêt, et non la liaison avec l’aya suivante.', ar: 'هذا المثال خاص بالوقف، وليس حكمًا عامًا عند وصل الآية بما بعدها.' }, question: { en: 'In this example, when is the final daal saakin?', fr: 'Ici, quand le dal final devient-il sans voyelle ?', ar: 'متى تسكن الدال الأخيرة في هذا المثال؟' }, choices: { en: ['When stopping', 'Only when speeding up', 'Never'], fr: ['À l’arrêt', 'Seulement en accélérant', 'Jamais'], ar: ['عند الوقف', 'عند الإسراع فقط', 'أبدًا'] }, answer: 0, source: 'https://alquran.cloud/tajweed-guide', reviewStatus: 'editorial-draft' },
    { id: 'madd', name: 'Natural Madd', ar: 'المد الطبيعي', surah: 113, ayah: 2, highlight: 'مَا', description: { en: 'The alif in this word lengthens the preceding fat-ha. This natural madd is taught as two counts at the recitation’s pace.', fr: 'L’alif allonge la fatha précédente. Ce madd naturel se lit sur deux temps au rythme de la récitation.', ar: 'الألف في هذه الكلمة تمد الفتحة قبلها. مقدار المد الطبيعي حركتان بحسب سرعة القراءة.' }, tip: { en: 'Not all madd rules have the same duration. This lesson covers natural madd only.', fr: 'Tous les types de madd n’ont pas la même durée. Cette leçon porte uniquement sur le madd naturel.', ar: 'ليست كل المدود بالمقدار نفسه. هذا الدرس للمد الطبيعي فقط.' }, question: { en: 'How many counts for this natural madd?', fr: 'Combien de temps pour ce madd naturel ?', ar: 'كم مقدار هذا المد الطبيعي؟' }, choices: { en: ['Two counts', 'Always six counts', 'No lengthening'], fr: ['Deux temps', 'Toujours six temps', 'Aucun allongement'], ar: ['حركتان', 'ست حركات دائمًا', 'لا مد'] }, answer: 0, source: 'https://alquran.cloud/tajweed-guide', reviewStatus: 'editorial-draft' }
];
/** English translation of one ayah (Pickthall, 1930, via Tanzil.net), exactly as published. */
export const TRANSLATION_SOURCE = { id: TRANSLATION.id, name: TRANSLATION.name, translator: TRANSLATION.translator, source: TRANSLATION.source, url: TRANSLATION.url } as const;
export function translation(surah: number, ayah: number): string { verse(surah, ayah); return TRANSLATION.surahs[surah - 1]![ayah - 1]!; }
