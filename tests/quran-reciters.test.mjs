// Quran reciter choice (schema v30): one setting used by every recitation in the app (reader, memorisation, the
// short passages for Salah), streamed per ayah from the named provider only after online recitation is turned on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QURAN_RECITERS, ALL_RECITERS, SURAH_RECITERS, ALL_SURAH_RECITERS, DEFAULT_RECITER, isQuranReciter, isOfferedReciter, withheldReciter, quranReciter, audioUrl, surahAudioUrl, ayahOfAudioUrl, SURAH_DATA } from '../www/js/data.js';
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
        assert.equal(r.provider, 'Islamic Network', `${r.id}: every offered reciter streams from the provider with published terms`);
        assert.ok([64, 128, 192].includes(r.bitrate) && /^ar\.[a-z]+$/.test(r.folder), r.id);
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

test('Every offered reciter: every ayah has its own URL, and each URL maps back to that ayah (the reader follows any voice)', () => {
    // Editions and bitrates as checked on cdn.islamic.network on 2026-11-13 (first and last ayah answered 200).
    assert.equal(audioUrl(2, 255, 'sudais'), 'https://cdn.islamic.network/quran/audio/192/ar.abdurrahmaansudais/262.mp3');
    assert.equal(audioUrl(114, 6, 'shuraim'), 'https://cdn.islamic.network/quran/audio/64/ar.saoodshuraym/6236.mp3');
    assert.equal(audioUrl(1, 1, 'abdulbasit'), 'https://cdn.islamic.network/quran/audio/64/ar.abdulsamad/1.mp3');
    assert.deepEqual(QURAN_RECITERS.map(r => r.id), ['alafasy', 'shuraim', 'sudais', 'maher', 'hudhaify', 'shatri', 'ajamy', 'ayyoub', 'jibreel', 'husary', 'abdulbasit']);
    for (const r of QURAN_RECITERS) {
        const seen = new Set();
        for (const s of SURAH_DATA) for (let a = 1; a <= s.count; a++) { const u = audioUrl(s.id, a, r.id); seen.add(u); assert.match(u, /^https:\/\/cdn\.islamic\.network\//); assert.deepEqual(ayahOfAudioUrl(u), [s.id, a]); }
        assert.equal(seen.size, 6236, r.id);
        assert.throws(() => audioUrl(1, 8, r.id));
    }
    assert.equal(ayahOfAudioUrl('https://everyayah.com/data/Ali_Jaber_64kbps/001001.mp3'), null, 'nothing is played from EveryAyah, so nothing maps back from it');
    assert.equal(ayahOfAudioUrl('https://example.com/quran/audio/128/ar.alafasy/1.mp3'), null);
});

test('Withheld reciters (no published terms for their source): never requested, never offered, and a saved choice is safe', () => {
    const held = ALL_RECITERS.filter(r => r.withheld).map(r => r.id);
    assert.deepEqual(held, ['ali-jaber', 'yasser', 'juhany', 'qatami', 'ghamdi', 'budair', 'fares', 'minshawi']);
    for (const id of held) {
        assert.equal(isOfferedReciter(id), false); assert.ok(isQuranReciter(id), `${id} stays a valid saved value`);
        assert.equal(withheldReciter(id).id, id); assert.equal(quranReciter(id).id, DEFAULT_RECITER, 'playback falls back to the default reciter');
        assert.match(audioUrl(2, 255, id), /^https:\/\/cdn\.islamic\.network\/quran\/audio\/128\/ar\.alafasy\//, 'no request ever goes to the withheld source');
        // An old save or backup with this choice loads unchanged: nothing is reset and the choice is kept for later.
        const saved = { ...initialState(), quranReciter: id, xp: 12 };
        const loaded = validateState(JSON.parse(JSON.stringify(saved)));
        assert.equal(loaded.quranReciter, id); assert.equal(loaded.xp, 12); assert.equal(exportable(saved).quranReciter, id);
    }
    assert.equal(withheldReciter('alafasy'), null); assert.equal(withheldReciter('nobody'), null);
    // No URL the app can build points at EveryAyah or MP3Quran.
    const data = read('src/data.ts');
    assert.doesNotMatch(data, /https:\/\/everyayah\.com/); assert.doesNotMatch(app, /everyayah|mp3quran/i);
    // The screens say so where the choice is shown, and a withheld reciter cannot be chosen or previewed.
    assert.match(app, /function reciterWithheldNote\(cls: string\): string \{\n    const w = withheldReciter\(state\.quranReciter\);/);
    assert.equal((app.match(/reciterWithheldNote\('/g) ?? []).length, 2, 'in Settings / the short recitations, and in the reader sheet');
    for (const l of ['en', 'fr', 'ar']) { const s = tr('reciterWithheld', l); assert.ok(s.includes('{name}') && s.includes('{fallback}') && s !== 'reciterWithheld', l); }
});

test('Migration v29 → v30: the reciter is Alafasy, as before, and nothing else changes; bad reciters are rejected', () => {
    assert.equal(STATE_VERSION, 31);
    const old = structuredClone(initialState()); delete old.quranReciter;
    old.version = 29; old.xp = 77; old.bookmarks = ['67:1']; old.audioConsent = true; old.readPosition = { surah: 55, ayah: 13 };
    const m = validateState(JSON.parse(JSON.stringify(old)));
    assert.equal(m.version, 31); assert.equal(m.quranReciter, 'alafasy');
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
    assert.match(app.slice(app.indexOf('async function chooseReciter'), app.indexOf('function openReciterSheet')), /if \(!isOfferedReciter\(id\)/);
});

test('Short passages for Salah stay whole and within one surah', () => {
    for (const r of RECITATIONS) for (let a = r.from; a <= r.to; a++) for (const id of ['alafasy', 'husary', 'ali-jaber']) assert.ok(ayahOfAudioUrl(audioUrl(r.surah, a, id)));
});

test('Wording in English, French and Arabic; the policy and the setting name the one provider in use', () => {
    for (const k of ['quranReciter', 'reciterNote', 'reciterSheetNote', 'reciterRights']) for (const l of ['en', 'fr', 'ar']) assert.ok(tr(k, l).trim() && tr(k, l) !== k, `${k} ${l}`);
    for (const l of ['en', 'fr', 'ar']) { assert.match(tr('onlineAudioNote', l), /Islamic Network/); assert.doesNotMatch(tr('onlineAudioNote', l) + tr('reciterRights', l), /EveryAyah|MP3Quran/); }
    for (const p of ['public/privacy.html', 'site/privacy/index.html']) { assert.doesNotMatch(read(p), /everyayah\.com|mp3quran/); assert.match(read(p), /cdn\.islamic\.network/); }
});

test('Badr Al-Turki (whole surahs, MP3Quran): withheld until permission is confirmed; nothing is requested from MP3Quran', () => {
    const badr = ALL_SURAH_RECITERS.find(r => r.id === 'badr-turki');
    assert.ok(badr); assert.equal(badr.name.ar, 'بدر التركي'); assert.equal(badr.provider, 'MP3Quran'); assert.equal(badr.withheld, true);
    assert.deepEqual(SURAH_RECITERS, [], 'no whole-surah reciter is offered in this build');
    assert.throws(() => surahAudioUrl(67, 'badr-turki'), /Unknown surah reciter/, 'no URL to MP3Quran can be built');
    assert.throws(() => surahAudioUrl(115, 'badr-turki')); assert.throws(() => surahAudioUrl(1, 'nobody'));
    assert.equal(isQuranReciter('badr-turki'), false, 'never a per-ayah reciter, so never the saved choice');
    // The code path stays for when he is offered again: consent first, and the section hides while the list is empty.
    const play = app.slice(app.indexOf("case 'surah-play'"), app.indexOf("case 'stop-audio'"));
    assert.match(play, /if \(!state\.audioConsent\) \{ toast\(t\('audioDisabled'\)\); return; \}/);
    assert.match(play, /const r = SURAH_RECITERS\.find\(x => x\.id === d\.reciter\);/);
    assert.match(app, /\$\{SURAH_RECITERS\.length \? `<p class="vs-label">\$\{t\('wholeSurahOnly'\)\}<\/p>/);
    for (const l of ['en', 'fr', 'ar']) for (const k of ['wholeSurahOnly', 'wholeSurahNote']) assert.notEqual(tr(k, l), k);
});
