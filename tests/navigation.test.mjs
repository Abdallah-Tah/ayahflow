// Back and the tabs can never be locked by an action that is still running (e.g. a location request iOS never answers).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trailAfter, backFrom, trailAfterSystemBack } from '../www/js/trail.js';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Back and tabs bypass the busy guard; the guard expires; location requests time out', () => {
    const app = read('src/app.ts');
    assert.match(app, /const BUSY_LIMIT = 8000, ALWAYS_ACTIONS = new Set\(\['nav', 'back'\]\);/);
    assert.match(app, /\(busy && !ALWAYS_ACTIONS\.has\(target\.dataset\.action \?\? ''\) && Date\.now\(\) - busySince < BUSY_LIMIT\)/);
    assert.match(app, /if \(busyToken === mine\) busy = false;/, 'a stale action finishing late does not unlock a newer one');
    assert.match(read('native/bridge.mjs'), /currentPosition: \(\) => Promise\.race\(\[Smart\.currentPosition\(\), new Promise\(\(_, reject\) => setTimeout\(\(\) => reject\(Error\('Location timed out'\)\), 20000\)\)\]\),/);
});

test('Every screen with a back button has a parent to go back to', () => {
    const app = read('src/app.ts');
    const withBack = /\['reader', 'lesson', 'recite', 'tajweed', 'practice', 'settings', 'moment', 'reminders', 'counter', 'rotation', 'tasbih', 'verses', 'recitations', 'review', 'wake', 'khatm', 'names', 'hifz', 'occasions', 'eid', 'zakat', 'hadith'\]\.includes\(view\)/;
    assert.match(app, withBack);
    const back = app.slice(app.indexOf("case 'back':"), app.indexOf("case 'daily':"));
    for (const v of ['reader', 'verses', 'recitations', 'practice', 'review', 'khatm', 'hifz', 'lesson', 'settings', 'moment', 'reminders', 'counter', 'rotation', 'names', 'tasbih', 'wake', 'occasions', 'eid', 'zakat', 'hadith'])
        assert.ok(back.includes(`view === '${v}'`), `${v} has no explicit back target`);
});

test('Back returns to where the user came from, with the Prayers tab it showed', () => {
    const at = (view, tab = 'today') => ({ view, tab });
    // Home → tasbih: Back is Home, not Prayers (reported from a real phone: it landed on Prayers → Times & athan).
    let trail = trailAfter([], at('today', 'times'), 'tasbih');
    assert.deepEqual(backFrom(trail, 'tasbih').to, at('today', 'times'));
    // Prayers (Today tab) → tasbih: Back is Prayers on the tab it was opened from.
    trail = trailAfter([], at('prayer', 'today'), 'tasbih');
    assert.deepEqual(backFrom(trail, 'tasbih'), { to: at('prayer', 'today'), trail: [] });
    // Adhkar → counter → reminders: Back twice retraces both steps.
    trail = trailAfter(trailAfter(trailAfter([at('today')], at('today'), 'adhkar'), at('adhkar'), 'counter'), at('counter'), 'reminders');
    assert.deepEqual(trail.map(s => s.view), ['adhkar', 'counter'], 'a tab-bar screen starts the trail afresh');
    const one = backFrom(trail, 'reminders'); assert.equal(one.to.view, 'counter');
    const two = backFrom(one.trail, 'counter'); assert.equal(two.to.view, 'adhkar'); assert.deepEqual(two.trail, []);
    // Opened straight onto a screen (a notification, a cold start): nowhere to return to, so the caller uses the parent.
    assert.deepEqual(backFrom([], 'tasbih'), { to: null, trail: [] });
    // Never back into a finished session, its result, a recording or the wake check; never "back" to the same screen.
    for (const passing of ['session', 'result', 'recite', 'wake']) assert.deepEqual(trailAfter([at('quran')], at(passing), 'reader'), [at('quran')]);
    assert.deepEqual(trailAfter([at('quran')], at('reader'), 'reader'), [at('quran')]);
    assert.equal(backFrom([at('quran'), at('reader'), at('reader')], 'reader').to.view, 'quran');
    // The system's own Back (Android's button, a swipe) keeps the trail in step.
    assert.deepEqual(trailAfterSystemBack([at('adhkar'), at('counter')], 'counter'), [at('adhkar')]);
    assert.deepEqual(trailAfterSystemBack([at('adhkar'), at('counter')], 'today'), []);
    assert.equal(trailAfter(Array.from({ length: 40 }, () => at('reader')), at('verses'), 'khatm').length, 24, 'the trail cannot grow without end');
    const app = read('src/app.ts');
    assert.match(app, /if \(!goingBack\) trail = updateHistory \? trailAfter\(trail, \{ view, tab: prayerTab \}, target\) : trailAfterSystemBack\(trail, target\); view = target;/);
    assert.match(app, /if \(step\.to\?\.view === 'prayer'\) prayerTab = step\.to\.tab; else if \(!step\.to && parent === 'prayer'\) prayerTab = 'today';/);
    assert.match(app, /try \{ await navigate\(step\.to\?\.view \?\? parent\); \} finally \{ goingBack = false; \}/);
});
