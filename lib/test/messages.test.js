import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkMessages } from "../checker.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const OFFER = "Nexatek Robotics recrute un alternant en embarqué.";
const check = (messages) => checkMessages({ profile: fixture(), application: { offerText: OFFER, messages } });

test("clean messages pass, including the classmate's own phone number", () => {
  assert.deepEqual(check({
    emailSubject: "Candidature en alternance",
    emailBody: "Bonjour,\nJe suis disponible dès septembre 2026.\nCamille MARTIN\n(+33) 6 00 00 00 00",
    linkedinNote: "Bonjour Claire, je candidate chez Nexatek Robotics."
  }), []);
  assert.deepEqual(check(undefined), []);
});

test("the writing rules apply to every message", () => {
  const found = check({ emailBody: "Profil motivé \u2014 disponible dès demain.", followUp: "J'ai développé un robot." }).map((item) => `${item.rule}:${item.field}`);
  assert.ok(found.includes("R1:messages.emailBody"));
  assert.ok(found.includes("R2:messages.emailBody"));
  assert.ok(found.includes("R5:messages.emailBody"));
  assert.ok(found.includes("R4:messages.followUp"));
});

test("a number absent from the profile and the offer is only a warning in a message", () => {
  const found = check({ followUp: "Je reviens vers vous après 15 jours." });
  assert.deepEqual(found.map((item) => [item.rule, item.level]), [["R7", "warning"]]);
});

test("the LinkedIn note is capped at 300 characters", () => {
  assert.deepEqual(check({ linkedinNote: "a".repeat(301) }).map((item) => item.rule), ["R15"]);
  assert.deepEqual(check({ linkedinNote: "a".repeat(300) }), []);
});
