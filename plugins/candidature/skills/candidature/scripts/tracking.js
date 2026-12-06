import { fold } from "./text.js";
import { shortSlug, documentNames } from "./filenames.js";
import { parseDay, isoDay, frenchDate, addDays, nextBusinessDay, daysBetween } from "./dates.js";
import { SHEET_COLUMNS, FOLLOW_UP_DAYS, contactLine, tableRow } from "./sheet.js";

export const TRACKING_VERSION = 1;
export const STATUSES = ["Envoyée", "Relancée", "Entretien", "Refus", "Acceptée", "Sans réponse", "Abandonnée"];
export const MAX_FOLLOW_UPS = 2;
export const MAX_FOLLOW_UP_DAYS = 60;
const OPEN = new Set(["Envoyée", "Relancée"]);

const text = (value) => (typeof value === "string" ? value.trim() : "");
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const day = (value) => (parseDay(text(value)) ? isoDay(parseDay(text(value))) : "");
const delay = (value) => (Number.isInteger(value) && value >= 1 && value <= MAX_FOLLOW_UP_DAYS ? value : FOLLOW_UP_DAYS);

export function parseStatus(value) {
  const wanted = fold(value);
  return STATUSES.find((status) => fold(status) === wanted) ?? "";
}

function normalizeEntry(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    id: text(source.id),
    company: text(source.company),
    role: text(source.role),
    contract: text(source.contract),
    kind: source.kind === "spontaneous" ? "spontaneous" : "offer",
    url: text(source.url),
    source: text(source.source),
    reference: text(source.reference),
    sentAt: day(source.sentAt),
    status: parseStatus(source.status) || "Envoyée",
    followUps: textList(source.followUps).map(day).filter(Boolean),
    followUpDays: delay(source.followUpDays),
    contact: text(source.contact),
    contacts: text(source.contacts),
    documents: textList(source.documents),
    history: (Array.isArray(source.history) ? source.history : [])
      .map((item) => ({ date: day(item?.date), status: parseStatus(item?.status), note: text(item?.note) }))
      .filter((item) => item.date && item.status)
  };
}

export function normalizeTracking(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    schemaVersion: TRACKING_VERSION,
    applications: (Array.isArray(source.applications) ? source.applications : []).map(normalizeEntry).filter((item) => item.id && item.sentAt)
  };
}

export function trackingEntry({ profile, application, date, followUpDays }) {
  const names = documentNames(profile, application);
  const sentAt = isoDay(date);
  return normalizeEntry({
    id: `${sentAt}-${shortSlug(application.company || application.role, 24) || "candidature"}`,
    company: application.company,
    role: application.role,
    contract: application.offer.contract,
    kind: application.kind,
    url: application.offer.url,
    source: application.offer.source || (application.kind === "spontaneous" ? "Candidature spontanée" : ""),
    reference: application.offer.reference,
    sentAt,
    status: "Envoyée",
    followUps: [],
    followUpDays,
    contact: application.contacts[0]?.name ?? "",
    contacts: application.contacts.map(contactLine).join(" ; "),
    documents: [`${names.cv}.pdf`, `${names.letter}.pdf`],
    history: [{ date: sentAt, status: "Envoyée", note: "" }]
  });
}

export function addApplication(tracking, entry) {
  const others = tracking.applications.filter((item) => item.id !== entry.id);
  return { ...tracking, applications: [...others, entry].sort((a, b) => (a.sentAt < b.sentAt ? -1 : a.sentAt > b.sentAt ? 1 : 0)) };
}

export function setStatus(tracking, id, status, { date, note = "" }) {
  const index = tracking.applications.findIndex((item) => item.id === id);
  if (index === -1) return { tracking, error: `Candidature introuvable : ${id}.` };
  const entry = tracking.applications[index];
  const when = isoDay(date);
  if (status === "Relancée" && entry.followUps.length >= MAX_FOLLOW_UPS) {
    return { tracking, error: `Déjà ${MAX_FOLLOW_UPS} relances pour ${entry.company} : pas de troisième.` };
  }
  const next = {
    ...entry,
    status,
    followUps: status === "Relancée" ? [...entry.followUps, when] : entry.followUps,
    history: [...entry.history, { date: when, status, note: text(note) }]
  };
  const applications = [...tracking.applications];
  applications[index] = next;
  return { tracking: { ...tracking, applications }, entry: next, error: "" };
}

export function nextAction(entry, today, firstDelay = entry.followUpDays ?? FOLLOW_UP_DAYS) {
  if (!OPEN.has(entry.status)) return null;
  const last = parseDay(entry.followUps.at(-1) ?? entry.sentAt);
  const due = nextBusinessDay(addDays(last, entry.followUps.length ? FOLLOW_UP_DAYS : firstDelay));
  const late = daysBetween(due, today);
  if (entry.followUps.length >= MAX_FOLLOW_UPS) {
    return late >= 0
      ? { id: entry.id, action: "classer", due: frenchDate(due), late, message: `${entry.company} : deux relances sans réponse, classe la candidature en « Sans réponse ».` }
      : null;
  }
  const rank = entry.followUps.length === 0 ? "première relance" : "seconde et dernière relance";
  return {
    id: entry.id,
    action: "relancer",
    due: frenchDate(due),
    late,
    message: late >= 0
      ? `${entry.company} : ${rank} à envoyer (prévue le ${frenchDate(due)}).`
      : `${entry.company} : ${rank} prévue le ${frenchDate(due)}.`
  };
}

export function dueActions(tracking, today) {
  const actions = tracking.applications.map((entry) => nextAction(entry, today)).filter(Boolean);
  return { now: actions.filter((item) => item.late >= 0), later: actions.filter((item) => item.late < 0) };
}

export function trackingTable(tracking, today) {
  const rows = tracking.applications.map((entry) => {
    const action = nextAction(entry, today);
    return tableRow([
      entry.company,
      entry.role,
      "",
      entry.url,
      entry.source,
      frenchDate(parseDay(entry.sentAt)),
      entry.status,
      entry.contact,
      action?.action === "relancer" ? action.due : "",
      entry.documents.join(", "),
      entry.contract,
      entry.contacts
    ]);
  });
  return { columns: SHEET_COLUMNS, rows: rows.map((row) => row.values), tsv: [SHEET_COLUMNS.join("\t"), ...rows.map((row) => row.tsv)].join("\n") };
}

export function summary(tracking) {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const entry of tracking.applications) counts[entry.status] += 1;
  return { total: tracking.applications.length, ...counts };
}
