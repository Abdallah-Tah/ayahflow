/** Check my recitation: on-device comparison of what is recited with a chosen passage (Tilawa 1.0 preview, lite model).
 * The microphone opens only from a tap and every track stops on stop, background and navigation. Audio goes to the
 * local recogniser and is discarded. Nothing is saved, scored, sent or added to reviews; a flag is a hint to check, not a verdict. */
import INCLUDED from './recite-build.js';
import { connectCapture } from './voice.js';
import { ayahWords, recitedWordIndices } from './engine.js';

export type FlagKind = 'wrong_word' | 'omitted_word' | 'added_word' | 'skipped_passage';
export interface Flag { id: string; state: 'suspected' | 'confirmed' | 'resolved' | 'uncertain'; kind: FlagKind; ayah: number; word: number; at: number }
export interface Passage { surah: number; from: number; to: number }
export type ReciteStatus = 'loading' | 'listening' | 'finishing' | 'done';
export interface Recite { status: ReciteStatus; passage: Passage; place: 'acquiring' | 'locked' | 'ambiguous' | 'lost'; ayah: number; word: number; flags: Flag[]; ended: '' | 'background'; locked: boolean; peak: number; level: number; sent: number; heard: number }
export type ReciteError = 'mic' | 'model';
/** The single-file preview has no recogniser or model beside it. */
export const reciteAvailable = INCLUDED && globalThis.location?.protocol !== 'file:';

/** The flags to show: confirmed ones only, in the order heard. Suspicions, self-corrections and unclear audio are not shown. */
export function shownFlags(flags: readonly Flag[]): Flag[] { return flags.filter(f => f.state === 'confirmed').sort((a, b) => a.at - b.at); }
export function withFlag(flags: readonly Flag[], f: Flag): Flag[] { return [...flags.filter(x => x.id !== f.id), f]; }
/** A recogniser word number (1-based, recited words only) as an index into the ayah's displayed tokens, or -1. */
export function tokenOf(text: string, word: number): number { return recitedWordIndices(text)[word - 1] ?? -1; }
/** Whether a displayed token has been passed. Its place never moves back within a run. */
export function passed(text: string, ayah: number, token: number, at: { ayah: number; word: number }): boolean {
    if (ayah !== at.ayah) return ayah < at.ayah;
    const here = tokenOf(text, at.word);
    return here >= 0 && token < ayahWords(text).length && token <= here;
}

/** Root mean square of one chunk: how loud the microphone is, for the meter and to tell silence from unrecognised speech. */
export function loudness(samples: Float32Array): number { let sum = 0; for (const x of samples) sum += x * x; return samples.length ? Math.sqrt(sum / samples.length) : 0; }
/** What the end of a run may claim: nothing is said about the recitation unless it was actually followed. */
export function outcome(r: Pick<Recite, 'locked' | 'peak'>): 'checked' | 'silent' | 'lost' { return r.locked ? 'checked' : r.peak < .004 ? 'silent' : 'lost'; }
/** Seconds of sound still waiting to be recognised. */
export function behind(r: Pick<Recite, 'sent' | 'heard'>): number { return Math.max(0, (r.sent - r.heard) / 1000); }
let drawing = 0;
/** At most ten redraws a second: recognition needs the main thread more than the screen does. */
function soon(): void { drawing ||= window.setTimeout(() => { drawing = 0; if (current) changed(); }, 100); }

let current: Recite | null = null, changed: () => void = () => { }, failed: (e: ReciteError) => void = () => { };
let engine: { postMessage(m: unknown): void } | null = null, ready: Promise<void> | null = null, rejectReady: (e: Error) => void = () => { };
let stream: MediaStream | null = null, context: AudioContext | null = null, off: (() => void) | null = null, lock: { release(): Promise<void> } | null = null, run = 0, ending = 0;
const base = () => new URL('./voice/', document.baseURI);
export const reciting = (): Recite | null => current;
export const reciteListening = (): boolean => !!current && current.status !== 'done';

type Message = { type: 'decoded'; id: number; phonemes: string } | { type: 'ready' } | { type: 'error'; message: string } | { type: 'ended'; run: number } | { type: 'heard'; run: number; ms: number } | { type: 'place'; run: number; state: Recite['place']; ayah: number; word: number } | ({ type: 'flag'; run: number } & Flag);
function onMessage(m: Message, resolve: () => void): void {
    if (m.type === 'ready') { resolve(); return; }
    if (m.type === 'decoded') { decoding.get(m.id)?.(m.phonemes); decoding.delete(m.id); return; }
    if (m.type === 'error') { for (const r of decoding.values()) r(''); decoding.clear(); rejectReady(new Error(m.message)); if (current && current.status !== 'loading') fail('model'); return; }
    if (!current || m.run !== run) return;
    if (m.type === 'heard') { current.heard += m.ms; soon(); return; }
    if (m.type === 'place') { current.place = m.state; if (m.state === 'locked') current.locked = true; if (m.state === 'locked' && (m.ayah > current.ayah || (m.ayah === current.ayah && m.word > current.word))) { current.ayah = m.ayah; current.word = m.word; } soon(); return; }
    else if (m.type === 'flag') { const { id, state, kind, ayah, word, at } = m; current.flags = withFlag(current.flags, { id, state, kind, ayah, word, at }); }
    else if (m.type === 'ended') { clearTimeout(ending); current.status = 'done'; }
    changed();
}
function ensureEngine(): Promise<void> {
    if (ready) return ready;
    ready = new Promise<void>((resolve, reject) => {
        rejectReady = reject;
        import(new URL('check.js', base()).href).then((m: { connect(to: (m: Message) => void): (m: unknown) => void }) => { const send = m.connect(x => onMessage(x, resolve)); engine = { postMessage: send }; send({ type: 'init' }); }, reject);
    });
    return ready;
}
/** Every track stops here, whatever ended the run. */
function closeMicrophone(): void {
    stream?.getTracks().forEach(t => t.stop()); stream = null;
    off?.(); off = null;
    void context?.close().catch(() => { }); context = null;
    void lock?.release().catch(() => { }); lock = null;
}
function fail(reason: ReciteError): void { closeMicrophone(); clearTimeout(ending); current = null; run++; if (reason === 'model') release(); failed(reason); }
function release(): void { engine?.postMessage({ type: 'release' }); engine = null; ready = null; for (const r of decoding.values()) r(''); decoding.clear(); }

const decoding = new Map<number, (phonemes: string) => void>();
let decodeId = 0;
/** Loads the recogniser (the first time takes a few seconds). Rejects when this build has no model. */
export function prepareDecoder(): Promise<void> { return INCLUDED ? ensureEngine() : Promise.reject(new Error('not included')); }
/** Frees the recogniser's memory unless a recitation check is using it. */
export function releaseDecoder(): void { if (!current) release(); }
/** The phonemes the recogniser hears in one short phrase of 16 kHz audio. The audio is not kept. */
export async function decodePhrase(samples: Float32Array): Promise<string> {
    await prepareDecoder();
    const id = ++decodeId;
    return new Promise<string>(resolve => { decoding.set(id, resolve); engine!.postMessage({ type: 'decode', id, samples }); });
}
/** Call directly from the tap, so the audio context and the permission prompt keep the gesture. */
export async function startRecite(passage: Passage, onChange: () => void, onError: (e: ReciteError) => void): Promise<void> {
    if (!INCLUDED || reciteListening()) return;
    const mine = ++run;
    changed = onChange; failed = onError;
    current = { status: 'loading', passage, place: 'acquiring', ayah: passage.from, word: 0, flags: [], ended: '', locked: false, peak: 0, level: 0, sent: 0, heard: 0 };
    const ctx = context = new AudioContext();
    void ctx.resume().catch(() => { });
    ctx.addEventListener('statechange', () => { if (context === ctx && ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => { }); }); // iOS pauses audio when the microphone opens
    const asked = navigator.mediaDevices?.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    changed();
    let s: MediaStream;
    try { if (!asked) throw new Error('no microphone'); s = await asked; }
    catch { if (run === mine) fail('mic'); return; }
    if (run !== mine) { s.getTracks().forEach(t => t.stop()); return; } // stopped while the permission was open
    stream = s;
    s.getTracks()[0]?.addEventListener('ended', () => { if (run === mine) void stopRecite(); }); // a call or another app took the microphone
    try { await ensureEngine(); }
    catch { if (run === mine) fail('model'); return; }
    if (run !== mine || !current) return;
    engine!.postMessage({ type: 'start', run: mine, ...passage });
    const close = await connectCapture(ctx, ctx.createMediaStreamSource(s), new URL('capture-worklet.js', base()).href, samples => {
        if (run !== mine || current?.status !== 'listening') return;
        current.level = loudness(samples); current.peak = Math.max(current.peak, current.level); current.sent += samples.length / 16;
        engine?.postMessage({ type: 'audio', run: mine, samples });
        soon();
    });
    if (run !== mine || !current) { close(); return; }
    off = close;
    await ctx.resume().catch(() => { });
    current.status = 'listening';
    changed();
    const wake = (navigator as unknown as { wakeLock?: { request(k: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
    const held = await wake?.request('screen').catch(() => null);
    if (held) { if (run === mine && reciteListening()) lock = held; else void held.release().catch(() => { }); }
}
/** Stops the microphone at once, then lets the recogniser decide what it has already heard. */
export async function stopRecite(why: Recite['ended'] = ''): Promise<void> {
    if (!current || current.status === 'done' || current.status === 'finishing') return;
    const heard = current.status === 'listening', mine = run;
    closeMicrophone();
    current.ended = why;
    if (!heard) { current = null; run++; engine?.postMessage({ type: 'cancel' }); changed(); return; }
    current.status = 'finishing';
    engine?.postMessage({ type: 'end', run: mine });
    ending = window.setTimeout(() => { if (run === mine && current?.status === 'finishing') fail('model'); }, 30000);
    changed();
}
/** Leaves the check: results go, the microphone is off and the model's memory is freed. */
export function closeRecite(): void { closeMicrophone(); clearTimeout(ending); current = null; run++; release(); }
