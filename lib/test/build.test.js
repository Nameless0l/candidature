import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildDocuments } from "../build.js";
import { documentNames } from "../filenames.js";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";
import { pdflatexAvailable } from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";
const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const temp = () => mkdtempSync(join(tmpdir(), "atelier-build-"));
const DATE = new Date(2026, 9, 7);

test("documentNames follows the file naming of the system", () => {
  assert.deepEqual(documentNames(profile(), normalizeDraft(brouillon(), profile())), {
    cv: "cv_camille_martin_alternant_developpement_embarque_nexatek_robotics",
    letter: "lm_camille_martin_alternant_developpement_embarque_nexatek_robotics"
  });
});

test("buildDocuments produces a one-page CV and letter", { skip }, () => {
  const owner = profile();
  const result = buildDocuments({ profile: owner, application: normalizeDraft(brouillon(), owner), dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.equal(result.reduced, false);
  assert.equal(result.cv.pages, 1);
  assert.equal(result.letter.pages, 1);
  assert.deepEqual(result.cv.trims, []);
  assert.ok(existsSync(result.cv.pdf) && existsSync(result.cv.tex) && existsSync(result.letter.pdf));
  assert.equal(existsSync(result.cv.pdf.replace(/\.pdf$/, ".aux")), false);
});

test("buildDocuments trims an overlong CV to one page", { skip }, () => {
  const owner = profile();
  const raw = brouillon();
  const long = "Portage du pilote de capteur inertiel vers FreeRTOS, latence ramenée de 12 ms à 3 ms, avec une correction de corruption mémoire isolée en 3 jours puis documentée.";
  raw.selection = ["exp-1", "exp-2", "exp-3", "exp-4"];
  raw.cvDraft.bullets = Object.fromEntries(raw.selection.map((id) => [id, [long, long, long, long, long]]));
  const result = buildDocuments({ profile: owner, application: normalizeDraft(raw, owner), dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.equal(result.cv.pages, 1);
  assert.ok(result.cv.trims.length > 0);
});
