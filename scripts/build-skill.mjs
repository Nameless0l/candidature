import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { zipEntries } from "./zip.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const NAME = "atelier-candidature";
const SKILL_DIR = join(ROOT, "skill", NAME);
const LIB_DIR = join(ROOT, "lib");
const FIXTURES = join(LIB_DIR, "test", "fixtures");
const TEXT = /\.(md|js|mjs|json)$/;

const posix = (path) => path.split(sep).join("/");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function entry(name, path) {
  const data = readFileSync(path);
  return { name, data: TEXT.test(name) ? Buffer.from(data.toString("utf8").replace(/\r\n/g, "\n"), "utf8") : data };
}

export function skillVersion() {
  const match = /^\s+version:\s*"?(\d+\.\d+\.\d+)"?\s*$/m.exec(readFileSync(join(SKILL_DIR, "SKILL.md"), "utf8"));
  if (!match) throw new Error("SKILL.md has no metadata version");
  return match[1];
}

export function skillEntries() {
  return [
    ...walk(SKILL_DIR).map((path) => entry(`${NAME}/${posix(relative(SKILL_DIR, path))}`, path)),
    ...readdirSync(LIB_DIR).filter((name) => /\.m?js$/.test(name)).map((name) => entry(`${NAME}/scripts/${name}`, join(LIB_DIR, name))),
    entry(`${NAME}/scripts/sample/profil.json`, join(FIXTURES, "profile.json")),
    entry(`${NAME}/scripts/sample/brouillon.json`, join(FIXTURES, "brouillon.json"))
  ];
}

export function buildSkill(outDir = join(ROOT, "dist")) {
  const entries = skillEntries();
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, `${NAME}-${skillVersion()}.zip`);
  writeFileSync(file, zipEntries(entries));
  return { file, count: entries.length };
}

const invokedDirectly = Boolean(process.argv[1]) && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

if (invokedDirectly) {
  const { file, count } = buildSkill();
  console.log(`skill: ${file} (${count} files)`);
}
