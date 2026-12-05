import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeText, typography, needsUnicodeEngine, downgrade, describeChanges, uniqueChanges, MATH_SYMBOLS } from "../unicode.js";

test("normalizeText keeps French typography and removes what cannot be printed", () => {
  assert.deepEqual(normalizeText("2\u202F000 utilisateurs"), { text: "2\u00A0000 utilisateurs", changes: [] });
  assert.deepEqual(normalizeText("mot\u200Bcolle\u00AD"), { text: "motcolle", changes: [] });
  assert.equal(normalizeText("Te\u0301le\u0301com").text, "Télécom");
  assert.equal(normalizeText("gain de 5\u2212 2 et non\u2011bloquant").text, "gain de 5- 2 et non-bloquant");
  const cleaned = normalizeText("● Tâche ✅ faite");
  assert.equal(cleaned.text, "- Tâche faite");
  assert.deepEqual(cleaned.changes.map((item) => [item.code, item.action, item.by]), [["U+25CF", "remplacé", "-"], ["U+2705", "retiré", ""]]);
  assert.deepEqual(normalizeText(null), { text: "", changes: [] });
});

test("typography ties a number to its unit and spaces French quotation marks", () => {
  assert.equal(typography("de 12 ms à 3 ms, 40 % et 2 Go"), "de 12\u00A0ms à 3\u00A0ms, 40\u00A0% et 2\u00A0Go");
  assert.equal(typography("12 mois, 3 jours"), "12 mois, 3 jours");
  assert.equal(typography("le mot « ici »"), "le mot «\u00A0ici\u00A0»");
  assert.equal(typography("the word « here » at 12 ms", "en"), "the word « here » at 12\u00A0ms");
  assert.equal(typography(null), "");
});

test("needsUnicodeEngine spots Latin letters outside the classic fonts", () => {
  assert.equal(needsUnicodeEngine("Élève à Noël, cœur, Łukasz Šimić, Ștefan"), false);
  assert.equal(needsUnicodeEngine("Nguyễn Thị Hương"), true);
  assert.equal(needsUnicodeEngine("陈伟 et Ω"), false);
});

test("downgrade spells refused letters in plain ASCII and removes the rest", () => {
  const { text, changes } = downgrade("Nguyễn 陈 Đỗ", [0x1EC5, 0x9648, 0x110, 0x1ED7]);
  assert.equal(text, "Nguyen  Do");
  assert.deepEqual(changes.map((item) => [item.char, item.by]), [["ễ", "e"], ["陈", ""], ["Đ", "D"], ["ỗ", "o"]]);
  assert.deepEqual(downgrade("Camille", [0x1EC5]), { text: "Camille", changes: [] });
});

test("describeChanges explains each change once, in French", () => {
  const changes = [...normalizeText("✅ fait ✅").changes, ...downgrade("ễ", [0x1EC5]).changes];
  assert.equal(uniqueChanges(changes).length, 2);
  assert.deepEqual(describeChanges(changes), [
    "Caractère « ✅ » (U+2705) retiré : il ne s'imprime pas.",
    "Caractère « ễ » (U+1EC5) remplacé par « e »."
  ]);
  assert.equal(MATH_SYMBOLS.get(0x2264), "\\leq");
});
