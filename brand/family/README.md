# Yasora Labs app marks

One jasmine for every product: five identical white petals and a golden heart. Only two things differ: the hue of the tile and petal edge (same saturation and lightness for all, see `products.json`) and the sign in the heart. Never colour a single petal differently.

| Product | Sign |
|---|---|
| Yasora Labs | none: the parent mark |
| YasMemora | open book |
| YasNava | play |
| YasForma | page |
| YasCareer | rising bars |
| YasGuard | check |

## The one place

This folder (`brand/family` in Yasora-Labs/YasMemora, public) is the only home of the marks. No other repository draws or edits a logo.

- Every build takes the mark with `get.sh <id> <destination.svg>` (add `mark` for the flower without its tile) and never keeps its own drawing. On this Mac the folder is also at `~/Developer/YasoraLabs/shared/brand`.
- `mark.mjs` holds the shapes and signs, `products.json` the colours and the product list, `<id>.svg` is the result of `node brand/family/make.mjs`.
- Every other app's icon step downloads its mark at build time from `https://raw.githubusercontent.com/Yasora-Labs/YasMemora/main/brand/family/<id>.svg` and generates all platform sizes from that file (launcher, maskable, installer, favicon, in-app). Stop the build if the download fails or is not an SVG.
- YasMemora itself: `node brand/make_icons.mjs` imports `mark.mjs`.
- To change a logo, change it here, run the two commands, commit; each app picks it up at its next build.

## Adding a product

1. Add one entry to `products.json`: `id`, `name`, `tile`, `edge`, `sign`, and `url` with `about` (English, German, Persian) once it has a public page.
2. Reuse a sign or add one path to `SIGNS` in `mark.mjs`.
3. Run `node brand/family/make.mjs` and check the mark at 48 px.

The About screen reads the same file, so the product appears there with its mark after the next release.

## Where each product uses its mark

- Inside the app: the top bar or navigation next to the name, the About screen, the start screen.
- Outside: app and launcher icons on every platform (with a maskable version for Android), installer, favicon, web manifest, README header and the repository social preview.
- On the About screen, the other products are listed with their marks.

Keep the tile's corner radius and the space around the flower. Do not redraw the petals, recolour the heart or add effects.
- After changing a mark: `node brand/family/make.mjs && sh brand/family/sync.sh`, then review and push each repository.
