import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkCv, checkLetter, checkContacts, checkDraft, checkAll, hasErrors, errorFields } from "../checker.js";
import { normalizeProfile } from "../profile.js";
import { normalizeDraft } from "../draft.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const sample = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const owner = (patch = {}) => normalizeProfile({ ...fixture(), ...patch });
const OFFER = "Nexatek Robotics recrute un alternant en développement embarqué C++ sur STM32 et Zephyr, équipe de 6 personnes.";
const TODAY = new Date("2026-12-07T12:00:00Z");
const BASE = {
  headline: "Alternance Ingénieure Développement Embarqué C++",
  hook: "Développement embarqué en C et C++ sur STM32 pour Nexatek Robotics, avec un portage temps réel déjà mené en stage.",
  bullets: {
    "exp-1": ["Portage du pilote de capteur vers FreeRTOS, latence ramenée de 12 ms à 3 ms."],
    "exp-2": ["Participation à la régulation PID, asservissement stable jusqu'à 1,2 m/s."],
    "exp-3": ["Analyse de trames CAN sur des fichiers de 2 Go avec 50 Mo de mémoire."]
  }
};

function draft({ cv = {}, profile = owner(), ...overrides } = {}) {
  return normalizeDraft({
    offerText: OFFER,
    analysis: { company: "Nexatek Robotics", keywords: ["STM32", "Zephyr"] },
    selection: ["exp-1", "exp-2", "exp-3"],
    cvDraft: { ...BASE, ...cv },
    ...overrides
  }, profile);
}

const cv = (patch, options = {}) => checkCv({ profile: options.profile ?? owner(), application: draft({ cv: patch, ...options }) });
const hook = (text, options) => cv({ hook: text }, options).filter((item) => item.field === "hook");
const labels = (violations) => violations.map((item) => `${item.rule}:${item.level}:${item.excerpt}`);
const rules = (violations) => violations.map((item) => item.rule);

test("a clean draft has no violation", () => {
  assert.deepEqual(cv({}), []);
});

test("R14 refuses a CV without any experience and warns outside 3 to 4", () => {
  const selection = (ids) => checkCv({ profile: owner(), application: draft({ selection: ids }) }).filter((item) => item.field === "selection");
  assert.deepEqual(selection([]).map((item) => [item.rule, item.level]), [["R14", "error"]]);
  assert.deepEqual(selection(["exp-1", "exp-2"]).map((item) => item.message), ["Seulement 2 expérience(s) choisie(s) : vises-en 3 à 4."]);
  assert.deepEqual(selection(["exp-1", "exp-2", "exp-3"]), []);
  const five = normalizeProfile({ ...fixture(), experiences: [...fixture().experiences, { id: "exp-5", title: "Projet libre", achievements: ["Outil publié"] }] });
  const crowded = checkCv({ profile: five, application: draft({ profile: five, selection: ["exp-1", "exp-2", "exp-3", "exp-4", "exp-5"] }) });
  assert.ok(crowded.some((item) => item.field === "selection" && item.level === "warning" && item.message.startsWith("5 expériences choisies")));
});

test("R1 flags long dashes, double hyphens, and warns on a spaced hyphen", () => {
  assert.ok(labels(hook("Nexatek Robotics \u2014 embarqué")).some((label) => label.startsWith("R1:error")));
  assert.ok(labels(hook("Nexatek Robotics -- embarqué")).some((label) => label.startsWith("R1:error")));
  assert.deepEqual(hook("Nexatek Robotics - embarqué").map((item) => [item.rule, item.level]), [["R1", "warning"]]);
  assert.deepEqual(hook("Concours inter-promotions gagné pour Nexatek Robotics."), []);
});

test("R2 flags banned words with accents but not the verb", () => {
  assert.ok(rules(hook("Profil passionné, Nexatek Robotics.")).includes("R2"));
  assert.ok(!rules(hook("Ce domaine me passionne chez Nexatek Robotics.")).includes("R2"));
});

test("R2 forbids dynamique and rigoureux for a person, not for a technical term", () => {
  assert.deepEqual(labels(hook("Profil dynamique et rigoureux pour Nexatek Robotics.")), ["R2:error:dynamique", "R2:error:rigoureux"]);
  assert.deepEqual(labels(hook("Rigoureuse et autonome, je vise Nexatek Robotics.")), ["R2:error:rigoureuse"]);
  assert.deepEqual(labels(hook("Nexatek Robotics : une équipe dynamique.")), ["R2:error:dynamique"]);
  assert.deepEqual(hook("Allocations dynamiques, programmation dynamique et tests rigoureux pour Nexatek Robotics."), []);
  assert.deepEqual(hook("Gestion dynamique de la mémoire et protocole de test rigoureux chez Nexatek Robotics."), []);
  assert.deepEqual(labels(hook("Nexatek Robotics, dans un environnement dynamique.")), ["R2:warning:dynamique"]);
});

test("R2 applies the person's own banned terms", () => {
  assert.ok(hook("Note du bac excellente, Nexatek Robotics.").some((item) => item.rule === "R2" && item.excerpt === "note du bac"));
});

test("R3 flags banned phrases", () => {
  assert.ok(rules(hook("Libéré de mon stage, je rejoins Nexatek Robotics.")).includes("R3"));
});

test("R4 flags banned openings in every sentence, with both genders", () => {
  const found = cv({ bullets: { "exp-1": ["J’ai développé un pilote."], "exp-2": ["Participation à la régulation."] } });
  assert.ok(found.some((item) => item.rule === "R4" && item.field === "bullets.exp-1.0"));
  assert.deepEqual(labels(hook("Élève-ingénieure en embarqué, je vise Nexatek Robotics.")), ["R4:error:eleve-ingenieure"]);
  assert.deepEqual(labels(hook("Nexatek Robotics m'attire. Actuellement en cycle ingénieur, je cherche une alternance.")), ["R4:error:actuellement en"]);
  assert.deepEqual(hook("Nexatek Robotics m'attire, moi qui suis actuellement en cycle ingénieur."), []);
});

test("R5 requires Je suis before disponible dès", () => {
  assert.ok(rules(hook("Disponible dès septembre pour Nexatek Robotics.")).includes("R5"));
  assert.ok(!rules(hook("Je suis disponible dès septembre pour Nexatek Robotics.")).includes("R5"));
});

test("R5 warns about the profile availability line", () => {
  const profile = owner({ availability: { contract: "alternance", display: "Disponible dès septembre 2027" } });
  assert.ok(cv({}, { profile }).some((item) => item.rule === "R5" && item.level === "warning" && item.field === "availability"));
});

test("R6 forbids sole authorship on collective projects", () => {
  const found = cv({ bullets: { "exp-1": ["Portage du pilote."], "exp-2": ["Régulation PID : j'ai conçu le correcteur."] } });
  assert.ok(found.some((item) => item.rule === "R6" && item.field === "bullets.exp-2.0"));
});

test("R7 flags numbers absent from profile and offer, not the digits of a name", () => {
  assert.deepEqual(labels(hook("Nexatek Robotics : 25 projets livrés, équipe de 6 personnes.")), ["R7:error:25"]);
  const named = hook("Nexatek Robotics : IPv6, Cortex-M7 et bac+5.");
  assert.deepEqual(named.filter((item) => item.rule === "R7"), []);
  assert.deepEqual(labels(hook("Nexatek Robotics, quinze projets livrés.")), ["R7:warning:quinze"]);
  assert.deepEqual(hook("Nexatek Robotics, au sein d'une équipe de quatre."), []);
});

test("R8 controls technologies and proper nouns against the profile and the offer", () => {
  assert.deepEqual(labels(hook("Nexatek Robotics, après un passage chez Airbus, sur STM32H7 et Zephyr.")), ["R8:error:Airbus", "R8:error:STM32H7", "R8:warning:Zephyr"]);
  const bullets = cv({ bullets: { "exp-1": ["Portage du pilote sous Zephyr."], "exp-2": ["Participation à la régulation PID."], "exp-3": BASE.bullets["exp-3"] } });
  assert.deepEqual(labels(bullets), ["R8:error:Zephyr"]);
  assert.equal(bullets[0].field, "bullets.exp-1.0");
});

test("R8 reports skills that are not in the profile instead of dropping them silently", () => {
  const found = cv({ skills: [{ category: "Langages", items: ["C", "Kubernetes", "ROS 2"] }] });
  assert.deepEqual(labels(found), ["R8:error:Kubernetes", "R8:error:ROS 2"]);
  assert.deepEqual(draft({ cv: { skills: [{ category: "Langages", items: ["C", "Kubernetes"] }] } }).cvDraft.skills, [{ category: "Langages", items: ["C"] }]);
});

test("R10 requires the company in the hook unless the offer names none", () => {
  assert.ok(rules(hook("Développement embarqué en C sur STM32.")).includes("R10"));
  assert.ok(!rules(hook("Développement embarqué en C sur STM32.", { analysis: { company: "" } })).includes("R10"));
});

test("R12 warns on long bullets and R14 reports missing content", () => {
  const found = cv({ hook: "", bullets: { "exp-1": ["x".repeat(231)] } });
  assert.ok(found.some((item) => item.rule === "R12" && item.level === "warning"));
  assert.ok(found.some((item) => item.rule === "R14" && item.field === "hook"));
  assert.ok(found.some((item) => item.rule === "R14" && item.field === "bullets.exp-2"));
});

const words = (count) => Array.from({ length: count }, () => "robot").join(" ");
const letter = (paragraphs, extra = {}) => checkLetter({
  profile: owner(),
  application: draft({ letterDraft: { subject: "Candidature en alternance", paragraphs }, ownWords: ["Leur robot me parle."], ...extra })
});
const body = (count) => [`Nexatek Robotics. Leur robot me parle. ${words(count)}`, "Deuxième paragraphe.", "Troisième paragraphe."];

test("checkLetter applies the writing rules and requires the company", () => {
  const found = letter(["Actuellement en cycle ingénieur, je vise Nexatek Robotics. Leur robot me parle.", "Un salon en 2024 m'a marquée.", "Fin."], { motivation: "Un salon en 2024." });
  assert.ok(found.some((item) => item.rule === "R4" && item.field === "paragraphs.0"));
  assert.ok(!found.some((item) => item.rule === "R7"));
  assert.ok(rules(letter(["Leur robot me parle.", "Deux.", "Trois."])).includes("R10"));
});

test("R11 bounds the letter by paragraphs and by words", () => {
  const eleven = (found) => found.filter((item) => item.rule === "R11").map((item) => [item.level, item.excerpt]);
  assert.deepEqual(eleven(letter(body(200))), []);
  assert.deepEqual(eleven(letter([`Nexatek Robotics. Leur robot me parle. ${words(200)}`])), [["error", "1 paragraphes"]]);
  assert.deepEqual(eleven(letter([...body(200), "Quatre.", "Cinq.", "Six."])), [["error", "6 paragraphes"]]);
  assert.equal(eleven(letter(body(340)))[0][0], "error");
  assert.equal(eleven(letter(body(40)))[0][0], "warning");
});

test("R9 keeps the student's own sentences word for word", () => {
  const nine = (found) => found.filter((item) => item.rule === "R9").map((item) => item.level);
  assert.deepEqual(nine(letter(body(200))), []);
  assert.deepEqual(nine(letter([`Nexatek Robotics. Leur robot me plaît. ${words(200)}`, "Deux.", "Trois."])), ["error"]);
  assert.deepEqual(nine(letter(body(200), { ownWords: [] })), ["warning"]);
  assert.deepEqual(nine(letter(body(200), { ownWords: [], motivation: "Leur robot." })), []);
});

test("R13 requires a source for every contact and a status for every address", () => {
  const contacts = (list) => labels(checkContacts({ application: draft({ contacts: list }) }));
  const good = { name: "Claire DURAND", title: "Recruteuse", source: "https://exemple.example/equipe", linkedin: "https://www.linkedin.com/in/claire-durand" };
  assert.deepEqual(contacts([good]), []);
  assert.deepEqual(contacts([{ name: "Paul INVENTÉ", email: "paul@exemple.example" }]).length, 2);
  assert.ok(contacts([{ ...good, source: "trouvé sur LinkedIn" }])[0].startsWith("R13:error"));
  assert.ok(contacts([{ ...good, linkedin: "https://www.linkedin.com/company/nexatek" }])[0].startsWith("R13:error"));
  assert.deepEqual(contacts([{ ...good, email: "claire@exemple.example", emailStatus: "deduced" }]), []);
});

test("R17 confronts the offer with the profile and blocks on the start date", () => {
  const raw = sample();
  raw.offer.conditions.start = "2028-09";
  raw.offer.conditions.nationality = "Nationalité de l'Union européenne";
  const profile = owner();
  const found = checkAll({ profile, application: normalizeDraft(raw, profile), today: TODAY });
  assert.deepEqual(found.map((item) => [item.rule, item.level, item.field]), [
    ["R17", "error", "conditions.start"],
    ["R17", "warning", "conditions.nationality"]
  ]);
  raw.offer.conditions.confirmed = true;
  const confirmed = checkAll({ profile, application: normalizeDraft(raw, profile), today: TODAY });
  assert.equal(hasErrors(confirmed), false);
  assert.equal(confirmed.length, 2);
});

test("R17 warns about a past availability and R18 blocks a closed or expired offer", () => {
  const profile = owner();
  const late = checkAll({ profile, application: normalizeDraft(sample(), profile), today: new Date("2027-11-02T12:00:00Z") });
  assert.ok(late.some((item) => item.rule === "R17" && item.field === "conditions.availability" && item.level === "warning"));
  assert.ok(late.some((item) => item.rule === "R17" && item.field === "conditions.startPast" && item.level === "error"));
  const closed = sample();
  closed.offer.status = "closed";
  closed.offer.conditions.confirmed = true;
  closed.offer.conditions.deadline = "2026-12-01";
  const found = checkAll({ profile, application: normalizeDraft(closed, profile), today: TODAY });
  assert.deepEqual(found.map((item) => [item.rule, item.level, item.field]), [
    ["R18", "warning", "conditions.deadline"],
    ["R18", "error", "conditions.status"]
  ]);
});

test("R19 reports unknown draft fields and spontaneous applications need sourced facts", () => {
  assert.deepEqual(labels(checkDraft({ application: draft({ lettre: "x" }) })), ["R19:warning:lettre"]);
  const spontaneous = draft({ kind: "spontaneous", offerText: "" });
  assert.deepEqual(rules(checkDraft({ application: spontaneous })), ["R10"]);
  const sourced = draft({ kind: "spontaneous", offerText: "", target: { facts: [{ fact: "Robots livrés en 2026", source: "" }, { fact: "Site de Cergy", source: "https://exemple.example/a-propos" }] } });
  assert.deepEqual(checkDraft({ application: sourced }).map((item) => [item.rule, item.field]), [["R13", "target.facts.0"]]);
});

test("the English lexicon applies to an English draft", () => {
  const english = (text) => labels(checkCv({ profile: owner(), application: draft({ language: "en", cv: { hook: text } }) }).filter((item) => item.field === "hook"));
  assert.deepEqual(english("Dynamic and passionate engineer for Nexatek Robotics. Available from September."), ["R2:error:passionate", "R2:error:dynamic", "R5:error:Available from"]);
  assert.deepEqual(english("Dynamic memory allocation and rigorous testing for Nexatek Robotics. I am available from September 2027."), []);
  assert.deepEqual(english("I developed firmware for Nexatek Robotics."), ["R4:error:i developed"]);
});

test("checkAll with the messages scope leaves the documents alone", () => {
  const profile = owner();
  const application = draft({ cv: { hook: "" }, messages: { linkedinNote: "Profil motivé." } });
  assert.ok(rules(checkAll({ profile, application, today: TODAY })).includes("R14"));
  assert.deepEqual(rules(checkAll({ profile, application, today: TODAY, scope: "messages" })), ["R2"]);
});

test("hasErrors and errorFields ignore warnings", () => {
  const violations = [
    { rule: "R12", level: "warning", field: "bullets.exp-1.0" },
    { rule: "R2", level: "error", field: "hook" },
    { rule: "R7", level: "error", field: "hook" }
  ];
  assert.equal(hasErrors(violations), true);
  assert.deepEqual(errorFields(violations), ["hook"]);
  assert.equal(hasErrors([violations[0]]), false);
});

test("R13 warns when a generic mailbox is attached to a person", () => {
  const person = { name: "Claire DURAND", source: "https://exemple.example/equipe", email: "recrutement@nexatek-robotics.example", emailStatus: "found" };
  const contacts = (list) => labels(checkContacts({ application: draft({ contacts: list }) }));
  assert.deepEqual(contacts([person]), ["R13:warning:recrutement@nexatek-robotics.example"]);
  assert.deepEqual(contacts([{ ...person, email: "jobs-fr@nexatek-robotics.example" }]), ["R13:warning:jobs-fr@nexatek-robotics.example"]);
  assert.deepEqual(contacts([{ ...person, name: "Équipe recrutement" }]), []);
  assert.deepEqual(contacts([{ ...person, name: "Service RH", email: "rh.paris@nexatek-robotics.example" }]), []);
  assert.deepEqual(contacts([{ ...person, email: "claire.durand@nexatek-robotics.example" }]), []);
});

test("R5 checks the availability written for one application", () => {
  const own = (display) => labels(checkCv({ profile: owner(), application: draft({ availability: { display } }) }).filter((item) => item.field === "availability"));
  assert.deepEqual(own("Je suis disponible dès février 2027 pour 6 mois"), []);
  assert.deepEqual(own("I am available from February 2027"), []);
  assert.deepEqual(own("Disponible dès février 2027"), ["R5:error:Disponible dès février 2027"]);
});
