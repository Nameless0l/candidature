import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sheetRow, headerRow, frenchDate, SHEET_COLUMNS } from "../sheet.js";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";

const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const DATE = new Date("2026-10-07T12:00:00Z");

test("sheetRow fills the twelve columns in Loic's order", () => {
  const owner = profile();
  const row = sheetRow({ profile: owner, application: normalizeDraft(brouillon(), owner), date: DATE });
  assert.equal(row.values.length, 12);
  assert.equal(row.tsv.split("\t").length, 12);
  assert.equal(row.values[0], "Nexatek Robotics");
  assert.equal(row.values[1], "Alternant développement embarqué");
  assert.equal(row.values[3], "https://www.exemple.fr/offres/nexatek-alternance");
  assert.equal(row.values[5], "07/10/2026");
  assert.equal(row.values[6], "Envoyée");
  assert.equal(row.values[7], "Claire DURAND");
  assert.equal(row.values[8], "14/10/2026");
  assert.equal(row.values[9], "cv_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf, lm_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf");
  assert.equal(row.values[10], "Alternance");
  assert.ok(row.values[11].includes("claire.durand@nexatek.fr (à vérifier)"));
});

test("cells never break the row", () => {
  const owner = profile();
  const raw = brouillon();
  raw.analysis.company = "Nexatek\tRobotics\nSAS";
  const row = sheetRow({ profile: owner, application: normalizeDraft(raw, owner), date: DATE });
  assert.equal(row.values[0], "Nexatek Robotics SAS");
  assert.equal(row.tsv.split("\t").length, 12);
});

test("headerRow and frenchDate", () => {
  assert.deepEqual(headerRow().values, SHEET_COLUMNS);
  assert.equal(headerRow().tsv.split("\t")[0], "Entreprise");
  assert.equal(frenchDate(new Date("2026-01-05T23:30:00Z")), "05/01/2026");
});
