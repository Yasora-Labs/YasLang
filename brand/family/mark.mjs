// The only drawing of the Yasora Labs marks. make.mjs writes each product's SVG from it, and
// brand/make_icons.mjs builds the YasMemora platform icons from the same shapes and colours.
import { readFileSync } from "node:fs";

export const WHITE = "#F8F9FF", GOLD = "#E9CA82";
// The YasNava jasmine, drawn in a 64 unit square: five petals with a shadow, a fold and a shine.
export const PETAL = "M32 33C23 27 15 14 22 6 28-1 42 3 44 12 46 21 37 30 32 33Z";
const TURNS = [0, 72, 144, 216, 288];
/** One filled sign per product, cut in the tile colour into the golden heart (108 unit square, centre 54,54). */
export const SIGNS = {
  book: "M53.2,50.2 C51,48.4 48.4,48 46,48.6 L46,58 C48.4,57.5 51,57.9 53.2,59.6 Z M54.8,50.2 C57,48.4 59.6,48 62,48.6 L62,58 C59.6,57.5 57,57.9 54.8,59.6 Z",
  play: "M50.5,47.5 L62,54 L50.5,60.5 Z",
  page: "M48,46 H56.5 L60,49.5 V62 H48 Z M50.5,52.5 V54 H57.5 V52.5 Z M50.5,56.5 V58 H57.5 V56.5 Z",
  briefcase: "M50,51 V47.5 H58 V51 H56.2 V49.3 H51.8 V51 Z M45.5,51 H62.5 V55 H45.5 Z M45.5,56.3 H62.5 V61.5 H45.5 Z",
  shield: "M54,45.5 L62,48.5 V54 C62,59 58.5,62 54,63.5 C49.5,62 46,59 46,54 V48.5 Z M54,50 a2.4,2.4 0 0,0 -1.2,4.5 L52,58.5 H56 L55.2,54.5 a2.4,2.4 0 0,0 -1.2,-4.5 Z",
};

export const PRODUCTS = JSON.parse(readFileSync(new URL("products.json", import.meta.url), "utf8"));

const PLACE = "translate(54 54) scale(1.42) translate(-32 -32)";
const SIGN_PLACE = "translate(54 54) scale(1.17) translate(-54 -54)";

/** One colour, flat: the heart is ringed off from the petals and the sign is a hole in it. */
function mono({ sign }) {
  const petals = TURNS.map((a) => `<path transform="rotate(${a} 32 32)" d="${PETAL}"/>`).join("");
  const hole = sign ? `<path transform="${SIGN_PLACE}" d="${SIGNS[sign]}" fill="#000" fill-rule="evenodd"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 14 84 84"><mask id="m"><rect width="108" height="108" fill="#fff"/><circle cx="54" cy="56" r="15" fill="#000"/></mask><mask id="s"><rect width="108" height="108" fill="#fff"/>${hole}</mask><g mask="url(#m)" fill="currentColor"><g transform="${PLACE}">${petals}</g></g><circle cx="54" cy="56" r="13" fill="currentColor" mask="url(#s)"/></svg>\n`;
}

/** `boxed: false` leaves only the flower, for a top bar, a background or a splash screen. */
export function svg(product, { boxed = true, flat = false } = {}) {
  const { id, tile, edge, sign } = product;
  if (sign && !SIGNS[sign]) throw new Error(`${id}: no sign called ${sign}; add it to SIGNS`);
  if (flat) return mono(product);
  const petal = TURNS.map((a) => `<g transform="rotate(${a} 32 32)">
<path d="${PETAL}" transform="translate(.9 1.6)" fill="#05030c" opacity=".38" filter="url(#blur)"/>
<path d="${PETAL}" fill="url(#p)" stroke="#fbf7ff" stroke-width=".35"/>
<path d="M32 33C37 30 46 21 44 12 43 6 38 3 33 3 40 10 40 22 32 33Z" fill="url(#fold)"/>
<path d="M31 29C25 23 19 15 22.5 8.5 24.500 5 29 3.500 32 4.500 25 9 25 19 31 29Z" fill="#fff" opacity=".75" filter="url(#soft)"/>
<path d="M32 30Q34.500 19 29.500 10" stroke="#a78bd0" stroke-width=".7" stroke-linecap="round" opacity=".55" fill="none"/></g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${boxed ? "-6 -6 76 76" : "0 0 64 64"}"><defs>
<radialGradient id="p" gradientUnits="userSpaceOnUse" cx="30" cy="12" r="27"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="#f3ebff"/><stop offset=".82" stop-color="#cbb0ee"/><stop offset="1" stop-color="#8f6fc4"/></radialGradient>
<linearGradient id="fold" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#8a68bf" stop-opacity="0"/><stop offset="1" stop-color="#8a68bf" stop-opacity=".45"/></linearGradient>
<radialGradient id="c" cx=".36" cy=".3" r=".8"><stop stop-color="#fffbe0"/><stop offset=".35" stop-color="#f7d98a"/><stop offset=".75" stop-color="#c9903f"/><stop offset="1" stop-color="#7d5320"/></radialGradient>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${tile}"/><stop offset="1" stop-color="#05060a"/></linearGradient>
<radialGradient id="glow"><stop stop-color="${edge}" stop-opacity=".45"/><stop offset="1" stop-color="${edge}" stop-opacity="0"/></radialGradient>
<filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.3"/></filter>
<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation=".9"/></filter></defs>
${boxed ? `<rect x="-6" y="-6" width="76" height="76" rx="17" fill="url(#bg)"/><circle cx="32" cy="30" r="36" fill="url(#glow)"/>
<rect x="-5.500" y="-5.500" width="75" height="75" rx="16.500" fill="none" stroke="#fff" stroke-opacity=".12"/>` : ""}${petal}
<circle cx="32.700" cy="33.600" r="10" fill="#1a0f05" opacity=".45" filter="url(#blur)"/><circle cx="32" cy="32" r="10" fill="url(#c)"/>
${sign ? `<path transform="translate(32.35 32.55) scale(.82) translate(-54 -54)" d="${SIGNS[sign]}" fill="#fff3c4" fill-rule="evenodd" opacity=".7"/><path transform="translate(32 32) scale(.82) translate(-54 -54)" d="${SIGNS[sign]}" fill="${tile}" fill-rule="evenodd"/>` : ""}
<ellipse cx="29" cy="26" rx="4.500" ry="2.200" transform="rotate(-25 29 26)" fill="#fff" opacity=".55" filter="url(#soft)"/></svg>` + "\n";
}
