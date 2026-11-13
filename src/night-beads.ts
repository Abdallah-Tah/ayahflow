/** Night beads: a full-screen tasbih look. A loose strand of beads lies round the count, with a head bead and tassel hanging
 * where its two ends meet, under a sky that follows the prayer times. Each tap pulls one bead across the slack in the cord,
 * from the side still to count to the side already counted. The beads, cord and tassel are drawn in code; the horizon is
 * the app's own prayer-time artwork.
 *
 * This module only draws. It never changes a count: what it shows always comes from the count the app gives it. */
import { NIGHT_DESIGNS, NIGHT_SHAPES, type NightDesign, type NightShape } from './engine.js';
import type { Times } from './prayer.js';

export type SkyName = 'fajr' | 'day' | 'asr' | 'sunset' | 'night';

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
/** Where a count puts the strand: how many beads are on the counted side, and whether the closing phrase has been said.
 * A count past the end of a round starts the next round from the beginning of the strand. */
export function placeOf(count: number, s: Strand): { counted: number; ended: boolean } {
    if (count <= 0) return { counted: 0, ended: false };
    const round = s.beads + (s.ending ? 1 : 0), k = ((Math.floor(count) - 1) % round) + 1;
    return { counted: Math.min(k, s.beads), ended: s.ending && k === round };
}
/** How far bead `k` (from 1) still is from the counted side while the strand shows `shown` beads counted: 1 not yet, 0 counted,
 * eased in between while it crosses. */
export function crossing(k: number, shown: number): number { const x = Math.max(0, Math.min(1, k - shown)); return x * x * (3 - 2 * x); }

/** Which sky Auto shows. With prayer times for the saved place: Fajr from Fajr to sunrise, Dhuhr (day) from sunrise to Asr,
 * Asr to Maghrib, Maghrib (sunset) to Isha, and Isha (night) from Isha until the next Fajr. The times are instants for the
 * place's own day, so time zones and clock changes are already in them; before Fajr is still the previous night.
 * With no usable times (no place saved, or Fajr or Isha that cannot be computed so far north), the phone's clock decides:
 * 04:00 Fajr, 06:00 day, 15:00 Asr, 18:00 Maghrib, 19:30 to 04:00 Isha. */
export function autoSkyAt(now: number, times: Times | null): SkyName {
    if (times && [times.fajr, times.sunrise, times.asr, times.maghrib, times.isha].every(Number.isFinite)) {
        if (now < times.fajr) return 'night';
        if (now < times.sunrise) return 'fajr';
        if (now < times.asr) return 'day';
        if (now < times.maghrib) return 'asr';
        if (now < times.isha) return 'sunset';
        return 'night';
    }
    const d = new Date(now), m = d.getHours() * 60 + d.getMinutes();
    return m >= 240 && m < 360 ? 'fajr' : m >= 360 && m < 900 ? 'day' : m >= 900 && m < 1080 ? 'asr' : m >= 1080 && m < 1170 ? 'sunset' : 'night';
}
/** The swing of the hanging piece, in radians from straight down: the head bead (`m`), stiff and heavy, and the tassel below
 * it (`t`), looser and lighter, pulled along by the head. `dvx` is a sideways jolt (px/s): the piece lags behind, so it
 * swings the other way. `wind` is a small steady push, for sway at rest. Damped so a jolt settles in under a second. */
export interface Swing { m: number; mv: number; t: number; tv: number }
export const SWING_REST: Readonly<Swing> = { m: 0, mv: 0, t: 0, tv: 0 };
export function swingStep(s: Swing, dt: number, dvx = 0, wind = 0): Swing {
    const push = Math.max(-900, Math.min(900, dvx));
    const mv = s.mv + (-38 * s.m - 5.5 * s.mv + .12 * wind) * dt - .0018 * push;
    const tv = s.tv + (-30 * s.t - 4.2 * s.tv + 9 * (s.m - s.t) + wind) * dt - .0065 * push;
    return { m: Math.max(-.24, Math.min(.24, s.m + mv * dt)), mv, t: Math.max(-.62, Math.min(.62, s.t + tv * dt)), tv };
}
/** The strand as a chain of loose pieces joined in a ring. Each can slide a little along the cord (`a`) and lift off it
 * (`n`), held by its own spring and tugged by its neighbours, so a pull on one bead travels outward as a ripple. Offsets are
 * capped so pieces never run through each other. Changes the chain in place: it runs every frame. */
export interface Chain { a: number[]; av: number[]; n: number[]; nv: number[] }
export function makeChain(size: number): Chain { const zeros = () => new Array<number>(size).fill(0); return { a: zeros(), av: zeros(), n: zeros(), nv: zeros() }; }
const CHAIN_MAX_A = 5, CHAIN_MAX_N = 6;
export function chainStep(c: Chain, dt: number, pulled = -1, along = 0, drop = 0): Chain {
    const size = c.a.length;
    if (pulled >= 0 && pulled < size) { c.av[pulled]! += along; c.nv[pulled]! += drop; }
    const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
    for (let k = 0; k < steps; k++) {
        for (let i = 0; i < size; i++) {
            const l = (i + size - 1) % size, r = (i + 1) % size;
            c.av[i]! += (-60 * c.a[i]! + 170 * (c.a[l]! + c.a[r]! - 2 * c.a[i]!) - 7 * c.av[i]!) * h;
            c.nv[i]! += (-46 * c.n[i]! + 120 * (c.n[l]! + c.n[r]! - 2 * c.n[i]!) - 6.5 * c.nv[i]!) * h;
        }
        for (let i = 0; i < size; i++) {
            const a = c.a[i]! + c.av[i]! * h, n = c.n[i]! + c.nv[i]! * h;
            c.a[i] = Math.max(-CHAIN_MAX_A, Math.min(CHAIN_MAX_A, a)); if (Math.abs(a) > CHAIN_MAX_A) c.av[i] = 0;
            c.n[i] = Math.max(-CHAIN_MAX_N, Math.min(CHAIN_MAX_N, n)); if (Math.abs(n) > CHAIN_MAX_N) c.nv[i] = 0;
        }
    }
    return c;
}
/** The next or previous item of a list of choices, wrapping round. */
export function stepChoice<T>(list: readonly T[], current: T, by: number): T { const i = Math.max(0, list.indexOf(current)); return list[(i + by + list.length) % list.length]!; }

/** The strand's resting line: a loose closed loop, pinched at the bottom where the head bead pulls it down, flattened a
 * little at the top where it sags, and uneven all round as a hand-strung tasbih lies. Points run from that bottom point
 * round the left side, over the top and down the right, filling a w × h box. */
export interface Pt { x: number; y: number }
export function loopLine(w: number, h: number, samples = 480): Pt[] {
    const raw: Pt[] = [], tau = Math.PI * 2;
    for (let i = 0; i < samples; i++) {
        const th = i / samples * tau, s = Math.sin(th), c = Math.cos(th);
        let x = -Math.sign(s) * Math.pow(Math.abs(s), .74), y = Math.sign(c) * Math.pow(Math.abs(c), .74);
        const dBottom = Math.min(th, tau - th), pinch = Math.exp(-((dBottom / .62) ** 2));
        x *= 1 - .5 * pinch; y += .24 * pinch + .07 * Math.exp(-(((th - Math.PI) / .7) ** 2));
        const f = 1 + .03 * Math.sin(2 * th + 1.3) + .022 * Math.sin(3 * th + .4) + .012 * Math.sin(5 * th + 2.2);
        raw.push({ x: x * f, y: y * f });
    }
    const xs = raw.map(p => p.x), ys = raw.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return raw.map(p => ({ x: (p.x - x0) / (x1 - x0) * w, y: (p.y - y0) / (y1 - y0) * h }));
}
/** Room on the cord, in bead radii: where the ends meet the head bead, per bead (times its length along the cord), per
 * divider, and the slack left over to pull beads across (in beads). */
const JOIN = 1.1, PB = 2.06, PS = 2.9, SLACK = 1.7;
/** The bead radius that fills a loop of length `len` with `beads` beads, `marks` dividers and the slack. */
export function beadRadius(len: number, beads: number, marks: number, along = 1): number { return len / (JOIN * 2 + PB * along * (beads + SLACK) + PS * marks); }

/* ---- Materials ------------------------------------------------------------------------------------------ */

const R = 33, RS = 3;
type Stop = readonly [string, number];
type Fx = 'amber' | 'cracks' | 'wisps' | 'cloud' | 'bubbles' | 'silk' | 'lustre' | 'matrix' | 'grain' | 'ebony';
type Metal = readonly [string, string, string, string];
interface Design { stops: readonly Stop[]; light: Stop; rim: string; fx: Fx; gloss: number; metal: keyof typeof METALS; tass: readonly [string, string, string] }
const METALS = {
    gold: ['#5e4215', '#f9e7ae', '#b98d3c', '#fff6d6'],
    silver: ['#545b60', '#f4f7f8', '#a3acb2', '#ffffff'],
    bronze: ['#452c14', '#dbb57c', '#8a6232', '#f2d7a8'],
    rose: ['#70423c', '#f9d9cf', '#be897b', '#fff0ea'],
    champagne: ['#6f6040', '#f6ecd0', '#c1ad7f', '#fffaea']
} as const satisfies Record<string, Metal>;
/** Each design has its own colours: bead (centre to edge, with opacity), light through it, inner marks, metal and tassel. */
const DESIGNS: Record<NightDesign, Design> = {
    amber: { stops: [['#ffd27a', .88], ['#f79c2c', .66], ['#cc640f', .66], ['#5a2406', .86]], light: ['#ffd479', .8], rim: '#3f1a04', fx: 'amber', gloss: .8, metal: 'gold', tass: ['#8a6424', '#f2d68d', '#fff0c2'] },
    crystal: { stops: [['#ffffff', .42], ['#e6f0f4', .16], ['#c7d8df', .14], ['#92a9b3', .46]], light: ['#ffffff', .22], rim: '#5e7680', fx: 'cracks', gloss: 1, metal: 'silver', tass: ['#7f8a90', '#e9eef0', '#ffffff'] },
    smoky: { stops: [['#d9cfc2', .55], ['#8a7a68', .42], ['#54483b', .5], ['#2a231c', .8]], light: ['#e8d8c0', .2], rim: '#1c1712', fx: 'wisps', gloss: .9, metal: 'bronze', tass: ['#4f3f2c', '#b9a079', '#dcc8a3'] },
    rose: { stops: [['#ffe9ee', .75], ['#f4bccb', .48], ['#d88ea4', .46], ['#9c5a70', .7]], light: ['#fff0f3', .3], rim: '#7c4258', fx: 'cloud', gloss: .9, metal: 'rose', tass: ['#a4687c', '#f6cfd9', '#ffeef2'] },
    emerald: { stops: [['#c6ecd4', .94], ['#3f9a6e', .9], ['#1b6a46', .92], ['#0a3624', .96]], light: ['#a8f0c6', .32], rim: '#04261c', fx: 'cloud', gloss: 1, metal: 'gold', tass: ['#14503a', '#5cc592', '#b7f0d0'] },
    sapphire: { stops: [['#b6d0ff', 1], ['#3f6fc4', 1], ['#1c3d86', 1], ['#0a1b46', 1]], light: ['#7ea8ff', .55], rim: '#050e2b', fx: 'silk', gloss: 1, metal: 'silver', tass: ['#162c5e', '#6c93dd', '#b5cdf7'] },
    pearl: { stops: [['#fffef8', 1], ['#f1eadc', 1], ['#d4cab6', 1], ['#958b79', 1]], light: ['#ffffff', .25], rim: '#6f6656', fx: 'lustre', gloss: .75, metal: 'champagne', tass: ['#a89a78', '#f5ecd2', '#fffbe9'] },
    turquoise: { stops: [['#c0f3ea', 1], ['#4cbcae', 1], ['#23887f', 1], ['#0d4844', 1]], light: ['#b7f5ea', .25], rim: '#07302d', fx: 'matrix', gloss: .55, metal: 'silver', tass: ['#14605a', '#6fd6c8', '#c5f4ec'] },
    olive: { stops: [['#dcbf94', 1], ['#a97e4e', 1], ['#70492a', 1], ['#35200d', 1]], light: ['#f0d4a4', .12], rim: '#23140a', fx: 'grain', gloss: .8, metal: 'bronze', tass: ['#54391f', '#c29c66', '#e6cb9c'] },
    ebony: { stops: [['#716a63', 1], ['#35302d', 1], ['#1a1816', 1], ['#050404', 1]], light: ['#a39a8e', .07], rim: '#000000', fx: 'ebony', gloss: .7, metal: 'silver', tass: ['#141312', '#5a5550', '#9b948c'] }
};
/** Local x runs along the cord; step is the distance between beads, so each shape sits tight against its collars. */
interface Shape { sx: number; sy: number; step: number; path: 'circle' | 'barrel' | 'facets'; ridges?: boolean }
const SHAPES: Record<NightShape, Shape> = {
    round: { sx: 1, sy: 1, step: 80, path: 'circle' },
    olive: { sx: 1, sy: .74, step: 80, path: 'circle' },
    barrel: { sx: 1, sy: .76, step: 80, path: 'barrel' },
    disc: { sx: .58, sy: 1, step: 54, path: 'circle' },
    faceted: { sx: 1, sy: 1, step: 80, path: 'facets' },
    ridged: { sx: 1, sy: .92, step: 80, path: 'circle', ridges: true }
};
if (Object.keys(DESIGNS).length !== NIGHT_DESIGNS.length || Object.keys(SHAPES).length !== NIGHT_SHAPES.length) throw new Error('Night beads: a choice has no drawing');

/* ---- Sprites ---------------------------------------------------------------------------------------------- */

type G = CanvasRenderingContext2D;
interface Sprite { c: HTMLCanvasElement; g: G; w: number; h: number }
const mk = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
function sprite(w: number, h: number): Sprite { const c = document.createElement('canvas'); c.width = w * RS; c.height = h * RS; const g = c.getContext('2d')!; g.scale(RS, RS); return { c, g, w, h }; }
function rgba(hex: string, a: number): string { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
/** Rounded rectangle path; canvas roundRect itself needs iOS 16, and the app supports 15. */
function rr(g: G, x: number, y: number, w: number, h: number, r: number): void {
    const q = Math.min(r, w / 2, h / 2);
    g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath();
}
function marks(g: G, fx: Fx, rnd: () => number): void {
    if (fx === 'amber') {
        for (let i = 0; i < 4; i++) { // trapped twigs
            let x = (rnd() - .5) * R * 1.3, y = (rnd() - .5) * R * 1.3, ang = rnd() * 6.28;
            g.strokeStyle = `rgba(70,28,6,${.14 + rnd() * .2})`; g.lineWidth = .3 + rnd() * .4; g.lineCap = 'round';
            for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(x, y); const l = 3 + rnd() * 9; ang += (rnd() - .5) * 1.6; x += Math.cos(ang) * l; y += Math.sin(ang) * l; g.lineTo(x, y); g.stroke(); }
        }
        for (let i = 0; i < 95; i++) { // specks
            const a = rnd() * 6.28, d = Math.pow(rnd(), .7) * R * .92, s = .2 + rnd() * rnd() * .75;
            g.fillStyle = rnd() < .7 ? `rgba(62,24,4,${.25 + rnd() * .5})` : `rgba(255,232,170,${.3 + rnd() * .5})`;
            g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, 7); g.fill();
        }
    } else if (fx === 'cracks') {
        for (let i = 0; i < 6; i++) {
            const x = (rnd() - .5) * R, y = (rnd() - .5) * R;
            g.strokeStyle = `rgba(255,255,255,${.18 + rnd() * .3})`; g.lineWidth = .35 + rnd() * .5;
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rnd() - .5) * 18, y + (rnd() - .5) * 18, x + (rnd() - .5) * 26, y + (rnd() - .5) * 26); g.stroke();
        }
    } else if (fx === 'wisps') {
        for (let i = 0; i < 9; i++) {
            g.strokeStyle = `rgba(28,22,16,${.1 + rnd() * .16})`; g.lineWidth = 2 + rnd() * 5; g.lineCap = 'round';
            const x = -R + rnd() * R, y = (rnd() - .5) * R * 1.6;
            g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 16, y - 12 + rnd() * 24, x + 30, y - 12 + rnd() * 24, x + 44, y - 8 + rnd() * 16); g.stroke();
        }
    } else if (fx === 'cloud') {
        for (let i = 0; i < 12; i++) {
            const x = (rnd() - .5) * R * 1.5, y = (rnd() - .5) * R * 1.5, r = 6 + rnd() * 13, c = g.createRadialGradient(x, y, 0, x, y, r);
            c.addColorStop(0, 'rgba(255,255,255,.16)'); c.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
        }
    } else if (fx === 'bubbles') {
        for (let i = 0; i < 20; i++) {
            const br = .5 + rnd() * rnd() * 2.2, x = (rnd() - .5) * R * 1.6, y = (rnd() - .5) * R * 1.6;
            g.strokeStyle = `rgba(210,255,230,${.25 + rnd() * .4})`; g.lineWidth = .4;
            g.beginPath(); g.arc(x, y, br, 0, 7); g.stroke();
        }
    } else if (fx === 'silk') {
        for (let i = 0; i < 3; i++) {
            g.save(); g.rotate(i * 2.094); g.strokeStyle = 'rgba(190,215,255,.03)'; g.lineWidth = .5;
            for (let j = -R; j < R; j += 2.4) { g.beginPath(); g.moveTo(j, -R); g.lineTo(j, R); g.stroke(); }
            g.restore();
        }
    } else if (fx === 'lustre') {
        const b = g.createLinearGradient(-R, -R, R, R);
        b.addColorStop(.2, 'rgba(255,190,205,.14)'); b.addColorStop(.5, 'rgba(190,225,255,.14)'); b.addColorStop(.8, 'rgba(255,235,190,.16)');
        g.fillStyle = b; g.fillRect(-R, -R, R * 2, R * 2);
    } else if (fx === 'matrix') {
        for (let i = 0; i < 8; i++) {
            let x = (rnd() - .5) * R * 1.8, y = (rnd() - .5) * R * 1.8, a = rnd() * 6.28;
            g.strokeStyle = `rgba(66,44,24,${.25 + rnd() * .35})`; g.lineWidth = .4 + rnd() * .6; g.beginPath(); g.moveTo(x, y);
            for (let j = 0; j < 6; j++) { a += (rnd() - .5) * 1.5; x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); }
            g.stroke();
        }
    } else if (fx === 'grain') {
        const ox = (rnd() - .5) * 12, oy = -R * 1.4 + rnd() * 10;
        for (let i = 0; i < 20; i++) {
            g.strokeStyle = `rgba(46,26,10,${.08 + rnd() * .2})`; g.lineWidth = .4 + rnd() * .9;
            g.beginPath(); g.ellipse(ox, oy, 14 + i * 5.5, 8 + i * 4.2, .1, 0, 7); g.stroke();
        }
    } else {
        for (let i = -R; i < R; i += 1.7) { g.strokeStyle = `rgba(160,150,140,${.03 + rnd() * .07})`; g.lineWidth = .4; g.beginPath(); g.moveTo(-R, i); g.bezierCurveTo(-8, i + 3, 8, i - 3, R, i + rnd() * 2); g.stroke(); }
    }
}
function outline(g: G, kind: Shape['path']): void {
    g.beginPath();
    if (kind === 'barrel') rr(g, -R, -R, R * 2, R * 2, R * .5);
    else if (kind === 'facets') { for (let n = 0; n < 12; n++) { const t = (n + .5) / 12 * 6.2832; if (n) g.lineTo(Math.cos(t) * R, Math.sin(t) * R); else g.moveTo(Math.cos(t) * R, Math.sin(t) * R); } g.closePath(); }
    else g.arc(0, 0, R, 0, 7);
}
function makeBead(D: Design, SH: Shape, seed: number): Sprite {
    const P = 12, S = sprite((R + P) * 2, (R + P) * 2), g = S.g, rnd = mk(seed), solid = D.stops[1]![1] === 1, ext = R * 1.42;
    g.translate(R + P, R + P);
    g.save(); g.shadowColor = `rgba(0,0,0,${solid ? .5 : .22})`; g.shadowBlur = 11; g.shadowOffsetY = 6;
    g.fillStyle = rgba(D.stops[2]![0], solid ? 1 : .4); g.save(); g.scale(SH.sx, SH.sy); outline(g, SH.path); g.restore(); g.fill(); g.restore();
    g.save(); g.scale(SH.sx, SH.sy); outline(g, SH.path); g.clip();
    g.clearRect(-ext, -ext, ext * 2, ext * 2);
    const body = g.createRadialGradient(-R * .3, -R * .35, 0, 0, 0, R * 1.16);
    [0, .32, .68, 1].forEach((o, n) => body.addColorStop(o, rgba(D.stops[n]![0], D.stops[n]![1])));
    g.fillStyle = body; g.fillRect(-ext, -ext, ext * 2, ext * 2);
    // Light passing through and pooling opposite the highlight
    const pool = g.createRadialGradient(R * .3, R * .42, 0, R * .3, R * .42, R * .9);
    pool.addColorStop(0, rgba(D.light[0], D.light[1])); pool.addColorStop(1, rgba(D.light[0], 0));
    g.fillStyle = pool; g.fillRect(-ext, -ext, ext * 2, ext * 2);
    marks(g, D.fx, rnd);
    if (SH.path === 'facets') { // cut faces, each catching the light differently
        const ring = (rad: number, off: number, n: number) => Array.from({ length: n }, (_, k) => { const t = (k + off) / n * 6.2832; return [Math.cos(t) * rad, Math.sin(t) * rad] as const; });
        const outer = ring(R, .5, 12), inner = ring(R * .62, 0, 12), table = ring(R * .34, .5, 6);
        for (let i = 0; i < 12; i++) {
            const a0 = outer[i]!, a1 = outer[(i + 1) % 12]!, b0 = inner[(i + 1) % 12]!, b1 = inner[(i + 2) % 12]!, lit = rnd() > .5;
            g.fillStyle = lit ? `rgba(255,255,255,${.05 + rnd() * .16})` : rgba(D.rim, .08 + rnd() * .22);
            g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.lineTo(b0[0], b0[1]); g.closePath(); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = .5; g.stroke();
        }
        for (let i = 0; i < 6; i++) {
            const i0 = inner[i * 2]!, t0 = table[i]!, t1 = table[(i + 1) % 6]!, i1 = inner[(i * 2 + 2) % 12]!;
            g.fillStyle = rnd() > .5 ? `rgba(255,255,255,${.06 + rnd() * .14})` : rgba(D.rim, .06 + rnd() * .14);
            g.beginPath(); g.moveTo(i0[0], i0[1]); g.lineTo(i1[0], i1[1]); g.lineTo(t1[0], t1[1]); g.lineTo(t0[0], t0[1]); g.closePath(); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = .4; g.stroke();
        }
    }
    if (SH.ridges) { // lobes running from one end of the bead to the other
        for (let i = -3; i <= 3; i++) {
            const ry = Math.abs(i) / 3.4 * R, up = i < 0;
            g.strokeStyle = rgba(D.rim, .42); g.lineWidth = 1.1;
            g.beginPath(); if (i === 0) { g.moveTo(-R, 0); g.lineTo(R, 0); } else g.ellipse(0, 0, R, ry, 0, up ? 3.1416 : 0, up ? 6.2832 : 3.1416); g.stroke();
            g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = .8;
            g.beginPath(); g.ellipse(0, 0, R, Math.max(.5, ry - 2.2), 0, up ? 3.1416 : 0, up ? 6.2832 : 3.1416); g.stroke();
        }
    }
    // Darker edge, as a rounded form has
    const rim = g.createRadialGradient(0, 0, R * .68, 0, 0, SH.path === 'barrel' ? ext : R);
    rim.addColorStop(0, rgba(D.rim, 0)); rim.addColorStop(1, rgba(D.rim, solid ? .72 : .62));
    g.fillStyle = rim; g.fillRect(-ext, -ext, ext * 2, ext * 2);
    // Bright crescent where light leaves the lower edge
    g.strokeStyle = rgba(D.stops[0]![0], .5 * D.gloss); g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, R - 2.4, .35, 1.25); g.stroke();
    g.restore();
    // Reflected window, high on the bead
    g.save(); g.scale(SH.sx, SH.sy); g.translate(-R * .36, -R * .46); g.rotate(-.62);
    const sp = g.createLinearGradient(0, -R * .2, 0, R * .2);
    sp.addColorStop(0, `rgba(255,255,255,${.85 * D.gloss})`); sp.addColorStop(1, `rgba(255,255,255,${.08 * D.gloss})`);
    g.fillStyle = sp; g.beginPath(); g.ellipse(0, 0, R * .32, R * .17, 0, 0, 7); g.fill(); g.restore();
    return S;
}
function metalAcross(g: G, M: Metal, x0: number, x1: number): CanvasGradient {
    const m = g.createLinearGradient(x0, 0, x1, 0);
    m.addColorStop(0, M[0]); m.addColorStop(.28, M[1]); m.addColorStop(.46, M[3]); m.addColorStop(.62, M[2]); m.addColorStop(.86, M[1]); m.addColorStop(1, M[0]);
    return m;
}

/** One free thread of the tassel. `loose` says how much further it trails than its neighbours. */
interface Thread { x0: number; x1: number; end: number; loose: number; f: number; p: number }
interface ThreadGroup { colour: string; alpha: number; width: number; threads: Thread[] }
function makeThreads(D: Design, seed: number): ThreadGroup[] {
    const T = D.tass, rnd = mk(seed);
    const make = (n: number): Thread[] => Array.from({ length: n }, () => { const u = rnd() * 2 - 1; return { x0: u * 10.5, x1: u * 31 + (rnd() - .5) * 2.4, end: 190 + rnd() * 13, loose: rnd(), f: 1.1 + rnd() * 1.9, p: rnd() * 6.283 }; });
    // Outer threads fall in shade, as on a round tassel.
    const sorted = make(220).sort((a, b) => Math.abs(a.x1) - Math.abs(b.x1));
    return [
        { colour: T[0], alpha: 1, width: 1.7, threads: make(60) }, // the dense body behind
        { colour: T[0], alpha: .85, width: .7, threads: sorted.slice(120) },
        { colour: T[1], alpha: .9, width: .6, threads: sorted.slice(0, 120).filter((_, i) => i % 4 !== 0) },
        { colour: T[2], alpha: .8, width: .5, threads: sorted.slice(0, 120).filter((_, i) => i % 4 === 0) }
    ];
}
function drawTassel(g: G, groups: readonly ThreadGroup[], s: Swing, clock: number): void {
    const L = 62, lean = s.t - s.m, energy = Math.min(1, Math.abs(s.tv) / 2.5);
    g.lineCap = 'round';
    for (const group of groups) {
        g.strokeStyle = group.colour; g.globalAlpha = group.alpha; g.lineWidth = group.width;
        g.beginPath();
        for (const th of group.threads) {
            const a = lean * (1 + th.loose * .5) + .055 * Math.sin(clock * th.f + th.p), dx = a * L, lift = a * a * L * .5, spread = 1 + energy * .16 * th.loose;
            g.moveTo(th.x0, 139);
            g.bezierCurveTo(th.x0 * 1.1 + dx * .16, 158, th.x1 * .74 * spread + dx * .58, 174 - lift * .5, th.x1 * spread + dx, th.end - lift);
        }
        g.stroke();
    }
    g.globalAlpha = 1;
    const under = g.createLinearGradient(0, 139, 0, 150); under.addColorStop(0, 'rgba(0,0,0,.42)'); under.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = under; g.beginPath(); g.moveTo(-11, 139); g.lineTo(11, 139); g.lineTo(14, 150); g.lineTo(-14, 150); g.closePath(); g.fill();
}

/** The divider after each run of beads: a gold bead, engraved, larger than the beads beside it. */
function makeSeparator(D: Design): Sprite {
    const M = METALS[D.metal], S = sprite(90, 90), g = S.g;
    g.translate(45, 45);
    const body = () => { g.beginPath(); g.ellipse(0, 0, 29, 33, 0, 0, 7); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
    const ball = g.createRadialGradient(-10, -13, 2, 0, 0, 36);
    ball.addColorStop(0, M[3]); ball.addColorStop(.3, M[1]); ball.addColorStop(.72, M[2]); ball.addColorStop(1, M[0]);
    g.fillStyle = ball; body(); g.fill(); g.restore();
    g.save(); body(); g.clip();
    for (const side of [-1, 1]) { // collars where the cord goes in
        g.fillStyle = rgba(M[0], .6); g.fillRect(side * 23 - 3, -40, 6, 80);
        g.fillStyle = rgba(M[3], .55); g.fillRect(side * 23 - (side > 0 ? 3 : -2), -40, 1.4, 80);
    }
    g.strokeStyle = rgba(M[0], .75); g.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.ellipse(0, -9, 4, 9, 0, 0, 7); g.stroke(); g.restore(); } // rosette
    g.beginPath(); g.arc(0, 0, 4, 0, 7); g.stroke();
    g.fillStyle = rgba(M[0], .7);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.beginPath(); g.arc(Math.cos(a) * 15, Math.sin(a) * 18, 1.3, 0, 7); g.fill(); }
    g.strokeStyle = rgba(M[3], .45); g.lineWidth = .8;
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4 + .06); g.beginPath(); g.ellipse(0, -9, 3, 7.5, 0, 3.6, 5.4); g.stroke(); g.restore(); }
    const shade = g.createRadialGradient(0, 0, 18, 0, 0, 34); shade.addColorStop(0, rgba(M[0], 0)); shade.addColorStop(1, rgba(M[0], .55));
    g.fillStyle = shade; g.fillRect(-34, -36, 68, 72);
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-10, -15, 7, 4, -.6, 0, 7); g.fill();
    return S;
}
/** The head bead and its gold caps, hanging down from where the two ends of the strand meet (the origin). 130 units tall;
 * the tassel hangs from the bottom of it. */
const HEAD_H = 130;
function makeHead(D: Design, seed: number): Sprite {
    const M = METALS[D.metal], S = sprite(76, 140), g = S.g, long = makeBead(D, { sx: 1, sy: .68, step: 0, path: 'circle' }, seed);
    g.translate(38, 3);
    const cap = (y0: number, y1: number, w0: number, w1: number) => {
        g.fillStyle = metalAcross(g, M, -Math.max(w0, w1), Math.max(w0, w1));
        g.beginPath(); g.moveTo(-w0, y0); g.quadraticCurveTo(-w1 * 1.05, (y0 + y1) / 2, -w1, y1); g.lineTo(w1, y1); g.quadraticCurveTo(w1 * 1.05, (y0 + y1) / 2, w0, y0); g.closePath(); g.fill();
    };
    const band = (y: number, h: number, hw: number) => { g.fillStyle = metalAcross(g, M, -hw, hw); g.beginPath(); rr(g, -hw, y, hw * 2, h, h / 2); g.fill(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
    cap(0, 15, 6, 17); band(14, 5, 19);
    g.save(); g.translate(0, 62); g.rotate(Math.PI / 2); g.scale(1.38, 1.38); g.drawImage(long.c, -45, -45, 90, 90); g.restore();
    band(103, 5, 19); cap(107, 121, 17, 13);
    g.restore();
    g.fillStyle = rgba(M[0], .6);
    for (const y of [16.5, 105.5]) for (let x = -15; x <= 15; x += 3.75) { g.beginPath(); g.arc(x, y, .9, 0, 7); g.fill(); }
    const T = D.tass; // the wrapped neck the threads hang from
    g.fillStyle = metalAcross(g, [T[0], T[1], T[0], T[2]], -13, 13); g.beginPath(); rr(g, -13, 120, 26, 9, 3); g.fill();
    g.strokeStyle = rgba(T[0], .7); g.lineWidth = .5;
    for (const y of [122.5, 124.5, 126.5]) { g.beginPath(); g.moveTo(-13, y); g.lineTo(13, y); g.stroke(); }
    return S;
}
/** A sprite drawn at a fixed large size, shrunk in halves to the size it is shown at, so it stays smooth. */
function shrink(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
    let c = src;
    while (c.width / 2 >= w && c.height / 2 >= h) { const n = document.createElement('canvas'); n.width = Math.max(1, c.width >> 1); n.height = Math.max(1, c.height >> 1); n.getContext('2d')!.drawImage(c, 0, 0, n.width, n.height); c = n; }
    const out = document.createElement('canvas'); out.width = Math.max(1, Math.round(w)); out.height = Math.max(1, Math.round(h));
    const g = out.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, out.width, out.height);
    return out;
}
interface Art { beads: readonly Sprite[]; sep: Sprite; head: Sprite; threads: readonly ThreadGroup[] }
interface Sized { beads: HTMLCanvasElement[]; sep: HTMLCanvasElement; head: HTMLCanvasElement; bead: number; sepSize: number; headW: number; headH: number }
const cache = new Map<string, Art>(), sizedCache = new Map<string, Sized>();
function art(design: NightDesign, shape: NightShape): Art {
    const key = `${design}-${shape}`, have = cache.get(key);
    if (have) return have;
    if (cache.size >= 4) { cache.clear(); sizedCache.clear(); } // sprites are large; stepping through every design should not keep them all
    const D = DESIGNS[design], SH = SHAPES[shape];
    const made = { beads: [makeBead(D, SH, 11), makeBead(D, SH, 2203), makeBead(D, SH, 40127)], sep: makeSeparator(D), head: makeHead(D, 7717), threads: makeThreads(D, 5519) };
    cache.set(key, made);
    return made;
}
/** The sprites at the size the strand shows them, in device pixels. */
function sized(design: NightDesign, shape: NightShape, r: number, headScale: number, d: number): Sized {
    const key = `${design}-${shape}-${r.toFixed(2)}-${headScale.toFixed(3)}-${d}`, have = sizedCache.get(key);
    if (have) return have;
    if (sizedCache.size >= 6) sizedCache.clear();
    const A = art(design, shape), bead = 90 * r / R, sepSize = 90 * r * 1.32 / R, headW = 76 * headScale, headH = 140 * headScale;
    const made = { beads: A.beads.map(s => shrink(s.c, bead * d, bead * d)), sep: shrink(A.sep.c, sepSize * d, sepSize * d), head: shrink(A.head.c, headW * d, headH * d), bead, sepSize, headW, headH };
    sizedCache.set(key, made);
    return made;
}

/* ---- Sky --------------------------------------------------------------------------------------------------- */

/** Each sky: colours from the top of the screen down to the horizon, the app's prayer-time picture for that time and the
 * part of it used as the horizon (source x, y, width, height), stars, and the sun or moon in the open sky above. */
interface Sky { top: string; mid: string; low: string; art: string; crop: readonly [number, number, number, number]; stars: number; moon?: readonly [number, number]; sun?: readonly [number, number, number, string] }
const SKIES: Record<SkyName, Sky> = {
    fajr: { top: '#06120f', mid: '#163530', low: '#c99a62', art: 'fajr_dawn', crop: [20, 380, 560, 285], stars: 90, moon: [.62, .075] },
    day: { top: '#1d5551', mid: '#7fb4ac', low: '#e9efd2', art: 'dhuhr_daylight', crop: [640, 345, 560, 290], stars: 0, sun: [.86, .07, 16, '255,247,214'] },
    asr: { top: '#0c2a20', mid: '#36583a', low: '#e2b56a', art: 'asr_afternoon', crop: [640, 335, 560, 300], stars: 0, sun: [.88, .1, 15, '255,222,150'] },
    sunset: { top: '#08140f', mid: '#3f3b2a', low: '#e48b45', art: 'maghrib_sunset', crop: [0, 360, 560, 290], stars: 30, moon: [.56, .075] },
    night: { top: '#020806', mid: '#0a2119', low: '#2f4a2f', art: 'isha_night', crop: [640, 360, 560, 300], stars: 240, moon: [.6, .075] }
};
const pictures = new Map<string, HTMLImageElement>();
function picture(name: string, ready: () => void): HTMLImageElement | null {
    let img = pictures.get(name);
    if (!img) { img = new Image(); img.decoding = 'async'; img.onload = ready; img.src = `art/${name}.webp`; pictures.set(name, img); }
    return img.complete && img.naturalWidth ? img : null;
}
/** The open sky in code, from a fixed seed, then the picture's horizon across the bottom, fading up into the sky. Shades at
 * the top and bottom keep the words and buttons readable. No words or numbers are ever part of the picture. */
function paintSky(g: G, name: SkyName, w: number, h: number, d: number, img: HTMLImageElement | null): void {
    const S = SKIES[name], rnd = mk(7);
    g.setTransform(d, 0, 0, d, 0, 0);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, S.top); bg.addColorStop(.5, S.mid); bg.addColorStop(.86, S.low); bg.addColorStop(1, S.low);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < S.stars; i++) {
        const sx = rnd() * w, sy = Math.pow(rnd(), 1.4) * h * .62, a = .15 + rnd() * .65, rad = rnd() < .07 ? 1.2 : .3 + rnd() * .5;
        g.fillStyle = rnd() < .3 ? `rgba(239,220,173,${a})` : `rgba(243,240,231,${a})`;
        g.beginPath(); g.arc(sx, sy, rad, 0, 7); g.fill();
    }
    if (S.sun) {
        const [fx, fy, r, c] = S.sun, x = w * fx, y = h * fy, halo = g.createRadialGradient(x, y, r * .5, x, y, r * 7);
        halo.addColorStop(0, `rgba(${c},.55)`); halo.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = halo; g.fillRect(0, 0, w, h);
        g.fillStyle = `rgba(${c},.95)`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    if (S.moon) {
        const mc = document.createElement('canvas'); mc.width = mc.height = 70 * d;
        const m = mc.getContext('2d')!; m.scale(d, d);
        m.fillStyle = '#f6ecd0'; m.beginPath(); m.arc(35, 35, 15, 0, 7); m.fill();
        m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.arc(41.5, 31, 13, 0, 7); m.fill();
        g.save(); g.shadowColor = 'rgba(239,220,173,.8)'; g.shadowBlur = 14 * d; g.drawImage(mc, w * S.moon[0] - 35, h * S.moon[1] - 35, 70, 70); g.restore();
    }
    if (img) {
        const [cx, cy, cw0, chh] = S.crop, scale = Math.min(w / cw0, h * .4 / chh), srcW = Math.min(img.naturalWidth, w / scale);
        const srcX = Math.max(0, Math.min(img.naturalWidth - srcW, cx + cw0 / 2 - srcW / 2)), dw = srcW * scale, dh = chh * scale;
        const band = document.createElement('canvas'); band.width = Math.round(dw * d); band.height = Math.round(dh * d);
        const b = band.getContext('2d')!; b.imageSmoothingQuality = 'high';
        b.drawImage(img, srcX, cy, srcW, chh, 0, 0, band.width, band.height);
        b.globalCompositeOperation = 'destination-in';
        const fade = b.createLinearGradient(0, 0, 0, band.height); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(.3, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
        b.fillStyle = fade; b.fillRect(0, 0, band.width, band.height);
        if (dw < w) { const side = b.createLinearGradient(0, 0, band.width, 0); side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(.1, 'rgba(0,0,0,1)'); side.addColorStop(.9, 'rgba(0,0,0,1)'); side.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = side; b.fillRect(0, 0, band.width, band.height); }
        g.drawImage(band, (w - dw) / 2, h - dh, dw, dh);
    }
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(4,10,8,.5)'); shade.addColorStop(.3, 'rgba(4,10,8,.08)'); shade.addColorStop(.75, 'rgba(4,10,8,0)'); shade.addColorStop(1, 'rgba(4,10,8,.45)');
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
}

/* ---- The strand, on screen ---------------------------------------------------------------------------------- */

/** Space under the strand for the head bead and tassel, and the most and least a bead may measure (radius, px). */
const HANG = 122, R_MAX = 13, R_MIN = 4.5;
interface Item { k: number; sep: boolean; base: number }
interface Layout { key: string; pts: Pt[]; cum: number[]; len: number; r: number; slack: number; items: Item[]; join: Pt; head: number; room: number }
export interface NightFrame { key: string; count: number; total: number; strand: Strand; design: NightDesign; shape: NightShape; skyNow: () => SkyName; still: boolean }
let frame: NightFrame | null = null, stage: HTMLElement | null = null, layout: Layout | null = null;
let skyCanvas: HTMLCanvasElement | null = null, strandCanvas: HTMLCanvasElement | null = null;
let skyDrawn = '', skyName = '', cw = 0, ch = 0, dpr = 1;
/** Beads shown on the counted side right now. It eases towards the count; it never feeds back into one. */
let shown = 0, shownKey = '', target = 0, ended = false;
let raf = 0, skyTimer: ReturnType<typeof setInterval> | null = null, listening = false;
/** Lays the strand out again when the words above it change size: a font arriving late, a longer dhikr, larger text. */
let watch: ResizeObserver | null = null;
/** And twice more shortly after the stage opens, for what arrives without a resize: the screen's safe areas on first launch. */
let settling: ReturnType<typeof setTimeout>[] = [];
const reducedMotion = () => !!frame?.still || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

function at(L: Layout, s: number): { x: number; y: number; a: number } {
    const u = ((s % L.len) + L.len) % L.len, c = L.cum;
    let lo = 0, hi = c.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m]! <= u) lo = m; else hi = m - 1; }
    const p = L.pts[lo]!, q = L.pts[(lo + 1) % L.pts.length]!, seg = (c[lo + 1] ?? L.len) - c[lo]!, k = seg ? (u - c[lo]!) / seg : 0;
    return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, a: Math.atan2(q.y - p.y, q.x - p.x) };
}
/** Lays the strand into the stage: below the words, round the count, and above the buttons with room for the tassel. The
 * count's circle is moved to the middle of the loop, and the stage grows if a long dhikr leaves too little room. */
function fit(): void {
    if (!stage || !strandCanvas || !frame) return;
    const glass = stage.querySelector('.night-glass'), ring = stage.querySelector<HTMLElement>('.night-ring'), foot = stage.querySelector('.night-foot');
    if (!glass || !ring || !foot) return;
    ring.style.marginTop = ''; stage.style.removeProperty('--night-min');
    const box0 = stage.getBoundingClientRect(), ringBox = ring.getBoundingClientRect(), size = ringBox.height, top = glass.getBoundingClientRect().bottom - box0.top + 6;
    const lowest = Math.min(foot.getBoundingClientRect().top, stage.querySelector('.night-motion')?.getBoundingClientRect().top ?? Infinity);
    const below = box0.bottom - lowest + HANG + 8, st = frame.strand, along = SHAPES[frame.shape].sx; // the buttons stay at the bottom of the stage
    let h = Math.max(size + 92, box0.height - below - top), w = Math.min(box0.width - 20, h * 1.2);
    const key = `${box0.width}-${top}-${h}-${st.beads}-${st.marks.join('.')}-${along}`;
    if (layout?.key !== key) {
        const make = () => { const pts = loopLine(w, h), cum: number[] = [0]; for (let i = 1; i <= pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i % pts.length]!.x - pts[i - 1]!.x, pts[i % pts.length]!.y - pts[i - 1]!.y)); return { pts, cum, len: cum.pop()! }; };
        let line = make(), r = beadRadius(line.len, st.beads, st.marks.length, along);
        // Too little room for the beads to be seen: the loop grows taller and the stage with it, rather than the beads shrinking away.
        for (let tries = 0; r < R_MIN && tries < 8; tries++) { h += line.len * (R_MIN / r - 1) * .55 + 4; w = Math.min(box0.width - 20, h * 1.2); line = make(); r = beadRadius(line.len, st.beads, st.marks.length, along); }
        const lh = h;
        if (r > R_MAX) { const k = R_MAX / r; w *= k; h *= k; line = make(); r = beadRadius(line.len, st.beads, st.marks.length, along); }
        const ox = (box0.width - w) / 2, oy = top + (lh - h) / 2, pts = line.pts.map(p => ({ x: p.x + ox, y: p.y + oy }));
        const items: Item[] = [], pb = PB * r * along, ps = PS * r;
        let cur = JOIN * r;
        for (let k = 1; k <= st.beads; k++) { items.push({ k, sep: false, base: cur + pb / 2 }); cur += pb; if (st.marks.includes(k) && k < st.beads) { items.push({ k, sep: true, base: cur + ps / 2 }); cur += ps; } }
        layout = { key, pts, cum: line.cum, len: line.len, r, slack: Math.max(0, line.len - JOIN * r - cur), items, join: pts[0]!, head: Math.max(36, Math.min(54, r * 7)), room: top + lh + below };
    }
    if (layout.room > box0.height + .5) stage.style.setProperty('--night-min', `${Math.ceil(layout.room)}px`);
    const box = stage.getBoundingClientRect(), nextDpr = Math.min(window.devicePixelRatio || 1, 3);
    if (box.width !== cw || box.height !== ch || nextDpr !== dpr) { cw = box.width; ch = box.height; dpr = nextDpr; strandCanvas.width = Math.round(cw * dpr); strandCanvas.height = Math.round(ch * dpr); skyDrawn = ''; }
    // The circle sits in the middle of the round part of the loop, above the pinch.
    const L = layout, ys = L.pts.map(p => p.y), mid = (Math.min(...ys) + L.join.y - (L.join.y - Math.min(...ys)) * .1) / 2 - size / 2;
    const m0 = parseFloat(getComputedStyle(ring).marginTop) || 0;
    ring.style.marginTop = `${Math.max(m0, mid - (ringBox.top - box0.top) + m0)}px`;
}
function drawSky(): void {
    if (!frame || !skyCanvas || document.hidden) return;
    const name = frame.skyNow(), d = Math.min(dpr, 2), img = picture(SKIES[name].art, () => { skyDrawn = ''; drawSky(); }), key = `${name}-${cw}-${ch}-${d}-${!!img}`;
    if (key === skyDrawn) return;
    // A change of sky while the tasbih is open fades across; the count and the strand are not touched.
    if (skyName && skyName !== name && !reducedMotion() && skyCanvas.width) {
        const old = document.createElement('canvas'); old.width = skyCanvas.width; old.height = skyCanvas.height; old.className = 'night-layer'; old.setAttribute('aria-hidden', 'true');
        old.getContext('2d')!.drawImage(skyCanvas, 0, 0); old.style.transition = 'opacity 1.8s ease';
        skyCanvas.after(old);
        requestAnimationFrame(() => requestAnimationFrame(() => { old.style.opacity = '0'; }));
        setTimeout(() => old.remove(), 2000);
    }
    skyDrawn = key; skyName = name;
    skyCanvas.width = Math.round(cw * d); skyCanvas.height = Math.round(ch * d);
    paintSky(skyCanvas.getContext('2d')!, name, cw, ch, d, img);
}

/* Motion. One loop eases the strand towards the count, ripples the beads and swings the tassel; it stops when left alone. */
const REST_AFTER_MS = 45000;
let swing: Swing = { ...SWING_REST }, windClock = 0, lastFrame = 0, lastDrawn = 0, lastTouch = 0;
/** Hand-strung: each piece sits a little off the perfect line, and drifts a little at rest. */
interface Slot { a: number; n: number; tilt: number; f: number; p: number }
let chain: Chain = makeChain(0), slots: Slot[] = [], lastShown = 0, lastVs = 0;
/** When the last bead arrived, when each divider was last reached, and when the closing phrase was said: for their glow. */
let arrived = 0, dividerAt = new Map<number, number>(), endedAt = 0;
function fitChain(size: number): void {
    if (chain.a.length === size) return;
    chain = makeChain(size);
    const rnd = mk(3301);
    slots = Array.from({ length: size }, () => ({ a: (rnd() - .5) * 1.6, n: (rnd() - .5) * 2, tilt: (rnd() - .5) * .16, f: .7 + rnd() * 1.1, p: rnd() * 6.283 }));
}
let anim: { from: number; to: number; t0: number; ms: number } | null = null;
const glowAt = (t: number, now: number, ms: number) => t ? Math.max(0, 1 - (now - t) / ms) : 0;
function halo(g: G, x: number, y: number, r: number, a: number): void {
    if (a <= .01) return;
    const h = g.createRadialGradient(x, y, r * .6, x, y, r * 3);
    h.addColorStop(0, `rgba(255,222,140,${a})`); h.addColorStop(.45, `rgba(240,190,90,${.45 * a})`); h.addColorStop(1, 'rgba(240,190,90,0)');
    g.fillStyle = h; g.beginPath(); g.arc(x, y, r * 3, 0, 7); g.fill();
}
function drawStrand(now: number, dt = 0): void {
    const f = frame, c = strandCanvas, L = layout;
    if (!f || !c || !L) return;
    const g = c.getContext('2d')!, still = reducedMotion(), r = L.r, hk = L.head / HEAD_H, P = sized(f.design, f.shape, r, hk, dpr), rotate = f.shape !== 'round';
    const size = L.items.length, scale = r / 14;
    fitChain(size);
    // Where each piece is now: its place on the cord, the slack it has still to cross, and its own spring.
    const placed = L.items.map((it, i) => {
        const slot = slots[i]!, drift = still ? 0 : Math.sin(windClock * slot.f + slot.p);
        const s = it.base + L.slack * crossing(it.k, shown) + (chain.a[i]! + (still ? 0 : slot.a + drift * .3)) * scale;
        const q = at(L, s), off = (chain.n[i]! + (still ? 0 : slot.n + drift * .5)) * scale;
        return { it, x: q.x + Math.sin(q.a) * off, y: q.y - Math.cos(q.a) * off, a: q.a + (still ? 0 : slot.tilt) };
    });
    if (dt > 0) { // the bead crossing tugs on its neighbours
        const vs = (shown - lastShown) * L.slack / dt, dvs = vs - lastVs, moving = L.items.findIndex(it => !it.sep && it.k === Math.max(1, Math.ceil(shown)));
        lastShown = shown; lastVs = vs;
        chainStep(chain, dt, anim ? moving : -1, Math.max(-60, Math.min(60, dvs * .12)), Math.min(60, Math.abs(dvs) * .1));
    } else { lastShown = shown; lastVs = 0; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch);
    // The cord through every piece: tight where beads touch, sagging where the slack is.
    const J = L.join, route = [J, ...placed, J], nominal = PB * r * SHAPES[f.shape].sx * 1.15;
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(J.x, J.y);
    for (let i = 1; i < route.length; i++) {
        const p = route[i - 1]!, q = route[i]!, dist = Math.hypot(q.x - p.x, q.y - p.y), sag = Math.max(0, dist - nominal) * .55;
        g.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + sag, q.x, q.y);
    }
    g.strokeStyle = 'rgba(28,20,10,.9)'; g.lineWidth = Math.max(1.2, r * .3); g.stroke();
    g.strokeStyle = 'rgba(226,196,136,.55)'; g.lineWidth = Math.max(.5, r * .1); g.stroke();
    // The last bead counted keeps a soft light, brightest as it arrives.
    const last = Math.round(shown), lit = placed.find(p => !p.it.sep && p.it.k === last);
    if (lit) halo(g, lit.x, lit.y, r, still ? .55 : .45 + .55 * glowAt(arrived, now, 650));
    const put = (img: HTMLCanvasElement, s: number, x: number, y: number, a: number) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.drawImage(img, -s / 2, -s / 2, s, s); g.restore(); };
    for (const p of placed) {
        if (p.it.sep) {
            const passed = shown >= p.it.k - .01;
            halo(g, p.x, p.y, r * 1.3, (passed ? .28 : 0) + (still ? 0 : .72 * glowAt(dividerAt.get(p.it.k) ?? 0, now, 1100)));
            put(P.sep, P.sepSize, p.x, p.y, p.a);
        } else put(P.beads[(p.it.k * 7) % 3]!, P.bead, p.x, p.y, rotate ? p.a : 0);
    }
    // The head bead and tassel hang from the join and swing on it.
    if (dt > 0 && !still) { windClock += dt; swing = swingStep(swing, dt, 0, 1.4 * Math.sin(windClock * 1.3) + .8 * Math.sin(windClock * .71 + 1)); }
    g.save(); g.translate(J.x, J.y); g.rotate(swing.m);
    if (f.strand.ending) halo(g, 0, L.head * .48, L.head * .42, (ended ? .35 : 0) + (still ? 0 : .65 * glowAt(endedAt, now, 1400)));
    const tl = HANG - L.head - 2;
    g.save(); g.translate(0, (HEAD_H - 9) * hk); g.scale(tl * .62 / 62, tl / 60); g.translate(0, -139);
    drawTassel(g, A(f).threads, swing, windClock);
    g.restore();
    g.drawImage(P.head, -P.headW / 2, -3 * hk, P.headW, P.headH);
    g.restore();
}
const A = (f: NightFrame) => art(f.design, f.shape);
function frameLoop(now: number): void {
    raf = 0;
    if (!frame || document.hidden) { lastFrame = 0; return; }
    const moving = !!anim, dt = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 1 / 60;
    if (!moving && now - lastDrawn < 30) { raf = requestAnimationFrame(frameLoop); return; } // the sway at rest needs no more than 30 frames a second
    lastFrame = now; lastDrawn = now;
    if (anim) {
        const k = Math.min(1, Math.max(0, (now - anim.t0) / anim.ms)), e = 1 - Math.pow(1 - k, 3);
        shown = anim.from + (anim.to - anim.from) * e;
        if (k >= 1) { anim = null; arrived = now; }
    }
    drawStrand(now, dt);
    if (anim || now - lastTouch < REST_AFTER_MS) raf = requestAnimationFrame(frameLoop); else lastFrame = 0;
}
const runLoop = () => { if (!raf && !reducedMotion() && !document.hidden) raf = requestAnimationFrame(frameLoop); };
function tween(to: number, ms: number): void {
    if (reducedMotion()) { shown = to; anim = null; swing = { ...SWING_REST }; drawStrand(performance.now()); return; }
    anim = { from: shown, to, t0: performance.now(), ms };
    runLoop();
}
/** A jolt to the hanging piece: from the bead being pulled, or a stronger one when the strand is finished. */
function jolt(by: number): void { if (!reducedMotion()) swing = { ...swing, mv: swing.mv + by * .3, tv: swing.tv + by * 1.6 }; }
/** Draws the look into a freshly rendered stage. The two canvases are kept between renders, so each tap only redraws the strand. */
export function mountNightBeads(el: HTMLElement, next: NightFrame): void {
    const same = shownKey === next.key && !!frame && frame.strand.beads === next.strand.beads && frame.design === next.design && frame.shape === next.shape;
    frame = next; stage = el;
    skyCanvas ??= document.createElement('canvas'); strandCanvas ??= document.createElement('canvas');
    skyCanvas.className = strandCanvas.className = 'night-layer';
    skyCanvas.setAttribute('aria-hidden', 'true'); strandCanvas.setAttribute('aria-hidden', 'true');
    el.querySelector('.night-canvases')!.append(skyCanvas, strandCanvas);
    fit(); drawSky(); listen();
    watch?.disconnect();
    if (typeof ResizeObserver === 'function') { watch = new ResizeObserver(() => relayout(el)); for (const part of el.querySelectorAll('.night-head, .night-glass')) watch.observe(part); }
    void document.fonts?.ready.then(() => relayout(el));
    for (const t of settling) clearTimeout(t);
    settling = [400, 1500].map(ms => setTimeout(() => relayout(el), ms));
    const now = performance.now(), place = placeOf(next.count, next.strand);
    shownKey = next.key; lastTouch = now;
    if (!same) {
        anim = null; shown = target = place.counted; ended = place.ended; lastShown = shown; lastVs = 0; dividerAt = new Map(); endedAt = 0; arrived = 0;
        if (reducedMotion()) swing = { ...SWING_REST };
        drawStrand(now); runLoop();
        return;
    }
    const step = place.counted - target;
    if (step) {
        // One bead crosses in about a fifth of a second; quick taps keep pulling from wherever the strand has got to.
        tween(place.counted, Math.abs(step) === 1 ? 220 : Math.min(700, 240 + Math.abs(place.counted - shown) * 22));
        if (step === 1) { jolt(target % 2 ? 1 : -1); if (next.strand.marks.includes(place.counted)) { dividerAt.set(place.counted, now); jolt(1.4); } }
    }
    if (place.ended && !ended) { endedAt = now; jolt(2.2); }
    target = place.counted; ended = place.ended;
    if (!step) { drawStrand(now); runLoop(); }
}
function relayout(el: HTMLElement): void { if (stage === el && frame) { fit(); drawSky(); drawStrand(performance.now()); } }
export function unmountNightBeads(): void {
    watch?.disconnect(); watch = null;
    for (const t of settling) clearTimeout(t); settling = [];
    cancelAnimationFrame(raf); raf = 0; anim = null; lastFrame = 0; lastVs = 0; swing = { ...SWING_REST }; chain = makeChain(0);
    if (skyTimer) { clearInterval(skyTimer); skyTimer = null; }
    frame = null; stage = null; shownKey = ''; skyName = '';
}
/** Starts the shared timers and listeners once: the sky is checked every minute, and nothing is drawn while the app is in the background. */
function listen(): void {
    if (!skyTimer) skyTimer = setInterval(() => { if (frame && !document.hidden) { fit(); drawSky(); } }, 60000);
    if (listening) return;
    listening = true;
    window.addEventListener('resize', () => { if (stage && frame) { fit(); drawSky(); drawStrand(performance.now()); } });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf = 0; lastFrame = 0; return; }
        if (frame) { drawSky(); lastTouch = performance.now(); drawStrand(lastTouch); runLoop(); }
    });
}
