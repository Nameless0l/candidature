import { fold, containsTerm } from "./text.js";
import { compareConditions } from "./offer.js";

const ALTERNANCE = /alternan|apprenti|professionnalisation/;
const SEPARATORS = /[^\p{L}\p{N}+#.]+/u;
const TECHNICAL = /\p{Lu}.*\p{Lu}|^\p{Lu}$|\d|[+#]/u;
const SMALL_WORDS = new Set([
  "et", "ou", "de", "des", "du", "la", "le", "les", "en", "sur", "un", "une", "d", "l", "a", "au", "aux", "avec", "pour", "plus",
  "and", "or", "of", "the", "in", "with", "for", "on"
]);

function experienceText(item) {
  return fold([item.title, item.context, item.team.role, item.learned, ...item.tech, ...item.achievements].join("\n"));
}

function formalText(profile) {
  return fold([
    profile.availability.level,
    profile.availability.contract,
    ...profile.education.flatMap((item) => [item.school, item.degree, item.details]),
    ...profile.languages.flatMap((item) => [item.name, item.level])
  ].join("\n"));
}

function parts(keyword) {
  return fold(keyword).split(SEPARATORS).filter((part) => part && !SMALL_WORDS.has(part));
}

function covers(text, keyword) {
  if (containsTerm(text, fold(keyword))) return true;
  const words = parts(keyword);
  return words.length > 1 && words.every((word) => containsTerm(text, word));
}

function namesTechnology(text, keyword) {
  return String(keyword).split(SEPARATORS).some((part) => TECHNICAL.test(part) && containsTerm(text, fold(part)));
}

function relates(text, phrase) {
  return parts(phrase).some((word) => (word.length >= 5 || /[\d+#]/.test(word)) && containsTerm(text, word));
}

function proofs(profile, keyword) {
  const experiences = profile.experiences.filter((item) => covers(experienceText(item), keyword)).map((item) => item.title);
  const listed = profile.skills.some((group) => group.items.some((skill) => fold(skill) === fold(keyword)));
  return { keyword, experiences, listed };
}

function story(item, application) {
  const missing = [
    ...(item.context ? [] : ["le contexte : l'équipe, les utilisateurs, l'enjeu"]),
    ...(item.team.collective && !item.team.role ? ["ton rôle exact dans l'équipe"] : []),
    ...(item.learned ? [] : ["ce que tu en as retenu"])
  ];
  const lines = application.cvDraft.bullets[item.id]?.length ? application.cvDraft.bullets[item.id] : item.achievements;
  const results = lines.filter((line) => /\d/.test(line));
  return {
    title: item.title,
    where: [item.organization, item.period].filter(Boolean).join(", "),
    situation: item.context,
    role: item.team.collective ? item.team.role : "",
    actions: lines.filter((line) => !results.includes(line)),
    results,
    learned: item.learned,
    missing
  };
}

export function interviewKit({ profile, application, today = new Date() }) {
  const company = application.company;
  const role = application.role;
  const alternance = ALTERNANCE.test(fold(`${application.offer.contract} ${profile.availability.contract}`));
  const seen = new Set();
  const formal = formalText(profile);
  const everything = [formal, ...profile.experiences.map(experienceText), fold(profile.skills.flatMap((group) => group.items).join("\n"))].join("\n");
  const distinct = (list) => list.filter((item) => !seen.has(fold(item)) && seen.add(fold(item))).filter((item) => !covers(formal, item));
  const keywords = distinct(application.analysis.keywords);
  const requirements = distinct(application.analysis.requirements);
  const checked = keywords.map((keyword) => proofs(profile, keyword));
  const proven = checked.filter((item) => item.experiences.length);
  const unproven = checked.filter((item) => !item.experiences.length);
  const known = (item) => item.listed || covers(everything, item.keyword) || namesTechnology(everything, item.keyword);
  const thin = unproven.filter(known).map((item) => item.keyword);
  const gaps = unproven.filter((item) => !known(item)).map((item) => item.keyword);
  const unverified = requirements.filter((item) => !covers(everything, item) && !relates(everything, item) && !namesTechnology(everything, item));
  const stories = application.selection
    .map((id) => profile.experiences.find((item) => item.id === id))
    .filter(Boolean)
    .slice(0, 3)
    .map((item) => story(item, application));
  const questions = [
    "Présentez-vous en deux minutes.",
    company ? `Pourquoi ${company} ?` : "Pourquoi cette entreprise ?",
    role ? `Qu'avez-vous compris du poste « ${role} » ?` : "Qu'avez-vous compris du poste ?",
    ...proven.slice(0, 4).map((item) => `Racontez un cas concret où vous avez utilisé ${item.keyword}. (Appui : ${item.experiences.join(", ")})`),
    ...profile.experiences.filter((item) => item.team.collective && application.selection.includes(item.id)).map((item) => `Sur « ${item.title} », quel était votre rôle exact dans l'équipe ?`),
    "Parlez-moi d'une difficulté technique et de la façon dont vous l'avez résolue.",
    "Un désaccord dans une équipe : comment l'avez-vous géré ?",
    ...(alternance ? ["Quel est votre rythme d'alternance, et comment l'école s'organise-t-elle ?", "Que voulez-vous faire après le diplôme ?"] : ["Quelles sont vos dates et la durée de votre stage ?"])
  ];
  const toAsk = [
    "À quoi ressemble une semaine type dans l'équipe ?",
    "Sur quel sujet travaillerais-je pendant les premiers mois ?",
    "Qui m'encadrerait, et à quel rythme fait-on le point ?",
    ...(alternance ? ["Comment l'équipe s'organise-t-elle pendant mes semaines d'école ?"] : []),
    "Quelles sont les prochaines étapes du recrutement, et sous quel délai ?"
  ];
  const practical = compareConditions({ profile, application, today })
    .filter((row) => row.verdict !== "ok" && row.verdict !== "confirmé")
    .map((row) => row.message);
  return {
    company,
    role,
    proven,
    thin,
    gaps,
    unverified,
    stories,
    questions,
    toAsk,
    practical,
    reminders: [
      "Relis l'offre et le CV que tu as envoyé : le recruteur aura ce CV sous les yeux.",
      "Une histoire se raconte en quatre temps : le contexte, ce que tu devais faire, ce que tu as fait, le résultat chiffré.",
      ...(gaps.length ? [`Demandé par l'offre et absent de ton profil : ${gaps.join(", ")}. Prépare une réponse honnête : ce que tu connais de proche, et comment tu comptes l'apprendre.`] : []),
      ...(alternance ? ["La rémunération d'un contrat en alternance suit un minimum légal selon l'âge et l'année : vérifie le montant sur le portail officiel de l'alternance avant l'entretien."] : []),
      "Envoie un mot de remerciement dans les 24 heures, avec un point précis de l'échange."
    ]
  };
}
