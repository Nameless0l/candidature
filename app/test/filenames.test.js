import { test } from "node:test";
import assert from "node:assert/strict";
import { slug, cvFilename, letterFilename, profileFilename } from "../js/filenames.js";

test("slug folds accents and joins words with underscores", () => {
  assert.equal(slug("Camille MARTIN"), "camille_martin");
  assert.equal(slug("Ingénieur R&D \u2013 Perception"), "ingenieur_r_d_perception");
});

test("slug is capped without a trailing underscore", () => {
  assert.equal(slug("a".repeat(60)).length, 40);
  assert.equal(slug("abc def", 4), "abc");
});

test("cv and letter file names", () => {
  const parts = { fullName: "Camille MARTIN", role: "Alternance Ingénieur Embarqué", company: "Thales" };
  assert.equal(cvFilename(parts), "cv_camille_martin_alternance_ingenieur_embarque_thales.pdf");
  assert.equal(letterFilename(parts), "lm_camille_martin_alternance_ingenieur_embarque_thales.pdf");
  assert.equal(cvFilename({ ...parts, company: "" }), "cv_camille_martin_alternance_ingenieur_embarque.pdf");
});

test("profile file name keeps the ISO date", () => {
  assert.equal(profileFilename({ fullName: "Camille MARTIN", date: "2026-09-29" }), "profil_candidature_camille_martin_2026-09-29.json");
});
