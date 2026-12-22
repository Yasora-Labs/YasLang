<h1><img src="web/public/logo.svg" width="30" height="30" align="absmiddle" alt=""> YasMemora</h1>

**Learn. Remember. Master.** German and English flashcards with spaced repetition, offline and without an account, on Android, Windows, macOS, Linux and the web.

A Yasora Labs product, sister to YasNava. YasMemora (formerly YasLang) is a fork of [Etude](https://github.com/Zibhelina/etude) 3.9.6 and is not affiliated with or endorsed by the Etude project.

[Download](https://github.com/Yasora-Labs/YasMemora/releases/latest) · [Open in the browser](https://yasora-labs.github.io/YasMemora/) · [Changelog](CHANGELOG.md)

| Home | Library | Study |
|---|---|---|
| <img src="docs/screenshots/yasmemora/phone-home.png" width="240" alt="Home with today's cards for German and English"> | <img src="docs/screenshots/yasmemora/phone-library.png" width="240" alt="Topic library with one icon per category"> | <img src="docs/screenshots/yasmemora/phone-study.png" width="240" alt="A German card with pronunciation, audio and grade buttons"> |

<img src="docs/screenshots/yasmemora/desktop-library.png" width="740" alt="The library on a desktop screen">

## Features

- Separate German and English queues, with the other language on the back of each card.
- Again, Hard, Good and Easy from the front of a card or after the answer; Previous, Flip, Audio, Skip, Next, "I know it" and Preview; keys 1 to 4 and swipes.
- Topic library with subtopics and search, today's progress and streak, review history and forecast, and a study calendar.
- Interface in English, German or Persian (right to left), light and dark.
- FSRS-6 scheduling.

## Learning packages

The installers hold only the app. On first start it offers German and English packages by level: B2 (360 learning units, 720 cards) and C1 (210 units, 420 cards). A1, A2, B1 and C2 are not written yet. A download can be paused, resumed or cancelled, and is checked against a SHA-256 manifest before it is installed. Updating a package keeps your progress, decks and suspended cards. Your own categories and cards, and your own Anki files, work too.

## Voices

A speech engine in the app reads any card aloud on the device, also cards you write yourself. Voices are optional downloads (60 to 400 MB), female and male, for German and English. After the download no connection is needed. Speaking speed can be set while studying.

Credits: German IPA from Wiktionary (CC BY-SA), English IPA from ipa-dict. The best voices are [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) by Supertone (a female and a male voice that read both German and English, one 400 MB download), under the [OpenRAIL-M licence](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE): you may not use it to impersonate anyone or to cause harm. The engine uses ONNX Runtime (MIT).

## Install

| Platform | File | Notes | Tested |
|---|---|---|---|
| Android 7+ | `YasMemora-Android.apk` | Debug-signed; allow installing from this source | Emulator: clean install, download, offline study, upgrade from 1.0.2 |
| Windows 10/11 x64 | `YasMemora-Windows-setup.exe` | Unsigned: More info, Run anyway | CI: silent install and start. Not on a physical PC |
| macOS, Apple silicon | `YasMemora-Mac-apple-silicon.dmg` | Not notarized: right-click, Open | Packaged engine started; window not re-checked for 1.1 |
| Linux x86-64 | `YasMemora-linux-x86_64.AppImage`, `.deb` | | CI: AppImage start under a virtual display |
| iPhone, iPad, web | <https://yasora-labs.github.io/YasMemora/> | Safari: Share, Add to Home Screen | iPhone simulator (1.0.2); not on a physical device |

`YasMemora-Android-unsigned.aab` is for a future store upload; it needs your own upload key.

## Privacy, offline use and sync

Cards, progress and history stay on your device. YasMemora needs the network only to list and download learning packages from this project's GitHub Pages site, and for features you switch on yourself (sync). It sends no usage or error reports.

On Windows, macOS and Linux, Settings can sync through an encrypted folder, for example inside Google Drive. Android and the web have no live sync: use Settings, Data, Download backup and Restore. Restoring replaces the whole collection on that device.

## Architecture

One TypeScript core (scheduler, SQLite collection, package installer) and one React interface serve every platform. Desktop apps are Electron around a local server; Android is Capacitor and the web app runs the same core on SQLite WASM in the browser. Card templates run in sandboxed frames. See [docs/](docs/) and [SECURITY.md](SECURITY.md).

## Build and test

Node 26 or newer.

```sh
npm ci
npm test && npm run typecheck && npm run lint
npm run build:browser                              # web app, in dist-browser/
sh scripts/build-apk.sh                            # Android; needs the Android SDK and Java 21
npm run build && node desktop/build.ts             # desktop installers, in desktop/dist/out/
node scripts/build-packages.ts <collection> <out>  # learning packages from a clean collection
```

## Engineering and development toolchain

Human-led product development, supported by AI-assisted engineering, automated testing and systematic quality assurance. Tools used: Claude Code, RTK and context-mode, Unslop, Ponytail, Maestro, ADB, Playwright, Oxlint, `node:test` and GitHub Actions. Multi-agent coordination from this point on is done with Orca.

## License

[AGPL-3.0](LICENSE). Copyright of the original code belongs to the Etude contributors. The Etude name and logo are not covered by that license ([TRADEMARK.md](TRADEMARK.md)).
