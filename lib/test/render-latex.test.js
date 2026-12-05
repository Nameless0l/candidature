import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel } from "../cv-model.js";
import { escapeLatex, escapeUrl, cvToLatex, letterToLatex, CV_DENSITIES, LETTER_LAYOUTS, FILL_MARK } from "../render-latex.js";
import { normalizeProfile } from "../profile.js";
import { normalizeDraft } from "../draft.js";
import { TEMPLATES } from "../rules.js";

const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const draft = (change = () => {}) => {
  const raw = brouillon();
  change(raw);
  return normalizeDraft(raw, profile());
};
const cvModel = (change, template = "") => buildCvModel({ profile: profile(), application: draft(change), template });
const letterModel = (change) => buildLetterModel({ profile: profile(), application: draft(change), date: new Date("2026-12-07T12:00:00Z") });
const countOf = (text, pattern) => (text.match(pattern) ?? []).length;

test("escapeLatex escapes special characters, ligatures and symbols", () => {
  assert.equal(escapeLatex("R&D 100% C#_x {a} ~ ^ \\ $5"), "R\\&D 100\\% C\\#\\_x \\{a\\} \\textasciitilde{} \\textasciicircum{} \\textbackslash{} \\$5");
  assert.equal(escapeLatex("a--b---c"), "a-{}-b-{}-{}-c");
  assert.equal(escapeLatex("<<a>> ,,b"), "<{}<a>{}> ,{},b");
  assert.equal(escapeLatex("40\u00A0%"), "40~\\%");
  assert.equal(escapeLatex("x ≤ 3 Ω"), "x \\ensuremath{\\leq} 3 \\ensuremath{\\Omega}");
  assert.equal(escapeLatex(null), "");
  assert.equal(escapeUrl(" https://exemple.example/a b#c%20 "), "https://exemple.example/ab\\#c\\%20");
});

test("cvToLatex produces a complete document without icons, extra packages or long dashes", () => {
  const latex = cvToLatex(cvModel());
  assert.ok(latex.startsWith("\\documentclass[a4paper,11pt]{article}"));
  assert.ok(latex.includes("\\definecolor{primary}{rgb}{0.000,0.176,0.447}"));
  assert.ok(latex.includes("\\pagestyle{empty}"));
  assert.ok(latex.includes("\\hyphenpenalty=10000"));
  assert.ok(latex.includes("pdftitle={CV, Camille MARTIN, Alternance Ingénieure Développement Embarqué}"));
  assert.ok(latex.includes("pdflang={fr-FR}"));
  assert.ok(latex.includes("\\cvsection{FORMATION}"));
  assert.ok(latex.includes("\\cvsection{EXPÉRIENCES ET PROJETS}"));
  assert.ok(latex.includes("\\textbf{Stage développeur firmware}, Tilia Instruments, Massy, \\textit{juin 2026 à août 2026} \\\\"));
  assert.ok(latex.includes("{\\small\\textit{C, STM32, FreeRTOS, I2C}}"));
  assert.ok(latex.includes("latence ramenée de 12~ms à 3~ms."));
  assert.ok(latex.includes("\\href{mailto:camille.martin@etudiant.example}{camille.martin@etudiant.example}"));
  assert.ok(latex.includes(`\\typeout{${FILL_MARK} `));
  assert.ok(latex.trimEnd().endsWith("\\end{document}"));
  for (const absent of ["fontawesome", "titlesec", "enumitem", "\\fa", "tabular", "\\begin{itemize}"]) assert.equal(latex.includes(absent), false, absent);
  assert.ok(!/--/.test(latex));
  assert.ok(!/[\u2013\u2014]/.test(latex));
  assert.equal(countOf(latex, /\\begin\{cvlist\}/g), countOf(latex, /\\end\{cvlist\}/g));
});

test("the three templates share the content and differ in the header and the section titles", () => {
  const [classique, epure, moderne] = TEMPLATES.map((template) => cvToLatex(cvModel(undefined, template)));
  assert.ok(classique.includes("\\begin{center}"));
  assert.ok(classique.includes("\\hrule height 0.5pt"));
  assert.ok(epure.includes("\\cvsection{Formation}"));
  assert.equal(epure.includes("\\begin{center}"), false);
  assert.ok(moderne.includes("\\renewcommand{\\familydefault}{\\sfdefault}"));
  assert.ok(moderne.includes("{\\huge\\bfseries\\color{primary} Camille MARTIN}"));
  for (const latex of [classique, epure, moderne]) assert.ok(latex.includes("Portage du pilote de capteur inertiel"));
  assert.equal(cvToLatex({ ...cvModel(), template: "inconnu" }), classique);
});

test("densities and letter layouts change the type size and the margins", () => {
  assert.deepEqual(Object.keys(CV_DENSITIES), ["compact", "normal", "airy", "ample"]);
  assert.ok(cvToLatex(cvModel(), { density: "ample" }).includes("left=1.9cm,right=1.9cm,top=1.9cm,bottom=1.9cm"));
  assert.deepEqual(Object.keys(LETTER_LAYOUTS), ["small", "compact", "normal", "airy"]);
  assert.ok(cvToLatex(cvModel(), { density: "compact" }).startsWith("\\documentclass[a4paper,10pt]{article}"));
  assert.ok(cvToLatex(cvModel(), { density: "airy" }).includes("left=1.7cm,right=1.7cm,top=1.5cm,bottom=1.5cm"));
  assert.ok(letterToLatex(letterModel(), { layout: "small" }).startsWith("\\documentclass[a4paper,10pt]{article}"));
  assert.ok(letterToLatex(letterModel()).includes("left=2.3cm,right=2.3cm,top=2.3cm,bottom=2.3cm"));
});

test("empty sections are left out", () => {
  const bare = { ...cvModel(), education: [], skills: [], languages: [], extras: [], experiences: [{ id: "exp-1", title: "T", context: "", period: "", tech: "", bullets: [] }] };
  const latex = cvToLatex(bare);
  assert.equal(countOf(latex, /\\cvsection\{/g), 1);
  assert.equal(latex.includes("\\begin{cvlist}"), false);
  assert.ok(latex.includes("\\textbf{T}\n"));
});

test("letterToLatex carries the recipient, the subject, the greeting and the closing formula", () => {
  const letter = letterToLatex(letterModel());
  assert.ok(letter.includes("\\textbf{Objet :} Candidature en alternance, développement embarqué (réf. NX-2027-014)"));
  assert.ok(letter.includes("\\textbf{Nexatek Robotics}\\\\"));
  assert.ok(letter.includes("À l'attention de Madame Claire DURAND\\\\"));
  assert.ok(letter.includes("\nMadame,\n"));
  assert.ok(letter.includes("Cergy, le 7 décembre 2026"));
  assert.ok(letter.includes("Je vous prie d'agréer, Madame, l'expression de mes salutations distinguées."));
  assert.ok(letter.includes("(+33)~6~00~00~00~00"));
  assert.ok(letter.includes("\\setlength{\\parskip}{0.8em}"));
  assert.ok(letter.includes(`\\typeout{${FILL_MARK} `));
  for (const absent of ["\\usepackage{parskip}", "fontawesome", "\\fa"]) assert.equal(letter.includes(absent), false, absent);
  assert.ok(!/[\u2013\u2014]/.test(letter));
});

test("the reduced preamble drops the optional font, a Unicode engine drops inputenc", () => {
  const full = cvToLatex(cvModel());
  const reduced = cvToLatex(cvModel(), { reduced: true });
  assert.ok(full.includes("\\usepackage{lmodern}"));
  assert.ok(full.includes("\\usepackage{xcolor}"));
  assert.equal(reduced.includes("lmodern"), false);
  assert.ok(reduced.includes("\\usepackage{color}"));
  const unicode = cvToLatex(cvModel(), { engine: "xelatex" });
  assert.ok(unicode.includes("\\usepackage{fontspec}"));
  assert.equal(unicode.includes("inputenc"), false);
  assert.equal(unicode.includes("lmodern"), false);
  assert.equal(letterToLatex(letterModel(), { reduced: true }).includes("lmodern"), false);
});

test("an English CV and letter use English labels and babel", () => {
  const change = (raw) => {
    raw.language = "en";
    raw.letterDraft.recipient = { name: "Claire DURAND", title: "Recruiter" };
  };
  const cv = cvToLatex(cvModel(change));
  assert.ok(cv.includes("\\usepackage[english]{babel}"));
  assert.equal(cv.includes("frenchsetup"), false);
  assert.ok(cv.includes("\\cvsection{EDUCATION}"));
  assert.ok(cv.includes("\\textbf{Languages:}"));
  assert.ok(cv.includes("pdflang={en-GB}"));
  const letter = letterToLatex(letterModel(change));
  assert.ok(letter.includes("\\textbf{Subject:} "));
  assert.ok(letter.includes("Dear Claire DURAND,"));
  assert.ok(letter.includes("Yours sincerely,"));
  assert.ok(letter.includes("Cergy, 7 December 2026"));
});
