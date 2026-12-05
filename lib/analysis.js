import { DOMAINS, DEFAULT_COLOR } from "./rules.js";
import { fold } from "./text.js";
import { profileSkillSet } from "./profile.js";

export const MAX_SELECTION = 4;

const text = (value) => (typeof value === "string" ? value.trim() : "");
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);

export function selectionBounds(profile) {
  return { min: Math.min(3, profile.experiences.length), max: MAX_SELECTION };
}

export function isSelectionValid(ids, profile) {
  const { min, max } = selectionBounds(profile);
  const known = new Set(profile.experiences.map((item) => item.id));
  return ids.length >= min && ids.length <= max && new Set(ids).size === ids.length && ids.every((id) => known.has(id));
}

export function splitSkills(groups, profile) {
  const skillSet = profileSkillSet(profile);
  const unknown = [];
  const skills = (Array.isArray(groups) ? groups : [])
    .map((group) => ({
      category: text(group?.category),
      items: textList(group?.items).filter((item) => {
        const known = skillSet.has(fold(item));
        if (!known) unknown.push(item);
        return known;
      })
    }))
    .filter((group) => group.category && group.items.length);
  return { skills, unknown };
}

export function sanitizeAnalysis(raw, profile) {
  const source = raw && typeof raw === "object" ? raw : {};
  const known = new Set(profile.experiences.map((item) => item.id));
  const seen = new Set();
  const selection = [];
  for (const item of Array.isArray(source.selection) ? source.selection : []) {
    const id = text(item?.id);
    if (!known.has(id) || seen.has(id) || selection.length >= MAX_SELECTION) continue;
    seen.add(id);
    selection.push({ id, reason: text(item.reason), keywords: textList(item.keywords) });
  }
  const color = text(source.color);
  return {
    company: text(source.company),
    role: text(source.role),
    contract: text(source.contract),
    domain: DOMAINS.includes(source.domain) ? source.domain : "general",
    keywords: textList(source.keywords),
    requirements: textList(source.requirements),
    selection,
    skills: splitSkills(source.skills, profile).skills,
    headline: text(source.headline),
    color: /^#[0-9a-f]{6}$/i.test(color) ? color.toUpperCase() : DEFAULT_COLOR
  };
}
