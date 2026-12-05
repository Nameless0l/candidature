import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "../candidature.mjs";
import { CASES, draftOf } from "../../scripts/build-examples.mjs";

const EXAMPLES = fileURLToPath(new URL("../../examples/", import.meta.url));

for (const { dir } of CASES) {
  test(`example ${dir} passes the checker`, () => {
    const folder = join(EXAMPLES, dir);
    const { code, body } = run(["verifier", join(folder, "profil.json"), join(folder, draftOf(dir)), "--date", "2026-12-05"]);
    assert.deepEqual(body.errors, []);
    assert.equal(code, 0);
  });

  test(`example ${dir} ships its documents and their previews`, () => {
    const files = readdirSync(join(EXAMPLES, dir));
    for (const name of ["README.md", "profil.json", "cv.png", "letter.png"]) assert.ok(files.includes(name), `${dir}/${name}`);
    assert.ok(files.some((name) => /^cv_.+\.pdf$/.test(name)), `${dir}: CV`);
    assert.ok(files.some((name) => /^lm_.+\.pdf$/.test(name)), `${dir}: letter`);
  });
}

test("every example folder is listed in the build script", () => {
  const folders = readdirSync(EXAMPLES, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith(".")).map((entry) => entry.name);
  assert.deepEqual(folders.sort(), CASES.map(({ dir }) => dir).sort());
  assert.ok(existsSync(join(EXAMPLES, "README.md")));
});
