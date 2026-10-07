import { DEFAULT_COLOR } from "./rules.js";
import { sanitizeAnalysis } from "./analysis.js";
import { checkCv, checkLetter, errorFields, hasErrors } from "./checker.js";
import { sanitizeDeep } from "./sanitize.js";
import { getField, setField } from "./fields.js";
import { selectLessons, lessonsForPrompt } from "./lessons.js";
import { analyzeOfferPrompt, writeCvPrompt, writeLetterPrompt, repairPrompt, shrinkUntilFits, guardedCall } from "./prompts.js";

export const STATUS_LABELS = {
  draft: "Brouillon",
  sent: "Envoyée",
  followed_up: "Relancée",
  interview: "Entretien",
  rejected: "Refus",
  accepted: "Acceptée"
};

const text = (value) => (typeof value === "string" ? value.trim() : "");

export function newApplication(offerText, now = new Date().toISOString()) {
  return {
    id: `app-${Date.parse(now)}`,
    createdAt: now,
    company: "",
    role: "",
    offerText: String(offerText ?? "").trim(),
    step: "analysis",
    status: "draft",
    analysis: null,
    selection: [],
    cvDraft: null,
    letterDraft: null,
    motivation: "",
    color: DEFAULT_COLOR,
    extrasLimit: null,
    violations: [],
    letterViolations: [],
    sentAt: ""
  };
}

export function upsertApplication(profile, application) {
  const exists = profile.applications.some((item) => item.id === application.id);
  return {
    ...profile,
    applications: exists
      ? profile.applications.map((item) => (item.id === application.id ? application : item))
      : [application, ...profile.applications]
  };
}

export function findApplication(profile, id) {
  return profile.applications.find((item) => item.id === id);
}

export function setSelection(application, ids) {
  return { ...application, selection: [...ids], cvDraft: null, violations: [], extrasLimit: null, step: "selection" };
}

export function setStatus(application, status, now = new Date().toISOString()) {
  return { ...application, status, sentAt: status === "sent" && !application.sentAt ? now : application.sentAt };
}

export async function runAnalysis({ application, profile, call }) {
  const { prompt, cut } = shrinkUntilFits((offerText) => analyzeOfferPrompt({ profile, offerText }), application.offerText);
  const analysis = sanitizeAnalysis(await guardedCall(call, prompt), profile);
  return {
    application: {
      ...application,
      analysis,
      company: analysis.company,
      role: analysis.role,
      color: analysis.color,
      selection: analysis.selection.map((item) => item.id),
      cvDraft: null,
      letterDraft: null,
      violations: [],
      letterViolations: [],
      extrasLimit: null,
      step: "selection"
    },
    notices: cut ? ["L'offre était très longue : seul son début a été analysé."] : []
  };
}

function lessonsTextFor({ profile, application, corpus }) {
  return lessonsForPrompt(selectLessons({ personal: profile.lessons, shared: corpus, domain: application.analysis?.domain ?? "general" }));
}

function cvDraftFrom(raw, application) {
  const source = raw && typeof raw === "object" ? raw : {};
  const bullets = Object.fromEntries(application.selection.map((id) => {
    const list = source.bullets?.[id];
    return [id, Array.isArray(list) ? list.map(text).filter(Boolean) : []];
  }));
  return { headline: application.analysis.headline, hook: text(source.hook), bullets, skills: application.analysis.skills };
}

function letterDraftFrom(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const paragraphs = Array.isArray(source.paragraphs) ? source.paragraphs.map(text).filter(Boolean).slice(0, 5) : [];
  return { subject: text(source.subject), paragraphs };
}

async function repairDraft({ kind, application, profile, call, violations }) {
  const key = kind === "cv" ? "cvDraft" : "letterDraft";
  const draft = application[key];
  const fields = Object.fromEntries(errorFields(violations).map((path) => [path, getField(draft, path)]));
  const experiences = profile.experiences.filter((item) => `bullets.${item.id}` in fields);
  const raw = await guardedCall(call, repairPrompt({
    kind,
    fields,
    violations: violations.filter((item) => item.level === "error"),
    company: application.analysis?.company ?? "",
    experiences
  }));
  const replacements = raw && typeof raw.fields === "object" && raw.fields ? raw.fields : {};
  let next = draft;
  for (const [path, value] of Object.entries(replacements)) {
    if (path in fields) next = setField(next, path, typeof value === "string" ? value.trim() : value);
  }
  return { ...application, [key]: next };
}

export async function runCv({ application, profile, call, corpus = [] }) {
  const lessonsText = lessonsTextFor({ profile, application, corpus });
  const raw = await guardedCall(call, writeCvPrompt({ profile, application, lessonsText }));
  let working = { ...application, cvDraft: cvDraftFrom(raw, application), extrasLimit: null };
  let repaired = false;
  const first = checkCv({ profile, application: working });
  if (hasErrors(first)) {
    working = await repairDraft({ kind: "cv", application: working, profile, call, violations: first });
    repaired = true;
  }
  working = { ...working, cvDraft: sanitizeDeep(working.cvDraft) };
  return {
    application: { ...working, violations: checkCv({ profile, application: working }), step: "preview" },
    notices: repaired ? ["Une première version enfreignait des règles : elle a été corrigée automatiquement."] : []
  };
}

export async function runLetter({ application, profile, call, corpus = [], motivation = "" }) {
  const withMotivation = { ...application, motivation: text(motivation) };
  const lessonsText = lessonsTextFor({ profile, application: withMotivation, corpus });
  const { prompt, cut } = shrinkUntilFits(
    (offerText) => writeLetterPrompt({ profile, application: { ...withMotivation, offerText }, lessonsText }),
    withMotivation.offerText
  );
  let working = { ...withMotivation, letterDraft: letterDraftFrom(await guardedCall(call, prompt)) };
  let repaired = false;
  const first = checkLetter({ profile, application: working });
  if (hasErrors(first)) {
    working = await repairDraft({ kind: "letter", application: working, profile, call, violations: first });
    repaired = true;
  }
  working = { ...working, letterDraft: sanitizeDeep(working.letterDraft) };
  const notices = [
    ...(cut ? ["L'offre était très longue : seul son début a servi pour la lettre."] : []),
    ...(repaired ? ["Une première version de la lettre enfreignait des règles : elle a été corrigée automatiquement."] : [])
  ];
  return { application: { ...working, letterViolations: checkLetter({ profile, application: working }), step: "done" }, notices };
}

export function recheckCv(application, profile) {
  return { ...application, violations: checkCv({ profile, application }) };
}

export function recheckLetter(application, profile) {
  return { ...application, letterViolations: checkLetter({ profile, application }) };
}
