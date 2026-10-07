import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel } from "../cv-model.js";
import { escapeLatex, cvToLatex, letterToLatex } from "../render-latex.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const cvModel = () => buildCvModel({
  profile: fixture(),
  application: {
    selection: ["exp-1", "exp-2"],
    color: "#002D72",
    extrasLimit: null,
    cvDraft: {
      headline: "Alternance R&D",
      hook: "Accroche pour Nexatek & co, 40 %.",
      bullets: { "exp-1": ["Puce_A"], "exp-2": ["Puce B"] },
      skills: [{ category: "Langages", items: ["C", "C++"] }]
    }
  }
});
const countOf = (text, pattern) => (text.match(pattern) ?? []).length;

test("escapeLatex escapes special characters and double hyphens", () => {
  assert.equal(escapeLatex("R&D 100% C#_x {a} ~ ^ \\ $5"), "R\\&D 100\\% C\\#\\_x \\{a\\} \\textasciitilde{} \\textasciicircum{} \\textbackslash{} \\$5");
  assert.equal(escapeLatex("a--b---c"), "a-{}-b-{}-{}-c");
  assert.equal(escapeLatex(null), "");
});

test("cvToLatex produces a complete document without long dashes", () => {
  const latex = cvToLatex(cvModel());
  assert.ok(latex.startsWith("\\documentclass[a4paper,11pt]{article}"));
  assert.ok(latex.includes("\\definecolor{primary}{HTML}{002D72}"));
  assert.ok(latex.includes("\\noindent\\small{Accroche pour Nexatek \\& co, 40 \\%.}"));
  assert.ok(latex.includes("\\item \\small{Puce\\_A}"));
  assert.ok(latex.includes("\\section{Distinctions et Engagements}"));
  assert.ok(latex.includes("label=\\tiny$\\bullet$"));
  assert.ok(latex.trimEnd().endsWith("\\end{document}"));
  assert.ok(!/--/.test(latex));
  assert.ok(!/[\u2013\u2014]/.test(latex));
  assert.equal(countOf(latex, /\\begin\{itemize\}/g), countOf(latex, /\\end\{itemize\}/g));
});

test("empty lists are left out", () => {
  const bare = { ...cvModel(), education: [], skills: [], languages: [], extras: [], experiences: [{ id: "exp-1", title: "T", context: "", period: "", tech: "", bullets: [] }] };
  const latex = cvToLatex(bare);
  assert.ok(!latex.includes("\\section{Formation}"));
  assert.ok(!latex.includes("\\section{Compétences Techniques}"));
  assert.ok(!latex.includes("\\section{Distinctions et Engagements}"));
  assert.equal(countOf(latex, /\\begin\{itemize\}/g), 1);
});

test("letterToLatex includes the subject, company and closing", () => {
  const letter = letterToLatex(buildLetterModel({
    profile: fixture(),
    application: { company: "Nexatek Robotics", color: "#23377B", letterDraft: { subject: "Candidature au poste d'alternant", paragraphs: ["Premier paragraphe.", "Second & dernier."] } },
    dateText: "29 septembre 2026"
  }));
  assert.ok(letter.includes("\\noindent\\textbf{Objet :} Candidature au poste d'alternant"));
  assert.ok(letter.includes("\\textbf{Nexatek Robotics}\\\\"));
  assert.ok(letter.includes("Second \\& dernier."));
  assert.ok(letter.includes("Cergy, le 29 septembre 2026"));
  assert.ok(letter.includes("salutations distinguées"));
  assert.ok(!/[\u2013\u2014]/.test(letter));
});

test("the reduced preamble drops the icons and the optional font", () => {
  const full = cvToLatex(cvModel());
  const reduced = cvToLatex(cvModel(), { reduced: true });
  assert.ok(full.includes("\\usepackage{fontawesome5}"));
  assert.ok(full.includes("\\faPhone\\ "));
  assert.ok(!reduced.includes("fontawesome5"));
  assert.ok(!reduced.includes("lmodern"));
  assert.ok(!/\\fa[A-Z]/.test(reduced));
  assert.ok(reduced.includes("(+33) 6 00 00 00 00"));
  const letter = letterToLatex(buildLetterModel({
    profile: fixture(),
    application: { company: "Nexatek Robotics", color: "#23377B", letterDraft: { subject: "Objet", paragraphs: ["Un."] } },
    dateText: "7 octobre 2026"
  }), { reduced: true });
  assert.ok(!letter.includes("fontawesome5"));
  assert.ok(!/\\fa[A-Z]/.test(letter));
});
