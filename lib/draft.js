import { sanitizeAnalysis } from "./analysis.js";
import { MESSAGE_FIELDS } from "./rules.js";

const COLOR = /^#[0-9a-f]{6}$/i;
const text = (value) => (typeof value === "string" ? value.trim() : "");
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const object = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});

function contact(raw) {
  const source = object(raw);
  return {
    name: text(source.name),
    title: text(source.title),
    linkedin: text(source.linkedin),
    email: text(source.email),
    emailStatus: source.emailStatus === "deduced" ? "deduced" : "found",
    source: text(source.source)
  };
}

export function normalizeDraft(raw, profile) {
  const source = object(raw);
  const analysis = sanitizeAnalysis(source.analysis, profile);
  const known = new Set(profile.experiences.map((item) => item.id));
  const wanted = Array.isArray(source.selection) ? source.selection.map(text) : analysis.selection.map((item) => item.id);
  const selection = [...new Set(wanted)].filter((id) => known.has(id));
  const cv = object(source.cvDraft);
  const letter = object(source.letterDraft);
  const offer = object(source.offer);
  const messages = object(source.messages);
  const color = text(source.color);
  return {
    offerText: text(source.offerText),
    offer: { url: text(offer.url), source: text(offer.source), publishedAt: text(offer.publishedAt), contract: text(offer.contract) || analysis.contract },
    company: analysis.company,
    role: analysis.role,
    analysis,
    selection,
    cvDraft: {
      headline: text(cv.headline) || analysis.headline,
      hook: text(cv.hook),
      bullets: Object.fromEntries(selection.map((id) => [id, textList(object(cv.bullets)[id])])),
      skills: Array.isArray(cv.skills) ? sanitizeAnalysis({ skills: cv.skills }, profile).skills : analysis.skills
    },
    letterDraft: { subject: text(letter.subject), paragraphs: textList(letter.paragraphs) },
    motivation: text(source.motivation),
    color: COLOR.test(color) ? color.toUpperCase() : analysis.color,
    extrasLimit: Number.isInteger(source.extrasLimit) && source.extrasLimit >= 0 ? source.extrasLimit : null,
    contacts: (Array.isArray(source.contacts) ? source.contacts : []).map(contact).filter((item) => item.name || item.email),
    messages: Object.fromEntries(MESSAGE_FIELDS.map((key) => [key, text(messages[key])]))
  };
}
