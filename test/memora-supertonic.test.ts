import assert from "node:assert/strict";
import { it } from "node:test";
import { chunks, prepare } from "../web/src/memora/supertonic.ts";

it("prepares card text for the speech model", () => {
  assert.equal(prepare("über die Brücke, z. B. mit dem Rad", "de"), "<de>über die Brücke, zum Beispiel mit dem Rad.</de>".normalize("NFKD"));
  assert.equal(prepare("2:30 p.m.", "en"), "<en>2:30 PM.</en>");
  assert.deepEqual(chunks("One. Two. Three.", 10), ["One. Two.", "Three."]);
});
