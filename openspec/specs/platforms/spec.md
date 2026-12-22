# platforms

## Purpose

YasMemora runs on Mac, Windows, Android and the web from one codebase.

## Requirements

### Requirement: Shared core
All platforms SHALL use the engine in `src/core` through the same HTTP API. Desktop runs it on Node with SQLite on disk; Android and the web run it in a worker on SQLite WASM.

#### Scenario: A study rule changes
- **WHEN** a rule in `src/core` changes
- **THEN** every platform build picks it up without platform-specific code

### Requirement: Released installers carry the card collection
Released installers SHALL contain the owner's card collection, set by `SEED` (Android) or `SEED_DIR` (desktop), with no sync account or keys in it. A build without either variable SHALL start empty.

#### Scenario: Release build
- **WHEN** a release is installed on a device with an empty app
- **THEN** the card collection is there after the first launch

### Requirement: Sync through Google Drive on desktop
Mac and Windows SHALL sync through an encrypted shared folder, which may live in Google Drive. Android has no live sync and moves progress by backup and restore.

#### Scenario: Second computer
- **WHEN** a second computer picks the same folder and enters the same password
- **THEN** it receives the collection
