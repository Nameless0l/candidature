import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FILL_MARK } from "./render-latex.js";

export const ENGINES = ["pdflatex", "xelatex", "lualatex"];
const AUXILIARY = [".aux", ".log", ".out"];
const TIMEOUT_MS = 180000;
const known = new Map();

export function engineVersion(engine) {
  if (!known.has(engine)) {
    const result = spawnSync(engine, ["--version"], { encoding: "utf8", timeout: 60000 });
    known.set(engine, result.status === 0 ? String(result.stdout).split(/\r?\n/)[0].trim() : "");
  }
  return known.get(engine);
}

export const engineAvailable = (engine) => Boolean(engineVersion(engine));
export const pdflatexAvailable = () => engineAvailable("pdflatex");
export const latexAvailable = () => ENGINES.some(engineAvailable);

export function pickEngine({ unicode = false } = {}, available = engineAvailable) {
  const order = unicode ? ["xelatex", "lualatex", "pdflatex"] : ENGINES;
  return order.find((engine) => available(engine)) ?? "";
}

const joined = (log) => String(log).replace(/\r?\n/g, "");

export function parsePageCount(log) {
  const match = /Output written on .*?\((\d+) pages?/.exec(joined(log));
  return match ? Number(match[1]) : 0;
}

export function parseFill(log) {
  const pattern = new RegExp(`${FILL_MARK} (\\d+(?:\\.\\d+)?)pt (\\d+(?:\\.\\d+)?)pt`, "g");
  const last = [...String(log).matchAll(pattern)].pop();
  if (!last) return null;
  const goal = Number(last[2]);
  return goal > 0 && goal < 16000 ? Math.min(1, Number(last[1]) / goal) : null;
}

export function missingPackage(log) {
  const match = /! LaTeX Error: File `([^']+)' not found/.exec(String(log));
  return match ? match[1] : "";
}

export function firstError(log) {
  return String(log).split(/\r?\n/).find((line) => line.startsWith("!")) ?? "";
}

export function unicodeErrors(log) {
  const text = String(log);
  const found = new Set();
  for (const match of text.matchAll(/Unicode character [^\n]*?\(U\+([0-9A-Fa-f]{4,6})\)/g)) found.add(parseInt(match[1], 16));
  for (const match of text.matchAll(/Missing character: There is no (\S+?)(?: \(U\+([0-9A-Fa-f]{4,6})\))? in font/gu)) {
    const code = match[2] ? parseInt(match[2], 16) : [...match[1]][0]?.codePointAt(0);
    if (code && code > 0x7F) found.add(code);
  }
  return [...found];
}

export function explainError({ log, missing, timedOut, engine }) {
  if (timedOut) return `${engine} n'a pas terminé en ${TIMEOUT_MS / 1000} secondes.`;
  if (missing) return `Paquet LaTeX absent : ${missing}.`;
  const lines = String(log).split(/\r?\n/);
  const index = lines.findIndex((line) => line.startsWith("!"));
  if (index === -1) return `${engine} a échoué sans message d'erreur.`;
  const where = lines.slice(index + 1, index + 8).find((line) => /^l\.\d+/.test(line));
  return `Erreur LaTeX : ${lines[index].replace(/^!\s*/, "")}${where ? ` (${where.trim().slice(0, 90)})` : ""}`;
}

function runEngine({ engine, dir, texPath, halt }) {
  const args = ["-interaction=nonstopmode", ...(halt ? ["-halt-on-error"] : []), `-output-directory=${dir}`, texPath];
  return spawnSync(engine, args, { encoding: "utf8", timeout: TIMEOUT_MS });
}

export function compileLatex({ tex, dir, name, engine = "pdflatex" }) {
  mkdirSync(dir, { recursive: true });
  const texPath = join(dir, `${name}.tex`);
  const pdfPath = join(dir, `${name}.pdf`);
  const logPath = join(dir, `${name}.log`);
  const readLog = (result) => (existsSync(logPath) ? readFileSync(logPath, "utf8") : String(result.stdout ?? ""));
  writeFileSync(texPath, tex, "utf8");
  rmSync(pdfPath, { force: true });
  rmSync(logPath, { force: true });
  let result = runEngine({ engine, dir, texPath, halt: true });
  let log = readLog(result);
  const ok = result.status === 0 && existsSync(pdfPath);
  let unicode = unicodeErrors(log);
  if (!ok && unicode.length) {
    result = runEngine({ engine, dir, texPath, halt: false });
    unicode = [...new Set([...unicode, ...unicodeErrors(readLog(result))])];
    rmSync(pdfPath, { force: true });
  }
  const missing = ok ? "" : missingPackage(log);
  const timedOut = result.error?.code === "ETIMEDOUT";
  return {
    ok,
    engine,
    pages: ok ? parsePageCount(log) : 0,
    fill: ok ? parseFill(log) : null,
    texPath,
    pdfPath,
    missing,
    unicode,
    error: ok ? "" : (result.error && !timedOut ? `${engine} est introuvable ou ne démarre pas : ${result.error.message}` : explainError({ log, missing, timedOut, engine }))
  };
}

export function cleanAuxiliary(dir, name) {
  for (const extension of AUXILIARY) rmSync(join(dir, `${name}${extension}`), { force: true });
}
