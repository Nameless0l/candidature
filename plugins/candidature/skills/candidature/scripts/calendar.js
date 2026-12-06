import { currentMonth, monthLabel } from "./dates.js";

const SEASONS = [
  {
    months: [12, 1, 2],
    phase: "Saison basse de l'alternance",
    stagePhase: "Pleine saison des stages",
    alternance: [
      "Peu d'offres : près des trois quarts des entreprises ne lancent leur campagne d'alternance qu'à partir de mai.",
      "C'est le moment des candidatures spontanées et du réseau : anciens de l'école, forums, entreprises partenaires.",
      "Mets ton profil à jour maintenant, pour répondre vite au printemps."
    ],
    stage: ["Pleine saison des stages de printemps et d'été : les offres se publient depuis octobre."]
  },
  {
    months: [3, 4],
    phase: "Montée en charge",
    stagePhase: "Fin de la saison des stages d'été",
    alternance: [
      "Les grands groupes ouvrent leurs campagnes d'alternance, la plupart des étudiants ont déjà commencé à chercher.",
      "Veille deux fois par semaine, et candidatures spontanées ciblées sur les entreprises qui t'intéressent."
    ],
    stage: ["Derniers stages d'été : réponds vite, les postes se ferment."]
  },
  {
    months: [5, 6],
    phase: "Pic de l'alternance",
    stagePhase: "Peu de stages",
    alternance: [
      "Sommet des offres d'alternance : veille quotidienne, réponse dans les deux jours.",
      "Plus de la moitié des entreprises ont choisi leur alternant à la mi-juin : n'attends pas l'offre parfaite."
    ],
    stage: ["Peu de stages : les offres visent surtout l'automne."]
  },
  {
    months: [7, 8],
    phase: "Fin de campagne",
    stagePhase: "Saison creuse des stages",
    alternance: [
      "Beaucoup de postes sont pourvus, mais des désistements libèrent des places : relance et reste joignable.",
      "Vérifie le statut de chaque offre avant de candidater : les offres fermées restent en ligne."
    ],
    stage: ["Saison creuse."]
  },
  {
    months: [9, 10],
    phase: "Seconde vague",
    stagePhase: "Début de la saison des stages",
    alternance: [
      "Seconde vague d'offres d'alternance en septembre, pour des démarrages tardifs.",
      "Demande à ton école la date limite de signature d'un contrat."
    ],
    stage: ["Les stages de printemps commencent à se publier dès octobre."]
  },
  {
    months: [11],
    phase: "Saison des stages",
    stagePhase: "Saison des stages",
    alternance: ["Peu d'alternances : prépare la rentrée suivante par le réseau et les candidatures spontanées."],
    stage: ["Les stages de printemps et d'été se publient : c'est le bon moment pour candidater."]
  }
];

export function seasonAdvice(date) {
  const month = currentMonth(date);
  const season = SEASONS.find((item) => item.months.includes(month.month));
  return {
    month: monthLabel(month),
    phase: season.phase,
    stagePhase: season.stagePhase,
    alternance: season.alternance,
    stage: season.stage,
    note: "Repères tirés d'études de 2025 et 2026 (APEC, La bonne alternance) : des tendances, pas des règles."
  };
}
