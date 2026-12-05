import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeProfile, profileWarnings, ignoredKeys, staleAvailability, availabilityStart } from "../profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const TODAY = new Date("2026-12-07T12:00:00Z");

test("a complete profile has no warning", () => {
  assert.deepEqual(profileWarnings(normalizeProfile(fixture()), { today: TODAY }), []);
  assert.deepEqual(profileWarnings(normalizeProfile(fixture())), []);
});

test("profileWarnings lists what to improve, in order", () => {
  const weak = normalizeProfile({
    ...fixture(),
    availability: { contract: "stage", display: "Disponible dès mars" },
    qualities: [{ name: "Ténacité", proof: "" }],
    experiences: [
      { id: "exp-1", title: "Projet web", kind: "project", team: { collective: true }, achievements: ["Site livré"] },
      { id: "exp-2", title: "Stage", kind: "work" }
    ]
  });
  assert.deepEqual(profileWarnings(weak, { today: TODAY }), [
    "Ta disponibilité doit commencer par « Je suis disponible dès ».",
    "Ta disponibilité ne donne pas de mois de début lisible : écris par exemple « dès septembre 2027 ».",
    "« Projet web » : aucune réalisation chiffrée.",
    "« Projet web » : projet d'équipe sans ton rôle personnel.",
    "« Projet web » : aucun contexte (taille de l'équipe, utilisateurs, enjeu).",
    "« Stage » : aucune réalisation.",
    "« Stage » : aucun contexte (taille de l'équipe, utilisateurs, enjeu).",
    "2 expérience(s) sans « ce que j'y ai appris » : la lettre s'en sert pour parler de toi.",
    "« Ténacité » : qualité sans preuve, raconte un fait qui la montre."
  ]);
});

test("missing identity, availability and qualities are reported", () => {
  assert.deepEqual(profileWarnings(normalizeProfile({})), [
    "Ton nom est absent.",
    "Aucun moyen de te contacter : ajoute un mail ou un téléphone.",
    "Ta disponibilité est absente.",
    "Le contrat que tu cherches est absent : alternance, stage ou CDI.",
    "Aucune qualité humaine avec sa preuve : les recruteurs d'alternants regardent d'abord la motivation et le savoir-être."
  ]);
});

test("an alternance profile needs its rhythm, and a past availability must be updated", () => {
  const raw = fixture();
  raw.availability.rhythm = "";
  assert.deepEqual(profileWarnings(normalizeProfile(raw)), ["Ton rythme d'alternance est absent (par exemple « 3 semaines en entreprise, 1 semaine à l'école »)."]);
  const profile = normalizeProfile(fixture());
  assert.equal(staleAvailability(profile, new Date("2027-09-30T12:00:00Z")), "");
  assert.equal(staleAvailability(profile, new Date("2027-10-01T12:00:00Z")), "septembre 2027");
  assert.deepEqual(profileWarnings(profile, { today: new Date("2027-10-01T12:00:00Z") }), ["Ta disponibilité (septembre 2027) est passée : mets-la à jour."]);
});

test("the start month is read in the sentence when the field is empty", () => {
  assert.deepEqual(availabilityStart(normalizeProfile(fixture())), { year: 2027, month: 9 });
  assert.deepEqual(availabilityStart({ availability: { display: "Je suis disponible dès mars 2027" } }), { year: 2027, month: 3 });
  assert.equal(availabilityStart({ availability: { display: "Je suis disponible dès mars" } }), null);
  assert.equal(normalizeProfile({ availability: { display: "Je suis disponible dès septembre 2027 pour 12 mois." } }).availability.start, "2027-09");
});

test("unknown fields are listed so that nothing is lost in silence", () => {
  const raw = { identity: { fullName: "X", age: 3 }, applications: [], hobbies: [], experiences: [{ title: "T", stack: [] }], schemaVersion: 1 };
  assert.deepEqual(ignoredKeys(raw), ["identity.age", "hobbies", "experiences.stack"]);
  assert.deepEqual(ignoredKeys(fixture()), []);
  assert.deepEqual(profileWarnings(normalizeProfile(fixture()), { ignored: ["hobbies"] }), ["Champ inconnu ignoré : hobbies."]);
});

test("a headline that describes the job sought, or a long one, is reported", () => {
  const titled = (headline) => profileWarnings(normalizeProfile({ ...fixture(), identity: { ...fixture().identity, headline } }));
  assert.deepEqual(titled("Élève ingénieure en systèmes embarqués"), []);
  assert.deepEqual(titled("Stagiaire ingénieure"), []);
  assert.deepEqual(titled("Alternance ingénieure embarqué"), [
    "Ton titre (« Alternance ingénieure embarqué ») décrit un poste recherché : écris plutôt qui tu es (ta formation, ta spécialité). Il s'imprime sous ton nom dans la lettre, et le poste visé se choisit à chaque candidature."
  ]);
  assert.ok(titled("Recherche alternance 12 mois")[0].includes("décrit un poste recherché"));
  assert.deepEqual(titled("Élève ingénieure en systèmes embarqués, électronique numérique et traitement du signal"), [
    "Ton titre (« Élève ingénieure en systèmes embarqués, électronique numérique et traitement du signal ») est long : il s'imprime sous ton nom dans la lettre, garde une ligne courte."
  ]);
});
