<h1><img src="web/public/logo.svg" width="30" height="30" align="absmiddle" alt=""> YasMemora</h1>

**Learn. Remember. Master.** Flashcards for German and English, on Android, iPhone and iPad, the web, Mac and Windows. Offline, with no account.

A Yasora Labs product, sister to YasNava.

YasMemora (formerly YasLang) is a fork of [Etude](https://github.com/Zibhelina/etude) 3.9.6. It is not affiliated with or endorsed by the Etude project.

- Separate German and English queues, with the other language on the back of each card.
- Previous, Flip, Audio, Skip, Next, Again/Hard/Good/Easy, "I know it" and Preview.
- Home with today's queue, daily progress and streak; a topic library with search; review history and forecast; a calendar.
- Interface in English, German or Persian (right to left).
- FSRS-6 spaced repetition.

The installers hold only the app. On first start it offers the learning packages (German B2-C1 and English B2-C1 Rich V3), downloaded from this repository's releases, checked against a SHA-256 manifest and usable offline. German voice audio is an optional download. English voice audio is not distributed: its voice was trained on research-only data. Your own Anki files can be imported as before.

Upgrading from YasLang keeps your cards and progress: the Android application id and the desktop collection folder are unchanged.

## iPhone and iPad

Open <https://yasora-labs.github.io/YasMemora/> in Safari, wait for the cards to load, then choose Share, Add to Home Screen. Open it from the new icon. The same page works in any current browser.

## Build

Node 26 or newer.

```sh
npm ci
npm run build:browser              # web app, in dist-browser/
sh scripts/build-apk.sh            # Android; needs the Android SDK and Java 21
npm run build && node desktop/build.ts   # desktop installers, in desktop/dist/out/
```

To put your own collection inside a private build, set `SEED=<backup.zip>` for Android or `SEED_DIR=<folder with etude.db and media/>` for the desktop. Such a build shares that collection and its review history with whoever gets it.

## Sync

On Mac and Windows, turn on sync in Settings and pick a folder inside Google Drive (Google Drive for desktop). Use the same folder and password on each computer. The collection is encrypted before it is written there.

Android has no live sync. Move progress with Settings, Data, Download backup (save it to Google Drive) and Restore; restoring replaces the whole collection on that device.

## Brand

The mark is the Yasora jasmine with an open book at its heart. `node brand/make_icons.mjs` regenerates every icon; vector variants are in `brand/out/`. Colours: midnight navy #101828, lavender #B6A6FA, jasmine white #F8F9FF, soft gold #E9CA82.

## Development

Development uses AI-assisted engineering tools alongside human design, review and testing. Verified tooling in this repository includes Orca, Unslop, Playwright, Maestro, ADB, Oxlint and `node:test`. See [SECURITY.md](SECURITY.md) for the security model and [docs/](docs/) for architecture and CLI guides.

## License

[AGPL-3.0](LICENSE). Copyright of the original code belongs to the Etude contributors. The Etude name and logo are not covered by that license ([TRADEMARK.md](TRADEMARK.md)).
