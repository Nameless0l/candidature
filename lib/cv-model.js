import { sanitizeText } from "./sanitize.js";
import { DEFAULT_COLOR, TEMPLATES } from "./rules.js";
import { normalizeText, downgrade, typography } from "./unicode.js";
import { longDate } from "./dates.js";
import { fold } from "./text.js";

export const LABELS = {
  fr: {
    education: "Formation",
    skills: "Compétences techniques",
    experience: "Expériences et projets",
    extras: "Distinctions et engagements",
    languages: "Langues",
    colon: " :",
    rhythm: "Rythme",
    team: (size) => (size ? `projet d'équipe de ${size} personnes` : "projet d'équipe"),
    subject: "Objet",
    attention: "À l'attention de",
    service: "Service Recrutement",
    greeting: "Madame, Monsieur,",
    closing: "Je reste à votre disposition pour un entretien afin d'échanger sur ma candidature.",
    formula: (civility) => `Je vous prie d'agréer, ${civility || "Madame, Monsieur"}, l'expression de mes salutations distinguées.`,
    cvTitle: "CV",
    letterTitle: "Lettre de motivation",
    lang: "fr-FR"
  },
  en: {
    education: "Education",
    skills: "Technical skills",
    experience: "Experience and projects",
    extras: "Awards and activities",
    languages: "Languages",
    colon: ":",
    rhythm: "Schedule",
    team: (size) => (size ? `team project, ${size} people` : "team project"),
    subject: "Subject",
    attention: "For the attention of",
    service: "Recruitment Team",
    greeting: "Dear Hiring Manager,",
    closing: "I would welcome the opportunity to discuss my application in an interview.",
    formula: () => "Yours sincerely,",
    cvTitle: "CV",
    letterTitle: "Cover letter",
    lang: "en-GB"
  }
};

const ALTERNANCE = /alternan|apprenti|professionnalisation/;

export function pickTemplate({ profile, application, override = "" }) {
  for (const candidate of [override, application?.template, profile?.preferences?.template]) {
    if (TEMPLATES.includes(candidate)) return candidate;
  }
  let hash = 0;
  for (const char of fold(profile?.identity?.fullName ?? "")) hash = (hash * 31 + char.codePointAt(0)) % 9973;
  return TEMPLATES[hash % TEMPLATES.length];
}

function cleaner({ refused, changes, language }) {
  return (value) => {
    const normalized = normalizeText(sanitizeText(value ?? ""));
    changes.push(...normalized.changes);
    let text = normalized.text;
    if (refused.length) {
      const lowered = downgrade(text, refused);
      changes.push(...lowered.changes);
      text = lowered.text;
    }
    return typography(text, language).trim();
  };
}

const languageOf = (application) => (application?.language === "en" ? "en" : "fr");
const withoutFinalDot = (value) => String(value ?? "").trim().replace(/\.$/, "");

function linkLabel(link) {
  return link.label || link.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

function availabilityLines(profile, application, translated, labels) {
  if (translated.availability) return { availability: translated.availability, rhythm: "" };
  const own = application?.availability?.display;
  const availability = own ? { ...profile.availability, display: own } : profile.availability ?? {};
  const line = withoutFinalDot(availability.display);
  const rhythm = availability.rhythm ?? "";
  const shown = line && rhythm && ALTERNANCE.test(fold(availability.contract)) && !fold(line).includes(fold(rhythm));
  return { availability: line, rhythm: shown ? `${labels.rhythm}${labels.colon} ${rhythm}` : "" };
}

export function buildCvModel({ profile, application, refused = [], template = "" }) {
  const language = languageOf(application);
  const labels = LABELS[language];
  const changes = [];
  const clean = cleaner({ refused, changes, language });
  const draft = application.cvDraft ?? {};
  const translated = language === "en" ? draft.translated ?? {} : {};
  const extras = translated.extras?.length ? translated.extras : [...profile.awards, ...profile.engagements];
  const limit = application.extrasLimit ?? extras.length;
  const skills = draft.skills?.length ? draft.skills : profile.skills;
  const languages = translated.languages?.length
    ? translated.languages
    : profile.languages.map((item) => (item.level ? `${item.name} (${item.level})` : item.name));
  const fullName = clean(profile.identity.fullName);
  const headline = clean(draft.headline || profile.identity.headline);
  const company = clean(application.company || application.analysis?.company);
  const when = availabilityLines(profile, application, translated, labels);
  const model = {
    language,
    template: pickTemplate({ profile, application, override: template }),
    labels: { education: labels.education, skills: labels.skills, experience: labels.experience, extras: labels.extras, languages: labels.languages, colon: labels.colon },
    fullName,
    headline,
    availability: clean(when.availability),
    rhythm: clean(when.rhythm),
    city: clean(profile.identity.city),
    phone: clean(profile.identity.phone),
    email: clean(profile.identity.email),
    links: profile.identity.links.map((link) => ({ url: link.url, label: clean(linkLabel(link)) })),
    hook: clean(draft.hook),
    education: profile.education.map((item) => {
      const other = translated.education?.[item.id] ?? {};
      return {
        school: clean(other.school || item.school),
        degree: clean(other.degree || item.degree),
        period: clean(other.period || item.period),
        details: clean(other.details || item.details)
      };
    }),
    skills: skills.map((group) => ({ category: clean(group.category), items: group.items.map(clean) })),
    languages: languages.map(clean),
    experiences: (application.selection ?? [])
      .map((id) => profile.experiences.find((item) => item.id === id))
      .filter(Boolean)
      .map((item) => {
        const other = translated.experiences?.[item.id] ?? {};
        const place = other.context
          ? [other.context]
          : [item.organization, item.location, item.team.collective ? labels.team(item.team.size) : ""];
        return {
          id: item.id,
          title: clean(other.title || item.title),
          context: clean(place.filter(Boolean).join(", ")),
          period: clean(other.period || item.period),
          tech: clean(item.tech.slice(0, 5).join(", ")),
          bullets: (draft.bullets?.[item.id] ?? []).map(clean).filter(Boolean)
        };
      }),
    extras: extras.slice(0, limit).map((item) => ({ title: clean(item.title), period: clean(item.period), details: clean(item.details) })),
    color: application.color || DEFAULT_COLOR,
    meta: {
      title: [labels.cvTitle, fullName, headline].filter(Boolean).join(", "),
      author: fullName,
      subject: [headline, company].filter(Boolean).join(", "),
      lang: labels.lang
    }
  };
  return { ...model, changes };
}

export function frenchLongDate(date) {
  return longDate(date, "fr");
}

function recipientBlock(recipient, labels, language) {
  if (!recipient.name) return { lines: [labels.service], greeting: labels.greeting, formula: labels.formula("") };
  const civility = language === "fr" ? recipient.civility : "";
  const named = [civility, recipient.name].filter(Boolean).join(" ");
  const elided = language === "fr" && /^[aeiouyhàâäéèêëîïôöùûüœ]/i.test(named);
  const attention = elided ? `${labels.attention.slice(0, -2)}d'${named}` : `${labels.attention} ${named}`;
  return {
    lines: [attention, recipient.title].filter(Boolean),
    greeting: language === "fr" ? (civility ? `${civility},` : labels.greeting) : `Dear ${recipient.name},`,
    formula: labels.formula(civility)
  };
}

export function buildLetterModel({ profile, application, date = new Date(), dateText = "", refused = [] }) {
  const language = languageOf(application);
  const labels = LABELS[language];
  const changes = [];
  const clean = cleaner({ refused, changes, language });
  const letter = application.letterDraft ?? {};
  const translated = language === "en" ? application.cvDraft?.translated ?? {} : {};
  const education = profile.education[0];
  const place = clean(profile.identity.city.split(",")[0]);
  const day = dateText || longDate(date, language);
  const status = translated.status
    || profile.identity.headline
    || (education ? [education.degree, education.school].filter(Boolean).map(withoutFinalDot).join(", ") : "");
  const addressee = letter.recipient ?? {};
  const recipient = recipientBlock({ civility: addressee.civility ?? "", name: clean(addressee.name), title: clean(addressee.title) }, labels, language);
  const fullName = clean(profile.identity.fullName);
  const company = clean(application.company || application.analysis?.company);
  const subject = clean(letter.subject);
  const model = {
    language,
    labels: { subject: labels.subject, colon: labels.colon },
    fullName,
    status: clean(status),
    city: clean(profile.identity.city),
    phone: clean(profile.identity.phone),
    email: clean(profile.identity.email),
    dateLine: place ? (language === "fr" ? `${place}, le ${day}` : `${place}, ${day}`) : (language === "fr" ? `Le ${day}` : day),
    company,
    recipient: recipient.lines,
    subject,
    greeting: recipient.greeting,
    paragraphs: (letter.paragraphs ?? []).map(clean).filter(Boolean),
    closing: clean(letter.closing || labels.closing),
    formula: recipient.formula,
    color: application.color || DEFAULT_COLOR,
    meta: {
      title: [labels.letterTitle, fullName, company].filter(Boolean).join(", "),
      author: fullName,
      subject,
      lang: labels.lang
    }
  };
  return { ...model, changes };
}
