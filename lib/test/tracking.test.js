import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STATUSES, MAX_FOLLOW_UPS, MAX_FOLLOW_UP_DAYS, parseStatus, normalizeTracking, trackingEntry, addApplication, setStatus, nextAction, dueActions, trackingTable, summary
} from "../tracking.js";
import { normalizeProfile } from "../profile.js";
import { normalizeDraft } from "../draft.js";
import { parseDay } from "../dates.js";

const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const draft = (change = () => {}) => {
  const raw = JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
  change(raw);
  return normalizeDraft(raw, profile());
};
const make = (id, sentAt, company = "Nexatek Robotics") => normalizeTracking({ applications: [{ id, sentAt, company }] }).applications[0];
const day = parseDay;

test("parseStatus accepts a status without its accents or capitals", () => {
  assert.deepEqual(STATUSES, ["Envoyée", "Relancée", "Entretien", "Refus", "Acceptée", "Sans réponse", "Abandonnée"]);
  assert.equal(MAX_FOLLOW_UPS, 2);
  assert.equal(parseStatus("relancee"), "Relancée");
  assert.equal(parseStatus("SANS RÉPONSE"), "Sans réponse");
  assert.equal(parseStatus("perdue"), "");
  assert.equal(parseStatus(undefined), "");
});

test("trackingEntry describes the application that was sent", () => {
  const { contacts, ...entry } = trackingEntry({ profile: profile(), application: draft(), date: day("2026-12-07") });
  assert.deepEqual(entry, {
    id: "2026-12-07-nexatek_robotics",
    company: "Nexatek Robotics",
    role: "Alternant développement embarqué",
    contract: "Alternance",
    kind: "offer",
    url: "https://carrieres.nexatek-robotics.example/offres/NX-2027-014",
    source: "Site carrières",
    reference: "NX-2027-014",
    sentAt: "2026-12-07",
    status: "Envoyée",
    followUps: [],
    followUpDays: 10,
    contact: "Claire DURAND",
    documents: [
      "cv_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf",
      "lm_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf"
    ],
    history: [{ date: "2026-12-07", status: "Envoyée", note: "" }]
  });
  assert.ok(contacts.includes("claire.durand@nexatek-robotics.example (à vérifier)"));
  const spontaneous = trackingEntry({ profile: profile(), application: draft((raw) => { raw.kind = "spontaneous"; raw.offer = {}; }), date: day("2026-12-07") });
  assert.equal(spontaneous.source, "Candidature spontanée");
  assert.equal(spontaneous.kind, "spontaneous");
});

test("normalizeTracking drops what it cannot read", () => {
  const tracking = normalizeTracking({
    applications: [
      { id: "a", sentAt: "07/12/2026", status: "relancee", followUps: ["2026-12-18", "bientôt"], history: [{ date: "x", status: "Envoyée" }] },
      { id: "", sentAt: "2026-12-07" },
      { id: "b" },
      null
    ]
  });
  assert.equal(tracking.schemaVersion, 1);
  assert.equal(tracking.applications.length, 1);
  const [entry] = tracking.applications;
  assert.deepEqual([entry.sentAt, entry.status, entry.followUps, entry.history], ["2026-12-07", "Relancée", ["2026-12-18"], []]);
  assert.deepEqual(normalizeTracking(null), { schemaVersion: 1, applications: [] });
});

test("addApplication replaces an entry with the same id and sorts by date", () => {
  let tracking = normalizeTracking({});
  tracking = addApplication(tracking, make("b", "2026-12-09"));
  tracking = addApplication(tracking, make("a", "2026-12-07"));
  tracking = addApplication(tracking, make("b", "2026-12-08", "Autre"));
  assert.deepEqual(tracking.applications.map((item) => [item.id, item.sentAt, item.company]), [["a", "2026-12-07", "Nexatek Robotics"], ["b", "2026-12-08", "Autre"]]);
});

test("the follow-up calendar: first at ten days, a second and last one, then close", () => {
  const entry = make("a", "2026-12-07");
  assert.equal(nextAction(entry, day("2026-12-16")).late, -1);
  assert.deepEqual(nextAction(entry, day("2026-12-17")), {
    id: "a", action: "relancer", due: "17/12/2026", late: 0, message: "Nexatek Robotics : première relance à envoyer (prévue le 17/12/2026)."
  });
  assert.equal(nextAction(entry, day("2026-12-07"), 14).due, "21/12/2026");

  const once = setStatus({ schemaVersion: 1, applications: [entry] }, "a", "Relancée", { date: day("2026-12-18") });
  assert.equal(once.error, "");
  assert.deepEqual(once.entry.followUps, ["2026-12-18"]);
  assert.equal(nextAction(once.entry, day("2026-12-20")).message, "Nexatek Robotics : seconde et dernière relance prévue le 28/12/2026.");

  const twice = setStatus(once.tracking, "a", "Relancée", { date: day("2027-01-04") });
  assert.equal(nextAction(twice.entry, day("2027-01-13")), null);
  assert.deepEqual(nextAction(twice.entry, day("2027-01-14")), {
    id: "a", action: "classer", due: "14/01/2027", late: 0, message: "Nexatek Robotics : deux relances sans réponse, classe la candidature en « Sans réponse »."
  });

  const third = setStatus(twice.tracking, "a", "Relancée", { date: day("2027-01-20") });
  assert.equal(third.error, "Déjà 2 relances pour Nexatek Robotics : pas de troisième.");
  assert.equal(third.tracking, twice.tracking);

  const interview = setStatus(twice.tracking, "a", "Entretien", { date: day("2027-01-10"), note: " visio " });
  assert.equal(nextAction(interview.entry, day("2027-02-01")), null);
  assert.deepEqual(interview.entry.history.at(-1), { date: "2027-01-10", status: "Entretien", note: "visio" });
  assert.equal(setStatus(twice.tracking, "zz", "Refus", { date: day("2027-01-10") }).error, "Candidature introuvable : zz.");
});

test("a follow-up never falls on a weekend or a public holiday", () => {
  assert.equal(nextAction(make("a", "2026-10-07"), day("2026-10-08")).due, "19/10/2026");
  assert.equal(nextAction(make("b", "2026-12-15"), day("2026-12-16")).due, "28/12/2026");
});

test("a large group gets its first follow-up later, the second one stays ten days after", () => {
  const entry = trackingEntry({ profile: profile(), application: draft(), date: day("2026-12-07"), followUpDays: 14 });
  assert.equal(entry.followUpDays, 14);
  assert.equal(nextAction(entry, day("2026-12-08")).due, "21/12/2026");
  const once = setStatus({ schemaVersion: 1, applications: [entry] }, entry.id, "Relancée", { date: day("2026-12-21") });
  assert.equal(nextAction(once.entry, day("2026-12-22")).due, "31/12/2026");
  assert.equal(MAX_FOLLOW_UP_DAYS, 60);
  assert.equal(normalizeTracking({ applications: [{ id: "a", sentAt: "2026-12-07", followUpDays: 400 }] }).applications[0].followUpDays, 10);
});

test("dueActions, the table and the summary", () => {
  const tracking = { schemaVersion: 1, applications: [make("a", "2026-12-01", "Alpha"), make("b", "2026-12-07", "Beta"), { ...make("c", "2026-11-02", "Gamma"), status: "Refus" }] };
  const due = dueActions(tracking, day("2026-12-14"));
  assert.deepEqual(due.now.map((item) => item.id), ["a"]);
  assert.deepEqual(due.later.map((item) => item.id), ["b"]);
  const table = trackingTable(tracking, day("2026-12-14"));
  assert.equal(table.columns.length, 12);
  assert.deepEqual(table.rows.map((row) => [row[0], row[5], row[6], row[8]]), [
    ["Alpha", "01/12/2026", "Envoyée", "11/12/2026"],
    ["Beta", "07/12/2026", "Envoyée", "17/12/2026"],
    ["Gamma", "02/11/2026", "Refus", ""]
  ]);
  assert.equal(table.tsv.split("\n").length, 4);
  assert.deepEqual(summary(tracking), { total: 3, "Envoyée": 2, "Relancée": 0, Entretien: 0, Refus: 1, "Acceptée": 0, "Sans réponse": 0, "Abandonnée": 0 });
});
