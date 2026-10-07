import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel, frenchLongDate } from "../js/cv-model.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const application = () => ({
  company: "Nexatek Robotics",
  analysis: { company: "Nexatek Robotics" },
  selection: ["exp-2", "exp-1"],
  color: "#002D72",
  extrasLimit: null,
  cvDraft: {
    headline: "Alternance \u2014 Embarqué",
    hook: "Accroche.",
    bullets: { "exp-1": ["Puce A", " "], "exp-2": ["Puce B"] },
    skills: [{ category: "Langages", items: ["C", "C++"] }]
  },
  letterDraft: { subject: "Candidature", paragraphs: ["Un.", " ", "Deux."] }
});

test("buildCvModel follows the selection order and sanitizes facts", () => {
  const profile = fixture();
  profile.experiences[0].period = "2025\u20132026";
  const model = buildCvModel({ profile, application: application() });
  assert.deepEqual(model.experiences.map((item) => item.id), ["exp-2", "exp-1"]);
  assert.equal(model.headline, "Alternance, Embarqué");
  assert.equal(model.experiences[1].period, "2025 à 2026");
  assert.deepEqual(model.experiences[1].bullets, ["Puce A"]);
  assert.equal(model.experiences[0].context, "ENSEA, projet d'équipe de 4 personnes");
  assert.equal(model.experiences[1].context, "Nexatek, Massy");
  assert.equal(model.experiences[1].tech, "C, STM32, FreeRTOS, I2C");
  assert.equal(model.color, "#002D72");
  assert.deepEqual(model.languages, ["Anglais (C1)"]);
  assert.deepEqual(model.links, [{ url: "https://github.com/exemple", label: "github.com/exemple" }]);
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(model)));
});

test("buildCvModel applies the extras limit and falls back to profile skills", () => {
  assert.equal(buildCvModel({ profile: fixture(), application: { ...application(), extrasLimit: 1 } }).extras.length, 1);
  assert.equal(buildCvModel({ profile: fixture(), application: application() }).extras.length, 2);
  const noSkills = buildCvModel({ profile: fixture(), application: { ...application(), cvDraft: { ...application().cvDraft, skills: [] } } });
  assert.deepEqual(noSkills.skills.map((group) => group.category), ["Langages", "Outils"]);
});

test("buildLetterModel builds the date line and drops empty paragraphs", () => {
  const model = buildLetterModel({ profile: fixture(), application: application(), dateText: "29 septembre 2026" });
  assert.equal(model.dateLine, "Cergy, le 29 septembre 2026");
  assert.equal(model.status, "Cycle ingénieur, systèmes embarqués, ENSEA");
  assert.deepEqual(model.paragraphs, ["Un.", "Deux."]);
  assert.equal(model.company, "Nexatek Robotics");
});

test("frenchLongDate formats in French", () => {
  assert.equal(frenchLongDate(new Date(2026, 8, 29)), "29 septembre 2026");
});
