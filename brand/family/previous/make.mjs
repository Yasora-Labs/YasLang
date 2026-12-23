// `node brand/family/make.mjs` writes <id>.svg (app icon) and <id>-mark.svg (flower only) for every product.
import { writeFileSync } from "node:fs";
import { PRODUCTS, svg } from "./mark.mjs";

for (const p of PRODUCTS) {
  writeFileSync(new URL(`${p.id}.svg`, import.meta.url), svg(p));
  writeFileSync(new URL(`${p.id}-mark.svg`, import.meta.url), svg(p, { boxed: false }));
}
