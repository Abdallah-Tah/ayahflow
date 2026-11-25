// Check my recitation (experimental): a hint, never a verdict; nothing saved; the app's own text; microphone rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shownFlags, withFlag, tokenOf, passed, outcome, loudness, behind } from '../www/js/recite.js';
import { ayahWords, recitedWordIndices } from '../www/js/engine.js';
import { tr } from '../www/js/i18n.js';
import { verse } from '../www/js/data.js';
import QURAN from '../www/js/quran-data.js';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const src = read('src/recite.ts'), app = read('src/app.ts'), worker = read('voice/check.ts');

test('Every ayah has the same number of recited words in the recogniser’s reference as in the app’s text', () => {
    const ref = JSON.parse(read('node_modules/tilawa-check/assets/ref-v2.json'));
    assert.equal(ref.ayahs.length, 6236);
    for (const r of ref.ayahs) assert.equal(recitedWordIndices(QURAN.surahs[r.s - 1].verses[r.a - 1]).length, r.w.length, `${r.s}:${r.a}`);
});
test('Word numbers land on the displayed word, past stand-alone pause marks; places out of range are ignored', () => {
    const v = verse(110, 3), words = ayahWords(v), idx = recitedWordIndices(v);
    assert.equal(tokenOf(v, idx.length), idx.at(-1));
    assert.ok(words.length > idx.length);
    assert.equal(tokenOf(v, 0), -1); assert.equal(tokenOf(v, 99), -1);
    assert.equal(passed(v, 3, 0, { ayah: 3, word: 1 }), true); assert.equal(passed(v, 3, 1, { ayah: 3, word: 1 }), false);
    assert.equal(passed(v, 2, 0, { ayah: 3, word: 1 }), true); assert.equal(passed(v, 4, 0, { ayah: 3, word: 1 }), false);
    assert.equal(passed(v, 3, 0, { ayah: 3, word: 0 }), false);
});
test('Only confirmed differences are shown; a correction replaces its suspicion', () => {
    const f = (id, state, at) => ({ id, state, kind: 'wrong_word', ayah: 1, word: 1, at });
    let list = withFlag(withFlag([], f('a', 'suspected', 5)), f('b', 'confirmed', 9));
    assert.deepEqual(shownFlags(list).map(x => x.id), ['b']);
    list = withFlag(list, f('a', 'resolved', 5)); assert.deepEqual(shownFlags(list).map(x => x.id), ['b']);
    assert.deepEqual(shownFlags([f('u', 'uncertain', 1)]), []);
});
test('The check saves nothing and scores nothing', () => {
    assert.doesNotMatch(src, /commit\(|saveState|localStorage|Preferences|indexedDB|https?:\/\//);
    const block = app.slice(app.indexOf('function reciteParts'), app.indexOf('function hifzView'));
    assert.doesNotMatch(block, /commit\(|advance\(|score|percent|%/);
    assert.match(app, /reciteConsent && !await confirmAction\(t\('reciteConsent'\)\)/);
    assert.doesNotMatch(block, /voiceFollowConsent/);
    assert.doesNotMatch(worker, /https?:\/\//);
});
test('The microphone closes on stop, on leaving the screen and in the background', () => {
    assert.match(app, /await finishRecording\(\); closeRecite\(\);/);
    assert.match(app, /if \(reciteListening\(\)\) void stopRecite\('background'\);/);
    for (const fn of ['function fail', 'export async function stopRecite', 'export function closeRecite']) { const i = src.indexOf(fn); assert.match(src.slice(i, i + 400), /closeMicrophone\(\)/, fn); }
    assert.match(src, /getTracks\(\)\.forEach\(t => t\.stop\(\)\)/);
});
test('It says it can be wrong, is not a verdict, and credits Tilawa, in every language', () => {
    for (const l of ['en', 'fr', 'ar']) for (const k of ['reciteConsent', 'reciteHonest', 'reciteNone', 'recite_wrong_word', 'recite_omitted_word', 'recite_added_word', 'recite_skipped_passage']) assert.ok(tr(k, l) && tr(k, l) !== k, `${k} ${l}`);
    assert.match(tr('reciteHonest', 'en'), /can be wrong, not a verdict/); assert.match(tr('reciteHonest', 'ar'), /Tilawa \(tilawa\.dev\)/);
    assert.match(read('docs/RIGHTS-INVENTORY.md'), /Recitation check \(Tilawa 1\.0/);
});
test('Drawing while reciting touches only what changed, so Stop is not replaced under a finger', () => {
    assert.match(app, /if \(next\[k\] !== drawnParts\[k\]\)/);
});
test('The recogniser runs on the main thread, as in the standalone test run on the iPhone', () => {
    assert.doesNotMatch(src, /new Worker\(/);
    assert.match(src, /import\(new URL\('check\.js', base\(\)\)\.href\)/);
});
test('Nothing is claimed about a recitation that was not followed', () => {
    assert.equal(outcome({ locked: false, peak: 0 }), 'silent'); assert.equal(outcome({ locked: false, peak: .05 }), 'lost'); assert.equal(outcome({ locked: true, peak: .05 }), 'checked');
    assert.match(app, /end === 'checked' \? 'reciteNone' : end === 'silent' \? 'reciteSilent' : 'reciteNotFollowed'/);
    assert.equal(loudness(new Float32Array([.5, -.5])), .5); assert.equal(loudness(new Float32Array(0)), 0);
    assert.equal(behind({ sent: 5000, heard: 2000 }), 3); assert.equal(behind({ sent: 1, heard: 9 }), 0);
});
test('While reciting, words change by class only (no text redraw), and capture reaches the audio output', () => {
    const mark = app.slice(app.indexOf('function markRecite'), app.indexOf('function drawRecite'));
    assert.doesNotMatch(mark, /innerHTML/);
    assert.match(read('src/voice.ts'), /n\.connect\(mute\)\.connect\(ctx\.destination\)/);
});
