import { sanitizeAnalysis, splitSkills } from "./analysis.js";
import { MESSAGE_FIELDS, LANGUAGES, TEMPLATES } from "./rules.js";
import { parseMonth, parseDuration, monthKey, parseDay } from "./dates.js";

const COLOR = /^#[0-9a-f]{6}$/i;
const KNOWN_KEYS = [
  "kind", "language", "offerText", "offer", "target", "availability", "analysis", "selection", "cvDraft", "letterDraft", "ownWords", "motivation",
  "color", "template", "extrasLimit", "contacts", "messages", "state"
];
export const CONTACT_RELATIONS = ["recruteur", "manager", "ancien", "autre"];
export const OFFER_STATUSES = ["open", "closed", "unknown"];
export const CIVILITIES = ["Madame", "Monsieur"];

const text = (value) => (typeof value === "string" ? value.trim() : "");
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const object = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
const objects = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);
const day = (value) => (parseDay(text(value)) ? text(value) : "");

function contact(raw) {
  const source = object(raw);
  return {
    name: text(source.name),
    title: text(source.title),
    relation: CONTACT_RELATIONS.includes(source.relation) ? source.relation : "recruteur",
    linkedin: text(source.linkedin),
    email: text(source.email),
    emailStatus: ["found", "deduced"].includes(source.emailStatus) ? source.emailStatus : "",
    emailSource: text(source.emailSource),
    source: text(source.source)
  };
}

function conditions(raw, fallbackContract) {
  const source = object(raw);
  const months = Number(source.durationMonths);
  const duration = Number.isInteger(months) && months > 0 ? { min: months, max: months } : parseDuration(text(source.duration));
  return {
    start: monthKey(parseMonth(text(source.start))),
    durationMonths: duration ? duration.max : null,
    durationMin: duration ? duration.min : null,
    contract: text(source.contract) || fallbackContract,
    rhythm: text(source.rhythm),
    level: text(source.level),
    location: text(source.location),
    nationality: text(source.nationality),
    clearance: text(source.clearance),
    deadline: day(source.deadline),
    confirmed: source.confirmed === true,
    checked: textList(source.checked)
  };
}

function ownAvailability(raw) {
  const display = text(object(raw).display);
  const duration = parseDuration(display);
  return { display, start: monthKey(parseMonth(display)), durationMonths: duration && duration.min === duration.max ? duration.max : null };
}

function translated(raw) {
  const source = object(raw);
  const byId = (value, keys) => Object.fromEntries(
    Object.entries(object(value)).map(([id, item]) => [id, Object.fromEntries(keys.map((key) => [key, text(object(item)[key])]))])
  );
  return {
    availability: text(source.availability),
    education: byId(source.education, ["school", "degree", "period", "details"]),
    experiences: byId(source.experiences, ["title", "context", "period"]),
    languages: textList(source.languages),
    extras: objects(source.extras).map((item) => ({ title: text(item.title), period: text(item.period), details: text(item.details) })),
    status: text(source.status)
  };
}

export function normalizeDraft(raw, profile) {
  const source = object(raw);
  const analysis = sanitizeAnalysis(source.analysis, profile);
  const known = new Set(profile.experiences.map((item) => item.id));
  const wanted = Array.isArray(source.selection) ? source.selection.map(text) : analysis.selection.map((item) => item.id);
  const selection = [...new Set(wanted)].filter((id) => known.has(id));
  const cv = object(source.cvDraft);
  const letter = object(source.letterDraft);
  const recipient = object(letter.recipient);
  const offer = object(source.offer);
  const target = object(source.target);
  const messages = object(source.messages);
  const state = object(source.state);
  const color = text(source.color);
  const template = text(source.template);
  const skills = Array.isArray(cv.skills) ? splitSkills(cv.skills, profile) : { skills: analysis.skills, unknown: [] };
  const contract = text(offer.contract) || analysis.contract;
  return {
    kind: source.kind === "spontaneous" ? "spontaneous" : "offer",
    language: LANGUAGES.includes(source.language) ? source.language : "fr",
    offerText: text(source.offerText),
    offer: {
      url: text(offer.url),
      source: text(offer.source),
      publishedAt: day(offer.publishedAt),
      contract,
      reference: text(offer.reference),
      status: OFFER_STATUSES.includes(offer.status) ? offer.status : "unknown",
      checkedAt: day(offer.checkedAt),
      conditions: conditions(offer.conditions, contract)
    },
    target: {
      activity: text(target.activity),
      facts: objects(target.facts).map((item) => ({ fact: text(item.fact), source: text(item.source) })).filter((item) => item.fact)
    },
    availability: ownAvailability(source.availability),
    company: analysis.company,
    role: analysis.role,
    analysis,
    selection,
    cvDraft: {
      headline: text(cv.headline) || analysis.headline,
      hook: text(cv.hook),
      bullets: Object.fromEntries(selection.map((id) => [id, textList(object(cv.bullets)[id])])),
      skills: skills.skills,
      unknownSkills: skills.unknown,
      translated: translated(cv.translated)
    },
    letterDraft: {
      subject: text(letter.subject),
      paragraphs: textList(letter.paragraphs),
      recipient: {
        civility: CIVILITIES.includes(recipient.civility) ? recipient.civility : "",
        name: text(recipient.name),
        title: text(recipient.title)
      },
      closing: text(letter.closing)
    },
    ownWords: textList(source.ownWords),
    motivation: text(source.motivation),
    color: COLOR.test(color) ? color.toUpperCase() : analysis.color,
    template: TEMPLATES.includes(template) ? template : "",
    extrasLimit: Number.isInteger(source.extrasLimit) && source.extrasLimit >= 0 ? source.extrasLimit : null,
    contacts: (Array.isArray(source.contacts) ? source.contacts : []).map(contact).filter((item) => item.name || item.email),
    messages: Object.fromEntries(MESSAGE_FIELDS.map((key) => [key, text(messages[key])])),
    state: {
      generatedAt: day(state.generatedAt),
      sentAt: day(state.sentAt),
      followUps: textList(state.followUps).filter((item) => parseDay(item)),
      status: text(state.status)
    },
    ignored: Object.keys(source).filter((key) => !KNOWN_KEYS.includes(key))
  };
}
