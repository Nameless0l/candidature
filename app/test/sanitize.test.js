import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeText, sanitizeDeep } from "../js/sanitize.js";

test("em dash becomes a comma", () => {
  assert.equal(sanitizeText("Robot \u2014 équipe de 4"), "Robot, équipe de 4");
  assert.equal(sanitizeText("Robot\u2014équipe"), "Robot, équipe");
});

test("en dash between digits becomes à", () => {
  assert.equal(sanitizeText("2024\u20132027"), "2024 à 2027");
  assert.equal(sanitizeText("2024 \u2013 2027"), "2024 à 2027");
});

test("other en dashes become hyphens and edges are cleaned", () => {
  assert.equal(sanitizeText("Paris \u2013 Lyon"), "Paris - Lyon");
  assert.equal(sanitizeText("\u2014 début"), "début");
  assert.equal(sanitizeText(undefined), "");
});

test("sanitizeDeep cleans every string and keeps other values", () => {
  const cleaned = sanitizeDeep({ hook: "a \u2014 b", bullets: { "exp-1": ["2024\u20132025"] }, size: 4, flag: null });
  assert.deepEqual(cleaned, { hook: "a, b", bullets: { "exp-1": ["2024 à 2025"] }, size: 4, flag: null });
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(cleaned)));
});
