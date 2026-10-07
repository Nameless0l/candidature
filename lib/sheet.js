import { documentNames } from "./filenames.js";

export const SHEET_COLUMNS = [
  "Entreprise", "Intitulé du Poste", "Priorité (1-3)", "Lien de l'offre", "Source", "Date Candidature",
  "Statut", "Contact RH", "Date Relance", "Docs envoyés", "Stage", "Contacts RH directs"
];
export const FOLLOW_UP_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (value) => String(value).padStart(2, "0");
const cell = (value) => String(value ?? "").replace(/[\t\r\n]+/g, " ").trim();

export function frenchDate(date) {
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

function contactLine(contact) {
  const email = contact.email && contact.emailStatus === "deduced" ? `${contact.email} (à vérifier)` : contact.email;
  return [contact.name, contact.title, contact.linkedin, email].filter(Boolean).join(", ");
}

function row(values) {
  const cells = values.map(cell);
  return { columns: SHEET_COLUMNS, values: cells, tsv: cells.join("\t") };
}

export function sheetRow({ profile, application, date }) {
  const names = documentNames(profile, application);
  return row([
    application.company,
    application.role,
    "",
    application.offer.url,
    application.offer.source,
    frenchDate(date),
    "Envoyée",
    application.contacts[0]?.name ?? "",
    frenchDate(new Date(date.getTime() + FOLLOW_UP_DAYS * DAY_MS)),
    `${names.cv}.pdf, ${names.letter}.pdf`,
    application.offer.contract,
    application.contacts.map(contactLine).join(" ; ")
  ]);
}

export function headerRow() {
  return row(SHEET_COLUMNS);
}
