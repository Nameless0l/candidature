import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { seasonAdvice } from "../calendar.js";
import { interviewKit } from "../interview.js";
import { draftStatus } from "../status.js";
import { cvToMarkdown, letterToMarkdown } from "../render-markdown.js";
import { buildCvModel, buildLetterModel } from "../cv-model.js";
import { normalizeProfile } from "../profile.js";
import { normalizeDraft } from "../draft.js";

const profile = (change = () => {}) => {
  const raw = JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
  change(raw);
  return normalizeProfile(raw);
};
const draft = (change = () => {}, owner = profile()) => {
  const raw = JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
  change(raw);
  return normalizeDraft(raw, owner);
};
const TODAY = new Date("2026-12-07T12:00:00Z");
const NBSP = String.fromCodePoint(0xA0);

test("every month has a season with advice for both contracts", () => {
  for (let month = 0; month < 12; month += 1) {
    const advice = seasonAdvice(new Date(Date.UTC(2027, month, 15, 12)));
    assert.ok(advice.phase && advice.stagePhase && advice.alternance.length && advice.stage.length, String(month + 1));
  }
  assert.equal(seasonAdvice(TODAY).phase, "Saison basse de l'alternance");
  assert.equal(seasonAdvice(new Date("2027-05-10T12:00:00Z")).phase, "Pic de l'alternance");
  assert.equal(seasonAdvice(new Date("2027-09-10T12:00:00Z")).phase, "Seconde vague");
  assert.equal(seasonAdvice(TODAY).stagePhase, "Pleine saison des stages");
  assert.equal(seasonAdvice(new Date("2027-05-10T12:00:00Z")).stagePhase, "Peu de stages");
  assert.equal(seasonAdvice(TODAY).month, "décembre 2026");
  assert.ok(seasonAdvice(TODAY).note.includes("des tendances, pas des règles"));
});

test("the interview kit sorts the keywords of the offer into proven, thin and missing", () => {
  const kit = interviewKit({ profile: profile(), application: draft(), today: TODAY });
  assert.deepEqual(kit.proven.map((item) => item.keyword), ["C++", "STM32", "FreeRTOS"]);
  assert.deepEqual(kit.thin, []);
  assert.deepEqual(kit.gaps, ["temps réel"]);
  assert.ok(kit.reminders.some((line) => line.startsWith("Demandé par l'offre et absent de ton profil : temps réel.")));
  const thin = interviewKit({ profile: profile(), application: draft((raw) => { raw.analysis.keywords = ["Docker", "Kubernetes"]; raw.analysis.requirements = []; }), today: TODAY });
  assert.deepEqual([thin.thin, thin.gaps], [["Docker"], ["Kubernetes"]]);
});

test("stories follow the selection, with the role in the team and the figures", () => {
  const kit = interviewKit({ profile: profile(), application: draft(), today: TODAY });
  assert.deepEqual(kit.stories.map((item) => item.title), ["Stage développeur firmware", "Robot suiveur de ligne", "Analyseur de trames CAN"]);
  assert.deepEqual(kit.stories.map((item) => item.role), ["", "Régulation PID", ""]);
  assert.deepEqual(kit.stories.map((item) => item.missing), [[], [], []]);
  assert.ok(kit.stories.every((item) => item.results.length && item.results.every((line) => /\d/.test(line))));
  assert.ok(kit.stories.every((item) => item.actions.every((line) => !item.results.includes(line))));
  assert.equal(kit.stories[0].learned, "Chercher une panne avec méthode : relire les traces avant de toucher au code.");
  assert.ok(kit.questions.includes("Pourquoi Nexatek Robotics ?"));
  assert.ok(kit.questions.includes("Quel est votre rythme d'alternance, et comment l'école s'organise-t-elle ?"));
  assert.ok(kit.toAsk.includes("Comment l'équipe s'organise-t-elle pendant mes semaines d'école ?"));
  assert.deepEqual(kit.practical, []);
});

test("an internship changes the questions, and unmet conditions become practical points", () => {
  const owner = profile((raw) => { raw.availability.contract = "stage"; raw.availability.rhythm = ""; });
  const application = draft((raw) => {
    raw.offer.contract = "Stage";
    raw.analysis.contract = "stage";
    Object.assign(raw.offer.conditions, { contract: "Stage", rhythm: "", location: "Toulouse" });
  }, owner);
  const kit = interviewKit({ profile: owner, application, today: TODAY });
  assert.ok(kit.questions.includes("Quelles sont vos dates et la durée de votre stage ?"));
  assert.equal(kit.toAsk.some((line) => line.includes("semaines d'école")), false);
  assert.deepEqual(kit.practical, ["Le poste est à Toulouse : vérifie que tu peux t'y rendre."]);
});

test("draftStatus follows the application from the offer to the follow-up", () => {
  const ready = draftStatus({ profile: profile(), application: draft(), today: TODAY });
  assert.deepEqual(ready.steps.map((step) => step.key), ["offre", "conditions", "selection", "phrases", "cv", "lettre", "verification", "documents", "contacts", "envoi"]);
  assert.deepEqual(ready.steps.filter((step) => !step.done).map((step) => step.key), ["documents", "envoi"]);
  assert.deepEqual([ready.errors, ready.warnings, ready.company, ready.kind, ready.language], [0, 0, "Nexatek Robotics", "offer", "fr"]);
  assert.equal(ready.next, "Lance « generer » pour produire le CV et la lettre.");
  const done = draftStatus({ profile: profile(), application: draft((raw) => { raw.state = { generatedAt: "2026-12-07", sentAt: "2026-12-07" }; }), today: TODAY });
  assert.equal(done.next, "Tout est fait : pense aux relances avec « suivi ».");
  const empty = draftStatus({ profile: profile(), application: normalizeDraft({}, profile()), today: TODAY });
  assert.ok(empty.next.startsWith("Colle le texte de l'offre"));
});

test("draftStatus counts the errors and adapts to a spontaneous application", () => {
  const broken = draftStatus({ profile: profile(), application: draft((raw) => { raw.cvDraft.hook = "Profil motivé chez Nexatek Robotics."; }), today: TODAY });
  assert.ok(broken.errors >= 1);
  assert.equal(broken.steps.find((step) => step.key === "verification").done, false);
  assert.match(broken.next, /^Lance « verifier » et corrige les \d+ erreur\(s\)\.$/);
  const spontaneous = draftStatus({
    profile: profile(),
    application: draft((raw) => { raw.kind = "spontaneous"; raw.offerText = ""; raw.offer = {}; raw.target = { activity: "Robots logistiques", facts: [] }; }),
    today: TODAY
  });
  assert.deepEqual(spontaneous.steps.slice(0, 2).map((step) => step.key), ["cible", "selection"]);
  assert.equal(spontaneous.next, "Renseigne l'entreprise visée et au moins un fait vérifié avec sa source.");
});

test("cvToMarkdown lays out the same content as the PDF", () => {
  const markdown = cvToMarkdown(buildCvModel({ profile: profile(), application: draft() }));
  assert.ok(markdown.startsWith("# Camille MARTIN\n\n**Alternance Ingénieure Développement Embarqué**\n\n*Je suis disponible dès septembre 2027 pour 12 mois*\n\n*Rythme : 3 semaines en entreprise, 1 semaine à l'école*\n"));
  assert.ok(markdown.includes("Cergy, France | (+33) 6 00 00 00 00 | camille.martin@etudiant.example | github.com/camille-martin-exemple"));
  assert.ok(markdown.includes("## Formation\n\n**ENSEA**, Cycle ingénieur, systèmes embarqués, 2025 à 2028\nDernière année en alternance\n"));
  assert.ok(markdown.includes("- **Langues :** Anglais (C1)"));
  assert.ok(markdown.includes("**Stage développeur firmware**, Tilia Instruments, Massy, juin 2026 à août 2026\n*C, STM32, FreeRTOS, I2C*\n\n- Portage du pilote"));
  assert.ok(markdown.includes("## Distinctions et engagements"));
  assert.equal(markdown.includes(NBSP), false);
  assert.equal(/\u2013|\u2014/.test(markdown), false);
});

test("letterToMarkdown keeps the order of a letter", () => {
  const markdown = letterToMarkdown(buildLetterModel({ profile: profile(), application: draft(), date: TODAY }));
  assert.ok(markdown.startsWith([
    "**Camille MARTIN**  ", "Élève ingénieure en systèmes embarqués  ", "Cergy, France  ", "(+33) 6 00 00 00 00  ", "camille.martin@etudiant.example  ", "",
    "Cergy, le 7 décembre 2026", "",
    "**Nexatek Robotics**  ", "À l'attention de Madame Claire DURAND  ", "Chargée de recrutement  ", "",
    "**Objet :** Candidature en alternance"
  ].join("\n")));
  assert.ok(markdown.includes("\nMadame,\n\n"));
  assert.ok(markdown.trimEnd().endsWith("Je vous prie d'agréer, Madame, l'expression de mes salutations distinguées.\n\n**Camille MARTIN**"));
});

test("the interview kit says what the profile does not tell instead of guessing", () => {
  const owner = profile((raw) => {
    raw.experiences[0].context = "";
    raw.experiences[1].team.role = "";
    raw.experiences[1].learned = "";
  });
  const kit = interviewKit({ profile: owner, application: draft(() => {}, owner), today: TODAY });
  assert.deepEqual(kit.stories.map((item) => item.role), ["", "", ""]);
  assert.deepEqual(kit.stories.map((item) => item.missing), [
    ["le contexte : l'équipe, les utilisateurs, l'enjeu"],
    ["ton rôle exact dans l'équipe", "ce que tu en as retenu"],
    []
  ]);
});

test("a keyword of several words is matched word by word, and a requirement never becomes a gap", () => {
  const application = draft((raw) => {
    raw.analysis.keywords = ["FreeRTOS sur STM32", "bus CAN", "langage C", "Docker", "Zephyr", "temps réel"];
    raw.analysis.requirements = ["Anglais technique", "Bac+5 en systèmes embarqués", "Permis B", "Habilitation Confidentiel Défense"];
  });
  const kit = interviewKit({ profile: profile(), application, today: TODAY });
  assert.deepEqual(kit.proven, [{ keyword: "FreeRTOS sur STM32", experiences: ["Stage développeur firmware"], listed: false }]);
  assert.deepEqual(kit.thin, ["bus CAN", "langage C", "Docker"]);
  assert.deepEqual(kit.gaps, ["Zephyr", "temps réel"]);
  assert.deepEqual(kit.unverified, ["Permis B", "Habilitation Confidentiel Défense"]);
  assert.ok(kit.reminders.some((line) => line.startsWith("Demandé par l'offre et absent de ton profil : Zephyr, temps réel.")));
});

test("a condition the student confirmed is no longer a practical point of the interview", () => {
  const strict = (checked) => draft((raw) => { Object.assign(raw.offer.conditions, { nationality: "Nationalité française exigée", checked }); });
  assert.equal(interviewKit({ profile: profile(), application: strict([]), today: TODAY }).practical.length, 1);
  assert.deepEqual(interviewKit({ profile: profile(), application: strict(["nationality"]), today: TODAY }).practical, []);
});
