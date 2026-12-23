# Yasora Labs app marks

One jasmine for every product: the same five petals and golden heart. Each product has its own tile colour, petal treatment (`style`) and sign in the heart.

| Product | Style | Sign |
|---|---|---|
| Yasora Labs | plain: the parent mark | none |
| YasMemora | plain | open book |
| YasNava | swirl: petals turned, in motion | play |
| YasForma | fold: petals folded like paper | page |
| YasCareer | rise: one gold petal at the top | rising bars |
| YasGuard | shield around the flower | check |

## Adding a product

1. Add one entry to `products.json`: `id`, `name`, `tile`, `edge`, `petal`, `style`, `sign`, and `url` with `about` (English, German, Persian) once it has a public page.
2. Reuse a style and sign, or add one function to `make.mjs`.
3. Run `node brand/family/make.mjs` and check the mark at 48 px.

The About screen reads the same file, so the product appears there with its mark after the next release. Other apps copy `products.json` and the SVGs from here.

## Where each product uses its mark

- Inside the app: the top bar or navigation next to the name, the About screen, the start screen.
- Outside: app and launcher icons on every platform (with a maskable version for Android), installer, favicon, web manifest, README header and the repository social preview.
- On the About screen, the other products are listed with their marks.

Keep the tile's corner radius and the space around the flower. Do not redraw the petals, recolour the heart or add effects.
