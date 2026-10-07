import { buildCvModel, buildLetterModel, frenchLongDate } from "./cv-model.js";
import { cvToLatex, letterToLatex } from "./render-latex.js";
import { layoutFrom, applyLayout, nextTrim, MAX_FIT_ROUNDS } from "./fit.js";
import { documentNames } from "./filenames.js";
import { compileLatex, cleanAuxiliary } from "./latex.js";

const TRIM_LABELS = {
  bullet: "une puce de l'expérience la moins pertinente",
  extras: "une partie des distinctions et engagements",
  experience: "la quatrième expérience",
  "bullet-min": "une puce supplémentaire"
};

const failure = (step, result) => ({ ok: false, step, error: result.error, missing: result.missing });

export function buildDocuments({ profile, application, dir, date = new Date() }) {
  const names = documentNames(profile, application);
  let reduced = false;
  const compileCv = (current) => compileLatex({ tex: cvToLatex(buildCvModel({ profile, application: current }), { reduced }), dir, name: names.cv });
  const compileLetter = () => compileLatex({ tex: letterToLatex(buildLetterModel({ profile, application, dateText: frenchLongDate(date) }), { reduced }), dir, name: names.letter });
  let cv = compileCv(application);
  if (!cv.ok && cv.missing) {
    reduced = true;
    cv = compileCv(application);
  }
  if (!cv.ok) return failure("cv", cv);
  let layout = layoutFrom(application, profile.awards.length + profile.engagements.length);
  let current = application;
  const trims = [];
  while (cv.pages > 1 && trims.length < MAX_FIT_ROUNDS) {
    const step = nextTrim(layout);
    if (!step) break;
    layout = step.layout;
    current = applyLayout(application, layout);
    trims.push(TRIM_LABELS[step.action]);
    cv = compileCv(current);
    if (!cv.ok) return failure("cv", cv);
  }
  let letter = compileLetter();
  if (!letter.ok && letter.missing && !reduced) {
    reduced = true;
    letter = compileLetter();
  }
  cleanAuxiliary(dir, names.cv);
  cleanAuxiliary(dir, names.letter);
  if (!letter.ok) return failure("letter", letter);
  return {
    ok: cv.pages === 1 && letter.pages === 1,
    reduced,
    cv: { pdf: cv.pdfPath, tex: cv.texPath, pages: cv.pages, trims },
    letter: { pdf: letter.pdfPath, tex: letter.texPath, pages: letter.pages },
    selection: current.selection
  };
}
