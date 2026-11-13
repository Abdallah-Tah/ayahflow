# Later work: splitting `src/app.ts`, and the feature audit

Written 2026-11-13. Nothing here is done in the release candidate: `src/app.ts` (about 3,370 lines: every screen, the
action switch and boot) stays as it is, apart from small extractions that a fix needed and that carry tests.

## What was extracted this round (each with tests)

| Module | What it holds | Tests |
| --- | --- | --- |
| `src/trail.ts` | Where Back goes: the trail of screens and the Prayers tab | `tests/navigation.test.mjs` |
| `src/textsize.ts` | Reading and applying the system text size | `tests/text-size.test.mjs` |

## Plan, one screen at a time, after 1.0

The pattern is already in the code: pure logic in its own module (`engine.ts`, `worship.ts`, `smart.ts`, `mushaf.ts`,
`night-beads.ts`), and `app.ts` only wiring state, markup and actions. Each step below is one commit that moves code
without changing behaviour, with the full suite passing before and after, and a screenshot check of the moved screen.

1. **Shared view helpers** (`ui.ts`): `ic`, `num`, `actionButton`, `backButton`, `toast`, `confirmAction`, sheet helpers.
   Everything else depends on these, so they move first.
2. **Action registry.** Replace the single `switch` in `handleAction` with a map filled by each screen module
   (`register('tasbih-tap', handler)`), so a screen's markup and its actions live together. Keep the busy guard and
   `ALWAYS_ACTIONS` where they are.
3. **Screens, least coupled first:** Settings → Progress → Adhkar library and counters → Tasbih (view, completion,
   options) → Prayers (four tabs, tracker, history, Qibla) → Reminders and athan → Home → Quran reader (largest; it
   already leans on `mushaf.ts`).
4. **Navigation** (`navigate`, `render`, history, deep links) into `router.ts`, with `trail.ts`.
5. **Boot and native bridge wiring** last.

Rules for every step: no state-shape change, no migration, no markup change; the regex-based tests that read `src/app.ts`
are pointed at the new file in the same commit; the stylesheet is not touched.

Risks to watch: module-level state shared across screens (`view`, `prayerTab`, `tasbihPrayer`, pending writes) must have
one owner; `render()` replaces the whole page, so anything that keeps focus or scroll must keep doing so.

## Feature audit (asked-for additions against the code)

| Proposed addition | Status | Where | Notes |
| --- | --- | --- | --- |
| Android widgets | **Implemented, untested on a device** | `plugins/smart-reminders/android`: Next prayer, Du'a of the day, Istighfar, Daily moments, Jumu'ah and fasts (five `AppWidgetProvider`s, in the manifest) | Not to be rebuilt. Never run on an emulator or phone (images incomplete, no device). The Daily moments widget keeps the old class name `StepsWidgetProvider` on purpose so a placed widget survives; it shows no steps |
| Hijri dates, Ramadan and Eid information | **Implemented** | Home shows the Hijri date with a day offset in Settings; Occasions, Eid and Zakat screens; occasion reminders; `content/ramadan`, `content/eid` | Texts await scholarly review |
| Qibla status and calibration guidance | **Implemented, untested on a device** | Prayers › Qibla; strings `qiblaCalibrate`, `qiblaShortCalibrate`, `qiblaShortNoCompass` | Needs a real compass: not testable on the simulator |
| Custom dhikr targets | **Implemented** | Own counters with a target of 1 to 10,000 (`CustomCounter`), and a target per built-in counter (`engine.ts`) | Counters only. The guided tasbih after prayer keeps its sourced variants and has no custom target, by design |
| Milestone haptics | **Partially implemented** | `feedback(strong)`: one pulse per tap, a double pulse when a step or the whole count finishes (33, 66, 99, 100 in the tasbih); can be turned off | No distinct pattern per milestone. Untested on Android |
| Prayer history | **Implemented** | Prayers › History (calendar and insights) | |
| Tasbih history | **Partially implemented** | Counts are saved per day and prayer (`worship.tasbih`); today's prayers show a tick when their tasbih is finished | There is no screen that shows past days' tasbih. Not added this round |

Not to be added: step tracking (removed in schema v29) and AI/LLM features (postponed; `docs/ROADMAP.md`).
