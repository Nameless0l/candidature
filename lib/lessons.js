import { DOMAINS, DOMAIN_LABELS } from "./rules.js";
import { slug } from "./filenames.js";
import { fold } from "./text.js";

export const LESSON_SOURCES = ["refus", "jury", "personnel"];
export const PERSONAL_CAP = 10;
export const SHARED_CAP = 12;
const ID_PATTERN = /^\d{4}-\d{2}-[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

export function validateLesson(lesson) {
  if (!lesson || typeof lesson !== "object") return { ok: false, errors: ["lesson is not an object"] };
  const errors = [];
  if (!ID_PATTERN.test(lesson.id ?? "")) errors.push(`invalid id: ${lesson.id}`);
  if (!DOMAINS.includes(lesson.domain)) errors.push(`invalid domain: ${lesson.domain}`);
  if (!/^\d{4}-\d{2}$/.test(lesson.date ?? "")) errors.push(`invalid date: ${lesson.date}`);
  if (!LESSON_SOURCES.includes(lesson.source)) errors.push(`invalid source: ${lesson.source}`);
  for (const key of ["company", "role", "contract", "rule"]) {
    if (typeof lesson[key] !== "string") errors.push(`${key} must be a string`);
  }
  for (const key of ["missing", "superfluous"]) {
    if (!Array.isArray(lesson[key]) || lesson[key].some((item) => typeof item !== "string")) errors.push(`${key} must be a list of strings`);
  }
  if (lesson.scope !== undefined && typeof lesson.scope !== "string") errors.push("scope must be a string");
  if (errors.length === 0 && !lesson.rule.trim() && !lesson.missing.length && !lesson.superfluous.length) errors.push("lesson is empty");
  return { ok: errors.length === 0, errors };
}

const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

function inScope(lesson, offer) {
  if (!offer || !lesson.scope) return true;
  return lesson.scope.split(",").map((term) => fold(term).trim()).filter(Boolean).some((term) => offer.includes(term));
}

export function selectLessons({ personal, shared, domain, offerText = "" }) {
  const offer = fold(offerText);
  return {
    personal: [...personal].sort(byDateDesc).slice(0, PERSONAL_CAP),
    shared: shared
      .filter((lesson) => (lesson.domain === domain || lesson.domain === "general") && inScope(lesson, offer))
      .sort(byDateDesc)
      .slice(0, SHARED_CAP)
  };
}

function lessonLine(lesson, index) {
  const details = [
    lesson.missing.length ? `manquait : ${lesson.missing.join(" ; ")}` : "",
    lesson.superfluous.length ? `en trop : ${lesson.superfluous.join(" ; ")}` : ""
  ].filter(Boolean).join(". ");
  const rule = lesson.rule.trim() || "voir le détail";
  const scope = lesson.scope?.trim() ? ` Concerne : ${lesson.scope.trim()}.` : "";
  return `${index + 1}. ${rule}${details ? ` (${details})` : ""}${scope}`;
}

export function lessonsForPrompt({ personal, shared }) {
  const blocks = [];
  if (personal.length) blocks.push(["Leçons tirées des refus de cette personne :", ...personal.map(lessonLine)].join("\n"));
  if (shared.length) blocks.push(["Leçons tirées des refus de la promo :", ...shared.map(lessonLine)].join("\n"));
  return blocks.length ? ["Applique seulement les leçons qui concernent cette offre, et ignore les autres.", ...blocks].join("\n\n") : "";
}

export function lessonToText(lesson) {
  return [
    `Domaine : ${DOMAIN_LABELS[lesson.domain] ?? lesson.domain}`,
    `Entreprise ou secteur : ${lesson.company}`,
    `Poste et contrat : ${[lesson.role, lesson.contract].filter(Boolean).join(", ")}`,
    `Ce qui manquait : ${lesson.missing.join(" ; ") || "rien de noté"}`,
    `Ce qui était en trop : ${lesson.superfluous.join(" ; ") || "rien de noté"}`,
    `Règle à retenir : ${lesson.rule || "à formuler"}`
  ].join("\n");
}

export function linesToList(text) {
  return String(text ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export function newPersonalLesson({ application, missing, superfluous, rule, date, existingIds = [] }) {
  const base = `${date}-${slug(application.company || application.role || "candidature", 30) || "candidature"}`;
  let id = base;
  let counter = 2;
  while (existingIds.includes(id)) {
    id = `${base}_${counter}`;
    counter += 1;
  }
  return {
    id,
    domain: application.analysis?.domain ?? "general",
    company: application.company ?? "",
    role: application.role ?? "",
    contract: application.analysis?.contract ?? "",
    date,
    missing,
    superfluous,
    rule: String(rule ?? "").trim(),
    source: "personnel"
  };
}
