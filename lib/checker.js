import { fold, lower, containsTerm, startsWithTerm } from "./text.js";
import { BANNED_WORDS, BANNED_PHRASES, BANNED_OPENINGS, SOLE_AUTHORSHIP, MAX_BULLET_LENGTH, LINKEDIN_NOTE_MAX, MESSAGE_FIELDS } from "./rules.js";
import { extractNumbers, numberSet } from "./numbers.js";
import { profileCorpusText } from "./profile.js";

const DASH = /[\u2013\u2014]/;
const AVAILABILITY = /(?<!je suis )(?<![\p{L}\p{N}])disponible des(?![\p{L}\p{N}])/u;

function violation(rule, level, field, excerpt, message) {
  return { rule, level, field, excerpt: String(excerpt ?? "").slice(0, 120), message };
}

function textViolations({ field, text, banned, numbers, opening }) {
  const found = [];
  const value = String(text ?? "");
  const lowered = lower(value);
  const folded = fold(value);
  if (DASH.test(value)) found.push(violation("R1", "error", field, value, "Tiret long interdit."));
  for (const word of BANNED_WORDS) {
    if (containsTerm(lowered, word)) found.push(violation("R2", "error", field, word, `Mot interdit : « ${word} ».`));
  }
  for (const term of banned) {
    if (containsTerm(folded, fold(term))) found.push(violation("R2", "error", field, term, `Terme que tu as interdit : « ${term} ».`));
  }
  for (const phrase of BANNED_PHRASES) {
    if (containsTerm(folded, phrase)) found.push(violation("R3", "error", field, phrase, "Formulation interdite."));
  }
  if (opening) {
    for (const start of BANNED_OPENINGS) {
      if (startsWithTerm(folded, start)) found.push(violation("R4", "error", field, start, "Début de phrase interdit."));
    }
  }
  if (AVAILABILITY.test(folded)) found.push(violation("R5", "error", field, "Disponible dès", "Écris « Je suis disponible dès »."));
  for (const number of extractNumbers(value)) {
    if (!numbers.has(number)) found.push(violation("R7", "error", field, number, `Chiffre absent de ton profil et de l'offre : ${number}.`));
  }
  return found;
}

export function checkCv({ profile, application }) {
  const draft = application.cvDraft ?? {};
  const numbers = numberSet(profileCorpusText(profile), application.offerText);
  const banned = profile.banned;
  const company = application.analysis?.company?.trim() ?? "";
  const hook = draft.hook ?? "";
  const found = [];
  if (!hook.trim()) found.push(violation("R14", "error", "hook", "", "L'accroche est vide."));
  found.push(...textViolations({ field: "hook", text: hook, banned, numbers, opening: true }));
  found.push(...textViolations({ field: "headline", text: draft.headline, banned, numbers, opening: false }));
  if (company && hook.trim() && !containsTerm(fold(hook), fold(company))) {
    found.push(violation("R10", "error", "hook", company, `L'accroche doit citer ${company}.`));
  }
  for (const id of application.selection) {
    const experience = profile.experiences.find((item) => item.id === id);
    const bullets = draft.bullets?.[id] ?? [];
    if (!bullets.length) found.push(violation("R14", "error", `bullets.${id}`, experience?.title ?? id, "Expérience sans puce."));
    bullets.forEach((bullet, index) => {
      const field = `bullets.${id}.${index}`;
      found.push(...textViolations({ field, text: bullet, banned, numbers, opening: true }));
      if (experience?.team.collective) {
        for (const claim of SOLE_AUTHORSHIP) {
          if (containsTerm(fold(bullet), claim)) found.push(violation("R6", "error", field, claim, "Projet collectif : écris « j'ai participé à »."));
        }
      }
      if (bullet.length > MAX_BULLET_LENGTH) {
        found.push(violation("R12", "warning", field, bullet, `Puce trop longue : ${bullet.length} caractères, ${MAX_BULLET_LENGTH} au plus.`));
      }
    });
  }
  if (AVAILABILITY.test(fold(profile.availability.display))) {
    found.push(violation("R5", "warning", "availability", profile.availability.display, "Dans ton profil, écris « Je suis disponible dès »."));
  }
  return found;
}

export function checkLetter({ profile, application }) {
  const letter = application.letterDraft ?? {};
  const numbers = numberSet(profileCorpusText(profile), application.offerText, application.motivation);
  const banned = profile.banned;
  const paragraphs = letter.paragraphs ?? [];
  const found = [...textViolations({ field: "subject", text: letter.subject, banned, numbers, opening: false })];
  if (!paragraphs.some((paragraph) => paragraph.trim())) found.push(violation("R14", "error", "paragraphs.0", "", "La lettre est vide."));
  paragraphs.forEach((paragraph, index) => {
    found.push(...textViolations({ field: `paragraphs.${index}`, text: paragraph, banned, numbers, opening: true }));
  });
  const company = application.analysis?.company?.trim() ?? "";
  const whole = fold([letter.subject ?? "", ...paragraphs].join("\n"));
  if (company && paragraphs.length && !containsTerm(whole, fold(company))) {
    found.push(violation("R10", "error", "paragraphs.0", company, `La lettre doit citer ${company}.`));
  }
  return found;
}

export function checkMessages({ profile, application }) {
  const messages = application.messages ?? {};
  const numbers = numberSet(profileCorpusText(profile), application.offerText, profile.identity.phone, profile.identity.email);
  const found = [];
  for (const key of MESSAGE_FIELDS) {
    const text = String(messages[key] ?? "");
    if (!text.trim()) continue;
    const violations = textViolations({ field: `messages.${key}`, text, banned: profile.banned, numbers, opening: key !== "emailSubject" });
    found.push(...violations.map((item) => (item.rule === "R7" ? { ...item, level: "warning" } : item)));
  }
  const note = String(messages.linkedinNote ?? "");
  if (note.length > LINKEDIN_NOTE_MAX) {
    found.push(violation("R15", "error", "messages.linkedinNote", note, `Note LinkedIn trop longue : ${note.length} caractères, ${LINKEDIN_NOTE_MAX} au plus.`));
  }
  return found;
}

export function hasErrors(violations) {
  return violations.some((item) => item.level === "error");
}

export function errorFields(violations) {
  return [...new Set(violations.filter((item) => item.level === "error").map((item) => item.field))];
}
