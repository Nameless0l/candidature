import { fold } from "./text.js";

export function slug(value, maxLength = 40) {
  return fold(value)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLength)
    .replace(/_+$/g, "");
}

function documentName(prefix, { fullName, role, company }) {
  const body = [fullName, role, company].map((part) => slug(part)).filter(Boolean).join("_");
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

export function documentNames(profile, application) {
  const parts = {
    fullName: profile.identity.fullName,
    role: application.role || application.analysis?.role || "",
    company: application.company || application.analysis?.company || ""
  };
  return { cv: cvFilename(parts).replace(/\.pdf$/, ""), letter: letterFilename(parts).replace(/\.pdf$/, "") };
}
