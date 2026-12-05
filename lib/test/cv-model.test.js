import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel, frenchLongDate, pickTemplate, LABELS } from "../cv-model.js";
import { normalizeProfile } from "../profile.js";
import { normalizeDraft } from "../draft.js";
import { TEMPLATES } from "../rules.js";

const fixture = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const draft = (change = () => {}) => {
  const raw = brouillon();
  change(raw);
  return normalizeDraft(raw, fixture());
};
const plain = (value) => value.replace(/\u00A0/g, " ");
const TODAY = new Date("2026-12-07T12:00:00Z");

test("buildCvModel follows the selection order and sanitizes facts", () => {
  const profile = fixture();
  profile.experiences[0].period = "2025\u20132026";
  const application = draft((raw) => {
    raw.selection = ["exp-2", "exp-1"];
    raw.cvDraft.headline = "Alternance \u2014 Embarqué";
    raw.cvDraft.bullets["exp-1"] = ["Puce A", " "];
  });
  const model = buildCvModel({ profile, application });
  assert.deepEqual(model.experiences.map((item) => item.id), ["exp-2", "exp-1"]);
  assert.equal(model.headline, "Alternance, Embarqué");
  assert.equal(model.experiences[1].period, "2025 à 2026");
  assert.deepEqual(model.experiences[1].bullets, ["Puce A"]);
  assert.equal(model.experiences[0].context, "ENSEA, projet d'équipe de 4 personnes");
  assert.equal(model.experiences[1].context, "Tilia Instruments, Massy");
  assert.equal(model.experiences[1].tech, "C, STM32, FreeRTOS, I2C");
  assert.equal(model.color, "#002D72");
  assert.deepEqual(model.languages, ["Anglais (C1)"]);
  assert.deepEqual(model.links, [{ url: "https://github.com/camille-martin-exemple", label: "github.com/camille-martin-exemple" }]);
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(model)));
});

test("the header keeps availability and rhythm apart, and the model carries the PDF metadata", () => {
  const model = buildCvModel({ profile: fixture(), application: draft() });
  assert.equal(model.availability, "Je suis disponible dès septembre 2027 pour 12 mois");
  assert.equal(model.rhythm, "Rythme : 3 semaines en entreprise, 1 semaine à l'école");
  assert.deepEqual(model.meta, {
    title: "CV, Camille MARTIN, Alternance Ingénieure Développement Embarqué",
    author: "Camille MARTIN",
    subject: "Alternance Ingénieure Développement Embarqué, Nexatek Robotics",
    lang: "fr-FR"
  });
  assert.deepEqual(model.changes, []);
});

test("numbers stay tied to their unit and odd characters are reported", () => {
  const model = buildCvModel({
    profile: fixture(),
    application: draft((raw) => { raw.cvDraft.bullets["exp-1"] = ["Latence de 12 ms ✅ tenue\u202F: 3\u00A0ms 🚀."]; })
  });
  assert.equal(model.experiences[0].bullets[0], "Latence de 12\u00A0ms tenue\u00A0: 3\u00A0ms .");
  assert.deepEqual(model.changes.map((item) => [item.code, item.action]), [["U+2705", "retiré"], ["U+1F680", "retiré"]]);
});

test("buildCvModel applies the extras limit and falls back to profile skills", () => {
  assert.equal(buildCvModel({ profile: fixture(), application: { ...draft(), extrasLimit: 1 } }).extras.length, 1);
  assert.equal(buildCvModel({ profile: fixture(), application: draft() }).extras.length, 2);
  const noSkills = buildCvModel({ profile: fixture(), application: draft((raw) => { raw.cvDraft.skills = []; raw.analysis.skills = []; }) });
  assert.deepEqual(noSkills.skills.map((group) => group.category), ["Langages", "Outils"]);
});

test("pickTemplate honours the override, the draft, the profile, then the name", () => {
  const profile = fixture();
  assert.equal(pickTemplate({ profile, application: { template: "epure" }, override: "moderne" }), "moderne");
  assert.equal(pickTemplate({ profile, application: { template: "epure" }, override: "fantaisie" }), "epure");
  assert.equal(pickTemplate({ profile, application: {} }), "classique");
  const names = ["Camille MARTIN", "Inès BENALI", "Lucas PETIT", "Awa DIALLO", "Hugo ROUX", "Mei CHEN"];
  const picked = names.map((fullName) => pickTemplate({ profile: { identity: { fullName } }, application: {} }));
  assert.ok(picked.every((template) => TEMPLATES.includes(template)));
  assert.deepEqual(picked, names.map((fullName) => pickTemplate({ profile: { identity: { fullName } }, application: {} })));
  assert.ok(new Set(picked).size >= 2);
  assert.equal(buildCvModel({ profile, application: draft(), template: "moderne" }).template, "moderne");
});

test("buildLetterModel elides « de » before a name that starts with a vowel", () => {
  const named = (name, civility = "") => buildLetterModel({ profile: fixture(), application: draft((raw) => { raw.letterDraft.recipient = { civility, name, title: "" }; }), date: TODAY }).recipient[0];
  assert.equal(named("Inès ROCHE"), "À l'attention d'Inès ROCHE");
  assert.equal(named("Hélène PETIT"), "À l'attention d'Hélène PETIT");
  assert.equal(named("Claire DURAND"), "À l'attention de Claire DURAND");
  assert.equal(named("Inès ROCHE", "Madame"), "À l'attention de Madame Inès ROCHE");
});

test("buildLetterModel addresses the recipient and builds the date line", () => {
  const model = buildLetterModel({ profile: fixture(), application: draft(), date: TODAY });
  assert.equal(model.dateLine, "Cergy, le 7 décembre 2026");
  assert.equal(model.status, "Élève ingénieure en systèmes embarqués");
  assert.deepEqual(model.recipient, ["À l'attention de Madame Claire DURAND", "Chargée de recrutement"]);
  assert.equal(model.greeting, "Madame,");
  assert.equal(model.formula, "Je vous prie d'agréer, Madame, l'expression de mes salutations distinguées.");
  assert.equal(model.closing, LABELS.fr.closing);
  assert.equal(model.paragraphs.length, 5);
  assert.equal(model.company, "Nexatek Robotics");
  assert.equal(model.meta.title, "Lettre de motivation, Camille MARTIN, Nexatek Robotics");
});

test("buildLetterModel falls back to the recruitment team and drops empty paragraphs", () => {
  const application = draft((raw) => { raw.letterDraft = { subject: "Candidature", paragraphs: ["Un.", " ", "Deux."], closing: "Au plaisir d'échanger." }; });
  const model = buildLetterModel({ profile: fixture(), application, dateText: "29 septembre 2026" });
  assert.equal(model.dateLine, "Cergy, le 29 septembre 2026");
  assert.deepEqual(model.recipient, ["Service Recrutement"]);
  assert.equal(model.greeting, "Madame, Monsieur,");
  assert.equal(model.formula, "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.");
  assert.deepEqual(model.paragraphs, ["Un.", "Deux."]);
  assert.equal(model.closing, "Au plaisir d'échanger.");
});

test("an English application gets English labels, dates and letter conventions", () => {
  const application = draft((raw) => {
    raw.language = "en";
    raw.cvDraft.translated = {
      availability: "Available from September 2027 for 12 months",
      status: "Engineering student in embedded systems",
      languages: ["French (native)", "English (C1)"],
      experiences: { "exp-2": { title: "Line-following robot", context: "ENSEA, team project of 4" } },
      education: { "edu-1": { degree: "Engineering degree, embedded systems" } }
    };
    raw.letterDraft.recipient = { civility: "Madame", name: "Claire DURAND", title: "Recruiter" };
  });
  const cv = buildCvModel({ profile: fixture(), application });
  assert.equal(cv.language, "en");
  assert.equal(cv.labels.experience, "Experience and projects");
  assert.equal(cv.availability, "Available from September 2027 for 12 months");
  assert.equal(cv.rhythm, "");
  assert.deepEqual(cv.languages, ["French (native)", "English (C1)"]);
  assert.deepEqual([cv.experiences[1].title, cv.experiences[1].context], ["Line-following robot", "ENSEA, team project of 4"]);
  assert.equal(cv.experiences[0].context, "Tilia Instruments, Massy");
  assert.equal(cv.education[0].degree, "Engineering degree, embedded systems");
  assert.equal(cv.education[0].school, "ENSEA");
  assert.equal(cv.meta.lang, "en-GB");
  const letter = buildLetterModel({ profile: fixture(), application, date: TODAY });
  assert.equal(letter.dateLine, "Cergy, 7 December 2026");
  assert.deepEqual(letter.recipient, ["For the attention of Claire DURAND", "Recruiter"]);
  assert.equal(letter.greeting, "Dear Claire DURAND,");
  assert.equal(letter.formula, "Yours sincerely,");
  assert.equal(letter.status, "Engineering student in embedded systems");
  assert.equal(letter.closing, LABELS.en.closing);
});

test("the typographic spaces of French quotation marks are kept, not in English", () => {
  const french = buildLetterModel({ profile: fixture(), application: draft((raw) => { raw.letterDraft.paragraphs = ["Le mot « mesurer » compte."]; }), date: TODAY });
  assert.equal(french.paragraphs[0], "Le mot «\u00A0mesurer\u00A0» compte.");
  assert.equal(plain(french.paragraphs[0]), "Le mot « mesurer » compte.");
});

test("frenchLongDate formats in French, in Paris time", () => {
  assert.equal(frenchLongDate(new Date("2026-09-29T10:00:00Z")), "29 septembre 2026");
  assert.equal(frenchLongDate(new Date("2026-12-31T23:30:00Z")), "1er janvier 2027");
});

test("an availability written for one application is the one printed", () => {
  const model = buildCvModel({ profile: fixture(), application: draft((raw) => { raw.availability = { display: "Je suis disponible dès février 2027 pour 6 mois." }; }) });
  assert.equal(model.availability, "Je suis disponible dès février 2027 pour 6 mois");
  assert.equal(model.rhythm, "Rythme : 3 semaines en entreprise, 1 semaine à l'école");
});
