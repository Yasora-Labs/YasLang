# Handover

## Architecture

Etude is a TypeScript app: the engine is in `src/core`, the HTTP API in `src/server`, the React UI in `web`, and `src/browser` runs the same engine in a web worker on SQLite WASM with media in OPFS. The PWA and the Android app both use that browser build; Android wraps it with Capacitor (`android/`, `capacitor.config.ts`, app id `study.reza.etude`). The Mac app is the Electron app in `desktop/`.

Fork-specific files: `web/src/pages/study/study-controls.tsx`, `scripts/build-reza-apk.sh`, `android/`, and `reza/` (study home plugin, card direction script, Maestro flows, acceptance report, install notes).

## Build

PWA: `npm ci && npm run build:browser`, output in `dist-browser/`.

Android: `sh scripts/build-reza-apk.sh` needs the Android SDK and Java 21 or newer (taken from Android Studio). `SEED=<backup.zip>` puts a private collection inside the APK; such an APK must never be shared or committed.

Mac: `npm run build && node desktop/build.ts` (the first step matters: the desktop build packages whatever is already in `web/dist`). The app is `desktop/dist/out/mac-arm64/Reza Etude.app`; copy it to `/Applications`. `desktop/main.mjs` points it at `~/Downloads/Rich_V3_Check/Study_Home_Final`, a copy of the earlier database with the card direction and study home applied; on a Mac without that folder the app does not start. The earlier database in `Study_Home_Fixed_Test` is kept unchanged, and the previous app is zipped in `~/Downloads/Rich_V3_Check/Reza-Etude-previous-app.zip`. The unmodified upstream `Etude.app` is a separate app.

## Install on a phone

Enable USB debugging, connect the phone and run `adb -d install -r Reza-Etude-Android.apk`. The first launch restores the collection and takes a few minutes. Persian notes: `reza/INSTALL_SAMSUNG.md`.

## Emulator tests

Flows are in `reza/maestro/`. Run them on a dedicated emulator: `maestro --device <serial> test reza/maestro/02-audio-nav.yaml`. Each flow's first comment says where it starts from. `01-restore.yaml` replaces the app's collection.

## Card direction

The German deck shows German on the front with English on the back; the English deck shows English on the front with German on the back. Each note type has faces `t0` and `t1`; `t1` repeats the other language's direction and is suspended by `reza/apply-directions.sh` (undo with `etude card unsuspend`). It is applied to the phone collection and to the Mac's `Study_Home_Final` copy. Phone and Mac progress are separate.

## Review controls

Again, Hard, Good and Easy record a review. "I know it" records Good without showing the answer. Previous, Flip, Audio, Skip and Next record nothing; right after a rating, Previous undoes it. In Preview mode nothing is recorded.

## Synchronization

Live synchronization between Mac and phone is not set up, and production sync is not enabled. Progress moves with Settings, Data, Download backup and Restore; restoring replaces the whole collection on the receiving device.

## Backups

Google Drive folder "Reza Etude PWA" (folder id `1PBLyNjr2kNVRIFpGcaSJgC2CrDMx3EOU`). Files ending in `.gpg` are encrypted with a passphrase kept on the Mac in `~/.config/reza-etude/backup.key`, never in git or Drive. Keep a second copy in a password manager: without it those backups cannot be opened. Decrypt with `gpg --batch --pinentry-mode loopback --passphrase-file ~/.config/reza-etude/backup.key -o <out> -d <file>.gpg`.
