import assert from "node:assert/strict";
import { test } from "node:test";
import { topicOf } from "../web/src/memora/icons.ts";

test("German and English names of a topic share one icon and colour", () => {
  for (const [de, en] of [["01 Grammatik B2–C1", "01 Grammar B2–C1"], ["Aktiver Wortschatz", "Active Vocabulary"], ["Redewendungen", "Idioms"], ["Satzbausteine", "Sentence Patterns"], ["Kollokationen", "Collocations"], ["Alltag und Beruf", "Everyday & Professional"], ["Gespräch und Vortrag", "Discourse & Presentations"], ["Persönliche Fehler", "Personal Corrections"], ["Familie", "Family"], ["Beruf & SAP", "Work & SAP"], ["Einladungen & Essen", "Dinner & Invitations"], ["Meine Fehler", "My Errors"], ["Vortrag & Diagramme", "Presentations & Charts"]]) {
    assert.deepEqual(topicOf(`A::${de}`), topicOf(`B::${en}`), `${de} / ${en}`);
  }
});

test("unrelated categories get different icons", () => {
  const icons = ["Grammar", "Active Vocabulary", "Idioms", "Sentence Patterns", "Collocations", "Everyday & Professional", "Discourse & Presentations", "Personal Corrections"].map((n) => topicOf(n).icon);
  assert.equal(new Set(icons).size, 8);
});
