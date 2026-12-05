import { test } from "node:test";
import assert from "node:assert/strict";
import { slug, shortSlug, cvFilename, letterFilename, profileFilename, draftFilename } from "../filenames.js";

test("slug folds accents and joins words with underscores", () => {
  assert.equal(slug("Camille MARTIN"), "camille_martin");
  assert.equal(slug("Ingénieur R&D, Perception"), "ingenieur_r_d_perception");
});

test("slug is cut at a word, and a single long word is cut hard", () => {
  assert.equal(slug("alternance ingenieur developpement logiciel embarque temps reel"), "alternance_ingenieur_developpement_logiciel");
  assert.equal(slug("abc def", 4), "abc");
  assert.equal(slug("a".repeat(60)).length, 48);
  assert.equal(slug(""), "");
});

test("shortSlug drops link words and gender markers", () => {
  assert.equal(shortSlug("Alternance Ingénieur(e) R&D en Développement Embarqué H/F"), "alternance_ingenieur_rd_developpement_embarque");
  assert.equal(shortSlug("Ingénieur·e systèmes (H/F)"), "ingenieur_systemes");
  assert.equal(shortSlug("Société Générale de l'Électronique et des Systèmes", 30), "societe_generale_electronique");
  assert.equal(shortSlug("de la"), "de_la");
});

test("cv and letter file names", () => {
  const parts = { fullName: "Camille MARTIN", role: "Alternance Ingénieur Embarqué", company: "Thales" };
  assert.equal(cvFilename(parts), "cv_camille_martin_alternance_ingenieur_embarque_thales.pdf");
  assert.equal(letterFilename(parts), "lm_camille_martin_alternance_ingenieur_embarque_thales.pdf");
  assert.equal(cvFilename({ ...parts, company: "" }), "cv_camille_martin_alternance_ingenieur_embarque.pdf");
  assert.equal(cvFilename({ fullName: "", role: "", company: "" }), "cv.pdf");
  const long = cvFilename({ fullName: "Camille MARTIN", role: "Alternance Ingénieur(e) Développement Logiciel Embarqué Temps Réel H/F", company: "Société Générale de l'Électronique et des Systèmes" });
  assert.equal(long, "cv_camille_martin_alternance_ingenieur_developpement_logiciel_societe_generale_electronique.pdf");
});

test("profile and draft file names", () => {
  assert.equal(profileFilename({ fullName: "Camille MARTIN", date: "2026-09-29" }), "profil_candidature_camille_martin_2026-09-29.json");
  assert.equal(draftFilename({ company: "Nexatek Robotics" }), "brouillon_nexatek_robotics.json");
  assert.equal(draftFilename({ company: "L'Oréal R&D" }), "brouillon_oreal_rd.json");
  assert.equal(draftFilename({ company: "" }), "brouillon_candidature.json");
});

test("ligatures and barred letters are spelled out instead of being dropped", () => {
  assert.equal(slug("Cœur de réseau"), "coeur_de_reseau");
  assert.equal(shortSlug("Strauß & Møller"), "strauss_moller");
  assert.equal(draftFilename({ company: "Œuvres Numériques" }), "brouillon_oeuvres_numeriques.json");
  assert.equal(cvFilename({ fullName: "Lætitia Łukasz", role: "Ingénieure cœur de réseau", company: "Đà Nẵng Tech" }), "cv_laetitia_lukasz_ingenieure_coeur_reseau_da_nang_tech.pdf");
});
