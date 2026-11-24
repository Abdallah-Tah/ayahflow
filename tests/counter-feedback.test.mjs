// Dhikr counter: long text leaves the circle, taps give the feedback the user chose (Reduce Motion does not mute the
// vibration), and the athan settings say plainly that iPhone mutes notification sounds on Silent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUNTERS, LIBRARY } from '../www/js/adhkar.js';
const app = readFileSync(new URL('../src/app.ts', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const i18n = readFileSync(new URL('../src/i18n.ts', import.meta.url), 'utf8');

test('Long dhikr is set whole across the stage, above the strand, verbatim and never clipped', () => {
    assert.match(app, /const LONG_DHIKR = 40;/);
    assert.match(app, /<p class="arabic tasbih-text [^`]*lang="ar" dir="rtl">\$\{escapeHtml\(o\.text\)\}<\/p>/, 'the full text, verbatim');
    assert.match(app, /\$\{long \? words : ''\}<div class="tasbih-row">.*\$\{long \? '' : words\}/, 'in one place or the other, never both');
    for (const rule of css.match(/\.tasbih-text[^{}]*\{[^}]*\}/g)) assert.doesNotMatch(rule, /line-clamp|ellipsis|overflow:hidden/, rule);
    assert([...COUNTERS.flatMap(c => c.steps.map(s => s.text)), ...LIBRARY.map(l => l.text)].some(x => x.length > 120));
});
test('Tap feedback follows the Vibration and Sound switches only, and only from a tap', () => {
    const fb = app.slice(app.indexOf('function feedback('), app.indexOf('const statusIcon'));
    assert.match(fb, /if \(p\.haptics\) \{ haptic\(\);/);
    assert.doesNotMatch(fb, /reducedMotion/, 'Reduce Motion does not mute the vibration');
    assert.match(fb, /if \(p\.sounds\) playBead\(p\.beads, strong\);/);
    assert.doesNotMatch(app, /if \(!state\.reducedMotion\) haptic\(\)/);
    // feedback() is called from tap handlers only (no timers or render paths).
    for (const m of app.matchAll(/\bfeedback\((?:true|false|finished)?\)/g)) {
        const before = app.slice(Math.max(0, m.index - 1500), m.index);
        assert.match(before, /case '(count-tap|quick-tap|tasbih-tap|count-undo)'|function feedback/);
    }
});
test('Athan settings say iPhone mutes notification sounds on Silent, in three languages', () => {
    assert.match(i18n, /athanSilentNote: \['On Silent, and in most Focus modes, iPhone plays no notification sound[^']*', '[^']+', '[^']+'\]/);
    assert.match(app, /const silent = state\.athan\.enabled \? `<div class="notice mt12">\$\{ic\('info', 18\)\}<p>\$\{t\('athanSilentNote'\)\}<\/p><\/div>` : '';/);
    assert.match(app, /\$\{detail\}\$\{silent\}`;/);
});

test('Sound and vibration are switched on the stage itself, and turning sound on is heard at once', () => {
    assert.match(app, /data-action="tap-feedback" data-k="\$\{k\}" aria-pressed="\$\{p\[k\]\}"/);
    const c = app.slice(app.indexOf("case 'tap-feedback'"), app.indexOf("case 'tasbih-motion-on'"));
    assert.ok(c.indexOf('playBead(') < c.indexOf('await commit('), 'inside the tap, before anything is awaited');
    assert.match(i18n, /tapAnywhere: \['Tap anywhere to count'/);
});
