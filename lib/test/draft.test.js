import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";
import { checkCv, checkLetter, checkMessages } from "../checker.js";

const fixture = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));

test("normalizeDraft keeps a valid draft", () => {
  const draft = normalizeDraft(brouillon(), fixture());
  assert.deepEqual(draft.selection, ["exp-1", "exp-2", "exp-3"]);
  assert.equal(draft.company, "Nexatek Robotics");
  assert.equal(draft.role, "Alternant développement embarqué");
  assert.equal(draft.color, "#002D72");
  assert.equal(draft.cvDraft.bullets["exp-2"].length, 1);
  assert.equal(draft.contacts[0].emailStatus, "deduced");
  assert.equal(draft.offer.contract, "Alternance");
});

test("normalizeDraft drops unknown experiences, foreign skills and bad values", () => {
  const raw = { ...brouillon(), selection: ["exp-9", "exp-2", "exp-2"], color: "rouge", extrasLimit: -1, cvDraft: { hook: " Accroche ", skills: [{ category: "Langages", items: ["C", "Rust"] }] }, contacts: [{ title: "RH" }] };
  const draft = normalizeDraft(raw, fixture());
  assert.deepEqual(draft.selection, ["exp-2"]);
  assert.equal(draft.cvDraft.hook, "Accroche");
  assert.equal(draft.cvDraft.headline, "Alternance Ingénieur Développement Embarqué");
  assert.deepEqual(draft.cvDraft.skills, [{ category: "Langages", items: ["C"] }]);
  assert.deepEqual(draft.cvDraft.bullets, { "exp-2": [] });
  assert.equal(draft.color, "#002D72");
  assert.equal(draft.extrasLimit, null);
  assert.deepEqual(draft.contacts, []);
});

test("normalizeDraft survives garbage", () => {
  const draft = normalizeDraft(null, fixture());
  assert.deepEqual(draft.selection, []);
  assert.equal(draft.analysis.domain, "general");
  assert.equal(draft.messages.linkedinNote, "");
  assert.deepEqual(draft.letterDraft, { subject: "", paragraphs: [] });
});

test("the fixture draft passes every rule", () => {
  const profile = fixture();
  const draft = normalizeDraft(brouillon(), profile);
  const found = [
    ...checkCv({ profile, application: draft }),
    ...checkLetter({ profile, application: draft }),
    ...checkMessages({ profile, application: draft })
  ];
  assert.deepEqual(found, []);
});
