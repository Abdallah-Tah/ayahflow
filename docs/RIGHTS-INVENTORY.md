# Rights inventory for the distribution candidate

Checked 2026-11-13 against each provider's own published pages (URLs below) and the licence files in this repository.
This is an inventory, not legal advice and not a clearance certificate. "INCLUDED" means the published terms cover how the
app uses the asset in a free, ad-free app-store build. "WITHHELD" means the terms do not clearly cover that use: the asset
is not shipped and not requested in this candidate. Nothing here assumes the app will stay free; the conditions that would
change with monetisation are named in each row.

Withholding is a switch, not a deletion. Old saves and backups that chose a withheld font or reciter still load
unchanged; the screens say what is shown or played instead; nothing a user owns (recordings, downloads, progress) is removed.

## Fonts

| Font | Use | Status | Licence and evidence | Attribution / conditions |
| --- | --- | --- | --- | --- |
| AyahFlow Quran (`public/fonts/AyahFlowQuran-Regular.ttf`, also in the iOS widget) | Bundled. Quran text | INCLUDED | SIL OFL 1.1. A Modified Version of DigitalKhatt Madina v1.0.0 with two marks from Amiri Quran; built by `scripts/build-quran-font.py`; licence text ships as `fonts/OFL-AyahFlowQuran.txt`; hash in `THIRD-PARTY-NOTICES.md` | OFL: keep the licence with the font, do not sell the font by itself, the modified font carries its own name (it does). Commercial app use is allowed |
| AyahFlow Quran Amiri (`AyahFlowQuranAmiri-Regular.ttf`) | Bundled. Optional Quran font | INCLUDED | SIL OFL 1.1, from Amiri Quran; `scripts/build-quran-font-amiri.py` | As above |
| me_quran 1.003 (Meor Ridzuan) | Was an optional Quran font | **WITHHELD** | Embedded notice: "Free for non commercial use. Other use, contact meory@yahoo.com". Tanzil's font page: personal and non-commercial use. Whether a public app-store build is "non-commercial" is not settled by that wording, and any later monetisation would breach it | To include again: written permission from the author (or a decision, recorded here, that the free build is within the licence). Then restore `public/fonts/me_quran.ttf` and its licence note from git history (removed in the commit that added this file) and give the entry in `src/mushaf.ts` its `family` back |
| Interface fonts | System fonts only | INCLUDED | None bundled | None |

Saved choice of me_quran: `quranFont: 'me-quran'` stays valid (`src/engine.ts`), the Madinah font is shown
(`shownQuranFont`), and the font list explains why.

## Quran recitation audio (streamed, never bundled)

Streaming happens only after the user turns on online recitation. No recitation audio is bundled or downloaded.

| Provider | Reciters | Status | Published terms (read 2026-11-13) | Attribution / conditions |
| --- | --- | --- | --- | --- |
| Islamic Network, `cdn.islamic.network` (alquran.cloud) | Alafasy (default), Shuraim, Sudais, Maher Al-Muaiqly, Hudhaify, Shatri, Ajamy, Ayyoub, Jibreel, Husary, Abdul Basit | INCLUDED | https://alquran.cloud/terms-and-conditions : recitations may be streamed, embedded and downloaded for personal and educational use; they remain the copyright of the reciters; if recitations are used in a commercial product the reciters may ask for removal; large apps are asked to get in touch. https://alquran.cloud/cdn documents the CDN as the way to integrate the audio into an app. Each edition and bitrate used was checked on the CDN (first and last ayah returned 200) | Name the reciter and "Islamic Network" beside the audio (the app does). **Changes with monetisation:** a paid or ad-funded build is a "commercial product" under these terms; ask Islamic Network and expect per-reciter removal requests |
| EveryAyah, `everyayah.com` | Ali Jaber, Yasser Al-Dosari, Abdullah Al-Juhany, Nasser Al-Qatami, Saad Al-Ghamdi, Salah Al-Budair, Fares Abbad, Al-Minshawi | **WITHHELD** | No licence, terms or permission statement on https://everyayah.com/ or its recitations page. Islamic Network credits "Every Ayah" as a source, which is not a licence from EveryAyah | To include again: written permission from EveryAyah or from the reciter's rights holder, or the same reciter appearing as an Islamic Network edition. Then remove `withheld` from the entry in `src/data.ts` |
| MP3Quran, `cdn.mp3quran.net` | Badr Al-Turki (whole surahs) | **WITHHELD** | https://mp3quran.net/eng/api documents an API with no terms. The privacy page has a general site statement that visitors and developers may copy its material; it is not specific to audio, the API or apps, and names no rights holder | To include again: a written confirmation from MP3Quran that apps may stream from its servers. Then remove `withheld` from `ALL_SURAH_RECITERS` |

Saved choice of a withheld reciter: `quranReciter` keeps its value; playback uses Mishary Alafasy; Settings, the short
recitations and the reader's reciter sheet say so (`reciterWithheld`).

## Athan audio

| Asset | Use | Status | Licence and evidence | Attribution / conditions |
| --- | --- | --- | --- | --- |
| Five recordings from Wikimedia Commons (`public/sounds/athan-*.mp3` and their alert clips) | Bundled | INCLUDED | CC0 1.0 (one), CC BY 3.0 (one), CC BY-SA 4.0 (three); files, authors and licences in `THIRD-PARTY-NOTICES.md` and `content/athan/sources.json`; prepared by `scripts/prepare-athan.mjs` with pinned hashes | The in-app list shows each author and licence with a link (required by CC BY / BY-SA). Derived clips of BY-SA recordings stay under BY-SA. Commercial use is allowed by all three licences. **Still open:** none has been listened to by a person for this app (complete wording, Fajr version, quality); status `awaiting-listening-check` |
| `adhkar-chime.caf` | Bundled reminder sound | INCLUDED | Synthesised by `scripts/make-chime.mjs` in this repository; no third-party recording | None |
| Online athan library, `cdn.aladhan.com` (six recordings) | Was an optional download | **WITHHELD** | The Islamic Network terms above cover Quran recitations and do not name the athan files or `cdn.aladhan.com`; AlAdhan appears only as a sibling project | To include again: confirmation from Islamic Network / AlAdhan that the athan files may be downloaded into an app. Then set `ONLINE_ATHAN_OFFERED` in `src/athan.ts` to true. Files a user already downloaded stay on their device, listed and usable |
| A user's own imported athan | On the device only | INCLUDED | The user's own file; never exported or uploaded | The user's responsibility |

## Text and data

| Asset | Status | Licence and evidence | Attribution / conditions |
| --- | --- | --- | --- |
| Quran text, Tanzil Uthmani 1.1 | INCLUDED | CC BY 3.0, verbatim, checksum-pinned (`CONTENT-PROVENANCE.md`) | Credit Tanzil and link to tanzil.net (shown in the app); text unmodified. Commercial use allowed |
| English translation, Pickthall (1930) | INCLUDED | The translation is in the public domain (published 1930; translator died 1936). The file comes from Tanzil, whose page asks for non-commercial use of its translation files | Credit shown. **Changes with monetisation:** take the text from another public-domain source or ask Tanzil |
| Hadith and adhkar texts, fawazahmed0/hadith-api | INCLUDED | The Unlicense (public-domain dedication) | None required; sources are shown. Wording awaits scholarly review (`REVIEW-PACKET.md`) |
| Tajweed annotations, cpfair/quran-tajweed | INCLUDED | CC BY 4.0 | Credit shown |
| Prayer-time calculation, adhan-js | INCLUDED | MIT | Notice in `THIRD-PARTY-NOTICES.md` |
| Illustrated backgrounds (`public/art`, widget catalog) | INCLUDED, one check open | Generated by the owner with ChatGPT's image-generation tool. OpenAI's Terms of Use (published 2026-01-01, read 2026-11-13) say the user owns the output as between the user and OpenAI and do not restrict commercial use; they give no non-infringement warranty and no exclusivity. Hashes of every shipped file and the details: `ARTWORK-PROVENANCE.md` | Do not describe the artwork as human-made. Owner: archive the ten source PNGs (not on this Mac) and confirm the terms version for the account |
| Voice-following model (Tilawa / Quran-Lab) | NOT IN THE BUILD | NPL-1.2: nothing it powers may be charged for or carry advertising. The model is not in the repository or the archive (only `voice/capture-worklet.js` ships, MIT); the feature stays off | Legal review before it is ever shipped |
| Recitation check (Tilawa 1.0 preview, `spliced-clean-lite@1-int8`) | IN OWNER TEST BUILDS ONLY, REVIEW BEFORE DISTRIBUTION | Weights CC BY 4.0, code MIT; not derived from the NPL-1.2 model (its model card). **Open:** the card says some training audio had no licence tag (including EveryAyah-derived recitations). The model is not in the repository (`npm run recite:fetch`, checksum-pinned) | Credit shown in the app; notices ship in `voice/models/`. Build with `AYAHFLOW_RECITE=0` for anything distributed until the owner decides on the open point |

## What the candidate requests over the network

`cdn.islamic.network` (recitation, after consent) and nothing else for audio. No request goes to `everyayah.com`,
`cdn.mp3quran.net` or `cdn.aladhan.com`; tests in `tests/quran-reciters.test.mjs` and `tests/distribution.test.mjs` hold
this.

## Open actions (owner)

1. Decide whether to write to Meor Ridzuan (me_quran), EveryAyah, MP3Quran and Islamic Network / AlAdhan; keep the replies with this file.
2. Listen to the five bundled athan recordings (complete, correct wording, which is the Fajr version).
3. Before any monetisation: re-open the Islamic Network row, the Pickthall source and the NPL-1.2 model.
