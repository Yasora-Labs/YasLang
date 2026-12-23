# Standard: the GitHub page of every finished tool

Apply this to each of my tools once it is final, and again after every release that changes what users see. Reference: https://github.com/Yasora-Labs/YasMemora.

## README, in this order

1. Name with logo, then one sentence: what it does, for whom, on which platforms.
2. One large line of links: Download (latest release), Open in the browser (if there is a web version), Star this project.
3. One or two sentences on what comes with the app.
4. Three phone screenshots side by side (home, main list, main task), then one or two desktop screenshots.
5. Features as short points, only what works today.
6. Install table: platform, file, what the user must do on first start, what was actually tested and what was not.
7. Privacy: what stays on the device and when the network is used.
8. Build and test commands, licence and credits.

## Screenshots

- Take them from the released version, with a scratch or demo profile. Never from my real data. No names, e-mail addresses, file paths or notifications in the picture.
- Phone shots from an emulator or device, desktop shots at 1280 wide, one theme for all.
- Keep them in `docs/screenshots/`, replace old ones and delete those no page uses.

## Repository page

- Description: one line with the main words people search for.
- Website: the download page or the web version.
- Issues turned on.
- Keep the top folder short, because GitHub always shows the file list above the README: move `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md` and similar into `.github/`, other documents into `docs/`, and fix every link you break. `README.md`, `LICENSE` and `CHANGELOG.md` stay.

## About screen in the app

Every app has an About section: its version, licence and credits, the link to its GitHub repository, a feedback link, a short paragraph about Yasora Labs and links, with their marks, to every other product in `brand/family/products.json` that has a public page (never a hard-coded list), and a "Check for updates" button that asks the GitHub releases of this app and offers the newest one without touching the user's data. Say the status of each (released, alpha, in development) as it is in https://github.com/Yasora-Labs/.github; never present a plan as a product. Reference: `web/src/memora/about.tsx` and `web/src/memora/update-notice.tsx` in YasMemora.

Use the shared jasmine mark as set out in [brand/family/README.md](../brand/family/README.md), inside the app and outside it.

## Release

- Every platform file attached, plain release notes that say what changed, whether installing over the old version keeps the data, and any warning the system will show.
- Publish as latest only after the automated install tests pass.

## Rules

- Claim nothing that was not checked.
- Keep the licence and credit of any project the tool is based on.
- Never commit databases, backups, keys, installers or personal data.
- Never force-push or rewrite history.
