// Counting by voice: a sound-and-pause detector that never claims to know the words, and a microphone that closes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phraseDetector, VOICE } from '../www/js/voice-count.js';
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
    assert.match(app, /else \{ unmountTasbih\(\); stopVoiceCount\(\); \}/, 'leaving the stage closes it');
    assert.match(app, /b\.disabled\) \{ stopVoiceCount\(\)/, 'a finished round closes it');
    assert.match(src, /visibilitychange[^\n]*document\.hidden\) stopVoiceCount\(\)/);
    assert.match(src, /pagehide/);
    assert.match(src, /getTracks\(\)\) t\.stop\(\)/);
    assert.doesNotMatch(src, /MediaRecorder|fetch\(|XMLHttpRequest|localStorage|indexedDB/, 'nothing recorded, kept or sent');
});
test('Voice count: the screen says it does not check the words, in every language', () => {
    const i18n = read('../src/i18n.ts');
    const line = i18n.split('\n').find(l => l.includes('voiceNote:'));
    assert.match(line, /does not check the words/); assert.match(line, /ne sont pas vérifiés/); assert.match(line, /لا يتحقق من الكلمات/);
    assert.match(read('../public/privacy.html'), /count/i);
});
