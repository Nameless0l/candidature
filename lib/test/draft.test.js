import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";
import { checkAll } from "../checker.js";

const fixture = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));

test("normalizeDraft keeps a valid draft", () => {
  const draft = normalizeDraft(brouillon(), fixture());
  assert.deepEqual(draft.selection, ["exp-1", "exp-2", "exp-3"]);
  assert.equal(draft.kind, "offer");
  assert.equal(draft.language, "fr");
  assert.equal(draft.company, "Nexatek Robotics");
  assert.equal(draft.role, "Alternant développement embarqué");
  assert.equal(draft.color, "#002D72");
  assert.equal(draft.cvDraft.bullets["exp-2"].length, 2);
  assert.deepEqual(draft.cvDraft.unknownSkills, []);
  assert.equal(draft.contacts[0].emailStatus, "deduced");
  assert.equal(draft.contacts[0].relation, "recruteur");
  assert.equal(draft.offer.contract, "Alternance");
  assert.equal(draft.offer.reference, "NX-2027-014");
  assert.equal(draft.offer.status, "open");
  assert.deepEqual(draft.offer.conditions, {
    start: "2027-09", durationMonths: 12, durationMin: 12, contract: "Apprentissage", rhythm: "3 semaines en entreprise, 1 semaine à l'école",
    level: "Bac+5", location: "Cergy", nationality: "", clearance: "", deadline: "", confirmed: false, checked: []
  });
  assert.deepEqual(draft.availability, { display: "", start: "", durationMonths: null });
  assert.deepEqual(draft.letterDraft.recipient, { civility: "Madame", name: "Claire DURAND", title: "Chargée de recrutement" });
  assert.equal(draft.ownWords.length, 2);
  assert.deepEqual(draft.ignored, []);
});

test("normalizeDraft drops unknown experiences, reports foreign skills and bad values", () => {
  const raw = {
    ...brouillon(), selection: ["exp-9", "exp-2", "exp-2"], color: "rouge", extrasLimit: -1, template: "fantaisie", language: "de", brouillon: true,
    cvDraft: { hook: " Accroche ", skills: [{ category: "Langages", items: ["C", "Rust"] }] }, contacts: [{ title: "RH" }, { name: "Paul", email: "p@exemple.example" }]
  };
  const draft = normalizeDraft(raw, fixture());
  assert.deepEqual(draft.selection, ["exp-2"]);
  assert.equal(draft.cvDraft.hook, "Accroche");
  assert.equal(draft.cvDraft.headline, "Alternance Ingénieure Développement Embarqué");
  assert.deepEqual(draft.cvDraft.skills, [{ category: "Langages", items: ["C"] }]);
  assert.deepEqual(draft.cvDraft.unknownSkills, ["Rust"]);
  assert.deepEqual(draft.cvDraft.bullets, { "exp-2": [] });
  assert.equal(draft.color, "#002D72");
  assert.equal(draft.template, "");
  assert.equal(draft.language, "fr");
  assert.equal(draft.extrasLimit, null);
  assert.deepEqual(draft.contacts.map((item) => [item.name, item.emailStatus]), [["Paul", ""]]);
  assert.deepEqual(draft.ignored, ["brouillon"]);
});

test("normalizeDraft reads the conditions written in words", () => {
  const raw = brouillon();
  raw.offer.conditions = { start: "septembre 2027", duration: "12 à 24 mois", deadline: "31/01/2027", confirmed: "oui" };
  const { conditions } = normalizeDraft(raw, fixture()).offer;
  assert.equal(conditions.start, "2027-09");
  assert.deepEqual([conditions.durationMin, conditions.durationMonths], [12, 24]);
  assert.equal(conditions.deadline, "31/01/2027");
  assert.equal(conditions.contract, "Alternance");
  assert.equal(conditions.confirmed, false);
});

test("normalizeDraft survives garbage", () => {
  const draft = normalizeDraft(null, fixture());
  assert.deepEqual(draft.selection, []);
  assert.equal(draft.analysis.domain, "general");
  assert.equal(draft.messages.linkedinNote, "");
  assert.equal(draft.messages.alumniMessage, "");
  assert.deepEqual(draft.letterDraft, { subject: "", paragraphs: [], recipient: { civility: "", name: "", title: "" }, closing: "" });
  assert.deepEqual(draft.target, { activity: "", facts: [] });
  assert.deepEqual(draft.state, { generatedAt: "", sentAt: "", followUps: [], status: "" });
});

test("the fixture draft passes every rule without a single warning", () => {
  const profile = fixture();
  const draft = normalizeDraft(brouillon(), profile);
  assert.deepEqual(checkAll({ profile, application: draft, today: new Date("2026-12-07T12:00:00Z") }), []);
});

test("normalizeDraft reads an availability written for one application and the confirmed conditions", () => {
  const raw = brouillon();
  raw.availability = { display: " Je suis disponible dès février 2027 pour 6 mois ", start: "2030-01" };
  raw.offer.conditions.checked = ["nationality", "", 3];
  const draft = normalizeDraft(raw, fixture());
  assert.deepEqual(draft.availability, { display: "Je suis disponible dès février 2027 pour 6 mois", start: "2027-02", durationMonths: 6 });
  assert.deepEqual(draft.offer.conditions.checked, ["nationality"]);
  assert.deepEqual(draft.ignored, []);
  raw.availability = { display: "Je suis disponible dès mars 2027 pour 4 à 6 mois" };
  assert.deepEqual(normalizeDraft(raw, fixture()).availability, { display: "Je suis disponible dès mars 2027 pour 4 à 6 mois", start: "2027-03", durationMonths: null });
});
