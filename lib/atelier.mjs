import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { normalizeProfile, assignIds, validateProfile, profileWarnings } from "./profile.js";
import { DOMAINS, rulesForPrompt, letterRulesForPrompt } from "./rules.js";
import { selectLessons, lessonsForPrompt } from "./lessons.js";
import { LESSONS } from "./corpus-data.js";
import { normalizeDraft } from "./draft.js";
import { checkCv, checkLetter, checkMessages } from "./checker.js";
import { buildDocuments } from "./build.js";
import { sheetRow, headerRow } from "./sheet.js";
import { pdflatexAvailable } from "./latex.js";

const HERE = dirname(fileURLToPath(import.meta.url));

class UsageError extends Error {}

function readJson(path, label) {
  if (!path) throw new UsageError(`Chemin du fichier manquant : ${label}.`);
  try {
    return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new UsageError(`Impossible de lire ${label} (${path}) : ${error.message}`);
  }
}

const loadProfile = (path) => assignIds(normalizeProfile(readJson(path, "le profil")));
const loadDraft = (path, profile) => normalizeDraft(readJson(path, "le brouillon"), profile);

function option(args, name) {
  const index = args.indexOf(name);
  return index === -1 ? "" : args[index + 1] ?? "";
}

function dateOption(args) {
  const value = option(args, "--date");
  if (!value) return new Date();
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new UsageError(`Date invalide : ${value}. Format attendu : AAAA-MM-JJ.`);
  return date;
}

function outputDir(path) {
  if (!path || path.startsWith("--")) throw new UsageError("Dossier de sortie manquant.");
  return resolve(path);
}

function violations(profile, application) {
  const found = [
    ...checkCv({ profile, application }),
    ...checkLetter({ profile, application }),
    ...checkMessages({ profile, application })
  ];
  return { errors: found.filter((item) => item.level === "error"), warnings: found.filter((item) => item.level !== "error") };
}

function samplePath(skillName, repoName) {
  const candidates = [join(HERE, "sample", skillName), join(HERE, "test", "fixtures", repoName)];
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new UsageError(`Exemple introuvable : ${skillName}.`);
  return found;
}

function latexVersion() {
  const result = spawnSync("pdflatex", ["--version"], { encoding: "utf8" });
  return result.status === 0 ? String(result.stdout).split(/\r?\n/)[0] : "absent";
}

const COMMANDS = {
  profil(args) {
    const profile = loadProfile(args[0]);
    const { ok, errors } = validateProfile(profile);
    const written = option(args, "--write");
    if (written) {
      mkdirSync(dirname(resolve(written)), { recursive: true });
      writeFileSync(written, `${JSON.stringify(profile, null, 2)}\n`, "utf8");
    }
    const counts = { experiences: profile.experiences.length, education: profile.education.length, skills: profile.skills.length, lessons: profile.lessons.length };
    return { code: ok ? 0 : 1, body: { ok, errors, warnings: profileWarnings(profile), written, counts } };
  },
  regles() {
    return { code: 0, body: { cv: rulesForPrompt(), lettre: letterRulesForPrompt() } };
  },
  lecons(args) {
    const profile = loadProfile(args[0]);
    const domain = DOMAINS.includes(args[1]) ? args[1] : "general";
    return { code: 0, body: { domain, text: lessonsForPrompt(selectLessons({ personal: profile.lessons, shared: LESSONS, domain })) } };
  },
  verifier(args) {
    const profile = loadProfile(args[0]);
    const result = violations(profile, loadDraft(args[1], profile));
    return { code: result.errors.length ? 1 : 0, body: result };
  },
  generer(args) {
    const profile = loadProfile(args[0]);
    const application = loadDraft(args[1], profile);
    const dir = outputDir(args[2]);
    const result = violations(profile, application);
    if (result.errors.length) return { code: 1, body: { ok: false, refused: true, ...result } };
    if (!pdflatexAvailable()) return { code: 1, body: { ok: false, error: "pdflatex est absent de cet environnement." } };
    const built = buildDocuments({ profile, application, dir, date: dateOption(args) });
    return { code: built.ok ? 0 : 1, body: { ...built, warnings: result.warnings } };
  },
  ligne(args) {
    if (args.includes("--entetes")) return { code: 0, body: headerRow() };
    const profile = loadProfile(args[0]);
    return { code: 0, body: sheetRow({ profile, application: loadDraft(args[1], profile), date: dateOption(args) }) };
  },
  diagnostic(args) {
    const dir = outputDir(args[0]);
    const profile = loadProfile(samplePath("profil.json", "profile.json"));
    const application = normalizeDraft(readJson(samplePath("brouillon.json", "brouillon.json"), "le brouillon d'exemple"), profile);
    const latex = latexVersion();
    const built = latex === "absent" ? { ok: false, error: "pdflatex absent" } : buildDocuments({ profile, application, dir, date: new Date() });
    const report = [
      "Diagnostic Atelier Candidature",
      `Node : ${process.version}`,
      `LaTeX : ${latex}`,
      built.cv ? `CV : compilé, ${built.cv.pages} page(s)` : `CV : échec, ${built.error ?? "erreur inconnue"}`,
      built.letter ? `Lettre : compilée, ${built.letter.pages} page(s)` : "Lettre : non compilée",
      `Préambule réduit : ${built.reduced ? "oui" : "non"}`
    ].join("\n");
    return { code: built.ok ? 0 : 1, body: { ok: built.ok, report, files: built.cv ? [built.cv.pdf, built.letter.pdf] : [] } };
  }
};

export function run(argv) {
  const [command, ...args] = argv;
  const handler = Object.hasOwn(COMMANDS, command ?? "") ? COMMANDS[command] : null;
  if (!handler) return { code: 2, body: { ok: false, error: `Commande inconnue : ${command ?? "(aucune)"}.`, commands: Object.keys(COMMANDS) } };
  try {
    return handler(args);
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
