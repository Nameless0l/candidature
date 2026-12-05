import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, existsSync, chmodSync, accessSync, constants } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { run } from "../candidature.mjs";
import { latexAvailable } from "../latex.js";
import { RULES_VERSION } from "../rules.js";

const skip = !latexAvailable() && "aucun moteur LaTeX";
const PROFILE = fileURLToPath(new URL("./fixtures/profile.json", import.meta.url));
const DRAFT = fileURLToPath(new URL("./fixtures/brouillon.json", import.meta.url));
const DATE = ["--date", "2026-12-07"];
const temp = () => mkdtempSync(join(tmpdir(), "candidature-cli-"));
const read = (path) => JSON.parse(readFileSync(path, "utf8"));

function copyWith(source, change, name) {
  const raw = read(source);
  change(raw);
  const path = join(temp(), name);
  writeFileSync(path, JSON.stringify(raw));
  return path;
}
const draftWith = (change) => copyWith(DRAFT, change, "brouillon.json");
const profileWith = (change) => copyWith(PROFILE, change, "profil.json");
const badDraft = () => draftWith((raw) => { raw.messages.linkedinNote = "Profil motivé \u2014 à votre écoute."; });

test("profil validates, numbers, stamps and writes the profile", () => {
  const out = join(temp(), "profil.json");
  const { code, body } = run(["profil", PROFILE, "--write", out, ...DATE]);
  assert.equal(code, 0);
  assert.equal(body.ok, true);
  assert.deepEqual(body.warnings, []);
  assert.deepEqual(body.counts, { experiences: 4, education: 1, skills: 2, qualities: 2, lessons: 0 });
  const written = read(out);
  assert.equal(written.schemaVersion, 2);
  assert.equal(written.meta.updatedAt, "2026-12-07T12:00:00.000Z");
  assert.equal(written.experiences[0].id, "exp-1");
  assert.equal("applications" in written, false);
});

test("profil reports unknown fields and an availability that is already past", () => {
  const path = profileWith((raw) => { raw.hobbies = ["escalade"]; raw.identity.surnom = "Cam"; });
  const { warnings } = run(["profil", path, "--date", "2027-11-02"]).body;
  assert.deepEqual(warnings, [
    "Ta disponibilité (septembre 2027) est passée : mets-la à jour.",
    "Champ inconnu ignoré : identity.surnom.",
    "Champ inconnu ignoré : hobbies."
  ]);
});

test("an unreadable file and an unreadable date are usage errors", () => {
  const missing = run(["profil", join(temp(), "absent.json")]);
  assert.equal(missing.code, 2);
  assert.ok(missing.body.error.startsWith("Impossible de lire le profil"));
  const date = run(["verifier", PROFILE, DRAFT, "--date", "demain"]);
  assert.equal(date.code, 2);
  assert.ok(date.body.error.startsWith("Date invalide : demain."));
});

test("regles prints every rule set with its version", () => {
  const { code, body } = run(["regles"]);
  assert.equal(code, 0);
  assert.deepEqual(Object.keys(body), ["version", "cv", "lettre", "messages", "anglais", "controles"]);
  assert.equal(body.version, RULES_VERSION);
  assert.ok(body.cv.startsWith("Règles de rédaction"));
  assert.ok(body.lettre.startsWith("Règles propres à la lettre"));
  assert.ok(body.messages.startsWith("Règles propres aux mails"));
  assert.ok(body.anglais.startsWith("Règles en plus pour une candidature en anglais"));
  assert.ok(body.controles.includes("R19"));
});

test("lecons falls back to the general domain and keeps a scoped lesson for the offers it concerns", () => {
  const fallback = run(["lecons", PROFILE, "spatial"]);
  assert.deepEqual(Object.keys(fallback.body.corpus), ["lessons", "updated", "form"]);
  assert.ok(fallback.body.corpus.lessons >= 3);
  assert.equal(fallback.code, 0);
  assert.equal(fallback.body.domain, "general");
  assert.equal(typeof fallback.body.text, "string");
  const embedded = run(["lecons", PROFILE, "robotics", DRAFT]).body.text;
  assert.equal(embedded.includes("Concerne :"), false);
  const perception = draftWith((raw) => { raw.offerText += " Perception lidar et SLAM pour véhicule autonome."; });
  assert.ok(run(["lecons", PROFILE, "robotics", perception]).body.text.includes("Concerne : perception"));
});

test("verifier accepts the fixture draft and rejects a bad one", () => {
  assert.deepEqual(run(["verifier", PROFILE, DRAFT, ...DATE]), { code: 0, body: { errors: [], warnings: [] } });
  const { code, body } = run(["verifier", PROFILE, badDraft(), ...DATE]);
  assert.equal(code, 1);
  assert.deepEqual(body.errors.map((item) => item.rule).sort(), ["R1", "R2"]);
});

test("verifier --messages only checks the messages", () => {
  const draft = draftWith((raw) => { raw.cvDraft.hook = "Profil motivé chez Nexatek Robotics."; });
  assert.equal(run(["verifier", PROFILE, draft, ...DATE]).code, 1);
  assert.deepEqual(run(["verifier", PROFILE, draft, "--messages", ...DATE]), { code: 0, body: { errors: [], warnings: [] } });
});

test("conditions compares the offer with the profile", () => {
  const clean = run(["conditions", PROFILE, DRAFT, ...DATE]);
  assert.equal(clean.code, 0);
  assert.equal(clean.body.ok, true);
  assert.equal(clean.body.confirmed, false);
  assert.ok(clean.body.rows.length >= 4);
  assert.ok(clean.body.rows.every((row) => row.verdict === "ok"));
  const late = run(["conditions", PROFILE, draftWith((raw) => { raw.offer.conditions.start = "2028-09"; }), ...DATE]).body;
  assert.equal(late.ok, false);
  assert.deepEqual(late.rows.filter((row) => row.verdict === "écart").map((row) => row.key), ["start"]);
  assert.deepEqual([clean.body.blocking, clean.body.open, late.blocking], [[], [], ["start"]]);
  const asked = (checked) => run(["conditions", PROFILE, draftWith((raw) => { Object.assign(raw.offer.conditions, { nationality: "Nationalité française exigée", checked }); }), ...DATE]).body;
  assert.deepEqual([asked([]).ok, asked([]).open], [true, ["nationality"]]);
  assert.deepEqual([asked(["nationality"]).open, asked(["nationality"]).rows.at(-1).verdict], [[], "confirmé"]);
});

test("generer refuses a draft with errors", () => {
  const { code, body } = run(["generer", PROFILE, badDraft(), temp(), ...DATE]);
  assert.equal(code, 1);
  assert.equal(body.refused, true);
  assert.equal(body.errors.length, 2);
});

test("generer rejects an unknown template before building", () => {
  const { code, body } = run(["generer", PROFILE, DRAFT, temp(), "--gabarit", "fantaisie", ...DATE]);
  assert.equal(code, 2);
  assert.ok(body.error.startsWith("Gabarit inconnu : fantaisie."));
});

test("generer builds both documents and saves the draft next to them", { skip }, () => {
  const dir = temp();
  const working = draftWith(() => {});
  const { code, body } = run(["generer", PROFILE, working, dir, ...DATE]);
  assert.equal(code, 0);
  assert.equal(body.format, "pdf");
  assert.equal(body.template, "classique");
  assert.equal(body.cv.pages, 1);
  assert.equal(body.letter.pages, 1);
  assert.equal(body.textCheck.ok, true);
  assert.deepEqual(body.warnings, []);
  assert.ok(!body.messages.some((line) => line.includes("« épuré »")));
  assert.equal(body.draft, join(dir, "brouillon_nexatek_robotics.json"));
  assert.ok(existsSync(body.cv.pdf));
  assert.equal(body.working, working);
  assert.equal(read(body.draft).state.generatedAt, "2026-12-07");
  assert.equal(read(working).state.generatedAt, "2026-12-07");
  assert.equal(run(["generer", PROFILE, draftWith(() => {}), temp(), "--gabarit", "moderne", ...DATE]).body.template, "moderne");
});

test("generer names the three layouts until the student has chosen one", { skip }, () => {
  const undecided = profileWith((raw) => { raw.preferences.template = ""; });
  const { body } = run(["generer", undecided, draftWith(() => {}), temp(), ...DATE]);
  assert.equal(body.template, "classique");
  assert.ok(body.messages.some((line) => line.includes("« épuré » et « moderne »")));
});

test("ligne prints the row, the header row, and plans the follow-up on a business day", () => {
  const row = run(["ligne", PROFILE, DRAFT, ...DATE]).body.values;
  assert.equal(row[5], "07/12/2026");
  assert.equal(row[8], "17/12/2026");
  assert.equal(row[10], "Alternance");
  assert.equal(run(["ligne", PROFILE, DRAFT, "--relance", "14", ...DATE]).body.values[8], "21/12/2026");
  assert.equal(run(["ligne", PROFILE, DRAFT, "--date", "07/10/2026"]).body.values[8], "19/10/2026");
  assert.equal(run(["ligne", PROFILE, DRAFT, "--relance", "zéro", ...DATE]).code, 2);
  const header = run(["ligne", "--entetes"]).body.values;
  assert.equal(header[0], "Entreprise");
  assert.equal(header[10], "Contrat");
});

test("suivi records the application, two follow-ups at most, then closes it", () => {
  const file = join(temp(), "suivi.json");
  const draft = draftWith(() => {});
  const id = "2026-12-07-nexatek_robotics";
  const added = run(["suivi", "ajouter", file, PROFILE, draft, ...DATE]);
  assert.equal(added.code, 0);
  assert.equal(added.body.added, id);
  assert.deepEqual([added.body.draft, added.body.shareAs], [draft, "brouillon_nexatek_robotics.json"]);
  assert.equal(added.body.summary.total, 1);
  assert.equal(added.body.row.values[8], "17/12/2026");
  assert.deepEqual(added.body.due, { now: [], later: [{ id, action: "relancer", due: "17/12/2026", late: -10, message: "Nexatek Robotics : première relance prévue le 17/12/2026." }] });
  assert.deepEqual(read(draft).state, { generatedAt: "", sentAt: "2026-12-07", followUps: [], status: "Envoyée" });

  const due = run(["suivi", "liste", file, "--date", "2026-12-18"]).body;
  assert.deepEqual(due.due.now.map((item) => [item.action, item.late]), [["relancer", 1]]);
  assert.equal(due.table.rows[0][8], "17/12/2026");
  assert.equal(due.table.tsv.split("\n").length, 2);

  const first = run(["suivi", "statut", file, id, "relancee", "--date", "2026-12-18", "--note", "mail"]);
  assert.equal(first.code, 0);
  assert.equal(first.body.summary["Relancée"], 1);
  assert.deepEqual(first.body.due.later.map((item) => item.message), ["Nexatek Robotics : seconde et dernière relance prévue le 28/12/2026."]);
  assert.equal(first.body.applications[0].history.at(-1).note, "mail");

  assert.equal(run(["suivi", "statut", file, id, "Relancée", "--date", "2027-01-04"]).code, 0);
  const third = run(["suivi", "statut", file, id, "Relancée", "--date", "2027-01-20"]);
  assert.equal(third.code, 1);
  assert.equal(third.body.error, "Déjà 2 relances pour Nexatek Robotics : pas de troisième.");
  assert.deepEqual(read(file).applications[0].followUps, ["2026-12-18", "2027-01-04"]);

  assert.deepEqual(run(["suivi", "liste", file, "--date", "2027-01-13"]).body.due, { now: [], later: [] });
  assert.deepEqual(run(["suivi", "liste", file, "--date", "2027-01-14"]).body.due.now.map((item) => [item.action, item.due]), [["classer", "14/01/2027"]]);

  const closed = run(["suivi", "statut", file, id, "sans réponse", "--date", "2027-01-14"]).body;
  assert.equal(closed.summary["Sans réponse"], 1);
  assert.deepEqual(closed.due, { now: [], later: [] });
});

test("suivi ajouter --relance waits longer before the first follow-up", () => {
  const file = join(temp(), "suivi.json");
  const draft = draftWith(() => {});
  const added = run(["suivi", "ajouter", file, PROFILE, draft, "--relance", "14", ...DATE]);
  assert.equal(added.code, 0);
  assert.equal(added.body.applications[0].followUpDays, 14);
  assert.equal(added.body.due.later[0].due, "21/12/2026");
  assert.equal(added.body.row.values[8], "21/12/2026");
  assert.equal(run(["suivi", "ajouter", file, PROFILE, draft, "--relance", "0", ...DATE]).code, 2);
  assert.equal(run(["ligne", PROFILE, draft, "--relance", "90", ...DATE]).code, 2);
});

test("suivi rejects an unknown action, status or application", () => {
  const file = join(temp(), "suivi.json");
  assert.equal(run(["suivi", "effacer", file]).code, 2);
  assert.equal(run(["suivi", "statut", file, "x", "perdue"]).code, 2);
  const missing = run(["suivi", "statut", file, "2026-12-07-inconnue", "Refus", ...DATE]);
  assert.equal(missing.code, 1);
  assert.equal(missing.body.error, "Candidature introuvable : 2026-12-07-inconnue.");
  assert.deepEqual(run(["suivi", "liste", file, ...DATE]).body.applications, []);
});

test("calendrier gives the advice of the season", () => {
  const winter = run(["calendrier", ...DATE]).body;
  assert.equal(winter.month, "décembre 2026");
  assert.equal(winter.phase, "Saison basse de l'alternance");
  assert.equal(winter.stagePhase, "Pleine saison des stages");
  assert.equal(run(["calendrier", "--date", "2027-05-10"]).body.phase, "Pic de l'alternance");
});

test("entretien prepares stories, questions and the gaps to own", () => {
  const { code, body } = run(["entretien", PROFILE, DRAFT, ...DATE]);
  assert.equal(code, 0);
  assert.deepEqual(body.proven.map((item) => item.keyword), ["C++", "STM32", "FreeRTOS"]);
  assert.deepEqual(body.gaps, ["temps réel"]);
  assert.deepEqual(body.stories.map((item) => item.role), ["", "Régulation PID", ""]);
  assert.deepEqual([body.thin, body.unverified], [[], []]);
  assert.ok(body.questions.includes("Pourquoi Nexatek Robotics ?"));
  assert.ok(body.questions.includes("Sur « Robot suiveur de ligne », quel était votre rôle exact dans l'équipe ?"));
  assert.ok(body.toAsk.includes("Comment l'équipe s'organise-t-elle pendant mes semaines d'école ?"));
  assert.deepEqual(body.practical, []);
});

test("etat tells where the application stands and what comes next", () => {
  const { body } = run(["etat", PROFILE, DRAFT, ...DATE]);
  assert.deepEqual(body.steps.map((step) => step.key), ["offre", "conditions", "selection", "phrases", "cv", "lettre", "verification", "documents", "contacts", "envoi"]);
  assert.deepEqual(body.steps.filter((step) => !step.done).map((step) => step.key), ["documents", "envoi"]);
  assert.equal(body.next, "Lance « generer » pour produire le CV et la lettre.");
  const empty = run(["etat", PROFILE, draftWith((raw) => { for (const key of Object.keys(raw)) delete raw[key]; }), ...DATE]).body;
  assert.equal(empty.steps[0].done, false);
  assert.ok(empty.next.startsWith("Colle le texte de l'offre"));
});

test("version reports the skill, the rules and Node", () => {
  const { body } = run(["version"]);
  assert.match(body.skill, /^\d+\.\d+\.\d+$/);
  assert.equal(body.rules, RULES_VERSION);
  assert.equal(body.node, process.version);
});

test("diagnostic compiles the sample documents and checks their text", { skip }, () => {
  const { code, body } = run(["diagnostic", temp()]);
  assert.equal(code, 0);
  assert.ok(body.report.startsWith("Diagnostic Candidature\nSkill : "));
  assert.ok(body.report.includes("CV : compilé, 1 page(s), page remplie à "));
  assert.ok(body.report.includes("Lettre : compilée, 1 page(s), page remplie à "));
  assert.ok(body.report.includes("aucun problème"));
  assert.equal(body.files.length, 2);
});

test("an unknown command lists the commands", () => {
  const { code, body } = run(["inconnue"]);
  assert.equal(code, 2);
  assert.deepEqual(body.commands, ["profil", "regles", "lecons", "conditions", "verifier", "generer", "ligne", "suivi", "calendrier", "entretien", "etat", "version", "diagnostic"]);
});

test("the entry point prints JSON and sets the exit code", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("../candidature.mjs", import.meta.url)), "ligne", "--entetes"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).values.length, 12);
});

test("a draft that cannot be written is saved next to the tracking file", () => {
  const dir = temp();
  const draft = draftWith(() => {});
  chmodSync(draft, 0o444);
  let locked = false;
  try {
    accessSync(draft, constants.W_OK);
  } catch {
    locked = true;
  }
  const added = run(["suivi", "ajouter", join(dir, "suivi.json"), PROFILE, draft, ...DATE]);
  chmodSync(draft, 0o644);
  assert.equal(added.code, 0);
  if (!locked) return;
  assert.equal(added.body.draft, join(dir, "brouillon_nexatek_robotics.json"));
  assert.equal(read(added.body.draft).state.sentAt, "2026-12-07");
  assert.equal(read(draft).state.sentAt, "");
});

test("the commands leave the fixtures as they are", () => {
  assert.deepEqual(read(DRAFT).state, { generatedAt: "", sentAt: "", followUps: [], status: "" });
});
