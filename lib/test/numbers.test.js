import { test } from "node:test";
import assert from "node:assert/strict";
import { extractNumbers, numberSet, canonicalNumber } from "../numbers.js";

test("extractNumbers normalises French numbers", () => {
  assert.deepEqual(extractNumbers("de 12 ms à 3 ms"), ["12", "3"]);
  assert.deepEqual(extractNumbers("réduite de 40 % et 40%"), ["40", "40"]);
  assert.deepEqual(extractNumbers("jusqu'à 1,2 m/s"), ["1.2"]);
  assert.deepEqual(extractNumbers("2 000 utilisateurs et 2\u00A0000 autres"), ["2000", "2000"]);
  assert.deepEqual(extractNumbers("en 2025 200 personnes"), ["2025", "200"]);
  assert.deepEqual(extractNumbers("C++ 11/17"), ["11", "17"]);
  assert.deepEqual(extractNumbers("3,50 euros"), ["3.5"]);
  assert.deepEqual(extractNumbers(""), []);
});

test("canonicalNumber removes leading zeros and spaces", () => {
  assert.equal(canonicalNumber("05"), "5");
  assert.equal(canonicalNumber("1 200,50"), "1200.5");
});

test("numberSet merges several texts and ignores empty ones", () => {
  const set = numberSet("12 ms", null, "1,2 m/s");
  assert.ok(set.has("12"));
  assert.ok(set.has("1.2"));
  assert.equal(set.size, 2);
});
