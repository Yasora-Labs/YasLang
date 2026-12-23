// `node brand/family/make.mjs` writes <id>.svg for every product in products.json.
import { writeFileSync } from "node:fs";
import { PRODUCTS, svg } from "./mark.mjs";

for (const p of PRODUCTS) writeFileSync(new URL(`${p.id}.svg`, import.meta.url), svg(p));
