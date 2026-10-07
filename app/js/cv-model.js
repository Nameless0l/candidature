import { sanitizeText } from "./sanitize.js";
import { DEFAULT_COLOR } from "./rules.js";

const clean = (value) => sanitizeText(value ?? "").trim();

function linkLabel(link) {
  return clean(link.label || link.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""));
}

function contextLine(experience) {
  const parts = [experience.organization, experience.location].filter(Boolean);
  if (experience.team.collective) {
    parts.push(experience.team.size ? `projet d'équipe de ${experience.team.size} personnes` : "projet d'équipe");
  }
  return clean(parts.join(", "));
}

export function buildCvModel({ profile, application }) {
  const draft = application.cvDraft ?? { headline: "", hook: "", bullets: {}, skills: [] };
  const extras = [...profile.awards, ...profile.engagements];
  const limit = application.extrasLimit ?? extras.length;
  const skills = draft.skills?.length ? draft.skills : profile.skills;
  return {
    fullName: clean(profile.identity.fullName),
    headline: clean(draft.headline),
    availability: clean(profile.availability.display),
    city: clean(profile.identity.city),
    phone: clean(profile.identity.phone),
    email: clean(profile.identity.email),
    links: profile.identity.links.map((link) => ({ url: link.url, label: linkLabel(link) })),
    hook: clean(draft.hook),
    education: profile.education.map((item) => ({ school: clean(item.school), degree: clean(item.degree), period: clean(item.period), details: clean(item.details) })),
    skills: skills.map((group) => ({ category: clean(group.category), items: group.items.map(clean) })),
    languages: profile.languages.map((item) => clean(item.level ? `${item.name} (${item.level})` : item.name)),
    experiences: application.selection
      .map((id) => profile.experiences.find((item) => item.id === id))
      .filter(Boolean)
      .map((item) => ({
        id: item.id,
        title: clean(item.title),
        context: contextLine(item),
        period: clean(item.period),
        tech: clean(item.tech.slice(0, 4).join(", ")),
        bullets: (draft.bullets?.[item.id] ?? []).map(clean).filter(Boolean)
      })),
    extras: extras.slice(0, limit).map((item) => ({ title: clean(item.title), period: clean(item.period), details: clean(item.details) })),
    color: application.color || DEFAULT_COLOR
  };
}

export function frenchLongDate(date) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function buildLetterModel({ profile, application, dateText }) {
  const letter = application.letterDraft ?? { subject: "", paragraphs: [] };
  const education = profile.education[0];
  const place = clean(profile.identity.city.split(",")[0]);
  return {
    fullName: clean(profile.identity.fullName),
    status: education ? clean([education.degree, education.school].filter(Boolean).join(", ")) : "",
    city: clean(profile.identity.city),
    phone: clean(profile.identity.phone),
    email: clean(profile.identity.email),
    dateLine: place ? `${place}, le ${dateText}` : `Le ${dateText}`,
    company: clean(application.company || application.analysis?.company),
    subject: clean(letter.subject),
    paragraphs: letter.paragraphs.map(clean).filter(Boolean),
    color: application.color || DEFAULT_COLOR
  };
}
