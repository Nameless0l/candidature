import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STATUS_LABELS, newApplication, upsertApplication, findApplication, setSelection, setStatus,
  runAnalysis, runCv, runLetter, recheckCv
} from "../js/pipeline.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const NOW = "2026-09-29T08:00:00.000Z";
const OFFER = "Nexatek Robotics recrute un alternant en développement embarqué C++ sur STM32.";
const ANALYSIS = {
  company: "Nexatek Robotics",
  role: "Alternant embarqué",
  contract: "alternance",
  domain: "embedded",
  keywords: ["C++"],
  requirements: ["C"],
  selection: [{ id: "exp-1", reason: "Stage" }, { id: "exp-2", reason: "Robot" }, { id: "exp-3", reason: "CAN" }],
  skills: [{ category: "Langages", items: ["C", "C++", "Rust"] }],
  headline: "Alternance Ingénieur Embarqué",
  color: "#002d72"
};
const GOOD_CV = {
  hook: "Développement embarqué en C et C++ pour Nexatek Robotics, avec un portage temps réel mené en stage.",
  bullets: {
    "exp-1": ["Portage du pilote vers FreeRTOS, latence ramenée de 12 ms à 3 ms."],
    "exp-2": ["J'ai participé à la régulation PID, stable jusqu'à 1,2 m/s."],
    "exp-3": ["Couverture de tests de 85 %."]
  }
};

function scripted(...replies) {
  const prompts = [];
  const call = async (prompt) => {
    prompts.push(prompt);
    if (!replies.length) throw new Error("unexpected call");
    return replies.shift();
  };
  return { call, prompts };
}

async function analysed() {
  return (await runAnalysis({ application: newApplication(OFFER, NOW), profile: fixture(), call: scripted(ANALYSIS).call })).application;
}

async function withCv() {
  return (await runCv({ application: await analysed(), profile: fixture(), call: scripted(GOOD_CV).call, corpus: [] })).application;
}

test("newApplication starts a draft at the analysis step", () => {
  const application = newApplication("  Offre  ", NOW);
  assert.equal(application.id, `app-${Date.parse(NOW)}`);
  assert.equal(application.offerText, "Offre");
  assert.equal(application.step, "analysis");
  assert.equal(application.status, "draft");
});

test("runAnalysis stores the sanitized analysis and moves to selection", async () => {
  const { call, prompts } = scripted(ANALYSIS);
  const { application, notices } = await runAnalysis({ application: newApplication(OFFER, NOW), profile: fixture(), call });
  assert.ok(prompts[0].startsWith("#task:analyze"));
  assert.equal(application.step, "selection");
  assert.equal(application.company, "Nexatek Robotics");
  assert.equal(application.color, "#002D72");
  assert.deepEqual(application.selection, ["exp-1", "exp-2", "exp-3"]);
  assert.deepEqual(application.analysis.skills, [{ category: "Langages", items: ["C", "C++"] }]);
  assert.deepEqual(notices, []);
});

test("runCv makes one call when the draft is clean", async () => {
  const { call, prompts } = scripted(GOOD_CV);
  const { application, notices } = await runCv({ application: await analysed(), profile: fixture(), call, corpus: [] });
  assert.equal(prompts.length, 1);
  assert.equal(application.step, "preview");
  assert.equal(application.cvDraft.headline, "Alternance Ingénieur Embarqué");
  assert.deepEqual(application.cvDraft.skills, [{ category: "Langages", items: ["C", "C++"] }]);
  assert.deepEqual(application.violations, []);
  assert.deepEqual(notices, []);
});

test("runCv repairs once and sanitizes the result", async () => {
  const bad = { ...GOOD_CV, hook: "Profil passionné pour Nexatek Robotics \u2014 embarqué." };
  const { call, prompts } = scripted(bad, { fields: { hook: "Développement embarqué pour Nexatek Robotics, porté par un stage en C." } });
  const { application, notices } = await runCv({ application: await analysed(), profile: fixture(), call, corpus: [] });
  assert.equal(prompts.length, 2);
  assert.ok(prompts[1].startsWith("#task:repair"));
  assert.equal(application.cvDraft.hook, "Développement embarqué pour Nexatek Robotics, porté par un stage en C.");
  assert.equal(application.violations.filter((item) => item.level === "error").length, 0);
  assert.equal(notices.length, 1);
});

test("runCv keeps remaining errors after one repair and never calls a third time", async () => {
  const bad = { ...GOOD_CV, hook: "Profil passionné pour Nexatek Robotics \u2014 embarqué." };
  const { call, prompts } = scripted(bad, { fields: { hook: "Toujours passionné, Nexatek Robotics \u2014 oui." } });
  const { application } = await runCv({ application: await analysed(), profile: fixture(), call, corpus: [] });
  assert.equal(prompts.length, 2);
  assert.ok(application.violations.some((item) => item.rule === "R2"));
  assert.ok(!/[\u2013\u2014]/.test(application.cvDraft.hook));
});

test("runCv sends the lessons of the detected domain only", async () => {
  const lesson = (id, domain, rule) => ({ id, domain, company: "X", role: "Y", contract: "stage", date: "2026-02", missing: [], superfluous: [], rule, source: "refus" });
  const { call, prompts } = scripted(GOOD_CV);
  await runCv({ application: await analysed(), profile: fixture(), call, corpus: [lesson("2026-02-a", "embedded", "Citer ROS."), lesson("2026-02-b", "web", "Citer React.")] });
  assert.ok(prompts[0].includes("Citer ROS."));
  assert.ok(!prompts[0].includes("Citer React."));
});

test("runLetter stores the motivation and the letter, then moves to done", async () => {
  const letter = {
    subject: "Candidature en alternance",
    paragraphs: ["Le robot de Nexatek Robotics m'intéresse.", "Un stage en C.", "Un robot en équipe.", "Je suis disponible dès septembre 2026."]
  };
  const { call, prompts } = scripted(letter);
  const { application } = await runLetter({ application: await withCv(), profile: fixture(), call, corpus: [], motivation: " Leur robot logistique. " });
  assert.ok(prompts[0].includes("« Leur robot logistique. »"));
  assert.equal(application.motivation, "Leur robot logistique.");
  assert.equal(application.letterDraft.paragraphs.length, 4);
  assert.equal(application.step, "done");
  assert.deepEqual(application.letterViolations, []);
});

test("setSelection resets the drafts and returns to selection", () => {
  const application = setSelection({ ...newApplication(OFFER, NOW), cvDraft: { hook: "x" }, violations: [{}], extrasLimit: 2, step: "preview" }, ["exp-2", "exp-1"]);
  assert.deepEqual(application.selection, ["exp-2", "exp-1"]);
  assert.equal(application.cvDraft, null);
  assert.deepEqual(application.violations, []);
  assert.equal(application.extrasLimit, null);
  assert.equal(application.step, "selection");
});

test("upsertApplication adds new applications first and replaces existing ones", () => {
  const first = newApplication("A", "2026-09-29T08:00:00.000Z");
  const second = newApplication("B", "2026-09-29T09:00:00.000Z");
  let profile = upsertApplication(upsertApplication(fixture(), first), second);
  assert.deepEqual(profile.applications.map((item) => item.offerText), ["B", "A"]);
  profile = upsertApplication(profile, { ...first, status: "sent" });
  assert.equal(findApplication(profile, first.id).status, "sent");
  assert.equal(profile.applications.length, 2);
});

test("setStatus records the first sending date only", () => {
  const sent = setStatus(newApplication(OFFER, NOW), "sent", "2026-09-30T10:00:00.000Z");
  assert.equal(sent.sentAt, "2026-09-30T10:00:00.000Z");
  assert.equal(setStatus(sent, "sent", "2026-10-05T10:00:00.000Z").sentAt, "2026-09-30T10:00:00.000Z");
  assert.equal(setStatus(sent, "rejected").status, "rejected");
  assert.equal(STATUS_LABELS.rejected, "Refus");
});

test("a prompt over 64 KiB is refused before any call", async () => {
  const { call, prompts } = scripted();
  const huge = { ...fixture(), experiences: fixture().experiences.map((item) => ({ ...item, context: "x".repeat(20000) })) };
  const application = { ...(await analysed()), selection: ["exp-1", "exp-2", "exp-3", "exp-4"] };
  await assert.rejects(runCv({ application, profile: huge, call, corpus: [] }), (error) => error.code === "prompt_too_large");
  assert.equal(prompts.length, 0);
});

test("recheckCv refreshes violations after a manual edit", async () => {
  const ready = await withCv();
  const edited = recheckCv({ ...ready, cvDraft: { ...ready.cvDraft, hook: "Disponible dès demain, Nexatek Robotics." } }, fixture());
  assert.ok(edited.violations.some((item) => item.rule === "R5"));
});
