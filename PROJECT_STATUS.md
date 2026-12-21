# Project status (2026-12-21)

## Validated

| Check | Result |
|---|---|
| Clean install of the APK, collection restored on first launch | PASS |
| Home tiles; German and English queues separate | PASS |
| Previous, Flip, Audio, Skip, Next, Again/Hard/Good/Easy, I know it, Preview, Undo | PASS (Maestro flows 02 to 05) |
| Offline (airplane mode) | PASS (flow 06) |
| Phone on its side: ratings stay on screen | PASS (flow 07) |
| Backup export from the phone: integrity ok, 2400 cards, 1200 suspended, 10 reviews (6 original, 4 from the test) | PASS (flow 08) |
| Crashes or ANR in logcat | none |
| `npm run lint`, `npm run typecheck` | PASS |
| `npm test` | 2457 pass, 3 skipped, 3 fail (sync password twice, shell exit reaping; they fail on the untouched base too) |

The full flows ran on a build that differs from the released APK only in the Android backup settings; the released APK was then clean-installed and smoke-tested.

## Mac

Reza Etude in `/Applications` was rebuilt with the same changes and uses `Study_Home_Final` (2400 cards, 1200 suspended, integrity ok). Home tiles, German study, Flip, Next, Skip, Previous, Preview and audio playback were checked in the app; Preview recorded nothing. Ratings and the English queue were not exercised on the Mac.

## Not verified

Audio was not heard by ear. No physical phone was tested. The PWA was checked for offline start in Chromium only, without a collection.

## Outstanding

- Install on the owner's phone.
- Live synchronization between Mac and phone (not set up).
- Persian interface (there is no Persian locale or card text).
- On a phone on its side, long card backs still need scrolling.
- Rename the app and replace the logo before publishing or sharing any build (see TRADEMARK.md).
