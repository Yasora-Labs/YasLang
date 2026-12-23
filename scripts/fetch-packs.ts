// Puts the learning packages into web/public/packs, so every build carries the cards and installs them on first start.
// Voices are too large for that and stay a download. Nothing here is committed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RELEASE = "https://github.com/Yasora-Labs/YasMemora/releases/download/packages-v3.8.1";
// The list of that release, pinned: change both together.
const DIGEST = "8b016f0dec5f3f4a36979a7db8548430847bfae36b0f7b1ee2f20c1d3964b98e";
const out = join(import.meta.dirname, "..", "web", "public", "packs");
const hash = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");
async function get(name: string): Promise<Uint8Array> {
  const res = await fetch(`${RELEASE}/${name}`);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

mkdirSync(out, { recursive: true });
const listed = await get("manifest.json");
if (hash(listed) !== DIGEST) throw new Error("manifest.json: checksum mismatch");
const { schema, packages } = JSON.parse(new TextDecoder().decode(listed)) as { schema: number; packages: { url: string; sha256: string }[] };
for (const p of packages) {
  if (!/^[a-z0-9][a-z0-9._-]*\.ypack$/.test(p.url)) throw new Error(`${p.url}: not a package name`);
  const path = join(out, p.url);
  if (existsSync(path) && hash(readFileSync(path)) === p.sha256) continue;
  const data = await get(p.url);
  if (hash(data) !== p.sha256) throw new Error(`${p.url}: checksum mismatch`);
  writeFileSync(path, data);
}
writeFileSync(join(out, "manifest.json"), JSON.stringify({ schema, packages }));
