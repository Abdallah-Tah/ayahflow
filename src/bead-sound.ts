/** The click of one bead on the next, made on the phone: no recording is bundled and nothing is downloaded. */
import type { TasbihBeads } from './engine.js';

interface Voice { modes: readonly (readonly [hz: number, level: number, seconds: number])[]; tick: number }
/** Wood is dull and short, stone brighter, glass brightest with a little ring. */
const WOOD: Voice = { modes: [[980, .55, .022], [1720, .4, .014], [2900, .2, .008]], tick: .5 };
const STONE: Voice = { modes: [[1850, .45, .02], [3150, .35, .014], [5200, .18, .008]], tick: .4 };
const GLASS: Voice = { modes: [[2600, .4, .034], [4300, .3, .024], [6900, .14, .012]], tick: .3 };
const voiceOf = (b: TasbihBeads): Voice => b === 'olive' || b === 'ebony' || b === 'amber' ? WOOD : b === 'crystal' || b === 'smoky' ? GLASS : STONE;
const PEAK = .5;
/** The samples of one click. `strong` (a phrase or a round finished) is the click answered by a lower one. */
export function clickSamples(rate: number, beads: TasbihBeads, strong = false): Float32Array<ArrayBuffer> {
    const v = voiceOf(beads), out = new Float32Array(Math.ceil(rate * (strong ? .34 : .16)));
    let seed = 20261124;
    const strike = (at: number, pitch: number, level: number, hold: number) => {
        for (let i = Math.floor(at * rate), n = 0; i < out.length; i++, n++) {
            const s = n / rate, open = Math.min(1, s / .0006);
            let y = 0;
            for (const [hz, a, d] of v.modes) y += a * Math.sin(2 * Math.PI * hz * pitch * s) * Math.exp(-s / (d * hold));
            seed = (seed * 16807) % 2147483647;
            y += v.tick * (seed / 1073741823 - 1) * Math.exp(-s / .0018);
            out[i]! += y * open * level;
        }
    };
    strike(0, 1, 1, 1);
    if (strong) strike(.1, .62, .9, 2.4);
    let top = 0; for (const y of out) top = Math.max(top, Math.abs(y));
    for (let i = 0; i < out.length; i++) out[i] = out[i]! / top * PEAK * Math.min(1, (out.length - 1 - i) / (rate * .01));
    return out;
}
let context: AudioContext | null = null, turn = 0;
const buffers = new Map<string, AudioBuffer>();
/** Plays one click. Call it from a tap only. Each is a hair higher or lower than the last, as real beads are. */
export function playBead(beads: TasbihBeads, strong = false): void {
    try {
        const ctx = context ??= new AudioContext(), key = `${beads}/${strong}`;
        // WebKit can create or leave the context suspended (first tap, after the app was in the background).
        if (ctx.state !== 'running') void ctx.resume().catch(() => { });
        let buffer = buffers.get(key);
        if (!buffer) { const s = clickSamples(ctx.sampleRate, beads, strong); buffer = ctx.createBuffer(1, s.length, ctx.sampleRate); buffer.copyToChannel(s, 0); buffers.set(key, buffer); }
        const src = ctx.createBufferSource();
        src.buffer = buffer; src.playbackRate.value = strong ? 1 : [1, .965, 1.03, .985, 1.045][turn++ % 5]!;
        src.connect(ctx.destination); src.start();
    } catch { /* no audio output: silent */ }
}
