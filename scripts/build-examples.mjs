import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLES = join(ROOT, "examples");
const BUILD = join(EXAMPLES, ".build");
const CLI = join(ROOT, "lib", "candidature.mjs");
const DATE = "05/12/2026";

export const CASES = [
  { dir: "01-camille-apprenticeship-embedded", template: "classique" },
  { dir: "02-huong-fpga-internship-english", template: "epure" },
  { dir: "03-yanis-spontaneous-application", template: "moderne" },
];

export const draftOf = (dir) => readdirSync(join(EXAMPLES, dir)).find((name) => /^brouillon_.+\.json$/.test(name));

function hasPdftoppm() {
  try {
    execFileSync("pdftoppm", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function build() {
  const previews = hasPdftoppm();
  for (const { dir, template } of CASES) {
    const source = join(EXAMPLES, dir);
    const out = join(BUILD, dir);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const draft = join(out, draftOf(dir));
    copyFileSync(join(source, draftOf(dir)), draft);
    for (const old of readdirSync(source).filter((name) => /\.(pdf|png)$/.test(name))) rmSync(join(source, old));
    execFileSync("node", [CLI, "generer", join(source, "profil.json"), draft, out, "--gabarit", template, "--date", DATE], { stdio: ["ignore", "pipe", "inherit"] });
    for (const pdf of readdirSync(out).filter((name) => name.endsWith(".pdf"))) {
      copyFileSync(join(out, pdf), join(source, pdf));
      if (previews) {
        const preview = join(source, pdf.startsWith("cv_") ? "cv" : "letter");
        execFileSync("pdftoppm", ["-png", "-r", "110", "-singlefile", join(out, pdf), preview]);
      }
    }
    console.log(`example: ${dir} (${template})`);
  }
  rmSync(BUILD, { recursive: true, force: true });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) build();
