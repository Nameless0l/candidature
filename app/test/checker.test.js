import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkCv, checkLetter, hasErrors, errorFields } from "../js/checker.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const OFFER = "Nexatek Robotics recrute un alternant en développement embarqué C++ sur STM32, équipe de 6 personnes.";

function application(overrides = {}) {
  return {
    offerText: OFFER,
    analysis: { company: "Nexatek Robotics" },
    selection: ["exp-1", "exp-2"],
    motivation: "",
    cvDraft: {
      headline: "Alternance Ingénieur Développement Embarqué C++",
      hook: "Développement embarqué en C et C++ sur STM32 pour Nexatek Robotics, avec un portage temps réel déjà mené en stage.",
      bullets: {
        "exp-1": ["Portage du pilote de capteur vers FreeRTOS, latence ramenée de 12 ms à 3 ms."],
        "exp-2": ["J'ai participé à la régulation PID, asservissement stable jusqu'à 1,2 m/s."]
      }
    },
    ...overrides
  };
}

const rules = (violations) => violations.map((item) => item.rule);
const withDraft = (patch) => application({ cvDraft: { ...application().cvDraft, ...patch } });

test("a clean draft has no violation", () => {
  assert.deepEqual(checkCv({ profile: fixture(), application: application() }), []);
});

test("R1 flags long dashes", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Nexatek Robotics \u2014 embarqué" }) });
  assert.ok(rules(found).includes("R1"));
});

test("R2 flags banned words with accents but not the verb", () => {
  assert.ok(rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Profil passionné, Nexatek Robotics." }) })).includes("R2"));
  assert.ok(!rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Ce domaine me passionne chez Nexatek Robotics." }) })).includes("R2"));
});

test("R2 applies the person's own banned terms", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Note du bac excellente, Nexatek Robotics." }) });
  assert.ok(found.some((item) => item.rule === "R2" && item.excerpt === "note du bac"));
});

test("R3 flags banned phrases", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Libéré de mon stage, je rejoins Nexatek Robotics." }) });
  assert.ok(rules(found).includes("R3"));
});

test("R4 flags banned openings with a typographic apostrophe", () => {
  const draft = withDraft({ bullets: { "exp-1": ["J’ai développé un pilote."], "exp-2": ["J'ai participé à la régulation."] } });
  assert.ok(checkCv({ profile: fixture(), application: draft }).some((item) => item.rule === "R4" && item.field === "bullets.exp-1.0"));
});

test("R5 requires Je suis before disponible dès", () => {
  assert.ok(rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Disponible dès septembre pour Nexatek Robotics." }) })).includes("R5"));
  assert.ok(!rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Je suis disponible dès septembre pour Nexatek Robotics." }) })).includes("R5"));
});

test("R5 warns about the profile availability line", () => {
  const profile = { ...fixture(), availability: { contract: "alternance", display: "Disponible dès septembre 2026" } };
  assert.ok(checkCv({ profile, application: application() }).some((item) => item.rule === "R5" && item.level === "warning" && item.field === "availability"));
});

test("R6 forbids sole authorship on collective projects", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ bullets: { "exp-1": ["Portage du pilote."], "exp-2": ["Régulation PID : j'ai conçu le correcteur."] } }) });
  assert.ok(found.some((item) => item.rule === "R6" && item.field === "bullets.exp-2.0"));
});

test("R7 flags numbers absent from profile and offer", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Nexatek Robotics : 25 projets livrés, équipe de 6 personnes." }) });
  assert.deepEqual(found.filter((item) => item.rule === "R7").map((item) => item.excerpt), ["25"]);
});

test("R10 requires the company in the hook unless the offer names none", () => {
  const missing = withDraft({ hook: "Développement embarqué en C sur STM32." });
  assert.ok(rules(checkCv({ profile: fixture(), application: missing })).includes("R10"));
  assert.ok(!rules(checkCv({ profile: fixture(), application: { ...missing, analysis: { company: "" } } })).includes("R10"));
});

test("R12 warns on long bullets and R14 reports missing content", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "", bullets: { "exp-1": ["x".repeat(231)] } }) });
  assert.ok(found.some((item) => item.rule === "R12" && item.level === "warning"));
  assert.ok(found.some((item) => item.rule === "R14" && item.field === "hook"));
  assert.ok(found.some((item) => item.rule === "R14" && item.field === "bullets.exp-2"));
});

test("checkLetter applies the same rules and requires the company", () => {
  const letterApplication = application({
    motivation: "Leur robot de logistique me parle depuis un salon en 2024.",
    letterDraft: { subject: "Candidature en alternance", paragraphs: ["Actuellement en cycle ingénieur, je vise Nexatek Robotics.", "Un salon en 2024 m'a fait découvrir leur robot."] }
  });
  const found = checkLetter({ profile: fixture(), application: letterApplication });
  assert.ok(found.some((item) => item.rule === "R4" && item.field === "paragraphs.0"));
  assert.ok(!found.some((item) => item.rule === "R7"));
  const noCompany = { ...letterApplication, letterDraft: { subject: "Candidature", paragraphs: ["Un salon en 2024."] } };
  assert.ok(rules(checkLetter({ profile: fixture(), application: noCompany })).includes("R10"));
});

test("hasErrors and errorFields ignore warnings", () => {
  const violations = [
    { rule: "R12", level: "warning", field: "bullets.exp-1.0" },
    { rule: "R2", level: "error", field: "hook" },
    { rule: "R7", level: "error", field: "hook" }
  ];
  assert.equal(hasErrors(violations), true);
  assert.deepEqual(errorFields(violations), ["hook"]);
  assert.equal(hasErrors([violations[0]]), false);
});
