# Release gates — do not mark complete without evidence

## CURRENT STATUS (2026-11-13) — read this first; everything below it is history

**Not ready for the stores.** The candidate compiles, archives and passes its tests and a simulator smoke test. It has
not been signed for distribution on either platform, has never run on Android, and has had no assistive-technology check.

| | |
| --- | --- |
| Candidate code commit | `9a259bd` on `feature/mushaf-reader-accuracy` (version 1.0, build 1 on both platforms) |
| Documentation commit | the commit that adds this summary (documents and evidence only; no shipped code after `9a259bd`) |
| Tests | `npm run typecheck` clean; `npm test` 386/386; `npm run build` succeeds — all at `9a259bd` |
| On the owner's iPhone | `9a259bd`, development-signed Debug build, installed in place 2026-11-13 on the owner's approval (backup `iphone-backup-20261113-172238` verified first; saved-state file byte-identical after install, schema v30). Reinstalled 2026-11-16 and again 2026-11-23 (same sources each time; the free team's development profile lasts 7 days, current one expires 2026-11-30; backups `iphone-backup-20261116-224855` and `iphone-backup-20261123-054448` verified first; saved state byte-identical after each install). Not yet tested on the phone. Before that: `831093d` |
| After the candidate | Tasbih redesign (2026-11-24, owner request; schema v31): checked in the browser only (320×568 and 402×874, English and Arabic, large text, muted audio run). Simulator (iPhone 17 Pro): the stage opens and one tap counts, nothing more. Not on an Android device. The evidence for `9a259bd` does not cover it; a new candidate is needed `99213b2` installed in place on the owner's iPhone 2026-11-24 on the owner's approval: backup `iphone-backup-20261124-193050` verified first, state file byte-identical after install, v30 to v31 on first launch with only the bead preferences and the rolling reminder log changed; profiles valid to 2026-12-02 00:30 UTC. The owner has not yet reported any test on it. It replaces `9a259bd` on that phone, which cannot open a v31 save. Later on 2026-11-24, at the owner's request, the stage takes the app's paper colours (cream in light, deep green in dark) in place of black: simulator in both modes; not yet on the iPhone. |
| Recitation check (Tilawa) | Added 2026-11-24 at the owner's request, for the owner's own phone; experimental, off a release with `AYAHFLOW_RECITE=0` (rights: `RIGHTS-INVENTORY.md`). 380/380 tests. Chromium: skipped ayah found, clean reading not flagged, microphone track ended on Stop, on leaving and while loading, nothing stored, no outside request. iOS 18.6 simulator, real app with a recorded test voice: 8/8 correct, loaded in 1.6 s. **OPEN, BLOCKS DISTRIBUTION: iOS 26.2 simulator: the web process crashes (blank screen) when the check loads, in JavaScriptCore string code; cause not found.** Real microphone in the app, Android, VoiceOver: not tested. `db6ca81` installed in place on the owner's iPhone (iOS 27.2.1) 2026-11-24 on the owner's request: backup `iphone-backup-20261124-221909` verified, state identical after install and first launch apart from the reminder log (v31); profiles still valid to 2026-12-02 00:30 UTC. Owner ran it there (23:…–111, 2026-11-24): it loaded and finished without a crash, but no highlighting was seen and it reported nothing flagged; whether it heard anything is unknown, because that build could not tell. Follow-up build: gold current word, scrolling, a microphone meter, an honest result when nothing was followed, capture routed to the audio output, no text redraws while listening (`28de4c4`): installed in place on the owner's iPhone 2026-11-24 on the owner's approval, backup `iphone-backup-20261124-225909` verified, state identical after install and after first launch apart from the reminder log; the check not yet re-run there |
| Pushed / merged / uploaded | Nothing |

### Build artifacts from `9a259bd` (what each one is, and is not)

| Artifact | Kind | Proves | Does not prove |
| --- | --- | --- | --- |
| iOS simulator app (Debug) | development build, simulator only | the smoke test below | anything about a device or the stores |
| iOS `AyahFlow.xcarchive` (Release, 34 MB app, executable SHA-256 `43e180230f0207fd…`) | **development-signed archive** ("Apple Development", `get-task-allow` on) | Release compilation, packaging, widget, resources, entitlements, privacy manifests, permission strings; `codesign --verify --deep --strict` | distribution signing, export validation, App Store acceptance. **Not a distribution-validated artifact** |
| Android `app-debug.apk` (37,396,184 bytes, SHA-256 `ac592dd156e07335…`) | debug-signed APK, installable for testing | it builds | that it runs: never installed anywhere |
| Android `app-release-unsigned.apk` (35,684,178 bytes, SHA-256 `bdf34a7169c3bc4a…`) | **unsigned** release APK | the release variant builds, with the candidate's assets | **cannot be installed or uploaded**; no signed release APK or `.aab` exists |

There is no IPA, no signed Android release, and no artifact validated by App Store Connect or Google Play.

### Verified on this candidate

| Area | Result | Platform | Evidence |
| --- | --- | --- | --- |
| Cold launch on the tasbih: no wrong geometry before settling | PASS | iOS simulator (iPhone 17 Pro, iOS 26.2) | `evidence/release-2026-11-13/smoke-9a259bd.txt`, `cold-launch-9a259bd-frames-10fps.jpg` |
| Back from Home, Adhkar, Prayers; Done returns to the origin | PASS | iOS simulator | `smoke-9a259bd.txt` |
| Tasbih 32 → 33 → 34; 99 → tahlil → Completed; no count past the end; reset asks first | PASS | iOS simulator | `smoke-9a259bd.txt`, `tasbih-99-vs-100-completed.jpg` |
| Hifz setup and counts kept across a force-quit | PASS | iOS simulator | `smoke-9a259bd.txt` |
| Reading from the bundle with no network request | PASS (no external request made); airplane mode itself NOT TESTED | iOS simulator | `smoke-9a259bd.txt` |
| The eight deep links the widget sends | PASS | iOS simulator | `smoke-9a259bd.txt` |
| Widget pages switching on the Home Screen | NOT RE-RUN (passed 2026-11-09; widget code byte-identical since) | — | round 2026-11-09 below |
| Microphone: not requested before a tap; stops when the app is backgrounded | PASS | iOS simulator | `smoke-9a259bd.txt` |
| Microphone permission denial | NOT TESTED (the simulator grants it regardless) | — | phone test sheet E1 |
| Interface text follows the system text size, live; reader keeps its own sizing | PASS (visual, simulator) | iOS simulator | `docs/ACCESSIBILITY.md` and the `text-size-*` images |
| VoiceOver, TalkBack, large text on Android | NOT TESTED | — | `docs/ACCESSIBILITY.md` |
| Everything on Android at runtime | BLOCKED | — | no device; emulator image incomplete |
| Driving, leaving/entering home, bedtime, haptics, compass, battery, Fajr alarm, athan at a prayer time | PENDING on hardware | — | `docs/IPHONE-TEST-SHEET.md` section F |

### Content status (all scholarly review still pending; no approval is claimed)

- **Entering home shows the du'a of Abu Dawud 5096, graded da'if by every grader in the dataset. It is enabled.** The
  owner chose this on 2026-11-02 (commit `1108143`); it is the one entry marked `weak`, its card shows the grade and its
  reminder's source line ends "· Da'if" (`adhkar-entering-home-abudawud-5096-shown-with-daif.jpg`). Older lines in this
  file and in `CONTENT-PROVENANCE.md` that said the wording was excluded were true before that date and are now
  annotated. It is not a policy violation in the code (the tests allow exactly this marked exception), but it is a
  decision the reviewer is asked to confirm or reverse. A reversible way back, **if** the owner or reviewer wants it:
  revert `1108143`'s data change so entering home again shows the Sahih Muslim guidance without a fixed wording; no
  saved data depends on it.
- Guided tasbih variants: wording and count rest on different narrations and are listed separately in
  `REVIEW-PACKET.md` (regenerated from the candidate). One cited second chain (`muslim:1350`) has no in-book reference
  in the dataset; it is now named without a link (`9a259bd`).
- Tajweed lessons: four drafts, labelled. Adhkar: awaiting scholarly review, labelled. Athan recordings: not yet
  listened to by a person.
- Rights: `RIGHTS-INVENTORY.md`; artwork: `ARTWORK-PROVENANCE.md`. Withheld items stay withheld.

### Known defects in the candidate

| # | Defect | Blocks beta? |
| --- | --- | --- |
| A1–A5 | Text-size limits and reader gaps listed in `docs/ACCESSIBILITY.md` | No for a closed beta; A4 matters for a public release |
| C1 | The ten artwork source PNGs are not archived with the project (only the optimized files are) | No |
| C2 | Milestone haptics have no distinct pattern; tasbih history has no screen (both partial features, not regressions) | No |

### Blockers and the owner's next actions

| Blocker | Blocks | Owner action |
| --- | --- | --- |
| No Apple Distribution identity on this Mac | TestFlight | Distribute the archive from Xcode Organizer, or add the certificate |
| No Android upload key | Play | Create it once (`docs/RELEASE-SIGNING.md`) |
| No Android device; emulator image incomplete | every Android runtime check | Approve one download: `system-images;android-36.1;google_apis_playstore;arm64-v8a` revision 4, **1.96 GB** from dl.google.com (it matches the existing `Medium_Phone_API_36.1` emulator), or connect a phone |
| Candidate not on the iPhone | all real-device checks | Approve the backup-first in-place install of `9a259bd` (`docs/IPHONE-TEST-SHEET.md`) |
| No assistive-technology check | a public release | VoiceOver pass on the phone (test sheet D4) |
| Religious content unreviewed | a public release without labels | Give `docs/REVIEW-PACKET.md` to a qualified reviewer |
| Rights holders not asked | re-enabling the withheld font, reciters and athan library | Decide whether to write to them |

---

# HISTORICAL ROUNDS (kept as written; superseded where the summary above differs)

Each tick names its evidence. Browser and unit tests do not stand in for native, simulator or device results, and
nothing here is a store, privacy or accuracy certification. (This file began on 2026-10-25, branch `feature/mushaf-design-locate`.)

## Round 2026-11-13 (historical): finishing the candidate (`feature/mushaf-reader-accuracy`)

Candidate code commit **at the time**: `98bc14d` (superseded by `9a259bd`, see the current status). Platforms: iPhone 17 Pro simulator, iOS 26.2, Xcode 27.0 (Debug builds for the checks,
Release for the archive); Android builds on this Mac with JDK 21. Nothing was pushed, merged, uploaded or installed on a
phone. Evidence: `evidence/release-2026-11-13/`. "Blocks beta" means the proposed TestFlight / Play internal-testing beta.

| Check | Result | Build / platform | Evidence | Blocks beta? | Next action |
| --- | --- | --- | --- | --- | --- |
| `npm run typecheck`, `npm test`, `npm run build` | PASS | `98bc14d` | 385/385; web build written | No | None |
| Back: Home → Tasbih → Back = Home | PASS | `cdabaf7`, iOS simulator (native app) | scripted taps in the app's web view on fixture data; Prayers had been left on Times & athan | No | None |
| Back: Adhkar → Tasbih → Back = Adhkar | PASS | same | same run | No | None |
| Back: Prayers/Today → Tasbih → Back = Prayers/Today, after opening Qibla first | PASS | same | same run | No | None |
| Back: cold-start deep link `ayahflow://tasbih/fajr`, then Back | PASS | same | lands on Home: `back-cold-deeplink-then-back.jpg` (the iOS "Open in AyahFlow?" prompt was accepted by a real tap) | No | None |
| Back: four round trips, and two levels deep | PASS | same | ends on Adhkar, no Back button on a tab screen, no loop | No | None |
| Back: system Back (history) stays in step with the in-app Back | PASS (iOS web view history) / NOT TESTED (Android hardware Back) | same | `history.back()` from Tasbih returns to the origin; the next in-app Back is still right | No | Android: needs a device |
| Back: closing a modal stays on the screen | PASS | same | reset confirmation: Cancel and the cancel event both close it, stay on Tasbih, count kept | No | None |
| Tasbih completion: check, "Completed", total, final dhikr, Done; 99 of the tahlil variant is not complete | PASS | `98bc14d`, iOS simulator | `tasbih-99-vs-100-completed.jpg`; unit tests for every variant | No | Owner: look at it on the phone |
| Tasbih reset of a completed session asks first | PASS | `cdabaf7`, iOS simulator | modal run above; unit test | No | None |
| Tasbih materials (amber, crystal, ebony) | PASS (visual, simulator) | `98bc14d` | `tasbih-materials-before-above-after-below.jpg` | No | Owner: approve the look |
| Interface text follows the system text size | PASS | `c816b2c`+, iOS simulator | body size read in the web view: 17 px default, 23 px largest standard, 53 px largest accessibility; `text-size-largest-home-prayers-settings-en-ar.jpg`, `text-size-ax-tasbih-dialog-hifz.jpg` | No | Physical iPhone check |
| Text size changes while the app is open | PASS | same | four settings in a row without relaunch: `text-size-live-change-tasbih.jpg` | No | None |
| Large text: Home, Settings, Hifz, Prayers, dialog, tab bar, Tasbih; Arabic RTL | PASS (simulator) | same | same images; headings wrap, prayer chips go to rows of three | No | None |
| Large text: Quran reader keeps its own sizing; Easy layout has seven sizes to 1.8× | PASS (unit) / NOT TESTED (visual at large sizes) | `98bc14d` | `tests/text-size.test.mjs`; the page layout's settings point to Easy | No | Look at the reader at an accessibility size |
| Large text on Android | NOT TESTED | — | Android's web view applies the system font scale itself; never run | No for iOS; yes for a Play beta | Needs a device or emulator |
| Keyboard focus, Reduced Motion, contrast unchanged | PASS (unit, browser) | `98bc14d` | focus ring on keyboard use only (browser check, round of 831093d); no colour changed | No | None |
| VoiceOver | NOT TESTED | — | not available on the simulator here | Yes for a public release; owner's call for a closed beta | Owner: a VoiceOver pass on the iPhone |
| TalkBack | NOT TESTED | — | no Android device or emulator | Yes for a Play beta | Needs a device |
| Android debug and release builds | PASS (compile) | `98bc14d` | `assembleDebug` 37.4 MB; `assembleRelease` 35.7 MB **unsigned** | — | — |
| Android release signing | BLOCKED | — | configuration reads local secrets (`docs/RELEASE-SIGNING.md`); no upload key exists | Yes for Play | Owner: create the upload key |
| Android release optimisation (R8) | NOT DONE, by decision | — | small expected gain, real risk; needs a device run (`docs/RELEASE-SIGNING.md`) | No | Evaluate with a device |
| Android runtime: launch, Hifz resume, navigation, widget links, reminders, audio, permission denial, saved data | BLOCKED | — | `adb devices` empty; both AVD images lack `system.img` | Yes for Play | Owner: approve the system-image download, or connect a phone |
| Android widgets | present, NOT RUN | `98bc14d` | five providers in the merged manifest; not rebuilt | Yes for Play | Device run |
| iOS Release compilation and archive | PASS | `98bc14d`, Release, generic iOS device | `ARCHIVE SUCCEEDED`; `codesign --verify --deep --strict` OK; app 34 MB; dSYMs for app, widget, Capacitor |  No | None |
| iOS archive contents: widget extension, resources | PASS | same | `AyahFlowWidget.appex` (WidgetKit, font, `AyahMoments.json`, asset catalog, App Intents metadata); two OFL fonts and licence; no me_quran; no voice model; no URL to EveryAyah or MP3Quran | No | None |
| iOS entitlements | PASS | same | app and widget: shared keychain group only; no push, no critical alerts | No | None |
| iOS privacy manifests | PASS, **defect fixed** | same | the widget read UserDefaults without a manifest; it now ships one (CA92.1). App: UserDefaults CA92.1, file timestamps C617.1, no tracking, nothing collected | No | None |
| iOS permission strings | PASS (present) | same | AlarmKit, location when-in-use and always, microphone, motion; background mode `location` | No | App Review will ask why location runs in the background: the place-reminder explanation is in the string |
| iOS signing validation for distribution | BLOCKED | — | the archive is signed "Apple Development" (`get-task-allow` true); the keychain has no distribution identity | Yes for TestFlight | Owner: distribute from Xcode Organizer, or add an Apple Distribution certificate |
| iOS export validation / upload | NOT RUN | — | depends on the row above; nothing uploaded | Yes for TestFlight | After signing |
| iOS installation of this candidate | INSTALLED, NOT TESTED | `9a259bd` | 2026-11-13: `devicectl device install app` over `831093d` reported "App installed"; saved state unchanged; launch refused because the phone was locked | No | Owner: run `IPHONE-TEST-SHEET.md` |
| Rights: fonts, recitation, athan, text | DOCUMENTED; unclear items WITHHELD | `8a81776` | `docs/RIGHTS-INVENTORY.md`; provider pages read 2026-11-13; fallbacks: `rights-fallback-reciter-and-fonts.jpg` | No | Owner: decide whether to ask the four rights holders |
| Old backups with a withheld font or reciter | PASS (unit) | `8a81776` | load unchanged; shown / played with the default | No | None |
| Bundled athan recordings listened to by a person | NOT DONE | — | `content/athan/sources.json`: awaiting listening check | Owner's call | Owner: listen to the five |
| Tajweed drafts and adhkar review | PENDING, labelled | `98bc14d` | labels unchanged; `docs/REVIEW-PACKET.md` ready for a reviewer | Not for a labelled beta | Commission the review |
| Voice following | NOT IN THE BUILD | `98bc14d` | NPL-1.2 model absent from repository and archive | No | Legal review before shipping it |
| Monetisation | NONE | `98bc14d` | no ads, purchases or subscriptions in the code | — | — |

Commits of this round: `cdabaf7` Back, `537c4ea` tasbih completion, `c816b2c` text size, `c18cfaf` Android signing
configuration, `8a81776` rights, `4d7e2f9` widget privacy manifest, `1b54515` documents, `98bc14d` materials.

Remaining real-device checks: the cold start and Back on the iPhone; text size on the iPhone; VoiceOver; microphone
lifecycle, sharing, reminders and the widget after this build; everything Android.

## Historical · Round 2026-11-09: the approved illustrated backgrounds

Asset report, screenshots and the contrast measurement: `evidence/art-backgrounds-2026-11-09/` (README there).

| Check | Result | Evidence |
| --- | --- | --- |
| `npm run typecheck`, `npm test` | PASS | 345/345; new `tests/art-backgrounds.test.mjs` (files, mapping, packaging, fallbacks, contrast report) |
| iOS simulator build, full App scheme | PASS | BUILD SUCCEEDED. The Capacitor 8.5.2 binary frameworks had been purged from the scratch build folder; re-downloaded with the owner's approval (2 zips, 8,454,112 bytes, SHA-256 matching the pinned checksums) |
| Android `assembleDebug` (offline) | PASS | APK holds exactly the 10 WebP files (`assets/public/art`, 369,288 bytes) |
| Widget, next prayer's scene (Fajr, Dhuhr, Asr, Maghrib, Isha; tomorrow's Fajr after Isha) | PASS (simulator) | `after-widget-1-fajr.jpg` … `5-isha.jpg`; to reach each prayer now, a temporary, uncommitted build moved the widget clock forward |
| Widget pages: five tabs and their App Intents | PASS (simulator) | each tab tapped on the Home Screen; Dhikr, Moments and Quran with their scenes; the app did not open |
| Widget light, dark, tinted | PASS (simulator) | `after-widget-6-fajr-dark.jpg`, `7-fajr-tinted-fallback.jpg` (no picture, plain arch); clear look not available on the simulator, same code path as tinted |
| App hero surfaces: Home band, next-prayer card, Adhkar, Memorise, daily du'a, daily moments | PASS (simulator + Chromium) | `after-sim-app-home-dark.jpg`, `after-sim-app-adhkar-dark.jpg`, `after-app-*.jpg` |
| Arabic right to left, landscape, tablet | PASS (Chromium) | scenes cropped to their other side in Arabic, never mirrored |
| Text contrast over the pictures | PASS (measured) | `scripts/art-contrast.swift` → `contrast.json`: 45 surfaces, 99th percentile ≥ 4.5:1 everywhere |
| Size | measured | iOS images +1,132,496 bytes (app 369,288 + widget catalog 763,208); Android +369,288; nothing unused or duplicated within a target |
| Arabic right to left in the widget, VoiceOver, Increase Contrast fallback on a device | NOT TESTED | pictures are `accessibilityHidden`; Increase Contrast is handled in code (unit-checked), not seen on screen |
| Physical iPhone / Android device | NOT RUN | the new build was not installed on the owner's phone |

## Historical · Round 2026-11-08 (3): app-wide emerald identity

| Check | Result | Evidence |
| --- | --- | --- |
| `npm run typecheck`, `npm test` (337), iOS simulator build | PASS | new `tests/emerald-theme.test.mjs`: tokens, paper scope, ornaments as vectors, contrast ≥ 4.5:1 for every text token on every surface |
| Home matches the approved mockup (simulator, real data) | PASS | `evidence/app-theme-2026-11-08/after-home-light.jpg` (before: `before-home-dark.jpg`) |
| Adhkar, Quran, Prayers, Memorise, Progress, Settings, Reminders, reader | PASS (simulator + Chromium 402 px) | same folder; the Mushaf page and its reading themes are unchanged |
| Light and dark appearances | PASS | both emerald; cream cards in light, deep-green cards in dark |
| Arabic right to left | PASS (Chromium) | layout mirrored; mosque ornaments move to the start side |
| Landscape (874×402) and tablet (768×1024) | PASS (Chromium) | centred column, 600 px from 700 px wide |
| Contrast | PASS (computed) | two cream tokens darkened (soft, gold) and one dark token lightened after measuring |
| VoiceOver / Dynamic Type | NOT TESTED / FAIL (known gap, unchanged) | no markup semantics changed except decorative classes |
| Android WebView | NOT RUN | no device (see round 2) |

## Historical · Round 2026-11-08 (2): steps removed, smart adhkar, widget redesign (`feature/mushaf-reader-accuracy`)

Same legend as below. Simulator = iPhone 16 Pro, iOS 18.6, Debug build of `f8e0d92` or later. Commits: `120ff12`
(steps, schema v29), `1e562a7` (widget), `f8e0d92` (reminders), `beaa477` (Android colours).

| Check | Result | Evidence |
| --- | --- | --- |
| `npm run typecheck`, `npm test`, `npm run build` | PASS | 333/333; new `steps-removed`, `widget-design`, `smart-moments` test files |
| iOS simulator build and device build (development-signed, team KFHK4QSUC6) | PASS | BUILD SUCCEEDED; profile includes the owner's iPhone |
| Android `assembleDebug` | PASS | `JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./gradlew --offline assembleDebug`: BUILD SUCCESSFUL, `app-debug.apk` 37 MB; merged manifest: no fitness permission, "AyahFlow · Daily moments" widget. **Correction:** the round below reported JDK 21 missing; Homebrew's `openjdk@21` was installed, only `/Library/Java` had been checked |
| Android on an emulator or phone | BLOCKED | no device attached; both AVD images still lack `system.img` (repair is a download needing owner approval) |
| Steps removed (screen, Home card, settings, widgets, pedometer, StepLog) | PASS | unit tests; simulator Home and widget; APK manifest |
| Migration v28 → v29 (unit) | PASS | every other field kept; backups with any step settings (including malformed) import |
| Migration v28 → v29 (simulator, existing data) | PASS | dry run on the pre-update snapshot changes only `version`, `health`; after the first real save the store is v29 without `health` |
| Migration on the owner's data | PASS (dry run, install) / NOT TESTED (first launch) | backup `~/AyahFlow-iPhone-backups/iphone-backup-20261108-215238` (50 files, SHA-256 verified, second copy of the save byte-identical); dry run v28 → v29 changes only `version`, `health` (steps were on, goal 5,000); in-place install; save identical to the backup afterwards. The app could not be launched remotely (phone locked), so the v29 write happens at the owner's next use |
| Widget: five pages switch in place (Prayer, Upcoming, Dhikr, Moments, Quran) | PASS (simulator) | each tab tapped on the Home Screen; the app did not open |
| Widget: saved page kept across reinstall; old Steps selection → Moments | PASS (simulator) / unit | the chosen page was kept across the reinstalls of this session; raw value 2 is now `moments` |
| Widget: after Isha shows tomorrow's times, Fajr highlighted, "Tomorrow" | PASS (simulator) | `evidence/widget-2026-11-08/after-1-prayer.jpg` at 21:3x |
| Widget near midnight, at other times of day, across a reboot | NOT TESTED | timeline logic unchanged apart from the shown day; simulator clock not moved |
| Widget: light, dark, tinted | PASS (simulator) | `after-prayer-dark.jpg`, `after-prayer-tinted.jpg` (fills become outlines) |
| Widget: Arabic right to left | PASS (simulator), **defect fixed** | tabs did not respond in a right-to-left environment; row now laid out left to right with the order reversed. Letter spacing removed from Arabic; times in the app locale |
| Widget: real counts | PASS (simulator) | 3 istighfar taps in the app → widget 3 / 100 |
| Widget: Moments links | PASS (simulator) | "Leaving home" opened that adhkar with its source and "I recited it" |
| Language change updates widget and reminder texts | PASS (simulator), **defect fixed** | they kept the old language until the next launch |
| Test notification is a preview only | PASS (simulator), **defect fixed** | "Test · Leaving home" shown; afterwards no native log, history or detection |
| One riding reminder per journey | PASS (unit) / NOT TESTED (real trip) | 2-hour drive reported every 4 min → 1 reminder; Swift/Java mirror compiled |
| Leaving / entering home on a real crossing | NOT TESTED | needs the owner on the iPhone with Location Always |
| Bedtime by the clock across a time-zone change | PASS (unit) / NOT TESTED (device) | calendar trigger (`on`) for sleep only |
| Status per automatic reminder | PASS (unit, simulator) | Reminders › Your automatic adhkar |
| VoiceOver on the widget and the new screens | NOT TESTED | labels set on every tab and row (static) |
| Physical iPhone UI of this round | NOT TESTED | installed and data verified; the phone could not be driven |

## Historical · Beta round 2026-11-08 (`feature/mushaf-reader-accuracy`, phases 3–9)

PASS = run and passed, with the evidence named; FAIL = run and failed; BLOCKED = could not be run here (reason given);
NOT TESTED = not attempted in this round. Simulator = iPhone 16 Pro, iOS 18.6, Debug build of the commit under test.

| Check | Result | Evidence |
| --- | --- | --- |
| `npm run typecheck` | PASS | strict TS, app and voice worker |
| `npm test` | PASS | 314/314 (`tests/*.test.mjs`) |
| `npm run build`, `native:prepare`, `cap sync ios`, iOS simulator and device builds | PASS | BUILD SUCCEEDED; `codesign --verify --deep --strict` OK |
| Quran corpus and checksums | PASS | `quran-uthmani.xml` c5052534…81244, `quran-data.xml` 8867c1d8…c5c7a; `content/` and fonts unchanged vs `4fc670e` and `origin/main`; all 604 pages equal the corpus |
| Migration v27 → v28 (unit) | PASS | `tests/daily.test.mjs`: every v27 field kept; bad sessions and days off rejected, not reset |
| Migration v27 → v28 (simulator, existing data) | PASS | after the first save only `version`, `hifz`, `daysOff` differ from the pre-update snapshot |
| Migration v27 → v28 (owner's iPhone, real data) | PASS | backup copied and SHA-256-verified first; dry run on that data; after the in-place install the save is v28 with cards, attempts, bookmarks, khatm, places, reminder, counts, adhkar log and 191 Salah records identical; downloaded athan files byte-identical. `detections` changed by one new wake event (a rolling 50-entry log) |
| Daily plan: reading, memorisation, due reviews, difficult ayahs, today's records | PASS | unit tests; Chromium 320/375 px en + ar RTL; simulator |
| Memorisation saved and resumed after force-quit | PASS | simulator: `simctl terminate` → relaunch shows "Continue memorising" at the saved ayah; browser reload resumes at ayah 2 of 3 |
| Hifz answers are self-assessed recall, idempotent; revealing words saves nothing | PASS | unit tests; browser: one attempt `hifz:<session>:88`, evidence `self-assessed` |
| Practice reminder on weekdays (days off) | PASS (simulator) | Saturday off → weekday schedule; fired 19:29 Sunday with "A few minutes with the Quran today." Skipping on the day off itself: unit test only |
| Notification permission only after a tap | PASS (simulator) | prompt appeared on "Set reminder" |
| Microphone: no request before a tap; backgrounding stops recording and keeps the clip | PASS (simulator) | record → Home button → back: idle mic, "Your recording" listed |
| Deep links (`ayahflow://counter/…`, `/ayah/…`, `/home`) on iOS | PASS (simulator) | each opened the right screen |
| Android widget links (`/prayer`, `/ayah`, `/counter`, `/steps`, `/home`) | FIXED, NOT RUN | the manifest filter accepted only `/moment`; widened (static evidence, regression test) |
| Unreadable save can be copied out before reset | PASS (browser) | version-99 save: exported file identical, store untouched |
| Privacy policy and permission strings match the beta | PASS | voice following described as not included; OS backups disclosed; mic string updated; tests in `privacy.test.mjs` |
| Dependency audit | PASS (runtime) / NOTE (dev) | `npm audit --omit=dev`: 0. Dev tooling (Capacitor CLI → xcode → uuid; glob/minimatch/rimraf): 6 moderate, not shipped; `npm audit fix` left for a separate change |
| Secrets in the repository | PASS | pattern scan of tracked files: none |
| App icon | PASS | 1024 px, no alpha; Android mipmaps incl. adaptive |
| Android build, emulator or phone | BLOCKED | Gradle needs JDK 21 (JDK 17 installed); both AVD images lack `system.img`; emulator lacks a Qt library. Downloads need owner approval |
| VoiceOver / TalkBack | NOT TESTED | Accessibility Inspector access was declined earlier; no device session |
| iOS Dynamic Type for interface text | FAIL (known gap) | UI sizes are fixed px; documented in `BETA-PLAN.md` |
| Widgets after this update (iOS, Android) | NOT TESTED | |
| Offline (airplane mode) on a device | NOT TESTED | static: no network call except opt-in recitation audio and athan downloads |
| Physical-iPhone UI checks of this round's features | NOT TESTED | installed and data verified; UI not driven (devicectl cannot tap) |
| 6.9" App Store screenshots | BLOCKED | simulator-panel access not granted for the Pro Max simulator; 6.3" set in `evidence/beta-2026-11-08/` |

## 1. Automated tests (done)

- [x] `npm run typecheck` (strict TypeScript, app and voice worker) passes.
- [x] `npm test`: 130 Node tests in 8 files pass (engine, adhkar, worship, release, dst-athan, before-prayer, places, athan-home). They
  cover, among others: the corpus checksum and verbatim text, migrations up to schema v15 without reset, idempotent writes, prayer times for
  every method across both 2026 US DST changes, time-zone changes, Hanafi Asr, the prayer day around midnight,
  high-latitude Isha after midnight and at or after the next Fajr, unique athan ids for a year at 51–60°N, the Ayah of
  the Moment changing every 30 elapsed minutes across America/New_York 2026-03-08 and 2026-11-01 (and half-hour /
  45-minute zones), the widget's bundled verse pool matching the app's, and tracking that never changes by itself;
  the reminder before prayer (exactly N minutes before each chosen prayer, never sunrise, both 2026 New York DST changes,
  Oslo Isha after midnight, ids 18–22 × 10⁶ clear of every other kind, re-planning without duplicates, the 64-notification
  budget with athans first, the requested EN/FR/AR wording), the saved-place cards (one button per area, invalid areas ignored)
  and the athan at Home only (off after migration; needs athan sound, the switch and a saved Home; same alerts and times;
  the iOS swap plays the athan only when Home is known to be inside).
- [x] The Swift `MomentClock` (widget) and `slotOf` (app) give identical slots for 15,450 sampled instants in five time
  zones around their DST changes (compiled on the Mac with `swiftc`, compared line by line; a one-off check, not in `npm test`).
- [x] Original v0.1 delivery: 11 browser checks of the single-file app (evidence/browser-tests.json); not re-run since.
- [x] Questionnaire evidence, self-checks and lesson understanding remain separate; no AI pronunciation score is shown.

## 2. Native builds (done for iOS only)

- [x] Dependencies installed from `package-lock.json`; `npm run native:sync` copies the web build into the iOS project.
- [x] iOS Debug build for a physical iPhone (Xcode 27.0, `xcodebuild … -configuration Debug -destination id=<iPhone>`):
  BUILD SUCCEEDED for the app and the AyahFlowWidget extension at commit 170a765.
- [x] Signing: app and widget are signed by team KFHK4QSUC6 (development, `get-task-allow`); `codesign --verify --deep --strict`
  passes; both carry the keychain group `KFHK4QSUC6.com.buildwithabdallah.ayahflow.shared`, and both Info.plists resolve
  `AyahFlowSharedKeychain` to that group. `AyahMoments.json` in the built widget is byte-identical to the repository's.
- [ ] Android development build in this QA round (not built; an older `android/app/build` output exists but was not checked).
- [ ] Release (not Debug) configuration and distribution signing.
- [ ] Dependency audit (`npm audit`) reviewed before distribution.

## 3. Simulator tests

- [x] iPhone 16e simulator: the app launches and the Home screen renders (read-only `simctl` screenshot, previous QA round).
- [ ] Widgets on the simulator: not tested (adding widgets needs interaction that was not available).

## 4. Real iPhone tests (iPhone 16 Pro, development build)

- [x] In-place update installed with `devicectl device install app` and launched (`devicectl device process launch`),
  built from the clean tracked tree at 170a765 (the device reports only version 1.0 (1), not a commit).
- [x] Saved data survives the update: schema 13, the chosen calculation method unchanged, athan on, Home saved,
  salah records, dhikr counts and XP present (read from the app's own data container, local copy then deleted).
- [x] Lock Screen rectangular Du'a widget showed only the reference before c40ea6f (user screenshot). The fix is
  measured on the Mac (48/58 du'as and 390/517 moment ayahs fit whole); **not yet confirmed on the phone**.
- [x] User-reported pass, 2026-10-25, build 170a765 (reported in chat; no screenshots, so not screenshot-verified):
  - Prayer widget: the requested check covered small/medium/large and Lock Screen, light and dark, next prayer,
    countdown, Hijri and Gregorian dates, and the Arabic text.
  - Prayer confirmation: the widget checkmark appears after marking a prayer in the app.
  - Ayah of the Moment rotation: the widget changed between half hours (the over-a-day check is still open, see section 5).
  - Dhikr persistence: counts kept after force-quit and relaunch.
  - Athan notification: fired as expected.
- [x] Build with the reminder before prayer and the places fix (Debug, iPhone 16 Pro, 2026-10-25 ~19:56): BUILD
  SUCCEEDED for app and widget, `codesign --verify --deep --strict` passes, installed in place with `devicectl` and
  launched. Data container after the update: schema 14, `athan.before` = off / 15 min (not switched on), method
  NorthAmerica, athan on with the same reciters, Home at 150 m, 4 salah records, 9 count days (712 in total), XP 54 and
  the reading position (18:10) unchanged. `Library/Sounds/ayahflow-prayer-chime.caf` (190 KB) installed beside the athan
  sounds. Console after launch: no reminder-sync error, 35 notifications pending (of 64).
- [x] iOS Simulator build (iPhone 16 Pro, iOS 18.6) of the same tree: BUILD SUCCEEDED. Not launched (simulator panel access
  was not granted), so the settings were checked in the browser instead: Places cards and the Prayers → Times & Athan
  section at 320/360/390/430 pt in EN/FR/AR, no overlap or horizontal scroll.
- [ ] The rest of section 5.

## 5. Not yet done (needs a person with the phone, or later work)

Widgets (iPhone, after 170a765):
- [ ] Before Fajr the widget shows the previous day's prayers and checkmarks (not part of the user-reported check).
- [ ] Ayah of the Moment widget keeps changing for more than a day without opening the app. Pending: the build was
  installed on 2026-10-25 around 17:20, so check on 2026-10-26 after 17:20 at the earliest (the extension computes the
  rotation; WidgetKit decides when it redraws, so a change can come a little after the half hour).
- [ ] A widget write failure is shown on the Prayers page (simulate only if a safe way exists; otherwise review Console logs,
  subsystem `com.buildwithabdallah.ayahflow`, category `widget`).

- [x] Build with "Soft beep away from Home" (Debug, iPhone 16 Pro, 2026-10-26): BUILD SUCCEEDED, `codesign --verify
  --deep` passes, installed in place with `devicectl`. Launch was refused because the phone was locked, so the v15
  migration on the device and the console were not checked yet.

Quran reader redesign (build of 2026-10-27; schema v17 adds reading theme and reader size, off-by-default changes none):
- [x] Browser (402×874, 375×667, 320×568): pages 1, 3, 50, 106, 153, 442, 604 and every 6th page fit with no scroll
  or overflow (text 18.7–22.9 px at 402×874); verse sheet, settings, go-to, reading styles, Easy reading, Night/Classic,
  Arabic RTL checked with real renders.
- [ ] iPhone: swipe and arrows turn pages; one tap hides and shows the bars; the place is restored after relaunch.
- [ ] VoiceOver: bar buttons, each ayah (reference, highlight/note), sheet actions. iOS Larger Text does not resize the
  web view; the reader has its own size control (Easy reading / verse by verse).
- [ ] Printed fifteen-line pages: needs a publisher decision (Quran Foundation account and terms, or a licensed layout);
  see docs/CONTENT-PROVENANCE.md.

Mushaf page accuracy and spacing (branch `feature/mushaf-reader-accuracy`, 2026-11-08; no schema change):
- [x] `tests/quran-pages.test.mjs`: every verse of all 604 pages, read back from the page markup, is the Tanzil string
  exactly (no normalisation), in page order, once; same code points and counts as the corpus; medallion numbers;
  headings and basmala only where a surah starts (none for 1 and 9); Juz' and Hizb from each page's first verse;
  pages 1, 2, 162 (7:88–95, Juz' 9, Hizb 17) and 604.
- [x] Browser (Chromium), all 604 pages at 320×568, 375×667, 375×812, 390×844, 430×932 and 844×390: no sideways
  scroll, no text outside the page, nothing under the running header or the page number. Widest word gap at 375×812:
  median 0.80 → 0.67 em, pages over 1 em 92 → 4. Pages that scroll at the 16 px minimum: 377 at 320×568, 1 at
  375×667, 12 at 844×390, none at 375×812 and wider.
- [x] Fixed: page 162 drew 7:92 with wrong glyphs after a line break (Chromium, default font).
- [x] The 7:92 glyph fault is Chromium-only. A test page narrowed page 162 until يَغْنَوْا۟ starts a line (the failing
  condition), at 20.65 px in AyahFlow Quran: the old one-run markup is garbled in Chromium and correct in WebKit (iOS
  18.6 Simulator Safari); the word-span markup is correct in both. The old markup in WebKit also showed a pause sign
  starting a line (page 162, «ۚ عَلَى ٱللَّهِ»); with the word spans it stays with its word.
- [x] iOS Simulator app (iPhone 16 Pro, iOS 18.6, Debug build of 11878d9), Madinah Mushaf (DigitalKhatt) chosen in
  Settings, page 162 from `ayahflow://ayah/7:92`, Classic and Night: 7:92 whole, nothing doubled or missing; tapping a
  verse opens its menu.
- [ ] Physical iPhone: the same pages with the default font; rotation refits the page; a scrolling page scrolls and
  still turns by swipe.

Landscape and tablets (2026-11-08): Mushaf lines stop at 26 em (about 12–14 words), centred, with the header and page
number on the same column; the 16 px minimum is kept, so a page that does not fit scrolls vertically.
- [x] Browser (Chromium), all 604 pages: 844×390 (489 scroll), 932×430 (268), 667×375 (586), 1024×768, 768×1024 and
  1366×1024 (none scroll, text 20–34 px). No sideways scroll, no text outside the page, nothing under the header or the
  page number, scrolling reaches the end. Portrait 320–430 px wide is unchanged (the column is wider than the screen).
- [x] iOS Simulator app (iPhone 16 Pro, iOS 18.6, Debug build with this change), Madinah Mushaf font, Night, page
  162: rotating to landscape refits the page into the centred column; it scrolls vertically to the end and the page
  number; 7:92 whole.
- [ ] iPad and a physical phone in landscape.

Reader accessibility, keyboard and reading place (2026-11-08, after 3f11ebe; no schema change):
- Fixed: each verse button had `aria-label="Al-A'raaf 7:92"`, which replaces its content, so a screen reader heard only
  the reference, never the Arabic. The button is now named by its content (the verse, `lang="ar"`, and its medallion
  "Ayah 92" in the app's language) and described (`aria-describedby`) by a hidden reference, highlight and note, kept
  outside the verse so its text stays exactly the corpus string (Arabic interface: «سورة الأعراف 7:92»).
- Fixed: every verse was a Tab stop (up to 42 on page 585, 286 in Easy reading of Al-Baqarah). A page or surah is now one
  Tab stop (the verse last opened or read); ↑/↓ and Home/End move between verses; ←/→ still turn the page. Enter/Space
  now also open a verse in Easy reading (they did nothing there). After keyboard use, closing the verse menu puts focus
  back on that verse; after a touch it does not (WebKit would draw the focus ring).
- Fixed: on a page that scrolls, a scroll that drifted sideways could turn the page (seen in the iOS Simulator app:
  up first, then left, turned 162 → 161). iOS WebKit can hold touchmove back while it scrolls, so the page now treats
  "it scrolled under the finger" as a scroll as well as "it moved up or down first".
- Fixed: opening and closing a reader sheet (verse menu, reading settings, jump) moved a scrolled page. WebKit's
  `showModal()` and `close()` scroll the page's own scroller (logged in iOS 18.6 Simulator Safari: 296 → 212 px), and
  closing the verse menu redrew the page at the top. The place is now kept across the sheet, a highlight, a bookmark, a
  theme change and a refit.
- [x] `npm run typecheck`, `npm test` (301 pass), `npm run build`; Chromium 667×375 and 874×402: accessible name
  inputs, one Tab stop, ↑/↓/Home/End, Enter/Space, Esc, focus back after keyboard only, scroll kept after Close,
  highlight and bookmark.
- [x] iOS Simulator app (iPhone 16 Pro, iOS 18.6, Debug), landscape, Madinah Mushaf font: page 162 correct in Classic,
  Night and Auto (Auto shows Night with the app appearance set to Dark), after rotation and after quitting and reopening
  the app; drift gesture keeps 162 and scrolls; a sideways swipe still turns to 163 and back; theme change from a
  scrolled page keeps the place; highlight, bookmark and "Continue reading" survive a relaunch.
- [x] iOS Simulator Safari (same WebKit): scroll kept across the verse menu and a highlight (329 px before and after).
- [x] Development build for the iPhone (`generic/platform=iOS`, team KFHK4QSUC6) builds and is signed with a profile that
  lists the paired iPhone 16 Pro. Not installed in this round.
- [ ] VoiceOver itself (simulator or device): not run. The markup and Chromium's DOM were checked; WebKit's
  accessibility tree was not read (Accessibility Inspector access was declined).
- [ ] Physical iPhone and Android: not run in this round.
- [x] Fixed (2026-11-08, second round): in the iOS app WebKit itself scrolled a landscape page when the system
  appearance changed (logged with a temporary on-screen probe: 264 → 45 px, no resize, render or font event before
  it). The app remembers the place the reader chose (touch, wheel, keys, or the app keeping it) and puts it back on the
  colour-scheme change and on returning to the app. Simulator: three switches, each jump undone at once (264 px kept).
- [x] Fixed: the hidden reader bar and footer let touches through; a drag that starts in the bottom band scrolls
  (simulator, logged).
- [x] Fixed: the verse-menu preview keeps the first letter of a line (7:92, 7:94 in landscape, simulator).
- [x] Fixed: "Continue reading", search results and `ayahflow://ayah/s:a` links open at the verse (saved as that verse,
  not the page's first) and bring it into view on a page that scrolls (`ayahflow://ayah/7:94` in the simulator).
- [x] Fixed: after a touch, a sheet focuses itself instead of its first button, so no focus ring is drawn; with the
  keyboard, focus still starts on the first action (Chromium; simulator screenshot shows no ring).
- [ ] Android: none of the reader fixes has been run on an Android WebView yet.

Reader pages, verse menu and Mushaf chooser (iPhone, build of 2026-10-26 ~19:15; schema v16 migrated on the phone with
all data kept; device screenshot shows the verse menu on 2:14, page 3):
- [ ] Turn pages by swiping (right = next) and with the arrows; the place is kept after closing the app.
- [ ] Highlight, change colour, remove; add, edit and delete a note; both survive a restart and appear in an export.
- [ ] Play to the end of the juz' plays verse after verse and stops with the banner's stop button; Repeat loops one verse.
- [ ] Copy and Share from the menu; the translation sheet shows Pickthall and says tafseer is unavailable.
- [ ] VoiceOver: each ayah on a page is a button with its reference; Larger Text keeps the page readable.

Athan at Home only (iPhone, build of 2026-10-26):
- [ ] Open the app once (migrates to v15; the new switch is off). Prayers → Times & Athan → Athan sound → turn on
  "Soft beep away from Home"; location must be Always. "Right now" shows at Home / away.
- [ ] At Home, "Test athan sound" plays the reciter; away from Home (past the Home area, a few minutes later) it plays the
  soft beep. Only the user can confirm what is heard.
- [ ] A real prayer while away gives the beep; at Home the athan. Times and taps unchanged.
- [ ] Android: not implemented (the switch is hidden there; Android takes the sound from the notification channel).

Reminder before prayer and notification sounds (iPhone, build of 2026-10-25 ~19:56):
- [ ] Places screen on the phone: Home card shows 100/150/200/300/500 m as separate buttons, gold on the chosen one.
- [ ] Turn on Prayers → Times & Athan → "Remind me before each prayer"; the "Next reminder" line shows the prayer time
  minus 15 minutes.
- [ ] "Test 15-minute reminder" with the phone locked and the Ring switch on: the chime is heard (only the user can confirm;
  the diagnostics only show permission, sound setting, sound file and that iOS kept the request).
- [ ] "Test athan sound": the selected reciter's alert is heard (separately from the chime).
- [ ] A real reminder 15 minutes before a prayer plays the chime, not the athan, and the athan still comes at the prayer
  time; tapping either opens the Prayers screen.
- [ ] With Silent mode on, both arrive without sound; with a Focus that silences AyahFlow, neither breaks through.
- [ ] The athan "Gentle alert" option now plays the chime on iOS (it had no sound property before this build).

App on the iPhone:
- [ ] Guided tasbih progress after force-quit, and no double counting (dhikr counts themselves: user-reported pass above).
- [ ] Athan over several days: every enabled prayer fires once, nothing duplicated after reopening the app; behaviour
  after a time-zone change and the next DST change (a single Athan: user-reported pass above).
- [ ] Offline use (airplane mode): prayer times, Quran, adhkar and widgets.

Native compilation and device testing (carried over):
- [ ] Test on at least one physical Android phone, not only emulators.
- [ ] Confirm durable Preferences state and Filesystem audio across relaunch, force-stop and upgrade on Android.
- [ ] Confirm ordinary-browser localStorage / IndexedDB persistence and export/restore separately from the temporary preview test.

## Native audio, storage and platform behaviour (not yet done)

- [ ] Test microphone grant, denial, revocation, restricted device, first use and repeat use.
- [ ] Test successful recording/playback with each platform's actual MIME type; reject unsupported recording reliably.
- [ ] Test incoming calls, Siri/assistant interruption, Bluetooth, headphones, screen lock, app switching and device rotation.
- [ ] Confirm no ongoing capture after stop, cancel, background, permission failure or error.
- [ ] Replace WebView recording with an appropriate native adapter if the supported device matrix requires it; do not fake support.
- [ ] Test saving failures, full storage, file/index mismatch and recovery after interrupted writes.
- [ ] Verify native share sheets, exported format playback in receiving apps, and cache cleanup.
- [ ] Verify local reminders, denial, time-zone changes, daily repeat, cancellation and reinstall behavior.
- [ ] Verify native safe areas, keyboard behavior, text zoom, system bars, launcher icons and splash appearance.
- [ ] Confirm external source/tafsir links open outside the privileged app WebView.

## Voice following (experimental)

- [x] Model files are checksum-pinned, fetched at build time, and not committed; the app makes no network call to use them.
- [x] Browser end-to-end check: a recorded recitation of Al-Ikhlas (fake microphone) is followed ayah by ayah and word by word; stop ends capture; nothing is written to progress.
- [ ] Test on a physical iPhone and Android phone: permission prompt, first-load time, memory, heat/battery, interruption (call, Siri, lock), and that capture stops on Stop/leave/background.
- [ ] Evaluate following accuracy with real learners' recitation (not only a professional reciter), including noise and children's voices; document failure modes.
- [ ] Legal review of NPL-1.2 for the intended distribution; confirm the app and this feature stay free of charge and advertising.

## Smart reminders

- [x] Rules engine, timed-reminder ids, prayer windows, completions and v5 migration covered by unit tests.
- [x] Adhkar texts verified offline as verbatim slices of committed source hadiths; grades recorded; weak entering-home wording excluded. *(Superseded: true when written. Since commit `1108143`, 2026-11-02, the entering-home wording of Abu Dawud 5096 is shown at the owner's choice, marked weak. See the current summary at the top.)*
- [ ] Physical iPhone: Home/Work/Mosque exits and entries with the app closed, after force-quit, after reboot, in Low Power Mode; measure delay.
- [ ] Physical iPhone: vehicle reminder on real drives (significant-change wake + motion history) and the CarPlay/Bluetooth Shortcut route.
- [ ] Physical Android: geofences and `IN_VEHICLE` transitions with battery optimisation on/off, after reboot (BootReceiver), on Android 10–15.
- [ ] Notification taps open the right moment from a cold start on both platforms.
- [ ] Permission flows: denial, "While using" only, precise location off, revocation, and that features turn themselves off honestly.
- [ ] App Store / Play review of background-location justification and the in-app explanation.
- [ ] Scholar review of every adhkar entry, the prayer-surah notes and the morning/evening window options.
- [x] Location access dropped to "While Using": Home and Adhkar show a paused card and Recently detected logs "Background location stopped/restored" (watch-off.test.mjs). On the iPhone 16 Pro it logged WATCH_OFF with whenInUse, which explained the missing trips after 26 Oct 16:11.
- [ ] Physical iPhone: switch Location back to Always and confirm "Background location restored" and the next trip appear.

## Qibla, Jumu'ah, voluntary fasts and highlight review (v18)

- [x] Unit tests: Qibla bearings for New York, London, Jakarta and Sydney within 0.5°; turn direction; Umm al-Qura dates; fasting days never in Ramadan, on either Eid or the days of Tashreeq; reminder ids (24, 25 × 10⁶) clear of every other reminder and inside the 64-notification budget; v17 → v18 migration; one review answer per verse and day, never scored (calendar-qibla-review.test.mjs).
- [x] Browser (402×874 and 320×568, Arabic RTL): Qibla tab dial and figures, four prayer tabs fit with no sideways scroll, fasting list, review screen (recall, show, answer).
- [x] iOS build succeeds (generic iOS device) and installs on the iPhone 16 Pro. Not yet opened there: the phone was locked.
- [ ] Physical iPhone: compass turns with the phone, "Turn left/right" and "facing the Qibla" agree with a known qibla; calibration message near metal; compass stops when leaving the tab or the app (no heading updates in the background).
- [ ] Physical iPhone: Jumu'ah reminder Friday 90 min before Dhuhr opens Al-Kahf 18:1; fast reminder the evening before; taps from a cold start.
- [ ] Android: no compass yet (the bearing and distance show; live heading is iPhone only).
- [ ] Scholar review of the Jumu'ah and voluntary-fast wording and the excluded days.

## Fajr wake-up alarm (v19)

- [x] Unit tests: a week of alarms at Fajr + offset, one stable AlarmKit id per day, today skipped once past, never later than 15 min before sunrise (also near-polar summer); fallback notifications (26 × 10⁶) clear of other ids and taken from the rotation budget; v18 → v19 migration; invalid settings rejected (fajr-alarm.test.mjs).
- [x] iOS build succeeds with AlarmKit (Xcode 27 SDK) and installs on the iPhone 16 Pro (iOS 27.0.1).
- [ ] Physical iPhone: permission prompt on first turn-on; alarm rings at the shown time on Silent and in a Focus, full screen on the Lock Screen; Snooze appears only while snoozes remain and stops after the chosen number; Stop with the wake check on rings once more after 5 min unless "I'm up" is held in the app; that ring has no further follow-up; a sync never cancels a ringing alarm; turning the alarm off removes every planned, snoozed and wake-check alarm.
- [ ] Older iPhone (iOS 15–25) and Android: notification fallback at the alarm time, opening the wake screen. Android has no full alarm yet.
- [ ] Settings → AyahFlow shows the Alarms permission with the purpose text.

## Quran completion plan (khatm, v20)

- [x] Unit tests: every page due exactly once for each plan length and start page, even daily share (±1 page), today's portion, behind/ahead, everything left due after the last day, starting mid-Quran; only a forward turn from the next unread page moves the plan (jumps, back turns and opening the reader do not); v19 → v20 migration; invalid plans rejected (khatm.test.mjs).
- [x] Browser (402×874 and 320×568, English and Arabic RTL): setup, plan screen, Home card, Quran entry, end-plan confirmation; no sideways scroll. Page turns in the Mushaf reader advanced the plan only in order.
- [ ] Physical iPhone: swipe page turns advance the plan; Home card updates the next day; Arabic counted nouns read naturally to a native speaker.

## Android widgets (2026-10-29)

- [x] `./gradlew assembleDebug` builds with OpenJDK 21 (Homebrew `openjdk@21`; Capacitor 8 needs Java 21): du'a, istighfar, steps and Jumu'ah-and-fasts widgets alongside the prayer widget (android-widgets.test.mjs).
- [ ] Run on an Android phone or emulator: the local emulator (Pixel_9_Pro) does not start (libQt6WebEngineCoreAndroidEmu missing from the SDK emulator package; reinstalling the emulator should fix it). Place each widget; check Arabic, taps and the change at midnight.
- [ ] Android still lacks: a full Fajr alarm (notification only), "I recited it" on smart-engine notifications, a live Qibla compass.

## Quran and learning quality

- [ ] Qualified reviewer checks the Arabic corpus and all displayed glyphs/marks against the chosen convention.
- [ ] Reviewer signs off each Tajweed lesson and all three language versions.
- [ ] Publish actual content-version/reviewer metadata; do not substitute a checksum for approval.
- [ ] Validate the reference recordings and text/ayah mapping by listening, not only matching integer IDs.
- [ ] Record streaming, offline-download and commercial licensing decisions with required attribution.
- [ ] Test distractor ambiguity and difficulty with real learners.
- [ ] Describe retention as a heuristic unless a properly designed evaluation supports a stronger claim.
- [ ] Establish a correction-reporting and reviewed content-update process.

## Privacy, security and reliability

- [x] Privacy policy written from the code (`public/privacy.html`, linked from Settings → About); a test fails if the app downloads from a host the policy does not name. Contact details still to be added before publishing.
- [x] Release archive builds (Xcode 27, `xcodebuild … -configuration Release archive`, 2026-10-29), widget extension inside; `PrivacyInfo.xcprivacy` now ships inside App.app (it was missing from the target).
- [ ] App Store export and validation: blocked. Team KFHK4QSUC6 is a personal team ("does not have permission to create iOS App Store provisioning profiles", no "iOS Distribution" certificate). Needs a paid Apple Developer Program membership.
- [ ] Review privacy policy and any store data declarations against actual runtime behavior and provider traffic.
- [ ] Verify PrivacyInfo.xcprivacy is included in the correct Xcode target; reassess declarations when plugins or network services change.
- [ ] Review OS backup inclusion/exclusion, restoration and recording retention policy.
- [ ] Test corrupt/missing saves and explicit import without accidental overwrite.
- [x] Versioned migrations (schema v15) with tests; saved data is migrated, never reset.
- [ ] Add native file/index reconciliation or transactional storage before claiming crash consistency.
- [ ] Introduce an appropriate database before large-corpus/history/sync growth; Preferences is not a database.
- [ ] Review browser CSP and HTTPS deployment headers.
- [ ] Test VoiceOver and TalkBack, focus order, touch targets, contrast, reduced motion and large Arabic text.
- [ ] No API keys, signing keys, credentials or identifiable recordings in source, logs or test fixtures.
- [ ] If any cloud/AI service is introduced, create explicit audio-consent, deletion, retention, access-control and data-location policies before upload.

## Distribution

- [ ] Confirm the AyahFlow name and bundle/application ID can be used for the intended release.
- [ ] Replace development signing with the owner's provisioning/signing workflow.
- [ ] Run TestFlight/internal Android testing and resolve device issues (only with the owner's approval).
- [ ] Prepare actual store screenshots and accurate capability descriptions.
- [ ] Review account/child/subscription obligations only when those capabilities are implemented.
- [ ] Build signed distribution artifacts and submit through the owner's developer accounts.

There is no IPA, APK, store publication, or guaranteed store acceptance in this delivery. *(Historical: true of that early delivery. Debug and unsigned release APKs and a development-signed iOS archive now build; see the current status at the top for exactly what each is.)*
