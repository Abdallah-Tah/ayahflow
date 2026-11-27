// Counting by voice: a sound-and-pause detector that never claims to know the words, and a microphone that closes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phraseDetector, VOICE, joined, cutAt, STRETCH, SEEK, OVERLAP } from '../www/js/voice-count.js';
import { dhikrKey, DhikrMatcher, checkable, findIn } from '../www/js/dhikr-match.js';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
/** Plays a script of [milliseconds, dB] spans through a detector and returns the times a phrase was counted. */
function play(spans, jitter = 0) {
    const d = phraseDetector(), out = []; let t = 0;
    for (const [ms, db] of spans) for (let e = 0; e < ms; e += VOICE.frame) { t += VOICE.frame; if (d.push(t, db + (jitter ? Math.sin(t) * jitter : 0))) out.push(t); }
    return out;
}
const room = -62, voice = -28;
test('Voice count: each phrase with a pause after it counts once', () => {
    const said = []; for (let i = 0; i < 10; i++) said.push([700, voice], [400, room]);
    assert.equal(play([[1000, room], ...said], 2).length, 10);
});
test('Voice count: a cough, a click or a knock does not count, and silence never counts', () => {
    assert.equal(play([[1000, room], [120, voice], [800, room], [40, -10], [800, room], [200, voice], [900, room]]).length, 0);
    assert.equal(play([[5000, room]], 3).length, 0);
});
test('Voice count: a short dip inside a phrase does not split it, and the count comes only after the pause', () => {
    const at = play([[1000, room], [400, voice], [120, room], [400, voice], [600, room]]);
    assert.equal(at.length, 1);
    assert.ok(at[0] >= 1000 + 920 + VOICE.pause - VOICE.frame, 'waits for the pause');
});
test('Voice count: a louder room raises the bar, so steady noise is not speech', () => {
    assert.equal(play([[4000, -45]], 2).length, 0);
    assert.equal(play([[3000, -45], [700, -15], [500, -45]]).length, 1);
});
test('Voice count: the microphone opens only from the Voice switch and closes on leave, hide, finish and off', () => {
    const src = read('../src/voice-count.ts'), app = read('../src/app.ts');
    assert.equal((app.match(/startVoiceCount\(/g) ?? []).length, 1, 'one place opens it');
    assert.match(app, /case 'tasbih-voice': \{\s*if \(voiceState\(\) !== 'off'\) \{ stopVoiceCount\(\)/);
    assert.match(app, /else \{ unmountTasbih\(\); stopVoiceCount\(\);/, 'leaving the stage closes it');
    assert.match(app, /tapButton\(\)!\.disabled\) \{ stopVoiceCount\(\)/, 'a finished round closes it');
    assert.match(app, /releaseDecoder\(\)/, 'leaving the tasbih frees the recogniser');
    assert.match(src, /visibilitychange[^\n]*document\.hidden\) stopVoiceCount\(\)/);
    assert.match(src, /pagehide/);
    assert.match(src, /getTracks\(\)\) t\.stop\(\)/);
    assert.doesNotMatch(src, /MediaRecorder|fetch\(|XMLHttpRequest|localStorage|indexedDB/, 'nothing recorded, kept or sent');
});
test('Voice count: the screen says it counts only this dhikr, can miss, and keeps nothing, in every language', () => {
    const i18n = read('../src/i18n.ts');
    const line = i18n.split('\n').find(l => l.includes('voiceNote:'));
    assert.match(line, /only when it hears this dhikr/); assert.match(line, /can miss or mishear/); assert.match(line, /Nothing is recorded or sent/);
    assert.match(line, /Ne compte que/); assert.match(line, /لا يعدّ إلا/);
    const app = read('../src/app.ts');
    assert.match(app, /!reciteAvailable \|\| !checkable\(o\.text\)/, 'no Voice switch where nothing could be checked');
    assert.doesNotMatch(read('../voice/check.ts'), /fetch\((?!new URL\(name)/, 'the recogniser loads local files only');
    assert.match(read('../public/privacy.html'), /count/i);
});

// What the on-device recogniser (Tilawa lite) produced for synthesised speech, recorded on the development Mac
// (macOS "say": Majed for Arabic, Samantha for English). Fixed here so the matching is tested without the model.
const HEARD = {
    astaghfir: 'ءَستَغفِرُللَه', subhan: 'سُبڇحَاانَللَه', hamd: 'ءَلحَمدُلِللَه', akbar: 'ءَلَهُۥۥءَكبَر',
    tawbah: 'ءَستَغفِرُللَهَااوَءُتُۥۥبءِلَيه', twiceSlurred: 'ءَستَغفِرُلَهَااءَستَغفِرُللَه', tahlil: 'لَاءِلَهَءِللَللَ', fast: 'ءَستَففِرُلَه', twice: 'ءَستَغفِرُللَهَءَستَغفِرُللَه',
    la: 'لَ', naam: 'نَعَم', howAreYou: 'كَيفَحَاالُكَءَليَوم', no: 'نَ', stopIt: 'ستَعكَت', hello: 'فَغَوفَعيُتڇدَاا', allah: 'ءَل', partial: 'ءَستَكفِرَ'
};
const DHIKR = { astaghfir: 'أَسْتَغْفِرُ اللَّهَ', subhan: 'سُبْحَانَ اللَّهِ', hamd: 'الْحَمْدُ لِلَّهِ', akbar: 'اللَّهُ أَكْبَرُ', tawbah: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', tahlil: 'لَا إِلَهَ إِلَّا اللَّهُ' };
const counts = (dhikr, heard) => new DhikrMatcher(dhikrKey(dhikr)).feed(heard);
test('Voice count: each dhikr counts only itself; other words, other dhikr and a lone "Allah" do not', () => {
    const expect = { astaghfir: { astaghfir: 1, tawbah: 1, fast: 1, twice: 2, twiceSlurred: 2 }, subhan: { subhan: 1 }, hamd: { hamd: 1 }, akbar: { akbar: 1 }, tawbah: { tawbah: 1 }, tahlil: { tahlil: 1 } };
    for (const [d, text] of Object.entries(DHIKR)) for (const [h, heard] of Object.entries(HEARD))
        assert.equal(counts(text, heard), expect[d][h] ?? 0, `${d} hearing ${h}`);
});
test('Voice count: a dhikr said across two breaths counts once, and a new step listens for its own dhikr', () => {
    const m = new DhikrMatcher(dhikrKey(DHIKR.tawbah));
    assert.equal(m.feed('ءَستَغفِرُللَهَاا'), 0); assert.equal(m.feed('وَءُتُۥۥبءِلَيه'), 1);
    m.retarget(DHIKR.subhan); assert.equal(m.feed(HEARD.akbar), 0); assert.equal(m.feed(HEARD.subhan), 1);
});
test('Voice count: the comparison key never changes the dhikr shown, and a counter in another script is not checkable', () => {
    const text = DHIKR.astaghfir; dhikrKey(text); assert.equal(text, 'أَسْتَغْفِرُ اللَّهَ');
    assert.equal(checkable('Thank you Allah'), false); assert.equal(checkable(DHIKR.subhan), true);
    assert.equal(findIn('xx', 'abc').cost, 3);
    assert.equal(joined([new Float32Array([1, 2]), new Float32Array([3])]).join(), '1,2,3');
});

test('Voice count: speech without a pause is checked every few seconds, cut at its quietest moment', () => {
    assert.ok(STRETCH * VOICE.frame <= 4000, 'at most about 3 s before beads move');
    const levels = Array.from({ length: STRETCH }, (_, i) => i === STRETCH - 12 ? -60 : -25);
    assert.equal(cutAt(levels), STRETCH - 11, 'just after the breath between two repetitions');
    assert.ok(cutAt(Array(STRETCH).fill(-25)) > STRETCH - SEEK, 'never earlier than the last stretch looked at');
    const src = read('../src/voice-count.ts');
    assert.match(src, /phrase = phrase\.slice\(from\)/, 'the rest of the breath is kept, not dropped');
    assert.ok(OVERLAP * VOICE.frame <= 500, 'the overlap is shorter than any dhikr, so nothing is counted twice');
    // A dhikr split at the cut, heard partly before and whole after, counts once.
    const m = new DhikrMatcher(dhikrKey('أَسْتَغْفِرُ اللَّهَ'));
    assert.equal(m.feed('ءَستَغفِرُللَهَءَستَغ'), 1); assert.equal(m.feed('ءَستَغفِرُللَهَءَستَغفِرُللَه'), 2);
});

test('Voice count: the pause after a count ignores a click but never cuts speech already under way', () => {
    const d = phraseDetector(); let t = 0, ends = 0;
    const run = (ms, db) => { for (let e = 0; e < ms; e += VOICE.frame) { t += VOICE.frame; if (d.push(t, db)) ends++; } };
    run(1000, -62); run(400, -28); d.hush(t + 300); run(400, -28); run(400, -62);
    assert.equal(ends, 1, 'one phrase of 800 ms, not cut by the hush');
    d.hush(t + 300); run(120, -10); run(400, -62);
    assert.equal(ends, 1, 'a click right after a count is ignored');
});
