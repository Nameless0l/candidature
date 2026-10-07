import { fold } from "./text.js";

export const SCHEMA_VERSION = 1;
export const EXPERIENCE_KINDS = ["work", "project", "research", "associative"];
export const LINK_KINDS = ["linkedin", "github", "website", "other"];
const LIST_KEYS = ["education", "experiences", "skills", "languages", "awards", "engagements", "banned", "lessons"];
const ID_PATTERN = /^[A-Za-z0-9_-]+$/;

const text = (value) => (value === null || value === undefined ? "" : String(value).trim());
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const objects = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);
const object = (value) => (value && typeof value === "object" ? value : {});

export function emptyProfile(now = new Date().toISOString()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { createdAt: now, updatedAt: now, lastExportAt: "" },
    identity: { fullName: "", email: "", phone: "", city: "", links: [] },
    availability: { contract: "", display: "" },
    education: [],
    experiences: [],
    skills: [],
    languages: [],
    awards: [],
    engagements: [],
    banned: [],
    lessons: []
  };
}

export function normalizeExperience(raw) {
  const source = object(raw);
  const team = object(source.team);
  return {
    id: text(source.id),
    kind: EXPERIENCE_KINDS.includes(source.kind) ? source.kind : "project",
    title: text(source.title),
    organization: text(source.organization),
    location: text(source.location),
    period: text(source.period),
    team: {
      collective: team.collective === true,
      size: Number.isInteger(team.size) && team.size > 0 ? team.size : null,
      role: text(team.role)
    },
    domain: text(source.domain),
    tech: textList(source.tech),
    context: text(source.context),
    achievements: textList(source.achievements)
  };
}

function normalizeExtra(raw) {
  const source = object(raw);
  return { title: text(source.title), period: text(source.period), details: text(source.details) };
}

export function normalizeProfile(raw, now = new Date().toISOString()) {
  const source = object(raw);
  const meta = object(source.meta);
  const identity = object(source.identity);
  const availability = object(source.availability);
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { createdAt: text(meta.createdAt) || now, updatedAt: text(meta.updatedAt) || now, lastExportAt: text(meta.lastExportAt) },
    identity: {
      fullName: text(identity.fullName),
      email: text(identity.email),
      phone: text(identity.phone),
      city: text(identity.city),
      links: objects(identity.links)
        .map((link) => ({ kind: LINK_KINDS.includes(link.kind) ? link.kind : "other", url: text(link.url), label: text(link.label) }))
        .filter((link) => link.url)
    },
    availability: { contract: text(availability.contract), display: text(availability.display) },
    education: objects(source.education)
      .map((item) => ({ id: text(item.id), school: text(item.school), degree: text(item.degree), period: text(item.period), details: text(item.details) }))
      .filter((item) => item.school || item.degree),
    experiences: objects(source.experiences).map(normalizeExperience).filter((item) => item.title),
    skills: objects(source.skills)
      .map((group) => ({ category: text(group.category), items: textList(group.items) }))
      .filter((group) => group.items.length),
    languages: objects(source.languages).map((item) => ({ name: text(item.name), level: text(item.level) })).filter((item) => item.name),
    awards: objects(source.awards).map(normalizeExtra).filter((item) => item.title),
    engagements: objects(source.engagements).map(normalizeExtra).filter((item) => item.title),
    banned: textList(source.banned),
    lessons: objects(source.lessons)
  };
}

function highestNumber(items, prefix) {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  return items.reduce((max, item) => {
    const match = pattern.exec(item.id ?? "");
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
}

function withIds(items, prefix) {
  let next = highestNumber(items, prefix) + 1;
  const seen = new Set();
  return items.map((item) => {
    if (item.id && ID_PATTERN.test(item.id) && !seen.has(item.id)) {
      seen.add(item.id);
      return item;
    }
    const id = `${prefix}-${next}`;
    next += 1;
    seen.add(id);
    return { ...item, id };
  });
}

export function assignIds(profile) {
  return { ...profile, education: withIds(profile.education, "edu"), experiences: withIds(profile.experiences, "exp") };
}

export function validateProfile(value) {
  if (!value || typeof value !== "object") return { ok: false, errors: ["Ce fichier ne contient pas de profil."] };
  const errors = [];
  if (value.schemaVersion !== SCHEMA_VERSION) errors.push(`Version de profil non reconnue : ${value.schemaVersion ?? "absente"}.`);
  if (!value.identity || typeof value.identity !== "object") errors.push("La partie identité est absente.");
  for (const key of LIST_KEYS) {
    if (!Array.isArray(value[key])) errors.push(`La liste « ${key} » est absente.`);
  }
  if (Array.isArray(value.experiences)) {
    const seen = new Set();
    value.experiences.forEach((experience, index) => {
      const id = experience?.id;
      if (typeof id !== "string" || !ID_PATTERN.test(id)) errors.push(`L'expérience ${index + 1} n'a pas d'identifiant valide.`);
      else if (seen.has(id)) errors.push(`Identifiant en double : ${id}.`);
      else seen.add(id);
    });
  }
  return { ok: errors.length === 0, errors };
}

export function touchProfile(profile, now = new Date().toISOString()) {
  return { ...profile, meta: { ...profile.meta, updatedAt: now } };
}

export function findExperience(profile, id) {
  return profile.experiences.find((experience) => experience.id === id);
}

export function profileCorpusText(profile) {
  const parts = [];
  const push = (...values) => values.forEach((value) => {
    if (value !== null && value !== undefined && value !== "") parts.push(String(value));
  });
  push(profile.identity.fullName, profile.identity.city, profile.availability.contract, profile.availability.display);
  profile.education.forEach((item) => push(item.school, item.degree, item.period, item.details));
  profile.experiences.forEach((item) => push(item.title, item.organization, item.location, item.period, item.domain, item.context, item.team.role, item.team.size, ...item.tech, ...item.achievements));
  profile.skills.forEach((group) => push(group.category, ...group.items));
  profile.languages.forEach((item) => push(item.name, item.level));
  [...profile.awards, ...profile.engagements].forEach((item) => push(item.title, item.period, item.details));
  return parts.join("\n");
}

export function profileSkillSet(profile) {
  return new Set([
    ...profile.skills.flatMap((group) => group.items),
    ...profile.experiences.flatMap((item) => item.tech)
  ].map((skill) => fold(skill).trim()));
}

export function profileWarnings(profile) {
  const warnings = [];
  if (!profile.identity.fullName) warnings.push("Ton nom est absent.");
  if (!profile.identity.email && !profile.identity.phone) warnings.push("Aucun moyen de te contacter : ajoute un mail ou un téléphone.");
  const availability = fold(profile.availability.display);
  if (!availability) warnings.push("Ta disponibilité est absente.");
  else if (!availability.startsWith("je suis disponible des")) warnings.push("Ta disponibilité doit commencer par « Je suis disponible dès ».");
  for (const item of profile.experiences) {
    if (!item.achievements.length) warnings.push(`« ${item.title} » : aucune réalisation.`);
    else if (!item.achievements.some((line) => /\d/.test(line))) warnings.push(`« ${item.title} » : aucune réalisation chiffrée.`);
    if (item.team.collective && !item.team.role) warnings.push(`« ${item.title} » : projet d'équipe sans ton rôle personnel.`);
  }
  return warnings;
}
