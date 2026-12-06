import { fold, containsTerm } from "./text.js";
import { UNITS } from "./numbers.js";

const ELISION = /^(?:[ldjnsmtc]|qu|jusqu|lorsqu|puisqu|quoiqu)['’]/i;
const LEADING = /^[\s([{«"“‘'`*_~<•]+/;
const TRAILING = /[\s)\]}»"”’'`*_~>.,;:!?…]+$/;
const SENTENCE_END = /[.!?…:]["»”)]*$/;
const NUMERIC = /^\d[\d.,]*$/;
const MEASURE = /^\d+(?:[.,]\d+)?([\p{L}µΩ°%‰€$]+)$/u;
const ORDINAL = /^\d+(?:er|ere|ère|re|e|eme|ème|nd|nde|st|rd|th)$/i;
const COMMON = new Set([
  "madame", "monsieur", "mme", "mlle", "m", "mr", "mrs", "ms", "dr", "pr", "dear", "bonjour", "bonsoir", "hello", "hi",
  "cv", "pdf", "rh", "hr", "drh", "cdi", "cdd", "pme", "eti", "tpe", "ue", "eu", "usa", "uk", "tp", "td", "r&d",
  "b2b", "b2c", "ok", "n/a", "h/f", "f/h", "m/f", "2d", "3d", "je", "j", "i", "linkedin", "france", "europe", "paris",
  "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  "monday", "tuesday", "wednesday", "thursday", "friday", "french", "english"
]);

const GENERIC = /^(?:bac\+\d|[ml][1-3]|\d+j\/7|24h\/24|h24)$/i;

function shapeOf(token) {
  if (/@/.test(token) || /^https?:\/\//i.test(token) || /^www\./i.test(token) || GENERIC.test(token)) return "";
  const letters = token.match(/\p{L}/gu) ?? [];
  if (!letters.length) return "";
  if (/\d/.test(token)) return "tech";
  if (/[+#]/.test(token) && letters.length <= 3) return "tech";
  if (letters.length >= 2 && token === token.toUpperCase()) return "tech";
  if (/\p{Ll}\p{Lu}/u.test(token)) return "tech";
  if (/^\p{Lu}/u.test(token)) return "proper";
  return "";
}

function tokens(text) {
  const found = [];
  for (const line of String(text ?? "").split(/\n+/)) found.push(...lineTokens(line));
  return found;
}

function lineTokens(line) {
  const found = [];
  let initial = true;
  let previous = "";
  for (const raw of line.split(/\s+/)) {
    if (!raw) continue;
    const bare = raw.replace(LEADING, "").replace(TRAILING, "");
    const first = bare.replace(ELISION, "").replace(/^(I|you|we|they|he|she|it)['’](?:m|ve|re|ll|d|s)$/i, "$1");
    const unit = NUMERIC.test(previous) && UNITS.has(first);
    const measure = MEASURE.exec(first);
    const skipped = unit || ORDINAL.test(first) || (measure && UNITS.has(measure[1]));
    if (first && !skipped) found.push({ term: first, initial });
    initial = SENTENCE_END.test(raw) || /^[-•*]$/.test(raw);
    previous = bare;
  }
  return found;
}

function located(term, { profileFolded, contextFolded }) {
  const folded = fold(term);
  if (COMMON.has(folded)) return "profile";
  if (containsTerm(profileFolded, folded)) return "profile";
  if (containsTerm(contextFolded, folded)) return "context";
  return "unknown";
}

export function techTerms(text, corpora, { proper = true } = {}) {
  const seen = new Set();
  const found = [];
  for (const { term, initial } of tokens(text)) {
    const shape = shapeOf(term);
    if (!shape || (shape === "proper" && (!proper || initial))) continue;
    let where = located(term, corpora);
    if (where !== "profile" && /[/-]/.test(term)) {
      const parts = term.split(/[/-]/).filter((part) => shapeOf(part));
      if (!parts.length) continue;
      const places = parts.map((part) => located(part, corpora));
      if (parts.length && places.every((place) => place === "profile")) where = "profile";
      else if (parts.length && where === "unknown" && places.every((place) => place !== "unknown")) where = "context";
    }
    if (where === "profile" || seen.has(fold(term))) continue;
    seen.add(fold(term));
    found.push({ term, shape, where });
  }
  return found;
}
