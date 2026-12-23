// Builds the downloadable learning packages from a clean copy of a collection (never the working one).
// Usage: node scripts/build-packages.ts <collection dir> <voices dir> <out dir>
// <voices dir> holds, in supertonic/, the files of https://huggingface.co/Supertone/supertonic-3
// (onnx/, voice_styles/ and LICENSE). Cards carry no recordings: the app reads them aloud.
// Levels written for this app are text files in yaslang/content.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";
import { Etude } from "../src/core/engine.ts";
import { readContent, readTopics } from "./content.ts";

const [source, voicesDir, out] = process.argv.slice(2);
if (!source || !voicesDir || !out) throw new Error("usage: build-packages.ts <collection dir> <voices dir> <out dir>");

const VERSION = "3.9.0";
const MIN_APP = "1.4.9";
// Voices need the app that has their engine.
const VOICE_APP = "1.4.0";
// Changes only with the voice files, so a card update does not ask for them again.
const VOICES_VERSION = "3.2.0";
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

// The learner's cards move into the app's categories (yaslang/user-cards.json, by card number, which
// both courses share). Item ids stay, so review history stays.
const content = join(import.meta.dirname, "..", "yaslang", "content");
const tree = readTopics(readFileSync(join(content, "topics.md"), "utf8"));
const placed = new Map(Object.entries(JSON.parse(readFileSync(join(content, "..", "user-cards.json"), "utf8")) as Record<string, number[]>).flatMap(([topic, cards]) => cards.map((card) => [card, tree.get(topic)!] as const)));
// Persian for those cards, by card number: the word, then its three examples. The study screen hides it on request.
const persian = JSON.parse(readFileSync(join(content, "..", "user-cards-fa.json"), "utf8")) as Record<string, string[]>;
const fa = (text: string) => `<div class="e-muted" dir="auto">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`;
/** A word with or without its article is the same card. */
const bare = (text: string) => text.toLowerCase().replace(/^(der|die|das|the|to) /, "").replace(/[.!?…]+$/, "").trim();
const run = promisify(execFile);
/** Automatic IPA (espeak-ng must be installed on the machine that builds the packages). */
async function ipa(text: string, lang: string): Promise<string> {
  const plain = text.replace(/<[^>]*>/g, " ").replace(/[*_`]/g, "").trim();
  const { stdout } = await run("espeak-ng", ["-v", lang === "de" ? "de" : "en-us", "-q", "--ipa", "--", plain]);
  const said = stdout.split("\n").map((line) => line.trim()).filter(Boolean).join(" ");
  if (!said) throw new Error(`no IPA for ${text}`);
  return `[${said}]`;
}
const taken = new Set<string>();
const PACKS: { id: string; language: string; name: string; deck: string; level: string }[] = [];
for (const [i, l] of LANGUAGES.entries()) {
  const rows = etude.db.all<{ id: string; fields: string }>(
    "SELECT i.id, i.fields FROM items i JOIN decks d ON d.id = i.deck_id WHERE d.name LIKE ? || '::%'", l.source);
  const moves = new Map<string, string[]>();
  for (const row of rows) {
    const fields = JSON.parse(row.fields) as Record<string, string>;
    const place = placed.get(Number(fields.ID?.split("-").at(-1)));
    if (!place) throw new Error(`no category for card ${fields.ID}`);
    const deck = `${l.deck} ${fields.Level}::${place.areas[i]}::${place.topics[i]}`;
    moves.set(deck, [...(moves.get(deck) ?? []), row.id]);
    taken.add(`${l.code} ${fields.Level} ${bare(fields.Target ?? "")}`);
    fields.Category = place.areas[i]!;
    fields.Topic = place.topics[i]!;
    fields.Source = "";
    const translated = persian[Number(fields.ID!.split("-").at(-1))];
    if (!translated) throw new Error(`no Persian for card ${fields.ID}`);
    for (const [n, field] of ["Meaning", "Example1EN", "Example2EN", "Example3EN"].entries()) if (fields[field]) fields[field] += fa(translated[n]!);
    if (!fields.IPA) Object.assign(fields, { IPA: await ipa(fields.Target!, l.code), PhoneticSource: "" });
    etude.db.run("UPDATE items SET fields = ? WHERE id = ?", JSON.stringify(fields), row.id);
  }
  for (const [deck, ids] of [...moves].sort(([a], [b]) => a.localeCompare(b))) etude.moveItems(ids, deck);
  for (const level of LEVELS) {
    const deck = `${l.deck} ${level}`;
    if ([...moves.keys()].some((name) => name.startsWith(`${deck}::`)))
      PACKS.push({ id: `${l.code}-${level.toLowerCase()}`, language: l.code, name: `${l.name} ${level}`, deck, level });
  }
}

// A card moved to another level keeps the id it was born with, so its review history stays.
const born = JSON.parse(readFileSync(join(content, "..", "first-level.json"), "utf8")) as Record<string, string>;
// One sentence in three languages serves both courses: each shows its own language first.
const written = new Set<string>();
const cards: (() => Promise<() => void>)[] = [];
for (const name of readdirSync(content).filter((f) => f.endsWith(".txt")).sort()) {
  const level = name.split("-")[0]!.toUpperCase();
  for (const { areas, topics, de, en, fa } of readContent(readFileSync(join(content, name), "utf8"))) {
    for (const [i, l] of LANGUAGES.entries()) {
      const [front, back] = i ? [en, de] : [de, en];
      // The learner's own card has examples and more; the written twin is left out.
      const first = born[`${level.toLowerCase()}|${topics[0]}|${de}`] ?? level.toLowerCase();
      if (taken.has(`${l.code} ${level} ${bare(front)}`) || taken.has(`${l.code} ${first.toUpperCase()} ${bare(front)}`)) continue;
      const id = `ym-${first}-${l.code}-${createHash("sha256").update(`${topics[i]}|${front}`).digest("hex").slice(0, 12)}`;
      const [lang, langBack] = i ? ["en", "de"] : ["de", "en"];
      cards.push(async () => {
        const fields = { front, back, extra: fa, ipa: await ipa(front, lang!), ipaBack: await ipa(back, langBack!), lang: lang!, langBack: langBack!, level, category: areas[i]!, topic: topics[i]! };
        return () => etude.upsertItem({ id, type: "basic", deck: `${l.deck} ${level}::${areas[i]}::${topics[i]}`, fields });
      });
      if (!PACKS.some((p) => p.id === `${l.code}-${level.toLowerCase()}`)) PACKS.push({ id: `${l.code}-${level.toLowerCase()}`, language: l.code, name: `${l.name} ${level}`, deck: `${l.deck} ${level}`, level });
      written.add(`${l.code}-${level}`);
    }
  }
}
// espeak-ng runs once per line, several at a time; the order of the cards is kept.
for (let at = 0; at < cards.length; at += 12) for (const add of await Promise.all(cards.slice(at, at + 12).map((card) => card()))) add();
// Every level carries the folders planned for it, also the ones without cards yet.
const filled = new Set(PACKS.map((p) => p.level));
/** An export leaves out decks without cards, so an empty level names its folders itself. */
const folders = new Map<string, { name: string }[]>();
for (const [i, l] of LANGUAGES.entries()) for (const [at, level] of LEVELS.entries()) {
  for (const { areas, topics, levels } of tree.values()) {
    const [from = "", to = from] = levels.split("-");
    if (at < LEVELS.indexOf(from) || at > LEVELS.indexOf(to)) continue;
    const name = `${l.deck} ${level}::${areas[i]}::${topics[i]}`;
    etude.ensureDeck(name);
    const id = `${l.code}-${level.toLowerCase()}`;
    folders.set(id, [...(folders.get(id) ?? []), { name }]);
  }
  if (!filled.has(level)) PACKS.push({ id: `${l.code}-${level.toLowerCase()}`, language: l.code, name: `${l.name} ${level}`, deck: `${l.deck} ${level}`, level });
}
PACKS.sort((a, b) => a.id.localeCompare(b.id));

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
  for (const type of (pack.types ?? []) as { id?: string; name?: string; titleField?: string; prepare?: string }[]) {
    if (!type.id?.startsWith("anki-")) continue;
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
  const text = { ...pack, decks: [...(pack.decks ?? []), ...(folders.get(p.id) ?? []).filter((f) => !(pack.decks as { name: string }[] | undefined)?.some((d) => d.name === f.name))], suspended, mediaFiles };
  return {
    ...p,
    version: VERSION,
    units: pack.items.length,
    cards,
    minAppVersion: MIN_APP,
    credits: (written.has(`${p.language}-${p.level}`) ? "Written for YasMemora." : "") + (p.level === "B2" || p.level === "C1" ? " German IPA from Wiktionary (CC BY-SA). English IPA from ipa-dict." : "") + " Voices: Supertonic 3 by Supertone (OpenRAIL-M).",
    ...file(`${p.id}-${VERSION}.ypack`, text),
  };
});
const supertonicParts = (style: string) =>
  Object.fromEntries(
    Object.entries({ duration: "onnx/duration_predictor.onnx", encoder: "onnx/text_encoder.onnx", estimator: "onnx/vector_estimator.onnx", vocoder: "onnx/vocoder.onnx", settings: "onnx/tts.json", indexer: "onnx/unicode_indexer.json", style: `voice_styles/${style}.json` })
      .map(([part, path]) => [part, raw(`supertonic-${path.split("/")[1]}`, readFileSync(join(voicesDir, "supertonic", path)))]),
  );
// One voice reads both languages; it is listed under each. `model` and `config` are for 1.3 apps,
// which list these voices and ask to be updated.
const voices = (["de", "en"] as const).flatMap((language) =>
  ([["F1", "female"], ["M1", "male"]] as const).map(([style, gender]) => {
    const parts = supertonicParts(style);
    return { id: `${language}-supertonic-${style.toLowerCase()}`, language, name: `Supertonic ${style}`, gender, version: VOICES_VERSION, minAppVersion: VOICE_APP, model: parts.estimator, config: parts.settings, parts };
  }),
);
cpSync(join(voicesDir, "supertonic", "LICENSE"), join(out, "supertonic-LICENSE.txt"));
writeFileSync(join(out, "manifest.json"), JSON.stringify({ schema: 1, packages, voices }, null, 1) + "\n");
etude.db.sql.close?.();
rmSync(work, { recursive: true, force: true });
console.log(JSON.stringify({ packages: packages.map((p) => ({ id: p.id, units: p.units, cards: p.cards, size: p.size })), voices: voices.map((v) => ({ id: v.id, size: v.model.size })) }));
