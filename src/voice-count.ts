/* Counting by voice on the tasbih. It hears each phrase said aloud, with a pause after it, and moves one bead. It does not
 * know the words: it is a sound-and-pause detector, and the screen says so. The microphone opens only from a tap on the
 * Voice switch and closes when the switch is turned off, the stage is left, the app is hidden, or the round is complete.
 * Nothing is recorded, kept or sent: each slice of sound is reduced to one loudness number and dropped. */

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

export interface Detector { push(now: number, db: number): boolean; readonly floor: number; readonly speaking: boolean }
/** Feeds loudness readings (dB) in time order; `push` returns true at the end of each phrase. */
export function phraseDetector(): Detector {
    let floor = -60, speech = 0, quiet = 0, began = -1, lastSpeech = 0, prev = -1, deafUntil = -1;
    return {
        get floor() { return floor; },
        get speaking() { return began >= 0; },
        push(now: number, db: number): boolean {
            const dt = prev < 0 ? VOICE.frame : Math.min(200, Math.max(0, now - prev)); prev = now;
            // The room's level follows quiet quickly and loud only slowly, so speech does not become the floor.
            floor = db < floor ? floor + (db - floor) * .3 : floor + (db - floor) * .004;
            floor = Math.max(VOICE.floorDb, floor);
            const loud = db > Math.min(VOICE.loudest, floor + VOICE.above) && db > floor + VOICE.above * .6;
            if (now < deafUntil) { speech = 0; return false; }
            if (began < 0) {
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

export type VoiceState = 'off' | 'starting' | 'listening' | 'nomic';
let stream: MediaStream | null = null, ctx: AudioContext | null = null, timer = 0, state: VoiceState = 'off', run = 0;
let onPhrase: (() => void) | null = null, onLevel: ((level: number, speaking: boolean) => void) | null = null, onState: ((s: VoiceState) => void) | null = null;
export function voiceState(): VoiceState { return state; }
function set(s: VoiceState): void { state = s; onState?.(s); }

/** Opens the microphone. Call only from a tap. */
export async function startVoiceCount(h: { phrase: () => void; level: (level: number, speaking: boolean) => void; state: (s: VoiceState) => void }): Promise<void> {
    stopVoiceCount();
    onPhrase = h.phrase; onLevel = h.level; onState = h.state;
    const mine = ++run;
    set('starting');
    try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('no microphone');
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const c = new AC(); ctx = c; void c.resume(); // resumed inside the tap, as iOS asks
        const s = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (mine !== run) { for (const t of s.getTracks()) t.stop(); return; } // turned off while the permission was asked
        stream = s;
        const an = c.createAnalyser(); an.fftSize = 1024;
        c.createMediaStreamSource(s).connect(an);
        const buf = new Float32Array(an.fftSize), det = phraseDetector();
        for (const t of s.getTracks()) t.addEventListener('ended', () => { if (mine === run) fail(); });
        timer = window.setInterval(() => {
            an.getFloatTimeDomainData(buf);
            let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i]! * buf[i]!;
            const db = 10 * Math.log10(sum / buf.length + 1e-12), now = performance.now();
            const phrase = det.push(now, db);
            onLevel?.(Math.max(0, Math.min(1, (db - det.floor) / 30)), det.speaking);
            if (phrase) onPhrase?.();
        }, VOICE.frame);
        set('listening');
    } catch {
        if (mine === run) fail();
    }
}
function fail(): void { const tell = onState; stopVoiceCount(); state = 'nomic'; tell?.('nomic'); state = 'off'; }
/** Closes the microphone and forgets the listeners. Safe to call at any time. */
export function stopVoiceCount(): void {
    run++;
    if (timer) clearInterval(timer); timer = 0;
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
