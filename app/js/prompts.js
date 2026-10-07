import { rulesForPrompt, letterRulesForPrompt, DEFAULT_COLOR } from "./rules.js";

export const PROMPT_BYTE_LIMIT = 65536;
export const PROMPT_TARGET_BYTES = 60000;
export const OFFER_CHAR_LIMIT = 12000;
export const CV_CHAR_LIMIT = 40000;

export function utf8Bytes(text) {
  return new TextEncoder().encode(text).length;
}

export function assertPromptSize(prompt) {
  if (utf8Bytes(prompt) > PROMPT_BYTE_LIMIT) {
    throw { code: "prompt_too_large", message: "prompt exceeds 64 KiB" };
  }
}

export async function guardedCall(call, prompt) {
  assertPromptSize(prompt);
  return call(prompt);
}

export function shrinkUntilFits(build, text, limit = PROMPT_TARGET_BYTES) {
  let current = String(text ?? "");
  let prompt = build(current);
  let cut = false;
  while (utf8Bytes(prompt) > limit && current.length > 500) {
    current = current.slice(0, Math.floor(current.length * 0.75));
    prompt = build(current);
    cut = true;
  }
  return { prompt, cut };
}

const json = (value) => JSON.stringify(value, null, 2);
const quoted = (text) => `"""\n${text}\n"""`;

const EXTRACT_EXAMPLE = {
  profile: {
    identity: { fullName: "Prénom NOM", email: "", phone: "", city: "Ville, Pays", links: [{ kind: "linkedin", url: "https://www.linkedin.com/in/exemple", label: "linkedin.com/in/exemple" }] },
    availability: { contract: "alternance", display: "Je suis disponible dès septembre 2026 pour 12 mois" },
    education: [{ school: "Nom de l'école", degree: "Diplôme et spécialité", period: "2024 à 2027", details: "" }],
    experiences: [{
      kind: "work",
      title: "Stage développeur",
      organization: "Entreprise",
      location: "Ville",
      period: "juin 2025 à août 2025",
      team: { collective: false, size: null, role: "" },
      domain: "embarqué",
      tech: ["C", "STM32"],
      context: "",
      achievements: ["Action menée, puis résultat obtenu"]
    }],
    skills: [{ category: "Langages", items: ["C", "Python"] }],
    languages: [{ name: "Anglais", level: "C1" }],
    awards: [{ title: "", period: "", details: "" }],
    engagements: [{ title: "", period: "", details: "" }]
  },
  questions: [{ experienceIndex: 0, question: "Quel résultat concret ce stage a-t-il produit ?" }]
};

const ANALYSIS_EXAMPLE = {
  company: "Nom de l'entreprise",
  role: "Intitulé du poste",
  contract: "alternance",
  domain: "embedded",
  keywords: ["C++", "STM32"],
  requirements: ["Maîtrise du C"],
  selection: [{ id: "exp-1", reason: "Stage en C sur microcontrôleur, au cœur du poste", keywords: ["C", "STM32"] }],
  skills: [{ category: "Langages", items: ["C", "C++"] }],
  headline: "Alternance Ingénieur Développement Embarqué C++",
  color: DEFAULT_COLOR
};

const CV_EXAMPLE = { hook: "Accroche de deux ou trois phrases.", bullets: { "exp-1": ["Première puce.", "Deuxième puce."] } };
const LETTER_EXAMPLE = { subject: "Candidature en alternance : intitulé du poste", paragraphs: ["Paragraphe 1.", "Paragraphe 2.", "Paragraphe 3.", "Paragraphe 4."] };

export function extractProfilePrompt(cvText) {
  return [
    "#task:extract",
    "Tu reçois le texte brut d'un CV. Transforme-le en profil structuré.",
    "",
    "Règles :",
    `- N'invente rien. Une information absente du CV reste vide ("" ou []).`,
    "- Garde les formulations de la personne ; corrige seulement les fautes évidentes.",
    "- Une expérience est un poste, un stage, une alternance, un projet, une recherche ou un engagement associatif avec des réalisations.",
    `- "kind" vaut "work" (poste, stage, alternance, freelance), "project" (projet d'école ou personnel), "research" (recherche) ou "associative".`,
    `- "team.collective" vaut true seulement si le CV indique un travail en équipe (équipe, groupe, binôme, « nous »).`,
    `- "period" reprend les dates telles qu'écrites, avec « à » entre deux dates, sans tiret long.`,
    `- "availability.display" commence par « Je suis disponible dès » si le CV mentionne une disponibilité, sinon "".`,
    "- Chaque réalisation est une phrase courte : l'action, puis le résultat.",
    "",
    "Ensuite, pose au plus 8 questions pour compléter le profil, dans cet ordre de priorité :",
    "1. les réalisations sans chiffre ni résultat concret ;",
    "2. les projets d'équipe où le rôle personnel n'est pas clair ;",
    "3. les expériences sans contexte (taille d'équipe, utilisateurs, enjeu).",
    `Chaque question porte sur une seule expérience, désignée par son index dans "experiences" (0 pour la première), et se répond en une phrase.`,
    "",
    "Réponds uniquement avec un objet JSON de cette forme (les valeurs de l'exemple sont fictives) :",
    json(EXTRACT_EXAMPLE),
    "",
    "CV :",
    quoted(cvText)
  ].join("\n");
}

export function mergeAnswersPrompt({ experiences, answers }) {
  return [
    "#task:merge",
    "Voici des expériences tirées d'un profil, et les réponses de la personne à des questions sur ces expériences. Intègre les réponses dans les expériences.",
    "",
    "Règles :",
    "- N'ajoute que ce que disent les réponses. N'invente aucun chiffre.",
    "- Une réponse qui apporte un résultat devient une nouvelle réalisation, ou complète la réalisation concernée.",
    `- Une réponse sur le travail en équipe met à jour "team" (collective, size, role).`,
    "- Une réponse vide ou « je ne sais pas » ne change rien.",
    `- Garde exactement les mêmes "id" et la même forme d'objet.`,
    "",
    `Réponds uniquement avec un objet JSON de cette forme : {"experiences": [les expériences mises à jour]}`,
    "",
    "Expériences :",
    json(experiences),
    "",
    "Questions et réponses :",
    ...answers.map((item) => `- [${item.experienceId}] ${item.question} Réponse : ${item.answer}`)
  ].join("\n");
}

function experienceSummary(experience) {
  return {
    id: experience.id,
    kind: experience.kind,
    title: experience.title,
    organization: experience.organization,
    period: experience.period,
    domain: experience.domain,
    tech: experience.tech,
    collective: experience.team.collective,
    firstAchievement: (experience.achievements[0] ?? "").slice(0, 160)
  };
}

function selectedExperiences(profile, application) {
  return application.selection
    .map((id) => profile.experiences.find((item) => item.id === id))
    .filter(Boolean)
    .map((item) => ({ ...item, collective: item.team.collective ? "projet collectif" : "travail personnel" }));
}

export function analyzeOfferPrompt({ profile, offerText }) {
  return [
    "#task:analyze",
    "Tu aides une personne à cibler sa candidature. Analyse l'offre, puis choisis dans son profil les 3 ou 4 expériences les plus utiles pour ce poste.",
    "",
    "Méthode :",
    "1. Relève dans l'offre 5 à 8 mots-clés dominants (langages, outils, domaine métier, type de système) et ses exigences explicites.",
    "2. Classe les expériences selon les mots-clés qu'elles couvrent. Garde les 3 ou 4 meilleures, de la plus pertinente à la moins pertinente, dont au moins une expérience professionnelle si le poste est en entreprise.",
    "3. Pour chaque expérience retenue, donne la raison du choix en une phrase et les mots-clés couverts.",
    "4. Propose au plus 4 catégories de compétences à afficher, en ne reprenant que des compétences présentes dans le profil, les plus utiles d'abord.",
    `5. "domain" vaut "web", "data", "embedded", "consulting" ou "general".`,
    `6. "headline" est le titre du CV : le type de contrat et l'intitulé visé, en quelques mots. Contrat recherché : ${profile.availability.contract || "non précisé"}.`,
    `7. "color" est la couleur principale de l'identité visuelle de l'entreprise si tu la connais avec certitude, en version foncée lisible à l'impression (#RRGGBB) ; sinon "${DEFAULT_COLOR}".`,
    `8. "company" est le nom de l'entreprise tel qu'écrit dans l'offre, ou "" si l'offre ne le donne pas.`,
    "",
    "Réponds uniquement avec un objet JSON de cette forme (les valeurs de l'exemple sont fictives) :",
    json(ANALYSIS_EXAMPLE),
    "",
    "Expériences du profil :",
    json(profile.experiences.map(experienceSummary)),
    "",
    "Compétences du profil :",
    json(profile.skills),
    "",
    "Offre :",
    quoted(String(offerText ?? "").slice(0, OFFER_CHAR_LIMIT))
  ].join("\n");
}

export function writeCvPrompt({ profile, application, lessonsText }) {
  const { company, role, keywords, requirements } = application.analysis;
  const hookLine = company
    ? `- "hook" : l'accroche, 2 ou 3 phrases, qui cite ${company}, relie le parcours aux exigences de l'offre et montre une ou deux qualités humaines prouvées par les expériences.`
    : `- "hook" : l'accroche, 2 ou 3 phrases, qui relie le parcours aux exigences de l'offre et montre une ou deux qualités humaines prouvées par les expériences.`;
  return [
    "#task:cv",
    "Tu écris le contenu d'un CV d'une page ciblé sur une offre. La mise en page, les titres, les dates et les entreprises sont gérés ailleurs : tu écris seulement l'accroche et les puces.",
    "",
    rulesForPrompt(),
    "",
    ...(lessonsText ? [lessonsText, ""] : []),
    "Ce que tu dois produire :",
    hookLine,
    `- "bullets" : pour chaque expérience ci-dessous, sous son "id", 2 à 4 puces de 230 caractères au plus, schéma action puis résultat, avec le vocabulaire de l'offre quand il est vrai.`,
    "- Tout chiffre écrit doit figurer dans le profil ou dans l'offre.",
    `- Pour une expérience marquée "projet collectif", jamais « j'ai développé », « j'ai conçu », « j'ai réalisé », « j'ai créé », « j'ai construit » ni « j'ai mis en place ».`,
    `- Interdits propres à la personne : ${profile.banned.length ? profile.banned.join(" ; ") : "aucun"}.`,
    "",
    "Réponds uniquement avec un objet JSON de cette forme :",
    json(CV_EXAMPLE),
    "",
    "Offre analysée :",
    json({ company, role, keywords, requirements }),
    "",
    `Disponibilité : ${profile.availability.display || "non précisée"}`,
    "",
    "Expériences retenues, dans l'ordre :",
    json(selectedExperiences(profile, application))
  ].join("\n");
}

export function writeLetterPrompt({ profile, application, lessonsText }) {
  const company = application.analysis.company || "l'entreprise";
  const motivation = application.motivation?.trim();
  return [
    "#task:letter",
    "Tu écris le corps d'une lettre de motivation en français pour l'offre ci-dessous.",
    "",
    rulesForPrompt(),
    "",
    letterRulesForPrompt(),
    "",
    ...(lessonsText ? [lessonsText, ""] : []),
    "Ce que tu dois produire :",
    `- "subject" : l'objet de la lettre, par exemple « Candidature en alternance : » suivi de l'intitulé du poste.`,
    `- "paragraphs" : exactement 4 paragraphes.`,
    `  1. Une accroche technique liée au métier de ${company}.`,
    "  2. Une expérience racontée, et ce qu'elle apporte à ce poste.",
    "  3. Une deuxième expérience, avec la qualité humaine qu'elle montre.",
    `  4. Ce qui attire la personne chez ${company}, en partant de sa phrase de motivation, puis sa disponibilité avec « Je suis disponible dès ».`,
    "- N'écris ni « Madame, Monsieur », ni formule de politesse finale, ni signature : ils sont ajoutés ensuite.",
    "- N'affirme rien sur l'entreprise qui ne soit pas dans l'offre ou dans la phrase de motivation.",
    "",
    "Réponds uniquement avec un objet JSON de cette forme :",
    json(LETTER_EXAMPLE),
    "",
    `Phrase de motivation de la personne : ${motivation ? `« ${motivation} »` : "non fournie ; reste sur ce que dit l'offre."}`,
    "",
    `Disponibilité : ${profile.availability.display || "non précisée"}`,
    "",
    "Expériences retenues :",
    json(selectedExperiences(profile, application)),
    "",
    "Offre :",
    quoted(String(application.offerText ?? "").slice(0, OFFER_CHAR_LIMIT))
  ].join("\n");
}

export function repairPrompt({ kind, fields, violations, company, experiences = [] }) {
  const needsBullets = Object.keys(fields).some((path) => /^bullets\.[^.]+$/.test(path));
  return [
    "#task:repair",
    `Certains passages d'${kind === "letter" ? "une lettre de motivation" : "un CV"} enfreignent des règles. Réécris uniquement ces passages, en gardant leur sens et à peu près leur longueur.`,
    "",
    "Règles enfreintes :",
    ...violations.map((item) => `- [${item.field}] ${item.message}${item.excerpt ? ` (« ${item.excerpt} »)` : ""}`),
    "",
    "Rappels :",
    "- Aucun tiret long.",
    "- Ni « passionné », ni « motivé », ni « dynamique », ni « rigoureux ».",
    "- Aucun début par « J'ai développé », « J'ai conçu », « J'ai réalisé », « Actuellement en » ou « Étudiant en ».",
    "- « Je suis disponible dès », jamais « Disponible dès ».",
    "- Supprime tout chiffre signalé comme absent du profil et de l'offre.",
    "- Projet collectif : « j'ai participé à » ou une formulation nominale.",
    ...(company ? [`- Cite ${company} là où c'est demandé.`] : []),
    "",
    "Passages à réécrire (clé, puis texte actuel) :",
    json(fields),
    ...(needsBullets
      ? ["", `Pour une clé "bullets.<id>" sans numéro, la valeur attendue est une liste de 2 à 3 puces tirées de cette expérience :`, json(experiences)]
      : []),
    "",
    `Réponds uniquement avec un objet JSON de cette forme : {"fields": {"<clé>": "texte corrigé"}}`
  ].join("\n");
}
