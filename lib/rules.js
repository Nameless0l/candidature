export const RULES_VERSION = "2026.12.05";
export const DOMAINS = ["web", "data", "embedded", "electronics", "telecom", "security", "robotics", "energy", "consulting", "general"];
export const DOMAIN_LABELS = {
  web: "Web et full stack",
  data: "Data et IA",
  embedded: "Embarqué et systèmes",
  electronics: "Électronique et FPGA",
  telecom: "Télécoms et réseaux",
  security: "Cybersécurité",
  robotics: "Automatique et robotique",
  energy: "Énergie et électrotechnique",
  consulting: "Conseil et gestion de projet",
  general: "Toutes candidatures"
};
export const LANGUAGES = ["fr", "en"];
export const TEMPLATES = ["classique", "epure", "moderne"];
export const DEFAULT_COLOR = "#23377B";
export const COLOR_SWATCHES = ["#23377B", "#002D72", "#00205B", "#006699", "#12604A", "#BB244F"];
export const MAX_BULLET_LENGTH = 230;
export const LINKEDIN_NOTE_MAX = 200;
export const LETTER_PARAGRAPHS = { min: 3, max: 5 };
export const LETTER_WORDS = { min: 150, max: 330 };
export const MESSAGE_FIELDS = ["emailSubject", "emailBody", "linkedinNote", "linkedinMessage", "followUp", "followUp2", "thankYou", "alumniNote", "alumniMessage"];
export const MESSAGE_LIMITS = {
  emailBody: { words: 120, label: "Mail" },
  linkedinNote: { chars: LINKEDIN_NOTE_MAX, label: "Note LinkedIn" },
  linkedinMessage: { chars: 600, label: "Message LinkedIn" },
  followUp: { words: 80, label: "Relance" },
  followUp2: { words: 60, label: "Seconde relance" },
  thankYou: { words: 80, label: "Remerciement" },
  alumniNote: { chars: LINKEDIN_NOTE_MAX, label: "Note à un ancien" },
  alumniMessage: { chars: 600, label: "Message à un ancien" }
};

export const BANNED_WORDS = [
  "passionné", "passionnée", "passionnés", "passionnées",
  "motivé", "motivée", "motivés", "motivées",
  "riche expérience"
];
export const PERSON_WORDS = ["dynamique", "dynamiques", "rigoureux", "rigoureuse", "rigoureuses"];

export const BANNED_PHRASES = [
  "exactement ce que vous recherchez", "correspond precisement", "resonne parfaitement",
  "libere de", "liberee de", "decharge de", "dechargee de", "une fois termine", "une fois terminee"
];

export const BANNED_OPENINGS = [
  "j'ai developpe", "j'ai concu", "j'ai realise", "actuellement en",
  "etudiant en", "etudiante en", "eleve-ingenieur", "eleve ingenieur", "eleve-ingenieure", "eleve ingenieure"
];

export const SOLE_AUTHORSHIP = ["j'ai developpe", "j'ai concu", "j'ai realise", "j'ai cree", "j'ai construit", "j'ai mis en place"];

export const LEXICON = {
  fr: {
    bannedWords: BANNED_WORDS,
    personWords: PERSON_WORDS,
    bannedPhrases: BANNED_PHRASES,
    bannedOpenings: BANNED_OPENINGS,
    soleAuthorship: SOLE_AUTHORSHIP,
    cliches: ["je me permets de", "n'hesitez pas", "dans l'attente de votre retour", "je reste a votre entiere disposition", "par la presente"],
    availability: /(?<!je suis )(?<![\p{L}\p{N}])disponible des(?![\p{L}\p{N}])/u,
    availabilityFix: "Écris « Je suis disponible dès ».",
    availabilityLabel: "Disponible dès",
    collectiveFix: "Projet collectif : écris « j'ai participé à ».",
    personNouns: [
      "profil", "profils", "personne", "personnes", "personnalite", "etudiant", "etudiante", "etudiants", "eleve", "eleves",
      "ingenieur", "ingenieure", "ingenieurs", "candidat", "candidate", "stagiaire", "alternant", "alternante", "apprenti", "apprentie",
      "developpeur", "developpeuse", "collaborateur", "collaboratrice", "collaborateurs", "equipe", "equipes", "entreprise", "entreprises",
      "societe", "esprit", "temperament", "caractere", "jeune", "homme", "femme", "start-up", "startup", "pme", "manager", "membre", "membres",
      "equipier", "technicien", "technicienne", "chercheur", "chercheuse"
    ],
    ambientNouns: ["environnement", "cadre", "ambiance", "structure", "secteur", "marche", "groupe", "nature"],
    selfVerbs: ["suis", "sommes", "etre", "etant", "reste", "rester", "restant", "serai", "serais", "considere", "decrirais", "sais"],
    stateVerbs: ["est", "sont", "ete", "sera", "seront", "etait"],
    subjects: ["je", "j", "il", "elle", "nous", "moi"],
    adverbs: ["tres", "plus", "aussi", "assez", "vraiment", "particulierement", "toujours", "naturellement", "extremement", "fort", "bien", "si", "a", "la", "fois"],
    links: ["et", "ou", "mais", ",", "a", "la", "fois"],
    softAdjectives: ["autonome", "autonomes", "adaptable", "ouvert", "ouverte", "applique", "appliquee", "fiable"],
    personAdjectives: [
      "curieux", "curieuse", "motive", "motivee", "serieux", "serieuse", "organise", "organisee", "creatif", "creative",
      "polyvalent", "polyvalente", "volontaire", "perseverant", "perseverante", "enthousiaste", "sociable", "ambitieux", "ambitieuse",
      "determine", "determinee", "proactif", "proactive", "implique", "impliquee", "investi", "investie", "passionne", "passionnee",
      "ponctuel", "ponctuelle", "consciencieux", "consciencieuse", "travailleur", "travailleuse",
      "souriant", "souriante", "methodique", "minutieux", "minutieuse", "tenace"
    ],
    nounMarkers: ["de", "du", "des", "d"],
    adjectiveFirst: false
  },
  en: {
    bannedWords: ["passionate", "motivated", "hard-working", "hardworking", "team player", "results-driven", "self-starter", "detail-oriented"],
    personWords: ["dynamic", "rigorous"],
    bannedPhrases: ["exactly what you are looking for", "perfect fit", "perfectly matches", "freed from", "once finished"],
    bannedOpenings: ["i developed", "i designed", "i built", "i created", "i am currently", "i'm currently", "currently a", "as a student", "my name is"],
    soleAuthorship: ["i developed", "i designed", "i built", "i created", "i implemented"],
    cliches: ["i hope this email finds you well", "do not hesitate", "don't hesitate", "i am writing to express my interest", "to whom it may concern"],
    availability: /(?<!i am )(?<!i'm )(?<![\p{L}\p{N}])available from(?![\p{L}\p{N}])/u,
    availabilityFix: "Write « I am available from ».",
    availabilityLabel: "Available from",
    collectiveFix: "Team project: write « I contributed to ».",
    personNouns: ["person", "people", "student", "students", "engineer", "engineers", "candidate", "individual", "team", "teams", "company", "profile", "personality", "developer", "intern", "member"],
    ambientNouns: ["environment", "atmosphere", "culture", "sector", "market"],
    selfVerbs: ["am", "m", "be", "being"],
    stateVerbs: ["is", "are", "was", "were"],
    subjects: ["i", "he", "she", "we"],
    adverbs: ["very", "highly", "really", "truly", "quite", "always", "extremely", "a", "an"],
    links: ["and", "or", "but", ","],
    softAdjectives: ["autonomous", "reliable", "organised", "organized", "adaptable"],
    personAdjectives: [
      "curious", "motivated", "serious", "creative", "versatile", "enthusiastic", "ambitious",
      "determined", "proactive", "committed", "driven", "passionate", "hard-working"
    ],
    nounMarkers: ["of"],
    adjectiveFirst: true
  }
};

export const CHECKS = {
  R1: "Tiret long, tiret moyen ou double tiret.",
  R2: "Mot interdit : « passionné », « motivé », « riche expérience », un terme que l'étudiant a interdit, ou « dynamique » et « rigoureux » quand ils qualifient une personne, une équipe ou une entreprise.",
  R3: "Formulation interdite : « exactement ce que vous recherchez », « libéré de », « une fois terminé ».",
  R4: "Phrase qui commence par une ouverture interdite.",
  R5: "« Disponible dès » sans « Je suis », dans un texte ou dans la disponibilité écrite pour une candidature.",
  R6: "Auteur unique revendiqué sur un projet d'équipe.",
  R7: "Chiffre absent du profil et de l'offre.",
  R8: "Technologie, compétence ou nom propre absent du profil.",
  R9: "Phrase écrite par l'étudiant absente de la lettre.",
  R10: "Entreprise non citée dans l'accroche du CV ou dans la lettre, avec l'orthographe de « analysis.company ».",
  R11: "Lettre hors gabarit : 3 à 5 paragraphes, 330 mots au plus.",
  R12: "Puce de plus de 230 caractères.",
  R13: "Contact sans source, adresse sans statut, lien LinkedIn invalide, adresse générique attachée à une personne.",
  R14: "Contenu vide : accroche, puces ou lettre.",
  R15: "Message trop long.",
  R16: "Usage des messages : objet sans nom ni référence, formule creuse.",
  R17: "Écart entre les conditions de l'offre et la disponibilité de l'étudiant (celle du profil, ou celle du brouillon quand il en porte une), ou disponibilité passée.",
  R18: "Offre fermée, date limite dépassée ou offre ancienne.",
  R19: "Champ inconnu ignoré dans le brouillon."
};

const WRITING_RULES = [
  "N'utilise que les informations fournies. N'invente aucune expérience, aucun chiffre, aucune technologie. Le vérificateur contrôle chaque chiffre, chaque technologie et chaque nom propre contre le profil et l'offre.",
  "Chaque puce suit le schéma action puis résultat concret : ce qui a été fait, et ce que ça a produit (un chiffre, un livrable, un utilisateur).",
  "Reprends le vocabulaire de l'offre quand il correspond à une vraie compétence du profil. Une technologie citée par l'offre mais absente du profil ne va ni dans les puces ni dans les compétences.",
  "Jamais de tiret long, de tiret moyen ni de double tiret. Utilise des virgules, des deux-points ou des parenthèses.",
  "Jamais les mots « passionné », « motivé », ni « riche expérience ». « Dynamique » et « rigoureux » ne qualifient jamais une personne, une équipe ou une entreprise : ils restent permis pour un terme technique (« allocation dynamique », « protocole de test rigoureux »). Montre, ne déclare pas.",
  "Jamais « exactement ce que vous recherchez », « correspond précisément », « résonne parfaitement », « libéré de », « déchargé de », « une fois terminé ».",
  "Ne commence jamais une phrase, une puce ou un paragraphe par « J'ai développé », « J'ai conçu », « J'ai réalisé », « Actuellement en », « Étudiant en », « Étudiante en », « Élève-ingénieur » ou « Élève-ingénieure ». Commence par une accroche technique liée à l'offre ; le statut d'étudiant se mentionne au milieu.",
  "Écris « Je suis disponible dès... », jamais « Disponible dès... ».",
  "Pour un projet collectif, écris « j'ai participé à » ou une formulation nominale, jamais une revendication d'auteur unique.",
  "Intègre les qualités humaines dans le récit des expériences (autonomie, travail en équipe, initiative), jamais sous forme de liste. Appuie-toi sur les champs « qualities » et « learned » du profil : ce sont les mots de l'étudiant.",
  "Écarte ce qui est hors sujet pour l'offre : un détail qui ne sert pas ce poste affaiblit les autres.",
  "Pas de jargon décoratif, pas de superlatifs, pas de phrase qui pourrait figurer sur le CV de n'importe qui.",
  "Les phrases écrites par l'étudiant (« ownWords ») sont reprises mot pour mot. Si tu corriges une faute, corrige-la aussi dans « ownWords »."
];

const LETTER_RULES = [
  "Raconte, n'énumère pas : chaque expérience citée est une histoire courte, avec le contexte, ce qui a été appris, et le lien avec le poste.",
  "Au moins un paragraphe montre que le métier de l'entreprise a été compris : son produit, son marché, ses contraintes, tels que l'offre ou une source lue les décrit.",
  "Les qualités humaines passent par le récit (« j'y ai appris à défendre mes idées sans m'y accrocher »), jamais par une liste.",
  "Les hackathons et projets associatifs servent à montrer un tempérament : livrer vite, travailler sous pression, convaincre une équipe.",
  "Le dernier paragraphe dit ce que la personne apporte comme personne, pas seulement comme profil technique, puis donne la disponibilité.",
  "Le ton est celui d'une conversation intelligente, pas d'un rapport technique.",
  "Pour parler de la fin d'un stage : « à l'issue de mon stage » ou « fort de mon stage ».",
  "Longueur : 3 à 5 paragraphes, 180 à 300 mots, entre une demi-page et une page. Aucun plan imposé : l'ordre suit ce que l'étudiant a de plus fort pour cette offre, et deux lettres de la même promo ne doivent pas se ressembler.",
  "La lettre reprend mot pour mot les phrases que l'étudiant a écrites pour cette candidature (« ownWords »)."
];

const MESSAGE_RULES = [
  "Objet du mail : « Candidature », l'intitulé du poste, la référence de l'offre si elle existe, puis Prénom NOM.",
  "Mail de 5 à 6 lignes quand la lettre est jointe, 120 mots au plus : le poste, une preuve concrète tirée du profil, la disponibilité, les pièces jointes. Pour une alternance, ajoute le type de contrat, le rythme, la date de début et la durée.",
  "Note LinkedIn : 200 caractères au plus, la limite d'un compte gratuit, sans pièce jointe. Un compte gratuit n'a que quelques notes personnalisées par mois : prévois aussi la demande sans note.",
  "Le message LinkedIn long (600 caractères au plus) ne part qu'après l'acceptation de la demande.",
  "Relance à J+10, J+14 pour un grand groupe, 80 mots au plus, avec un élément nouveau si possible. Une seconde et dernière relance dix jours plus tard, 60 mots au plus. Jamais de troisième.",
  "Adresse déduite d'un format : préfère toujours une adresse publiée, dis dès la première ligne comment l'adresse a été trouvée, et n'en fais jamais le seul canal.",
  "Pas de formule creuse : « je me permets de », « n'hésitez pas », « dans l'attente de votre retour ».",
  "Message à un ancien de l'école : demande un conseil ou quinze minutes d'échange, jamais un poste.",
  "Remerciement après un entretien : dans les 24 heures, 80 mots au plus, avec un point précis de l'échange."
];

const ENGLISH_RULES = [
  "Écris tout le document en anglais, avec une seule orthographe : britannique en Europe, américaine si l'entreprise est américaine. Ne pose pas la question à l'étudiant.",
  `Ne commence aucune phrase par : ${LEXICON.en.bannedOpenings.map((item) => `« ${item} »`).join(", ")}. Commence par le résultat ou par l'entreprise.`,
  "N'adapte pas mot à mot : « Diplôme d'ingénieur » devient « Master's degree in engineering (Diplôme d'ingénieur) », « alternance » devient « work-study programme » ou « apprenticeship ».",
  "Pas de photo, pas d'âge, pas de situation familiale.",
  "Jamais « passionate », « motivated », « hard-working », « team player ». « Dynamic » et « rigorous » ne qualifient jamais une personne.",
  "Écris « I am available from... », jamais « Available from... ». Pour un projet d'équipe : « I contributed to ».",
  "Traduis dans « cvDraft.translated » ce qui vient du profil : intitulés, périodes, diplômes, disponibilité, langues, distinctions."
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

export function messageRulesForPrompt() {
  return numbered("Règles propres aux mails et aux messages :", MESSAGE_RULES);
}

export function englishRulesForPrompt() {
  return numbered("Règles en plus pour une candidature en anglais :", ENGLISH_RULES);
}

export function checksForPrompt() {
  return ["Contrôles automatiques de « verifier » :", ...Object.entries(CHECKS).map(([id, text]) => `${id} : ${text}`)].join("\n");
}
