<h1><img src="web/public/logo.svg" width="30" height="30" align="absmiddle" alt=""> YasMemora</h1>

**Learn. Remember. Master.** German and English flashcards with spaced repetition, offline and without an account, on Android, Windows, macOS, Linux and the web.

A Yasora Labs product, sister to YasNava. YasMemora (formerly YasLang) is a fork of [Etude](https://github.com/Zibhelina/etude) 3.9.6 and is not affiliated with or endorsed by the Etude project.

### [⬇ Download](https://github.com/Yasora-Labs/YasMemora/releases/latest) · [Open in the browser](https://yasora-labs.github.io/YasMemora/) · [⭐ Star this project](https://github.com/Yasora-Labs/YasMemora)

About 18,000 German and 18,000 English cards from A1 to C2, sorted by topic, each with phonetics and Persian. They come with the app.

| Home | Levels | A card |
|---|---|---|
| <img src="docs/screenshots/yasmemora/phone-home.png" width="240" alt="Home with today's cards for German and English"> | <img src="docs/screenshots/yasmemora/phone-library.png" width="240" alt="Level tiles A1 to C2"> | <img src="docs/screenshots/yasmemora/phone-study.png" width="240" alt="A German card with its level, topic, speak button and phonetics"> |

<img src="docs/screenshots/yasmemora/macos-study.png" width="740" alt="The macOS app: a German card with its answer side and the four rating buttons">

<img src="docs/screenshots/yasmemora/macos-library.png" width="740" alt="The macOS app: the Library with the levels of German and English">

## Features

- German and English courses; each level is a tile that opens into its topics.
- One card design: level, topic, speak button, phonetics, translation and Persian. Choose what stands behind a card: the other language with Persian, without it, or Persian alone.
- Mark a card as important and study only those.
- Again, Hard, Good and Easy; keys 1 to 4, ← → for previous and next, F to flip, S to skip, R to hear; swipes on touch screens.
- Your own categories and cards, and your own Anki files.
- Progress, streak, review history, forecast and a study calendar. FSRS-6 scheduling.
- Interface in English, German or Persian (right to left).

## Learning packages

Every installer carries all levels and installs them on the first start. Card counts differ a lot between levels: B2 and C1 are large, A1 and C2 are small. A new version of the app updates the installed levels and keeps your progress and marks. Edits you made to a ready-made card are replaced, and a ready-made card you deleted on its own comes back; a level you deleted stays deleted.

## Voices

A speech engine in the app reads any card aloud on the device, also cards you write yourself. The voices are the one optional download: [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) by Supertone, a female and a male voice that read both German and English, about 380 MB, under the [OpenRAIL-M licence](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE). You may not use it to impersonate anyone or to cause harm. The engine uses ONNX Runtime (MIT).

Phonetics: the newer cards are generated with eSpeak NG and are automatic; the older B2 and C1 cards use Wiktionary (CC BY-SA) and ipa-dict.

## Platform status

| Ready | In development | Open |
|---|---|---|
| Android, macOS (Apple silicon), Windows, Linux, web (release 1.4.12) | none | native iOS app, TV |

On iPhone and iPad the web app works in Safari; it was not tried on a physical device.

## Install

| Platform | File | Notes | Tested |
|---|---|---|---|
| Android 7+ | `YasMemora-Android.apk` | Debug-signed; allow installing from this source | Emulator: clean install with all cards. Not re-checked on a physical phone |
| Windows 10/11 x64 | `YasMemora-Windows-setup.exe` | Unsigned: More info, Run anyway | CI: silent install, all cards installed. Not on a physical PC |
| macOS, Apple silicon | `YasMemora-Mac-apple-silicon.dmg` | Not notarized: right-click, Open | Clean install on a Mac with all cards |
| Linux x86-64 | `YasMemora-linux-x86_64.AppImage`, `.deb` | | CI: AppImage installs all cards under a virtual display |
| iPhone, iPad, web | <https://yasora-labs.github.io/YasMemora/> | Safari: Share, Add to Home Screen | Not on a physical device |

`YasMemora-Android-unsigned.aab` is for a future store upload; it needs your own upload key.

## Privacy, offline use and sync

Cards, progress and history stay on your device. The network is used to download voices and package updates from this project's GitHub pages, and by the desktop and Android apps to ask GitHub whether a newer version exists. YasMemora sends no usage or error reports. It asks now and then how you like it; the answer is not sent anywhere.

To update, install the newer file over the app: your progress stays. Ideas and problems are welcome in [Issues](https://github.com/Yasora-Labs/YasMemora/issues/new).

On Windows, macOS and Linux, Settings can sync through an encrypted folder, for example inside Google Drive. Android and the web have no live sync: use Settings, Data, Download backup and Restore. Restoring replaces the whole collection on that device.

## Architecture

One TypeScript core (scheduler, SQLite collection, package installer) and one React interface serve every platform. Desktop apps are Electron around a local server; Android is Capacitor and the web app runs the same core on SQLite WASM in the browser. Card templates run in sandboxed frames. See [docs/](docs/) and [SECURITY.md](.github/SECURITY.md).

## Build and test

Node 24 or newer.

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
