import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SCHEMA_VERSION, emptyProfile, normalizeProfile, assignIds, validateProfile, touchProfile, findExperience, profileCorpusText, profileSkillSet
} from "../profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const NOW = "2026-09-29T08:00:00.000Z";

test("emptyProfile starts with empty lists, dated meta and the current schema", () => {
  const profile = emptyProfile(NOW);
  assert.equal(SCHEMA_VERSION, 2);
  assert.equal(profile.schemaVersion, 2);
  assert.deepEqual(profile.experiences, []);
  assert.deepEqual(profile.qualities, []);
  assert.deepEqual(profile.meta, { createdAt: NOW, updatedAt: NOW, lastExportAt: "" });
  assert.deepEqual(profile.preferences, { template: "", language: "fr" });
  assert.deepEqual(profile.availability, { contract: "", display: "", start: "", durationMonths: null, rhythm: "", level: "", mobility: "" });
});

test("normalizeProfile fills defaults, coerces shapes and derives the start month", () => {
  const profile = normalizeProfile({
    identity: { fullName: "  Camille MARTIN ", links: [{ kind: "blog", url: "https://x.example" }, { kind: "github", url: "" }] },
    availability: { contract: "Alternance", display: "Je suis disponible dès septembre 2027 pour 12 mois." },
    experiences: [
      { title: "Stage", kind: "stage", team: { collective: "yes", size: 0 }, tech: ["C", "", 3], achievements: "texte" },
      { title: "" }
    ],
    skills: [{ category: "Vide", items: [] }, { category: "Langages :", items: ["C"] }],
    qualities: [{ name: "Ténacité", proof: "" }, { name: "", proof: "x" }],
    preferences: { template: "fantaisie", language: "de" }
  }, NOW);
  assert.equal(profile.identity.fullName, "Camille MARTIN");
  assert.deepEqual(profile.identity.links, [{ kind: "other", url: "https://x.example", label: "" }]);
  assert.deepEqual([profile.availability.start, profile.availability.durationMonths], ["2027-09", 12]);
  assert.equal(profile.experiences.length, 1);
  assert.equal(profile.experiences[0].kind, "project");
  assert.deepEqual(profile.experiences[0].team, { collective: false, size: null, role: "" });
  assert.deepEqual(profile.experiences[0].tech, ["C", "3"]);
  assert.deepEqual(profile.experiences[0].achievements, []);
  assert.deepEqual(profile.skills, [{ category: "Langages", items: ["C"] }]);
  assert.deepEqual(profile.qualities, [{ name: "Ténacité", proof: "" }]);
  assert.deepEqual(profile.preferences, { template: "", language: "fr" });
  assert.equal(profile.meta.createdAt, NOW);
});

test("a profile of the first schema is read and upgraded", () => {
  const profile = normalizeProfile({ schemaVersion: 1, identity: { fullName: "X" }, applications: [{ id: "app-1" }] });
  assert.equal(profile.schemaVersion, 2);
  assert.equal("applications" in profile, false);
  assert.equal("applications" in emptyProfile(), false);
  assert.deepEqual(profile.qualities, []);
});

test("assignIds numbers missing, invalid and duplicate ids after the highest one", () => {
  const profile = assignIds(normalizeProfile({
    experiences: [{ id: "exp-3", title: "A" }, { title: "B" }, { id: "exp-3", title: "C" }, { id: "bad id", title: "D" }],
    education: [{ school: "ENSEA" }]
  }, NOW));
  assert.deepEqual(profile.experiences.map((item) => item.id), ["exp-3", "exp-4", "exp-5", "exp-6"]);
  assert.deepEqual(profile.education.map((item) => item.id), ["edu-1"]);
});

test("validateProfile accepts the fixture and reports problems in French", () => {
  assert.deepEqual(validateProfile(fixture()), { ok: true, errors: [] });
  assert.deepEqual(validateProfile(normalizeProfile(fixture())), { ok: true, errors: [] });
  const result = validateProfile({ ...normalizeProfile(fixture()), schemaVersion: 7, experiences: [{ id: "exp-1" }, { id: "exp-1" }, {}] });
  assert.deepEqual(result, {
    ok: false,
    errors: ["Version de profil non reconnue : 7.", "Identifiant en double : exp-1.", "L'expérience 3 n'a pas d'identifiant valide."]
  });
  assert.deepEqual(validateProfile(null), { ok: false, errors: ["Ce fichier ne contient pas de profil."] });
});

test("touchProfile updates only updatedAt", () => {
  const profile = touchProfile(normalizeProfile(fixture()), "2026-10-01T00:00:00.000Z");
  assert.deepEqual(profile.meta, { createdAt: fixture().meta.createdAt, updatedAt: "2026-10-01T00:00:00.000Z", lastExportAt: "" });
});

test("findExperience returns the experience or nothing", () => {
  assert.equal(findExperience(normalizeProfile(fixture()), "exp-2").title, "Robot suiveur de ligne");
  assert.equal(findExperience(normalizeProfile(fixture()), "exp-9") ?? null, null);
});

test("profileCorpusText keeps facts, qualities and the student's voice, and leaves out phone and email", () => {
  const corpus = profileCorpusText(normalizeProfile(fixture()));
  assert.ok(corpus.includes("latence ramenée de 12 ms à 3 ms"));
  assert.ok(corpus.includes("Je suis disponible dès septembre 2027"));
  assert.ok(corpus.includes("Ténacité"));
  assert.ok(corpus.includes("on ne peut pas tricher avec lui"));
  assert.ok(corpus.includes("Chercher une panne avec méthode"));
  assert.ok(!corpus.includes("etudiant.example"));
  assert.ok(!corpus.includes("00 00 00"));
});

test("profileSkillSet folds skills and experience tech", () => {
  const skills = profileSkillSet(normalizeProfile(fixture()));
  assert.ok(skills.has("python"));
  assert.ok(skills.has("freertos"));
  assert.ok(!skills.has("rust"));
});

test("the availability sentence wins over the fields derived from it", () => {
  const edited = normalizeProfile({ availability: { display: "Je suis disponible dès février 2027 pour 6 mois", start: "2026-09", durationMonths: 12 } }).availability;
  assert.deepEqual([edited.start, edited.durationMonths], ["2027-02", 6]);
  const vague = normalizeProfile({ availability: { display: "Je suis disponible dès que possible", start: "2027-03", durationMonths: 4 } }).availability;
  assert.deepEqual([vague.start, vague.durationMonths], ["2027-03", 4]);
});
