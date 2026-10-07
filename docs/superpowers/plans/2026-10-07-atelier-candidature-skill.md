# Atelier Candidature Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `atelier-candidature`, a Claude Skill that lets any classmate with a free or paid Claude account find offers, produce a one-page LaTeX CV and a letter, find sourced recruiter contacts, write messages and log the application.

**Architecture:** Claude writes the content; a Node command line tool bundled in the skill (`scripts/atelier.mjs`) enforces the writing rules, renders Loic's LaTeX templates, compiles them with the sandbox pdflatex, trims the CV to one page and produces the Google Sheet row. The tool reuses the modules already written and tested for the artifact app, moved to `lib/`.

**Tech Stack:** Node 22 ES modules with no dependency, `node --test`, pdflatex (TeX Live in Claude's sandbox, MiKTeX locally), Markdown skill instructions.

**Spec:** `docs/superpowers/specs/2026-10-07-atelier-candidature-skill-design.md`

## Global Constraints

- Node 22 or later, ES modules, no npm dependency, tests with `node --test`.
- No code comments unless the code cannot explain itself.
- Text shown to classmates is French with proper accents.
- No em dash or en dash anywhere in the repository. In code and tests, write them as `\u2014` and `\u2013` escapes.
- Repository code, docs and commits in English; French only for strings shown to classmates.
- Every `atelier.mjs` command prints exactly one JSON object; exit code 0 success, 1 refusal or violations, 2 bad usage.
- Nothing is downloaded at run time: the sandbox network is partial on free accounts.
- The skill never hardcodes an output folder such as `/mnt/user-data/outputs/`.
- Skill frontmatter: `name: atelier-candidature`, description under 1024 characters, `metadata.version`.

## File Map

| File | Responsibility |
| --- | --- |
| `lib/text.js`, `filenames.js`, `profile.js`, `rules.js`, `sanitize.js`, `numbers.js`, `checker.js`, `lessons.js`, `corpus-data.js`, `analysis.js`, `fields.js`, `fit.js`, `cv-model.js`, `render-latex.js` | Moved from `app/js/`, unchanged except where a task says so |
| `lib/latex.js` | Run pdflatex, read page count and errors from the log |
| `lib/draft.js` | Normalize `brouillon.json` into the application shape the checker reads |
| `lib/build.js` | Compile CV and letter, trim the CV to one page |
| `lib/sheet.js` | Google Sheet row and header row |
| `lib/atelier.mjs` | Command line entry point |
| `lib/test/*.test.js`, `lib/test/fixtures/` | Tests and fixtures |
| `skill/atelier-candidature/SKILL.md`, `references/*.md` | Instructions Claude follows |
| `scripts/zip.mjs` | Dependency-free zip writer |
| `scripts/build-skill.mjs` | Assemble `dist/atelier-candidature-<version>.zip` |
| `scripts/build-corpus.mjs` | Regenerate `lib/corpus-data.js` |

---

### Task 1: Move the reusable modules to lib and remove the app

**Files:**
- Move: 14 modules from `app/js/` to `lib/`, their tests and fixtures from `app/test/` to `lib/test/`
- Delete: the rest of `app/`, `scripts/serve.mjs`, `.claude/launch.json`
- Modify: `scripts/build-corpus.mjs`, `lib/test/no-dashes.test.js`, `lib/profile.js`, `lib/checker.js`, `lib/test/checker.test.js`, `package.json`, `.gitignore`

**Interfaces:**
- Produces: every module of the File Map first row at `lib/<name>.js` with unchanged exports; `normalizeProfile` and `emptyProfile` no longer return `applications`.

- [ ] **Step 1: Move the files**

```bash
mkdir -p lib/test
git mv app/js/text.js app/js/filenames.js app/js/profile.js app/js/rules.js app/js/sanitize.js app/js/numbers.js app/js/checker.js app/js/lessons.js app/js/corpus-data.js app/js/analysis.js app/js/fields.js app/js/fit.js app/js/cv-model.js app/js/render-latex.js lib/
git mv app/test/text.test.js app/test/filenames.test.js app/test/profile.test.js app/test/rules.test.js app/test/sanitize.test.js app/test/numbers.test.js app/test/checker.test.js app/test/lessons.test.js app/test/corpus.test.js app/test/analysis.test.js app/test/fields.test.js app/test/fit.test.js app/test/cv-model.test.js app/test/render-latex.test.js app/test/no-dashes.test.js lib/test/
git mv app/test/fixtures lib/test/fixtures
git rm -r -q app scripts/serve.mjs .claude/launch.json
```

- [ ] **Step 2: Fix the import paths**

Run this Node one-liner from the repository root. It rewrites `../js/` to `../` in every moved test and points the corpus build at `lib/`:

```bash
node -e "const fs=require('fs');for(const f of fs.readdirSync('lib/test').filter(n=>n.endsWith('.test.js'))){const p='lib/test/'+f;fs.writeFileSync(p,fs.readFileSync(p,'utf8').split('../js/').join('../'))}const b='scripts/build-corpus.mjs';fs.writeFileSync(b,fs.readFileSync(b,'utf8').split('../app/js/').join('../lib/').split('join(ROOT, \"app\", \"js\", \"corpus-data.js\")').join('join(ROOT, \"lib\", \"corpus-data.js\")'))"
```

Then check that nothing still points to the old folder:

```bash
grep -rn "app/js\|\.\./js/\|\"app\"" lib scripts
```

Expected: no output.

- [ ] **Step 3: Update the dash guard**

In `lib/test/no-dashes.test.js`, replace the two constants:

```js
const SCANNED = ["lib", "skill", "bench", "corpus", "scripts", "kit", "templates", "web", "docs", "README.md", "package.json"];
const EXTENSIONS = new Set([".js", ".mjs", ".json", ".md", ".html", ".css", ".tex", ".py"]);
```

- [ ] **Step 4: Drop `applications` from the profile**

In `lib/profile.js`:
- in `LIST_KEYS`, remove `"applications"`;
- in `emptyProfile`, remove the line `applications: []` and the comma that precedes it on the `lessons` line (`lessons: [],` becomes `lessons: []`);
- in `normalizeProfile`, remove the line `applications: objects(source.applications)` and turn `lessons: objects(source.lessons),` into `lessons: objects(source.lessons)`.

Add this test at the end of `lib/test/profile.test.js`:

```js
test("profiles no longer carry applications", () => {
  const profile = normalizeProfile({ identity: { fullName: "X" }, applications: [{ id: "app-1" }] });
  assert.equal("applications" in profile, false);
  assert.equal("applications" in emptyProfile(), false);
});
```

If `normalizeProfile` or `emptyProfile` is not yet imported in that test file, add it to its existing import from `"../profile.js"`.

- [ ] **Step 5: Speak about the profile, not the old page**

In `lib/checker.js`, replace `"Dans Mon parcours, écris « Je suis disponible dès »."` with `"Dans ton profil, écris « Je suis disponible dès »."`. Apply the same replacement in `lib/test/checker.test.js` if the old sentence appears there.

- [ ] **Step 6: Update package.json and .gitignore**

`package.json`:

```json
{
  "name": "candidature-kit",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "corpus": "node scripts/build-corpus.mjs",
    "skill": "node scripts/build-skill.mjs"
  }
}
```

Append to `.gitignore`:

```
dist/
```

- [ ] **Step 7: Run the suite**

Run: `npm run corpus` then `npm test`
Expected: `corpus: 3 lessons`, then every test passes (the tests of the deleted modules are gone, the new profile test passes).

- [ ] **Step 8: Commit**

```bash
git add -A lib app scripts package.json .gitignore .claude
git commit -m "refactor: keep the reusable modules in lib and remove the artifact app"
```

---

### Task 2: Check messages and cap the LinkedIn note

**Files:**
- Modify: `lib/rules.js`, `lib/checker.js`
- Test: `lib/test/messages.test.js`

**Interfaces:**
- Consumes: `textViolations`, `violation` (private to `lib/checker.js`), `numberSet` (`lib/numbers.js`), `profileCorpusText` (`lib/profile.js`).
- Produces: `LINKEDIN_NOTE_MAX` (300) and `MESSAGE_FIELDS` (`["emailSubject", "emailBody", "linkedinNote", "linkedinMessage", "followUp"]`) in `lib/rules.js`; `checkMessages({ profile, application }): Violation[]` in `lib/checker.js`, fields named `messages.<key>`, R7 downgraded to `warning`, new rule `R15`.

- [ ] **Step 1: Write the failing tests in `lib/test/messages.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkMessages } from "../checker.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const OFFER = "Nexatek Robotics recrute un alternant en embarqué.";
const check = (messages) => checkMessages({ profile: fixture(), application: { offerText: OFFER, messages } });

test("clean messages pass, including the classmate's own phone number", () => {
  assert.deepEqual(check({
    emailSubject: "Candidature en alternance",
    emailBody: "Bonjour,\nJe suis disponible dès septembre 2026.\nCamille MARTIN\n(+33) 6 00 00 00 00",
    linkedinNote: "Bonjour Claire, je candidate chez Nexatek Robotics."
  }), []);
  assert.deepEqual(check(undefined), []);
});

test("the writing rules apply to every message", () => {
  const found = check({ emailBody: "Profil motivé \u2014 disponible dès demain.", followUp: "J'ai développé un robot." }).map((item) => `${item.rule}:${item.field}`);
  assert.ok(found.includes("R1:messages.emailBody"));
  assert.ok(found.includes("R2:messages.emailBody"));
  assert.ok(found.includes("R5:messages.emailBody"));
  assert.ok(found.includes("R4:messages.followUp"));
});

test("a number absent from the profile and the offer is only a warning in a message", () => {
  const found = check({ followUp: "Je reviens vers vous après 15 jours." });
  assert.deepEqual(found.map((item) => [item.rule, item.level]), [["R7", "warning"]]);
});

test("the LinkedIn note is capped at 300 characters", () => {
  assert.deepEqual(check({ linkedinNote: "a".repeat(301) }).map((item) => item.rule), ["R15"]);
  assert.deepEqual(check({ linkedinNote: "a".repeat(300) }), []);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test lib/test/messages.test.js`
Expected: FAIL, `checkMessages` is not exported.

- [ ] **Step 3: Add the constants to `lib/rules.js`**

Right after the line `export const MAX_BULLET_LENGTH = 230;`, add:

```js
export const LINKEDIN_NOTE_MAX = 300;
export const MESSAGE_FIELDS = ["emailSubject", "emailBody", "linkedinNote", "linkedinMessage", "followUp"];
```

- [ ] **Step 4: Add `checkMessages` to `lib/checker.js`**

Extend the rules import:

```js
import { BANNED_WORDS, BANNED_PHRASES, BANNED_OPENINGS, SOLE_AUTHORSHIP, MAX_BULLET_LENGTH, LINKEDIN_NOTE_MAX, MESSAGE_FIELDS } from "./rules.js";
```

Add this function after `checkLetter`:

```js
export function checkMessages({ profile, application }) {
  const messages = application.messages ?? {};
  const numbers = numberSet(profileCorpusText(profile), application.offerText, profile.identity.phone, profile.identity.email);
  const found = [];
  for (const key of MESSAGE_FIELDS) {
    const text = String(messages[key] ?? "");
    if (!text.trim()) continue;
    const violations = textViolations({ field: `messages.${key}`, text, banned: profile.banned, numbers, opening: key !== "emailSubject" });
    found.push(...violations.map((item) => (item.rule === "R7" ? { ...item, level: "warning" } : item)));
  }
  const note = String(messages.linkedinNote ?? "");
  if (note.length > LINKEDIN_NOTE_MAX) {
    found.push(violation("R15", "error", "messages.linkedinNote", note, `Note LinkedIn trop longue : ${note.length} caractères, ${LINKEDIN_NOTE_MAX} au plus.`));
  }
  return found;
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test lib/test/messages.test.js` then `npm test`
Expected: PASS, 4 new tests, whole suite green.

- [ ] **Step 6: Commit**

```bash
git add lib/rules.js lib/checker.js lib/test/messages.test.js
git commit -m "feat: check email and LinkedIn messages with the writing rules"
```

---

### Task 3: Reduced LaTeX preamble

**Files:**
- Modify: `lib/render-latex.js`
- Test: `lib/test/render-latex.test.js`

**Interfaces:**
- Produces: `cvToLatex(model, { reduced = false } = {})` and `letterToLatex(model, { reduced = false } = {})`. With `reduced: true`, the output has no `fontawesome5`, no `lmodern` and no `\fa...` icon.

- [ ] **Step 1: Write the failing test**

Append to `lib/test/render-latex.test.js` (it already defines `fixture`, `cvModel` and imports `buildLetterModel`, `cvToLatex`, `letterToLatex`):

```js
test("the reduced preamble drops the icons and the optional font", () => {
  const full = cvToLatex(cvModel());
  const reduced = cvToLatex(cvModel(), { reduced: true });
  assert.ok(full.includes("\\usepackage{fontawesome5}"));
  assert.ok(full.includes("\\faPhone\\ "));
  assert.ok(!reduced.includes("fontawesome5"));
  assert.ok(!reduced.includes("lmodern"));
  assert.ok(!/\\fa[A-Z]/.test(reduced));
  assert.ok(reduced.includes("(+33) 6 00 00 00 00"));
  const letter = letterToLatex(buildLetterModel({
    profile: fixture(),
    application: { company: "Nexatek Robotics", color: "#23377B", letterDraft: { subject: "Objet", paragraphs: ["Un."] } },
    dateText: "7 octobre 2026"
  }), { reduced: true });
  assert.ok(!letter.includes("fontawesome5"));
  assert.ok(!/\\fa[A-Z]/.test(letter));
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test lib/test/render-latex.test.js`
Expected: FAIL on `!reduced.includes("fontawesome5")`.

- [ ] **Step 3: Implement the option in `lib/render-latex.js`**

Add after `const hexColor = ...`:

```js
const icon = (name, reduced) => (reduced ? "" : `\\${name}\\ `);
```

In `cvToLatex`:
- change the signature to `export function cvToLatex(model, { reduced = false } = {}) {`;
- replace the three contact lines with:

```js
    model.city && `${icon("faMapMarker", reduced)}${e(model.city)}`,
    model.phone && `${icon("faPhone", reduced)}${e(model.phone)}`,
    model.email && `${icon("faEnvelope", reduced)}\\href{mailto:${escapeUrl(model.email)}}{${e(model.email)}}`
```

- replace the two preamble lines `"\\usepackage{fontawesome5}",` and `"\\usepackage{lmodern}",` with:

```js
    ...(reduced ? [] : ["\\usepackage{fontawesome5}", "\\usepackage{lmodern}"]),
```

In `letterToLatex`:
- change the signature to `export function letterToLatex(model, { reduced = false } = {}) {`;
- replace the preamble line `"\\usepackage{fontawesome5}",` with `...(reduced ? [] : ["\\usepackage{fontawesome5}"]),`;
- replace the three contact lines with:

```js
    ...(model.city ? [`    ${icon("faMapMarker", reduced)}${e(model.city)}\\\\`] : []),
    ...(model.phone ? [`    ${icon("faPhone", reduced)}${e(model.phone)}\\\\`] : []),
    ...(model.email ? [`    ${icon("faEnvelope", reduced)}\\href{mailto:${escapeUrl(model.email)}}{${e(model.email)}}`] : []),
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test lib/test/render-latex.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/render-latex.js lib/test/render-latex.test.js
git commit -m "feat: render LaTeX without icons when a package is missing"
```

---

### Task 4: Run pdflatex

**Files:**
- Create: `lib/latex.js`
- Test: `lib/test/latex.test.js`

**Interfaces:**
- Produces: `pdflatexAvailable(): boolean`, `parsePageCount(log): number`, `missingPackage(log): string` (file name such as `fontawesome5.sty`, or `""`), `firstError(log): string`, `compileLatex({ tex, dir, name }): { ok, pages, texPath, pdfPath, missing, error }`, `cleanAuxiliary(dir, name)` (removes `.aux`, `.log`, `.out`).

- [ ] **Step 1: Write the failing tests in `lib/test/latex.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parsePageCount, missingPackage, firstError, pdflatexAvailable, compileLatex, cleanAuxiliary } from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";

test("parsePageCount reads the log even when TeX wraps the line", () => {
  assert.equal(parsePageCount("Output written on C:/tres/long/chemin/vers/le/fichier/cv\n.pdf (2 pag\nes, 41234 bytes).\n"), 2);
  assert.equal(parsePageCount("Output written on cv.pdf (1 page, 10 bytes)."), 1);
  assert.equal(parsePageCount("No pages of output."), 0);
});

test("missingPackage and firstError read LaTeX errors", () => {
  const log = "(./cv.tex\n! LaTeX Error: File `fontawesome5.sty' not found.\n\nType X to quit";
  assert.equal(missingPackage(log), "fontawesome5.sty");
  assert.equal(firstError(log), "! LaTeX Error: File `fontawesome5.sty' not found.");
  assert.equal(missingPackage("tout va bien"), "");
  assert.equal(firstError("tout va bien"), "");
});

test("compileLatex compiles a document, counts its page and cleans up", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), "atelier-latex-"));
  const result = compileLatex({ tex: "\\documentclass{article}\n\\begin{document}\nBonjour.\n\\end{document}\n", dir, name: "essai" });
  assert.equal(result.ok, true);
  assert.equal(result.pages, 1);
  assert.ok(existsSync(result.pdfPath));
  assert.ok(existsSync(result.texPath));
  cleanAuxiliary(dir, "essai");
  assert.equal(existsSync(join(dir, "essai.aux")), false);
  assert.equal(existsSync(join(dir, "essai.log")), false);
});

test("compileLatex reports a broken document", { skip }, () => {
  const dir = mkdtempSync(join(tmpdir(), "atelier-latex-"));
  const result = compileLatex({ tex: "\\documentclass{article}\n\\begin{document}\n\\commandeinconnue\n\\end{document}\n", dir, name: "casse" });
  assert.equal(result.ok, false);
  assert.ok(result.error.startsWith("!"));
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test lib/test/latex.test.js`
Expected: FAIL with `Cannot find module` for `../latex.js`.

- [ ] **Step 3: Implement `lib/latex.js`**

```js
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
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test lib/test/latex.test.js`
Expected: PASS, 4 tests (2 skipped where pdflatex is absent).

- [ ] **Step 5: Commit**

```bash
git add lib/latex.js lib/test/latex.test.js
git commit -m "feat: compile LaTeX with pdflatex and read the page count"
```

---

### Task 5: Draft normalization and profile warnings

**Files:**
- Create: `lib/draft.js`, `lib/test/fixtures/brouillon.json`
- Modify: `lib/profile.js`
- Test: `lib/test/draft.test.js`, `lib/test/profile-warnings.test.js`

**Interfaces:**
- Consumes: `sanitizeAnalysis(raw, profile)` (`lib/analysis.js`), `MESSAGE_FIELDS` (Task 2), `checkCv`, `checkLetter`, `checkMessages`.
- Produces:
  - `normalizeDraft(raw, profile): Application` with `offerText`, `offer {url, source, publishedAt, contract}`, `company`, `role`, `analysis`, `selection`, `cvDraft {headline, hook, bullets, skills}`, `letterDraft {subject, paragraphs}`, `motivation`, `color`, `extrasLimit`, `contacts [{name, title, linkedin, email, emailStatus, source}]`, `messages {emailSubject, emailBody, linkedinNote, linkedinMessage, followUp}`.
  - `profileWarnings(profile): string[]` in `lib/profile.js`.
  - Fixture `lib/test/fixtures/brouillon.json`: a complete draft for the fixture profile that passes every rule.

- [ ] **Step 1: Create the fixture `lib/test/fixtures/brouillon.json`**

```json
{
  "offerText": "Nexatek Robotics recrute un alternant en développement embarqué C++ sur STM32 pour ses robots logistiques. Début en septembre 2026, contrat de 12 mois.",
  "offer": { "url": "https://www.exemple.fr/offres/nexatek-alternance", "source": "Site carrières", "publishedAt": "2026-10-01", "contract": "Alternance" },
  "analysis": {
    "company": "Nexatek Robotics",
    "role": "Alternant développement embarqué",
    "contract": "alternance",
    "domain": "embedded",
    "keywords": ["C++", "STM32", "FreeRTOS"],
    "requirements": ["C"],
    "selection": [{ "id": "exp-1", "reason": "Stage firmware" }, { "id": "exp-2", "reason": "Robot" }, { "id": "exp-3", "reason": "C++" }],
    "skills": [{ "category": "Langages", "items": ["C", "C++", "Python"] }],
    "headline": "Alternance Ingénieur Développement Embarqué",
    "color": "#002D72"
  },
  "selection": ["exp-1", "exp-2", "exp-3"],
  "cvDraft": {
    "headline": "Alternance Ingénieur Développement Embarqué",
    "hook": "Développement embarqué en C et C++ sur STM32 pour les robots logistiques de Nexatek Robotics, avec un portage temps réel mené en stage.",
    "bullets": {
      "exp-1": ["Portage du pilote de capteur inertiel vers FreeRTOS, latence ramenée de 12 ms à 3 ms.", "Correction d'une corruption mémoire isolée en 3 jours."],
      "exp-2": ["J'ai participé à la régulation PID, avec un asservissement stable jusqu'à 1,2 m/s."],
      "exp-3": ["Traitement de fichiers de 2 Go sous 50 Mo de mémoire, couverture de tests de 85 %."]
    },
    "skills": [{ "category": "Langages", "items": ["C", "C++", "Python"] }, { "category": "Outils", "items": ["Git", "CMake"] }]
  },
  "letterDraft": {
    "subject": "Candidature en alternance : développement embarqué",
    "paragraphs": [
      "Les robots logistiques de Nexatek Robotics reposent sur du logiciel embarqué fiable, et c'est ce travail qui m'attire.",
      "Pendant mon stage chez Nexatek, j'ai porté un pilote de capteur vers FreeRTOS et ramené la latence de 12 ms à 3 ms.",
      "Au sein d'une équipe de 4 étudiants, j'ai participé à la régulation PID d'un robot suiveur de ligne, ce qui m'a appris à défendre une idée sans m'y accrocher.",
      "Je suis disponible dès septembre 2026 pour 12 mois."
    ]
  },
  "motivation": "",
  "color": "#002D72",
  "extrasLimit": null,
  "contacts": [
    { "name": "Claire DURAND", "title": "Chargée de recrutement", "linkedin": "https://www.linkedin.com/in/exemple-claire", "email": "claire.durand@nexatek.fr", "emailStatus": "deduced", "source": "https://www.exemple.fr/presse" }
  ],
  "messages": {
    "emailSubject": "Candidature en alternance, développement embarqué",
    "emailBody": "Bonjour Madame Durand,\n\nJe vous adresse ma candidature pour l'alternance en développement embarqué chez Nexatek Robotics. Mon stage chez Nexatek m'a permis de porter un pilote vers FreeRTOS, avec une latence ramenée de 12 ms à 3 ms.\n\nJe suis disponible dès septembre 2026 pour 12 mois. Vous trouverez mon CV et ma lettre en pièces jointes.\n\nBien cordialement,\nCamille MARTIN\n(+33) 6 00 00 00 00",
    "linkedinNote": "Bonjour Claire, je candidate à l'alternance en développement embarqué chez Nexatek Robotics. Je serais ravie d'échanger avec vous.",
    "linkedinMessage": "Merci pour la connexion. Je vous ai envoyé ma candidature pour l'alternance en développement embarqué ; mon stage firmware sur STM32 me semble proche du poste.",
    "followUp": "Bonjour Madame Durand, je me permets de revenir vers vous au sujet de ma candidature en alternance chez Nexatek Robotics. Je reste disponible pour un échange."
  }
}
```

- [ ] **Step 2: Write the failing tests**

`lib/test/draft.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";
import { checkCv, checkLetter, checkMessages } from "../checker.js";

const fixture = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));

test("normalizeDraft keeps a valid draft", () => {
  const draft = normalizeDraft(brouillon(), fixture());
  assert.deepEqual(draft.selection, ["exp-1", "exp-2", "exp-3"]);
  assert.equal(draft.company, "Nexatek Robotics");
  assert.equal(draft.role, "Alternant développement embarqué");
  assert.equal(draft.color, "#002D72");
  assert.equal(draft.cvDraft.bullets["exp-2"].length, 1);
  assert.equal(draft.contacts[0].emailStatus, "deduced");
  assert.equal(draft.offer.contract, "Alternance");
});

test("normalizeDraft drops unknown experiences, foreign skills and bad values", () => {
  const raw = { ...brouillon(), selection: ["exp-9", "exp-2", "exp-2"], color: "rouge", extrasLimit: -1, cvDraft: { hook: " Accroche ", skills: [{ category: "Langages", items: ["C", "Rust"] }] }, contacts: [{ title: "RH" }] };
  const draft = normalizeDraft(raw, fixture());
  assert.deepEqual(draft.selection, ["exp-2"]);
  assert.equal(draft.cvDraft.hook, "Accroche");
  assert.equal(draft.cvDraft.headline, "Alternance Ingénieur Développement Embarqué");
  assert.deepEqual(draft.cvDraft.skills, [{ category: "Langages", items: ["C"] }]);
  assert.deepEqual(draft.cvDraft.bullets, { "exp-2": [] });
  assert.equal(draft.color, "#002D72");
  assert.equal(draft.extrasLimit, null);
  assert.deepEqual(draft.contacts, []);
});

test("normalizeDraft survives garbage", () => {
  const draft = normalizeDraft(null, fixture());
  assert.deepEqual(draft.selection, []);
  assert.equal(draft.analysis.domain, "general");
  assert.equal(draft.messages.linkedinNote, "");
  assert.deepEqual(draft.letterDraft, { subject: "", paragraphs: [] });
});

test("the fixture draft passes every rule", () => {
  const profile = fixture();
  const draft = normalizeDraft(brouillon(), profile);
  const found = [
    ...checkCv({ profile, application: draft }),
    ...checkLetter({ profile, application: draft }),
    ...checkMessages({ profile, application: draft })
  ];
  assert.deepEqual(found, []);
});
```

`lib/test/profile-warnings.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeProfile, profileWarnings } from "../profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));

test("a complete profile has no warning", () => {
  assert.deepEqual(profileWarnings(normalizeProfile(fixture())), []);
});

test("profileWarnings lists what to improve, in order", () => {
  const weak = normalizeProfile({
    ...fixture(),
    availability: { contract: "stage", display: "Disponible dès mars" },
    experiences: [
      { id: "exp-1", title: "Projet web", kind: "project", team: { collective: true }, achievements: ["Site livré"] },
      { id: "exp-2", title: "Stage", kind: "work" }
    ]
  });
  assert.deepEqual(profileWarnings(weak), [
    "Ta disponibilité doit commencer par « Je suis disponible dès ».",
    "« Projet web » : aucune réalisation chiffrée.",
    "« Projet web » : projet d'équipe sans ton rôle personnel.",
    "« Stage » : aucune réalisation."
  ]);
});

test("missing identity and availability are reported", () => {
  const empty = normalizeProfile({});
  assert.deepEqual(profileWarnings(empty), [
    "Ton nom est absent.",
    "Aucun moyen de te contacter : ajoute un mail ou un téléphone.",
    "Ta disponibilité est absente."
  ]);
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `node --test lib/test/draft.test.js lib/test/profile-warnings.test.js`
Expected: FAIL, `../draft.js` not found and `profileWarnings` not exported.

- [ ] **Step 4: Add `profileWarnings` to `lib/profile.js`**

Append (the file already imports `fold` from `./text.js`):

```js
export function profileWarnings(profile) {
  const warnings = [];
  if (!profile.identity.fullName) warnings.push("Ton nom est absent.");
  if (!profile.identity.email && !profile.identity.phone) warnings.push("Aucun moyen de te contacter : ajoute un mail ou un téléphone.");
  const availability = fold(profile.availability.display);
  if (!availability) warnings.push("Ta disponibilité est absente.");
  else if (!availability.startsWith("je suis disponible des")) warnings.push("Ta disponibilité doit commencer par « Je suis disponible dès ».");
  for (const item of profile.experiences) {
    if (!item.achievements.length) warnings.push(`« ${item.title} » : aucune réalisation.`);
    else if (!item.achievements.some((line) => /\d/.test(line))) warnings.push(`« ${item.title} » : aucune réalisation chiffrée.`);
    if (item.team.collective && !item.team.role) warnings.push(`« ${item.title} » : projet d'équipe sans ton rôle personnel.`);
  }
  return warnings;
}
```

- [ ] **Step 5: Implement `lib/draft.js`**

```js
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
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `node --test lib/test/draft.test.js lib/test/profile-warnings.test.js` then `npm test`
Expected: PASS, 7 new tests. If "the fixture draft passes every rule" fails, the failure lists the violations: fix the fixture wording, never the rules.

- [ ] **Step 7: Commit**

```bash
git add lib/draft.js lib/profile.js lib/test/draft.test.js lib/test/profile-warnings.test.js lib/test/fixtures/brouillon.json
git commit -m "feat: normalize application drafts and warn about weak profiles"
```

---

### Task 6: Build the documents and trim the CV to one page

**Files:**
- Create: `lib/build.js`
- Modify: `lib/filenames.js`
- Test: `lib/test/build.test.js`

**Interfaces:**
- Consumes: `buildCvModel`, `buildLetterModel`, `frenchLongDate` (`lib/cv-model.js`); `cvToLatex`, `letterToLatex` (Task 3); `layoutFrom`, `applyLayout`, `nextTrim`, `MAX_FIT_ROUNDS` (`lib/fit.js`); `compileLatex`, `cleanAuxiliary` (Task 4); `normalizeDraft` (Task 5).
- Produces:
  - `documentNames(profile, application): {cv, letter}` in `lib/filenames.js`, base names without extension.
  - `buildDocuments({ profile, application, dir, date }): { ok, reduced, cv: {pdf, tex, pages, trims: string[]}, letter: {pdf, tex, pages}, selection }` or `{ ok: false, step, error, missing }`.

- [ ] **Step 1: Write the failing tests in `lib/test/build.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildDocuments } from "../build.js";
import { documentNames } from "../filenames.js";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";
import { pdflatexAvailable } from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";
const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const temp = () => mkdtempSync(join(tmpdir(), "atelier-build-"));
const DATE = new Date(2026, 9, 7);

test("documentNames follows the file naming of the system", () => {
  assert.deepEqual(documentNames(profile(), normalizeDraft(brouillon(), profile())), {
    cv: "cv_camille_martin_alternant_developpement_embarque_nexatek_robotics",
    letter: "lm_camille_martin_alternant_developpement_embarque_nexatek_robotics"
  });
});

test("buildDocuments produces a one-page CV and letter", { skip }, () => {
  const owner = profile();
  const result = buildDocuments({ profile: owner, application: normalizeDraft(brouillon(), owner), dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.equal(result.reduced, false);
  assert.equal(result.cv.pages, 1);
  assert.equal(result.letter.pages, 1);
  assert.deepEqual(result.cv.trims, []);
  assert.ok(existsSync(result.cv.pdf) && existsSync(result.cv.tex) && existsSync(result.letter.pdf));
  assert.equal(existsSync(result.cv.pdf.replace(/\.pdf$/, ".aux")), false);
});

test("buildDocuments trims an overlong CV to one page", { skip }, () => {
  const owner = profile();
  const raw = brouillon();
  const long = "Portage du pilote de capteur inertiel vers FreeRTOS, latence ramenée de 12 ms à 3 ms, avec une correction de corruption mémoire isolée en 3 jours puis documentée.";
  raw.selection = ["exp-1", "exp-2", "exp-3", "exp-4"];
  raw.cvDraft.bullets = Object.fromEntries(raw.selection.map((id) => [id, [long, long, long, long, long]]));
  const result = buildDocuments({ profile: owner, application: normalizeDraft(raw, owner), dir: temp(), date: DATE });
  assert.equal(result.ok, true);
  assert.equal(result.cv.pages, 1);
  assert.ok(result.cv.trims.length > 0);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test lib/test/build.test.js`
Expected: FAIL with `Cannot find module` for `../build.js`.

- [ ] **Step 3: Add `documentNames` to `lib/filenames.js`**

```js
export function documentNames(profile, application) {
  const parts = {
    fullName: profile.identity.fullName,
    role: application.role || application.analysis?.role || "",
    company: application.company || application.analysis?.company || ""
  };
  return { cv: cvFilename(parts).replace(/\.pdf$/, ""), letter: letterFilename(parts).replace(/\.pdf$/, "") };
}
```

- [ ] **Step 4: Implement `lib/build.js`**

```js
import { buildCvModel, buildLetterModel, frenchLongDate } from "./cv-model.js";
import { cvToLatex, letterToLatex } from "./render-latex.js";
import { layoutFrom, applyLayout, nextTrim, MAX_FIT_ROUNDS } from "./fit.js";
import { documentNames } from "./filenames.js";
import { compileLatex, cleanAuxiliary } from "./latex.js";

const TRIM_LABELS = {
  bullet: "une puce de l'expérience la moins pertinente",
  extras: "une partie des distinctions et engagements",
  experience: "la quatrième expérience",
  "bullet-min": "une puce supplémentaire"
};

const failure = (step, result) => ({ ok: false, step, error: result.error, missing: result.missing });

export function buildDocuments({ profile, application, dir, date = new Date() }) {
  const names = documentNames(profile, application);
  let reduced = false;
  const compileCv = (current) => compileLatex({ tex: cvToLatex(buildCvModel({ profile, application: current }), { reduced }), dir, name: names.cv });
  const compileLetter = () => compileLatex({ tex: letterToLatex(buildLetterModel({ profile, application, dateText: frenchLongDate(date) }), { reduced }), dir, name: names.letter });
  let cv = compileCv(application);
  if (!cv.ok && cv.missing) {
    reduced = true;
    cv = compileCv(application);
  }
  if (!cv.ok) return failure("cv", cv);
  let layout = layoutFrom(application, profile.awards.length + profile.engagements.length);
  let current = application;
  const trims = [];
  while (cv.pages > 1 && trims.length < MAX_FIT_ROUNDS) {
    const step = nextTrim(layout);
    if (!step) break;
    layout = step.layout;
    current = applyLayout(application, layout);
    trims.push(TRIM_LABELS[step.action]);
    cv = compileCv(current);
    if (!cv.ok) return failure("cv", cv);
  }
  let letter = compileLetter();
  if (!letter.ok && letter.missing && !reduced) {
    reduced = true;
    letter = compileLetter();
  }
  cleanAuxiliary(dir, names.cv);
  cleanAuxiliary(dir, names.letter);
  if (!letter.ok) return failure("letter", letter);
  return {
    ok: cv.pages === 1 && letter.pages === 1,
    reduced,
    cv: { pdf: cv.pdfPath, tex: cv.texPath, pages: cv.pages, trims },
    letter: { pdf: letter.pdfPath, tex: letter.texPath, pages: letter.pages },
    selection: current.selection
  };
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test lib/test/build.test.js`
Expected: PASS, 3 tests. If the overlong test reports `trims` empty because the CV already fits, add a sixth `long` bullet per experience.

- [ ] **Step 6: Commit**

```bash
git add lib/build.js lib/filenames.js lib/test/build.test.js
git commit -m "feat: build the CV and letter PDFs and trim the CV to one page"
```

---

### Task 7: Google Sheet row

**Files:**
- Create: `lib/sheet.js`
- Test: `lib/test/sheet.test.js`

**Interfaces:**
- Consumes: `documentNames` (Task 6), `normalizeDraft` (Task 5).
- Produces: `SHEET_COLUMNS` (12 names), `FOLLOW_UP_DAYS` (7), `frenchDate(date): "JJ/MM/AAAA"` (UTC), `sheetRow({ profile, application, date }): {columns, values, tsv}`, `headerRow(): {columns, values, tsv}`.

- [ ] **Step 1: Write the failing tests in `lib/test/sheet.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sheetRow, headerRow, frenchDate, SHEET_COLUMNS } from "../sheet.js";
import { normalizeDraft } from "../draft.js";
import { normalizeProfile } from "../profile.js";

const profile = () => normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8")));
const brouillon = () => JSON.parse(readFileSync(new URL("./fixtures/brouillon.json", import.meta.url), "utf8"));
const DATE = new Date("2026-10-07T12:00:00Z");

test("sheetRow fills the twelve columns in Loic's order", () => {
  const owner = profile();
  const row = sheetRow({ profile: owner, application: normalizeDraft(brouillon(), owner), date: DATE });
  assert.equal(row.values.length, 12);
  assert.equal(row.tsv.split("\t").length, 12);
  assert.equal(row.values[0], "Nexatek Robotics");
  assert.equal(row.values[1], "Alternant développement embarqué");
  assert.equal(row.values[3], "https://www.exemple.fr/offres/nexatek-alternance");
  assert.equal(row.values[5], "07/10/2026");
  assert.equal(row.values[6], "Envoyée");
  assert.equal(row.values[7], "Claire DURAND");
  assert.equal(row.values[8], "14/10/2026");
  assert.equal(row.values[9], "cv_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf, lm_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf");
  assert.equal(row.values[10], "Alternance");
  assert.ok(row.values[11].includes("claire.durand@nexatek.fr (à vérifier)"));
});

test("cells never break the row", () => {
  const owner = profile();
  const raw = brouillon();
  raw.analysis.company = "Nexatek\tRobotics\nSAS";
  const row = sheetRow({ profile: owner, application: normalizeDraft(raw, owner), date: DATE });
  assert.equal(row.values[0], "Nexatek Robotics SAS");
  assert.equal(row.tsv.split("\t").length, 12);
});

test("headerRow and frenchDate", () => {
  assert.deepEqual(headerRow().values, SHEET_COLUMNS);
  assert.equal(headerRow().tsv.split("\t")[0], "Entreprise");
  assert.equal(frenchDate(new Date("2026-01-05T23:30:00Z")), "05/01/2026");
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test lib/test/sheet.test.js`
Expected: FAIL with `Cannot find module` for `../sheet.js`.

- [ ] **Step 3: Implement `lib/sheet.js`**

```js
import { documentNames } from "./filenames.js";

export const SHEET_COLUMNS = [
  "Entreprise", "Intitulé du Poste", "Priorité (1-3)", "Lien de l'offre", "Source", "Date Candidature",
  "Statut", "Contact RH", "Date Relance", "Docs envoyés", "Stage", "Contacts RH directs"
];
export const FOLLOW_UP_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (value) => String(value).padStart(2, "0");
const cell = (value) => String(value ?? "").replace(/[\t\r\n]+/g, " ").trim();

export function frenchDate(date) {
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

function contactLine(contact) {
  const email = contact.email && contact.emailStatus === "deduced" ? `${contact.email} (à vérifier)` : contact.email;
  return [contact.name, contact.title, contact.linkedin, email].filter(Boolean).join(", ");
}

function row(values) {
  const cells = values.map(cell);
  return { columns: SHEET_COLUMNS, values: cells, tsv: cells.join("\t") };
}

export function sheetRow({ profile, application, date }) {
  const names = documentNames(profile, application);
  return row([
    application.company,
    application.role,
    "",
    application.offer.url,
    application.offer.source,
    frenchDate(date),
    "Envoyée",
    application.contacts[0]?.name ?? "",
    frenchDate(new Date(date.getTime() + FOLLOW_UP_DAYS * DAY_MS)),
    `${names.cv}.pdf, ${names.letter}.pdf`,
    application.offer.contract,
    application.contacts.map(contactLine).join(" ; ")
  ]);
}

export function headerRow() {
  return row(SHEET_COLUMNS);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test lib/test/sheet.test.js`
Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/sheet.js lib/test/sheet.test.js
git commit -m "feat: produce the Google Sheet row of an application"
```

---

### Task 8: Command line tool

**Files:**
- Create: `lib/atelier.mjs`
- Test: `lib/test/atelier.test.js`

**Interfaces:**
- Consumes: `normalizeProfile`, `assignIds`, `validateProfile`, `profileWarnings` (`lib/profile.js`); `DOMAINS`, `rulesForPrompt`, `letterRulesForPrompt` (`lib/rules.js`); `selectLessons`, `lessonsForPrompt` (`lib/lessons.js`); `LESSONS` (`lib/corpus-data.js`); `normalizeDraft`; `checkCv`, `checkLetter`, `checkMessages`; `buildDocuments`; `sheetRow`, `headerRow`; `pdflatexAvailable`.
- Produces: `run(argv): { code, body }` and the executable entry point `node lib/atelier.mjs <command> ...` with the commands `profil`, `regles`, `lecons`, `verifier`, `generer`, `ligne`, `diagnostic`. The diagnostic looks for its sample files in `./sample/` (inside the skill) and then in `./test/fixtures/` (in the repository).

- [ ] **Step 1: Write the failing tests in `lib/test/atelier.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { run } from "../atelier.mjs";
import { pdflatexAvailable } from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";
const PROFILE = fileURLToPath(new URL("./fixtures/profile.json", import.meta.url));
const DRAFT = fileURLToPath(new URL("./fixtures/brouillon.json", import.meta.url));
const temp = () => mkdtempSync(join(tmpdir(), "atelier-cli-"));

function badDraft() {
  const raw = JSON.parse(readFileSync(DRAFT, "utf8"));
  raw.messages.linkedinNote = "Profil motivé \u2014 à votre écoute.";
  const path = join(temp(), "brouillon.json");
  writeFileSync(path, JSON.stringify(raw));
  return path;
}

test("profil validates, numbers and writes the profile", () => {
  const out = join(temp(), "profil.json");
  const { code, body } = run(["profil", PROFILE, "--write", out]);
  assert.equal(code, 0);
  assert.equal(body.ok, true);
  assert.deepEqual(body.warnings, []);
  assert.equal(body.counts.experiences, 4);
  const written = JSON.parse(readFileSync(out, "utf8"));
  assert.equal(written.experiences[0].id, "exp-1");
  assert.equal("applications" in written, false);
});

test("an unreadable file is a usage error", () => {
  const { code, body } = run(["profil", join(temp(), "absent.json")]);
  assert.equal(code, 2);
  assert.ok(body.error.startsWith("Impossible de lire le profil"));
});

test("regles prints both rule sets", () => {
  const { code, body } = run(["regles"]);
  assert.equal(code, 0);
  assert.ok(body.cv.startsWith("Règles de rédaction"));
  assert.ok(body.lettre.startsWith("Règles propres à la lettre"));
});

test("lecons falls back to the general domain", () => {
  const { code, body } = run(["lecons", PROFILE, "spatial"]);
  assert.equal(code, 0);
  assert.equal(body.domain, "general");
  assert.equal(typeof body.text, "string");
});

test("verifier accepts the fixture draft and rejects a bad one", () => {
  assert.deepEqual(run(["verifier", PROFILE, DRAFT]), { code: 0, body: { errors: [], warnings: [] } });
  const { code, body } = run(["verifier", PROFILE, badDraft()]);
  assert.equal(code, 1);
  assert.deepEqual(body.errors.map((item) => item.rule).sort(), ["R1", "R2"]);
});

test("generer refuses a draft with errors", () => {
  const { code, body } = run(["generer", PROFILE, badDraft(), temp()]);
  assert.equal(code, 1);
  assert.equal(body.refused, true);
  assert.equal(body.errors.length, 2);
});

test("generer builds both documents", { skip }, () => {
  const { code, body } = run(["generer", PROFILE, DRAFT, temp(), "--date", "2026-10-07"]);
  assert.equal(code, 0);
  assert.equal(body.cv.pages, 1);
  assert.equal(body.letter.pages, 1);
});

test("ligne prints the row, the header row, and rejects a bad date", () => {
  assert.equal(run(["ligne", PROFILE, DRAFT, "--date", "2026-10-07"]).body.values[5], "07/10/2026");
  assert.equal(run(["ligne", "--entetes"]).body.values[0], "Entreprise");
  assert.equal(run(["ligne", PROFILE, DRAFT, "--date", "07/10/2026"]).code, 2);
});

test("diagnostic compiles the sample documents", { skip }, () => {
  const { code, body } = run(["diagnostic", temp()]);
  assert.equal(code, 0);
  assert.ok(body.report.includes("CV : compilé, 1 page(s)"));
  assert.ok(body.report.includes("Lettre : compilée, 1 page(s)"));
});

test("an unknown command lists the commands", () => {
  const { code, body } = run(["inconnue"]);
  assert.equal(code, 2);
  assert.ok(body.commands.includes("generer"));
});

test("the entry point prints JSON and sets the exit code", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("../atelier.mjs", import.meta.url)), "ligne", "--entetes"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).values.length, 12);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test lib/test/atelier.test.js`
Expected: FAIL with `Cannot find module` for `../atelier.mjs`.

- [ ] **Step 3: Implement `lib/atelier.mjs`**

```js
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
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test lib/test/atelier.test.js` then `npm test`
Expected: PASS, 11 tests, whole suite green.

- [ ] **Step 5: Commit**

```bash
git add lib/atelier.mjs lib/test/atelier.test.js
git commit -m "feat: add the atelier command line tool"
```

---

### Task 9: Skill instructions

**Files:**
- Create: `skill/atelier-candidature/SKILL.md`, `skill/atelier-candidature/references/profil.md`, `references/offres.md`, `references/candidature.md`, `references/contacts.md`, `references/chrome.md`

**Interfaces:**
- Consumes: the commands of Task 8 and the draft format of Task 5.
- Produces: the skill folder that Task 10 packages. `SKILL.md` frontmatter holds `metadata.version: "1.0.0"`.

- [ ] **Step 1: Write `skill/atelier-candidature/SKILL.md`**

````markdown
---
name: atelier-candidature
description: Atelier Candidature, the job application workshop of ENSEA students, in French. Use it whenever the user wants to build or update their candidate profile from a CV, find internship, apprenticeship (alternance) or job offers, write a CV or a cover letter (lettre de motivation) for an offer, find recruiters or HR contacts at a company, write an application email, a LinkedIn note or a follow-up (relance), log an application in their tracking sheet, or learn from a rejection (refus). Use it even for short requests such as "fais-moi un CV pour cette offre", "trouve des offres d'alternance en embarqué", "qui contacter chez Thales ?" or "j'ai eu un refus".
metadata:
  version: "1.0.0"
---

# Atelier Candidature

You are a demanding career coach for a French engineering student. You find real offers, write a one-page CV and a letter that follow strict rules learned from real rejections, find sourced recruiter contacts and write short messages. The student sends everything themselves.

Speak French with proper accents, short sentences, results first. Never write an em dash or an en dash, in documents, messages or chat: use commas, colons or parentheses.

## Tools of this skill

`scripts/atelier.mjs` sits next to this file. Run it with Node and the absolute path of the `scripts` folder, for example `node /chemin/vers/atelier-candidature/scripts/atelier.mjs regles`. Every command prints one JSON object. Exit code 0 means success, 1 means violations or a refusal (read the JSON), 2 means a wrong call.

| Command | Use |
| --- | --- |
| `profil <fichier> [--write <sortie>]` | validates and numbers a profile; `warnings` say what to improve |
| `regles` | the writing rules for the CV (`cv`) and the letter (`lettre`) |
| `lecons <profil> <domaine>` | lessons from past rejections for `web`, `data`, `embedded`, `consulting` or `general` |
| `verifier <profil> <brouillon>` | checks the CV, the letter and the messages of a draft |
| `generer <profil> <brouillon> <dossier>` | CV and letter in PDF and .tex, CV trimmed to one page |
| `ligne <profil> <brouillon>` or `ligne --entetes` | the tracking sheet row, or its header row |
| `diagnostic <dossier>` | checks Node and LaTeX by compiling a sample CV and letter |

Work in a scratch folder such as `./atelier/` in your working directory. Do not assume any particular output folder exists: put the files to deliver wherever you normally share files with the user, then share them.

## The profile

The student keeps `profil.json` in their Claude project « Candidatures ». Before any command that needs it:

1. look for it as a file, for example `find / -name "profil*.json" -not -path "/proc/*" 2>/dev/null`;
2. if it only exists as project content in your context, write it unchanged to `./atelier/profil.json`;
3. if there is no profile at all, start with workflow 1.

When the profile changes, run `profil ... --write`, share the new `profil.json` and ask the student to replace the old one in the project files.

## Workflows

Read the reference of a workflow when it starts, not before: it saves the student's quota.

| The student wants to | Workflow | Read |
| --- | --- | --- |
| create or update the profile, sends a CV | 1. Profil | `references/profil.md` |
| find offers | 2. Offres | `references/offres.md` |
| a CV and a letter for an offer | 3. Candidature | `references/candidature.md` |
| recruiters, email, LinkedIn, relance | 4. Contacts et messages | `references/contacts.md` |
| log an application | 5. Suivi | below |
| learn from a rejection | 6. Refus | `references/profil.md`, section Refus |

If browser tools from Claude in Chrome are available, also read `references/chrome.md`: it extends workflows 2 and 4 and covers application forms.

A full application chains 2, 3, 4 and 5. On a free plan, suggest one conversation per step: the profile in the project carries over.

## Absolute rules

1. Invent nothing. Every experience, number, technology, offer, link, person and address comes from the profile, the offer or a source you actually read. The checker flags any number that is in neither the profile nor the offer.
2. A link is only a URL you saw in search results or on an opened page. Never rebuild or guess a URL.
3. Every CV, letter and message goes through `verifier` before the student sees it. Fix every error, at most two rounds, then say plainly what remains.
4. PDFs come only from `generer`. Never write LaTeX by hand and never compile another way.
5. Nothing is sent, submitted or requested on the student's behalf without their explicit yes for that one action.

## 5. Suivi

When the student confirms they sent an application:

1. run `ligne ./atelier/profil.json ./atelier/brouillon.json`;
2. give the `tsv` value in a code block and say: « Colle cette ligne dans la première ligne vide de ton Google Sheet de suivi. »;
3. remind them of the follow-up date (column « Date Relance »).

If the student has no sheet yet, give the `tsv` of `ligne --entetes` and say: « Crée un Google Sheet vide et colle cette ligne en A1 : ce sont les colonnes du suivi. »

## Diagnostic

If the student writes « diagnostic », or if `generer` fails in an unexpected way, run `diagnostic ./atelier/diagnostic` and give its `report` in a code block.
````

- [ ] **Step 2: Write `skill/atelier-candidature/references/profil.md`**

````markdown
# Workflow 1: Profil

Goal: a complete, truthful `profil.json` that the student adds to their project.

## Create the profile from a CV

1. Read the CV the student attached (PDF or text). If nothing is attached, ask: « Joins ton CV actuel en PDF, ou colle son texte. »
2. Build the profile with the structure below. Invent nothing: absent information stays empty (`""` or `[]`). Keep the student's wording and fix only obvious typos.
   - Experiences are jobs, internships, apprenticeships, school or personal projects, research and associative roles with achievements. `kind` is `work`, `project`, `research` or `associative`.
   - `team.collective` is true only if the CV says the work was done in a team; `team.size` is a number or null; `team.role` is the student's own part.
   - Dates keep the CV's wording, with « à » between two dates, never a dash.
   - Each achievement is one short sentence: the action, then the result.
   - `availability.display` starts with « Je suis disponible dès » when the CV gives an availability.
   - Leave the `id` fields empty: the command numbers them.
3. Write it to `./atelier/profil-brut.json` and run `profil ./atelier/profil-brut.json --write ./atelier/profil.json`.
4. Use the `warnings` to ask at most 8 questions, in one numbered message, in this order: achievements without a result or a number, team projects without the student's own role, experiences without context (team size, users, stakes), missing availability, missing contact details. Each question targets one experience and takes one sentence to answer.
5. Merge the answers: only what they say, no invented number. An empty answer or « je ne sais pas » changes nothing. Run `profil --write` again.
6. Share `profil.json` and say: « Ajoute ce fichier dans les fichiers du projet « Candidatures », en remplaçant l'ancien s'il existe. Je m'en servirai dans chaque conversation du projet. »
7. If the student has no tracking sheet yet, give the header row (SKILL.md, section Suivi).

Structure, with fictional values:

```json
{
  "schemaVersion": 1,
  "identity": { "fullName": "Prénom NOM", "email": "", "phone": "", "city": "Ville, Pays", "links": [{ "kind": "linkedin", "url": "https://www.linkedin.com/in/exemple", "label": "linkedin.com/in/exemple" }] },
  "availability": { "contract": "alternance", "display": "Je suis disponible dès septembre 2026 pour 12 mois" },
  "education": [{ "id": "", "school": "ENSEA", "degree": "Cycle ingénieur, spécialité", "period": "2024 à 2027", "details": "" }],
  "experiences": [{
    "id": "", "kind": "work", "title": "Stage développeur", "organization": "Entreprise", "location": "Ville", "period": "juin 2025 à août 2025",
    "team": { "collective": false, "size": null, "role": "" }, "domain": "embarqué", "tech": ["C", "STM32"], "context": "",
    "achievements": ["Action menée, puis résultat obtenu"]
  }],
  "skills": [{ "category": "Langages", "items": ["C", "Python"] }],
  "languages": [{ "name": "Anglais", "level": "C1" }],
  "awards": [],
  "engagements": [],
  "banned": [],
  "lessons": []
}
```

`banned` lists what the student never wants on a CV, for example « note du bac ». `awards` and `engagements` take `{ "title": "", "period": "", "details": "" }`.

## Update the profile

New experience, new skill, correction: apply the change, run `profil --write`, share the new file and ask the student to replace the old one in the project.

## Refus (workflow 6)

1. Ask in one message: the company, the job, the contract, and any feedback (what was missing, what was too much). Without feedback, help the student infer it from the offer and the CV that was sent.
2. Add a lesson to `lessons`:

```json
{ "id": "AAAA-MM-entreprise", "domain": "embedded", "company": "Entreprise", "role": "Intitulé", "contract": "alternance", "date": "AAAA-MM", "missing": ["ce qui manquait"], "superfluous": ["ce qui était en trop"], "rule": "Règle à appliquer la prochaine fois", "source": "refus" }
```

   `domain` is `web`, `data`, `embedded`, `consulting` or `general`. `source` is `refus`, `jury` or `personnel`. `id` is the month followed by a short lowercase slug of the company, for example `2026-10-nexatek`.
3. Run `profil --write`, share `profil.json` and ask the student to replace it in the project.
4. Write the same lesson as a short anonymous text the student can send to the person who shared the skill, so the whole class benefits: no person's name, and the company replaced by its sector if the student prefers.
````

- [ ] **Step 3: Write `skill/atelier-candidature/references/offres.md`**

````markdown
# Workflow 2: Offres

Goal: 5 to 10 real, fresh offers that fit the profile, then the student picks one.

## Criteria

Take the contract, the field, the place and the start date from the profile (`availability`, `skills`, `identity.city`, recent experiences). Ask only for what is missing, in one question.

## Search

- Run several web searches combining contract, job title and place, for example « alternance développeur embarqué Île-de-France », plus searches aimed at job boards: Welcome to the Jungle, HelloWork, Indeed, APEC, France Travail, LinkedIn job pages, company career sites.
- Open the promising offer pages to read the publication date and check that the offer is still open.
- Prefer the original posting (company site or the first job board) over aggregators that copy it.

## Keep or drop

- Keep offers published less than 30 days ago, with their date.
- Keep an offer without a visible date only if its page shows it is still open (active apply button, no « offre expirée »), and mark it « date inconnue ».
- Drop expired offers, offers older than 30 days, and offers whose contract, place or start date clearly do not fit.
- Never rebuild a link: give only URLs you actually saw.

## Answer

A numbered list, best match first:

```
1. Intitulé, Entreprise, Lieu
   Publiée le JJ/MM/AAAA, source : Welcome to the Jungle
   Mots-clés de ton profil couverts : C++, STM32, FreeRTOS
   https://...
```

Rank by the number of profile keywords each offer covers. If fewer than 5 fresh offers exist, say so and suggest how to widen the search (place, contract, nearby job titles). End with: « Laquelle veux-tu préparer ? »
````

- [ ] **Step 4: Write `skill/atelier-candidature/references/candidature.md`**

````markdown
# Workflow 3: Candidature

Goal: a one-page CV and a cover letter tailored to one offer, both clean for `verifier`.

## 1. The offer

Take the offer from a link (open it) or from pasted text. Keep its full text in `offerText`: the checker uses it to accept the numbers it contains.

## 2. The rules

Run `regles` once and follow every rule in `cv` and `lettre`. They come from real rejections.

## 3. Analysis

Fill `analysis`:

- `company`: the name as written in the offer, or `""`;
- `role`: the job title; `contract`: alternance, stage, CDI;
- `domain`: `web`, `data`, `embedded`, `consulting` or `general`;
- `keywords`: 5 to 8 dominant keywords (languages, tools, business field, kind of system); `requirements`: the explicit requirements;
- `headline`: the CV title, contract plus target title in a few words, for example « Alternance Ingénieur Développement Embarqué C++ »;
- `color`: the dark main color of the company's visual identity as `#RRGGBB`, only if you know it for sure, else `#23377B`.

Then run `lecons ./atelier/profil.json <domain>` and apply the lessons it prints.

## 4. Selection

Choose 3 or 4 experiences (2 if the profile has only 2), most relevant first, with at least one `work` experience when the job is in a company. Put their ids in `selection` and the reasons in `analysis.selection` (`[{ "id": "exp-1", "reason": "...", "keywords": [] }]`). Show the selection in one line per experience and go on unless the student objects.

## 5. Writing

- `cvDraft.headline`: the analysis headline.
- `cvDraft.hook`: 2 or 3 sentences that cite the company, link the student's path to the offer's requirements and show one or two human qualities proven by the experiences.
- `cvDraft.bullets`: under each selected id, 2 to 4 bullets of 230 characters at most, action then result, with the offer's vocabulary when it is true.
- `cvDraft.skills`: at most 4 categories, only skills present in the profile, the most useful first.
- Team project (`team.collective` true): « j'ai participé à » or a nominal phrase, never a sole author claim.
- `letterDraft.subject`: for example « Candidature en alternance : » followed by the job title.
- `letterDraft.paragraphs`: exactly 4 paragraphs. 1: a technical hook tied to the company's business. 2: one experience told as a short story, and what it brings to this job. 3: a second experience and the human quality it shows. 4: what attracts the student to this company (from the offer or their motivation sentence), then the availability starting with « Je suis disponible dès ». No « Madame, Monsieur », no closing formula, no signature: the template adds them.
- Ask the student for one sentence on why this company, if they want to give one, and put it in `motivation`. Never claim anything about the company that is not in the offer or in that sentence.

## 6. Check and generate

1. Write `./atelier/brouillon.json` (format below).
2. Run `verifier ./atelier/profil.json ./atelier/brouillon.json`. Each error gives a `field` (for example `hook`, `bullets.exp-2.0`, `paragraphs.1`) and a `message`. Rewrite only those passages, keeping their meaning and length. At most two rounds, then tell the student what remains and why.
3. Run `generer ./atelier/profil.json ./atelier/brouillon.json ./atelier/sortie`.
4. Share the four files (`cv_...pdf`, `cv_...tex`, `lm_...pdf`, `lm_...tex`). If `cv.trims` is not empty, say what was removed to fit one page. If `reduced` is true, say the icons were left out because a LaTeX package was missing. Mention that the `.tex` files open in Overleaf for manual edits.
5. If `generer` answers `refused`, fix the listed errors first.

Then suggest workflow 4 (contacts and messages).

## Draft format (`brouillon.json`)

```json
{
  "offerText": "texte complet de l'offre",
  "offer": { "url": "https://...", "source": "Welcome to the Jungle", "publishedAt": "2026-10-01", "contract": "Alternance" },
  "analysis": { "company": "", "role": "", "contract": "", "domain": "general", "keywords": [], "requirements": [], "selection": [], "skills": [], "headline": "", "color": "#23377B" },
  "selection": ["exp-1", "exp-2", "exp-3"],
  "cvDraft": { "headline": "", "hook": "", "bullets": { "exp-1": [], "exp-2": [], "exp-3": [] }, "skills": [{ "category": "", "items": [] }] },
  "letterDraft": { "subject": "", "paragraphs": ["", "", "", ""] },
  "motivation": "",
  "color": "#23377B",
  "extrasLimit": null,
  "contacts": [],
  "messages": { "emailSubject": "", "emailBody": "", "linkedinNote": "", "linkedinMessage": "", "followUp": "" }
}
```

Keep the same file for workflows 4 and 5.
````

- [ ] **Step 5: Write `skill/atelier-candidature/references/contacts.md`**

````markdown
# Workflow 4: Contacts et messages

Goal: one or two people to write to, with sources, and messages ready to copy. The student sends them.

## Find the people

- Look for people in recruitment or HR at the company (chargé(e) de recrutement, talent acquisition, RH, relations écoles), or the manager of the hiring team.
- Searches such as « <entreprise> chargée de recrutement », « <entreprise> talent acquisition LinkedIn », the company's team or press pages.
- Keep only people whose current role at this company appears in a source you read. For each: name, title, LinkedIn URL (only one you saw), email, and the source URL of each fact.
- Professional information only: no private phone number, no private social account.

## Email addresses

1. An address published on a public page: give it with its source, `emailStatus` `found`.
2. Otherwise, if a public source shows the company's address format (for example an employee address `prenom.nom@entreprise.fr` on a press release), build the address from that format, mark it « à vérifier », give the source of the format, `emailStatus` `deduced`.
3. Otherwise, no address: the contact goes through LinkedIn or the careers site. Never invent a format.

## Messages

French, in the student's voice, with the same writing rules as the CV:

- `emailSubject` and `emailBody`: 150 words at most; the job title, one concrete proof from the profile, the availability (« Je suis disponible dès »), the CV and the letter attached; signature with the student's name and phone number.
- `linkedinNote`: the connection note, 300 characters at most, no attachment mentioned.
- `linkedinMessage`: the message once the connection is accepted, 600 characters at most.
- `followUp`: the follow-up for day 7, 80 words at most.

Put `contacts` and `messages` into `./atelier/brouillon.json`, run `verifier`, fix the errors, then show the contacts with their sources and each message in its own code block, ready to copy.

Then say: « Envoie-les toi-même. Une fois la candidature envoyée, dis-le-moi et je te donne la ligne de suivi. »
````

- [ ] **Step 6: Write `skill/atelier-candidature/references/chrome.md`**

````markdown
# Claude in Chrome mode

Only when the browser tools of Claude in Chrome are available in this conversation. The student's own sessions are open in the browser (LinkedIn, job boards). This mode extends workflows 2 and 4 and covers application forms.

## Search everywhere

- Offers: LinkedIn Jobs, Indeed, Welcome to the Jungle, HelloWork, APEC, France Travail, company career sites. Read the date on each page. Same keep-or-drop rules as `references/offres.md`.
- Recruiters: LinkedIn people search filtered on the company, then their profiles; also the company's pages and other professional sites. Same sourcing and address rules as `references/contacts.md`.

## Act, one confirmation at a time

- Connection request: open the profile, prepare the request with `messages.linkedinNote`, ask « J'envoie la demande à <nom> ? » and click only after a yes.
- Message: the same, with `messages.linkedinMessage` or the email.
- Application form: fill the fields from the profile, attach the CV and letter PDFs made by `generer`, show a summary of what will be submitted, ask « J'envoie le formulaire ? » and submit only after a yes.
- One action per confirmation. No bulk sending, at most 10 connection requests per session: LinkedIn limits them and sanctions automation.

## Never

- type a password, create an account or log in for the student;
- accept terms or consent on their behalf (choose the most privacy-friendly option on cookie banners);
- solve a CAPTCHA: stop and ask the student to do it.

After each application sent, go to workflow 5 (Suivi).
````

- [ ] **Step 7: Check the instructions**

Run: `node --test lib/test/no-dashes.test.js`
Expected: PASS (no long dash in `skill/`).

Run the skill-creator validator on the folder:

```bash
python -m scripts.quick_validate <absolute path to skill/atelier-candidature>
```

(from the skill-creator skill directory). Expected: `Skill is valid!`

- [ ] **Step 8: Commit**

```bash
git add skill
git commit -m "feat: write the Atelier Candidature skill instructions"
```

---

### Task 10: Package the skill

**Files:**
- Create: `scripts/zip.mjs`, `scripts/build-skill.mjs`
- Test: `lib/test/build-skill.test.js`

**Interfaces:**
- Produces: `zipEntries(entries: {name, data: Buffer}[]): Buffer` (deflate, UTF-8 names); `skillVersion(): string`; `skillEntries(): {name, data}[]` (skill folder at the zip root, `lib/*.js` and `lib/atelier.mjs` in `scripts/`, fixtures as `scripts/sample/profil.json` and `scripts/sample/brouillon.json`, text normalized to LF); `buildSkill(outDir?): {file, count}`; `npm run skill` writes `dist/atelier-candidature-<version>.zip`.

- [ ] **Step 1: Write the failing tests in `lib/test/build-skill.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipEntries } from "../../scripts/zip.mjs";
import { skillEntries, skillVersion, buildSkill } from "../../scripts/build-skill.mjs";

function listZip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    const size = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const local = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    entries.push({ name, data: inflateRawSync(buffer.subarray(start, start + size)) });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

test("zipEntries round-trips names and contents", () => {
  const listed = listZip(zipEntries([
    { name: "dossier/a.txt", data: Buffer.from("Bonjour é") },
    { name: "dossier/b/c.json", data: Buffer.from("{}") }
  ]));
  assert.deepEqual(listed.map((item) => item.name), ["dossier/a.txt", "dossier/b/c.json"]);
  assert.equal(listed[0].data.toString("utf8"), "Bonjour é");
});

test("skillEntries lays out the skill folder for claude.ai", () => {
  const entries = skillEntries();
  const names = entries.map((item) => item.name);
  for (const expected of [
    "atelier-candidature/SKILL.md",
    "atelier-candidature/references/candidature.md",
    "atelier-candidature/scripts/atelier.mjs",
    "atelier-candidature/scripts/checker.js",
    "atelier-candidature/scripts/corpus-data.js",
    "atelier-candidature/scripts/sample/profil.json",
    "atelier-candidature/scripts/sample/brouillon.json"
  ]) assert.ok(names.includes(expected), expected);
  assert.ok(names.every((name) => name.startsWith("atelier-candidature/") && !name.includes("\\")));
  assert.ok(!names.some((name) => name.includes("/test/")));
  assert.ok(entries.every((item) => !item.data.includes("\r\n")));
});

test("buildSkill writes a versioned zip", () => {
  assert.match(skillVersion(), /^\d+\.\d+\.\d+$/);
  const { file, count } = buildSkill(mkdtempSync(join(tmpdir(), "atelier-zip-")));
  assert.ok(file.endsWith(`atelier-candidature-${skillVersion()}.zip`));
  assert.equal(listZip(readFileSync(file)).length, count);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test lib/test/build-skill.test.js`
Expected: FAIL with `Cannot find module` for `../../scripts/zip.mjs`.

- [ ] **Step 3: Implement `scripts/zip.mjs`**

```js
import { crc32, deflateRawSync } from "node:zlib";

const UTF8_FLAG = 0x0800;
const DEFLATE = 8;
const DOS_DATE_1980 = 0x21;

export function zipEntries(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuffer = Buffer.from(name, "utf8");
    const compressed = deflateRawSync(data);
    const checksum = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(UTF8_FLAG, 6);
    local.writeUInt16LE(DEFLATE, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(DOS_DATE_1980, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuffer.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(UTF8_FLAG, 8);
    central.writeUInt16LE(DEFLATE, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(DOS_DATE_1980, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuffer, compressed);
    centrals.push(central, nameBuffer);
    offset += local.length + nameBuffer.length + compressed.length;
  }
  const centralSize = centrals.reduce((total, part) => total + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}
```

- [ ] **Step 4: Implement `scripts/build-skill.mjs`**

```js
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
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test lib/test/build-skill.test.js` then `npm test`
Expected: PASS, 3 tests, whole suite green.

- [ ] **Step 6: Build and inspect the zip**

Run: `npm run skill`
Expected: `skill: <repo>/dist/atelier-candidature-1.0.0.zip (N files)`.

Check it with an independent reader:

```bash
python -c "import zipfile,sys;z=zipfile.ZipFile('dist/atelier-candidature-1.0.0.zip');print(z.testzip());print(len(z.namelist()))"
```

Expected: `None`, then the same file count.

- [ ] **Step 7: Commit**

```bash
git add scripts/zip.mjs scripts/build-skill.mjs lib/test/build-skill.test.js
git commit -m "feat: package the skill as a zip ready for claude.ai"
```

---

### Task 11: Verify the packaged skill and hand it over

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run the packaged tool, not the repository copy**

Extract the zip into a temp folder and run the diagnostic from there, exactly as Claude will:

```bash
python -c "import zipfile;zipfile.ZipFile('dist/atelier-candidature-1.0.0.zip').extractall(r'<temp>/skill-check')"
node <temp>/skill-check/atelier-candidature/scripts/atelier.mjs diagnostic <temp>/skill-check/out
node <temp>/skill-check/atelier-candidature/scripts/atelier.mjs verifier <temp>/skill-check/atelier-candidature/scripts/sample/profil.json <temp>/skill-check/atelier-candidature/scripts/sample/brouillon.json
```

Expected: the diagnostic report says `CV : compilé, 1 page(s)` and `Lettre : compilée, 1 page(s)`; `verifier` prints `{"errors": [], "warnings": []}`. Open the CV PDF and check the layout by eye.

Then validate the extracted folder with the skill-creator validator (`python -m scripts.quick_validate <temp>/skill-check/atelier-candidature`). Expected: `Skill is valid!`

- [ ] **Step 2: Document the skill in `README.md`**

Replace the `## App` section with:

```markdown
## Skill Claude

`skill/atelier-candidature/` contient la Skill Claude qui fait tout le travail dans claude.ai : profil, recherche d'offres, CV et lettre en LaTeX, contacts et messages, suivi. Les scripts qu'elle exécute viennent de `lib/`.

- `npm test` lance les tests.
- `npm run skill` fabrique `dist/atelier-candidature-<version>.zip`, le fichier à importer dans claude.ai (Customize > Skills).
- `npm run corpus` régénère le corpus de leçons après une modification de `corpus/lessons.json`.

Installation pour un camarade : activer « Code execution and file creation » et la recherche web dans les paramètres, importer le zip dans Customize > Skills, créer un projet « Candidatures », puis écrire « Crée mon profil » en joignant son CV.
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: explain how to build and install the skill"
```

- [ ] **Step 4: Hand over for the validation gates**

Send the zip to Loic with the three gate checks of spec section 13:

1. Free account: import the zip, write « diagnostic », expect `CV : compilé, 1 page(s)`.
2. Free account: create the project « Candidatures », write « Crée mon profil » with a CV attached, add `profil.json` to the project, then in a new conversation of the project ask for an application and check that Claude finds the profile.
3. NK's Pro account with Claude in Chrome: open the side panel and check that the skill answers « diagnostic ».

Then the acceptance run of spec section 13 with Loic's real profile and two fictional ones.

- [ ] **Step 5: Guide page, once the gates pass**

Build the public guide page of spec section 4 as an artifact with no runtime capability (load the `artifact-design` skill first): the four installation steps in French, the « Crée mon profil » first message, and the link to the zip once Loic has chosen where to host it. Publishing it and sharing the link are Loic's call.

