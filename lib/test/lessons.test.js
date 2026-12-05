import { test } from "node:test";
import assert from "node:assert/strict";
import { validateLesson, selectLessons, lessonsForPrompt, lessonToText, linesToList, newPersonalLesson } from "../lessons.js";

const seed = (overrides = {}) => ({
  id: "2026-02-perception",
  domain: "embedded",
  company: "Équipementier automobile",
  role: "Ingénieur R&D",
  contract: "stage",
  date: "2026-02",
  missing: ["C++ absent"],
  superfluous: ["Note du bac"],
  rule: "Citer C++.",
  source: "refus",
  ...overrides
});

test("validateLesson accepts a complete lesson", () => {
  assert.deepEqual(validateLesson(seed()), { ok: true, errors: [] });
});

test("validateLesson reports each problem", () => {
  const result = validateLesson(seed({ id: "perception", domain: "space", date: "2026", source: "rumeur", missing: "x" }));
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 5);
  assert.deepEqual(validateLesson(seed({ rule: " ", missing: [], superfluous: [] })).errors, ["lesson is empty"]);
});

test("selectLessons keeps the domain and general lessons, most recent first, capped", () => {
  const shared = [
    seed({ id: "2026-01-a", date: "2026-01", domain: "web" }),
    seed({ id: "2026-03-b", date: "2026-03", domain: "general" }),
    seed({ id: "2026-02-c", date: "2026-02", domain: "embedded" }),
    ...Array.from({ length: 15 }, (_, index) => seed({ id: `2025-01-x${index}`, date: "2025-01" }))
  ];
  const personal = Array.from({ length: 12 }, (_, index) => seed({ id: `2026-0${(index % 9) + 1}-p${index}`, date: `2026-0${(index % 9) + 1}`, source: "personnel" }));
  const selected = selectLessons({ personal, shared, domain: "embedded" });
  assert.equal(selected.personal.length, 10);
  assert.equal(selected.personal[0].date, "2026-09");
  assert.equal(selected.shared.length, 12);
  assert.deepEqual(selected.shared.slice(0, 2).map((lesson) => lesson.id), ["2026-03-b", "2026-02-c"]);
  assert.ok(!selected.shared.some((lesson) => lesson.domain === "web"));
});

test("a scoped lesson is kept only for the offers it concerns", () => {
  const shared = [seed({ id: "2026-02-a", scope: "perception, lidar" }), seed({ id: "2026-03-b", date: "2026-03" })];
  const ids = (offerText) => selectLessons({ personal: [], shared, domain: "embedded", offerText }).shared.map((lesson) => lesson.id);
  assert.deepEqual(ids("Développement firmware STM32"), ["2026-03-b"]);
  assert.deepEqual(ids("Perception et LiDAR embarqués"), ["2026-03-b", "2026-02-a"]);
  assert.deepEqual(ids(""), ["2026-03-b", "2026-02-a"]);
  assert.ok(lessonsForPrompt({ personal: [], shared: [shared[0]] }).includes("Concerne : perception, lidar."));
  assert.deepEqual(validateLesson(seed({ scope: 3 })).errors, ["scope must be a string"]);
});

test("lessonsForPrompt renders both blocks or nothing", () => {
  assert.equal(lessonsForPrompt({ personal: [], shared: [] }), "");
  const text = lessonsForPrompt({ personal: [seed({ source: "personnel" })], shared: [seed()] });
  assert.ok(text.includes("Leçons tirées des refus de cette personne"));
  assert.ok(text.includes("Leçons tirées des refus de la promo"));
  assert.ok(text.includes("1. Citer C++. (manquait : C++ absent. en trop : Note du bac)"));
});

test("lessonToText gives a copyable summary", () => {
  const text = lessonToText(seed());
  assert.ok(text.includes("Domaine : Embarqué et systèmes"));
  assert.ok(text.includes("Poste et contrat : Ingénieur R&D, stage"));
  assert.ok(text.includes("Règle à retenir : Citer C++."));
});

test("linesToList splits and trims", () => {
  assert.deepEqual(linesToList(" a \n\n b\r\nc "), ["a", "b", "c"]);
  assert.deepEqual(linesToList(undefined), []);
});

test("newPersonalLesson builds a unique personal lesson from an application", () => {
  const application = { company: "Nexatek Robotics", role: "Alternance embarqué", analysis: { domain: "embedded", contract: "alternance" } };
  const lesson = newPersonalLesson({ application, missing: ["ROS"], superfluous: [], rule: " Citer ROS. ", date: "2026-09", existingIds: ["2026-09-nexatek_robotics"] });
  assert.equal(lesson.id, "2026-09-nexatek_robotics_2");
  assert.equal(lesson.rule, "Citer ROS.");
  assert.equal(lesson.domain, "embedded");
  assert.equal(lesson.source, "personnel");
  assert.deepEqual(validateLesson(lesson), { ok: true, errors: [] });
});
