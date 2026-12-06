import { fold, compact } from "./text.js";
import { extractNumbers } from "./numbers.js";
import { parseMonth, parseDuration, monthLabel, monthsBetween, currentMonth, parseDay, daysBetween, frenchDate } from "./dates.js";
import { availabilityStart, staleAvailability } from "./profile.js";

export const STALE_OFFER_DAYS = 90;
const START_HINT = /(?:debut|demarrage|commence|a partir d[eu']|a compter d[eu']|des|rentree|prise de poste|date de debut|start(?:ing)?(?: date)?)\D{0,40}?((?:\d{1,2}\/)?\d{1,2}\/\d{4}|(?:\d{1,2}(?:er)?\s+)?[\p{L}]{3,9}\.?\s+\d{4})/u;

const CONTRACTS = [
  ["alternance", /alternan|apprenti|professionnalisation|work-study/],
  ["stage", /\bstages?\b|stagiaire|\bintern(?:ship)?s?\b/],
  ["cdi", /\bcdi\b|permanent/],
  ["cdd", /\bcdd\b|fixed-term/],
  ["vie", /\bv\.?i\.?e\b/],
  ["these", /these|cifre|phd|doctora/]
];

export function contractKind(value) {
  const folded = fold(value);
  return CONTRACTS.find(([, pattern]) => pattern.test(folded))?.[0] ?? "";
}

export function detectStart(offerText) {
  const match = START_HINT.exec(fold(offerText));
  return match ? parseMonth(match[1]) : null;
}

function level(value) {
  const match = /bac\s*\+\s*(\d)/.exec(fold(value));
  return match ? Number(match[1]) : null;
}

function row(key, label, offer, profile, verdict, message = "") {
  return { key, label, offer: offer || "", profile: profile || "", verdict, message };
}

export function compareConditions({ profile, application, today = new Date() }) {
  const rows = [];
  const conditions = application.offer?.conditions ?? {};
  const base = profile.availability;
  const override = application.availability ?? {};
  const own = Boolean(override.display);
  const availability = own ? { ...base, display: override.display, start: override.start } : base;
  const mine = own ? "cette candidature dit" : "ton profil dit";
  const now = currentMonth(today);
  const profileStart = availabilityStart({ availability });
  const stale = staleAvailability({ availability }, today);
  const declared = parseMonth(conditions.start);
  const offerStart = declared ?? detectStart(application.offerText);

  if (stale && own) rows.push(row("availability", "Disponibilité de cette candidature", "", stale, "écart", `La disponibilité écrite pour cette candidature (${stale}) est passée : corrige-la avant d'envoyer.`));
  else if (stale) rows.push(row("availability", "Disponibilité du profil", "", stale, "écart", `Ta disponibilité (${stale}) est passée : mets ton profil à jour avant d'envoyer.`));

  if (offerStart && profileStart) {
    const gap = monthsBetween(profileStart, offerStart);
    const labels = [monthLabel(offerStart), monthLabel(profileStart)];
    if (Math.abs(gap) <= 1) rows.push(row("start", "Date de début", labels[0], labels[1], "ok"));
    else rows.push(row("start", "Date de début", labels[0], labels[1], "écart", `L'offre commence en ${labels[0]}, ${mine} ${labels[1]}.`));
  } else if (offerStart) {
    rows.push(row("start", "Date de début", monthLabel(offerStart), "", "à confirmer", own ? "La disponibilité de cette candidature ne donne pas de mois de début lisible." : "Ton profil ne donne pas de date de début."));
  } else if (application.kind !== "spontaneous") {
    rows.push(row("start", "Date de début", "", profileStart ? monthLabel(profileStart) : "", "à confirmer", "L'offre ne donne pas de date de début lisible : vérifie-la."));
  }
  if (offerStart && !declared) rows[rows.length - 1].message += " Date lue dans le texte de l'offre : écris-la dans offer.conditions.start.";
  if (offerStart && monthsBetween(offerStart, now) > 1) {
    rows.push(row("startPast", "Début de l'offre", monthLabel(offerStart), "", "écart", `Le début annoncé (${monthLabel(offerStart)}) est déjà passé : l'offre est sans doute close.`));
  }

  const offerDuration = conditions.durationMonths ? { min: conditions.durationMin ?? conditions.durationMonths, max: conditions.durationMonths } : null;
  const profileDuration = (own ? parseDuration(override.display) : null) ?? parseDuration(base.durationMonths) ?? parseDuration(base.display);
  if (offerDuration) {
    const offerText = offerDuration.min === offerDuration.max ? `${offerDuration.max} mois` : `${offerDuration.min} à ${offerDuration.max} mois`;
    const profileText = profileDuration ? (profileDuration.min === profileDuration.max ? `${profileDuration.max} mois` : `${profileDuration.min} à ${profileDuration.max} mois`) : "";
    if (!profileDuration) rows.push(row("duration", "Durée", offerText, "", "à confirmer", "Ton profil ne donne pas de durée."));
    else if (profileDuration.min <= offerDuration.max && offerDuration.min <= profileDuration.max) rows.push(row("duration", "Durée", offerText, profileText, "ok"));
    else rows.push(row("duration", "Durée", offerText, profileText, "écart", `L'offre dure ${offerText}, ${own && parseDuration(override.display) ? mine : "ton profil dit"} ${profileText}.`));
  }

  const offerContract = conditions.contract || application.offer?.contract || application.analysis?.contract || "";
  const kinds = [contractKind(offerContract), contractKind(availability.contract)];
  if (kinds[0] && kinds[1]) {
    rows.push(kinds[0] === kinds[1]
      ? row("contract", "Contrat", offerContract, availability.contract, "ok")
      : row("contract", "Contrat", offerContract, availability.contract, "écart", `L'offre est un contrat « ${offerContract} », ton profil cherche « ${availability.contract} ».`));
  } else if (kinds[0]) {
    rows.push(row("contract", "Contrat", offerContract, availability.contract, "à confirmer", availability.contract
      ? `L'offre est un contrat « ${offerContract} », ton profil dit « ${availability.contract} » : confirme que c'est ce que tu cherches.`
      : `L'offre est un contrat « ${offerContract} » : ton profil ne dit pas quel contrat tu cherches.`));
  }

  const levels = [level(conditions.level), level(availability.level)];
  if (conditions.level) {
    if (levels[0] && levels[1] && levels[0] === levels[1]) rows.push(row("level", "Niveau", conditions.level, availability.level, "ok"));
    else rows.push(row("level", "Niveau", conditions.level, availability.level, "à confirmer", `L'offre demande « ${conditions.level} » : vérifie que ton année d'étude correspond.`));
  }
  if (conditions.rhythm) {
    const figures = [conditions.rhythm, availability.rhythm].map((value) => extractNumbers(value).join("/"));
    const same = availability.rhythm && (compact(conditions.rhythm) === compact(availability.rhythm) || (figures[0] && figures[0] === figures[1]));
    rows.push(same
      ? row("rhythm", "Rythme", conditions.rhythm, availability.rhythm, "ok")
      : row("rhythm", "Rythme", conditions.rhythm, availability.rhythm, "à confirmer",
        availability.rhythm ? `L'offre souhaite « ${conditions.rhythm} », ton école impose « ${availability.rhythm} ».` : `L'offre souhaite « ${conditions.rhythm} » et ton profil ne donne pas ton rythme.`));
  }
  if (conditions.location) {
    const here = fold(`${profile.identity.city} ${availability.mobility}`);
    const near = fold(conditions.location).split(/[^\p{L}]+/u).some((word) => word.length > 3 && here.includes(word));
    rows.push(near
      ? row("location", "Lieu", conditions.location, profile.identity.city, "ok")
      : row("location", "Lieu", conditions.location, [profile.identity.city, availability.mobility].filter(Boolean).join(", "), "à confirmer", `Le poste est à ${conditions.location} : vérifie que tu peux t'y rendre.`));
  }
  if (conditions.nationality) {
    rows.push(row("nationality", "Nationalité ou droit au travail", conditions.nationality, profile.identity.workRight, "à confirmer", `L'offre exige : « ${conditions.nationality} ». Vérifie que tu remplis cette condition.`));
  }
  if (conditions.clearance) {
    rows.push(row("clearance", "Habilitation", conditions.clearance, profile.identity.workRight, "à confirmer", `L'offre exige : « ${conditions.clearance} ». Vérifie que tu peux l'obtenir.`));
  }

  const deadline = parseDay(conditions.deadline);
  if (deadline && daysBetween(deadline, today) > 0) {
    rows.push(row("deadline", "Date limite", frenchDate(deadline), "", "écart", `La date limite de candidature (${frenchDate(deadline)}) est dépassée.`));
  }
  if (application.offer?.status === "closed") {
    rows.push(row("status", "Statut de l'offre", "fermée", "", "écart", "L'offre est fermée : ne la traite pas comme une offre ouverte."));
  }
  const published = parseDay(application.offer?.publishedAt);
  if (published) {
    const age = daysBetween(published, today);
    if (age > STALE_OFFER_DAYS) rows.push(row("age", "Ancienneté", `${age} jours`, "", "à confirmer", `Offre publiée il y a ${age} jours : vérifie sur sa page qu'elle est encore ouverte.`));
  }
  const checked = new Set(conditions.checked ?? []);
  return rows.map((item) => (item.verdict === "à confirmer" && checked.has(item.key) ? { ...item, verdict: "confirmé", message: "Confirmé par l'étudiant." } : item));
}

const BLOCKING = new Set(["start", "startPast", "deadline", "status"]);

export function conditionViolations({ profile, application, today = new Date() }) {
  const confirmed = application.offer?.conditions?.confirmed === true;
  return compareConditions({ profile, application, today })
    .filter((item) => item.verdict !== "ok" && item.verdict !== "confirmé")
    .map((item) => {
      const closed = item.key === "status" || item.key === "deadline" || item.key === "age";
      const blocking = item.verdict === "écart" && BLOCKING.has(item.key) && !(confirmed && item.key !== "status");
      const hint = blocking && item.key !== "status" ? " Montre cet écart à l'étudiant ; s'il confirme, mets offer.conditions.confirmed à true." : "";
      return {
        rule: closed ? "R18" : "R17",
        level: blocking ? "error" : "warning",
        field: `conditions.${item.key}`,
        excerpt: item.offer || item.profile,
        message: `${item.message}${hint}`
      };
    });
}

export function conditionReport({ profile, application, today = new Date() }) {
  const rows = compareConditions({ profile, application, today });
  const blocking = conditionViolations({ profile, application, today })
    .filter((item) => item.level === "error")
    .map((item) => item.field.replace("conditions.", ""));
  return {
    ok: blocking.length === 0,
    confirmed: application.offer?.conditions?.confirmed === true,
    blocking,
    open: rows.filter((item) => item.verdict === "à confirmer").map((item) => item.key),
    rows
  };
}
