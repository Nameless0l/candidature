import { fold, lower, containsTerm, startsWithTerm, sentences, wordCount, squeeze } from "./text.js";
import { LEXICON, MAX_BULLET_LENGTH, MESSAGE_FIELDS, MESSAGE_LIMITS, LETTER_PARAGRAPHS, LETTER_WORDS } from "./rules.js";
import { extractNumbers, numberSet, numberWords } from "./numbers.js";
import { techTerms } from "./terms.js";
import { profileCorpusText } from "./profile.js";
import { conditionViolations } from "./offer.js";
import { selectionBounds } from "./analysis.js";

const DASH = /[\u2013\u2014]/;
const DOUBLE_HYPHEN = /-{2,}/;
const SPACED_HYPHEN = /\S[^\S\n]+-[^\S\n]+\S/;
const WORD = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*|[.!?:;,]/gu;
const BOUNDARY = /^[.!?:;]$/;
const OPENING_NOISE = /^[\s«"“'(\-•*]+/;
const URL = /^https?:\/\/\S+$/i;
const ASKED_TIME = /(?<![\p{L}\p{N}])[\p{L}\p{N}-]+\s+(?:minutes?|min|mn)(?![\p{L}])/giu;
const GENERIC_MAILBOX = /^(?:recrutement|recruitment|recruiting|rh|hr|drh|jobs?|emploi|careers?|carrieres?|candidatures?|contact|info|stages?|alternance|talents?|campus)(?:[._-][a-z0-9]+)*@/;
const TEAM_NAME = /equipe|service|recrutement|ressources humaines|(?<![a-z])rh(?![a-z])|team|talent|campus|contact/;

const SENTENCE = { opening: true, proper: true, unknown: "error", borrowed: "", numbers: "error" };
const KINDS = {
  hook: { ...SENTENCE, borrowed: "keywords" },
  headline: { ...SENTENCE, opening: false, proper: false },
  bullet: { ...SENTENCE, borrowed: "error" },
  subject: { ...SENTENCE, opening: false, proper: false, unknown: "warning" },
  paragraph: { ...SENTENCE, unknown: "warning" },
  message: { ...SENTENCE, unknown: "warning", numbers: "warning", asks: true },
  messageSubject: { ...SENTENCE, opening: false, proper: false, unknown: "warning", numbers: "warning", asks: true }
};

function violation(rule, level, field, excerpt, message) {
  return { rule, level, field, excerpt: String(excerpt ?? "").slice(0, 120), message };
}

function personUse(folded, word, lexicon) {
  const tokens = folded.match(WORD) ?? [];
  let verdict = "";
  tokens.forEach((token, index) => {
    if (token !== word || verdict === "person") return;
    const at = (offset) => tokens[index + offset] ?? "";
    const stop = (value) => value === "" || BOUNDARY.test(value);
    if (!lexicon.adjectiveFirst && lexicon.nounMarkers.includes(at(1))) return;
    const adjective = (value) => lexicon.personAdjectives.includes(value) || lexicon.softAdjectives.includes(value) || lexicon.personWords.includes(value);
    let cursor = index - 1;
    while (cursor >= 0 && (lexicon.links.includes(tokens[cursor]) || adjective(tokens[cursor]))) cursor -= 1;
    const initial = cursor < 0 || BOUNDARY.test(tokens[cursor]);
    if (initial && !lexicon.adjectiveFirst) {
      verdict = "person";
      return;
    }
    let head = index - 1;
    while (head >= 0 && (lexicon.adverbs.includes(tokens[head]) || lexicon.links.includes(tokens[head]) || adjective(tokens[head]))) head -= 1;
    const previous = tokens[head] ?? "";
    const subjectNear = tokens.slice(Math.max(0, head - 5), head).some((value) => lexicon.subjects.includes(value) || lexicon.personNouns.includes(value));
    let next = index + 1;
    const skipped = (value) => lexicon.adverbs.includes(value) || (lexicon.adjectiveFirst && (lexicon.links.includes(value) || adjective(value)));
    while (skipped(tokens[next] ?? "")) next += 1;
    const following = tokens[next] ?? "";
    const coordinated = [1, -1].some((direction) => {
      for (let offset = 1; offset <= 4; offset += 1) {
        const value = at(direction * offset);
        if (stop(value) && value !== ",") return false;
        if (lexicon.personAdjectives.includes(value)) return true;
        if (!lexicon.links.includes(value)) return false;
      }
      return false;
    });
    const personal = lexicon.selfVerbs.includes(previous)
      || (lexicon.stateVerbs.includes(previous) && subjectNear)
      || (!lexicon.adjectiveFirst && lexicon.personNouns.includes(previous))
      || (lexicon.adjectiveFirst && (lexicon.personNouns.includes(following) || (initial && lexicon.subjects.includes(following))))
      || coordinated;
    if (personal) verdict = "person";
    else if (lexicon.ambientNouns.includes(lexicon.adjectiveFirst ? following : previous)) verdict = "ambient";
  });
  return verdict;
}

function textViolations({ field, text, ctx, numbers, kind }) {
  const found = [];
  const value = String(text ?? "");
  if (!value.trim()) return found;
  const lowered = lower(value);
  const folded = fold(value);
  const { lexicon } = ctx;
  if (DASH.test(value)) found.push(violation("R1", "error", field, value, "Tiret long interdit."));
  if (DOUBLE_HYPHEN.test(value)) found.push(violation("R1", "error", field, value, "Double tiret interdit : écris « à », une virgule ou deux-points."));
  else if (SPACED_HYPHEN.test(value)) found.push(violation("R1", "warning", field, value, "Tiret isolé : préfère une virgule, deux-points ou « à »."));
  for (const word of lexicon.bannedWords) {
    if (containsTerm(lowered, word)) found.push(violation("R2", "error", field, word, `Mot interdit : « ${word} ».`));
  }
  for (const word of lexicon.personWords) {
    if (!containsTerm(folded, word)) continue;
    const use = personUse(folded, word, lexicon);
    if (use === "person") found.push(violation("R2", "error", field, word, `« ${word} » ne qualifie jamais une personne, une équipe ou une entreprise : montre-le par un fait.`));
    else if (use === "ambient") found.push(violation("R2", "warning", field, word, `« ${word} » : garde-le pour un terme technique, pas pour une ambiance.`));
  }
  for (const term of ctx.banned) {
    if (containsTerm(folded, fold(term))) found.push(violation("R2", "error", field, term, `Terme que tu as interdit : « ${term} ».`));
  }
  for (const phrase of lexicon.bannedPhrases) {
    if (containsTerm(folded, phrase)) found.push(violation("R3", "error", field, phrase, "Formulation interdite."));
  }
  if (kind.opening) {
    const starts = sentences(value).map((sentence) => fold(sentence.replace(OPENING_NOISE, "")));
    for (const start of lexicon.bannedOpenings) {
      if (starts.some((sentence) => startsWithTerm(sentence, start))) found.push(violation("R4", "error", field, start, "Début de phrase interdit."));
    }
  }
  if (lexicon.availability.test(folded)) found.push(violation("R5", "error", field, lexicon.availabilityLabel, lexicon.availabilityFix));
  const counted = kind.asks ? value.replace(ASKED_TIME, " ") : value;
  for (const number of extractNumbers(counted)) {
    if (!numbers.has(number)) found.push(violation("R7", kind.numbers, field, number, `Chiffre absent de ton profil et de l'offre : ${number}.`));
  }
  for (const { word, value: amount } of numberWords(counted, ctx.language)) {
    if (!numbers.has(amount)) found.push(violation("R7", "warning", field, word, `Nombre en lettres absent de ton profil et de l'offre : « ${word} ». Vérifie qu'il est vrai.`));
  }
  for (const { term, where } of techTerms(value, ctx, { proper: kind.proper && ctx.language === "fr" })) {
    if (where === "unknown" && kind.unknown) {
      found.push(violation("R8", kind.unknown, field, term, `« ${term} » n'est ni dans ton profil ni dans l'offre : retire-le, ou ajoute-le au profil si c'est vrai.`));
    } else if (where === "context" && kind.borrowed === "error") {
      found.push(violation("R8", "error", field, term, `« ${term} » vient de l'offre, pas de ton profil : retire-le, ou ajoute-le au profil si tu l'as vraiment pratiqué.`));
    } else if (where === "context" && kind.borrowed === "keywords" && containsTerm(ctx.keywordsFolded, fold(term))) {
      found.push(violation("R8", "warning", field, term, `« ${term} » est demandé par l'offre mais absent de ton profil : ne le présente pas comme acquis.`));
    }
  }
  return found;
}

function context({ profile, application }) {
  const language = application.language === "en" ? "en" : "fr";
  const profileText = profileCorpusText(profile);
  const facts = (application.target?.facts ?? []).map((item) => item.fact);
  const own = [application.motivation, application.availability?.display, ...(application.ownWords ?? [])];
  const people = (application.contacts ?? []).flatMap((item) => [item.name, item.title]);
  const translated = application.cvDraft?.translated ?? {};
  const terms = application.offer?.conditions ?? {};
  const offerSide = [application.offerText, application.analysis?.company, application.analysis?.role, application.target?.activity, application.offer?.reference, application.offer?.source, terms.location, terms.rhythm, ...facts];
  const side = [...offerSide, ...own, ...people, application.letterDraft?.recipient?.name, application.letterDraft?.recipient?.title].filter(Boolean).join("\n");
  const base = [profileText, application.offerText, ...facts].filter(Boolean);
  return {
    language,
    lexicon: LEXICON[language],
    banned: profile.banned ?? [],
    profileFolded: fold(profileText),
    contextFolded: fold(side),
    keywordsFolded: fold([...(application.analysis?.keywords ?? []), ...(application.analysis?.requirements ?? [])].join("\n")),
    cvNumbers: numberSet(...base, JSON.stringify(translated)),
    letterNumbers: numberSet(...base, ...own),
    messageNumbers: numberSet(...base, ...own, profile.identity.phone, profile.identity.email, application.offer?.reference, application.offer?.url)
  };
}

export function checkCv({ profile, application }) {
  const draft = application.cvDraft ?? {};
  const ctx = context({ profile, application });
  const numbers = ctx.cvNumbers;
  const company = application.analysis?.company?.trim() ?? "";
  const hook = draft.hook ?? "";
  const found = [];
  if (!hook.trim()) found.push(violation("R14", "error", "hook", "", "L'accroche est vide."));
  found.push(...textViolations({ field: "hook", text: hook, ctx, numbers, kind: KINDS.hook }));
  found.push(...textViolations({ field: "headline", text: draft.headline, ctx, numbers, kind: KINDS.headline }));
  if (company && hook.trim() && !containsTerm(fold(hook), fold(company))) {
    found.push(violation("R10", "error", "hook", company, `L'accroche doit citer ${company}.`));
  }
  const chosen = (application.selection ?? []).length;
  const bounds = selectionBounds(profile);
  if (!chosen) found.push(violation("R14", "error", "selection", "", "Aucune expérience choisie : mets les identifiants de 3 ou 4 expériences du profil dans « selection »."));
  else if (chosen < bounds.min) found.push(violation("R14", "warning", "selection", String(chosen), `Seulement ${chosen} expérience(s) choisie(s) : vises-en ${bounds.min} à ${bounds.max}.`));
  else if (chosen > bounds.max) found.push(violation("R14", "warning", "selection", String(chosen), `${chosen} expériences choisies : garde les ${bounds.max} plus proches de l'offre.`));
  for (const id of application.selection ?? []) {
    const experience = profile.experiences.find((item) => item.id === id);
    const bullets = draft.bullets?.[id] ?? [];
    if (!bullets.length) found.push(violation("R14", "error", `bullets.${id}`, experience?.title ?? id, "Expérience sans puce."));
    bullets.forEach((bullet, index) => {
      const field = `bullets.${id}.${index}`;
      found.push(...textViolations({ field, text: bullet, ctx, numbers, kind: KINDS.bullet }));
      if (experience?.team.collective) {
        for (const claim of ctx.lexicon.soleAuthorship) {
          if (containsTerm(fold(bullet), claim)) found.push(violation("R6", "error", field, claim, ctx.lexicon.collectiveFix));
        }
      }
      if (bullet.length > MAX_BULLET_LENGTH) {
        found.push(violation("R12", "warning", field, bullet, `Puce trop longue : ${bullet.length} caractères, ${MAX_BULLET_LENGTH} au plus.`));
      }
    });
  }
  for (const skill of draft.unknownSkills ?? []) {
    found.push(violation("R8", "error", "skills", skill, `Compétence absente de ton profil : « ${skill} ». Elle ne sera pas imprimée : retire-la, ou ajoute-la au profil si tu l'as vraiment pratiquée.`));
  }
  if (LEXICON.fr.availability.test(fold(profile.availability.display))) {
    found.push(violation("R5", "warning", "availability", profile.availability.display, "Dans ton profil, écris « Je suis disponible dès »."));
  }
  const own = application.availability?.display ?? "";
  if (own && !/^(?:je suis disponible des|i am available from)(?![\p{L}])/u.test(fold(own))) {
    found.push(violation("R5", "error", "availability", own, "La disponibilité de cette candidature doit commencer par « Je suis disponible dès »."));
  }
  return found;
}

export function checkLetter({ profile, application }) {
  const letter = application.letterDraft ?? {};
  const ctx = context({ profile, application });
  const numbers = ctx.letterNumbers;
  const paragraphs = letter.paragraphs ?? [];
  const found = [...textViolations({ field: "subject", text: letter.subject, ctx, numbers, kind: KINDS.subject })];
  if (!paragraphs.some((paragraph) => paragraph.trim())) found.push(violation("R14", "error", "paragraphs.0", "", "La lettre est vide."));
  paragraphs.forEach((paragraph, index) => {
    found.push(...textViolations({ field: `paragraphs.${index}`, text: paragraph, ctx, numbers, kind: KINDS.paragraph }));
  });
  found.push(...textViolations({ field: "closing", text: letter.closing, ctx, numbers, kind: KINDS.paragraph }));
  const company = application.analysis?.company?.trim() ?? "";
  const whole = [letter.subject ?? "", ...paragraphs].join("\n");
  if (company && paragraphs.length && !containsTerm(fold(whole), fold(company))) {
    found.push(violation("R10", "error", "paragraphs.0", company, `La lettre doit citer ${company}.`));
  }
  if (paragraphs.length) {
    const words = wordCount(paragraphs.join(" "));
    if (paragraphs.length < LETTER_PARAGRAPHS.min || paragraphs.length > LETTER_PARAGRAPHS.max) {
      found.push(violation("R11", "error", "paragraphs", `${paragraphs.length} paragraphes`, `La lettre compte ${paragraphs.length} paragraphe(s) : il en faut ${LETTER_PARAGRAPHS.min} à ${LETTER_PARAGRAPHS.max}.`));
    }
    if (words > LETTER_WORDS.max) {
      found.push(violation("R11", "error", "paragraphs", `${words} mots`, `La lettre fait ${words} mots : ${LETTER_WORDS.max} au plus pour tenir sur une page.`));
    } else if (words < LETTER_WORDS.min) {
      found.push(violation("R11", "warning", "paragraphs", `${words} mots`, `La lettre fait ${words} mots : vise 180 à 300 mots, entre une demi-page et une page.`));
    }
    const body = squeeze(whole);
    const own = application.ownWords ?? [];
    own.forEach((sentence, index) => {
      const wanted = squeeze(sentence).replace(/[.!?…]+$/, "");
      if (wanted && !body.includes(wanted)) {
        found.push(violation("R9", "error", `ownWords.${index}`, sentence, "Cette phrase de l'étudiant doit apparaître mot pour mot dans la lettre."));
      }
    });
    if (!own.length && !application.motivation) {
      found.push(violation("R9", "warning", "ownWords", "", "Aucune phrase de l'étudiant dans cette lettre : demande-lui une ou deux phrases à lui, elles seront reprises telles quelles."));
    }
  }
  return found;
}

export function checkMessages({ profile, application }) {
  const messages = application.messages ?? {};
  const ctx = context({ profile, application });
  const numbers = ctx.messageNumbers;
  const found = [];
  for (const key of MESSAGE_FIELDS) {
    const text = String(messages[key] ?? "");
    if (!text.trim()) continue;
    const field = `messages.${key}`;
    found.push(...textViolations({ field, text, ctx, numbers, kind: key === "emailSubject" ? KINDS.messageSubject : KINDS.message }));
    const limit = MESSAGE_LIMITS[key];
    if (limit?.chars && text.length > limit.chars) {
      found.push(violation("R15", "error", field, text, `${limit.label} trop long : ${text.length} caractères, ${limit.chars} au plus.`));
    }
    if (limit?.words && wordCount(text) > limit.words) {
      found.push(violation("R15", "error", field, text, `${limit.label} trop long : ${wordCount(text)} mots, ${limit.words} au plus.`));
    }
    for (const cliche of ctx.lexicon.cliches) {
      if (containsTerm(fold(text), cliche)) found.push(violation("R16", "warning", field, cliche, `Formule creuse : « ${cliche} ». Dis directement ce que tu veux.`));
    }
  }
  const subject = fold(messages.emailSubject ?? "");
  if (subject) {
    const names = fold(profile.identity.fullName).split(/\s+/).filter((part) => part.length > 2);
    if (names.length && !names.some((part) => containsTerm(subject, part))) {
      found.push(violation("R16", "warning", "messages.emailSubject", messages.emailSubject, "L'objet du mail doit finir par ton prénom et ton nom."));
    }
    const reference = fold(application.offer?.reference ?? "");
    if (reference && !subject.includes(reference)) {
      found.push(violation("R16", "warning", "messages.emailSubject", messages.emailSubject, `L'objet du mail doit reprendre la référence de l'offre : ${application.offer.reference}.`));
    }
  }
  return found;
}

export function checkContacts({ application }) {
  const found = [];
  (application.contacts ?? []).forEach((contact, index) => {
    const field = `contacts.${index}`;
    const who = contact.name || contact.email;
    if (!contact.name) found.push(violation("R13", "error", field, who, "Contact sans nom."));
    if (!contact.source) found.push(violation("R13", "error", field, who, "Contact sans source : donne l'adresse de la page où tu as lu son poste, ou retire-le."));
    else if (!URL.test(contact.source)) found.push(violation("R13", "error", field, contact.source, "La source d'un contact est l'adresse d'une page que tu as lue."));
    if (contact.email && !contact.emailStatus) {
      found.push(violation("R13", "error", field, contact.email, "Adresse sans statut : « found » si elle est publiée sur une page, « deduced » si elle est construite à partir d'un format."));
    }
    if (contact.email && contact.emailSource && !URL.test(contact.emailSource)) {
      found.push(violation("R13", "error", field, contact.emailSource, "La source d'une adresse est l'adresse d'une page que tu as lue."));
    }
    if (contact.email && GENERIC_MAILBOX.test(fold(contact.email)) && contact.name && !TEAM_NAME.test(fold(contact.name))) {
      found.push(violation("R13", "warning", field, contact.email, `« ${contact.email} » est une adresse générique, pas celle de ${contact.name} : note-la comme un contact à part, par exemple « Équipe recrutement ».`));
    }
    if (contact.linkedin && !/^https:\/\/([a-z]+\.)?linkedin\.com\/in\/[^/\s]+\/?$/i.test(contact.linkedin)) {
      found.push(violation("R13", "error", field, contact.linkedin, "Lien LinkedIn invalide : garde seulement un lien de profil que tu as vu."));
    }
  });
  return found;
}

export function checkDraft({ application }) {
  const found = (application.ignored ?? []).map((key) => violation("R19", "warning", key, key, `Champ inconnu ignoré dans le brouillon : ${key}.`));
  const facts = application.target?.facts ?? [];
  facts.forEach((item, index) => {
    if (!URL.test(item.source)) found.push(violation("R13", "error", `target.facts.${index}`, item.fact, "Fait sur l'entreprise sans source : donne l'adresse de la page où tu l'as lu, ou retire-le."));
  });
  if (application.kind === "spontaneous" && !facts.length) {
    found.push(violation("R10", "warning", "target.facts", "", "Candidature spontanée sans fait vérifié sur l'entreprise : ajoute un produit, un projet ou une actualité avec sa source."));
  }
  return found;
}

export function checkAll({ profile, application, today = new Date(), scope = "all" }) {
  const shared = [...checkMessages({ profile, application }), ...checkContacts({ application }), ...checkDraft({ application })];
  if (scope === "messages") return shared;
  return [
    ...checkCv({ profile, application }),
    ...checkLetter({ profile, application }),
    ...shared,
    ...conditionViolations({ profile, application, today })
  ];
}

export function hasErrors(violations) {
  return violations.some((item) => item.level === "error");
}

export function errorFields(violations) {
  return [...new Set(violations.filter((item) => item.level === "error").map((item) => item.field))];
}
