# Accessibility status

Status 2026-11-13, candidate `9a259bd`. **Accessibility is not complete.** Text scaling has been built and looked at;
VoiceOver and TalkBack have never been run on this app, and nothing below stands in for them.

## Text size (iOS Dynamic Type)

How it works (`src/textsize.ts`): the system's body size is read inside the web view and applied to all interface text
as a text-size adjustment, live. Android's web view applies the system font scale itself (not verified on a device).

| Limit | Value | Applies to | Why |
| --- | --- | --- | --- |
| Smallest | 0.85× | all interface text | follows the smaller system sizes |
| Interface maximum | **1.6×** | all interface text | beyond this the phone layout cannot hold the text; iOS Zoom and the reader's sizes take over |
| Tight components | **1.25×** | the tab bar, the tasbih stage (title, card, buttons), the reader's top bar | no room to grow without covering content |
| Fixed | 1× | the tasbih count inside its drawn arch; the Quran text and everything inside the reader's page | sized by their own design or control |
| Reader | 0.85× to 1.8× in seven steps | Quran text in the Easy and Verses layouts | the reader's own size control; the Mushaf page layout fits the page to the screen |

The system's largest accessibility size asks for about 3.1× (53 px body). The app gives 1.6×, so a user who needs more
than that still depends on iOS Zoom. This is a known limit, not a pass.

Looked at on the iPhone 17 Pro simulator at the largest setting (evidence in `evidence/release-2026-11-13/`): Home,
Settings, Hifz, Prayers, a dialog, the tab bar, the tasbih, the reader in all three layouts and its settings sheet,
English and Arabic. Changing the setting while the app is open is applied without a relaunch.

## Defects found (each separate)

| # | Defect | Kind | Where | Status |
| --- | --- | --- | --- | --- |
| A1 | Easy layout at the largest reader size justifies lines with very wide gaps between words | Readability | Reader › Easy, size 7 | Open |
| A2 | Text inside the reader's page that is not Quran text (translation, links under a verse) follows only the reader's size control, not the system text size | Scaling gap | Reader › Verses | Open, by design of the exemption; needs a decision |
| A3 | The Mushaf page layout does not grow with the system text size; the pointer to the Easy layout is only inside the reading settings | Discoverability | Reader › Mushaf | Open, by design |
| A4 | Interface text stops at 1.6× and tight components at 1.25× while the system can ask for 3.1× | Scaling limit | App-wide | Known limit |
| A5 | Tab-bar labels stay small at large text (1.25× cap) | Scaling limit | Tab bar | Known limit |

Fixed this round: the Welcome heading was clipped at large text (now wraps); "Maghrib" was truncated in the prayer chips
(they now go to rows of three); the tasbih count's milestone chips overflowed the arch (the count is now fixed).

No clipping, unreachable control or overlap was seen on the screens listed above at the largest setting. That is a
visual check on one simulator size, not a full audit: other screens (Reminders, Occasions, Zakat, the hadith library,
Progress, the counters) were not looked at at large text.

## Not tested

| Check | Status | What is needed |
| --- | --- | --- |
| VoiceOver: every control reachable and named, reading order, Arabic announced as Arabic, the tasbih count announced, dialogs trapped | NOT TESTED | a person with the iPhone |
| TalkBack | NOT TESTED | an Android device or emulator |
| Large text on Android | NOT TESTED | an Android device or emulator |
| Switch Control, Voice Control, Full Keyboard Access on iOS | NOT TESTED | a person with the iPhone |
| Increase Contrast, Reduce Transparency, Bold Text | NOT TESTED | a person with the iPhone |
| Small phone (iPhone SE size) at large text | NOT TESTED | another simulator |

What is known from the code only, and therefore not evidence of working: the tasbih canvases are `aria-hidden` and the
count is read out by the tap surface's label; Arabic passages carry `lang="ar"`; decorative pictures are hidden from
assistive technology; the keyboard focus ring shows on keyboard use.
