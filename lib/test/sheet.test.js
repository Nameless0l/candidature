import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sheetRow, headerRow, frenchDate, followUpDate, contactLine, SHEET_COLUMNS, FOLLOW_UP_DAYS, LARGE_GROUP_FOLLOW_UP_DAYS } from "../sheet.js";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";
import { parseDay } from "../dates.js";

const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const DATE = parseDay("2026-12-07");

test("sheetRow fills the twelve columns of the tracking sheet", () => {
  const owner = profile();
  const row = sheetRow({ profile: owner, application: normalizeDraft(brouillon(), owner), date: DATE });
  assert.equal(row.values.length, 12);
  assert.equal(row.tsv.split("\t").length, 12);
  assert.deepEqual(row.values.slice(0, 11), [
    "Nexatek Robotics",
    "Alternant développement embarqué",
    "",
    "https://carrieres.nexatek-robotics.example/offres/NX-2027-014",
    "Site carrières",
    "07/12/2026",
    "Envoyée",
    "Claire DURAND",
    "17/12/2026",
    "cv_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf, lm_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf",
    "Alternance"
  ]);
  assert.ok(row.values[11].includes("claire.durand@nexatek-robotics.example (à vérifier)"));
});

test("the follow-up is planned ten days later, on a business day", () => {
  assert.equal(FOLLOW_UP_DAYS, 10);
  assert.equal(LARGE_GROUP_FOLLOW_UP_DAYS, 14);
  assert.equal(frenchDate(followUpDate(parseDay("2026-10-07"))), "19/10/2026");
  assert.equal(frenchDate(followUpDate(DATE, LARGE_GROUP_FOLLOW_UP_DAYS)), "21/12/2026");
  assert.equal(frenchDate(followUpDate(parseDay("2026-12-15"))), "28/12/2026");
  const owner = profile();
  const row = sheetRow({ profile: owner, application: normalizeDraft(brouillon(), owner), date: DATE, followUpDays: 14 });
  assert.equal(row.values[8], "21/12/2026");
});

test("a spontaneous application says so in the source column", () => {
  const owner = profile();
  const raw = { ...brouillon(), kind: "spontaneous", offer: {} };
  const row = sheetRow({ profile: owner, application: normalizeDraft(raw, owner), date: DATE });
  assert.equal(row.values[4], "Candidature spontanée");
  assert.equal(row.values[3], "");
});

test("cells never break the row", () => {
  const owner = profile();
  const raw = brouillon();
  raw.analysis.company = "Nexatek\tRobotics\nSAS";
  const row = sheetRow({ profile: owner, application: normalizeDraft(raw, owner), date: DATE });
  assert.equal(row.values[0], "Nexatek Robotics SAS");
  assert.equal(row.tsv.split("\t").length, 12);
});

test("contactLine marks a deduced address", () => {
  const base = { name: "Claire DURAND", title: "Recruteuse", linkedin: "", email: "claire.durand@exemple.example" };
  assert.equal(contactLine({ ...base, emailStatus: "found" }), "Claire DURAND, Recruteuse, claire.durand@exemple.example");
  assert.equal(contactLine({ ...base, emailStatus: "deduced" }), "Claire DURAND, Recruteuse, claire.durand@exemple.example (à vérifier)");
  assert.equal(contactLine({ name: "Paul", title: "", linkedin: "", email: "", emailStatus: "" }), "Paul");
});

test("headerRow and frenchDate", () => {
  assert.deepEqual(headerRow().values, SHEET_COLUMNS);
  assert.equal(headerRow().tsv.split("\t")[0], "Entreprise");
  assert.equal(SHEET_COLUMNS[10], "Contrat");
  assert.equal(frenchDate(new Date("2026-01-05T23:30:00Z")), "06/01/2026");
});
