/** The tasbih: one strand of beads on a cord, with a gap where the thumb pulls. Each tap draws the next bead down across
 * the gap to the beads already counted. The beads are shaded in code, so no picture is bundled.
 *
 * This module only draws. It never changes a count: what it shows always comes from the count the app gives it. */
import { TASBIH_BEADS, type TasbihBeads } from './engine.js';

/* ---- Pure rules (tested) ------------------------------------------------------------------------------- */

/** Latin spellings of the two istighfar phrases, a reading aid only. Matched against the exact source Arabic, so any other
 * text simply shows none. Awaiting review by someone qualified (docs/ARABIC-AUDIT.md). */
const PHONETICS: Readonly<Record<string, string>> = {
    'أَسْتَغْفِرُ اللَّهَ': 'Astaghfirullah',
    'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ': 'Astaghfirullah wa atubu ilayh'
};
export function phoneticFor(text: string): string | null { return PHONETICS[text] ?? null; }

/** Beads on a strand for a single-phrase target: the target itself, repeated up to at least 15 beads for very short ones. */
const MIN_CYCLE = 15;
export function cycleFor(total: number): number { const t = Math.max(1, Math.floor(total)); return t >= MIN_CYCLE ? t : t * Math.ceil(MIN_CYCLE / t); }
/** A divider follows every full 33 beads with another full 33 still to come, so a strand of 99 or 100 has two, as on a real tasbih. */
export function markersFor(cycle: number): number[] { const out: number[] = []; for (let b = 33; b + 33 <= cycle; b += 33) out.push(b); return out; }

/** What the strand holds for a counter. Each phrase of a counter is a run of beads, with a divider between runs, so
 * 33 + 33 + 33 is 99 beads with dividers after 33 and 66, 33 + 33 + 34 is 100, and 10 + 10 + 10 is 30. A final single
 * phrase (the tahlil that closes 33 + 33 + 33) is not a bead: it is said once the strand is through (`ending`). */
export interface Strand { beads: number; marks: readonly number[]; ending: boolean }
export function strandFor(steps: readonly { count: number }[], total: number): Strand {
    const ending = steps.length > 1 && steps[steps.length - 1]!.count === 1, runs = ending ? steps.slice(0, -1) : steps;
    const sum = runs.reduce((a, s) => a + s.count, 0);
    if (runs.length > 1 && sum <= 100) {
        const marks: number[] = []; let at = 0;
        for (const s of runs.slice(0, -1)) { at += s.count; marks.push(at); }
        return { beads: sum, marks, ending };
    }
    const beads = total > 100 ? (total % 99 === 0 ? 99 : 100) : cycleFor(total);
    return { beads, marks: markersFor(beads), ending: false };
}
/** Where a count puts the strand: how many beads have crossed in all (`at`, rounds included, so a new round carries on
 * round the same loop), and whether the closing phrase of this round has been said. */
export function placeOf(count: number, s: Strand): { at: number; ended: boolean } {
    if (count <= 0) return { at: 0, ended: false };
    const round = s.beads + (s.ending ? 1 : 0), n = Math.floor(count), k = ((n - 1) % round) + 1;
    return { at: Math.floor((n - 1) / round) * s.beads + Math.min(k, s.beads), ended: s.ending && k === round };
}
/** The piece that hangs above bead `k` (any whole number: the strand is a loop): the long head bead after the last bead
 * of the loop, a divider after each marked bead, otherwise nothing. */
export function pieceAfter(k: number, s: Strand): 'head' | 'divider' | null {
    const local = ((k - 1) % s.beads + s.beads) % s.beads + 1;
    return local === s.beads ? 'head' : s.marks.includes(local) ? 'divider' : null;
}
export interface Geometry { gapTop: number; gapBottom: number; bead: number; height: number }
export interface Placed { k: number; y: number; piece: 'head' | 'divider' | null; pieceY: number; pieceH: number }
const PIECE = { head: .62, divider: .38 } as const;
/** Every bead in view while `shown` beads have crossed (a fraction while one is crossing), by the y of its centre. Beads
 * still to count are stacked above the gap and counted ones below it; nothing overlaps at any moment. */
export function layoutStrand(shown: number, s: Strand, g: Geometry): Placed[] {
    const m = Math.floor(shown), f = shown - m, d = g.bead, extra = (k: number) => { const p = pieceAfter(k, s); return p ? PIECE[p] * d : 0; };
    const out: Placed[] = [];
    const put = (k: number, y: number) => { const pieceH = extra(k); out.push({ k, y, piece: pieceAfter(k, s), pieceY: y - d / 2 - pieceH / 2, pieceH }); };
    const step = (d + extra(m + 1)) * f;
    put(m + 1, (g.gapTop - d / 2) * (1 - f) + (g.gapBottom + extra(m + 1) + d / 2) * f);
    for (let k = m + 2, edge = g.gapTop - d - extra(m + 1) + step; edge > -d; k++) { put(k, edge - d / 2); edge -= d + extra(k); }
    for (let k = m, edge = g.gapBottom + step; edge < g.height + d; k--) { const e = extra(k); put(k, edge + e + d / 2); edge += e + d; }
    return out;
}
/** The next value of the drawing on its way to `to`: eased out, and never past it. */
export function ease(from: number, to: number, k: number): number { const x = Math.max(0, Math.min(1, k)); return from + (to - from) * (1 - Math.pow(1 - x, 3)); }

/* ---- Beads ---------------------------------------------------------------------------------------------- */

type RGB = readonly [number, number, number];
/** Each material: its light, middle and dark colours, its pattern, how sharp its shine is, and how much light comes through. */
interface Material { light: RGB; mid: RGB; dark: RGB; pattern: 'wood' | 'cloud' | 'vein' | 'clear'; shine: number; glow: number }
const MATERIALS: Record<TasbihBeads, Material> = {
    olive: { light: [246, 192, 108], mid: [206, 140, 60], dark: [82, 40, 12], pattern: 'wood', shine: .8, glow: 0 },
    ebony: { light: [92, 80, 70], mid: [52, 44, 39], dark: [14, 11, 10], pattern: 'wood', shine: .9, glow: 0 },
    amber: { light: [255, 200, 96], mid: [226, 126, 28], dark: [112, 44, 6], pattern: 'clear', shine: 1, glow: .75 },
    crystal: { light: [240, 248, 252], mid: [170, 190, 200], dark: [66, 84, 94], pattern: 'clear', shine: 1, glow: .55 },
    smoky: { light: [176, 152, 126], mid: [104, 86, 70], dark: [34, 27, 22], pattern: 'clear', shine: 1, glow: .4 },
    rose: { light: [255, 222, 228], mid: [226, 160, 176], dark: [140, 78, 98], pattern: 'cloud', shine: .9, glow: .35 },
    emerald: { light: [104, 190, 142], mid: [28, 112, 70], dark: [4, 40, 24], pattern: 'cloud', shine: 1, glow: .15 },
    sapphire: { light: [128, 166, 244], mid: [46, 84, 176], dark: [10, 24, 72], pattern: 'cloud', shine: 1, glow: .25 },
    pearl: { light: [255, 250, 240], mid: [228, 218, 200], dark: [150, 138, 120], pattern: 'cloud', shine: .6, glow: .1 },
    turquoise: { light: [132, 222, 210], mid: [56, 168, 156], dark: [50, 42, 30], pattern: 'vein', shine: .6, glow: 0 }
};
if (Object.keys(MATERIALS).length !== TASBIH_BEADS.length) throw new Error('Tasbih: a bead has no drawing');

const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const fade = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
function noise(x: number, y: number, z: number): number {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
    const row = (j: number, k: number) => mix(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), u);
    return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}
const fbm = (x: number, y: number, z: number) => noise(x, y, z) * .6 + noise(x * 2.1, y * 2.1, z * 2.1) * .28 + noise(x * 4.3, y * 4.3, z * 4.3) * .12;
const smooth = (a: number, b: number, x: number) => fade(Math.max(0, Math.min(1, (x - a) / (b - a))));
/** How dark the pattern is at a point of the ball (0 light … 1 dark). `seed` gives each bead its own cut of the material. */
function pattern(p: Material['pattern'], x: number, y: number, z: number, seed: number): number {
    if (p === 'wood') {
        // Growth rings round an axis that leans differently on each bead, bent by the figure of the wood.
        const bend = fbm(x * 1.5 + seed * 7, y * 1.5, z * 1.5 + seed * 3);
        const r = Math.hypot(x + Math.sin(seed * 5) * .9 + (bend - .5) * 1.1, z - 1.1 + (bend - .5) * .8 + y * Math.cos(seed * 3) * .5);
        const t = r * 5.6 + fbm(x * 3 + seed, y * .8, z * 3) * 1.2, ring = t - Math.floor(t);
        const line = smooth(.6, .84, ring) * (1 - smooth(.86, 1, ring));
        return Math.min(1, .16 + bend * .28 + line * (.4 + .5 * noise(x * 4, y * 4, seed)) + (noise(x * 22, y * 5, z * 22 + seed) - .5) * .14);
    }
    const n = fbm(x * 1.7 + seed * 9, y * 1.7, z * 1.7);
    if (p === 'vein') { const v = Math.abs(fbm(x * 2.2 + seed * 5, y * 2.2, z * 2.2) - .5); return Math.min(1, n * .4 + (1 - smooth(0, .035, v)) * .75); }
    return p === 'cloud' ? smooth(.2, .85, n) * .75 : smooth(.15, .9, n) * .5;
}
/** One bead, `px` pixels across: the material wrapped on a ball, lit from the upper left. */
function makeBead(m: Material, px: number, seed: number): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = c.height = px;
    const g = c.getContext('2d')!, img = g.createImageData(px, px), R = px / 2 - 1, L = [-.46, -.62, .64] as const;
    const ca = Math.cos(seed * 2.3), sa = Math.sin(seed * 2.3);
    for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) {
        const x = (i + .5 - px / 2) / R, y = (j + .5 - px / 2) / R, rr = x * x + y * y, edge = (1 - Math.sqrt(rr)) * R;
        if (edge < -1) continue;
        const z = Math.sqrt(Math.max(0, 1 - rr)), lit = Math.max(0, x * L[0] + y * L[1] + z * L[2]);
        const d = pattern(m.pattern, x * ca - y * sa, x * sa + y * ca, z, seed);
        // Reflected light of a window: a soft-edged patch, plus a wide sheen around it.
        const hz = 2 * lit * z - L[2], spec = Math.pow(Math.max(0, hz), 60) * 1.1 + Math.pow(Math.max(0, hz), 9) * .22;
        const through = m.glow * Math.pow(Math.max(0, x * .5 + y * .7 + .25), 2) * (1 - rr * .5);
        const shade = .12 + .98 * lit + through, rim = 1 - Math.pow(rr, 4) * .5;
        const at = (j * px + i) * 4;
        for (let n = 0; n < 3; n++) {
            const base = d < .5 ? mix(m.light[n]!, m.mid[n]!, d * 2) : mix(m.mid[n]!, m.dark[n]!, d * 2 - 1);
            img.data[at + n] = Math.min(255, base * shade * rim + 255 * spec * m.shine);
        }
        img.data[at + 3] = 255 * Math.max(0, Math.min(1, edge + .5));
    }
    g.putImageData(img, 0, 0);
    return c;
}
/** The divider, `w` by `h` pixels: a flattened bead (a lentil) of the same material, lit like the beads. Drawn at the
 * screen's own pixel density so it is as sharp as the round beads beside it. */
function makeDisc(m: Material, w: number, h: number, seed: number): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d')!, img = g.createImageData(w, h), A = w / 2 - 1, B = h / 2 - 1, flat = B / A, L = [-.46, -.62, .64] as const;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = (i + .5 - w / 2) / A, y = (j + .5 - h / 2) / B, rr = x * x + y * y, edge = (1 - Math.sqrt(rr)) * B;
        if (edge < -1) continue;
        const z = Math.sqrt(Math.max(0, 1 - rr)), nx = x, ny = y / flat, nz = z, len = Math.hypot(nx, ny, nz) || 1;
        const lit = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / len), hz = 2 * lit * (nz / len) - L[2];
        const d = pattern(m.pattern, x, y * flat, z, seed);
        const spec = Math.pow(Math.max(0, hz), 60) * 1.1 + Math.pow(Math.max(0, hz), 9) * .22;
        const through = m.glow * Math.pow(Math.max(0, x * .5 + y * .4 + .25), 2) * (1 - rr * .5);
        const shade = .12 + .98 * lit + through, rim = 1 - Math.pow(rr, 4) * .45, at = (j * w + i) * 4;
        for (let n = 0; n < 3; n++) {
            const base = d < .5 ? mix(m.light[n]!, m.mid[n]!, d * 2) : mix(m.mid[n]!, m.dark[n]!, d * 2 - 1);
            img.data[at + n] = Math.min(255, base * .82 * shade * rim + 255 * spec * m.shine);
        }
        img.data[at + 3] = 255 * Math.max(0, Math.min(1, edge + .5));
    }
    g.putImageData(img, 0, 0);
    return c;
}
let disc: { key: string; img: HTMLCanvasElement } | null = null;
function discFor(design: TasbihBeads, w: number, h: number): HTMLCanvasElement {
    const key = `${design}/${w}x${h}`;
    if (disc?.key !== key) disc = { key, img: makeDisc(MATERIALS[design], w, h, 4.9) };
    return disc.img;
}
const VARIANTS = 5;
let made: { key: string; beads: HTMLCanvasElement[] } | null = null;
function beadsFor(design: TasbihBeads, px: number): HTMLCanvasElement[] {
    const key = `${design}/${px}`;
    if (made?.key !== key) made = { key, beads: Array.from({ length: VARIANTS }, (_, i) => makeBead(MATERIALS[design], px, 1.37 + i * 2.11)) };
    return made.beads;
}
const swatches = new Map<TasbihBeads, string>();
/** A small picture of one bead, for the list of beads. */
export function beadSwatch(design: TasbihBeads): string {
    let url = swatches.get(design);
    if (!url) { url = makeBead(MATERIALS[design], 132, 1.37).toDataURL(); swatches.set(design, url); }
    return url;
}

/* ---- The stage ------------------------------------------------------------------------------------------ */

export interface TasbihFrame { key: string; count: number; strand: Strand; beads: TasbihBeads; still: boolean }
let frame: TasbihFrame | null = null, stage: HTMLElement | null = null, canvas: HTMLCanvasElement | null = null;
let watch: ResizeObserver | null = null, raf = 0, listening = false;
let shown = 0, from = 0, target = 0, began = 0, length = 0, endedAt = 0;
let cw = 0, ch = 0, cx = 0, dpr = 1, ground = '15,51,38', geo: Geometry | null = null;
const reducedMotion = () => !!frame?.still || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Measures the stage. The gap is beside the count, so a tap pulls a bead past the number it raises. */
function fit(): void {
    if (!stage || !canvas) return;
    const box = canvas.parentElement!.getBoundingClientRect(), words = stage.querySelector('.tasbih-words')!.getBoundingClientRect();
    cw = box.width; ch = box.height; dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const bead = Math.max(64, Math.min(104, cw * .225)), gap = bead * 1.55, mid = words.top - box.top + words.height / 2;
    geo = { bead, gapTop: mid - gap / 2, gapBottom: mid + gap / 2, height: ch };
    const look = getComputedStyle(stage);
    ground = look.backgroundColor.match(/\d+/g)?.slice(0, 3).join(',') ?? ground;
    cx = look.direction === 'rtl' ? cw * .29 : cw * .71;
}
function drawCord(g: CanvasRenderingContext2D): void {
    const w = 5;
    g.fillStyle = '#8a5f2c'; g.fillRect(cx - w / 2, 0, w, ch);
    g.lineWidth = 1.4; g.strokeStyle = '#e0b878'; g.beginPath();
    for (let y = -w; y < ch; y += 4) { g.moveTo(cx - w / 2, y + 4); g.lineTo(cx + w / 2, y); }
    g.stroke();
    const round = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    round.addColorStop(0, 'rgba(0,0,0,.5)'); round.addColorStop(.4, 'rgba(0,0,0,0)'); round.addColorStop(1, 'rgba(0,0,0,.6)');
    g.fillStyle = round; g.fillRect(cx - w / 2, 0, w, ch);
}
/** A divider is a flattened bead of the strand's own material; the head bead is a long gold finial where the loop closes. */
function drawPiece(g: CanvasRenderingContext2D, p: Placed, d: number, glow: number, design: TasbihBeads): void {
    if (p.piece === 'divider') {
        const w = d * .78, h = p.pieceH * .92;
        g.save();
        if (glow > 0) { g.shadowColor = `rgba(239,220,173,${glow})`; g.shadowBlur = 26; }
        g.drawImage(discFor(design, Math.min(320, Math.round(w * dpr)), Math.min(160, Math.round(h * dpr))), cx - w / 2, p.pieceY - h / 2, w, h);
        g.restore();
        return;
    }
    const w = d * .34, h = p.pieceH, x = cx - w / 2, y = p.pieceY - h / 2;
    const m = g.createLinearGradient(x, 0, x + w, 0);
    for (const [at, c] of [[0, '#4a3310'], [.26, '#f6e2a4'], [.42, '#fff4d0'], [.6, '#b88b39'], [1, '#4a3310']] as const) m.addColorStop(at, c);
    g.save(); g.fillStyle = m;
    if (glow > 0) { g.shadowColor = `rgba(239,220,173,${glow})`; g.shadowBlur = 26; }
    g.beginPath();
    // a spindle between two collars
    g.ellipse(cx, p.pieceY, w / 2, h / 2, 0, 0, 7); g.rect(cx - w * .62, y, w * 1.24, h * .1); g.rect(cx - w * .62, y + h * .9, w * 1.24, h * .1);
    g.fill(); g.restore();
}
function draw(now: number): void {
    if (!frame || !canvas || !geo || !cw) return;
    const g = canvas.getContext('2d')!, d = geo.bead, f = frame, sprites = beadsFor(f.beads, Math.min(312, Math.round(d * dpr)));
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch);
    drawCord(g);
    const age = (now - endedAt) / 1400, ended = placeOf(f.count, f.strand).ended;
    for (const p of layoutStrand(shown, f.strand, geo)) {
        if (p.piece) drawPiece(g, p, d, ended && p.k === target ? (reducedMotion() ? .5 : Math.max(.4, 1 - age)) : 0, f.beads);
        g.drawImage(sprites[((p.k * 3) % VARIANTS + VARIANTS) % VARIANTS]!, cx - d / 2, p.y - d / 2, d, d);
        // Beads further from the gap fade into the page, so the eye rests where the count happens.
        const away = Math.max(geo.gapTop - p.y, p.y - geo.gapBottom, 0) / (d * 4.2);
        if (away > .12) { g.fillStyle = `rgba(${ground},${Math.min(.72, away * .6).toFixed(3)})`; g.beginPath(); g.arc(cx, p.y, d / 2, 0, 7); g.fill(); }
    }
}
function loop(now: number): void {
    raf = 0;
    if (!frame || document.hidden) return;
    const k = length ? (now - began) / length : 1;
    shown = k >= 1 ? target : ease(from, target, k);
    draw(now);
    if (k < 1 || now - endedAt < 1400) raf = requestAnimationFrame(loop);
}
function settle(): void { cancelAnimationFrame(raf); raf = 0; shown = from = target; length = 0; draw(performance.now()); }

/* On a cold launch iOS shows the web view before it has told it the screen's safe areas: every inset reads 0 for a moment
 * and the stage would jump when the real ones arrive. So it stays out of sight until the insets and fonts are in. */
export interface Insets { top: number; right: number; bottom: number; left: number }
/** True while the insets cannot be real yet: on iOS a portrait screen always has at least the status bar's inset. */
export function insetsProvisional(ins: Insets, ios: boolean, width: number, height: number): boolean {
    return ios && height > width && !(ins.top || ins.right || ins.bottom || ins.left);
}
const isIOS = () => (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor?.getPlatform?.() === 'ios';
let probe: HTMLElement | null = null, ready = false, waiting = false;
function insets(): Insets {
    if (!probe) {
        probe = document.createElement('div'); probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
        document.body.append(probe);
    }
    const s = getComputedStyle(probe), px = (v: string) => parseFloat(v) || 0;
    return { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) };
}
async function whenReady(): Promise<void> {
    if (ready || waiting) return;
    waiting = true;
    const until = performance.now() + 4000; // only a safety net, should the insets never look real on an unusual screen
    await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 4000))]);
    while (insetsProvisional(insets(), isIOS(), innerWidth, innerHeight) && performance.now() < until) await new Promise(r => setTimeout(r, 30));
    ready = true; waiting = false;
    document.documentElement.classList.remove('tasbih-wait');
    if (stage) { fit(); settle(); }
}
/** Draws into a freshly rendered stage. The canvas is kept between renders, so a tap only redraws the strand. */
export function mountTasbih(el: HTMLElement, next: TasbihFrame): void {
    const same = !!frame && frame.key === next.key && frame.strand.beads === next.strand.beads, place = placeOf(next.count, next.strand);
    const wasEnded = frame ? placeOf(frame.count, frame.strand).ended : false;
    frame = next; stage = el;
    canvas ??= document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.querySelector('.tasbih-cord')!.append(canvas);
    document.documentElement.classList.toggle('tasbih-wait', !ready);
    void whenReady();
    fit(); listen();
    watch?.disconnect();
    if (typeof ResizeObserver === 'function') {
        watch = new ResizeObserver(() => { fit(); draw(performance.now()); });
        for (const part of [canvas.parentElement!, el.querySelector('.tasbih-words')!]) watch.observe(part);
    }
    const step = place.at - target, now = performance.now();
    if (!same) { endedAt = -1e6; target = place.at; settle(); return; }
    if (place.ended && !wasEnded) endedAt = now;
    target = place.at;
    if (reducedMotion() || Math.abs(target - shown) > 8) { settle(); return; } // a reset or a long jump is shown at once
    if (step) { from = shown; began = now; length = 210; }
    if (!raf) { draw(now); raf = requestAnimationFrame(loop); }
}
export function unmountTasbih(): void {
    watch?.disconnect(); watch = null;
    cancelAnimationFrame(raf); raf = 0;
    document.documentElement.classList.remove('tasbih-wait');
    frame = null; stage = null;
}
function listen(): void {
    if (listening) return;
    listening = true;
    window.addEventListener('resize', () => { if (stage && frame) { fit(); draw(performance.now()); } });
    document.addEventListener('visibilitychange', () => { if (frame) settle(); });
    // Light or dark can change while the stage is open (a system setting): the fade follows the new page.
    new MutationObserver(() => { if (stage && frame) { fit(); draw(performance.now()); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
