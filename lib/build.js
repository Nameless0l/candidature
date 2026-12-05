import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildCvModel, buildLetterModel, pickTemplate } from "./cv-model.js";
import { cvToLatex, letterToLatex } from "./render-latex.js";
import { cvToMarkdown, letterToMarkdown } from "./render-markdown.js";
import { layoutFrom, applyLayout, nextTrim, MAX_FIT_ROUNDS } from "./fit.js";
import { documentNames } from "./filenames.js";
import { compileLatex, cleanAuxiliary, pickEngine } from "./latex.js";
import { needsUnicodeEngine, describeChanges } from "./unicode.js";
import { extractPdfText, checkPdfText } from "./pdftext.js";
import { wordCount } from "./text.js";

const TRIM_LABELS = {
  bullet: "une puce de l'expérience la moins pertinente",
  extras: "une partie des distinctions et engagements",
  experience: "la quatrième expérience",
  "bullet-min": "une puce supplémentaire"
};
export const AIRY_BELOW = 0.8;
export const THIN_BELOW = 0.8;
export const LETTER_AIRY_BELOW = 0.62;

const failure = (step, result) => ({ ok: false, step, error: result.error, missing: result.missing });
const percent = (ratio) => Math.round(ratio * 100);
const rounded = (ratio) => (ratio === null ? null : Math.round(ratio * 100) / 100);

function attempt(render, state, target) {
  const compile = () => compileLatex({ tex: render(state), ...target, engine: state.engine });
  let result = compile();
  if (!result.ok && result.missing && !state.reduced) {
    state.reduced = true;
    result = compile();
  }
  for (let round = 0; round < 3; round += 1) {
    const fresh = result.unicode.filter((code) => !state.refused.includes(code));
    if (!fresh.length) break;
    state.refused.push(...fresh);
    result = compile();
  }
  return result;
}

function markdownDocuments({ profile, application, dir, date, template, names }) {
  mkdirSync(dir, { recursive: true });
  const cvModel = buildCvModel({ profile, application, template });
  const letterModel = buildLetterModel({ profile, application, date });
  const cv = join(dir, `${names.cv}.md`);
  const letter = join(dir, `${names.letter}.md`);
  writeFileSync(cv, cvToMarkdown(cvModel), "utf8");
  writeFileSync(letter, letterToMarkdown(letterModel), "utf8");
  return {
    ok: true,
    format: "markdown",
    engine: "",
    reduced: false,
    template: cvModel.template,
    cv: { md: cv },
    letter: { md: letter },
    selection: application.selection,
    characters: describeChanges([...cvModel.changes, ...letterModel.changes]),
    textCheck: { tool: "", ok: null, problems: [] },
    messages: ["Aucun moteur LaTeX dans cet environnement : le CV et la lettre sortent en Markdown. Crée un document par fichier sans changer un mot, puis exporte-les en PDF."]
  };
}

function checkText({ cv, letter, cvModel, letterModel }) {
  const cvText = extractPdfText(cv.pdfPath);
  if (!cvText.tool) return { tool: "", ok: null, problems: [], note: "Aucun outil pour relire le texte des PDF (pdftotext ou pypdf) : ouvre-les et relis-les." };
  const letterText = extractPdfText(letter.pdfPath);
  const cvProblems = checkPdfText({
    text: cvText.text,
    expected: {
      email: cvModel.email,
      phone: cvModel.phone,
      phrases: [
        ["Nom", cvModel.fullName],
        ["Titre", cvModel.headline],
        ...cvModel.education.map((item) => ["Formation", item.school]),
        ...cvModel.experiences.map((item) => ["Expérience", item.title])
      ]
    }
  });
  const letterProblems = checkPdfText({
    text: letterText.text,
    expected: { email: letterModel.email, phone: letterModel.phone, phrases: [["Nom", letterModel.fullName], ["Entreprise", letterModel.company], ["Objet", letterModel.subject]] }
  });
  const problems = [...cvProblems.map((item) => `CV : ${item}`), ...letterProblems.map((item) => `Lettre : ${item}`)];
  return { tool: cvText.tool, ok: problems.length === 0, problems };
}

export function buildDocuments({ profile, application, dir, date = new Date(), template = "", engines = pickEngine }) {
  const names = documentNames(profile, application);
  const chosen = pickTemplate({ profile, application, override: template });
  const probe = JSON.stringify([buildCvModel({ profile, application, template: chosen }), buildLetterModel({ profile, application, date })]);
  const engine = engines({ unicode: needsUnicodeEngine(probe) });
  if (!engine) return markdownDocuments({ profile, application, dir, date, template: chosen, names });

  const state = { engine, reduced: false, refused: [] };
  const changes = [];
  const cvTarget = { dir, name: names.cv };
  const letterTarget = { dir, name: names.letter };
  const cvModelFor = (current, now) => buildCvModel({ profile, application: current, refused: now.refused, template: chosen });
  const letterModelFor = (now) => buildLetterModel({ profile, application, date, refused: now.refused });
  const renderCv = (current, density) => (now) => {
    const model = cvModelFor(current, now);
    changes.push(...model.changes);
    return cvToLatex(model, { reduced: now.reduced, engine: now.engine, density });
  };
  const renderLetter = (layout) => (now) => {
    const model = letterModelFor(now);
    changes.push(...model.changes);
    return letterToLatex(model, { reduced: now.reduced, engine: now.engine, layout });
  };

  let density = "normal";
  let current = application;
  let cv = attempt(renderCv(current, density), state, cvTarget);
  if (cv.ok && cv.pages > 1) {
    density = "compact";
    cv = attempt(renderCv(current, density), state, cvTarget);
  }
  const extrasCount = (application.language === "en" && application.cvDraft?.translated?.extras?.length) || profile.awards.length + profile.engagements.length;
  let trimmed = layoutFrom(application, extrasCount);
  const trims = [];
  while (cv.ok && cv.pages > 1 && trims.length < MAX_FIT_ROUNDS) {
    const step = nextTrim(trimmed);
    if (!step) break;
    trimmed = step.layout;
    current = applyLayout(application, trimmed);
    trims.push(TRIM_LABELS[step.action]);
    cv = attempt(renderCv(current, density), state, cvTarget);
  }
  if (cv.ok && cv.pages === 1 && density === "normal" && cv.fill !== null && cv.fill < AIRY_BELOW) {
    const airy = attempt(renderCv(current, "airy"), state, cvTarget);
    if (airy.ok && airy.pages === 1) {
      cv = airy;
      density = "airy";
    } else {
      cv = attempt(renderCv(current, "normal"), state, cvTarget);
    }
  }
  if (cv.ok && cv.pages === 1 && density === "airy" && cv.fill !== null && cv.fill < THIN_BELOW) {
    const ample = attempt(renderCv(current, "ample"), state, cvTarget);
    if (ample.ok && ample.pages === 1) {
      cv = ample;
      density = "ample";
    } else {
      cv = attempt(renderCv(current, "airy"), state, cvTarget);
    }
  }
  if (!cv.ok) {
    cleanAuxiliary(dir, names.cv);
    return failure("cv", cv);
  }

  let layout = "normal";
  let letter = attempt(renderLetter(layout), state, letterTarget);
  for (const next of ["compact", "small"]) {
    if (!letter.ok || letter.pages <= 1) break;
    layout = next;
    letter = attempt(renderLetter(layout), state, letterTarget);
  }
  if (letter.ok && letter.pages === 1 && layout === "normal" && letter.fill !== null && letter.fill < LETTER_AIRY_BELOW) {
    const airy = attempt(renderLetter("airy"), state, letterTarget);
    if (airy.ok && airy.pages === 1) {
      letter = airy;
      layout = "airy";
    } else {
      letter = attempt(renderLetter("normal"), state, letterTarget);
    }
  }
  cleanAuxiliary(dir, names.cv);
  cleanAuxiliary(dir, names.letter);
  if (!letter.ok) return failure("letter", letter);

  const words = wordCount((application.letterDraft?.paragraphs ?? []).join(" "));
  const messages = [];
  if (trims.length) messages.push(`Pour tenir sur une page, le CV a perdu : ${trims.join(", ")}.`);
  if (cv.pages > 1) messages.push("Le CV dépasse encore une page : retire une expérience ou raccourcis des puces.");
  else if (density === "compact") messages.push("CV dense : mise en page serrée (corps de 10 points) pour tout garder sur une page.");
  else if (cv.fill !== null && cv.fill < THIN_BELOW) {
    messages.push(`Le CV ne remplit que ${percent(cv.fill)} % de la page${density === "airy" || density === "ample" ? ", même en mise en page aérée" : ""}. Pistes : une expérience de plus (4 au plus), une puce de plus sur les expériences les plus proches de l'offre, une distinction ou un engagement oublié dans le profil. Ne remplis pas pour remplir.`);
  }
  if (letter.pages > 1) messages.push(`La lettre fait ${letter.pages} pages même en mise en page serrée (${words} mots) : raccourcis-la, 300 mots au plus.`);
  else if (layout === "compact" || layout === "small") messages.push("Lettre longue : mise en page serrée pour tenir sur une page.");
  if (state.reduced) messages.push("Une police est absente de cet environnement : les PDF utilisent la police de secours.");
  if (state.engine !== "pdflatex") messages.push(`Compilé avec ${state.engine}, qui imprime les lettres absentes de l'alphabet latin courant.`);

  return {
    ok: cv.pages === 1 && letter.pages === 1,
    format: "pdf",
    engine: state.engine,
    reduced: state.reduced,
    template: chosen,
    cv: { pdf: cv.pdfPath, tex: cv.texPath, pages: cv.pages, fill: rounded(cv.fill), density, trims },
    letter: { pdf: letter.pdfPath, tex: letter.texPath, pages: letter.pages, fill: rounded(letter.fill), layout, words },
    selection: current.selection,
    characters: describeChanges(changes),
    textCheck: checkText({ cv, letter, cvModel: cvModelFor(current, state), letterModel: letterModelFor(state) }),
    messages
  };
}
