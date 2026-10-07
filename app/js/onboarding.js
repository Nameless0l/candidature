import { normalizeProfile, normalizeExperience, assignIds } from "./profile.js";
import { extractProfilePrompt, mergeAnswersPrompt, shrinkUntilFits, guardedCall, CV_CHAR_LIMIT } from "./prompts.js";

export const MAX_QUESTIONS = 8;
export const MIN_CV_CHARS = 80;

function withoutIds(profile) {
  return {
    ...profile,
    education: profile.education.map((item) => ({ ...item, id: "" })),
    experiences: profile.experiences.map((item) => ({ ...item, id: "" }))
  };
}

function keptExperienceIndexes(raw) {
  const list = Array.isArray(raw?.profile?.experiences) ? raw.profile.experiences : [];
  return list.flatMap((item, index) => (item && typeof item === "object" && normalizeExperience(item).title ? [index] : []));
}

export async function runExtraction({ cvText, call, now = new Date().toISOString() }) {
  const source = String(cvText ?? "");
  const { prompt, cut } = shrinkUntilFits((text) => extractProfilePrompt(text), source.slice(0, CV_CHAR_LIMIT));
  const raw = await guardedCall(call, prompt);
  const profile = assignIds(withoutIds(normalizeProfile(raw?.profile, now)));
  const indexToId = new Map(keptExperienceIndexes(raw).map((rawIndex, position) => [rawIndex, profile.experiences[position]?.id]));
  const questions = (Array.isArray(raw?.questions) ? raw.questions : [])
    .map((item) => ({
      experienceId: indexToId.get(item?.experienceIndex) ?? null,
      question: typeof item?.question === "string" ? item.question.trim() : ""
    }))
    .filter((item) => item.experienceId && item.question)
    .slice(0, MAX_QUESTIONS);
  const notices = cut || source.length > CV_CHAR_LIMIT ? ["Ton CV était très long : seul son début a été lu."] : [];
  return { profile, questions, notices };
}

export async function runMerge({ profile, answers, call }) {
  const answered = answers.filter((item) => item.answer.trim());
  if (!answered.length) return { profile, changed: false };
  const ids = [...new Set(answered.map((item) => item.experienceId))];
  const experiences = profile.experiences.filter((item) => ids.includes(item.id));
  const raw = await guardedCall(call, mergeAnswersPrompt({ experiences, answers: answered }));
  const updates = new Map(
    (Array.isArray(raw?.experiences) ? raw.experiences : [])
      .map(normalizeExperience)
      .filter((item) => ids.includes(item.id) && item.title)
      .map((item) => [item.id, item])
  );
  return {
    profile: { ...profile, experiences: profile.experiences.map((item) => updates.get(item.id) ?? item) },
    changed: updates.size > 0
  };
}
