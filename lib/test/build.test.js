import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildDocuments } from "../build.js";
import { documentNames } from "../filenames.js";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";
import { engineAvailable, pdflatexAvailable } from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";
const skipUnicode = !["xelatex", "lualatex"].some(engineAvailable) && "aucun moteur Unicode";
const profile = (change = () => {}) => {
  const raw = JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
  change(raw);
  return normalizeProfile(raw);
};
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const draft = (owner, change = () => {}) => {
  const raw = brouillon();
  change(raw);
  return normalizeDraft(raw, owner);
};
const temp = () => mkdtempSync(join(tmpdir(), "candidature-build-"));
const DATE = new Date("2026-12-07T12:00:00Z");
const LONG = "Portage du pilote de capteur inertiel vers FreeRTOS, latence ramenée de 12 ms à 3 ms, avec une correction de corruption mémoire isolée en 3 jours puis documentée.";

test("documentNames follows the file naming of the system", () => {
  const owner = profile();
  assert.deepEqual(documentNames(owner, draft(owner)), {
    cv: "cv_camille_martin_alternant_developpement_embarque_nexatek_robotics",
    letter: "lm_camille_martin_alternant_developpement_embarque_nexatek_robotics"
  });
});

test("buildDocuments produces a one-page CV and letter, measured and read back", { skip }, () => {
  const owner = profile();
  const result = buildDocuments({ profile: owner, application: draft(owner), dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.equal(result.format, "pdf");
  assert.equal(result.engine, "pdflatex");
  assert.equal(result.reduced, false);
  assert.equal(result.template, "classique");
  assert.equal(result.cv.pages, 1);
  assert.equal(result.letter.pages, 1);
  assert.deepEqual(result.cv.trims, []);
  assert.ok(["normal", "airy", "ample"].includes(result.cv.density));
  assert.ok(result.cv.fill > 0.7 && result.cv.fill <= 1, String(result.cv.fill));
  assert.equal(result.letter.layout, "normal");
  assert.equal(result.letter.words, 258);
  assert.ok(result.letter.fill > 0.62 && result.letter.fill <= 1, String(result.letter.fill));
  assert.deepEqual(result.characters, []);
  assert.deepEqual(result.selection, ["exp-1", "exp-2", "exp-3"]);
  assert.ok(result.textCheck.ok !== false, result.textCheck.problems.join(" "));
  assert.ok(existsSync(result.cv.pdf) && existsSync(result.cv.tex) && existsSync(result.letter.pdf));
  assert.equal(existsSync(result.cv.pdf.replace(/\.pdf$/, ".aux")), false);
  assert.equal(existsSync(result.letter.pdf.replace(/\.pdf$/, ".log")), false);
});

test("a thin CV is spread out and says how to fill the page", { skip }, () => {
  const owner = profile();
  const thin = draft(owner, (raw) => {
    raw.selection = ["exp-1", "exp-2"];
    raw.cvDraft.bullets = { "exp-1": ["Portage du pilote vers FreeRTOS."], "exp-2": ["Régulation PID du robot."] };
  });
  const result = buildDocuments({ profile: owner, application: thin, dir: temp(), date: DATE });
  assert.equal(result.cv.density, "ample");
  assert.equal(result.cv.pages, 1);
  assert.ok(result.cv.fill < 0.8);
  assert.ok(result.messages.some((line) => line.startsWith("Le CV ne remplit que ") && line.includes("même en mise en page aérée")));
});

test("a dense CV is tightened, then trimmed to one page", { skip }, () => {
  const owner = profile();
  const dense = draft(owner, (raw) => {
    raw.selection = ["exp-1", "exp-2", "exp-3", "exp-4"];
    raw.cvDraft.bullets = Object.fromEntries(raw.selection.map((id) => [id, Array.from({ length: 8 }, () => LONG)]));
  });
  const result = buildDocuments({ profile: owner, application: dense, dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.equal(result.cv.pages, 1);
  assert.equal(result.cv.density, "compact");
  assert.ok(result.cv.trims.length > 0);
  assert.ok(result.messages[0].startsWith("Pour tenir sur une page, le CV a perdu : "));
});

test("a long letter is tightened before anything is said, and an endless one is refused", { skip }, () => {
  const owner = profile();
  const paragraph = Array.from({ length: 22 }, () => "Je mesure avant de corriger.").join(" ");
  const long = draft(owner, (raw) => { raw.letterDraft.paragraphs = Array.from({ length: 5 }, () => paragraph); });
  const tightened = buildDocuments({ profile: owner, application: long, dir: temp(), date: DATE });
  assert.equal(tightened.letter.pages, 1);
  assert.ok(["compact", "small"].includes(tightened.letter.layout));
  assert.ok(tightened.messages.includes("Lettre longue : mise en page serrée pour tenir sur une page."));
  const endless = draft(owner, (raw) => { raw.letterDraft.paragraphs = Array.from({ length: 14 }, () => paragraph); });
  const refused = buildDocuments({ profile: owner, application: endless, dir: temp(), date: DATE });
  assert.equal(refused.ok, false);
  assert.equal(refused.letter.pages, 2);
  assert.ok(refused.messages.some((line) => line.startsWith("La lettre fait 2 pages")));
});

test("symbols are printed, pictographs are removed and reported", { skip }, () => {
  const owner = profile();
  const odd = draft(owner, (raw) => { raw.cvDraft.bullets["exp-1"] = ["Latence ≤ 3 ms ✅ sur une charge de 10 kΩ, soit ≈ 40 % de mieux 🚀."]; });
  const result = buildDocuments({ profile: owner, application: odd, dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.equal(result.engine, "pdflatex");
  assert.deepEqual(result.characters, [
    "Caractère « ✅ » (U+2705) retiré : il ne s'imprime pas.",
    "Caractère « 🚀 » (U+1F680) retiré : il ne s'imprime pas."
  ]);
  const tex = readFileSync(result.cv.tex, "utf8");
  assert.ok(tex.includes("\\ensuremath{\\leq}"));
  assert.ok(tex.includes("\\ensuremath{\\Omega}"));
});

test("a name outside the usual Latin alphabet switches to a Unicode engine", { skip: skip || skipUnicode }, () => {
  const owner = profile((raw) => { raw.identity.fullName = "Nguyễn Thị Hương"; });
  const result = buildDocuments({ profile: owner, application: draft(owner), dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.notEqual(result.engine, "pdflatex");
  assert.ok(result.messages.some((line) => line.startsWith(`Compilé avec ${result.engine}`)));
  assert.ok(result.textCheck.ok !== false, result.textCheck.problems.join(" "));
});

test("without a Unicode engine the name is spelled in plain letters and the change is reported", { skip }, () => {
  const owner = profile((raw) => { raw.identity.fullName = "Nguyễn Thị Hương"; });
  const result = buildDocuments({ profile: owner, application: draft(owner), dir: temp(), date: DATE, engines: () => "pdflatex" });
  assert.equal(result.ok, true);
  assert.equal(result.engine, "pdflatex");
  assert.ok(result.characters.includes("Caractère « ễ » (U+1EC5) remplacé par « e »."), result.characters.join(" "));
  assert.ok(readFileSync(result.cv.tex, "utf8").includes("Nguyen Thi Huong"));
});

test("without any LaTeX engine the documents come out in Markdown", () => {
  const owner = profile();
  const result = buildDocuments({ profile: owner, application: draft(owner), dir: temp(), date: DATE, engines: () => "" });
  assert.equal(result.ok, true);
  assert.equal(result.format, "markdown");
  assert.ok(result.cv.md.endsWith("cv_camille_martin_alternant_developpement_embarque_nexatek_robotics.md"));
  const cv = readFileSync(result.cv.md, "utf8");
  assert.ok(cv.startsWith("# Camille MARTIN\n"));
  assert.ok(cv.includes("## Expériences et projets"));
  const letter = readFileSync(result.letter.md, "utf8");
  assert.ok(letter.includes("**Objet :** Candidature en alternance"));
  assert.ok(letter.includes("Cergy, le 7 décembre 2026"));
  assert.ok(result.messages[0].startsWith("Aucun moteur LaTeX"));
});

test("an English application builds an English CV and letter", { skip }, () => {
  const owner = profile();
  const english = draft(owner, (raw) => {
    raw.language = "en";
    raw.cvDraft.headline = "Embedded Software Engineering Apprenticeship";
    raw.cvDraft.hook = "Embedded development in C and C++ on STM32 for the logistics robots of Nexatek Robotics.";
    raw.cvDraft.translated = { availability: "Available from September 2027 for 12 months", status: "Engineering student in embedded systems" };
    raw.letterDraft.subject = "Application, embedded software apprenticeship (ref. NX-2027-014)";
    raw.letterDraft.paragraphs = ["A bug in embedded software shows: the robot drifts.", "I measure before I fix.", "I am available from September 2027 for 12 months."];
  });
  const result = buildDocuments({ profile: owner, application: english, dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  const tex = readFileSync(result.letter.tex, "utf8");
  assert.ok(tex.includes("Dear Claire DURAND,"));
  assert.ok(tex.includes("Cergy, 7 December 2026"));
  assert.ok(readFileSync(result.cv.tex, "utf8").includes("\\cvsection{EXPERIENCE AND PROJECTS}"));
});
