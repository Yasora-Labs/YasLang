// Builds the downloadable learning packages from a clean copy of a collection (never the working one).
// Usage: node scripts/build-packages.ts <collection dir> <out dir>
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { Etude } from "../src/core/engine.ts";

const [source, out] = process.argv.slice(2);
if (!source || !out) throw new Error("usage: build-packages.ts <collection dir> <out dir>");

const VERSION = "3.1.1";
const LANGUAGES = [
  { code: "de", name: "German", deck: "Deutsch", source: "Reza Deutsch B2-C1", personal: "08 Persönliche Fehler" },
  { code: "en", name: "English", deck: "English", source: "Reza English B2-C1", personal: "08 Personal Corrections" },
];
// A level without content yet gets no package; the app lists it as coming.
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
// The English voice was trained on research-only data, so its recordings are never published.
const UNLICENSED_AUDIO = "rls3_en_";

const work = mkdtempSync(join(tmpdir(), "packs-"));
cpSync(source, work, { recursive: true });
const etude = await Etude.open(join(work, "etude.db"), { home: work });
for (const row of etude.db.all<{ id: string; fields: string }>("SELECT id, fields FROM items")) {
  const fields = JSON.parse(row.fields) as Record<string, string>;
  for (const k of Object.keys(fields)) if (String(fields[k]).includes(UNLICENSED_AUDIO)) fields[k] = "";
  etude.db.run("UPDATE items SET fields = ? WHERE id = ?", JSON.stringify(fields), row.id);
}

// The learner's own mistakes are private and never published.
for (const l of LANGUAGES) etude.deleteDeck(`${l.source}::${l.personal}`, { items: true });

// One deck tree per level ("Deutsch B2::01 Grammatik::Alltag"), without the owner's name. Item ids stay.
const PACKS: { id: string; language: string; name: string; deck: string; level: string }[] = [];
for (const l of LANGUAGES) {
  const rows = etude.db.all<{ id: string; deck: string; fields: string }>(
    "SELECT i.id, d.name AS deck, i.fields FROM items i JOIN decks d ON d.id = i.deck_id WHERE d.name LIKE ? || '::%'", l.source);
  const moves = new Map<string, string[]>();
  for (const row of rows) {
    const fields = JSON.parse(row.fields) as Record<string, string>;
    const path = row.deck.slice(l.source.length + 2).replace(/ B2–C1/g, "");
    const deck = `${l.deck} ${fields.Level}::${path}`;
    moves.set(deck, [...(moves.get(deck) ?? []), row.id]);
    fields.Category = fields.Category?.replace("B2–C1", fields.Level);
    fields.Source = "";
    etude.db.run("UPDATE items SET fields = ? WHERE id = ?", JSON.stringify(fields), row.id);
  }
  for (const [deck, ids] of [...moves].sort(([a], [b]) => a.localeCompare(b))) etude.moveItems(ids, deck);
  for (const level of LEVELS) {
    const deck = `${l.deck} ${level}`;
    if ([...moves.keys()].some((name) => name.startsWith(`${deck}::`)))
      PACKS.push({ id: `${l.code}-${level.toLowerCase()}`, language: l.code, name: `${l.name} ${level}`, deck, level });
  }
}

mkdirSync(out, { recursive: true });
function file(name: string, pack: object) {
  const data = gzipSync(JSON.stringify(pack), { level: 9 });
  writeFileSync(join(out, name), data);
  return { url: name, size: data.length, sha256: createHash("sha256").update(data).digest("hex") };
}

const packages = PACKS.map((p) => {
  const { mediaFiles = {}, ...pack } = etude.exportPack({ deck: p.deck, name: p.name });
  // Lists show the word being learned, not the record code in the first field.
  for (const type of (pack.types ?? []) as { name?: string; titleField?: string }[]) {
    type.name = type.name?.replace(/\bReza /, "");
    type.titleField = "Target";
  }
  const media = Object.entries(mediaFiles as Record<string, string>);
  // Sorted, so both languages share one voice file when they use the same recordings.
  const audio = Object.fromEntries(media.filter(([n]) => n.endsWith(".mp3")).sort(([a], [b]) => a.localeCompare(b)));
  const suspended = etude.db.all<{ item_id: string; face: string }>(
    "SELECT c.item_id, c.face FROM cards c JOIN items i ON i.id = c.item_id JOIN decks d ON d.id = i.deck_id WHERE c.suspended = 1 AND (d.name = ? OR d.name LIKE ? || '::%')",
    p.deck,
    p.deck,
  ).map((c) => [c.item_id, c.face]);
  const cards = etude.db.get<{ n: number }>("SELECT COUNT(*) AS n FROM cards WHERE item_id IN (SELECT i.id FROM items i JOIN decks d ON d.id = i.deck_id WHERE d.name = ? OR d.name LIKE ? || '::%')", p.deck, p.deck)!.n;
  const text = { ...pack, suspended, mediaFiles: Object.fromEntries(media.filter(([n]) => !n.endsWith(".mp3"))) };
  return {
    ...p,
    version: VERSION,
    units: pack.items.length,
    cards,
    minAppVersion: "1.1.0",
    credits: "German IPA from Wiktionary (CC BY-SA). English IPA from ipa-dict. German voice: Piper Thorsten (CC0).",
    ...file(`${p.id}-${VERSION}.ypack`, text),
    audio: { voice: "de", files: Object.keys(audio).length, ...file(`audio-de-${createHash("sha256").update(Object.keys(audio).join()).digest("hex").slice(0, 12)}.ypack`, { etude: "pack/1", mediaFiles: audio }) },
  };
});
writeFileSync(join(out, "manifest.json"), JSON.stringify({ schema: 1, packages }, null, 1) + "\n");
etude.db.sql.close?.();
rmSync(work, { recursive: true, force: true });
console.log(JSON.stringify(packages.map((p) => ({ id: p.id, units: p.units, cards: p.cards, size: p.size, audio: p.audio.size, audioFiles: p.audio.files }))));
