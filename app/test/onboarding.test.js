import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runExtraction, runMerge } from "../js/onboarding.js";
import { validateProfile } from "../js/profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const NOW = "2026-09-29T08:00:00.000Z";

function scripted(...replies) {
  const prompts = [];
  const call = async (prompt) => {
    prompts.push(prompt);
    if (!replies.length) throw new Error("unexpected call");
    return replies.shift();
  };
  return { call, prompts };
}

const EXTRACTED = {
  profile: {
    identity: { fullName: "Camille MARTIN", email: "camille.martin@exemple.fr" },
    availability: { contract: "alternance", display: "Je suis disponible dès septembre 2026" },
    education: [{ id: "x", school: "ENSEA", degree: "Cycle ingénieur", period: "2024 à 2027" }],
    experiences: [
      { id: "exp-99", title: "Stage firmware", kind: "work", achievements: ["Portage vers FreeRTOS"] },
      { title: "" },
      "texte",
      { title: "Robot suiveur", kind: "project", team: { collective: true, size: 4 } }
    ],
    skills: [{ category: "Langages", items: ["C"] }]
  },
  questions: [
    { experienceIndex: 0, question: "Quel gain de latence ?" },
    { experienceIndex: 3, question: "Quel était ton rôle ?" },
    { experienceIndex: 1, question: "Question sur une expérience vide" },
    { experienceIndex: 9, question: "Index hors limites" },
    { experienceIndex: null, question: "Question générale" },
    { experienceIndex: 0, question: " " }
  ]
};

test("runExtraction assigns ids itself and maps questions to experiences", async () => {
  const { call, prompts } = scripted(EXTRACTED);
  const { profile, questions, notices } = await runExtraction({ cvText: "CV de Camille", call, now: NOW });
  assert.ok(prompts[0].startsWith("#task:extract"));
  assert.deepEqual(profile.experiences.map((item) => item.id), ["exp-1", "exp-2"]);
  assert.deepEqual(profile.education.map((item) => item.id), ["edu-1"]);
  assert.equal(profile.experiences[1].team.collective, true);
  assert.deepEqual(questions, [
    { experienceId: "exp-1", question: "Quel gain de latence ?" },
    { experienceId: "exp-2", question: "Quel était ton rôle ?" }
  ]);
  assert.deepEqual(notices, []);
  assert.equal(validateProfile(profile).ok, true);
});

test("runExtraction caps questions and flags long CVs", async () => {
  const many = { profile: EXTRACTED.profile, questions: Array.from({ length: 12 }, (_, index) => ({ experienceIndex: 0, question: `Question ${index}` })) };
  const { questions, notices } = await runExtraction({ cvText: "a".repeat(45000), call: scripted(many).call, now: NOW });
  assert.equal(questions.length, 8);
  assert.equal(notices.length, 1);
});

test("runExtraction survives an empty reply", async () => {
  const { profile, questions } = await runExtraction({ cvText: "CV", call: scripted({}).call, now: NOW });
  assert.deepEqual(profile.experiences, []);
  assert.deepEqual(questions, []);
});

test("runMerge updates only the targeted experiences and keeps ids", async () => {
  const profile = fixture();
  const updated = { ...profile.experiences[0], achievements: [...profile.experiences[0].achievements, "Pilote déployé sur 3 lignes"] };
  const { call, prompts } = scripted({ experiences: [updated, { ...profile.experiences[2], title: "Piratage" }] });
  const result = await runMerge({
    profile,
    answers: [
      { experienceId: "exp-1", question: "Combien de lignes ?", answer: "Trois lignes." },
      { experienceId: "exp-2", question: "Rôle ?", answer: " " }
    ],
    call
  });
  assert.ok(prompts[0].startsWith("#task:merge"));
  assert.equal(result.changed, true);
  assert.equal(result.profile.experiences[0].achievements.length, 3);
  assert.equal(result.profile.experiences[2].title, "Analyseur de trames CAN");
});

test("runMerge makes no call when nothing was answered", async () => {
  const { call, prompts } = scripted();
  const result = await runMerge({ profile: fixture(), answers: [{ experienceId: "exp-1", question: "?", answer: "  " }], call });
  assert.equal(prompts.length, 0);
  assert.equal(result.changed, false);
});
