// Builds the downloadable learning packages from a clean copy of a collection (never the working one).
// Usage: node scripts/build-packages.ts <collection dir> <voices dir> <out dir>
// <voices dir> holds the Piper models (.onnx and .onnx.json) named below. Cards carry no recordings: the app reads them aloud.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { Etude } from "../src/core/engine.ts";

const [source, voicesDir, out] = process.argv.slice(2);
if (!source || !voicesDir || !out) throw new Error("usage: build-packages.ts <collection dir> <voices dir> <out dir>");

const VERSION = "3.2.0";
const MIN_APP = "1.3.0";
const VOICES = [
  { id: "de-thorsten", language: "de", name: "Thorsten", gender: "male", model: "de_DE-thorsten-medium" },
  { id: "de-mls-f1", language: "de", name: "Anna", gender: "female", model: "de_DE-mls-medium", speaker: 19 },
  { id: "de-mls-f2", language: "de", name: "Lena", gender: "female", model: "de_DE-mls-medium", speaker: 26 },
  { id: "de-mls-m", language: "de", name: "Jonas", gender: "male", model: "de_DE-mls-medium", speaker: 1 },
  { id: "en-ljspeech", language: "en", name: "Linda (US)", gender: "female", model: "en_US-ljspeech-high" },
  { id: "en-cori", language: "en", name: "Cori (UK)", gender: "female", model: "en_GB-cori-high" },
  { id: "en-norman", language: "en", name: "Norman (US)", gender: "male", model: "en_US-norman-medium" },
  { id: "en-john", language: "en", name: "John (US)", gender: "male", model: "en_US-john-medium" },
];
const LANGUAGES = [
  { code: "de", name: "German", deck: "Deutsch", source: "Reza Deutsch B2-C1", personal: "08 Persönliche Fehler" },
  { code: "en", name: "English", deck: "English", source: "Reza English B2-C1", personal: "08 Personal Corrections" },
];
// A level without content yet gets no package; the app lists it as coming.
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const work = mkdtempSync(join(tmpdir(), "packs-"));
cpSync(source, work, { recursive: true });
const etude = await Etude.open(join(work, "etude.db"), { home: work });
// The learner's own mistakes are private and never published.
for (const l of LANGUAGES) etude.deleteDeck(`${l.source}::${l.personal}`, { items: true });

// No recordings: an empty audio field makes the template ask for speech instead.
for (const row of etude.db.all<{ id: string; fields: string }>("SELECT id, fields FROM items")) {
  const fields = JSON.parse(row.fields) as Record<string, string>;
  for (const [k, value] of Object.entries(fields)) if (/\.mp3/.test(String(value))) fields[k] = "";
  etude.db.run("UPDATE items SET fields = ? WHERE id = ?", JSON.stringify(fields), row.id);
}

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
  return raw(name, gzipSync(JSON.stringify(pack), { level: 9 }));
}
function raw(name: string, data: Uint8Array) {
  writeFileSync(join(out, name), data);
  return { url: name, size: data.length, sha256: createHash("sha256").update(data).digest("hex") };
}

const packages = PACKS.map((p) => {
  const { mediaFiles = {}, ...pack } = etude.exportPack({ deck: p.deck, name: p.name });
  // Lists show the word being learned, not the record code in the first field.
  for (const type of (pack.types ?? []) as { name?: string; titleField?: string; prepare?: string }[]) {
    // These types were converted before {{tts}} became a speak button.
    type.prepare = type.prepare?.replace("  out = out.replace(/\\{\\{hint:", () => `  out = out.replace(/\\{\\{tts ([a-z]{2})[^:{}]*:([^{}]+?)\\}\\}/g, function (m, lang, name) {
    var text = plain(field(String(name).trim()));
    return text ? '<button type="button" class="anki-tts" data-say="' + esc(text) + '" data-lang="' + lang + '">🔊</button>' : "";
  });
  out = out.replace(/\\{\\{hint:`);
    if (!type.prepare?.includes("data-say")) throw new Error(`no speak buttons in ${type.name}`);
    type.name = type.name?.replace(/\bReza /, "");
    type.titleField = "Target";
  }
  const suspended = etude.db.all<{ item_id: string; face: string }>(
    "SELECT c.item_id, c.face FROM cards c JOIN items i ON i.id = c.item_id JOIN decks d ON d.id = i.deck_id WHERE c.suspended = 1 AND (d.name = ? OR d.name LIKE ? || '::%')",
    p.deck,
    p.deck,
  ).map((c) => [c.item_id, c.face]);
  const cards = etude.db.get<{ n: number }>("SELECT COUNT(*) AS n FROM cards WHERE item_id IN (SELECT i.id FROM items i JOIN decks d ON d.id = i.deck_id WHERE d.name = ? OR d.name LIKE ? || '::%')", p.deck, p.deck)!.n;
  const text = { ...pack, suspended, mediaFiles };
  return {
    ...p,
    version: VERSION,
    units: pack.items.length,
    cards,
    minAppVersion: MIN_APP,
    credits: "German IPA from Wiktionary (CC BY-SA). English IPA from ipa-dict. Voices: Piper; Thorsten (CC0), MLS (CC BY 4.0), LJSpeech, Cori, Norman, John (public domain).",
    ...file(`${p.id}-${VERSION}.ypack`, text),
  };
});
const voices = VOICES.map(({ model, ...v }) => ({
  ...v,
  version: VERSION,
  minAppVersion: MIN_APP,
  model: raw(`${model}.onnx`, readFileSync(join(voicesDir, `${model}.onnx`))),
  config: raw(`${model}.onnx.json`, readFileSync(join(voicesDir, `${model}.onnx.json`))),
}));
writeFileSync(join(out, "manifest.json"), JSON.stringify({ schema: 1, packages, voices }, null, 1) + "\n");
etude.db.sql.close?.();
rmSync(work, { recursive: true, force: true });
console.log(JSON.stringify({ packages: packages.map((p) => ({ id: p.id, units: p.units, cards: p.cards, size: p.size })), voices: voices.map((v) => ({ id: v.id, size: v.model.size })) }));
