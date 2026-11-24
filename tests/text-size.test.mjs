// Interface text follows the system text size (iOS Dynamic Type) without touching the Quran page's own sizing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { textScales, BODY_PX, MIN_TEXT, MAX_TEXT, MAX_TIGHT, LARGE_TEXT } from '../www/js/textsize.js';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = read('public/style.css'), mod = read('src/textsize.ts'), app = read('src/app.ts');

test('The scale comes from the system body size: 1 at the default, larger and smaller with it, within limits', () => {
    assert.equal(BODY_PX, 17);
    assert.deepEqual(textScales(17), { text: 1, tight: 1 });
    // The sizes iOS reports for body text, measured in the simulator's web view: 23 px at the largest standard size, 53 px at the largest accessibility size.
    assert.deepEqual(textScales(23), { text: 1.35, tight: MAX_TIGHT });
    assert.deepEqual(textScales(53), { text: MAX_TEXT, tight: MAX_TIGHT });
    assert.deepEqual(textScales(14), { text: MIN_TEXT, tight: MIN_TEXT }, 'smaller text is honoured too');
    assert.deepEqual(textScales(19), { text: 1.12, tight: 1.12 });
    for (const bad of [0, -3, NaN, Infinity]) assert.deepEqual(textScales(bad), { text: 1, tight: 1 }, 'an unreadable size changes nothing');
    assert.ok(textScales(23).text >= LARGE_TEXT && textScales(21).text < LARGE_TEXT);
});

test('It is read from the system, live, and only where the page can see it', () => {
    assert.match(mod, /font:-apple-system-body;-webkit-text-size-adjust:100%;text-size-adjust:100%/, 'the probe measures the system size, never the scale just applied');
    assert.match(mod, /!CSS\.supports\('font', '-apple-system-body'\) \|\| !CSS\.supports\('-webkit-touch-callout', 'none'\)\) return;/, 'iOS web views only; Android scales text itself');
    assert.match(mod, /new ResizeObserver\(apply\)\.observe\(probe\)/, 'a change of the setting while the app is open is applied');
    assert.match(mod, /document\.addEventListener\('visibilitychange', \(\) => \{ if \(!document\.hidden\) apply\(\); \}\);/);
    assert.match(app, /await initializeBridge\(\);\n    watchTextSize\(\);/);
    assert.doesNotMatch(mod, /localStorage|commit\(|fetch\(/, 'nothing is saved or sent');
});

test('All interface text scales; tight places are capped; the Quran page keeps its own sizing', () => {
    assert.match(css, /html\{-webkit-text-size-adjust:var\(--ts,100%\);text-size-adjust:var\(--ts,100%\)\}/);
    assert.match(css, /\.bottom-nav,\.tasbih-stage,\.r-bar\{-webkit-text-size-adjust:var\(--ts-tight,100%\);text-size-adjust:var\(--ts-tight,100%\)\}/);
    assert.match(css, /\.r-surface,\.tasbih-num\{-webkit-text-size-adjust:100%;text-size-adjust:100%\}/, 'the reader is sized by its own control and the page fit; the tasbih count is a display figure already');
    assert.match(css, /\.big-text \.plan-card \.section-title\{white-space:normal\}\.big-text \.salah-row,\.big-text \.tasbih-tiles\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/, 'headings wrap and the five prayer chips go to rows of three rather than truncating'); assert.match(mod, /classList\.toggle\('big-text', next\.text >= 1\.15\)/);
    // The reader's own large-text mode is unchanged (seven steps, to 1.8×), and the page layout says where to find it.
    assert.match(read('src/engine.ts'), /READER_SCALE = \[0\.85, 0\.95, 1\.05, 1\.2, 1\.35, 1\.55, 1\.8\]/);
    assert.match(app, /textScale\(\) >= LARGE_TEXT \? `<p class="vs-fine"><strong>\$\{t\('largeTextNote'\)\}<\/strong><\/p>` : ''/);
    assert.match(read('src/i18n.ts'), /largeTextNote: \['[^']+', '[^']+', '[^']+'\]/);
});
