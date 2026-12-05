import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeProfile, assignIds, validateProfile, profileWarnings, ignoredKeys, touchProfile } from "./profile.js";
import { DOMAINS, RULES_VERSION, TEMPLATES, rulesForPrompt, letterRulesForPrompt, messageRulesForPrompt, englishRulesForPrompt, checksForPrompt } from "./rules.js";
import { selectLessons, lessonsForPrompt } from "./lessons.js";
import { LESSONS, CORPUS_META } from "./corpus-data.js";
import { normalizeDraft } from "./draft.js";
import { checkAll } from "./checker.js";
import { conditionReport } from "./offer.js";
import { buildDocuments } from "./build.js";
import { sheetRow, headerRow, FOLLOW_UP_DAYS } from "./sheet.js";
import { ENGINES, engineVersion } from "./latex.js";
import { pdfTextTool } from "./pdftext.js";
import { parseDay, isoDay } from "./dates.js";
import { seasonAdvice } from "./calendar.js";
import { interviewKit } from "./interview.js";
import { draftStatus } from "./status.js";
import { draftFilename } from "./filenames.js";
import { STATUSES, MAX_FOLLOW_UP_DAYS, parseStatus, normalizeTracking, trackingEntry, addApplication, setStatus, dueActions, trackingTable, summary } from "./tracking.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const SAMPLE_DATE = "2026-12-07";
const VALUE_OPTIONS = new Set(["date", "write", "gabarit", "note", "relance"]);

class UsageError extends Error {}

function parse(args) {
  const positional = [];
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const name = arg.slice(2);
    if (VALUE_OPTIONS.has(name)) {
      options[name] = args[index + 1] ?? "";
      index += 1;
    } else {
      options[name] = true;
    }
  }
  return { positional, options };
}

function readJson(path, label) {
  if (!path) throw new UsageError(`Chemin du fichier manquant : ${label}.`);
  try {
    return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new UsageError(`Impossible de lire ${label} (${path}) : ${error.message}`);
  }
}

function writeJson(path, value) {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function saveDraft(path, fallback, value) {
  try {
    writeJson(path, value);
    return path;
  } catch {
    writeJson(fallback, value);
    return fallback;
  }
}

const loadProfile = (path) => assignIds(normalizeProfile(readJson(path, "le profil")));
const loadDraft = (path, profile) => normalizeDraft(readJson(path, "le brouillon"), profile);

function dateOption(options) {
  if (!options.date) return new Date();
  const date = parseDay(options.date);
  if (!date) throw new UsageError(`Date invalide : ${options.date}. Format attendu : AAAA-MM-JJ.`);
  return date;
}

function outputDir(path) {
  if (!path) throw new UsageError("Dossier de sortie manquant.");
  return resolve(path);
}

function violations({ profile, application, today, scope = "all" }) {
  const found = checkAll({ profile, application, today, scope });
  return { errors: found.filter((item) => item.level === "error"), warnings: found.filter((item) => item.level !== "error") };
}

function samplePath(skillName, repoName) {
  const candidates = [join(HERE, "exemple", skillName), join(HERE, "test", "fixtures", repoName)];
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new UsageError(`Exemple introuvable : ${skillName}.`);
  return found;
}

export function skillVersion() {
  const candidates = [join(HERE, "..", "SKILL.md"), join(HERE, "..", "skill", "candidature", "SKILL.md")];
  for (const path of candidates) {
    if (!existsSync(path)) continue;
    const match = /^\s+version:\s*"?(\d+\.\d+\.\d+)"?\s*$/m.exec(readFileSync(path, "utf8"));
    if (match) return match[1];
  }
  return "inconnue";
}

function followUpOption(options) {
  const days = options.relance ? Number(options.relance) : FOLLOW_UP_DAYS;
  if (!Number.isInteger(days) || days < 1 || days > MAX_FOLLOW_UP_DAYS) throw new UsageError(`Délai de relance invalide : ${options.relance}.`);
  return days;
}

function loadTracking(path) {
  if (!path) throw new UsageError("Chemin du fichier de suivi manquant.");
  return normalizeTracking(existsSync(path) ? readJson(path, "le suivi") : {});
}

function trackingBody(tracking, today, extra = {}) {
  return { ok: true, ...extra, summary: summary(tracking), due: dueActions(tracking, today), applications: tracking.applications, table: trackingTable(tracking, today) };
}

const TRACKING = {
  liste({ positional, options }) {
    const today = dateOption(options);
    return { code: 0, body: trackingBody(loadTracking(positional[0]), today) };
  },
  ajouter({ positional, options }) {
    const today = dateOption(options);
    const [file, profilePath, draftPath] = positional;
    const profile = loadProfile(profilePath);
    const application = loadDraft(draftPath, profile);
    const followUpDays = followUpOption(options);
    const entry = trackingEntry({ profile, application, date: today, followUpDays });
    const tracking = addApplication(loadTracking(file), entry);
    writeJson(file, tracking);
    const raw = readJson(draftPath, "le brouillon");
    const shareAs = draftFilename({ company: application.company });
    const draft = saveDraft(draftPath, join(dirname(resolve(file)), shareAs), { ...raw, state: { ...(raw.state ?? {}), sentAt: entry.sentAt, status: "Envoyée" } });
    const body = trackingBody(tracking, today, { written: file, added: entry.id, row: sheetRow({ profile, application, date: today, followUpDays }) });
    return { code: 0, body: { ...body, draft, shareAs } };
  },
  statut({ positional, options }) {
    const today = dateOption(options);
    const [file, id, wanted] = positional;
    const status = parseStatus(wanted);
    if (!status) throw new UsageError(`Statut inconnu : ${wanted ?? "(aucun)"}. Statuts possibles : ${STATUSES.join(", ")}.`);
    const result = setStatus(loadTracking(file), id, status, { date: today, note: typeof options.note === "string" ? options.note : "" });
    if (result.error) return { code: 1, body: { ok: false, error: result.error, ids: result.tracking.applications.map((item) => item.id) } };
    writeJson(file, result.tracking);
    return { code: 0, body: trackingBody(result.tracking, today, { written: file, updated: id }) };
  }
};

const COMMANDS = {
  profil({ positional, options }) {
    const raw = readJson(positional[0], "le profil");
    const today = dateOption(options);
    let profile = assignIds(normalizeProfile(raw));
    const { ok, errors } = validateProfile(profile);
    const written = typeof options.write === "string" ? options.write : "";
    if (written) {
      profile = touchProfile(profile, (options.date ? today : new Date()).toISOString());
      writeJson(written, profile);
    }
    const counts = { experiences: profile.experiences.length, education: profile.education.length, skills: profile.skills.length, qualities: profile.qualities.length, lessons: profile.lessons.length };
    return { code: ok ? 0 : 1, body: { ok, errors, warnings: profileWarnings(profile, { today, ignored: ignoredKeys(raw) }), written, counts } };
  },
  regles() {
    return {
      code: 0,
      body: { version: RULES_VERSION, cv: rulesForPrompt(), lettre: letterRulesForPrompt(), messages: messageRulesForPrompt(), anglais: englishRulesForPrompt(), controles: checksForPrompt() }
    };
  },
  lecons({ positional }) {
    const profile = loadProfile(positional[0]);
    const domain = DOMAINS.includes(positional[1]) ? positional[1] : "general";
    const application = positional[2] ? loadDraft(positional[2], profile) : null;
    const offerText = application ? [application.offerText, application.role, ...application.analysis.keywords].join("\n") : "";
    const text = lessonsForPrompt(selectLessons({ personal: profile.lessons, shared: LESSONS, domain, offerText }));
    return { code: 0, body: { domain, domains: DOMAINS, text, corpus: { lessons: LESSONS.length, updated: CORPUS_META.lastCuration, form: CORPUS_META.formUrl } } };
  },
  conditions({ positional, options }) {
    const profile = loadProfile(positional[0]);
    const application = loadDraft(positional[1], profile);
    return { code: 0, body: conditionReport({ profile, application, today: dateOption(options) }) };
  },
  verifier({ positional, options }) {
    const profile = loadProfile(positional[0]);
    const result = violations({ profile, application: loadDraft(positional[1], profile), today: dateOption(options), scope: options.messages ? "messages" : "all" });
    return { code: result.errors.length ? 1 : 0, body: result };
  },
  generer({ positional, options }) {
    const profile = loadProfile(positional[0]);
    const application = loadDraft(positional[1], profile);
    const dir = outputDir(positional[2]);
    const today = dateOption(options);
    const template = typeof options.gabarit === "string" ? options.gabarit : "";
    if (template && !TEMPLATES.includes(template)) throw new UsageError(`Gabarit inconnu : ${template}. Gabarits possibles : ${TEMPLATES.join(", ")}.`);
    const result = violations({ profile, application, today });
    if (result.errors.length) return { code: 1, body: { ok: false, refused: true, ...result } };
    const built = buildDocuments({ profile, application, dir, date: today, template });
    if (!built.cv) return { code: 1, body: { ...built, warnings: result.warnings } };
    if (!template && !profile.preferences.template) {
      built.messages.push("Mise en page par défaut, « classique ». Il en existe deux autres, « épuré » et « moderne » : dis-moi laquelle tu préfères, je garderai ton choix.");
    }
    const raw = readJson(positional[1], "le brouillon");
    const saved = { ...raw, state: { ...(raw.state ?? {}), generatedAt: isoDay(today) } };
    const draft = join(dir, draftFilename({ company: application.company }));
    writeJson(draft, saved);
    const working = saveDraft(positional[1], draft, saved);
    return { code: built.ok ? 0 : 1, body: { ...built, draft, working, warnings: result.warnings } };
  },
  ligne({ positional, options }) {
    if (options.entetes) return { code: 0, body: headerRow() };
    const profile = loadProfile(positional[0]);
    return { code: 0, body: sheetRow({ profile, application: loadDraft(positional[1], profile), date: dateOption(options), followUpDays: followUpOption(options) }) };
  },
  suivi({ positional, options }) {
    const [action, ...rest] = positional;
    if (!Object.hasOwn(TRACKING, action ?? "")) throw new UsageError(`Action de suivi inconnue : ${action ?? "(aucune)"}. Actions possibles : ${Object.keys(TRACKING).join(", ")}.`);
    return TRACKING[action]({ positional: rest, options });
  },
  calendrier({ options }) {
    return { code: 0, body: seasonAdvice(dateOption(options)) };
  },
  entretien({ positional, options }) {
    const profile = loadProfile(positional[0]);
    return { code: 0, body: interviewKit({ profile, application: loadDraft(positional[1], profile), today: dateOption(options) }) };
  },
  etat({ positional, options }) {
    const profile = loadProfile(positional[0]);
    return { code: 0, body: draftStatus({ profile, application: loadDraft(positional[1], profile), today: dateOption(options) }) };
  },
  version() {
    return { code: 0, body: { skill: skillVersion(), rules: RULES_VERSION, node: process.version } };
  },
  diagnostic({ positional }) {
    const dir = outputDir(positional[0]);
    const profile = loadProfile(samplePath("exemple-profil.json", "profile.json"));
    const application = normalizeDraft(readJson(samplePath("exemple-brouillon.json", "brouillon.json"), "le brouillon d'exemple"), profile);
    const engines = ENGINES.map((engine) => `${engine} : ${engineVersion(engine) || "absent"}`);
    const built = buildDocuments({ profile, application, dir, date: parseDay(SAMPLE_DATE) });
    const fill = (document) => (document?.fill === null || document?.fill === undefined ? "" : `, page remplie à ${Math.round(document.fill * 100)} %`);
    const lines = built.format === "pdf"
      ? [
        `CV : compilé, ${built.cv.pages} page(s)${fill(built.cv)}`,
        `Lettre : compilée, ${built.letter.pages} page(s)${fill(built.letter)}`,
        `Moteur utilisé : ${built.engine}`,
        `Police de secours : ${built.reduced ? "oui" : "non"}`,
        `Relecture du texte des PDF : ${built.textCheck.tool ? `${built.textCheck.tool}, ${built.textCheck.ok ? "aucun problème" : built.textCheck.problems.join(" ")}` : "aucun outil"}`
      ]
      : built.format === "markdown"
        ? ["Aucun moteur LaTeX : le CV et la lettre sortent en Markdown, à transformer en documents puis à exporter en PDF."]
        : [`Échec : ${built.error ?? "erreur inconnue"}`];
    const report = [
      "Diagnostic Candidature",
      `Skill : ${skillVersion()} (règles ${RULES_VERSION})`,
      `Node : ${process.version}`,
      ...engines,
      `Outil de relecture des PDF : ${pdfTextTool() || "absent"}`,
      ...lines
    ].join("\n");
    const files = built.cv ? [built.cv.pdf ?? built.cv.md, built.letter.pdf ?? built.letter.md] : [];
    return { code: built.ok ? 0 : 1, body: { ok: built.ok, report, files } };
  }
};

export function run(argv) {
  const [command, ...args] = argv;
  const handler = Object.hasOwn(COMMANDS, command ?? "") ? COMMANDS[command] : null;
  if (!handler) return { code: 2, body: { ok: false, error: `Commande inconnue : ${command ?? "(aucune)"}.`, commands: Object.keys(COMMANDS) } };
  try {
    return handler(parse(args));
  } catch (error) {
    return { code: error instanceof UsageError ? 2 : 1, body: { ok: false, error: error.message } };
  }
}

const invokedDirectly = Boolean(process.argv[1]) && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

if (invokedDirectly) {
  const { code, body } = run(process.argv.slice(2));
  process.stdout.write(`${JSON.stringify(body, null, 2)}\n`);
  process.exitCode = code;
}
