import { due } from "../web/src/memora/ask.ts";
import { newer } from "../web/src/memora/newer.ts";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readContent } from "../scripts/content.ts";

test("every content line is complete and no card repeats within a level", () => {
  const dir = join(import.meta.dirname, "..", "yaslang", "content");
  const levels = new Map<string, ReturnType<typeof readContent>>();
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".txt"))) {
    const level = name.split("-")[0]!;
    levels.set(level, [...(levels.get(level) ?? []), ...readContent(readFileSync(join(dir, name), "utf8"))]);
  }
  assert.ok(levels.size);
  for (const [level, rows] of levels) {
    for (const lang of ["de", "en"] as const) assert.equal(new Set(rows.map((r) => r[lang].toLowerCase())).size, rows.length, `${level} repeats a ${lang} card`);
  }
});

test("every category has an icon and the generated icon module is current", async () => {
  const { topicIcons } = await import("../scripts/gen-topic-icons.ts");
  assert.equal(readFileSync(join(import.meta.dirname, "..", "web", "src", "memora", "topic-icons.tsx"), "utf8"), topicIcons());
});

test("a category a learner names like an object property gets no drawing", () => {
  assert.match(readFileSync(join(import.meta.dirname, "..", "web", "src", "memora", "topic-icons.tsx"), "utf8"), /Object\.hasOwn\(ICONS, name\)/);
});

test("no two categories share an icon", () => {
  const icons = readFileSync(join(import.meta.dirname, "..", "yaslang", "content", "topics.md"), "utf8").split("\n").filter((l) => /^(## |- )/.test(l)).map((l) => l.split("|").at(-1)!.trim());
  assert.deepEqual(icons.filter((icon, i) => icons.indexOf(icon) !== i), []);
});

test("content files use only the categories of topics.md", () => {
  const dir = join(import.meta.dirname, "..", "yaslang", "content");
  const known = new Set(readFileSync(join(dir, "topics.md"), "utf8").split("\n").filter((l) => /^(## |- )/.test(l)).map((l) => l.replace(/^(## |- )/, "").split("|")[0]!.trim()));
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".txt")))
    for (const row of readContent(readFileSync(join(dir, name), "utf8"))) for (const used of [row.areas[0], row.topics[0]]) assert.ok(known.has(used), `${name}: ${used}`);
});

test("the pages deploy and the app build carry the same packages", () => {
  const root = join(import.meta.dirname, "..");
  const tag = (file: string) => /packages-v[\d.]+/.exec(readFileSync(join(root, file), "utf8"))![0].replace(/\.$/, "");
  assert.equal(tag("scripts/fetch-packs.ts"), tag(".github/workflows/pages.yml"));
});

test("the app knows its own version, or packages would call it too old", () => {
  const root = join(import.meta.dirname, "..");
  const built = /versionName "([^"]+)"/.exec(readFileSync(join(root, "android", "app", "build.gradle"), "utf8"))![1]!;
  assert.match(readFileSync(join(root, "web", "src", "memora", "packages.ts"), "utf8"), new RegExp(`APP_VERSION = "${built}"`));
});

test("a release tag is offered only when it is later than the app", () => {
  assert.ok(newer("v1.4.10", "1.4.9"));
  assert.ok(!newer("1.4.9", "1.4.9"));
  assert.ok(!newer("1.4", "1.4.9"));
});

test("the rating question waits, comes back, and stops for good", () => {
  assert.ok(!due(null, 10), "not on a new install");
  assert.ok(!due("20", 10));
  assert.ok(due("5", 10));
  assert.ok(!due("never", 10));
});
