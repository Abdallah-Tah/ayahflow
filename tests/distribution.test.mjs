// The distribution candidate ships and requests only assets whose rights are documented (docs/RIGHTS-INVENTORY.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ONLINE_ATHAN_OFFERED, ONLINE_RECORDINGS, ATHAN_RECORDINGS } from '../www/js/athan.js';
import { tr } from '../www/js/i18n.js';
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const app = read('src/app.ts'), inventory = read('docs/RIGHTS-INVENTORY.md');

test('Online athan library: withheld, so nothing new is streamed or downloaded; what a user already downloaded keeps working', () => {
    assert.equal(ONLINE_ATHAN_OFFERED, false);
    assert.ok(ONLINE_RECORDINGS.length >= 1, 'the catalogue stays, so saved downloads keep their names and can be removed');
    assert.match(app, /const shown = ONLINE_RECORDINGS\.filter\(r => ONLINE_ATHAN_OFFERED \|\| state\.athan\.downloads\.includes\(r\.id\)\);/);
    assert.match(app, /if \(!r \|\| !native \|\| downloadingAthan \|\| !ONLINE_ATHAN_OFFERED\) return;/, 'no new download');
    assert.match(app, /nativeAthan\(\)!\.onlineUrl\(id\.slice\(7\)\) : ONLINE_ATHAN_OFFERED \? online\(id\.slice\(7\)\)\?\.url \?\? null : null\)/, 'no streaming preview; a downloaded file still plays');
    assert.match(app, /case 'athan-remove-online':/, 'a downloaded recording can still be removed by its owner');
    for (const l of ['en', 'fr', 'ar']) assert.ok(tr('onlineAthanWithheld', l).length > 40 && tr('onlineAthanWithheld', l) !== 'onlineAthanWithheld');
    assert.equal(ATHAN_RECORDINGS.length, 5, 'the bundled, openly licensed recordings are unchanged');
});

test('The bundle holds only the fonts in the inventory, and the inventory covers every font, provider and recording', () => {
    assert.deepEqual(readdirSync(new URL('../public/fonts', import.meta.url)).sort(), ['AyahFlowQuran-Regular.ttf', 'AyahFlowQuranAmiri-Regular.ttf', 'OFL-AyahFlowQuran.txt']);
    for (const name of ['AyahFlow Quran', 'AyahFlow Quran Amiri', 'me_quran', 'Islamic Network', 'EveryAyah', 'MP3Quran', 'cdn.aladhan.com', 'Wikimedia Commons', 'Pickthall', 'Tanzil', 'NPL-1.2'])
        assert.ok(inventory.includes(name), `${name} is in the rights inventory`);
    assert.match(inventory, /WITHHELD/); assert.match(inventory, /INCLUDED/);
    assert.doesNotMatch(app, /StoreKit|admob|adsbygoogle|in-app purchase/i, 'no monetisation code');
});
