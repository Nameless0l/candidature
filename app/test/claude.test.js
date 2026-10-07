import { test } from "node:test";
import assert from "node:assert/strict";
import { ERROR_COPY, errorMessage, isPermanent, connectClaude, makeCaller } from "../js/claude.js";

test("connectClaude returns nulls outside claude.ai", async () => {
  assert.deepEqual(await connectClaude(undefined), { sample: null, downloads: null });
  assert.deepEqual(await connectClaude({}), { sample: null, downloads: null });
});

test("connectClaude resolves both capabilities and tolerates failures", async () => {
  const sample = { json: async () => ({}) };
  const host = {
    use: async (name) => {
      if (name === "sample") return sample;
      throw new Error("nope");
    }
  };
  assert.deepEqual(await connectClaude(host), { sample, downloads: null });
});

test("makeCaller uses sample.json with the default tier, the signal and the fresh option", async () => {
  const seen = [];
  const sample = {
    json: async (prompt, options) => {
      seen.push({ prompt, options });
      return { ok: true };
    }
  };
  const signal = new AbortController().signal;
  assert.deepEqual(await makeCaller(sample)({ signal })("#task:x"), { ok: true });
  await makeCaller(sample)({ fresh: true })("#task:y");
  assert.equal(seen[0].prompt, "#task:x");
  assert.deepEqual(seen[0].options, { modelTier: "default", signal });
  assert.deepEqual(seen[1].options, { modelTier: "default", cache: false });
});

test("makeCaller refuses oversized prompts without calling Claude", async () => {
  let calls = 0;
  const sample = {
    json: async () => {
      calls += 1;
      return {};
    }
  };
  await assert.rejects(makeCaller(sample)()("a".repeat(70000)), (error) => error.code === "prompt_too_large");
  assert.equal(calls, 0);
});

test("errorMessage maps codes to French copy with a safe default", () => {
  assert.ok(errorMessage("rate_limited").includes("Quota"));
  assert.equal(errorMessage("mystery"), errorMessage("upstream_error"));
  assert.equal(isPermanent("not_granted"), true);
  assert.equal(isPermanent("rate_limited"), false);
  for (const text of Object.values(ERROR_COPY)) assert.ok(!/[\u2013\u2014]/.test(text));
});
