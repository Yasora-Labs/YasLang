// The only drawing of the Yasora Labs marks. make.mjs writes each product's SVG from it, and
// brand/make_icons.mjs builds the YasMemora platform icons from the same shapes and colours.
import { readFileSync } from "node:fs";

export const WHITE = "#F8F9FF", GOLD = "#E9CA82";
// Five identical petals in a 108 unit square. Every product uses all five, all white.
export const PETALS = [
  "M54,44 C37,36 43,19 54,13 C65,19 71,36 54,44 Z",
  "M63.5,50.9 C65.9,32.3 83.9,32.7 93,41.3 C90.7,53.6 76.4,64.6 63.5,50.9 Z",
  "M59.9,62.1 C78.3,58.6 83.5,75.8 78.1,87.2 C65.7,88.8 50.8,78.6 59.9,62.1 Z",
  "M48.1,62.1 C57.2,78.6 42.3,88.8 29.9,87.2 C24.5,75.8 29.7,58.6 48.1,62.1 Z",
  "M44.5,50.9 C31.6,64.6 17.3,53.6 15,41.3 C24.1,32.7 42.1,32.3 44.5,50.9 Z",
];
export const HEART = "M54,42.5 a11.5,11.5 0 1,1 -0.01,0 Z";
/** One filled sign per product, cut in the tile colour into the golden heart. */
export const SIGNS = {
  book: "M53.2,50.2 C51,48.4 48.4,48 46,48.6 L46,58 C48.4,57.5 51,57.9 53.2,59.6 Z M54.8,50.2 C57,48.4 59.6,48 62,48.6 L62,58 C59.6,57.5 57,57.9 54.8,59.6 Z",
  play: "M50.5,47.5 L62,54 L50.5,60.5 Z",
  page: "M48,46 H56.5 L60,49.5 V62 H48 Z M50.5,52.5 V54 H57.5 V52.5 Z M50.5,56.5 V58 H57.5 V56.5 Z",
  bars: "M46.5,61 V56 H50.5 V61 Z M52,61 V51.5 H56 V61 Z M57.5,61 V47 H61.5 V61 Z",
  check: "M46,54.5 L49,51.5 L52.5,55 L59.5,47.8 L62.5,50.8 L52.5,61 Z",
};

export const PRODUCTS = JSON.parse(readFileSync(new URL("products.json", import.meta.url), "utf8"));

/** `tile: false` leaves only the flower, cropped close, for a top bar or a splash screen. */
export function svg({ id, tile, edge, sign }, { boxed = true } = {}) {
  if (sign && !SIGNS[sign]) throw new Error(`${id}: no sign called ${sign}; add it to SIGNS`);
  const petals = PETALS.map((d) => `<path d="${d}" fill="${WHITE}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>`).join("");
  const heart = `<path d="${HEART}" fill="${GOLD}"/>${sign ? `<path d="${SIGNS[sign]}" fill="${tile}" fill-rule="evenodd"/>` : ""}`;
  const box = boxed ? `<rect width="108" height="108" rx="24" fill="${tile}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${boxed ? "0 0 108 108" : "10 8 88 88"}">${box}${petals}${heart}</svg>\n`;
}
