// The tasbih (schema v31): one strand that only draws, its click, and what old saves keep.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { initialState, validateState, backup, STATE_VERSION, TASBIH_BEADS } from '../www/js/engine.js';
import { COUNTERS, LIBRARY, TASBIH_VARIANTS, counter } from '../www/js/adhkar.js';
import { phoneticFor, cycleFor, markersFor, strandFor, placeOf, pieceAfter, layoutStrand, ease, insetsProvisional, slide, PRESS } from '../www/js/tasbih.js';
import { clickSamples } from '../www/js/bead-sound.js';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../src/app.ts'), draws = read('../src/tasbih.ts'), sound = read('../src/bead-sound.ts'), css = read('../public/style.css'), i18n = read('../src/i18n.ts');
const old = (version, prefs) => { const s = JSON.parse(JSON.stringify(initialState())); s.version = version; delete s.worship.prefs.beads; delete s.worship.prefs.phonetic; Object.assign(s.worship.prefs, prefs); return s; };
const G = { gapTop: 300, gapBottom: 440, bead: 90, height: 800 };

test('v30 saves move to v31: counts, switches and a chosen bead are kept; the four looks are gone', () => {
    assert.equal(STATE_VERSION, 31);
    for (const tasbihTheme of ['ring', 'thread', 'plain', 'night']) {
        const s = old(30, { tasbihTheme, nightBeads: { design: 'ebony', shape: 'disc', sky: 'asr', phonetic: false }, haptics: false, sounds: true });
        s.counts = [{ day: '2026-11-01', id: 'istighfar', n: 57 }]; s.worship.tasbih = [{ day: '2026-11-01', prayer: 'fajr', id: s.worship.prefs.tasbihVariant, n: 40 }];
        const m = validateState(s), p = m.worship.prefs;
        assert.equal(m.version, 31); assert.equal(p.beads, 'ebony'); assert.equal(p.phonetic, false); assert.equal(p.haptics, false); assert.equal(p.sounds, true);
        assert.deepEqual(m.counts, s.counts); assert.deepEqual(m.worship.tasbih, s.worship.tasbih);
        assert.equal('tasbihTheme' in p, false); assert.equal('nightBeads' in p, false);
    }
    const amber = validateState(old(30, { tasbihTheme: 'night', nightBeads: { design: 'amber', shape: 'round', sky: 'auto', phonetic: true } }));
    assert.equal(amber.worship.prefs.beads, 'olive', 'amber was only the starting choice');
    for (const v of [13, 23, 26]) { const m = validateState(old(v, v === 26 ? { tasbihTheme: 'thread' } : {})); assert.equal(m.worship.prefs.beads, 'olive'); assert.equal(m.worship.prefs.phonetic, true); }
    assert.equal(initialState().worship.prefs.sounds, false, 'sound is the user’s to turn on');
});
test('A current save opens again, and bad bead choices and newer formats are refused', () => {
    assert.deepEqual(validateState(JSON.parse(JSON.stringify(initialState()))), initialState());
    assert.ok(backup(initialState()));
    const withP = v => { const s = JSON.parse(JSON.stringify(initialState())); Object.assign(s.worship.prefs, v); return s; };
    for (const beads of TASBIH_BEADS) assert.equal(validateState(withP({ beads })).worship.prefs.beads, beads);
    for (const bad of [{ beads: 'neon' }, { phonetic: 'yes' }, { tasbihTheme: 'ring' }]) assert.throws(() => validateState(withP(bad)));
    for (const version of [0, 1.5, 32, '31']) assert.throws(() => validateState({ ...initialState(), version }), /Unsupported save format/);
});
test('The old looks are gone from the code', () => {
    for (const f of ['../src/night-beads.ts', '../scripts/check-tap-layout.mjs', '../www/js/night-beads.js']) assert.equal(existsSync(new URL(f, import.meta.url)), false, f);
    for (const [n, s] of Object.entries({ app, css, i18n })) assert.doesNotMatch(s, /night-(stage|ring|glass|view|beads)|nightBeads|NIGHT_|tasbihTheme|tap-counter|tap-phrase|heartArt|nightDesign/, n);
});
test('The phonetic line is only for the two istighfar phrases, matched to the exact source Arabic', () => {
    assert.equal(phoneticFor(counter('istighfar').steps[0].text), 'Astaghfirullah');
    assert.equal(phoneticFor(counter('istighfar-tawbah').steps[0].text), 'Astaghfirullah wa atubu ilayh');
    assert.equal(phoneticFor('أستغفر الله'), null);
    for (const c of COUNTERS.filter(x => !x.id.startsWith('istighfar'))) for (const s of c.steps) assert.equal(phoneticFor(s.text), null);
    assert.match(app, /p\.phonetic && !o\.custom \? phoneticFor\(o\.text\) : null/);
    assert.match(i18n, /phoneticNote: \['[^']*Not yet reviewed by a qualified teacher/);
    assert.match(read('../docs/ARABIC-AUDIT.md'), /src\/tasbih\.ts/);
});
test('Strands: dividers after each phrase or 33; the closing tahlil is no bead', () => {
    const of = id => { const c = counter(id); return strandFor(c.steps, c.total); };
    const got = TASBIH_VARIANTS.map(of);
    assert.ok(got.some(s => s.beads === 99 && s.ending && s.marks.join() === '33,66'));
    assert.ok(got.some(s => s.beads === 100 && !s.ending)); assert.ok(got.some(s => s.beads === 30 && s.marks.join() === '10,20'));
    assert.equal(cycleFor(3), 15); assert.equal(cycleFor(7), 21); assert.equal(cycleFor(100), 100); assert.deepEqual(markersFor(99), [33, 66]); assert.deepEqual(markersFor(33), []);
    const s = { beads: 99, marks: [33, 66], ending: true };
    assert.deepEqual(placeOf(0, s), { at: 0, ended: false }); assert.deepEqual(placeOf(99, s), { at: 99, ended: false });
    assert.deepEqual(placeOf(100, s), { at: 99, ended: true }); assert.deepEqual(placeOf(101, s), { at: 100, ended: false });
    assert.equal(placeOf(34, { beads: 33, marks: [], ending: false }).at, 34, 'a new round carries on round the loop');
    assert.equal(pieceAfter(33, s), 'divider'); assert.equal(pieceAfter(99, s), 'head'); assert.equal(pieceAfter(0, s), 'head'); assert.equal(pieceAfter(198, s), 'head'); assert.equal(pieceAfter(1, s), null);
});
test('Beads never overlap, the gap stays open at rest, and exactly one bead crosses per tap', () => {
    const s = { beads: 99, marks: [33, 66], ending: true };
    for (const at of [0, 1, 32, 33, 65, 98, 99, 100]) for (const f of [0, .1, .5, .9]) {
        const list = layoutStrand(at + f, s, G).sort((a, b) => a.y - b.y);
        for (let i = 1; i < list.length; i++) {
            assert.ok(list[i].y - list[i - 1].y >= G.bead - 1e-6, `beads at ${at + f}`);
            assert.equal(list[i - 1].k, list[i].k + 1, 'in order');
        }
        if (!f) { assert.ok(list.every(p => p.y <= G.gapTop || p.y >= G.gapBottom)); assert.ok(list.filter(p => p.y > G.gapBottom).every(p => p.k <= at)); }
    }
    for (const at of [0, 33, 99]) { // the end of one tap is the start of the next
        const a = new Map(layoutStrand(at + 1 - 1e-9, s, G).map(p => [p.k, p.y])), b = new Map(layoutStrand(at + 1, s, G).map(p => [p.k, p.y]));
        for (const [k, y] of b) if (a.has(k)) assert.ok(Math.abs(a.get(k) - y) < 1e-3, `bead ${k}`);
    }
    assert.equal(ease(3, 4, 0), 3); assert.equal(ease(3, 4, 1), 4); assert.equal(ease(3, 4, 9), 4);
});
test('It draws but never counts or sends, and is still under Reduce Motion and in the background', () => {
    assert.doesNotMatch(draws + sound, /fetch\(|XMLHttpRequest|localStorage|indexedDB|setTasbih|pendingCounts|Math\.random/);
    assert.match(draws, /if \(reducedMotion\(\) \|\| Math\.abs\(target - shown\) > 8\) \{ settle\(\); return; \}/);
    assert.match(draws, /if \(!frame \|\| document\.hidden\) return;/);
    assert.equal(insetsProvisional({ top: 0, right: 0, bottom: 0, left: 0 }, true, 390, 844), true);
    assert.equal(insetsProvisional({ top: 0, right: 0, bottom: 0, left: 0 }, false, 390, 844), false);
    assert.match(app, /<button class="tasbih-tap" data-action="\$\{o\.action\}"/); assert.match(css, /\.kbd \.tasbih-tap:focus-visible\{outline:2px/);
});
test('The click is short, never clips, fades to silence, and sounds different by material', () => {
    for (const rate of [44100, 48000]) for (const beads of TASBIH_BEADS) for (const strong of [false, true]) {
        const x = clickSamples(rate, beads, strong), peak = a => a.reduce((m, y) => Math.max(m, Math.abs(y)), 0);
        assert.ok(x.length / rate < .4); assert.ok(x.every(Number.isFinite)); assert.ok(Math.abs(peak(x) - .5) < .01);
        assert.ok(peak(x.subarray(0, rate * .01 | 0)) > .3, 'it starts at once'); assert.ok(peak(x.subarray(x.length - 200)) < .01, 'no cut-off at the end');
    }
    assert.notDeepEqual(clickSamples(44100, 'olive'), clickSamples(44100, 'crystal'));
    assert.deepEqual(clickSamples(44100, 'olive'), clickSamples(44100, 'olive'));
});
test('Names and labels exist in three languages', () => {
    for (const k of ['beadsTitle', 'beadsWord', 'inAll', 'resetShort', 'phoneticLine', 'beadsNote', 'tapSound', 'haptics', ...TASBIH_BEADS.map(b => 'beads_' + b)]) assert.match(i18n, new RegExp(`${k}: \\['[^']+', '[^']+', '[^']+'\\]`), k);
    assert.ok(LIBRARY.length);
});
test('Completion: the counter says Completed with the total and offers Done', () => {
    assert.match(app, /completed: done \}\)/); assert.match(app, /actionButton\('back', t\('tasbihDoneAction'\)/); assert.match(app, /disabled: done \|\| tasbihPaused/);
});
test('the stage takes its ground and ink from the app theme, in light and dark', () => {
    const stage = css.match(/\.tasbih-stage\{[^}]*\}/g).find(r => r.includes('min-height:100vh'));
    assert.match(stage, /background:var\(--paper-bg\)/);
    for (const k of ['text', 'muted', 'gold', 'gold-bright']) assert.ok(stage.includes(`--${k}:var(--paper-${k})`), k);
    const own = css.split('\n').filter(l => l.startsWith('.tasbih-')).filter(l => /#050504|rgb\(16 16 14/.test(l));
    assert.deepEqual(own, []);
    assert.doesNotMatch(draws, /rgba\(5,5,4/);
    assert.match(draws, /attributeFilter: \['data-theme'\]/);
});

test('Motion: a counted bead slides to the count without passing it, knocks the counted beads, and everything comes to rest', () => {
    const run = (m, o, secs) => { const path = []; for (let t = 0; t < secs; t += 1 / 60) { m = slide(m, o, 1 / 60); path.push(m); } return path; };
    const rest = { shown: 0, vel: 0, knock: 0, knockVel: 0, press: 0 };
    const fwd = run(rest, { target: 1, pressed: 0, bead: 90 }, 1.5);
    assert.ok(fwd.every(m => m.shown <= 1), 'never past the count');
    const arrive = fwd.findIndex(m => m.shown === 1);
    assert.ok(arrive > 5 && arrive < 20, `lands in about a fifth of a second (${arrive} frames)`);
    assert.ok(fwd.some(m => m.knock > 1), 'the landing knocks the counted beads');
    assert.ok(fwd.at(-1).still && fwd.at(-1).knock === 0, 'and they settle');
    for (let i = 1; i < fwd.length; i++) assert.ok(fwd[i].shown >= fwd[i - 1].shown, 'moves one way only');
    // Quick taps: ten counts at once arrive faster than ten single slides, still without passing the count.
    const burst = run(rest, { target: 10, pressed: 0, bead: 90 }, 2);
    assert.ok(burst.findIndex(m => m.shown === 10) < arrive * 10 / 2 && burst.every(m => m.shown <= 10));
    // Undo slides back without a knock.
    const back = run({ ...rest, shown: 5 }, { target: 4, pressed: 0, bead: 90 }, 1);
    assert.ok(back.every(m => m.shown >= 4 && m.knock === 0) && back.at(-1).still);
    // A held finger draws the next bead part way, and lets it go back.
    const held = run(rest, { target: 0, pressed: 1, bead: 90 }, .5).at(-1);
    assert.equal(held.press, 1); assert.ok(PRESS > 0 && PRESS < .25);
    assert.equal(run(held, { target: 0, pressed: 0, bead: 90 }, .5).at(-1).press, 0);
});
test('The head of the strand is an imam bead with caps, drawn in the strand material; no flat gold piece is left', () => {
    const src = read('../src/tasbih.ts');
    assert.match(src, /imam/); assert.doesNotMatch(src, /#f6e2a4|#fff4d0/);
    assert.match(src, /pointerdown/); assert.match(src, /reducedMotion\(\)/);
});
