import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GUIDE = join(ROOT, "docs", "guide");
const IMAGES = join(GUIDE, "images");
const BUILD = join(GUIDE, "build");
const FIXTURES = join(ROOT, "lib", "test", "fixtures");
const NAME = "guide-candidature";
const TEMPLATES = ["classique", "epure", "moderne"];
const SAMPLE_DATE = "07/12/2026";

const run = (command, args, options = {}) => execFileSync(command, args, { stdio: ["ignore", "pipe", "inherit"], ...options });

mkdirSync(IMAGES, { recursive: true });
for (const template of TEMPLATES) {
  const out = join(BUILD, template);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const draft = join(out, "brouillon.json");
  copyFileSync(join(FIXTURES, "brouillon.json"), draft);
  run("node", [join(ROOT, "lib", "candidature.mjs"), "generer", join(FIXTURES, "profile.json"), draft, out, "--gabarit", template, "--date", SAMPLE_DATE]);
  for (const file of readdirSync(out).filter((name) => name.endsWith(".pdf"))) {
    copyFileSync(join(out, file), join(IMAGES, `${file.startsWith("cv_") ? "cv" : "lettre"}-${template}.pdf`));
  }
}

for (let pass = 0; pass < 2; pass += 1) {
  run("pdflatex", ["-interaction=nonstopmode", "-halt-on-error", "-output-directory=build", `${NAME}.tex`], { cwd: GUIDE });
}
copyFileSync(join(BUILD, `${NAME}.pdf`), join(GUIDE, `${NAME}.pdf`));
console.log(`guide: ${join(GUIDE, `${NAME}.pdf`)}`);
