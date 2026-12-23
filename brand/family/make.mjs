// One jasmine for every Yasora Labs product. products.json is the only list: add a product there and run
// `node brand/family/make.mjs`, which writes <id>.svg next to this file.
import { readFileSync, writeFileSync } from "node:fs";

const PETAL = "M54,44 C37,36 43,19 54,13 C65,19 71,36 54,44 Z";
const HALF = "M54,44 C37,36 43,19 54,13 Z";

// Drawn around the middle of the flower (54,54) for a heart of radius 15.
const SIGNS = {
  book: () => '<path d="M53,49.5 C50.2,47 46.8,46.6 43.8,47.4 V59.6 C46.8,58.9 50.2,59.4 53,61.6 Z M55,49.5 C57.8,47 61.2,46.6 64.2,47.4 V59.6 C61.2,58.9 57.8,59.4 55,61.6 Z"/>',
  play: () => '<path d="M50,46 L64,54 L50,62 Z" stroke-width="3" stroke-linejoin="round"/>',
  page: () => '<path d="M46.5,43.5 H56.5 L62.5,49.5 V64.5 H46.5 Z" stroke-width="1.5" stroke-linejoin="round"/><path d="M50,53 H59 M50,57 H59 M50,61 H55.5" fill="none" stroke="#e9ca82" stroke-width="2"/>',
  steps: () => '<path d="M44.5,63 V57 H50 V63 Z M51.25,63 V51.5 H56.75 V63 Z M58,63 V45 H63.5 V63 Z" stroke-width="1" stroke-linejoin="round"/>',
  check: (tile) => `<path d="M45.5,54.5 L51.5,60.5 L63,48" fill="none" stroke="${tile}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
};

const petal = (p, angle, i) => {
  const gold = p.style === "rise" && i === 0;
  const turn = p.style === "swirl" ? ` rotate(24 54 30)` : "";
  const shape = `<path d="${PETAL}" fill="${gold ? "#e9ca82" : p.petal}" stroke="${gold ? "#e9ca82" : p.edge}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const fold = p.style === "fold" ? `<path d="${HALF}" fill="${p.edge}"/>` : "";
  return `<g transform="rotate(${angle} 54 54)${turn}">${shape}${fold}</g>`;
};

for (const p of JSON.parse(readFileSync(new URL("products.json", import.meta.url), "utf8"))) {
  if (p.sign && !SIGNS[p.sign]) throw new Error(`${p.id}: no sign called ${p.sign}; add it to SIGNS`);
  const ring = p.style === "shield" ? `<path d="M54,7 L95,20 V52 C95,77 78,93 54,101 C30,93 13,77 13,52 V20 Z" fill="none" stroke="${p.edge}" stroke-width="3" stroke-linejoin="round"/>` : "";
  const flower = [0, 72, 144, 216, 288].map((a, i) => petal(p, a, i)).join("");
  const scaled = p.style === "shield" ? `<g transform="translate(54 53) scale(0.82) translate(-54 -54)">` : "<g>";
  const heart = `<circle cx="54" cy="54" r="15" fill="#e9ca82"/>${p.sign ? `<g fill="${p.tile}" stroke="${p.tile}" stroke-width="0">${SIGNS[p.sign](p.tile)}</g>` : ""}`;
  writeFileSync(new URL(`${p.id}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><rect width="108" height="108" rx="24" fill="${p.tile}"/>${ring}${scaled}${flower}${heart}</g></svg>\n`);
}
