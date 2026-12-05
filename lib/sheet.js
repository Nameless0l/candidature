import { documentNames } from "./filenames.js";
import { frenchDate, addDays, nextBusinessDay } from "./dates.js";

export { frenchDate };

export const SHEET_COLUMNS = [
  "Entreprise", "Intitulé du Poste", "Priorité (1-3)", "Lien de l'offre", "Source", "Date Candidature",
  "Statut", "Contact RH", "Date Relance", "Docs envoyés", "Contrat", "Contacts RH directs"
];
export const FOLLOW_UP_DAYS = 10;
export const LARGE_GROUP_FOLLOW_UP_DAYS = 14;

const cell = (value) => String(value ?? "").replace(/[\t\r\n]+/g, " ").trim();

export function followUpDate(date, days = FOLLOW_UP_DAYS) {
  return nextBusinessDay(addDays(date, days));
}

export function contactLine(contact) {
  const email = contact.email && contact.emailStatus === "deduced" ? `${contact.email} (à vérifier)` : contact.email;
  return [contact.name, contact.title, contact.linkedin, email].filter(Boolean).join(", ");
}

export function tableRow(values) {
  const cells = values.map(cell);
  return { columns: SHEET_COLUMNS, values: cells, tsv: cells.join("\t") };
}

export function sheetRow({ profile, application, date, followUpDays = FOLLOW_UP_DAYS }) {
  const names = documentNames(profile, application);
  return tableRow([
    application.company,
    application.role,
    "",
    application.offer.url,
    application.offer.source || (application.kind === "spontaneous" ? "Candidature spontanée" : ""),
    frenchDate(date),
    "Envoyée",
    application.contacts[0]?.name ?? "",
    frenchDate(followUpDate(date, followUpDays)),
    `${names.cv}.pdf, ${names.letter}.pdf`,
    application.offer.contract,
    application.contacts.map(contactLine).join(" ; ")
  ]);
}

export function headerRow() {
  return tableRow(SHEET_COLUMNS);
}
