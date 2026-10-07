import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeApostrophes, lower, fold, containsTerm, startsWithTerm } from "../js/text.js";

test("normalizeApostrophes turns typographic apostrophes into ASCII", () => {
  assert.equal(normalizeApostrophes("J’ai"), "J'ai");
  assert.equal(normalizeApostrophes(null), "");
});

test("fold lowercases and strips accents", () => {
  assert.equal(fold("Élève-Ingénieur J’ai CONÇU"), "eleve-ingenieur j'ai concu");
});

test("lower keeps accents", () => {
  assert.equal(lower("Passionné"), "passionné");
});

test("containsTerm matches whole terms only", () => {
  assert.equal(containsTerm("un profil passionné par", "passionné"), true);
  assert.equal(containsTerm("des profils passionnées", "passionné"), false);
  assert.equal(containsTerm("ce domaine me passionne", "passionné"), false);
  assert.equal(containsTerm("", "x"), false);
  assert.equal(containsTerm("abc", ""), false);
});

test("containsTerm escapes regular expression characters", () => {
  assert.equal(containsTerm("maîtrise du c++ moderne", "c++"), true);
});

test("startsWithTerm checks the opening words", () => {
  assert.equal(startsWithTerm("  j'ai développé une api", "j'ai développé"), true);
  assert.equal(startsWithTerm("j'ai développée", "j'ai développé"), false);
  assert.equal(startsWithTerm("conception d'une api", "j'ai développé"), false);
});
