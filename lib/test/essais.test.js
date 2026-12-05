import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../candidature.mjs";

const ROOT = fileURLToPath(new URL("../../essais/", import.meta.url));
const cases = readdirSync(ROOT).filter((name) => existsSync(join(ROOT, name, "attendu.json"))).sort();

test("the replay set holds three cases, each with its inputs and its scenario", () => {
  assert.deepEqual(cases, ["01-camille-martin", "02-huong-nguyen", "03-yanis-benali"]);
  for (const name of cases) {
    for (const file of ["profil.json", "brouillon-piege.json", "scenario.md"]) assert.ok(existsSync(join(ROOT, name, file)), `${name}/${file}`);
  }
});

for (const name of cases) {
  const expected = JSON.parse(readFileSync(join(ROOT, name, "attendu.json"), "utf8"));
  const profile = join(ROOT, name, "profil.json");
  const draft = join(ROOT, name, "brouillon-piege.json");
  const date = ["--date", expected.date];

  test(`${name}: the profile is valid and its weak points are reported`, () => {
    const { code, body } = run(["profil", profile, ...date]);
    assert.deepEqual([code, body.errors], [0, []]);
    for (const part of expected.profileWarnings) assert.ok(body.warnings.some((line) => line.includes(part)), part);
  });

  test(`${name}: the conditions of the offer are compared with the profile`, () => {
    const { body } = run(["conditions", profile, draft, ...date]);
    const verdicts = Object.fromEntries(body.rows.map((row) => [row.key, row.verdict]));
    for (const [key, verdict] of Object.entries(expected.conditions)) assert.equal(verdicts[key], verdict, key);
  });

  test(`${name}: the trap draft is refused for the right reasons`, () => {
    const { code, body } = run(["verifier", profile, draft, ...date]);
    assert.equal(code, 1);
    const pairs = (list) => list.map((item) => `${item.rule}:${item.field}`);
    for (const pair of expected.errors) assert.ok(pairs(body.errors).includes(pair), `error ${pair}`);
    for (const pair of expected.warnings) assert.ok(pairs(body.warnings).includes(pair), `warning ${pair}`);
    for (const field of expected.clean) assert.equal([...body.errors, ...body.warnings].some((item) => item.field === field), false, `clean ${field}`);
    assert.equal(run(["generer", profile, draft, join(ROOT, name, "sortie"), ...date]).body.refused, true);
  });
}
