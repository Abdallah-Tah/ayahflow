// Night beads: a fourth tasbih look. Drawing only: counts never come from it, and old saves keep the look they had.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialState, validateState, STATE_VERSION, TASBIH_THEMES, NIGHT_DESIGNS, NIGHT_SHAPES, NIGHT_SKIES, defaultNightBeads } from '../www/js/engine.js';
import { COUNTERS } from '../www/js/adhkar.js';
import { phoneticFor, cycleFor, markersFor, autoSkyAt, stepChoice, swingStep, SWING_REST, makeChain, chainStep, strandFor, placeOf, crossing, drapeLine, beadRadius, pullOffset, insetsProvisional } from '../www/js/night-beads.js';
import { counter, TASBIH_VARIANTS } from '../www/js/adhkar.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../src/app.ts'), module_ = read('../src/night-beads.ts'), css = read('../public/style.css');
const withNight = v => { const s = initialState(); return { ...s, worship: { ...s.worship, prefs: { ...s.worship.prefs, nightBeads: { ...s.worship.prefs.nightBeads, ...v } } } }; };

test('v26 saves move to v27 keeping their look, counts and settings; Night beads starts with the approved defaults', () => {
    assert.equal(STATE_VERSION, 30);
    assert.deepEqual([...TASBIH_THEMES], ['ring', 'thread', 'plain', 'night']);
    assert.equal(initialState().worship.prefs.tasbihTheme, 'ring');
    assert.deepEqual(defaultNightBeads(), { design: 'amber', shape: 'round', sky: 'auto', phonetic: true });
    for (const look of ['ring', 'thread', 'plain']) {
        const v26 = JSON.parse(JSON.stringify(initialState())); v26.version = 26; delete v26.worship.prefs.nightBeads;
        v26.worship.prefs.tasbihTheme = look; v26.worship.prefs.haptics = false; v26.counts = [{ day: '2026-11-01', id: 'istighfar', n: 57 }];
        const m = validateState(v26);
        assert.equal(m.version, 30); assert.equal(m.worship.prefs.tasbihTheme, look); assert.equal(m.worship.prefs.haptics, false);
        assert.deepEqual(m.counts, v26.counts); assert.deepEqual(m.worship.prefs.nightBeads, defaultNightBeads());
    }
    const v23 = JSON.parse(JSON.stringify(initialState())); v23.version = 23; delete v23.worship.prefs.nightBeads; delete v23.worship.prefs.tasbihTheme;
    assert.equal(validateState(v23).worship.prefs.tasbihTheme, 'ring');
    assert.deepEqual(validateState(v23).worship.prefs.nightBeads, defaultNightBeads());
});

test('Every choice is accepted, and anything else in a save is rejected', () => {
    assert.equal(NIGHT_DESIGNS.length, 10); assert.equal(NIGHT_SHAPES.length, 6); assert.deepEqual([...NIGHT_SKIES], ['auto', 'fajr', 'day', 'asr', 'sunset', 'night']);
    for (const design of NIGHT_DESIGNS) assert.equal(validateState(withNight({ design })).worship.prefs.nightBeads.design, design);
    for (const shape of NIGHT_SHAPES) assert.equal(validateState(withNight({ shape })).worship.prefs.nightBeads.shape, shape);
    for (const sky of NIGHT_SKIES) assert.equal(validateState(withNight({ sky })).worship.prefs.nightBeads.sky, sky);
    for (const bad of [{ design: 'neon' }, { shape: 'star' }, { sky: 'noon' }, { phonetic: 'yes' }]) assert.throws(() => validateState(withNight(bad)));
    const none = initialState(); delete none.worship.prefs.nightBeads;
    assert.throws(() => validateState(none));
});

test('The phonetic line is only for the two istighfar phrases, matched to the exact source Arabic', () => {
    const texts = id => COUNTERS.find(c => c.id === id).steps[0].text;
    assert.equal(phoneticFor(texts('istighfar')), 'Astaghfirullah');
    assert.equal(phoneticFor(texts('istighfar-tawbah')), 'Astaghfirullah wa atubu ilayh');
    assert.equal(phoneticFor('أستغفر الله'), null); // not the source spelling
    for (const c of COUNTERS.filter(x => !x.id.startsWith('istighfar'))) for (const s of c.steps) assert.equal(phoneticFor(s.text), null);
    assert.match(app, /p\.phonetic && !o\.custom \? phoneticFor\(o\.text\) : null/);
    assert.match(read('../src/i18n.ts'), /nightPhoneticNote: \['[^']*Not yet reviewed by a qualified teacher/);
    assert.match(read('../docs/ARABIC-AUDIT.md'), /Astaghfirullah wa atubu ilayh/);
});

test('Strand rules: dividers after each 33, short targets repeat to at least 15 beads', () => {
    assert.equal(cycleFor(100), 100); assert.equal(cycleFor(33), 33); assert.equal(cycleFor(15), 15);
    assert.equal(cycleFor(3), 15); assert.equal(cycleFor(7), 21); assert.equal(cycleFor(1), 15);
    assert.deepEqual(markersFor(100), [33, 66]); assert.deepEqual(markersFor(99), [33, 66]); assert.deepEqual(markersFor(33), []); assert.deepEqual(markersFor(30), []); assert.deepEqual(markersFor(66), [33]);
    for (const total of [1, 3, 7, 10, 14, 15, 30, 33, 70, 100, 1000]) assert.ok(cycleFor(total) >= 15 && cycleFor(total) % total === 0, String(total));
});

test('Each tasbih variant has its own strand: 99 beads and a closing tahlil, 100 beads, and 30 beads, never forced into 99', () => {
    const of = id => { const c = counter(id); return strandFor(c.steps, c.total); };
    assert.deepEqual(TASBIH_VARIANTS, ['tasbih-prayer', 'tasbih-prayer-34', 'tasbih-prayer-10']);
    assert.deepEqual(of('tasbih-prayer'), { beads: 99, marks: [33, 66], ending: true }, 'the tahlil is said after the strand, not on a 100th bead');
    assert.deepEqual(of('tasbih-prayer-34'), { beads: 100, marks: [33, 66], ending: false });
    assert.deepEqual(of('tasbih-prayer-10'), { beads: 30, marks: [10, 20], ending: false });
    // Single-phrase counters: the target itself, or a 99 / 100 strand that starts again for long targets.
    assert.deepEqual(strandFor([{ count: 100 }], 100), { beads: 100, marks: [33, 66], ending: false });
    assert.deepEqual(strandFor([{ count: 33 }], 33), { beads: 33, marks: [], ending: false });
    assert.deepEqual(strandFor([{ count: 1000 }], 1000), { beads: 100, marks: [33, 66], ending: false });
    assert.deepEqual(strandFor([{ count: 297 }], 297), { beads: 99, marks: [33, 66], ending: false });
    assert.deepEqual(strandFor([{ count: 3 }], 3), { beads: 15, marks: [], ending: false });
});

test('A count puts each bead on one side or the other: 32 → 33 → 34, 65 → 66 → 67, 99 and the closing tahlil', () => {
    const st = strandFor(counter('tasbih-prayer').steps, 100);
    for (const n of [0, 1, 32, 33, 34, 65, 66, 67, 98, 99]) assert.deepEqual(placeOf(n, st), { counted: n, ended: false }, String(n));
    assert.deepEqual(placeOf(100, st), { counted: 99, ended: true }, 'the tahlil moves no bead; it finishes the round');
    const ten = strandFor(counter('tasbih-prayer-10').steps, 30);
    assert.deepEqual(placeOf(30, ten), { counted: 30, ended: false }); assert.deepEqual(placeOf(10, ten), { counted: 10, ended: false });
    // A counter that goes round again starts the strand again, one bead at a time.
    const hundred = strandFor([{ count: 100 }], 100);
    assert.deepEqual(placeOf(100, hundred), { counted: 100, ended: false }); assert.deepEqual(placeOf(101, hundred), { counted: 1, ended: false }); assert.deepEqual(placeOf(250, hundred), { counted: 50, ended: false });
    // Exactly one bead crosses per count, and every other bead stays where it was.
    for (const n of [32, 33, 65, 66, 98]) for (let k = 1; k <= 99; k++) {
        const before = crossing(k, n), after = crossing(k, n + 1);
        if (k === n + 1) assert.deepEqual([before, after], [1, 0], `bead ${k} crosses on tap ${n + 1}`); else assert.equal(before, after, `bead ${k} stays on tap ${n + 1}`);
    }
    assert.equal(crossing(5, 4.5), .5); assert.ok(crossing(5, 4.25) > crossing(5, 4.75), 'it crosses smoothly');
});

test('Visual check: the strand lies loose on the cloth, coiled and layered, never a circle or an ellipse', () => {
    const w = 366, h = 330, pts = drapeLine(w, h);
    assert.ok(pts.every(p => p.x >= -1e-9 && p.x <= w + 1e-9 && p.y >= -1e-9 && p.y <= h + 1e-9), 'it stays inside its box');
    assert.ok(Math.abs(pts[0].x - w / 2) < 12 && pts[0].y > h * .75, 'the head bead hangs low, in the middle');
    assert.ok(pts.some(p => p.x < w * .35 && p.y > pts[0].y + 15) && pts.some(p => p.x > w * .65 && p.y > pts[0].y + 15), 'the near strand dips lower on both sides of the tassel');
    // Not a circle or an ellipse: its distance from its centre varies a great deal.
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    const rad = pts.map(p => Math.hypot((p.x - cx) / w, (p.y - cy) / h)), mean = rad.reduce((a, b) => a + b, 0) / rad.length;
    const spread = Math.sqrt(rad.reduce((a, b) => a + (b - mean) ** 2, 0) / rad.length) / mean;
    assert.ok(spread > .3, `uneven drape (spread ${spread.toFixed(2)})`);
    // It coils over itself, and the crossing strand lies on top.
    const seg = (i) => [pts[i], pts[(i + 3) % pts.length]], cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
    let crossings = 0;
    for (let i = 0; i < pts.length; i += 3) for (let j = i + 9; j < pts.length - 3; j += 3) { const [a, b] = seg(i), [c, d] = seg(j); if (cross(a, b, c, d)) crossings++; }
    assert.ok(crossings >= 2, `the strand crosses itself (${crossings})`);
    assert.ok(new Set(pts.map(p => Math.round(p.z))).size >= 3, 'three layers deep');
    // Not left-right mirrored.
    const mirrored = pts.filter((p, i) => i % 30 === 0).every(p => pts.some(q => Math.hypot(q.x - (w - p.x), q.y - p.y) < 4));
    assert.equal(mirrored, false);
    // The beads are a good size on a phone: 99 beads of at least 6 px radius (12 pt across) in this space.
    let len = 0; for (let i = 1; i <= pts.length; i++) len += Math.hypot(pts[i % pts.length].x - pts[i - 1].x, pts[i % pts.length].y - pts[i - 1].y);
    const r = beadRadius(len, 99, 2);
    assert.ok(r >= 6.5, `bead radius ${r.toFixed(2)} px on an iPhone-sized cloth`);
});

test('Visual check: cream dhikr panel, an emerald arch for the count, the prayer picture over velvet', () => {
    assert.match(css, /\.night-glass\{[^}]*background:linear-gradient\(#fbf4e2,#efe2c0\);border:1\.5px solid #c9a252/);
    assert.match(css, /\.night-text\{[^}]*color:#123d2a/);
    assert.match(module_, /function ornament\(g: G, cx: number, cy: number, size: number, progress: number\)/);
    assert.match(module_, /function paintScene\(/); assert.match(module_, /the nap of the velvet/);
    assert.match(module_, /\/\/ Contact shadows on the velvet, under every piece\./);
    assert.match(module_, /ops\.sort\(\(a, b\) => a\.z - b\.z\)/, 'crossing strands are drawn in depth order');
    assert.match(module_, /if \(step === 1\) \{ pullAt\(place\.counted\);/, 'a tap pulls the neighbours, not only the one bead');
});

test('A tap visibly pulls the neighbours towards the counting point, ripples outward, and settles', () => {
    const tap = [{ m: 40, t0: 0 }], pitch = 14, r = 7, at = (i, ms) => pullOffset(i, ms, tap, pitch, r);
    assert.ok(at(41, 110).along < -3 && at(39, 110).along > 2, 'both neighbours move towards the bead being pulled, by a good part of a bead');
    assert.ok(Math.abs(at(41, 110).along) > Math.abs(at(46, 110).along) * 3, 'near beads move most');
    assert.equal(at(40, 110).along, 0, 'the bead itself is moved by the count, not by this');
    assert.ok(Math.abs(at(52, 80).off) < .01 && Math.abs(at(52, 420).off) > .3, 'the ripple reaches beads further along a little later');
    for (const i of [30, 39, 41, 52]) { const later = at(i, 1100); assert.ok(Math.abs(later.along) < .3 && Math.abs(later.off) < .3, 'settled within about a second'); }
    assert.deepEqual(pullOffset(41, 500, [], pitch, r), { along: 0, off: 0, tight: 0 }, 'no taps, no pull');
    assert.ok(at(41, 60).tight > .5 && at(41, 1100).tight < .05, 'the cord beside the pulled bead tightens, then slackens');
    assert.match(module_, /const pull = still \? \{ along: 0, off: 0, tight: 0 \} : pullOffset\(/, 'Reduce Motion: no pull');
});

test('Auto sky follows the five prayer times for the saved place, across midnight, and the phone clock without them', () => {
    const at = (h, m = 0, d = 6) => new Date(2026, 10, d, h, m).getTime();
    const times = { fajr: at(5, 10), sunrise: at(6, 30), dhuhr: at(11, 50), asr: at(14, 40), maghrib: at(17, 10), isha: at(18, 35) };
    assert.equal(autoSkyAt(at(0, 30), times), 'night', 'after midnight it is still Isha');
    assert.equal(autoSkyAt(at(5, 9), times), 'night'); assert.equal(autoSkyAt(at(5, 10), times), 'fajr'); assert.equal(autoSkyAt(at(6, 29), times), 'fajr');
    assert.equal(autoSkyAt(at(6, 30), times), 'day'); assert.equal(autoSkyAt(at(14, 39), times), 'day'); assert.equal(autoSkyAt(at(14, 40), times), 'asr');
    assert.equal(autoSkyAt(at(17, 9), times), 'asr'); assert.equal(autoSkyAt(at(17, 10), times), 'sunset'); assert.equal(autoSkyAt(at(18, 34), times), 'sunset');
    assert.equal(autoSkyAt(at(18, 35), times), 'night'); assert.equal(autoSkyAt(at(23, 59), times), 'night');
    // The times decide, not the hour: a summer day far north keeps Asr light at 19:00.
    const summer = { fajr: at(3, 0), sunrise: at(4, 40), dhuhr: at(13, 20), asr: at(17, 45), maghrib: at(21, 55), isha: at(23, 30) };
    assert.equal(autoSkyAt(at(19), summer), 'asr'); assert.equal(autoSkyAt(at(22), summer), 'sunset'); assert.equal(autoSkyAt(at(4), summer), 'fajr');
    // No usable times: the phone's clock, as the note in the app says.
    assert.equal(autoSkyAt(at(3, 59), null), 'night'); assert.equal(autoSkyAt(at(4), null), 'fajr'); assert.equal(autoSkyAt(at(6), null), 'day');
    assert.equal(autoSkyAt(at(15), null), 'asr'); assert.equal(autoSkyAt(at(18), null), 'sunset'); assert.equal(autoSkyAt(at(19, 30), null), 'night');
    assert.equal(autoSkyAt(at(12), { ...times, isha: NaN }), 'day', 'Isha that cannot be computed so far north: the clock');
    assert.match(read('../src/i18n.ts'), /nightAutoNote: \['Auto follows the prayer times[^']*Fajr 4:00, Dhuhr 6:00, Asr 15:00, Maghrib 18:00, Isha 19:30/);
    assert.match(app, /skyNow: \(\) => fixed \?\? autoSkyAt\(Date\.now\(\), timesFor\(state, new Date\(\)\)\)/, 'the place and date are read again every time the sky is checked');
});

test('The tassel swings looser than the head bead, against the jolt, and settles in under a second', () => {
    const run = (s, seconds, dt = 1 / 60) => { for (let i = 0; i < seconds / dt; i++) s = swingStep(s, dt); return s; };
    assert.deepEqual(swingStep({ ...SWING_REST }, 1 / 60), { ...SWING_REST }, 'nothing moves it, nothing moves');
    const kicked = swingStep({ ...SWING_REST }, 1 / 60, 500);
    assert.ok(kicked.tv < 0 && kicked.mv < 0, 'cord moves right, the piece lags left');
    assert.ok(Math.abs(kicked.tv) > Math.abs(kicked.mv) * 2, 'the tassel is the loose part');
    let peakT = 0, peakM = 0, s = kicked;
    for (let i = 0; i < 90; i++) { s = swingStep(s, 1 / 60); peakT = Math.max(peakT, Math.abs(s.t)); peakM = Math.max(peakM, Math.abs(s.m)); }
    assert.ok(peakT > peakM && peakT > .2 && peakT <= .62, `tassel ${peakT}, minaret ${peakM}`);
    const soon = run(kicked, 1.2);
    assert.ok(Math.abs(soon.t) < .06 && Math.abs(soon.m) < .03, `settled within about a second (${soon.t})`);
    const later = run(kicked, 12);
    assert.ok(Math.abs(later.t) < .01 && Math.abs(later.m) < .01, 'it comes to rest');
    // Slow or uneven frames must not make it fly off, and a huge jump is capped.
    let rough = swingStep({ ...SWING_REST }, .05, 1e6), most = 0;
    for (let i = 0; i < 400; i++) { rough = swingStep(rough, .05); most = Math.max(most, Math.abs(rough.t), Math.abs(rough.m)); assert.ok(Number.isFinite(rough.t)); }
    assert.ok(most <= .62); assert.ok(Math.abs(rough.t) < .05);
});

test('A pull on one bead ripples outward along the strand, stays small, and settles', () => {
    const size = 16, c = makeChain(size);
    assert.deepEqual(chainStep(makeChain(4), 1 / 60).a, [0, 0, 0, 0], 'nothing pulls it, nothing moves');
    chainStep(c, 1 / 60, 8, 100, 100);
    assert.ok(c.a[8] > 0 && c.n[8] > 0, 'the pulled bead moves first');
    const first = Math.abs(c.n[11]);
    let reach = 0;
    for (let i = 0; i < 30; i++) { chainStep(c, 1 / 60); reach = Math.max(reach, Math.abs(c.n[11])); }
    assert.ok(first < .2 && reach > first * 3, `the ripple reaches a neighbour later (${first} then ${reach})`);
    for (let i = 0; i < 40; i++) { chainStep(c, 1 / 30); assert.ok(c.a.every(v => Math.abs(v) <= 5) && c.n.every(v => Math.abs(v) <= 6), 'pieces never run through each other'); }
    for (let i = 0; i < 1200; i++) chainStep(c, 1 / 60);
    assert.ok(c.a.every(v => Math.abs(v) < .01) && c.n.every(v => Math.abs(v) < .01), 'it comes to rest');
    const rough = makeChain(16);
    for (let i = 0; i < 200; i++) chainStep(rough, .05, i % 16, 400, 400);
    assert.ok(rough.a.every(Number.isFinite) && rough.n.every(Number.isFinite), 'slow frames stay stable');
});

test('Reduce Motion: no sliding, sway, ripple, glow pulses or sky fade; the strand is drawn at the count at once', () => {
    assert.match(module_, /const runLoop = \(\) => \{ if \(!raf && ready && !reducedMotion\(\) && !document\.hidden\)/);
    assert.match(module_, /if \(reducedMotion\(\)\) \{ shown = to; anim = null; swing = \{ \.\.\.SWING_REST \};/);
    assert.match(module_, /const REST_AFTER_MS = 45000;/);
    assert.match(module_, /anim \|\| now - lastTouch < REST_AFTER_MS/);
    assert.match(module_, /still \? 0 : slot\.a \+ drift/);
    assert.match(module_, /if \(skyName && skyName !== name && !reducedMotion\(\)/);
    assert.match(module_, /function jolt\(by: number\): void \{ if \(!reducedMotion\(\)\)/);
});

test('Nothing is drawn in the background, and the sky never restarts the session', () => {
    assert.match(module_, /if \(!frame \|\| document\.hidden\) \{ lastFrame = 0; return; \}/);
    assert.match(module_, /if \(document\.hidden\) \{ cancelAnimationFrame\(raf\); raf = 0;/);
    assert.match(module_, /if \(!frame \|\| !skyCanvas \|\| document\.hidden \|\| !ready\) return;/);
    // The sky is redrawn on its own canvas; the strand's position, key and count are not touched by it.
    const sky = module_.slice(module_.indexOf('function drawSky'), module_.indexOf('/* Motion.'));
    assert.doesNotMatch(sky, /\b(shown|target|shownKey|ended|anim)\s*=[^=]/);
    // Every prayer has its picture, from the app's own artwork, and no picture carries words or numbers drawn on it.
    for (const name of ['fajr_dawn', 'dhuhr_daylight', 'asr_afternoon', 'maghrib_sunset', 'isha_night']) { assert.match(module_, new RegExp(`art: '${name}'`)); assert.ok(readFileSync(new URL(`../public/art/${name}.webp`, import.meta.url)).length > 1000); }
    assert.doesNotMatch(module_, /fillText|strokeText/);
});

test('Quick taps: the drawing follows the count from wherever it has got to, and never decides it', () => {
    assert.match(module_, /const now = performance\.now\(\), place = placeOf\(next\.count, next\.strand\);/);
    assert.match(module_, /tween\(place\.counted, Math\.abs\(step\) === 1 \? 240 :/);
    assert.match(module_, /anim = \{ from: shown, to, t0: performance\.now\(\), ms \};/, 'a new tap starts from where the strand is, not from the last count');
    assert.match(app, /strand: strandFor\(c\.steps, c\.total\)/g);
    // Laid out again when the words above change size or the safe areas change.
    assert.match(module_, /watch = new ResizeObserver\(\(\) => relayout\(el\)\)/); assert.match(module_, /insetWatch\.observe\(insetProbe!, \{ box: 'border-box' \}\)/);
    assert.match(module_, /stage\.style\.removeProperty\('--night-min'\)/, 'a rotated or resized screen is measured afresh, so the stage never keeps growing');
    assert.equal((app.match(/strand: strandFor\(c\.steps, c\.total\)/g) ?? []).length, 2);
});

test('The stage says why the beads are still; only a tap turns the movement back on', () => {
    assert.match(app, /if \(state\.reducedMotion\) return actionButton\('night-motion-on'/);
    assert.match(app, /case 'night-motion-on':\s+await commit\(\{ \.\.\.state, reducedMotion: false \}\)/);
    assert.equal((app.match(/reducedMotion: false/g) ?? []).length, 1);
});

test('Choices step round and wrap', () => {
    assert.equal(stepChoice(NIGHT_DESIGNS, 'amber', 1), 'crystal'); assert.equal(stepChoice(NIGHT_DESIGNS, 'amber', -1), 'ebony'); assert.equal(stepChoice(NIGHT_SHAPES, 'ridged', 1), 'round');
});

test('It draws but never counts, sends nothing, and stays still under Reduce Motion', () => {
    assert.doesNotMatch(module_, /from '\.\/storage|commit\(|localStorage|fetch\(|XMLHttpRequest|setInterval\([^)]*count/);
    assert.match(module_, /const reducedMotion = \(\) => !!frame\?\.still \|\| /);
        assert.doesNotMatch(module_, /\.filter\s*=/); // canvas filters do not run on iOS Safari
    assert.doesNotMatch(module_, /\.roundRect\(/); // needs iOS 16; the app supports iOS 15
    // The stage's button uses the same actions as the other looks, so every count still goes through the same path.
    assert.match(app, /nightStage\(\{ action: 'count-tap'/); assert.match(app, /nightStage\(\{ action: 'tasbih-tap', disabled: done \|\| tasbihPaused/);
    assert.match(app, /<button class="night-tap" data-action="\$\{o\.action\}"/);
    assert.doesNotMatch(app, /night-show|peekMinaret/, 'the head bead is always in view, so there is nothing to peek at');
    assert.match(css, /\.night-view \.bottom-nav\{display:none\}/);
});

test('The Night beads choices are named in all three languages, and the look can be chosen from both counters', () => {
    const i18n = read('../src/i18n.ts');
    for (const key of [...NIGHT_DESIGNS.map(v => `nightDesign_${v}`), ...NIGHT_SHAPES.map(v => `nightShape_${v}`), ...NIGHT_SKIES.map(v => `nightSky_${v}`), 'tasbihLook_night', 'nightPhonetic', 'nightMore', 'nightPrev', 'nightNext', 'nightAutoNote'])
        assert.match(i18n, new RegExp(`\\b${key}: \\['[^']+', '[^']+', '[^']+'\\]`), key);
    assert.equal((app.match(/\$\{tasbihLookSection\(\)\}/g) ?? []).length, 4);
    // On the other looks both counters offer it above the circle, where it shows without scrolling; only a tap changes the look.
    assert.equal((app.match(/\$\{nightOffer\(\)\}<\/div>\n\$\{(textCard|tapTextOutside)/g) ?? []).length, 2);
    assert.match(app, /function nightOffer\(\): string \{ return `<button class="range-chip night-offer" data-action="tasbih-theme" data-v="night">/);
});

test('Cold start: zero insets on an iOS portrait screen are not yet real; elsewhere zero can be the truth', () => {
    const zero = { top: 0, right: 0, bottom: 0, left: 0 }, phone = { top: 62, right: 0, bottom: 34, left: 0 };
    assert.equal(insetsProvisional(zero, true, 402, 874), true, 'iOS portrait always has a status-bar inset once the web view knows it');
    assert.equal(insetsProvisional(phone, true, 402, 874), false);
    assert.equal(insetsProvisional({ top: 20, right: 0, bottom: 0, left: 0 }, true, 375, 667), false, 'a home-button iPhone');
    assert.equal(insetsProvisional({ top: 0, right: 62, bottom: 21, left: 62 }, true, 874, 402), false, 'landscape');
    assert.equal(insetsProvisional(zero, true, 667, 375), false, 'a home-button iPhone in landscape really has none');
    assert.equal(insetsProvisional(zero, false, 412, 915), false, 'Android and the browser');
});

test('Cold start: the stage waits, out of sight, for its fonts, real insets and a steady layout, then appears once', () => {
    // No timed relayouts: the old 400 ms and 1500 ms corrections are gone; events drive the layout.
    assert.doesNotMatch(module_, /settling|setTimeout\(\(\) => relayout/);
    // Waiting draws neither the scene nor the strand, and runs no motion; only the loading mark.
    assert.match(module_, /function drawSky\(\): void \{\n    if \(!frame \|\| !skyCanvas \|\| document\.hidden \|\| !ready\) return;/);
    assert.match(module_, /if \(!ready\) \{ drawWaiting\(c\.getContext\('2d'\)!\); return; \}/);
    assert.match(module_, /const runLoop = \(\) => \{ if \(!raf && ready && /);
    // The gate: fonts for the very words shown, real insets, then the same geometry on two frames running.
    assert.match(module_, /fs\.load\(`\$\{c\.fontStyle\} \$\{c\.fontWeight\} \$\{c\.fontSize\} \$\{c\.fontFamily\}`, n\.textContent/);
    assert.match(module_, /if \(!fontsOk \|\| \(!gaveUp && insetsProvisional\(readInsets\(\), isIOS\(\), window\.innerWidth, window\.innerHeight\)\)\) return;/);
    assert.match(module_, /if \(geometryKey\(\) === before \|\| frames >= 20\) reveal\(\); else checkReady\(frames \+ 1\);/);
    assert.match(module_, /padding:env\(safe-area-inset-top,0px\) env\(safe-area-inset-right,0px\) env\(safe-area-inset-bottom,0px\) env\(safe-area-inset-left,0px\)/);
    // Every geometry event goes through the gate while waiting.
    assert.match(module_, /function relayout\(el: HTMLElement\): void \{ if \(stage !== el \|\| !frame\) return; if \(!ready\) \{ checkReady\(\); return; \}/);
    assert.match(module_, /window\.addEventListener\('resize', \(\) => \{ if \(stage && frame\) relayout\(stage\); \}\);/);
    // While waiting the words, buttons, tap surface and header are hidden (and so cannot be tapped); the stage says it is busy.
    assert.match(css, /\.night-wait \.night-stage>:not\(\.night-canvases\),\.night-wait \.app-header\{visibility:hidden\}/);
    assert.match(module_, /el\.setAttribute\('aria-busy', 'true'\)/);
    assert.match(module_, /document\.documentElement\.classList\.remove\('night-wait'\);\n    if \(!stage\) return;\n    stage\.removeAttribute\('aria-busy'\);/);
    assert.match(module_, /insetWatch\?\.disconnect\(\);\n    document\.documentElement\.classList\.remove\('night-wait'\);/, 'leaving the tasbih never leaves the app hidden');
    // A safety net only, so a screen whose insets never look real still shows the tasbih.
    assert.match(module_, /failsafe \?\?= setTimeout\(\(\) => \{ failsafe = null; gaveUp = true; fontsOk = true; if \(stage\) checkReady\(\); \}, 4000\);/);
    // The appearance is a short fade, and none under Reduce Motion.
    assert.match(module_, /if \(!reducedMotion\(\)\) for \(const n of \[\.\.\.stage\.children, document\.querySelector\('\.app-header'\)\]\) n\?\.animate/);
    // And the prayer's picture is loaded and decoded first, so no bare page shows between the loading mark and the scene.
    assert.match(module_, /if \(!gaveUp && !img\) return;/); assert.match(module_, /void img\.decode\(\)\.then\(done, done\); return;/);
});

test('The tap surface shows its focus ring to keyboard users only, and still receives focus after each count', () => {
    assert.match(css, /\.night-tap:focus-visible\{outline:0\}\.kbd \.night-tap:focus-visible\{outline:2px solid var\(--gold-bright\);outline-offset:-6px\}/);
    assert.match(app, /document\.addEventListener\('keydown', \(\) => \{ keyboardUse = true; document\.documentElement\.classList\.add\('kbd'\); \}, true\);/);
    assert.match(app, /document\.addEventListener\('pointerdown', \(\) => \{ keyboardUse = false; document\.documentElement\.classList\.remove\('kbd'\); \}, true\);/);
    assert.match(app, /document\.querySelector<HTMLElement>\(n === c\.total \? '\[data-action="tasbih-reset"\]' : `\[data-action="\$\{d\.action\}"\]`\)\?\.focus\(\);/);
    assert.match(css, /\.night-more:focus-visible,\.night-motion:focus-visible\{outline:2px solid var\(--gold-bright\);outline-offset:2px\}/);
});

test('Completion: only the whole variant finishes the session; the counter says Completed with the total, and offers Done', () => {
    const i18n = read('../src/i18n.ts');
    // The strand of the tahlil variant ends at 99, its session at 100: the end of the beads is not the end of the tasbih.
    const tahlil = TASBIH_VARIANTS.map(counter).find(c => c.steps.length === 4);
    assert.equal(strandFor(tahlil.steps, tahlil.total).beads, 99); assert.equal(tahlil.total, 100);
    assert.deepEqual(placeOf(99, strandFor(tahlil.steps, tahlil.total)), { counted: 99, ended: false });
    assert.match(app, /n = tasbihCount\(tasbihDay, tasbihPrayer, id\), done = n >= c\.total;/, 'finished means the variant total, never the bead count');
    for (const v of TASBIH_VARIANTS) { const c = counter(v); assert.equal(c.steps.reduce((a, x) => a + x.count, 0), c.total, `${v}: the total is exactly its sourced steps`); }
    // The main counter: a check, "Completed" and the session total, not "1 of 1".
    assert.match(app, /\$\{o\.completed \? `<span class="night-num done"><span class="gold">\$\{ic\('check', 26\)\}<\/span><b>\$\{t\('tasbihComplete'\)\}<\/b><small>\$\{t\('total'\)\} \$\{num\(o\.total\)\}<\/small>/);
    assert.match(app, /completed: done, pill: done \?/);
    assert.match(i18n, /tasbihComplete: \['Completed', 'Terminé', 'اكتمل'\]/); assert.match(i18n, /tasbihDoneAction: \['Done', 'Fermer', 'تم'\]/);
    // The final sourced dhikr stays on the card: the stage still gets the last step's text.
    assert.match(app, /const pos = counterPosition\(c, Math\.min\(n, c\.total - 1\)\), step = c\.steps\[pos\.step\]!/);
    // Done goes back to where the user came from (the Back action), in the stage and in the classic looks.
    assert.match(app, /done \? actionButton\('back', `\$\{ic\('check', 16\)\} \$\{t\('tasbihDoneAction'\)\}`, 'night-more night-done'\)/);
    assert.match(app, /done \? `<p>\$\{actionButton\('back', `\$\{ic\('check', 16\)\} \$\{t\('tasbihDoneAction'\)\}`, 'button primary'\)\}<\/p>` : ''/);
    // Resetting always asks first; nothing is counted, confirmed or marked prayed by finishing.
    assert.match(app, /case 'tasbih-reset': \{\s+if \(!\(await confirmAction\(t\('resetTasbihConfirm'\)/);
    assert.match(css, /\.night-ring \.night-num\.done b\{font-size:19px/);
});
