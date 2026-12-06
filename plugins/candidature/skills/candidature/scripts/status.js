import { selectionBounds } from "./analysis.js";
import { checkAll } from "./checker.js";
import { LETTER_PARAGRAPHS } from "./rules.js";

export function draftStatus({ profile, application, today = new Date() }) {
  const spontaneous = application.kind === "spontaneous";
  const found = checkAll({ profile, application, today });
  const errors = found.filter((item) => item.level === "error").length;
  const warnings = found.length - errors;
  const bounds = selectionBounds(profile);
  const bullets = application.selection.every((id) => application.cvDraft.bullets[id]?.length);
  const conditions = application.offer.conditions;
  const steps = [
    spontaneous
      ? { key: "cible", label: "Entreprise ciblée, avec des faits sourcés", done: Boolean(application.company && application.target.facts.length), next: "Renseigne l'entreprise visée et au moins un fait vérifié avec sa source." }
      : { key: "offre", label: "Offre collée et analysée", done: Boolean(application.offerText && application.company && application.role), next: "Colle le texte de l'offre, puis remplis l'analyse (entreprise, poste, mots-clés)." },
    ...(spontaneous ? [] : [{ key: "conditions", label: "Conditions de l'offre relevées", done: Boolean(conditions.start || conditions.confirmed), next: "Relève la date de début, la durée, le rythme et le lieu de l'offre, puis lance « conditions »." }]),
    { key: "selection", label: "Expériences choisies", done: application.selection.length >= bounds.min, next: `Choisis ${bounds.min} à ${bounds.max} expériences du profil.` },
    { key: "phrases", label: "Phrases de l'étudiant", done: application.ownWords.length > 0 || Boolean(application.motivation), next: "Demande une ou deux phrases à l'étudiant : pourquoi cette entreprise, ce qu'il retient d'une expérience." },
    { key: "cv", label: "CV rédigé", done: Boolean(application.cvDraft.hook) && application.selection.length > 0 && bullets, next: "Rédige l'accroche et les puces de chaque expérience choisie." },
    { key: "lettre", label: "Lettre rédigée", done: application.letterDraft.paragraphs.length >= LETTER_PARAGRAPHS.min, next: "Rédige la lettre : 3 à 5 paragraphes, 180 à 300 mots." },
    { key: "verification", label: "Vérification sans erreur", done: errors === 0 && Boolean(application.cvDraft.hook), next: `Lance « verifier » et corrige les ${errors} erreur(s).` },
    { key: "documents", label: "PDF générés", done: Boolean(application.state.generatedAt), next: "Lance « generer » pour produire le CV et la lettre." },
    { key: "contacts", label: "Contacts et messages", done: Boolean(application.messages.emailBody || application.messages.linkedinNote), next: "Cherche un contact avec sa source, puis rédige le mail et la note LinkedIn." },
    { key: "envoi", label: "Candidature envoyée et suivie", done: Boolean(application.state.sentAt), next: "Quand l'étudiant a envoyé, ajoute la candidature au suivi." }
  ];
  const pending = steps.find((step) => !step.done);
  return {
    company: application.company,
    role: application.role,
    kind: application.kind,
    language: application.language,
    errors,
    warnings,
    steps: steps.map(({ key, label, done }) => ({ key, label, done })),
    next: pending ? pending.next : "Tout est fait : pense aux relances avec « suivi »."
  };
}
