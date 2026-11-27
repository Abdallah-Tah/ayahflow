/* Counting by voice on the tasbih. Each phrase said aloud, with a pause after it, is cut out of the microphone's sound and
 * handed to the on-device recogniser; the page counts it only when the dhikr on screen is in what was heard (see
 * dhikr-match.ts). The microphone opens only from a tap on the Voice switch and closes when the switch is turned off, the
 * stage is left, the app is hidden, or the round is complete. Nothing is recorded, kept or sent: each phrase's sound is
 * dropped once it has been heard. */
import { connectCapture } from './voice.js';

/** How the detector decides, all in milliseconds or decibels. */
export const VOICE = {
    frame: 20, // one loudness reading every 20 ms
    above: 13, // speech is this far above the room's own level
    floorDb: -72, // the room is never taken as quieter than this
    loudest: -50, // nor as needing more than this to count as speech
    start: 60, // so much speech before a phrase has begun (a click is shorter)
    pause: 240, // so much quiet after it before it is counted
    shortest: 250, // a phrase shorter than this is a cough or a knock, not dhikr
    deaf: 220 // after a count, the bead's own click is not heard as a phrase
} as const;

export interface Detector { push(now: number, db: number): boolean; hush(until: number): void; readonly floor: number; readonly speaking: boolean }
/** Feeds loudness readings (dB) in time order; `push` returns true at the end of each phrase. */
export function phraseDetector(): Detector {
    let floor = -60, speech = 0, quiet = 0, began = -1, lastSpeech = 0, prev = -1, deafUntil = -1;
    return {
        get floor() { return floor; },
        get speaking() { return began >= 0; },
        // A click just after a count is not taken for the start of a phrase; speech already under way goes on.
        hush(until: number) { deafUntil = Math.max(deafUntil, until); },
        push(now: number, db: number): boolean {
            const dt = prev < 0 ? VOICE.frame : Math.min(200, Math.max(0, now - prev)); prev = now;
            // The room's level follows quiet quickly and loud only slowly, so speech does not become the floor.
            floor = db < floor ? floor + (db - floor) * .3 : floor + (db - floor) * .004;
            floor = Math.max(VOICE.floorDb, floor);
            const loud = db > Math.min(VOICE.loudest, floor + VOICE.above) && db > floor + VOICE.above * .6;
            if (began < 0) {
                if (now < deafUntil) { speech = 0; return false; }
                speech = loud ? speech + dt : 0;
                if (speech >= VOICE.start) { began = now - speech; lastSpeech = now; quiet = 0; }
                return false;
            }
            if (loud) { lastSpeech = now; quiet = 0; return false; }
            quiet += dt;
            if (quiet < VOICE.pause) return false;
            const long = lastSpeech - began;
            began = -1; speech = 0; quiet = 0;
            if (long < VOICE.shortest) return false;
            deafUntil = now + VOICE.deaf;
            return true;
        }
    };
}

/* ---- The microphone ------------------------------------------------------------------------------------------ */

const RATE = 16000, FRAME = RATE * VOICE.frame / 1000, BEFORE = 20; // 400 ms kept before speech
/** Speech that goes on without a pause is checked every 3 s or so (150 frames), cut at its quietest moment in the last
 * 600 ms (30 frames): usually the breath between two repetitions, so a word is rarely split. */
export const STRETCH = 150, SEEK = 30;
/** The next check starts 500 ms (25 frames) before the cut, so a word split there is heard whole the second time. Shorter
 * than one dhikr, so nothing already counted can be counted again. */
export const OVERLAP = 25;
/** Where to cut a run of speech: just after its quietest frame among the last `SEEK`. */
export function cutAt(levels: readonly number[]): number {
    let at = Math.max(0, levels.length - SEEK);
    for (let i = at; i < levels.length; i++) if (levels[i]! <= levels[at]!) at = i;
    return at + 1;
}
/** Joins frames of sound into one buffer. */
export function joined(frames: readonly Float32Array[]): Float32Array {
    const out = new Float32Array(frames.reduce((n, f) => n + f.length, 0)); let at = 0;
    for (const f of frames) { out.set(f, at); at += f.length; }
    return out;
}

export type VoiceState = 'off' | 'starting' | 'listening' | 'nomic';
let stream: MediaStream | null = null, ctx: AudioContext | null = null, close: (() => void) | null = null, state: VoiceState = 'off', run = 0, det: Detector | null = null;
let onPhrase: ((samples: Float32Array) => void) | null = null, onLevel: ((level: number, speaking: boolean) => void) | null = null, onState: ((s: VoiceState) => void) | null = null;
export function voiceState(): VoiceState { return state; }
function set(s: VoiceState): void { state = s; onState?.(s); }
/** After a count, the bead's own click is not taken for speech. */
export function hushVoice(ms: number): void { det?.hush(performance.now() + ms); }

/** Opens the microphone. Call only from a tap. `phrase` gets the sound of each phrase (16 kHz) and must not keep it. */
export async function startVoiceCount(h: { phrase: (samples: Float32Array) => void; level: (level: number, speaking: boolean) => void; state: (s: VoiceState) => void; worklet: string }): Promise<void> {
    stopVoiceCount();
    onPhrase = h.phrase; onLevel = h.level; onState = h.state;
    const mine = ++run;
    set('starting');
    try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no microphone');
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const c = new AC(); ctx = c; void c.resume(); // resumed inside the tap, as iOS asks
        c.addEventListener('statechange', () => { if (ctx === c && c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => undefined); }); // iOS pauses audio when the microphone opens
        const s = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
        if (mine !== run) { for (const t of s.getTracks()) t.stop(); return; } // turned off while the permission was asked
        stream = s;
        for (const t of s.getTracks()) t.addEventListener('ended', () => { if (mine === run) fail(); });
        const d = det = phraseDetector();
        let recent: Float32Array[] = [], recentDb: number[] = [], phrase: Float32Array[] | null = null, phraseDb: number[] = [], clock = performance.now();
        const off = await connectCapture(c, c.createMediaStreamSource(s), h.worklet, chunk => {
            if (mine !== run) return;
            for (let at = 0; at + FRAME <= chunk.length; at += FRAME) {
                const f = chunk.slice(at, at + FRAME);
                let sum = 0; for (let i = 0; i < f.length; i++) sum += f[i]! * f[i]!;
                const db = 10 * Math.log10(sum / f.length + 1e-12), was = d.speaking, done = d.push(clock += VOICE.frame, db);
                if (!was && d.speaking) { phrase = [...recent]; phraseDb = [...recentDb]; }
                if (phrase) { phrase.push(f); phraseDb.push(db); }
                else { recent.push(f); recentDb.push(db); if (recent.length > BEFORE) { recent.shift(); recentDb.shift(); } }
                if (phrase && (done || !d.speaking)) {
                    // The end of a phrase (or a sound too short to be one, which is dropped).
                    const heard = phrase; phrase = null; phraseDb = []; recent = []; recentDb = [];
                    if (done) onPhrase?.(joined(heard));
                } else if (phrase && phrase.length >= STRETCH) {
                    // Still speaking: check what has been said so far and carry on listening from the cut.
                    const cut = cutAt(phraseDb);
                    onPhrase?.(joined(phrase.slice(0, cut)));
                    const from = Math.max(0, cut - OVERLAP);
                    phrase = phrase.slice(from); phraseDb = phraseDb.slice(from);
                }
                onLevel?.(Math.max(0, Math.min(1, (db - d.floor) / 30)), d.speaking);
            }
        });
        if (mine !== run) { off(); return; }
        close = off;
        await c.resume().catch(() => undefined);
        set('listening');
    } catch {
        if (mine === run) fail();
    }
}
function fail(): void { const tell = onState; stopVoiceCount(); state = 'nomic'; tell?.('nomic'); state = 'off'; }
/** Closes the microphone and forgets the listeners. Safe to call at any time. */
export function stopVoiceCount(): void {
    run++;
    close?.(); close = null; det = null;
    if (stream) for (const t of stream.getTracks()) t.stop();
    stream = null;
    void ctx?.close().catch(() => undefined); ctx = null;
    const was = state; state = 'off';
    if (was !== 'off') onState?.('off');
    onPhrase = onLevel = null; onState = null;
}
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoiceCount(); });
    window.addEventListener('pagehide', () => stopVoiceCount());
}
