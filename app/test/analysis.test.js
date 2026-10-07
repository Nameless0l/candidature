import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sanitizeAnalysis, selectionBounds, isSelectionValid } from "../js/analysis.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));

test("sanitizeAnalysis keeps known ids once, at most four", () => {
  const raw = { selection: [{ id: "exp-2", reason: " PID " }, { id: "exp-9" }, { id: "exp-2" }, { id: "exp-1" }, { id: "exp-3" }, { id: "exp-4" }, { id: "exp-1" }] };
  const analysis = sanitizeAnalysis(raw, fixture());
  assert.deepEqual(analysis.selection.map((item) => item.id), ["exp-2", "exp-1", "exp-3", "exp-4"]);
  assert.equal(analysis.selection[0].reason, "PID");
  assert.deepEqual(analysis.selection[1].keywords, []);
});

test("skills are limited to the profile, case and accent insensitive", () => {
  const raw = { skills: [{ category: "Langages", items: ["python", "Rust", "C++"] }, { category: "Cloud", items: ["AWS"] }, { category: "", items: ["C"] }] };
  assert.deepEqual(sanitizeAnalysis(raw, fixture()).skills, [{ category: "Langages", items: ["python", "C++"] }]);
});

test("domain, color and strings default safely", () => {
  const fallback = sanitizeAnalysis({ domain: "space", color: "red", company: 3 }, fixture());
  assert.equal(fallback.domain, "general");
  assert.equal(fallback.color, "#23377B");
  assert.equal(fallback.company, "");
  assert.equal(fallback.headline, "");
  assert.deepEqual(fallback.keywords, []);
  const valid = sanitizeAnalysis({ domain: "data", color: "#00205b" }, fixture());
  assert.equal(valid.domain, "data");
  assert.equal(valid.color, "#00205B");
  assert.deepEqual(sanitizeAnalysis(null, fixture()).selection, []);
});

test("selectionBounds and isSelectionValid", () => {
  assert.deepEqual(selectionBounds(fixture()), { min: 3, max: 4 });
  const small = { ...fixture(), experiences: fixture().experiences.slice(0, 2) };
  assert.deepEqual(selectionBounds(small), { min: 2, max: 4 });
  assert.equal(isSelectionValid(["exp-1", "exp-2", "exp-3"], fixture()), true);
  assert.equal(isSelectionValid(["exp-1", "exp-2"], fixture()), false);
  assert.equal(isSelectionValid(["exp-1", "exp-1", "exp-2"], fixture()), false);
  assert.equal(isSelectionValid(["exp-1", "exp-2", "exp-9"], fixture()), false);
  assert.equal(isSelectionValid(["exp-1", "exp-2"], small), true);
});
