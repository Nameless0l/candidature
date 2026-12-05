import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkMessages } from "../checker.js";
import { normalizeProfile } from "../profile.js";
import { normalizeDraft } from "../draft.js";
import { MESSAGE_LIMITS, LINKEDIN_NOTE_MAX } from "../rules.js";

const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const OFFER = "Nexatek Robotics recrute un alternant en embarqué.";
const check = (messages, extra = {}) => {
  const owner = profile();
  return checkMessages({ profile: owner, application: normalizeDraft({ offerText: OFFER, messages, ...extra }, owner) });
};
const found = (violations) => violations.map((item) => `${item.rule}:${item.level}:${item.field}`);

test("clean messages pass, including the classmate's own phone number", () => {
  assert.deepEqual(check({
    emailSubject: "Candidature en alternance, Camille MARTIN",
    emailBody: "Bonjour,\nJe suis disponible dès septembre 2027.\nCamille MARTIN\n(+33) 6 00 00 00 00",
    linkedinNote: "Bonjour, je candidate chez Nexatek Robotics."
  }), []);
  assert.deepEqual(check(undefined), []);
});

test("the writing rules apply to every message", () => {
  const all = found(check({ emailBody: "Profil motivé \u2014 disponible dès demain.", followUp: "J'ai développé un robot.", thankYou: "Merci. J'ai conçu ce robot." }));
  assert.ok(all.includes("R1:error:messages.emailBody"));
  assert.ok(all.includes("R2:error:messages.emailBody"));
  assert.ok(all.includes("R5:error:messages.emailBody"));
  assert.ok(all.includes("R4:error:messages.followUp"));
  assert.ok(all.includes("R4:error:messages.thankYou"));
});

test("a number absent from the profile and the offer is only a warning in a message", () => {
  assert.deepEqual(found(check({ followUp: "Je reviens vers vous après 15 jours." })), ["R7:warning:messages.followUp"]);
});

test("the LinkedIn note is capped at 200 characters, the limit of a free account", () => {
  assert.equal(LINKEDIN_NOTE_MAX, 200);
  assert.deepEqual(found(check({ linkedinNote: "a".repeat(201) })), ["R15:error:messages.linkedinNote"]);
  assert.deepEqual(check({ linkedinNote: "a".repeat(200) }), []);
  assert.deepEqual(found(check({ alumniNote: "a".repeat(201) })), ["R15:error:messages.alumniNote"]);
});

test("every written limit is enforced", () => {
  const long = (count) => Array.from({ length: count }, () => "bonjour").join(" ");
  assert.deepEqual(found(check({ emailBody: long(MESSAGE_LIMITS.emailBody.words + 1) })), ["R15:error:messages.emailBody"]);
  assert.deepEqual(check({ emailBody: long(MESSAGE_LIMITS.emailBody.words) }), []);
  assert.deepEqual(found(check({ followUp: long(81), followUp2: long(61), thankYou: long(81) })), ["R15:error:messages.followUp", "R15:error:messages.followUp2", "R15:error:messages.thankYou"]);
  assert.deepEqual(found(check({ linkedinMessage: "a".repeat(601) })), ["R15:error:messages.linkedinMessage"]);
});

test("R16 flags empty formulas and an email subject without name or reference", () => {
  assert.deepEqual(found(check({ followUp: "Je me permets de revenir vers vous. N'hésitez pas." })), ["R16:warning:messages.followUp", "R16:warning:messages.followUp"]);
  assert.deepEqual(found(check({ emailSubject: "Candidature en alternance" })), ["R16:warning:messages.emailSubject"]);
  const referenced = { offer: { reference: "NX-2027-014" } };
  assert.deepEqual(found(check({ emailSubject: "Candidature en alternance, Camille MARTIN" }, referenced)), ["R16:warning:messages.emailSubject"]);
  assert.deepEqual(check({ emailSubject: "Candidature en alternance, réf. NX-2027-014, Camille MARTIN" }, referenced), []);
});

test("names of contacts are not treated as inventions", () => {
  const contacts = [{ name: "Claire DURAND", title: "Recruteuse", source: "https://exemple.example/equipe" }];
  assert.deepEqual(check({ linkedinNote: "Bonjour Claire, je candidate chez Nexatek Robotics." }, { contacts }), []);
  assert.deepEqual(found(check({ linkedinNote: "Bonjour Sophie, je candidate chez Nexatek Robotics." }, { contacts })), ["R8:warning:messages.linkedinNote"]);
});

test("the minutes asked of a contact are not a figure to prove", () => {
  assert.deepEqual(check({
    linkedinMessage: "Auriez-vous quinze minutes pour un échange ?",
    emailBody: "Bonjour,\nAuriez-vous 15 minutes cette semaine ?",
    followUp2: "Auriez-vous 20 min à m'accorder ?"
  }), []);
  assert.deepEqual(found(check({ followUp: "Auriez-vous 15 minutes après ces 23 jours ?" })), ["R7:warning:messages.followUp"]);
});

test("an availability written for one application can be quoted in a message", () => {
  const own = { availability: { display: "Je suis disponible dès février 2027 pour 7 mois" } };
  assert.deepEqual(check({ emailBody: "Bonjour,\nJe suis disponible dès février 2027 pour 7 mois." }, own), []);
  assert.deepEqual(found(check({ emailBody: "Bonjour,\nJe suis disponible dès février 2027 pour 7 mois." })), ["R7:warning:messages.emailBody"]);
});
