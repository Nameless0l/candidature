import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeProfile, profileWarnings } from "../profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));

test("a complete profile has no warning", () => {
  assert.deepEqual(profileWarnings(normalizeProfile(fixture())), []);
});

test("profileWarnings lists what to improve, in order", () => {
  const weak = normalizeProfile({
    ...fixture(),
    availability: { contract: "stage", display: "Disponible dès mars" },
    experiences: [
      { id: "exp-1", title: "Projet web", kind: "project", team: { collective: true }, achievements: ["Site livré"] },
      { id: "exp-2", title: "Stage", kind: "work" }
    ]
  });
  assert.deepEqual(profileWarnings(weak), [
    "Ta disponibilité doit commencer par « Je suis disponible dès ».",
    "« Projet web » : aucune réalisation chiffrée.",
    "« Projet web » : projet d'équipe sans ton rôle personnel.",
    "« Stage » : aucune réalisation."
  ]);
});

test("missing identity and availability are reported", () => {
  const empty = normalizeProfile({});
  assert.deepEqual(profileWarnings(empty), [
    "Ton nom est absent.",
    "Aucun moyen de te contacter : ajoute un mail ou un téléphone.",
    "Ta disponibilité est absente."
  ]);
});
