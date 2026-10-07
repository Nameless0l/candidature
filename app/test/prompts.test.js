import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  utf8Bytes, assertPromptSize, guardedCall, shrinkUntilFits,
  extractProfilePrompt, mergeAnswersPrompt, analyzeOfferPrompt, writeCvPrompt, writeLetterPrompt, repairPrompt
} from "../js/prompts.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const application = () => ({
  offerText: "Nexatek Robotics recrute un alternant en embarqué C++.",
  motivation: "Leur robot logistique.",
  analysis: { company: "Nexatek Robotics", role: "Alternant embarqué", keywords: ["C++"], requirements: ["C"], domain: "embedded" },
  selection: ["exp-1", "exp-2"]
});

test("every prompt starts with its task tag", () => {
  const profile = fixture();
  assert.ok(extractProfilePrompt("CV").startsWith("#task:extract\n"));
  assert.ok(mergeAnswersPrompt({ experiences: [], answers: [] }).startsWith("#task:merge\n"));
  assert.ok(analyzeOfferPrompt({ profile, offerText: "Offre" }).startsWith("#task:analyze\n"));
  assert.ok(writeCvPrompt({ profile, application: application(), lessonsText: "" }).startsWith("#task:cv\n"));
  assert.ok(writeLetterPrompt({ profile, application: application(), lessonsText: "" }).startsWith("#task:letter\n"));
  assert.ok(repairPrompt({ kind: "cv", fields: { hook: "x" }, violations: [], company: "" }).startsWith("#task:repair\n"));
});

test("the analysis prompt summarises experiences without contact details", () => {
  const prompt = analyzeOfferPrompt({ profile: fixture(), offerText: "Offre Nexatek" });
  assert.ok(prompt.includes("\"id\": \"exp-4\""));
  assert.ok(prompt.includes("Contrat recherché : alternance"));
  assert.ok(prompt.includes("Offre Nexatek"));
  assert.ok(!prompt.includes("camille.martin@exemple.fr"));
  assert.ok(!prompt.includes("00 00 00"));
});

test("the offer is cut at 12,000 characters", () => {
  const prompt = analyzeOfferPrompt({ profile: fixture(), offerText: "a".repeat(20000) });
  assert.ok(prompt.includes("a".repeat(12000)));
  assert.ok(!prompt.includes("a".repeat(12001)));
});

test("the CV prompt carries rules, lessons and only the selected experiences", () => {
  const prompt = writeCvPrompt({ profile: fixture(), application: application(), lessonsText: "Applique ces leçons en priorité." });
  assert.ok(prompt.includes("Règles de rédaction"));
  assert.ok(prompt.includes("Applique ces leçons en priorité."));
  assert.ok(prompt.includes("qui cite Nexatek Robotics"));
  assert.ok(prompt.includes("\"id\": \"exp-2\""));
  assert.ok(prompt.includes("\"collective\": \"projet collectif\""));
  assert.ok(!prompt.includes("\"id\": \"exp-3\""));
  assert.ok(prompt.includes("Interdits propres à la personne : note du bac."));
});

test("the letter prompt uses the motivation and the offer", () => {
  const prompt = writeLetterPrompt({ profile: fixture(), application: application(), lessonsText: "" });
  assert.ok(prompt.includes("Règles propres à la lettre"));
  assert.ok(prompt.includes("« Leur robot logistique. »"));
  assert.ok(prompt.includes("métier de Nexatek Robotics"));
  assert.ok(prompt.includes("Nexatek Robotics recrute"));
});

test("the repair prompt lists violations and adds experiences for missing bullets", () => {
  const prompt = repairPrompt({
    kind: "cv",
    fields: { hook: "Profil passionné.", "bullets.exp-2": [] },
    violations: [{ field: "hook", message: "Mot interdit : « passionné ».", excerpt: "passionné" }],
    company: "Nexatek Robotics",
    experiences: [fixture().experiences[1]]
  });
  assert.ok(prompt.includes("- [hook] Mot interdit : « passionné ». (« passionné »)"));
  assert.ok(prompt.includes("Cite Nexatek Robotics"));
  assert.ok(prompt.includes("Robot suiveur de ligne"));
  assert.ok(prompt.includes("{\"fields\""));
});

test("the merge prompt lists answers with their experience", () => {
  const prompt = mergeAnswersPrompt({
    experiences: [fixture().experiences[0]],
    answers: [{ experienceId: "exp-1", question: "Combien ?", answer: "Trois lignes." }]
  });
  assert.ok(prompt.includes("- [exp-1] Combien ? Réponse : Trois lignes."));
});

test("size helpers measure, guard and shrink", async () => {
  assert.equal(utf8Bytes("é"), 2);
  assert.throws(() => assertPromptSize("a".repeat(65537)), (error) => error.code === "prompt_too_large");
  assert.doesNotThrow(() => assertPromptSize("a".repeat(65536)));
  assert.equal(await guardedCall(async (prompt) => prompt.length, "abc"), 3);
  await assert.rejects(guardedCall(async () => "never", "a".repeat(65537)), (error) => error.code === "prompt_too_large");
  const { prompt, cut } = shrinkUntilFits((text) => `#task:x\n${text}`, "é".repeat(50000));
  assert.equal(cut, true);
  assert.ok(utf8Bytes(prompt) <= 60000);
  assert.deepEqual(shrinkUntilFits((text) => text, "court"), { prompt: "court", cut: false });
});

test("no prompt contains a long dash", () => {
  const profile = fixture();
  const all = [
    extractProfilePrompt("CV"),
    analyzeOfferPrompt({ profile, offerText: "Offre" }),
    writeCvPrompt({ profile, application: application(), lessonsText: "" }),
    writeLetterPrompt({ profile, application: application(), lessonsText: "" }),
    repairPrompt({ kind: "letter", fields: { "paragraphs.0": "x" }, violations: [], company: "" })
  ].join("\n");
  assert.ok(!/[\u2013\u2014]/.test(all));
});
