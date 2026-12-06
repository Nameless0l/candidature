import { fold } from "./text.js";

const STOP_WORDS = new Set([
  "de", "du", "des", "d", "la", "le", "les", "l", "en", "et", "a", "au", "aux", "pour", "sur", "un", "une",
  "h", "f", "m", "hf", "fh", "of", "the", "and", "in", "for"
]);

const LIGATURES = { "œ": "oe", "æ": "ae", "ß": "ss", "ø": "o", "đ": "d", "ł": "l" };
const plain = (value) => fold(value).replace(/[œæßøđł]/g, (letter) => LIGATURES[letter]);
const words = (value) => plain(value).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

function fit(parts, maxLength) {
  const kept = [];
  let length = 0;
  for (const part of parts) {
    const next = length + part.length + (kept.length ? 1 : 0);
    if (next > maxLength) break;
    kept.push(part);
    length = next;
  }
  return kept.length ? kept.join("_") : (parts[0] ?? "").slice(0, maxLength);
}

export function slug(value, maxLength = 48) {
  return fit(words(value), maxLength);
}

export function shortSlug(value, maxLength = 48) {
  const all = words(plain(value).replace(/\([^)]{1,5}\)/g, " ").replace(/·e?s?(?![a-z])/g, " ").replace(/r\s*&\s*d/g, "rd"));
  const kept = all.filter((word) => !STOP_WORDS.has(word));
  return fit(kept.length ? kept : all, maxLength);
}

function documentName(prefix, { fullName, role, company }) {
  const body = [slug(fullName, 40), shortSlug(role, 48), shortSlug(company, 30)].filter(Boolean).join("_");
  return body ? `${prefix}_${body}.pdf` : `${prefix}.pdf`;
}

export function cvFilename(parts) {
  return documentName("cv", parts);
}

export function letterFilename(parts) {
  return documentName("lm", parts);
}

export function profileFilename({ fullName, date }) {
  const name = slug(fullName);
  return `profil_candidature${name ? `_${name}` : ""}_${date}.json`;
}

export function draftFilename({ company }) {
  return `brouillon_${shortSlug(company, 30) || "candidature"}.json`;
}

export function documentNames(profile, application) {
  const parts = {
    fullName: profile.identity.fullName,
    role: application.role || application.analysis?.role || "",
    company: application.company || application.analysis?.company || ""
  };
  return { cv: cvFilename(parts).replace(/\.pdf$/, ""), letter: letterFilename(parts).replace(/\.pdf$/, "") };
}
