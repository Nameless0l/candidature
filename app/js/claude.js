import { guardedCall } from "./prompts.js";

export const ERROR_COPY = {
  not_granted: "Tu n'as pas autorisé cette page à utiliser ton compte Claude. Recharge la page pour qu'elle te le redemande.",
  sampling_disabled: "Claude n'est pas disponible pour ton compte.",
  not_declared: "Cette version de la page ne peut pas appeler Claude.",
  capability_disabled: "Cette vue ne permet pas d'appeler Claude.",
  capability_removed: "Ton application Claude est trop ancienne pour cette page. Mets-la à jour.",
  rate_limited: "Quota Claude atteint pour le moment. Ton travail est sauvegardé : reprends plus tard à cette étape.",
  session_expired: "Ta session claude.ai a expiré. Reconnecte-toi, puis recharge la page.",
  invalid_json: "La réponse de Claude n'était pas au bon format. Réessaie.",
  refused: "Claude a refusé cette demande. Vérifie le texte collé.",
  empty_completion: "Claude n'a rien répondu. Réessaie.",
  prompt_too_large: "Le texte est trop long pour une seule demande. Raccourcis-le.",
  cancelled: "Demande arrêtée.",
  upstream_error: "Erreur passagère du service. Réessaie dans un moment."
};

export const PERMANENT_CODES = ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"];

export function errorMessage(code) {
  return ERROR_COPY[code] ?? ERROR_COPY.upstream_error;
}

export function isPermanent(code) {
  return PERMANENT_CODES.includes(code);
}

export async function connectClaude(host = globalThis.claude) {
  if (!host || typeof host.use !== "function") return { sample: null, downloads: null };
  const [sample, downloads] = await Promise.all([
    host.use("sample").catch(() => null),
    host.use("downloads").catch(() => null)
  ]);
  return { sample, downloads };
}

export function makeCaller(sample) {
  return ({ signal, fresh = false } = {}) => (prompt) => {
    const options = { modelTier: "default" };
    if (signal) options.signal = signal;
    if (fresh) options.cache = false;
    return guardedCall((text) => sample.json(text, options), prompt);
  };
}
