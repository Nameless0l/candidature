import { fold } from "./text.js";
import { TEMPLATES, LANGUAGES } from "./rules.js";
import { parseMonth, parseDuration, monthKey, monthLabel, monthsBetween, currentMonth } from "./dates.js";

export const SCHEMA_VERSION = 2;
export const EXPERIENCE_KINDS = ["work", "project", "research", "associative"];
export const LINK_KINDS = ["linkedin", "github", "website", "other"];
const LIST_KEYS = ["education", "experiences", "skills", "languages", "awards", "engagements", "banned", "lessons", "qualities", "voice"];
const ID_PATTERN = /^[A-Za-z0-9_-]+$/;
const EXTRA_KEYS = ["title", "period", "details"];
const KNOWN_KEYS = {
  schemaVersion: null,
  meta: ["createdAt", "updatedAt", "lastExportAt"],
  identity: ["fullName", "email", "phone", "city", "links", "headline", "workRight"],
  availability: ["contract", "display", "start", "durationMonths", "rhythm", "level", "mobility"],
  summary: null,
  qualities: ["name", "proof"],
  voice: null,
  education: ["id", "school", "degree", "period", "details"],
  experiences: ["id", "kind", "title", "organization", "location", "period", "team", "domain", "tech", "context", "achievements", "learned"],
  skills: ["category", "items"],
  languages: ["name", "level"],
  awards: EXTRA_KEYS,
  engagements: EXTRA_KEYS,
  banned: null,
  lessons: null,
  preferences: ["template", "language"]
};
const LEGACY_KEYS = new Set(["applications"]);

const text = (value) => (value === null || value === undefined ? "" : String(value).trim());
function label(value) {
  const cleaned = text(value).replace(/\s+/g, " ").replace(/\s*[,;:]+$/, "");
  const last = cleaned.split(" ").pop() ?? "";
  const sentenceDot = /\.$/.test(last) && last.length > 4 && !/\..*\./.test(last);
  return sentenceDot ? cleaned.slice(0, -1).replace(/\s*[,;:]+$/, "") : cleaned;
}
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const objects = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);
const object = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});

export function emptyProfile(now = new Date().toISOString()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { createdAt: now, updatedAt: now, lastExportAt: "" },
    identity: { fullName: "", email: "", phone: "", city: "", links: [], headline: "", workRight: "" },
    availability: { contract: "", display: "", start: "", durationMonths: null, rhythm: "", level: "", mobility: "" },
    summary: "",
    qualities: [],
    voice: [],
    education: [],
    experiences: [],
    skills: [],
    languages: [],
    awards: [],
    engagements: [],
    banned: [],
    lessons: [],
    preferences: { template: "", language: "fr" }
  };
}

export function normalizeExperience(raw) {
  const source = object(raw);
  const team = object(source.team);
  return {
    id: text(source.id),
    kind: EXPERIENCE_KINDS.includes(source.kind) ? source.kind : "project",
    title: label(source.title),
    organization: label(source.organization),
    location: label(source.location),
    period: label(source.period),
    team: {
      collective: team.collective === true,
      size: Number.isInteger(team.size) && team.size > 0 ? team.size : null,
      role: text(team.role)
    },
    domain: text(source.domain),
    tech: textList(source.tech),
    context: text(source.context),
    achievements: textList(source.achievements),
    learned: text(source.learned)
  };
}

function normalizeExtra(raw) {
  const source = object(raw);
  return { title: label(source.title), period: label(source.period), details: text(source.details) };
}

function normalizeAvailability(raw) {
  const source = object(raw);
  const display = text(source.display);
  const start = parseMonth(display) ?? parseMonth(source.start);
  const explicit = Number(source.durationMonths);
  const duration = parseDuration(display) ?? (Number.isInteger(explicit) && explicit > 0 ? { min: explicit, max: explicit } : null);
  return {
    contract: label(source.contract),
    display,
    start: monthKey(start),
    durationMonths: duration && duration.min === duration.max ? duration.max : null,
    rhythm: label(source.rhythm),
    level: label(source.level),
    mobility: label(source.mobility)
  };
}

export function normalizeProfile(raw, now = new Date().toISOString()) {
  const source = object(raw);
  const meta = object(source.meta);
  const identity = object(source.identity);
  const preferences = object(source.preferences);
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { createdAt: text(meta.createdAt) || now, updatedAt: text(meta.updatedAt) || now, lastExportAt: text(meta.lastExportAt) },
    identity: {
      fullName: label(identity.fullName),
      email: text(identity.email),
      phone: text(identity.phone),
      city: label(identity.city),
      links: objects(identity.links)
        .map((link) => ({ kind: LINK_KINDS.includes(link.kind) ? link.kind : "other", url: text(link.url), label: text(link.label) }))
        .filter((link) => link.url),
      headline: label(identity.headline),
      workRight: label(identity.workRight)
    },
    availability: normalizeAvailability(source.availability),
    summary: text(source.summary),
    qualities: objects(source.qualities).map((item) => ({ name: label(item.name), proof: text(item.proof) })).filter((item) => item.name),
    voice: textList(source.voice),
    education: objects(source.education)
      .map((item) => ({ id: text(item.id), school: label(item.school), degree: label(item.degree), period: label(item.period), details: text(item.details) }))
      .filter((item) => item.school || item.degree),
    experiences: objects(source.experiences).map(normalizeExperience).filter((item) => item.title),
    skills: objects(source.skills)
      .map((group) => ({ category: label(group.category), items: textList(group.items) }))
      .filter((group) => group.items.length),
    languages: objects(source.languages).map((item) => ({ name: label(item.name), level: label(item.level) })).filter((item) => item.name),
    awards: objects(source.awards).map(normalizeExtra).filter((item) => item.title),
    engagements: objects(source.engagements).map(normalizeExtra).filter((item) => item.title),
    banned: textList(source.banned),
    lessons: objects(source.lessons),
    preferences: {
      template: TEMPLATES.includes(preferences.template) ? preferences.template : "",
      language: LANGUAGES.includes(preferences.language) ? preferences.language : "fr"
    }
  };
}

export function ignoredKeys(raw) {
  const source = object(raw);
  const ignored = new Set();
  for (const [key, value] of Object.entries(source)) {
    if (LEGACY_KEYS.has(key)) continue;
    if (!Object.hasOwn(KNOWN_KEYS, key)) {
      ignored.add(key);
      continue;
    }
    const allowed = KNOWN_KEYS[key];
    if (!allowed) continue;
    const items = Array.isArray(value) ? objects(value) : [object(value)];
    for (const item of items) {
      for (const inner of Object.keys(item)) {
        if (!allowed.includes(inner)) ignored.add(`${key}.${inner}`);
      }
    }
  }
  return [...ignored];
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
  const identity = profile.identity ?? {};
  const availability = profile.availability ?? {};
  push(identity.fullName, identity.city, identity.headline, availability.contract, availability.display, availability.rhythm, availability.level, availability.mobility);
  (identity.links ?? []).forEach((link) => push(link.label, link.url));
  push(profile.summary, ...(profile.voice ?? []));
  (profile.qualities ?? []).forEach((item) => push(item.name, item.proof));
  profile.education.forEach((item) => push(item.school, item.degree, item.period, item.details));
  profile.experiences.forEach((item) => push(item.title, item.organization, item.location, item.period, item.domain, item.context, item.learned, item.team.role, item.team.size, ...item.tech, ...item.achievements));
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

export function availabilityStart(profile) {
  return parseMonth(profile.availability?.start) ?? parseMonth(profile.availability?.display);
}

export function staleAvailability(profile, today) {
  const start = availabilityStart(profile);
  if (!start || !today) return "";
  return monthsBetween(start, currentMonth(today)) > 0 ? monthLabel(start) : "";
}

export function profileWarnings(profile, { today = null, ignored = [] } = {}) {
  const warnings = [];
  if (!profile.identity.fullName) warnings.push("Ton nom est absent.");
  if (!profile.identity.email && !profile.identity.phone) warnings.push("Aucun moyen de te contacter : ajoute un mail ou un téléphone.");
  const headline = profile.identity.headline;
  if (/^(?:alternance|stage|recherche|apprentissage|contrat|cdi|internship|apprenticeship)(?![\p{L}])/u.test(fold(headline))) {
    warnings.push(`Ton titre (« ${headline} ») décrit un poste recherché : écris plutôt qui tu es (ta formation, ta spécialité). Il s'imprime sous ton nom dans la lettre, et le poste visé se choisit à chaque candidature.`);
  } else if (headline.length > 60) {
    warnings.push(`Ton titre (« ${headline} ») est long : il s'imprime sous ton nom dans la lettre, garde une ligne courte.`);
  }
  const availability = fold(profile.availability.display);
  if (!availability) warnings.push("Ta disponibilité est absente.");
  else {
    if (!availability.startsWith("je suis disponible des")) warnings.push("Ta disponibilité doit commencer par « Je suis disponible dès ».");
    if (!profile.availability.start) warnings.push("Ta disponibilité ne donne pas de mois de début lisible : écris par exemple « dès septembre 2027 ».");
  }
  const stale = staleAvailability(profile, today);
  if (stale) warnings.push(`Ta disponibilité (${stale}) est passée : mets-la à jour.`);
  if (!profile.availability.contract) warnings.push("Le contrat que tu cherches est absent : alternance, stage ou CDI.");
  if (/alternan|apprenti|professionnalisation/.test(fold(profile.availability.contract)) && !profile.availability.rhythm) {
    warnings.push("Ton rythme d'alternance est absent (par exemple « 3 semaines en entreprise, 1 semaine à l'école »).");
  }
  for (const item of profile.experiences) {
    if (!item.achievements.length) warnings.push(`« ${item.title} » : aucune réalisation.`);
    else if (!item.achievements.some((line) => /\d/.test(line))) warnings.push(`« ${item.title} » : aucune réalisation chiffrée.`);
    if (item.team.collective && !item.team.role) warnings.push(`« ${item.title} » : projet d'équipe sans ton rôle personnel.`);
    if (!item.context) warnings.push(`« ${item.title} » : aucun contexte (taille de l'équipe, utilisateurs, enjeu).`);
  }
  const unlearned = profile.experiences.filter((item) => !item.learned).length;
  if (unlearned) warnings.push(`${unlearned} expérience(s) sans « ce que j'y ai appris » : la lettre s'en sert pour parler de toi.`);
  if (!profile.qualities.length) warnings.push("Aucune qualité humaine avec sa preuve : les recruteurs d'alternants regardent d'abord la motivation et le savoir-être.");
  for (const item of profile.qualities) {
    if (!item.proof) warnings.push(`« ${item.name} » : qualité sans preuve, raconte un fait qui la montre.`);
  }
  for (const key of ignored) warnings.push(`Champ inconnu ignoré : ${key}.`);
  return warnings;
}
