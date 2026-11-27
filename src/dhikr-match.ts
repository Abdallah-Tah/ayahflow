/* Does what the recogniser heard contain the dhikr on screen? Both sides are reduced to a comparison key: consonants and
 * hamza only, without vowel marks, long-vowel letters or the model's elongation marks. The dhikr text itself is never
 * changed or shown in this form; the key exists only to compare. A phrase counts when the heard key holds the dhikr's key
 * within a small number of edits, so a slip of one or two sounds still counts and another phrase or word does not. */

const MARKS = /[ً-ٰٟۖ-ۭـ]/g; // harakat, shadda, sukun, dagger alif, Quranic marks, tatweel
const HAMZA = /[أإآٱءؤئ]/g;
const DROP = /[اىۦۥٲڇں۾\s]/g; // long-vowel letters and the recogniser's elongation and qalqala marks

/** The comparison key of an Arabic phrase or of recognised phonemes. A phrase that starts with the article (ال) is said
 * with a hamza when it begins speech, so the key starts with one too. */
export function dhikrKey(text: string): string {
    let s = text.normalize('NFC').replace(MARKS, '').replace(/ة/g, 'ه').replace(/ی/g, 'ي');
    s = s.trim().replace(/^ا/, 'ء');
    return s.replace(HAMZA, 'ء').replace(DROP, '').replace(/[^\u0621-\u064A\u0671-\u06FF]/g, ''); // Arabic letters only
}
/** True when the text has Arabic letters to listen for (a counter the user named in another script cannot be checked). */
export function checkable(text: string): boolean { return dhikrKey(text).length >= 3; }
/** How many edits may separate what was heard from the dhikr: about a quarter of its sounds, at least one. */
export function allowance(key: string): number { return Math.max(1, Math.floor(key.length * .26)); }

/** Where the key is found in `heard` (it may start and end anywhere): its edit distance and where it ends. With `within`,
 * the first place that is close enough, followed to where it fits best, so that dhikr said one after another are found in
 * the order they were said; without it, the best place anywhere. */
export function findIn(heard: string, key: string, within = -1): { cost: number; end: number } {
    const n = key.length;
    let col = Array.from({ length: n + 1 }, (_, i) => i), best = { cost: n, end: 0 };
    for (let j = 1; j <= heard.length; j++) {
        const next = [0];
        for (let i = 1; i <= n; i++) next[i] = Math.min(col[i]! + 1, next[i - 1]! + 1, col[i - 1]! + (key[i - 1] === heard[j - 1] ? 0 : 1));
        const c = next[n]!;
        if (within >= 0 && best.cost <= within && c >= best.cost) break; // the first close match has stopped improving
        if (c < best.cost) best = { cost: c, end: j };
        col = next;
    }
    return best;
}

/** Keeps what was heard across pauses (a long dhikr may be said in two breaths) and counts each time the dhikr is in it. */
export class DhikrMatcher {
    private heard = '';
    constructor(private key: string) { }
    get target(): string { return this.key; }
    /** A new dhikr is on screen (the next step of a counter): start listening for it afresh. */
    retarget(text: string): void { const k = dhikrKey(text); if (k !== this.key) { this.key = k; this.heard = ''; } }
    /** Adds recognised phonemes; returns how many times the dhikr was completed in them. */
    feed(phonemes: string): number {
        if (this.key.length < 3) return 0;
        this.heard += dhikrKey(phonemes);
        let found = 0;
        for (; ;) {
            const m = findIn(this.heard, this.key, allowance(this.key));
            if (m.cost > allowance(this.key)) break;
            found++; this.heard = this.heard.slice(m.end);
        }
        // Keep only enough to finish a dhikr begun in the last breath.
        if (this.heard.length > this.key.length * 2) this.heard = this.heard.slice(-this.key.length * 2);
        return found;
    }
}
