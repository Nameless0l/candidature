import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyProfile, normalizeProfile, assignIds, validateProfile, touchProfile, findExperience, profileCorpusText, profileSkillSet } from "../profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const NOW = "2026-09-29T08:00:00.000Z";

test("emptyProfile starts with empty lists and dated meta", () => {
  const profile = emptyProfile(NOW);
  assert.equal(profile.schemaVersion, 1);
  assert.deepEqual(profile.experiences, []);
  assert.equal(profile.meta.createdAt, NOW);
  assert.equal(profile.meta.lastExportAt, "");
});

test("normalizeProfile fills defaults and coerces shapes", () => {
  const profile = normalizeProfile({
    identity: { fullName: "  Camille MARTIN ", links: [{ kind: "blog", url: "https://x.fr" }, { kind: "github", url: "" }] },
    experiences: [
      { title: "Stage", kind: "stage", team: { collective: "yes", size: 0 }, tech: ["C", "", 3], achievements: "texte" },
      { title: "" }
    ],
    skills: [{ category: "Vide", items: [] }]
  }, NOW);
  assert.equal(profile.identity.fullName, "Camille MARTIN");
  assert.deepEqual(profile.identity.links, [{ kind: "other", url: "https://x.fr", label: "" }]);
  assert.equal(profile.experiences.length, 1);
  assert.equal(profile.experiences[0].kind, "project");
  assert.deepEqual(profile.experiences[0].team, { collective: false, size: null, role: "" });
  assert.deepEqual(profile.experiences[0].tech, ["C", "3"]);
  assert.deepEqual(profile.experiences[0].achievements, []);
  assert.deepEqual(profile.skills, []);
  assert.equal(profile.meta.createdAt, NOW);
});

test("assignIds numbers missing, invalid and duplicate ids after the highest one", () => {
  const profile = assignIds(normalizeProfile({
    experiences: [{ id: "exp-3", title: "A" }, { title: "B" }, { id: "exp-3", title: "C" }, { id: "bad id", title: "D" }],
    education: [{ school: "ENSEA" }]
  }, NOW));
  assert.deepEqual(profile.experiences.map((e) => e.id), ["exp-3", "exp-4", "exp-5", "exp-6"]);
  assert.deepEqual(profile.education.map((e) => e.id), ["edu-1"]);
});

test("validateProfile accepts the fixture and reports problems in French", () => {
  assert.deepEqual(validateProfile(fixture()), { ok: true, errors: [] });
  const result = validateProfile({ ...fixture(), schemaVersion: 2, experiences: [{ id: "exp-1" }, { id: "exp-1" }, {}] });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes("Version de profil non reconnue")));
  assert.ok(result.errors.some((e) => e.includes("Identifiant en double : exp-1")));
  assert.ok(result.errors.some((e) => e.includes("L'expérience 3")));
  assert.equal(validateProfile(null).ok, false);
});

test("touchProfile updates only updatedAt", () => {
  const profile = touchProfile(fixture(), "2026-10-01T00:00:00.000Z");
  assert.equal(profile.meta.updatedAt, "2026-10-01T00:00:00.000Z");
  assert.equal(profile.meta.createdAt, fixture().meta.createdAt);
});

test("findExperience returns the experience or undefined", () => {
  assert.equal(findExperience(fixture(), "exp-2").title, "Robot suiveur de ligne");
  assert.equal(findExperience(fixture(), "exp-9"), undefined);
});

test("profileCorpusText keeps facts and leaves out phone and email", () => {
  const corpus = profileCorpusText(fixture());
  assert.ok(corpus.includes("latence ramenée de 12 ms à 3 ms"));
  assert.ok(corpus.includes("Je suis disponible dès septembre 2026"));
  assert.ok(!corpus.includes("exemple.fr"));
  assert.ok(!corpus.includes("00 00 00"));
});

test("profileSkillSet folds skills and experience tech", () => {
  const skills = profileSkillSet(fixture());
  assert.ok(skills.has("python"));
  assert.ok(skills.has("freertos"));
  assert.ok(!skills.has("rust"));
});

test("profiles no longer carry applications", () => {
  const profile = normalizeProfile({ identity: { fullName: "X" }, applications: [{ id: "app-1" }] });
  assert.equal("applications" in profile, false);
  assert.equal("applications" in emptyProfile(), false);
});
