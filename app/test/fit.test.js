import { test } from "node:test";
import assert from "node:assert/strict";
import { nextTrim, fitToOnePage, layoutFrom, applyLayout } from "../js/fit.js";

const layout = (overrides = {}) => ({
  order: ["a", "b", "c", "d"],
  bullets: { a: ["a1", "a2", "a3"], b: ["b1", "b2", "b3"], c: ["c1", "c2", "c3"], d: ["d1", "d2", "d3"] },
  extrasLimit: null,
  extrasCount: 4,
  ...overrides
});

function sequence(start) {
  const actions = [];
  let current = start;
  for (let step = nextTrim(current); step; step = nextTrim(current)) {
    actions.push(step.action);
    current = step.layout;
  }
  return { actions, final: current };
}

test("nextTrim follows the order of the spec", () => {
  const { actions, final } = sequence(layout());
  assert.deepEqual(actions, ["bullet", "bullet", "bullet", "bullet", "extras", "experience", "bullet-min", "bullet-min", "bullet-min"]);
  assert.deepEqual(final.order, ["a", "b", "c"]);
  assert.deepEqual(final.bullets, { a: ["a1"], b: ["b1"], c: ["c1"] });
  assert.equal(final.extrasLimit, 2);
});

test("nextTrim trims the lowest-ranked experience first", () => {
  const step = nextTrim(layout());
  assert.deepEqual(step.layout.bullets.d, ["d1", "d2"]);
  assert.deepEqual(step.layout.bullets.a, ["a1", "a2", "a3"]);
});

test("nextTrim never mutates its input", () => {
  const start = layout();
  nextTrim(start);
  assert.deepEqual(start, layout());
});

test("extras are skipped when there are two or fewer", () => {
  const { actions } = sequence(layout({ extrasCount: 2, order: ["a", "b", "c"], bullets: { a: ["a1", "a2"], b: ["b1"], c: ["c1"] } }));
  assert.deepEqual(actions, ["bullet-min"]);
});

const pagesFor = (current) => (Object.values(current.bullets).flat().length > 6 ? 2 : 1);

test("fitToOnePage trims until the document fits", async () => {
  let renders = 0;
  const result = await fitToOnePage({
    layout: layout(),
    render: async (current) => {
      renders += 1;
      return { pageCount: pagesFor(current), blob: `blob-${renders}` };
    }
  });
  assert.equal(result.fits, true);
  assert.equal(result.pageCount, 1);
  assert.ok(Object.values(result.layout.bullets).flat().length <= 6);
  assert.equal(result.blob, `blob-${renders}`);
});

test("fitToOnePage stops when nothing is left to trim", async () => {
  const result = await fitToOnePage({ layout: layout(), render: async () => ({ pageCount: 2, blob: "b" }) });
  assert.equal(result.fits, false);
  assert.deepEqual(result.layout.order, ["a", "b", "c"]);
});

test("layoutFrom and applyLayout round-trip an application", () => {
  const application = { selection: ["exp-1", "exp-2"], cvDraft: { hook: "h", bullets: { "exp-1": ["x", "y"], "exp-2": ["z"], "exp-3": ["old"] } }, extrasLimit: null };
  const start = layoutFrom(application, 2);
  assert.deepEqual(start, { order: ["exp-1", "exp-2"], bullets: { "exp-1": ["x", "y"], "exp-2": ["z"] }, extrasLimit: null, extrasCount: 2 });
  const applied = applyLayout(application, { ...start, order: ["exp-1"], bullets: { "exp-1": ["x"] }, extrasLimit: 2 });
  assert.deepEqual(applied.selection, ["exp-1"]);
  assert.deepEqual(applied.cvDraft.bullets["exp-1"], ["x"]);
  assert.equal(applied.cvDraft.hook, "h");
  assert.equal(applied.extrasLimit, 2);
});
