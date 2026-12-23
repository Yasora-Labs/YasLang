import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { download, unpack } from "../web/src/memora/packages.ts";
import { Etude } from "../src/core/engine.ts";

const data = new Uint8Array(gzipSync(JSON.stringify({ etude: "pack/1", pad: Array.from({ length: 200_000 }, (_, i) => i) }), { level: 0 }));
const file = { url: "https://example.test/a.ypack", size: data.length, sha256: createHash("sha256").update(data).digest("hex") };
const memory = () => {
  const m = new Map<string, ArrayBuffer>();
  return { m, match: async (k: any) => (m.has(k) ? new Response(m.get(k)) : undefined), put: async (k: any, r: Response) => void m.set(k, await r.arrayBuffer()), delete: async (k: any) => m.delete(k) };
};

test("an interrupted download resumes from the parts it kept, and a damaged one is thrown away", async (t) => {
  let calls = 0;
  let fail = 2;
  let body = data;
  t.mock.method(globalThis, "fetch", async (_: string, init: RequestInit) => {
    if (++calls === fail) throw new Error("offline");
    const [, from, to] = /bytes=(\d+)-(\d+)/.exec((init.headers as Record<string, string>).Range)!;
    return new Response(body.slice(Number(from), Number(to) + 1), { status: 206 });
  });
  const store = memory();
  await assert.rejects(download(file, store), /offline/);
  assert.equal(store.m.size, 1);
  const bytes = await download(file, store);
  assert.deepEqual(bytes, data);
  assert.equal(calls, 1 + Math.ceil(data.length / 1048576), "the first part was not fetched again");
  assert.equal((await unpack(bytes) as any).etude, "pack/1");

  body = data.slice();
  body[100] ^= 1;
  fail = 0;
  const other = memory();
  await assert.rejects(download(file, other), /damaged/);
  assert.equal(other.m.size, 0);
});

test("a package update keeps progress, decks, media and suspended cards", async () => {
  const etude = await Etude.open(":memory:");
  const item = { id: "anki-x1", type: "basic", deck: "Lang::Topic", fields: { front: "a", back: "<audio src=\"/media/anki/a.mp3\"></audio>" } };
  const pack = { etude: "pack/1", decks: [{ name: "Lang::Topic", description: "new" }], items: [item], suspended: [["anki-x1", "front"]] };
  const face = () => etude.db.get<{ id: number; face: string; suspended: number }>("SELECT id, face, suspended FROM cards WHERE item_id = 'anki-x1'")!;
  etude.importPack(pack, { keep: true });
  pack.suspended = [["anki-x1", face().face]];
  etude.db.run("DELETE FROM items");
  etude.importPack(pack, { keep: true });
  assert.equal(face().suspended, 1);
  const first = face().id;

  etude.db.run("UPDATE cards SET suspended = 0");
  etude.updateDeck("Lang::Topic", { description: "mine" });
  const r = etude.importPack({ ...pack, items: [{ ...item, fields: { front: "b", back: "" } }] }, { keep: true });
  assert.equal(r.items.updated, 1);
  assert.equal(r.cardsCreated, 0);
  assert.deepEqual({ ...face() }.id, first);
  assert.equal(face().suspended, 0, "the learner's choice stays");
  const fields = JSON.parse(etude.db.get<{ fields: string }>("SELECT fields FROM items WHERE id = 'anki-x1'")!.fields);
  assert.equal(fields.front, "b");
  assert.match(fields.back, /a\.mp3/);
  assert.equal(etude.db.get<{ description: string }>("SELECT description FROM decks WHERE name = 'Lang::Topic'")!.description, "mine");
});

test("a package that regroups cards removes only the decks it emptied", async () => {
  const etude = await Etude.open(":memory:");
  const item = (id: string, deck: string) => ({ id, type: "basic", deck, fields: { front: id, back: "x" } });
  etude.importPack({ etude: "pack/1", items: [item("a", "Lang::Old::Topic"), item("b", "Lang::Mixed::Topic")] }, { keep: true });
  etude.upsertItem(item("own", "Lang::Mixed::Topic"));
  etude.ensureDeck("Lang::My empty one");
  etude.importPack({ etude: "pack/1", items: [item("a", "Lang::New::Topic"), item("b", "Lang::New::Topic")] }, { keep: true });
  const decks = etude.db.all<{ name: string }>("SELECT name FROM decks WHERE name LIKE 'Lang%' ORDER BY name").map((d) => d.name);
  assert.deepEqual(decks, ["Lang", "Lang::Mixed", "Lang::Mixed::Topic", "Lang::My empty one", "Lang::New", "Lang::New::Topic"]);
});

test("a package update keeps the learner's own tags", async () => {
  const etude = await Etude.open(":memory:");
  const item = { id: "ym-t1", type: "basic", deck: "Lang::Topic", fields: { front: "a", back: "b" } };
  etude.importPack({ etude: "pack/1", items: [item] }, { keep: true });
  etude.tagItems(["ym-t1"], ["important"], []);
  etude.importPack({ etude: "pack/1", items: [{ ...item, deck: "Lang::Other" }] }, { keep: true });
  assert.equal(etude.db.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_tags WHERE item_id = 'ym-t1' AND tag = 'important'")!.n, 1);
});
