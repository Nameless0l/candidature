import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareConditions, conditionViolations, conditionReport, contractKind, detectStart, STALE_OFFER_DAYS } from "../offer.js";
import { normalizeProfile } from "../profile.js";
import { normalizeDraft } from "../draft.js";

const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const draft = (change = () => {}) => {
  const raw = JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
  change(raw);
  return normalizeDraft(raw, profile());
};
const TODAY = new Date("2026-12-07T12:00:00Z");
const compare = (application, today = TODAY) => compareConditions({ profile: profile(), application, today });
const violations = (application, today = TODAY) => conditionViolations({ profile: profile(), application, today });
const verdicts = (rows) => Object.fromEntries(rows.map((row) => [row.key, row.verdict]));

test("the sample offer matches the sample profile on every point", () => {
  assert.deepEqual(verdicts(compare(draft())), { start: "ok", duration: "ok", contract: "ok", level: "ok", rhythm: "ok", location: "ok" });
  assert.deepEqual(violations(draft()), []);
});

test("a start date that differs by more than a month blocks until the student confirms", () => {
  const [violation] = violations(draft((raw) => { raw.offer.conditions.start = "2028-09"; }));
  assert.deepEqual([violation.rule, violation.level, violation.field], ["R17", "error", "conditions.start"]);
  assert.ok(violation.message.startsWith("L'offre commence en septembre 2028, ton profil dit septembre 2027."));
  assert.ok(violation.message.includes("offer.conditions.confirmed"));
  const confirmed = draft((raw) => { Object.assign(raw.offer.conditions, { start: "2028-09", confirmed: true }); });
  assert.deepEqual(violations(confirmed).map((item) => item.level), ["warning"]);
  assert.deepEqual(violations(draft((raw) => { raw.offer.conditions.start = "2027-10"; })), []);
});

test("the start date is read in the offer text when the draft does not give it", () => {
  assert.deepEqual(detectStart("Poste à pourvoir. Début : septembre 2027."), { year: 2027, month: 9 });
  assert.deepEqual(detectStart("Démarrage le 01/03/2027 à Massy"), { year: 2027, month: 3 });
  assert.deepEqual(detectStart("À partir de janvier 2027"), { year: 2027, month: 1 });
  assert.equal(detectStart("Entreprise fondée en mars 2019."), null);
  const [start] = compare(draft((raw) => { raw.offer.conditions.start = ""; }));
  assert.equal(start.verdict, "ok");
  assert.ok(start.message.includes("offer.conditions.start"));
  const silent = compare(draft((raw) => { raw.offer.conditions.start = ""; raw.offerText = "Nexatek Robotics recrute."; }))[0];
  assert.deepEqual([silent.key, silent.verdict], ["start", "à confirmer"]);
});

test("an offer whose start is already past is treated as closed", () => {
  const rows = compare(draft(), new Date("2027-11-02T12:00:00Z"));
  assert.deepEqual(rows.filter((row) => row.verdict === "écart").map((row) => row.key), ["availability", "startPast"]);
  assert.deepEqual(violations(draft(), new Date("2027-11-02T12:00:00Z")).map((item) => [item.rule, item.level]), [["R17", "warning"], ["R17", "error"], ["R18", "warning"]]);
});

test("duration, contract, level, rhythm and location are compared", () => {
  const other = draft((raw) => {
    Object.assign(raw.offer.conditions, { durationMonths: 24, contract: "Stage", level: "Bac+3", rhythm: "4 jours en entreprise, 1 jour à l'école", location: "Toulouse" });
  });
  assert.deepEqual(verdicts(compare(other)), {
    start: "ok", duration: "écart", contract: "écart", level: "à confirmer", rhythm: "à confirmer", location: "à confirmer"
  });
  assert.ok(violations(other).every((item) => item.rule === "R17" && item.level === "warning"));
  const range = draft((raw) => { delete raw.offer.conditions.durationMonths; raw.offer.conditions.duration = "12 à 24 mois"; });
  assert.equal(verdicts(compare(range)).duration, "ok");
});

test("a contract the profile does not name is left to confirm", () => {
  const base = profile();
  const blank = { ...base, availability: { ...base.availability, contract: "" } };
  const row = compareConditions({ profile: blank, application: draft(), today: TODAY }).find((item) => item.key === "contract");
  assert.deepEqual([row.verdict, row.message], ["à confirmer", "L'offre est un contrat « Apprentissage » : ton profil ne dit pas quel contrat tu cherches."]);
  const odd = { ...base, availability: { ...base.availability, contract: "mission" } };
  const other = compareConditions({ profile: odd, application: draft(), today: TODAY }).find((item) => item.key === "contract");
  assert.deepEqual([other.verdict, other.message], ["à confirmer", "L'offre est un contrat « Apprentissage », ton profil dit « mission » : confirme que c'est ce que tu cherches."]);
});

test("nationality, clearance, deadline, closed status and old age are flagged", () => {
  const strict = draft((raw) => {
    Object.assign(raw.offer.conditions, { nationality: "Nationalité française exigée", clearance: "Habilitation Confidentiel Défense", deadline: "2026-11-30" });
    raw.offer.status = "closed";
    raw.offer.publishedAt = "2026-08-01";
  });
  assert.deepEqual(violations(strict).map((item) => [item.rule, item.level, item.field]), [
    ["R17", "warning", "conditions.nationality"],
    ["R17", "warning", "conditions.clearance"],
    ["R18", "error", "conditions.deadline"],
    ["R18", "error", "conditions.status"],
    ["R18", "warning", "conditions.age"]
  ]);
  strict.offer.conditions.confirmed = true;
  assert.deepEqual(violations(strict).filter((item) => item.level === "error").map((item) => item.field), ["conditions.status"]);
});

test("a spontaneous application has no offer date to chase", () => {
  const spontaneous = draft((raw) => { raw.kind = "spontaneous"; raw.offerText = ""; raw.offer = {}; });
  const rows = compare(spontaneous);
  assert.equal(rows.some((row) => row.key === "start"), false);
  assert.ok(rows.every((row) => row.verdict === "ok"));
});

test("contractKind groups the names of contracts", () => {
  assert.equal(contractKind("Contrat d'apprentissage"), "alternance");
  assert.equal(contractKind("Contrat de professionnalisation"), "alternance");
  assert.equal(contractKind("Stage de fin d'études"), "stage");
  assert.equal(contractKind("Internship"), "stage");
  assert.equal(contractKind("CDI à l'international"), "cdi");
  assert.equal(contractKind("V.I.E"), "vie");
  assert.equal(contractKind("Thèse CIFRE"), "these");
  assert.equal(contractKind("mission"), "");
  assert.equal(STALE_OFFER_DAYS, 90);
});

test("a condition the student confirmed leaves the open list, a gap stays a gap", () => {
  const strict = (checked) => draft((raw) => {
    Object.assign(raw.offer.conditions, { nationality: "Nationalité française exigée", clearance: "Habilitation Confidentiel Défense", checked });
  });
  const report = (application) => conditionReport({ profile: profile(), application, today: TODAY });
  assert.deepEqual(report(draft()), { ok: true, confirmed: false, blocking: [], open: [], rows: compare(draft()) });
  assert.deepEqual([report(strict([])).ok, report(strict([])).open], [true, ["nationality", "clearance"]]);
  const one = report(strict(["nationality"]));
  assert.deepEqual([one.ok, one.blocking, one.open], [true, [], ["clearance"]]);
  assert.deepEqual(one.rows.find((row) => row.key === "nationality"), {
    key: "nationality", label: "Nationalité ou droit au travail", offer: "Nationalité française exigée", profile: "", verdict: "confirmé", message: "Confirmé par l'étudiant."
  });
  assert.deepEqual(violations(strict(["nationality", "clearance"])), []);
  const late = report(draft((raw) => { Object.assign(raw.offer.conditions, { start: "2028-09", checked: ["start"] }); }));
  assert.deepEqual([late.ok, late.blocking, verdicts(late.rows).start], [false, ["start"], "écart"]);
  const accepted = report(draft((raw) => { Object.assign(raw.offer.conditions, { start: "2028-09", confirmed: true }); }));
  assert.deepEqual([accepted.ok, accepted.confirmed, accepted.blocking], [true, true, []]);
});

test("an availability written for one application replaces the profile's in the comparison", () => {
  const winter = (availability) => draft((raw) => {
    Object.assign(raw.offer.conditions, { start: "2027-02", durationMonths: 6 });
    if (availability) raw.availability = { display: availability };
  });
  const [blocked, shorter] = violations(winter());
  assert.ok(blocked.message.startsWith("L'offre commence en février 2027, ton profil dit septembre 2027."));
  assert.equal(shorter.message, "L'offre dure 6 mois, ton profil dit 12 mois.");

  const fits = winter("Je suis disponible dès février 2027 pour 6 mois");
  assert.deepEqual(violations(fits), []);
  assert.deepEqual(compare(fits).slice(0, 2).map((row) => [row.key, row.profile, row.verdict]), [["start", "février 2027", "ok"], ["duration", "6 mois", "ok"]]);

  const off = violations(winter("Je suis disponible dès juin 2027 pour 3 mois"));
  assert.deepEqual(off.map((item) => item.level), ["error", "warning"]);
  assert.ok(off[0].message.startsWith("L'offre commence en février 2027, cette candidature dit juin 2027."));
  assert.equal(off[1].message, "L'offre dure 6 mois, cette candidature dit 3 mois.");

  const past = compare(winter("Je suis disponible dès septembre 2026"));
  assert.deepEqual([past[0].key, past[0].label, past[0].verdict], ["availability", "Disponibilité de cette candidature", "écart"]);
  assert.equal(past[2].message, "L'offre dure 6 mois, ton profil dit 12 mois.");

  const vague = compare(winter("Je suis disponible dès que possible"));
  assert.deepEqual([vague[0].verdict, vague[0].message], ["à confirmer", "La disponibilité de cette candidature ne donne pas de mois de début lisible."]);
});
