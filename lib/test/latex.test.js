import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ENGINES, parsePageCount, parseFill, missingPackage, firstError, unicodeErrors, explainError, pickEngine,
  pdflatexAvailable, compileLatex, cleanAuxiliary
} from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";
const temp = () => mkdtempSync(join(tmpdir(), "candidature-latex-"));

test("parsePageCount reads the log even when TeX wraps the line", () => {
  assert.equal(parsePageCount("Output written on C:/tres/long/chemin/vers/le/fichier/cv\n.pdf (2 pag\nes, 41234 bytes).\n"), 2);
  assert.equal(parsePageCount("Output written on cv.pdf (1 page, 10 bytes)."), 1);
  assert.equal(parsePageCount("No pages of output."), 0);
});

test("parseFill reads the last fill mark and ignores an empty page", () => {
  assert.equal(parseFill("CANDIDATURE-FILL 300.0pt 600.0pt\nCANDIDATURE-FILL 450.5pt 600.0pt"), 450.5 / 600);
  assert.equal(parseFill("CANDIDATURE-FILL 700.0pt 600.0pt"), 1);
  assert.equal(parseFill("CANDIDATURE-FILL 0.0pt 16383.99998pt"), null);
  assert.equal(parseFill("rien"), null);
});

test("missingPackage and firstError read LaTeX errors", () => {
  const log = "(./cv.tex\n! LaTeX Error: File `lmodern.sty' not found.\n\nType X to quit";
  assert.equal(missingPackage(log), "lmodern.sty");
  assert.equal(firstError(log), "! LaTeX Error: File `lmodern.sty' not found.");
  assert.equal(missingPackage("tout va bien"), "");
  assert.equal(firstError("tout va bien"), "");
});

test("explainError turns a log into one French sentence", () => {
  const log = "(./cv.tex\n! Undefined control sequence.\nl.12 \\commandeinconnue\n";
  assert.equal(explainError({ log, missing: "", timedOut: false, engine: "pdflatex" }), "Erreur LaTeX : Undefined control sequence. (l.12 \\commandeinconnue)");
  assert.equal(explainError({ log: "", missing: "lmodern.sty", timedOut: false, engine: "pdflatex" }), "Paquet LaTeX absent : lmodern.sty.");
  assert.equal(explainError({ log: "", missing: "", timedOut: true, engine: "xelatex" }), "xelatex n'a pas terminé en 180 secondes.");
  assert.equal(explainError({ log: "tout va bien", missing: "", timedOut: false, engine: "pdflatex" }), "pdflatex a échoué sans message d'erreur.");
});

test("unicodeErrors collects the code points the engine refused", () => {
  const pdflatex = "! LaTeX Error: Unicode character ≤ (U+2264)\n               not set up for use with LaTeX.\n! LaTeX Error: Unicode character Ω (U+03A9)";
  assert.deepEqual(unicodeErrors(pdflatex), [0x2264, 0x3A9]);
  assert.deepEqual(unicodeErrors("Missing character: There is no 陈 (U+9648) in font [lmroman10-regular]:+tlig;!"), [0x9648]);
  assert.deepEqual(unicodeErrors("Missing character: There is no 陈 in font cmr10!"), [0x9648]);
  assert.deepEqual(unicodeErrors("tout va bien"), []);
});

test("pickEngine prefers pdflatex, and a Unicode engine when the text needs one", () => {
  const all = () => true;
  assert.deepEqual(ENGINES, ["pdflatex", "xelatex", "lualatex"]);
  assert.equal(pickEngine({}, all), "pdflatex");
  assert.equal(pickEngine({ unicode: true }, all), "xelatex");
  assert.equal(pickEngine({ unicode: true }, (engine) => engine === "pdflatex"), "pdflatex");
  assert.equal(pickEngine({ unicode: true }, (engine) => engine !== "xelatex"), "lualatex");
  assert.equal(pickEngine({}, () => false), "");
});

test("compileLatex compiles a document, counts its page and cleans up", { skip }, () => {
  const dir = temp();
  const result = compileLatex({ tex: "\\documentclass{article}\n\\begin{document}\nBonjour.\n\\end{document}\n", dir, name: "essai" });
  assert.equal(result.ok, true);
  assert.equal(result.engine, "pdflatex");
  assert.equal(result.pages, 1);
  assert.equal(result.fill, null);
  assert.deepEqual(result.unicode, []);
  assert.ok(existsSync(result.pdfPath));
  assert.ok(existsSync(result.texPath));
  cleanAuxiliary(dir, "essai");
  assert.equal(existsSync(join(dir, "essai.aux")), false);
  assert.equal(existsSync(join(dir, "essai.log")), false);
});

test("compileLatex measures how full the page is", { skip }, () => {
  const tex = "\\documentclass{article}\n\\begin{document}\nBonjour.\\par\\typeout{CANDIDATURE-FILL \\the\\pagetotal\\space\\the\\pagegoal}\n\\end{document}\n";
  const { fill } = compileLatex({ tex, dir: temp(), name: "mesure" });
  assert.ok(fill > 0 && fill < 0.1, String(fill));
});

test("compileLatex reports a broken document in French", { skip }, () => {
  const result = compileLatex({ tex: "\\documentclass{article}\n\\begin{document}\n\\commandeinconnue\n\\end{document}\n", dir: temp(), name: "casse" });
  assert.equal(result.ok, false);
  assert.equal(result.pages, 0);
  assert.ok(result.error.startsWith("Erreur LaTeX : Undefined control sequence."), result.error);
});

test("compileLatex lists every character the engine refuses", { skip }, () => {
  const tex = "\\documentclass{article}\n\\usepackage[utf8]{inputenc}\n\\usepackage[T1]{fontenc}\n\\begin{document}\nx ≤ 3 et 陈\n\\end{document}\n";
  const result = compileLatex({ tex, dir: temp(), name: "unicode" });
  assert.equal(result.ok, false);
  assert.deepEqual(result.unicode, [0x2264, 0x9648]);
  assert.equal(existsSync(result.pdfPath), false);
});
