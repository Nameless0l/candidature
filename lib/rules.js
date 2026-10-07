export const RULES_VERSION = "2026.09.29";
export const DOMAINS = ["web", "data", "embedded", "consulting", "general"];
export const DOMAIN_LABELS = {
  web: "Web et full stack",
  data: "Data et IA",
  embedded: "Embarqué et systèmes",
  consulting: "Conseil et gestion de projet",
  general: "Toutes candidatures"
};
export const DEFAULT_COLOR = "#23377B";
export const COLOR_SWATCHES = ["#23377B", "#002D72", "#00205B", "#006699", "#12604A", "#BB244F"];
export const MAX_BULLET_LENGTH = 230;
export const LINKEDIN_NOTE_MAX = 300;
export const MESSAGE_FIELDS = ["emailSubject", "emailBody", "linkedinNote", "linkedinMessage", "followUp"];

export const BANNED_WORDS = [
  "passionné", "passionnée", "passionnés", "passionnées",
  "motivé", "motivée", "motivés", "motivées",
  "dynamique", "dynamiques",
  "rigoureux", "rigoureuse", "rigoureuses",
  "riche expérience"
];

export const BANNED_PHRASES = [
  "exactement ce que vous recherchez", "correspond precisement", "resonne parfaitement",
  "libere de", "liberee de", "decharge de", "dechargee de", "une fois termine", "une fois terminee"
];

export const BANNED_OPENINGS = [
  "j'ai developpe", "j'ai concu", "j'ai realise", "actuellement en",
  "etudiant en", "etudiante en", "eleve-ingenieur", "eleve ingenieur"
];

export const SOLE_AUTHORSHIP = ["j'ai developpe", "j'ai concu", "j'ai realise", "j'ai cree", "j'ai construit", "j'ai mis en place"];

const WRITING_RULES = [
  "N'utilise que les informations fournies. N'invente aucune expérience, aucun chiffre, aucune technologie.",
  "Chaque puce suit le schéma action puis résultat concret : ce qui a été fait, et ce que ça a produit (un chiffre, un livrable, un utilisateur).",
  "Reprends le vocabulaire de l'offre quand il correspond à une vraie compétence du profil.",
  "Jamais de tiret long ni de tiret moyen. Utilise des virgules, des deux-points ou des parenthèses.",
  "Jamais les mots « passionné », « motivé », « dynamique », « rigoureux », ni « riche expérience ». Montre, ne déclare pas.",
  "Jamais « exactement ce que vous recherchez », « correspond précisément », « résonne parfaitement », « libéré de », « déchargé de », « une fois terminé ».",
  "Ne commence jamais une phrase, une puce ou un paragraphe par « J'ai développé », « J'ai conçu », « J'ai réalisé », « Actuellement en », « Étudiant en » ou « Élève-ingénieur ». Commence par une accroche technique liée à l'offre ; le statut d'étudiant se mentionne au milieu.",
  "Écris « Je suis disponible dès... », jamais « Disponible dès... ».",
  "Pour un projet collectif, écris « j'ai participé à » ou une formulation nominale, jamais une revendication d'auteur unique.",
  "Intègre les qualités humaines dans le récit des expériences (autonomie, travail en équipe, initiative), jamais sous forme de liste.",
  "Écarte ce qui est hors sujet pour l'offre : un détail qui ne sert pas ce poste affaiblit les autres.",
  "Pas de jargon décoratif, pas de superlatifs, pas de phrase qui pourrait figurer sur le CV de n'importe qui."
];

const LETTER_RULES = [
  "Raconte, n'énumère pas : chaque expérience citée est une histoire courte, avec le contexte, ce qui a été appris, et le lien avec le poste.",
  "Au moins un paragraphe montre que le métier de l'entreprise a été compris : son produit, son marché, ses contraintes, tels que l'offre les décrit.",
  "Les qualités humaines passent par le récit (« j'y ai appris à défendre mes idées sans m'y accrocher »), jamais par une liste.",
  "Les hackathons et projets associatifs servent à montrer un tempérament : livrer vite, travailler sous pression, convaincre une équipe.",
  "Le dernier paragraphe dit ce que la personne apporte comme personne, pas seulement comme profil technique.",
  "Le ton est celui d'une conversation intelligente, pas d'un rapport technique.",
  "Pour parler de la fin d'un stage : « à l'issue de mon stage » ou « fort de mon stage »."
];

function numbered(title, rules) {
  return [title, ...rules.map((rule, index) => `${index + 1}. ${rule}`)].join("\n");
}

export function rulesForPrompt() {
  return numbered("Règles de rédaction, tirées de candidatures réellement refusées :", WRITING_RULES);
}

export function letterRulesForPrompt() {
  return numbered("Règles propres à la lettre de motivation :", LETTER_RULES);
}
