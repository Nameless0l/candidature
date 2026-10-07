import { test } from "node:test";
import assert from "node:assert/strict";
import { fold, lower } from "../js/text.js";
import { DOMAINS, DOMAIN_LABELS, DEFAULT_COLOR, COLOR_SWATCHES, BANNED_WORDS, BANNED_PHRASES, BANNED_OPENINGS, SOLE_AUTHORSHIP, rulesForPrompt, letterRulesForPrompt } from "../js/rules.js";

test("folded rule lists are stored folded", () => {
  for (const term of [...BANNED_PHRASES, ...BANNED_OPENINGS, ...SOLE_AUTHORSHIP]) assert.equal(fold(term), term);
});

test("banned words are lowercase with accents", () => {
  for (const term of BANNED_WORDS) assert.equal(lower(term), term);
  assert.ok(BANNED_WORDS.includes("passionné"));
});

test("every domain has a French label", () => {
  for (const domain of DOMAINS) assert.ok(DOMAIN_LABELS[domain]);
});

test("swatches are hex colors and include the default", () => {
  for (const color of COLOR_SWATCHES) assert.match(color, /^#[0-9A-F]{6}$/);
  assert.ok(COLOR_SWATCHES.includes(DEFAULT_COLOR));
});

test("prompt rule texts carry the key rules without long dashes", () => {
  const rules = rulesForPrompt();
  assert.ok(rules.includes("Je suis disponible dès"));
  assert.ok(rules.includes("j'ai participé à"));
  assert.ok(letterRulesForPrompt().includes("à l'issue de mon stage"));
  assert.ok(!/[\u2013\u2014]/.test(rules + letterRulesForPrompt()));
});
