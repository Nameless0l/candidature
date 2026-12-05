import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateLesson } from "../lib/lessons.js";
import { DOMAINS, DOMAIN_LABELS } from "../lib/rules.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const PATHS = {
  lessons: join(ROOT, "corpus", "lessons.json"),
  meta: join(ROOT, "corpus", "meta.json"),
  markdown: join(ROOT, "corpus", "LESSONS.md"),
  module: join(ROOT, "lib", "corpus-data.js")
};

export function checkCorpus(lessons, meta) {
  const problems = [];
  if (!Array.isArray(lessons)) {
    problems.push("lessons.json must contain an array");
  } else {
    const ids = new Set();
    lessons.forEach((lesson, index) => {
      validateLesson(lesson).errors.forEach((error) => problems.push(`lesson ${index + 1}: ${error}`));
      if (ids.has(lesson?.id)) problems.push(`duplicate id: ${lesson.id}`);
      ids.add(lesson?.id);
    });
  }
  if (!meta || typeof meta.formUrl !== "string" || typeof meta.lastCuration !== "string") {
    problems.push("meta.json must contain formUrl and lastCuration strings");
  }
  if (problems.length) throw new Error(problems.join("\n"));
}

export function renderCorpusModule(lessons, meta) {
  return `export const LESSONS = ${JSON.stringify(lessons, null, 2)};\n\nexport const CORPUS_META = ${JSON.stringify(meta, null, 2)};\n`;
}

export function renderLessonsMarkdown(lessons, meta) {
  const lines = ["# Leçons de la promo", "", `${lessons.length} leçons, dernière mise à jour le ${meta.lastCuration}.`, ""];
  for (const domain of DOMAINS) {
    const group = lessons.filter((lesson) => lesson.domain === domain);
    if (!group.length) continue;
    lines.push(`## ${DOMAIN_LABELS[domain]}`, "");
    for (const lesson of group) {
      lines.push(`### ${lesson.company}, ${lesson.role} (${lesson.date})`, "");
      if (lesson.missing.length) lines.push(`- Ce qui manquait : ${lesson.missing.join(" ; ")}`);
      if (lesson.superfluous.length) lines.push(`- Ce qui était en trop : ${lesson.superfluous.join(" ; ")}`);
      lines.push(`- Règle : ${lesson.rule}`);
      if (lesson.scope?.trim()) lines.push(`- Concerne : ${lesson.scope.trim()}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

export async function buildCorpus(paths = PATHS) {
  const lessons = JSON.parse(await readFile(paths.lessons, "utf8"));
  const meta = JSON.parse(await readFile(paths.meta, "utf8"));
  checkCorpus(lessons, meta);
  await writeFile(paths.module, renderCorpusModule(lessons, meta), "utf8");
  await writeFile(paths.markdown, renderLessonsMarkdown(lessons, meta), "utf8");
  return { count: lessons.length };
}

const invokedDirectly = Boolean(process.argv[1]) && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

if (invokedDirectly) {
  buildCorpus().then(
    ({ count }) => console.log(`corpus: ${count} lessons`),
    (error) => {
      console.error(error.message);
      process.exitCode = 1;
    }
  );
}
