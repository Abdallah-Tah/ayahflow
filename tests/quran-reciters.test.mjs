// Quran reciter choice (schema v30): one setting used by every recitation in the app (reader, memorisation, the
// short passages for Salah), streamed per ayah from the named provider only after online recitation is turned on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QURAN_RECITERS, DEFAULT_RECITER, isQuranReciter, quranReciter, audioUrl, ayahOfAudioUrl, SURAH_DATA } from '../www/js/data.js';
import { initialState, validateState, exportable, STATE_VERSION } from '../www/js/engine.js';
import { tr } from '../www/js/i18n.js';
import { RECITATIONS } from '../www/js/worship.js';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const app = read('src/app.ts');

test('The catalogue: unique ids, names in every language, a named provider; the reciters asked for are there', () => {
    assert.equal(new Set(QURAN_RECITERS.map(r => r.id)).size, QURAN_RECITERS.length);
    for (const r of QURAN_RECITERS) {
        for (const l of ['en', 'fr', 'ar']) assert.ok(r.name[l]?.trim(), `${r.id} ${l}`);
        assert.match(r.name.ar, /^[؀-ۿ ]+$/, `${r.id} has an Arabic name`);
        assert.ok(['Islamic Network', 'EveryAyah'].includes(r.provider));
    }
    for (const id of ['alafasy', 'ali-jaber', 'shuraim', 'sudais', 'maher', 'yasser', 'husary', 'minshawi', 'abdulbasit']) assert.ok(isQuranReciter(id), id);
    assert.equal(isQuranReciter('nobody'), false); assert.equal(isQuranReciter(undefined), false);
    assert.equal(quranReciter('nobody').id, DEFAULT_RECITER, 'an unknown id never breaks playback');
});

test('Alafasy stays the default, with the same URLs earlier builds played', () => {
    assert.equal(DEFAULT_RECITER, 'alafasy'); assert.equal(initialState().quranReciter, 'alafasy');
    assert.equal(audioUrl(2, 255), 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3');
    assert.equal(audioUrl(2, 255, 'alafasy'), audioUrl(2, 255));
});

test('Every reciter: every ayah has its own URL, and each URL maps back to that ayah (the reader follows any voice)', () => {
    assert.equal(audioUrl(2, 255, 'ali-jaber'), 'https://everyayah.com/data/Ali_Jaber_64kbps/002255.mp3');
    assert.equal(audioUrl(114, 6, 'shuraim'), 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/114006.mp3');
    for (const r of QURAN_RECITERS) {
        const seen = new Set();
        for (const s of SURAH_DATA) for (let a = 1; a <= s.count; a++) { const u = audioUrl(s.id, a, r.id); seen.add(u); assert.deepEqual(ayahOfAudioUrl(u), [s.id, a]); }
        assert.equal(seen.size, 6236, r.id);
        assert.throws(() => audioUrl(1, 8, r.id));
    }
    assert.equal(ayahOfAudioUrl('https://everyayah.com/data/Ali_Jaber_64kbps/001008.mp3'), null, 'no such ayah');
    assert.equal(ayahOfAudioUrl('https://example.com/data/Ali_Jaber_64kbps/001001.mp3'), null);
});

test('Migration v29 → v30: the reciter is Alafasy, as before, and nothing else changes; bad reciters are rejected', () => {
    assert.equal(STATE_VERSION, 30);
    const old = structuredClone(initialState()); delete old.quranReciter;
    old.version = 29; old.xp = 77; old.bookmarks = ['67:1']; old.audioConsent = true; old.readPosition = { surah: 55, ayah: 13 };
    const m = validateState(JSON.parse(JSON.stringify(old)));
    assert.equal(m.version, 30); assert.equal(m.quranReciter, 'alafasy');
    const { version: _a, quranReciter: _r, ...rest } = m, { version: _b, ...before } = old;
    assert.deepEqual(rest, before);
    const chosen = { ...initialState(), quranReciter: 'ali-jaber' };
    assert.equal(validateState(JSON.parse(JSON.stringify(chosen))).quranReciter, 'ali-jaber');
    assert.equal(exportable(chosen).quranReciter, 'ali-jaber', 'a backup keeps the choice');
    for (const bad of ['badr', '', null, 3]) assert.throws(() => validateState({ ...initialState(), quranReciter: bad }), /reciter/);
    assert.throws(() => validateState((({ quranReciter: _, ...s }) => s)(initialState())), /reciter/);
});

test('Wiring: every Quran recitation plays the chosen reciter, after consent, and the credit names it', () => {
    const calls = [...app.matchAll(/audioUrl\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)].map(m => m[1]);
    assert.ok(calls.length >= 4);
    for (const c of calls) assert.match(c, /, (state\.quranReciter|d\.reciter)$/, `audioUrl(${c}) must pass the reciter`);
    assert.doesNotMatch(app, /t\('audioProvider'\)/, 'the credit follows the reciter, not a fixed Alafasy label');
    const preview = app.slice(app.indexOf("case 'reciter-preview'"), app.indexOf("case 'stop-audio'"));
    assert.match(preview, /if \(!state\.audioConsent\) \{ toast\(t\('audioDisabled'\)\); return; \}/);
    const passage = app.slice(app.indexOf("case 'play-passage'"), app.indexOf("case 'reciter-sheet'"));
    assert.match(passage, /if \(!state\.audioConsent\)/); assert.match(passage, /r\.to - r\.from \+ 1/, 'the whole passage, not only its first ayah');
    assert.match(app, /reciterSelect\(\)\}<div class="stack">\$\{list\}/, 'the short recitations have the reciter choice');
    assert.match(app, /aria-label="\$\{t\('onlineAudio'\)\}"><\/label>\$\{reciterSelect\(\)\}/, 'Settings has it under online recitation');
    assert.match(app, /data-action="reciter-sheet"/, 'the reader settings link to the reciter sheet');
    assert.match(app, /if \(el\.id === 'quran-reciter'\)\s*await chooseReciter\(el\.value\)/);
    assert.match(app.slice(app.indexOf('async function chooseReciter'), app.indexOf('function openReciterSheet')), /if \(!isQuranReciter\(id\)/);
});

test('Short passages for Salah stay whole and within one surah', () => {
    for (const r of RECITATIONS) for (let a = r.from; a <= r.to; a++) assert.ok(ayahOfAudioUrl(audioUrl(r.surah, a, 'ali-jaber')));
});

test('Wording in English, French and Arabic; the policy and the setting name both providers', () => {
    for (const k of ['quranReciter', 'reciterNote', 'reciterSheetNote', 'reciterRights']) for (const l of ['en', 'fr', 'ar']) assert.ok(tr(k, l).trim() && tr(k, l) !== k, `${k} ${l}`);
    for (const l of ['en', 'fr', 'ar']) { assert.match(tr('onlineAudioNote', l), /Islamic Network/); assert.match(tr('onlineAudioNote', l), /EveryAyah/); }
    for (const p of ['public/privacy.html', 'site/privacy/index.html']) { assert.match(read(p), /everyayah\.com/); assert.match(read(p), /cdn\.islamic\.network/); }
});

test('Badr Al-Turki: whole surahs only, from MP3Quran; never used for a verse, a passage or the highlight', async () => {
    const { SURAH_RECITERS, surahAudioUrl } = await import('../www/js/data.js');
    const badr = SURAH_RECITERS.find(r => r.id === 'badr-turki');
    assert.ok(badr); assert.equal(badr.name.ar, 'بدر التركي'); assert.equal(badr.provider, 'MP3Quran');
    assert.equal(surahAudioUrl(67, 'badr-turki'), 'https://cdn.mp3quran.net/audio/badr-turki/r1/067.mp3');
    assert.equal(new Set(SURAH_DATA.map(s => surahAudioUrl(s.id, 'badr-turki'))).size, 114);
    assert.throws(() => surahAudioUrl(115, 'badr-turki')); assert.throws(() => surahAudioUrl(1, 'nobody'));
    assert.equal(isQuranReciter('badr-turki'), false, 'not a per-ayah reciter, so never the saved choice');
    assert.equal(ayahOfAudioUrl(surahAudioUrl(1, 'badr-turki')), null, 'a whole surah does not claim to follow an ayah');
    const play = app.slice(app.indexOf("case 'surah-play'"), app.indexOf("case 'stop-audio'"));
    assert.match(play, /if \(!state\.audioConsent\) \{ toast\(t\('audioDisabled'\)\); return; \}/);
    assert.match(play, /surahAudioUrl\(sN, r\.id\)/);
    assert.match(app, /data-action="surah-play"/);
    assert.match(app, /if \(detail\.status === 'loading' && detail\.url !== wholeSurahUrl\) wholeSurahLabel = '';/, 'the banner names Badr Al-Turki while his surah plays (the stop before it does not clear it)');
    for (const l of ['en', 'fr', 'ar']) for (const k of ['wholeSurahOnly', 'wholeSurahNote']) assert.notEqual(tr(k, l), k);
    for (const p of ['public/privacy.html', 'site/privacy/index.html']) assert.match(read(p), /cdn\.mp3quran\.net/);
});
