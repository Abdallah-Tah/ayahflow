# Physical iPhone test sheet

For candidate `9a259bd` (version 1.0, build 1), iPhone 16 Pro. About 25 minutes. Mark each line PASS, FAIL or SKIPPED and
note anything odd. Nothing here has been checked on a real phone yet for this candidate.

## Before installing (done by the assistant, only after the owner approves)

1. Candidate: commit `9a259bd`, development-signed Debug build (team KFHK4QSUC6). Installed on the phone 2026-11-13 over `831093d` (steps 2 to 4 done; the launch was refused because the phone was locked).
2. Backup first: copy `Library/Preferences`, `Library/Cookies` and `Library/WebKit` from the app's container to
   `~/AyahFlow-iPhone-backups/iphone-backup-<date>-<time>`; read the saved-state file a second time and require it to be
   byte-identical and a valid plist. Stop if not.
3. In-place update only: `xcrun devicectl device install app` over the existing app. Never uninstall, never reset.
   Compatibility: same bundle id, same team, same keychain group; the save format is unchanged (schema v30) since the
   build on the phone, so no migration runs.
4. After installing: read the saved-state file again and require it to equal the backup; then launch.

## A. Launch and navigation

| # | Do | Expect | Result |
| --- | --- | --- | --- |
| A1 | Force-quit AyahFlow, open it, go straight to a tasbih | Black, then the whole strand at once; no jumping beads, nothing over the Arabic | |
| A2 | Home › confirm a prayer › "Tasbih after …" › Back | Home | |
| A3 | Adhkar › guided tasbih › Back | Adhkar | |
| A4 | Prayers › Times & athan, then Today › a tasbih tile › Back | Prayers on Today | |
| A5 | Tap a prayer on the Home Screen widget, then Back in the app | A sensible screen (Home or Prayers), no loop | |

## B. Tasbih

| # | Do | Expect | Result |
| --- | --- | --- | --- |
| B1 | Tap up to 33, then 34 | One count per tap; at 33 the phrase changes, a diamond fills and a gold divider comes down; a stronger vibration at 33 | |
| B2 | Tap quickly, many times | The count never skips or doubles; no gold frame round the screen | |
| B3 | Reach 99 on the 33·33·33 + tahlil variant | Not "Completed": the tahlil is shown, "0 of 1" | |
| B4 | One more tap | A check, "Completed", "Total 100", the tahlil still readable, a gold Done button | |
| B5 | Tap Done | Back where the tasbih was opened from | |
| B6 | Reopen it, tap reset, Cancel; then reset, Confirm | Asks first; Cancel keeps 100; Confirm returns to 0 | |
| B7 | Touch the bead name at the top › try amber, crystal, ebony | The strand changes at once and looks right in light and dark | |
| B8 | Turn Sound on, tap slowly, then fast; try with the ring switch on Silent and with music playing | A click at each tap with no lag; a lower answer at 33; note what Silent and music do | |

## C. Reading, memorising, saved progress

| # | Do | Expect | Result |
| --- | --- | --- | --- |
| C1 | Airplane mode on. Open the Quran, turn pages, change layout | All text present; nothing waits for the network | |
| C2 | Start memorising a few ayahs, force-quit, reopen | "Continue memorising" on Home, at the same place | |
| C3 | Count a few on a counter, force-quit, reopen | The count is kept | |
| C4 | Settings › Reciter | If you had chosen a withheld reciter, a note says who plays instead; your choice is kept | |

## D. Text size and assistive technology

| # | Do | Expect | Result |
| --- | --- | --- | --- |
| D1 | Settings › Display & Brightness › Text Size to the largest, return to AyahFlow (do not relaunch) | Interface text is larger at once on Home, Prayers, Settings | |
| D2 | Accessibility › Display & Text Size › Larger Text, largest step | Larger still (up to 1.6×); nothing cut off, every button reachable | |
| D3 | Reader in Mushaf layout, then Easy at the largest size | The page still fits; Easy is large and readable (note: wide word gaps are a known defect) | |
| D4 | VoiceOver on. Home, Prayers, a tasbih, the reader, a dialog | Every control is announced with a name; order makes sense; Arabic is read as Arabic; the tasbih count is announced after a tap; a dialog keeps focus inside | |
| D5 | Reduce Motion on, open a tasbih and tap | No sliding or swinging; counts still correct | |

## E. Microphone, reminders, widget

| # | Do | Expect | Result |
| --- | --- | --- | --- |
| E1 | Recite › record; when asked for the microphone choose Don't Allow | A clear message; no crash; nothing recorded | |
| E2 | Allow the microphone in Settings, record, press Home during recording | The orange microphone dot goes out; back in the app the recording has stopped and the clip is kept | |
| E3 | Home Screen widget: tap each of its five tabs | The page changes in place without opening the app | |
| E4 | Tap a widget link on each page | The matching screen opens | |
| E5 | Set a practice reminder for two minutes ahead; lock the phone | The notification arrives once | |

## F. Needs real movement or time (keep pending until done)

| # | Check | Result |
| --- | --- | --- |
| F1 | Leaving home and coming back: one reminder each, with the entering-home du'a showing "Da'if" in its source line | |
| F2 | A car journey: one riding reminder per journey | |
| F3 | Bedtime reminder at the set time | |
| F4 | Fajr alarm rings through Silent; snooze limit; wake check | |
| F5 | Qibla: compass direction, and the calibration hint when it is needed | |
| F6 | Athan at a prayer time, with the chosen recording | |
| F7 | A day of normal use: battery share in Settings › Battery | |
