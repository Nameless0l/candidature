import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const AUXILIARY = [".aux", ".log", ".out"];

export function pdflatexAvailable() {
  const result = spawnSync("pdflatex", ["--version"], { encoding: "utf8" });
  return result.status === 0;
}

export function parsePageCount(log) {
  const match = /Output written on .*?\((\d+) pages?/.exec(String(log).replace(/\r?\n/g, ""));
  return match ? Number(match[1]) : 0;
}

export function missingPackage(log) {
  const match = /! LaTeX Error: File `([^']+)' not found/.exec(String(log));
  return match ? match[1] : "";
}

export function firstError(log) {
  return String(log).split(/\r?\n/).find((line) => line.startsWith("!")) ?? "";
}

export function compileLatex({ tex, dir, name }) {
  mkdirSync(dir, { recursive: true });
  const texPath = join(dir, `${name}.tex`);
  const pdfPath = join(dir, `${name}.pdf`);
  const logPath = join(dir, `${name}.log`);
  writeFileSync(texPath, tex, "utf8");
  rmSync(pdfPath, { force: true });
  const result = spawnSync("pdflatex", ["-interaction=nonstopmode", "-halt-on-error", `-output-directory=${dir}`, texPath], { encoding: "utf8", timeout: 120000 });
  const log = existsSync(logPath) ? readFileSync(logPath, "latin1") : String(result.stdout ?? "");
  const ok = result.status === 0 && existsSync(pdfPath);
  return {
    ok,
    pages: ok ? parsePageCount(log) : 0,
    texPath,
    pdfPath,
    missing: ok ? "" : missingPackage(log),
    error: ok ? "" : firstError(log) || String(result.error?.message ?? "pdflatex a échoué")
  };
}

export function cleanAuxiliary(dir, name) {
  for (const extension of AUXILIARY) rmSync(join(dir, `${name}${extension}`), { force: true });
}
