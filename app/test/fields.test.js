import { test } from "node:test";
import assert from "node:assert/strict";
import { getField, setField } from "../js/fields.js";

const draft = () => ({ headline: "H", hook: "A", bullets: { "exp-1": ["b0", "b1"] }, subject: "S", paragraphs: ["p0", "p1"] });

test("getField reads every path shape", () => {
  assert.equal(getField(draft(), "hook"), "A");
  assert.deepEqual(getField(draft(), "bullets.exp-1"), ["b0", "b1"]);
  assert.equal(getField(draft(), "bullets.exp-1.1"), "b1");
  assert.equal(getField(draft(), "bullets.exp-9.0"), "");
  assert.equal(getField(draft(), "paragraphs.1"), "p1");
  assert.equal(getField(draft(), "subject"), "S");
});

test("setField writes without mutating the input", () => {
  const original = draft();
  const next = setField(original, "bullets.exp-1.0", "nouveau");
  assert.equal(next.bullets["exp-1"][0], "nouveau");
  assert.equal(original.bullets["exp-1"][0], "b0");
  assert.deepEqual(setField(original, "bullets.exp-2", [" x ", "", "y"]).bullets["exp-2"], ["x", "y"]);
  assert.equal(setField(original, "paragraphs.0", "P").paragraphs[0], "P");
  assert.equal(setField(original, "hook", "Z").hook, "Z");
});

test("setField ignores wrong types and unknown fields", () => {
  const original = draft();
  assert.deepEqual(setField(original, "hook", ["x"]), original);
  assert.deepEqual(setField(original, "bullets.exp-1", "x"), original);
  assert.deepEqual(setField(original, "__proto__", "x"), original);
  assert.deepEqual(setField(original, "color", "#000000"), original);
});
