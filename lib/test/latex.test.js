import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parsePageCount, missingPackage, firstError, pdflatexAvailable, compileLatex, cleanAuxiliary } from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";

test("parsePageCount reads the log even when TeX wraps the line", () => {
  assert.equal(parsePageCount("Output written on C:/tres/long/chemin/vers/le/fichier/cv\n.pdf (2 pag\nes, 41234 bytes).\n"), 2);
  assert.equal(parsePageCount("Output written on cv.pdf (1 page, 10 bytes)."), 1);
  assert.equal(parsePageCount("No pages of output."), 0);
});

test("missingPackage and firstError read LaTeX errors", () => {
  const log = "(./cv.tex\n! LaTeX Error: File `fontawesome5.sty' not found.\n\nType X to quit";
  assert.equal(missingPackage(log), "fontawesome5.sty");
  assert.equal(firstError(log), "! LaTeX Error: File `fontawesome5.sty' not found.");
  assert.equal(missingPackage("tout va bien"), "");
  assert.equal(firstError("tout va bien"), "");
});

test("compileLatex compiles a document, counts its page and cleans up", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), "atelier-latex-"));
  const result = compileLatex({ tex: "\\documentclass{article}\n\\begin{document}\nBonjour.\n\\end{document}\n", dir, name: "essai" });
  assert.equal(result.ok, true);
  assert.equal(result.pages, 1);
  assert.ok(existsSync(result.pdfPath));
  assert.ok(existsSync(result.texPath));
  cleanAuxiliary(dir, "essai");
  assert.equal(existsSync(join(dir, "essai.aux")), false);
  assert.equal(existsSync(join(dir, "essai.log")), false);
});

test("compileLatex reports a broken document", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), "atelier-latex-"));
  const result = compileLatex({ tex: "\\documentclass{article}\n\\begin{document}\n\\commandeinconnue\n\\end{document}\n", dir, name: "casse" });
  assert.equal(result.ok, false);
  assert.ok(result.error.startsWith("!"));
});
