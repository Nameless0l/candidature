# Atelier Candidature Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build "Atelier Candidature", a serverless Claude Artifact that turns a classmate's CV into a structured profile, writes a one-page CV and a cover letter tailored to each offer with Claude on the viewer's own account, enforces the writing rules in code, and ships a shared corpus of rejection lessons.

**Architecture:** One multi-file artifact: `app/index.html`, `app/styles.css` and ES modules under `app/js/`. Every unit without DOM access is tested with `node --test`; browser units (pdf.js loading, views) are checked in a local dev harness with a mocked `window.claude`, then in the published artifact. The shared corpus lives in `corpus/` and is generated into `app/js/corpus-data.js` by `scripts/build-corpus.mjs`.

**Tech Stack:** Vanilla JavaScript (ES modules), Node 22 built-in test runner, pdfmake 0.2.12 and pdf.js 3.11.174 from cdnjs, Claude Artifact runtime capabilities `sample` and `downloads`.

**Spec:** `docs/superpowers/specs/2026-09-29-candidature-app-design.md`

## Global Constraints

- Node 22 (verified: v22.13.1). Tests run with `npm test`, which is `node --test`. No npm dependencies, no `node_modules`.
- `package.json` declares `"type": "module"`. Every JS file is an ES module with named exports only, except `app/dev/mock-claude.js`, a classic script.
- No code comments.
- No U+2014 or U+2013 character in any file, commit message or UI string. Tests that need one write the escapes `"\u2014"` and `"\u2013"`.
- User-facing copy is French with correct accents. Identifiers, file names, commit messages and developer-facing errors are English.
- External scripts come only from cdnjs, pinned: `https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/pdfmake.min.js`, `https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/vfs_fonts.min.js`, `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js`, `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`.
- Declared capabilities: `{"sample": {}, "downloads": true}`. The app never uses `db`.
- Default color `#23377B`. localStorage key `candidature-app/profile/v1`. Hard prompt limit 65536 bytes; shrink target 60000 bytes.
- Offer text is cut at 12,000 characters; CV text at 40,000 characters.
- Commits use plain `git commit` (the global identity Nameless0l is configured), with English conventional messages and no attribution lines.
- Loic's real profile never enters the repository.

## File Map

| File | Responsibility |
| --- | --- |
| `package.json` | Module type and the `test`, `corpus`, `serve` scripts. |
| `scripts/serve.mjs` | Dependency-free static server for local checks. |
| `scripts/build-corpus.mjs` | Validates `corpus/`, generates `corpus/LESSONS.md` and `app/js/corpus-data.js`. |
| `corpus/lessons.json`, `corpus/meta.json` | Shared corpus source and metadata. |
| `app/index.html`, `app/styles.css` | The published page and its styles. |
| `app/dev/index.html`, `app/dev/mock-claude.js` | Local harness with a fake `window.claude`. Never published. |
| `app/js/text.js` | Apostrophe normalisation, accent folding, term matching. |
| `app/js/filenames.js` | ASCII slugs and export file names. |
| `app/js/profile.js` | Profile schema, normalisation, validation, ids, corpus text, skill set. |
| `app/js/rules.js` | Writing rules, domains, labels, prompt rule texts. |
| `app/js/sanitize.js` | Deterministic removal of long dashes. |
| `app/js/numbers.js` | Number extraction and normalisation for rule R7. |
| `app/js/checker.js` | Rules R1 to R7, R10, R12, R14 on CV and letter drafts. |
| `app/js/lessons.js` | Lesson validation, selection, prompt text, personal lessons. |
| `app/js/corpus-data.js` | Generated corpus module. |
| `app/js/analysis.js` | Post-processing of the offer analysis, selection bounds. |
| `app/js/fields.js` | Read and write draft fields by path. |
| `app/js/fit.js` | One-page trimming order and loop. |
| `app/js/cv-model.js` | CV and letter view models, French long dates. |
| `app/js/render-latex.js` | LaTeX export. |
| `app/js/render-pdf.js` | pdfmake definitions and rendering with page count. |
| `app/js/prompts.js` | Every prompt, size guard. |
| `app/js/pipeline.js` | Application records and the analyse, CV and letter steps. |
| `app/js/onboarding.js` | Profile extraction and merge of answers. |
| `app/js/storage.js` | localStorage, autosave, export, import, reminders. |
| `app/js/claude.js` | `window.claude` connection, caller, French error copy. |
| `app/js/pdf-text.js` | Lazy pdf.js loading and CV text extraction. |
| `app/js/app.js` | Boot, state, routing. |
| `app/js/ui/*.js` | DOM helpers and views. |
| `app/test/*.test.js`, `app/test/fixtures/*.json` | Unit tests and fictional fixtures. |

---

### Task 0: Preconditions

**Files:**
- Modify: `docs/superpowers/specs/2026-09-29-candidature-app-design.md` (section 3 table)

**Interfaces:**
- Consumes: nothing.
- Produces: a recorded go decision for the whole plan.

- [ ] **Step 1: Obtain the gating report**

Ask Loic for at least one report from the test page `https://claude.ai/artifact/CuUxjb6RKCp8WjWkig7ozx` where the line `Propriétaire de la page : non` appears. Required lines:

```
Claude joignable : oui
Test IA : réussi en ...
Test PDF : ... enregistrement : saved
```

If `Claude joignable` is not `oui` or `Test IA` starts with `échec`, STOP. The spec (section 3) switches the project to the shared Skill, and this plan does not apply.

- [ ] **Step 2: Record the result in the spec**

Append one row per report to the first table of section 3, using the report's own values:

```
| `sample` for a non-owner viewer (<Navigateur line>) | <Test IA line> |
```

If a report contains a `Lecture d'un CV PDF` line other than `non testé`, append it too:

```
| pdf.js text extraction (<Navigateur line>) | <Lecture d'un CV PDF line> |
```

- [ ] **Step 3: Commit**

```bash
git add docs/superpowers/specs/2026-09-29-candidature-app-design.md
git commit -m "docs: record the non-owner capability test results"
```

---

### Task 1: Scaffold, local server and module smoke test

**Files:**
- Create: `package.json`
- Create: `scripts/serve.mjs`
- Create: `.claude/launch.json`
- Create: `app/index.html` (smoke version, replaced in Task 18)
- Create: `app/js/smoke.js` (deleted in Task 18)
- Create: `app/js/app.js` (smoke version, replaced in Task 18)
- Modify: `.gitignore`

**Interfaces:**
- Consumes: nothing.
- Produces: `npm test`, `npm run serve` (port 5173), `npm run corpus`; the published artifact URL of the app, reused by every later publish of `app/index.html`.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "candidature-kit",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "corpus": "node scripts/build-corpus.mjs",
    "serve": "node scripts/serve.mjs"
  }
}
```

- [ ] **Step 2: Create `scripts/serve.mjs`**

```js
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT ?? 5173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  const pathname = url.pathname === "/" ? "/app/dev/index.html" : decodeURIComponent(url.pathname);
  const file = normalize(join(ROOT, pathname));
  if (!file.startsWith(ROOT)) {
    response.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" }).end(body);
  } catch {
    response.writeHead(404).end("not found");
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}/`));
```

- [ ] **Step 3: Create `.claude/launch.json`**

```json
{
  "version": "0.0.1",
  "configurations": [
    { "name": "atelier", "runtimeExecutable": "node", "runtimeArgs": ["scripts/serve.mjs"], "port": 5173 }
  ]
}
```

- [ ] **Step 4: Add local settings to `.gitignore`**

Append this line to `.gitignore`:

```
.claude/settings.local.json
```

- [ ] **Step 5: Create the smoke page**

`app/js/smoke.js`:

```js
export const SMOKE = "OK";
```

`app/js/app.js`:

```js
import { SMOKE } from "./smoke.js";

const out = document.getElementById("app");
out.textContent = `Modules : ${SMOKE}`;
const host = globalThis.claude;
if (!host || typeof host.use !== "function") {
  out.textContent += " ; Claude : absent (hors de claude.ai)";
} else {
  host.use("sample").then((sample) => {
    out.textContent += sample ? " ; Claude : disponible" : " ; Claude : indisponible";
  });
}
```

`app/index.html`:

```html
<title>Atelier Candidature</title>
<div id="app">Modules : échec</div>
<script type="module" src="js/app.js"></script>
```

- [ ] **Step 6: Check locally**

Run: `npm run serve`, then open `http://localhost:5173/app/index.html` (Browser pane: `preview_start` with name `atelier`, then navigate).
Expected text: `Modules : OK ; Claude : absent (hors de claude.ai)`.

- [ ] **Step 7: Publish the smoke page as the app artifact**

Call the Artifact tool:

```json
{
  "file_path": "app/index.html",
  "files": { "js/app.js": "app/js/app.js", "js/smoke.js": "app/js/smoke.js" },
  "capabilities": { "sample": {}, "downloads": true },
  "icon": "briefcase",
  "description": "Génère un CV et une lettre ciblés sur chaque offre, avec Claude sur ton propre compte."
}
```

Write the returned URL at the top of `README.md` under a new heading `## App`:

```markdown
## App

Atelier Candidature : <returned URL>
```

- [ ] **Step 8: Human check of module loading**

Ask Loic to open the URL. Expected: `Modules : OK ; Claude : disponible`.
If the page shows `Modules : échec`, STOP and report: same-origin ES modules do not load in the viewer, and the spec (section 15) requires switching every unit to classic scripts before continuing.

- [ ] **Step 9: Commit**

```bash
git add package.json scripts/serve.mjs .claude/launch.json .gitignore app/index.html app/js/smoke.js app/js/app.js README.md
git commit -m "chore: scaffold the app and verify module loading in the artifact viewer"
```

---

### Task 2: Text helpers and file names

**Files:**
- Create: `app/js/text.js`
- Create: `app/js/filenames.js`
- Test: `app/test/text.test.js`, `app/test/filenames.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `normalizeApostrophes(value): string`, `lower(value): string` (lowercase, accents kept), `fold(value): string` (lowercase, accents removed), `escapeRegExp(value): string`
  - `containsTerm(text, term): boolean` (whole-term match, Unicode letters and digits count as word characters)
  - `startsWithTerm(text, term): boolean`
  - `slug(value, maxLength = 40): string`, `cvFilename({fullName, role, company}): string`, `letterFilename({fullName, role, company}): string`, `profileFilename({fullName, date}): string`

- [ ] **Step 1: Write the failing tests**

`app/test/text.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeApostrophes, lower, fold, containsTerm, startsWithTerm } from "../js/text.js";

test("normalizeApostrophes turns typographic apostrophes into ASCII", () => {
  assert.equal(normalizeApostrophes("J’ai"), "J'ai");
  assert.equal(normalizeApostrophes(null), "");
});

test("fold lowercases and strips accents", () => {
  assert.equal(fold("Élève-Ingénieur J’ai CONÇU"), "eleve-ingenieur j'ai concu");
});

test("lower keeps accents", () => {
  assert.equal(lower("Passionné"), "passionné");
});

test("containsTerm matches whole terms only", () => {
  assert.equal(containsTerm("un profil passionné par", "passionné"), true);
  assert.equal(containsTerm("des profils passionnées", "passionné"), false);
  assert.equal(containsTerm("ce domaine me passionne", "passionné"), false);
  assert.equal(containsTerm("", "x"), false);
  assert.equal(containsTerm("abc", ""), false);
});

test("containsTerm escapes regular expression characters", () => {
  assert.equal(containsTerm("maîtrise du c++ moderne", "c++"), true);
});

test("startsWithTerm checks the opening words", () => {
  assert.equal(startsWithTerm("  j'ai développé une api", "j'ai développé"), true);
  assert.equal(startsWithTerm("j'ai développée", "j'ai développé"), false);
  assert.equal(startsWithTerm("conception d'une api", "j'ai développé"), false);
});
```

`app/test/filenames.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { slug, cvFilename, letterFilename, profileFilename } from "../js/filenames.js";

test("slug folds accents and joins words with underscores", () => {
  assert.equal(slug("Camille MARTIN"), "camille_martin");
  assert.equal(slug("Ingénieur R&D \u2013 Perception"), "ingenieur_r_d_perception");
});

test("slug is capped without a trailing underscore", () => {
  assert.equal(slug("a".repeat(60)).length, 40);
  assert.equal(slug("abc def", 4), "abc");
});

test("cv and letter file names", () => {
  const parts = { fullName: "Camille MARTIN", role: "Alternance Ingénieur Embarqué", company: "Thales" };
  assert.equal(cvFilename(parts), "cv_camille_martin_alternance_ingenieur_embarque_thales.pdf");
  assert.equal(letterFilename(parts), "lm_camille_martin_alternance_ingenieur_embarque_thales.pdf");
  assert.equal(cvFilename({ ...parts, company: "" }), "cv_camille_martin_alternance_ingenieur_embarque.pdf");
});

test("profile file name keeps the ISO date", () => {
  assert.equal(profileFilename({ fullName: "Camille MARTIN", date: "2026-09-29" }), "profil_candidature_camille_martin_2026-09-29.json");
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/text.test.js app/test/filenames.test.js`
Expected: FAIL with `Cannot find module` for `../js/text.js` and `../js/filenames.js`.

- [ ] **Step 3: Implement `app/js/text.js`**

```js
export function normalizeApostrophes(value) {
  return String(value ?? "").replace(/[‘’ʼ]/g, "'");
}

export function lower(value) {
  return normalizeApostrophes(value).toLowerCase();
}

export function fold(value) {
  return lower(value).normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsTerm(text, term) {
  if (!term) return false;
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(term)}(?=$|[^\\p{L}\\p{N}])`, "u").test(String(text));
}

export function startsWithTerm(text, term) {
  const trimmed = String(text).trimStart();
  return trimmed.startsWith(term) && !/^[\p{L}\p{N}]/u.test(trimmed.slice(term.length));
}
```

- [ ] **Step 4: Implement `app/js/filenames.js`**

```js
import { fold } from "./text.js";

export function slug(value, maxLength = 40) {
  return fold(value)
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLength)
    .replace(/_+$/g, "");
}

function documentName(prefix, { fullName, role, company }) {
  const body = [fullName, role, company].map((part) => slug(part)).filter(Boolean).join("_");
  return body ? `${prefix}_${body}.pdf` : `${prefix}.pdf`;
}

export function cvFilename(parts) {
  return documentName("cv", parts);
}

export function letterFilename(parts) {
  return documentName("lm", parts);
}

export function profileFilename({ fullName, date }) {
  const name = slug(fullName);
  return `profil_candidature${name ? `_${name}` : ""}_${date}.json`;
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test app/test/text.test.js app/test/filenames.test.js`
Expected: PASS, 10 tests.

- [ ] **Step 6: Commit**

```bash
git add app/js/text.js app/js/filenames.js app/test/text.test.js app/test/filenames.test.js
git commit -m "feat: add text matching helpers and export file names"
```

---

### Task 3: Profile schema

**Files:**
- Create: `app/js/profile.js`
- Create: `app/test/fixtures/profile.json`
- Test: `app/test/profile.test.js`

**Interfaces:**
- Consumes: `fold` from `app/js/text.js`.
- Produces:
  - `SCHEMA_VERSION = 1`, `EXPERIENCE_KINDS`, `LINK_KINDS`
  - `emptyProfile(now?): Profile`, `normalizeProfile(raw, now?): Profile`, `normalizeExperience(raw): Experience`
  - `assignIds(profile): Profile` (ids `exp-<n>` and `edu-<n>`, never changed once valid and unique)
  - `validateProfile(value): {ok: boolean, errors: string[]}` (French messages)
  - `touchProfile(profile, now?): Profile`, `findExperience(profile, id): Experience | undefined`
  - `profileCorpusText(profile): string` (every fact except phone and email), `profileSkillSet(profile): Set<string>` (folded skills and tech)
  - Fixture `app/test/fixtures/profile.json`, a fictional person used by every later test.

- [ ] **Step 1: Create the fixture `app/test/fixtures/profile.json`**

```json
{
  "schemaVersion": 1,
  "meta": { "createdAt": "2026-09-29T08:00:00.000Z", "updatedAt": "2026-09-29T08:00:00.000Z", "lastExportAt": "" },
  "identity": {
    "fullName": "Camille MARTIN",
    "email": "camille.martin@exemple.fr",
    "phone": "(+33) 6 00 00 00 00",
    "city": "Cergy, France",
    "links": [{ "kind": "github", "url": "https://github.com/exemple", "label": "github.com/exemple" }]
  },
  "availability": { "contract": "alternance", "display": "Je suis disponible dès septembre 2026 pour 12 mois" },
  "education": [
    { "id": "edu-1", "school": "ENSEA", "degree": "Cycle ingénieur, systèmes embarqués", "period": "2024 à 2027", "details": "" }
  ],
  "experiences": [
    {
      "id": "exp-1", "kind": "work", "title": "Stage développeur firmware", "organization": "Nexatek", "location": "Massy",
      "period": "juin 2025 à août 2025", "team": { "collective": false, "size": null, "role": "" },
      "domain": "embarqué", "tech": ["C", "STM32", "FreeRTOS", "I2C"], "context": "Capteurs industriels",
      "achievements": ["Portage du pilote de capteur inertiel vers FreeRTOS, latence ramenée de 12 ms à 3 ms", "Correction d'une corruption mémoire isolée en 3 jours"]
    },
    {
      "id": "exp-2", "kind": "project", "title": "Robot suiveur de ligne", "organization": "ENSEA", "location": "",
      "period": "2025", "team": { "collective": true, "size": 4, "role": "Régulation PID" },
      "domain": "robotique", "tech": ["C++", "PID"], "context": "Concours inter-promotions, 14 équipes",
      "achievements": ["Asservissement stable jusqu'à 1,2 m/s", "Empreinte mémoire réduite de 40 %"]
    },
    {
      "id": "exp-3", "kind": "project", "title": "Analyseur de trames CAN", "organization": "Projet personnel", "location": "",
      "period": "2024 à 2025", "team": { "collective": false, "size": null, "role": "" },
      "domain": "automobile", "tech": ["C++", "CMake", "GoogleTest"], "context": "Open source",
      "achievements": ["Fichiers de 2 Go traités sous 50 Mo de mémoire", "Couverture de tests de 85 %"]
    },
    {
      "id": "exp-4", "kind": "work", "title": "Serveuse", "organization": "Brasserie du Port", "location": "Cergy",
      "period": "été 2023", "team": { "collective": false, "size": null, "role": "" },
      "domain": "restauration", "tech": [], "context": "",
      "achievements": ["Service de 80 couverts par soir"]
    }
  ],
  "skills": [
    { "category": "Langages", "items": ["C", "C++", "Python"] },
    { "category": "Outils", "items": ["Git", "CMake", "Docker"] }
  ],
  "languages": [{ "name": "Anglais", "level": "C1" }],
  "awards": [{ "title": "Deuxième place, concours robotique", "period": "2025", "details": "14 équipes" }],
  "engagements": [{ "title": "Responsable technique du club robotique", "period": "2025", "details": "12 membres" }],
  "banned": ["note du bac"],
  "lessons": [],
  "applications": []
}
```

- [ ] **Step 2: Write the failing tests in `app/test/profile.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyProfile, normalizeProfile, assignIds, validateProfile, touchProfile, findExperience, profileCorpusText, profileSkillSet } from "../js/profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const NOW = "2026-09-29T08:00:00.000Z";

test("emptyProfile starts with empty lists and dated meta", () => {
  const profile = emptyProfile(NOW);
  assert.equal(profile.schemaVersion, 1);
  assert.deepEqual(profile.experiences, []);
  assert.equal(profile.meta.createdAt, NOW);
  assert.equal(profile.meta.lastExportAt, "");
});

test("normalizeProfile fills defaults and coerces shapes", () => {
  const profile = normalizeProfile({
    identity: { fullName: "  Camille MARTIN ", links: [{ kind: "blog", url: "https://x.fr" }, { kind: "github", url: "" }] },
    experiences: [
      { title: "Stage", kind: "stage", team: { collective: "yes", size: 0 }, tech: ["C", "", 3], achievements: "texte" },
      { title: "" }
    ],
    skills: [{ category: "Vide", items: [] }]
  }, NOW);
  assert.equal(profile.identity.fullName, "Camille MARTIN");
  assert.deepEqual(profile.identity.links, [{ kind: "other", url: "https://x.fr", label: "" }]);
  assert.equal(profile.experiences.length, 1);
  assert.equal(profile.experiences[0].kind, "project");
  assert.deepEqual(profile.experiences[0].team, { collective: false, size: null, role: "" });
  assert.deepEqual(profile.experiences[0].tech, ["C", "3"]);
  assert.deepEqual(profile.experiences[0].achievements, []);
  assert.deepEqual(profile.skills, []);
  assert.equal(profile.meta.createdAt, NOW);
});

test("assignIds numbers missing, invalid and duplicate ids after the highest one", () => {
  const profile = assignIds(normalizeProfile({
    experiences: [{ id: "exp-3", title: "A" }, { title: "B" }, { id: "exp-3", title: "C" }, { id: "bad id", title: "D" }],
    education: [{ school: "ENSEA" }]
  }, NOW));
  assert.deepEqual(profile.experiences.map((e) => e.id), ["exp-3", "exp-4", "exp-5", "exp-6"]);
  assert.deepEqual(profile.education.map((e) => e.id), ["edu-1"]);
});

test("validateProfile accepts the fixture and reports problems in French", () => {
  assert.deepEqual(validateProfile(fixture()), { ok: true, errors: [] });
  const result = validateProfile({ ...fixture(), schemaVersion: 2, experiences: [{ id: "exp-1" }, { id: "exp-1" }, {}] });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes("Version de profil non reconnue")));
  assert.ok(result.errors.some((e) => e.includes("Identifiant en double : exp-1")));
  assert.ok(result.errors.some((e) => e.includes("L'expérience 3")));
  assert.equal(validateProfile(null).ok, false);
});

test("touchProfile updates only updatedAt", () => {
  const profile = touchProfile(fixture(), "2026-10-01T00:00:00.000Z");
  assert.equal(profile.meta.updatedAt, "2026-10-01T00:00:00.000Z");
  assert.equal(profile.meta.createdAt, fixture().meta.createdAt);
});

test("findExperience returns the experience or undefined", () => {
  assert.equal(findExperience(fixture(), "exp-2").title, "Robot suiveur de ligne");
  assert.equal(findExperience(fixture(), "exp-9"), undefined);
});

test("profileCorpusText keeps facts and leaves out phone and email", () => {
  const corpus = profileCorpusText(fixture());
  assert.ok(corpus.includes("latence ramenée de 12 ms à 3 ms"));
  assert.ok(corpus.includes("Je suis disponible dès septembre 2026"));
  assert.ok(!corpus.includes("exemple.fr"));
  assert.ok(!corpus.includes("00 00 00"));
});

test("profileSkillSet folds skills and experience tech", () => {
  const skills = profileSkillSet(fixture());
  assert.ok(skills.has("python"));
  assert.ok(skills.has("freertos"));
  assert.ok(!skills.has("rust"));
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `node --test app/test/profile.test.js`
Expected: FAIL with `Cannot find module` for `../js/profile.js`.

- [ ] **Step 4: Implement `app/js/profile.js`**

```js
import { fold } from "./text.js";

export const SCHEMA_VERSION = 1;
export const EXPERIENCE_KINDS = ["work", "project", "research", "associative"];
export const LINK_KINDS = ["linkedin", "github", "website", "other"];
const LIST_KEYS = ["education", "experiences", "skills", "languages", "awards", "engagements", "banned", "lessons", "applications"];
const ID_PATTERN = /^[A-Za-z0-9_-]+$/;

const text = (value) => (value === null || value === undefined ? "" : String(value).trim());
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const objects = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);
const object = (value) => (value && typeof value === "object" ? value : {});

export function emptyProfile(now = new Date().toISOString()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { createdAt: now, updatedAt: now, lastExportAt: "" },
    identity: { fullName: "", email: "", phone: "", city: "", links: [] },
    availability: { contract: "", display: "" },
    education: [],
    experiences: [],
    skills: [],
    languages: [],
    awards: [],
    engagements: [],
    banned: [],
    lessons: [],
    applications: []
  };
}

export function normalizeExperience(raw) {
  const source = object(raw);
  const team = object(source.team);
  return {
    id: text(source.id),
    kind: EXPERIENCE_KINDS.includes(source.kind) ? source.kind : "project",
    title: text(source.title),
    organization: text(source.organization),
    location: text(source.location),
    period: text(source.period),
    team: {
      collective: team.collective === true,
      size: Number.isInteger(team.size) && team.size > 0 ? team.size : null,
      role: text(team.role)
    },
    domain: text(source.domain),
    tech: textList(source.tech),
    context: text(source.context),
    achievements: textList(source.achievements)
  };
}

function normalizeExtra(raw) {
  const source = object(raw);
  return { title: text(source.title), period: text(source.period), details: text(source.details) };
}

export function normalizeProfile(raw, now = new Date().toISOString()) {
  const source = object(raw);
  const meta = object(source.meta);
  const identity = object(source.identity);
  const availability = object(source.availability);
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { createdAt: text(meta.createdAt) || now, updatedAt: text(meta.updatedAt) || now, lastExportAt: text(meta.lastExportAt) },
    identity: {
      fullName: text(identity.fullName),
      email: text(identity.email),
      phone: text(identity.phone),
      city: text(identity.city),
      links: objects(identity.links)
        .map((link) => ({ kind: LINK_KINDS.includes(link.kind) ? link.kind : "other", url: text(link.url), label: text(link.label) }))
        .filter((link) => link.url)
    },
    availability: { contract: text(availability.contract), display: text(availability.display) },
    education: objects(source.education)
      .map((item) => ({ id: text(item.id), school: text(item.school), degree: text(item.degree), period: text(item.period), details: text(item.details) }))
      .filter((item) => item.school || item.degree),
    experiences: objects(source.experiences).map(normalizeExperience).filter((item) => item.title),
    skills: objects(source.skills)
      .map((group) => ({ category: text(group.category), items: textList(group.items) }))
      .filter((group) => group.items.length),
    languages: objects(source.languages).map((item) => ({ name: text(item.name), level: text(item.level) })).filter((item) => item.name),
    awards: objects(source.awards).map(normalizeExtra).filter((item) => item.title),
    engagements: objects(source.engagements).map(normalizeExtra).filter((item) => item.title),
    banned: textList(source.banned),
    lessons: objects(source.lessons),
    applications: objects(source.applications)
  };
}

function highestNumber(items, prefix) {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  return items.reduce((max, item) => {
    const match = pattern.exec(item.id ?? "");
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
}

function withIds(items, prefix) {
  let next = highestNumber(items, prefix) + 1;
  const seen = new Set();
  return items.map((item) => {
    if (item.id && ID_PATTERN.test(item.id) && !seen.has(item.id)) {
      seen.add(item.id);
      return item;
    }
    const id = `${prefix}-${next}`;
    next += 1;
    seen.add(id);
    return { ...item, id };
  });
}

export function assignIds(profile) {
  return { ...profile, education: withIds(profile.education, "edu"), experiences: withIds(profile.experiences, "exp") };
}

export function validateProfile(value) {
  if (!value || typeof value !== "object") return { ok: false, errors: ["Ce fichier ne contient pas de profil."] };
  const errors = [];
  if (value.schemaVersion !== SCHEMA_VERSION) errors.push(`Version de profil non reconnue : ${value.schemaVersion ?? "absente"}.`);
  if (!value.identity || typeof value.identity !== "object") errors.push("La partie identité est absente.");
  for (const key of LIST_KEYS) {
    if (!Array.isArray(value[key])) errors.push(`La liste « ${key} » est absente.`);
  }
  if (Array.isArray(value.experiences)) {
    const seen = new Set();
    value.experiences.forEach((experience, index) => {
      const id = experience?.id;
      if (typeof id !== "string" || !ID_PATTERN.test(id)) errors.push(`L'expérience ${index + 1} n'a pas d'identifiant valide.`);
      else if (seen.has(id)) errors.push(`Identifiant en double : ${id}.`);
      else seen.add(id);
    });
  }
  return { ok: errors.length === 0, errors };
}

export function touchProfile(profile, now = new Date().toISOString()) {
  return { ...profile, meta: { ...profile.meta, updatedAt: now } };
}

export function findExperience(profile, id) {
  return profile.experiences.find((experience) => experience.id === id);
}

export function profileCorpusText(profile) {
  const parts = [];
  const push = (...values) => values.forEach((value) => {
    if (value !== null && value !== undefined && value !== "") parts.push(String(value));
  });
  push(profile.identity.fullName, profile.identity.city, profile.availability.contract, profile.availability.display);
  profile.education.forEach((item) => push(item.school, item.degree, item.period, item.details));
  profile.experiences.forEach((item) => push(item.title, item.organization, item.location, item.period, item.domain, item.context, item.team.role, item.team.size, ...item.tech, ...item.achievements));
  profile.skills.forEach((group) => push(group.category, ...group.items));
  profile.languages.forEach((item) => push(item.name, item.level));
  [...profile.awards, ...profile.engagements].forEach((item) => push(item.title, item.period, item.details));
  return parts.join("\n");
}

export function profileSkillSet(profile) {
  return new Set([
    ...profile.skills.flatMap((group) => group.items),
    ...profile.experiences.flatMap((item) => item.tech)
  ].map((skill) => fold(skill).trim()));
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test app/test/profile.test.js`
Expected: PASS, 8 tests.

- [ ] **Step 6: Commit**

```bash
git add app/js/profile.js app/test/profile.test.js app/test/fixtures/profile.json
git commit -m "feat: add the profile schema with normalisation, ids and validation"
```

---

### Task 4: Rules, dash sanitizer and number extraction

**Files:**
- Create: `app/js/rules.js`
- Create: `app/js/sanitize.js`
- Create: `app/js/numbers.js`
- Test: `app/test/rules.test.js`, `app/test/sanitize.test.js`, `app/test/numbers.test.js`, `app/test/no-dashes.test.js`

**Interfaces:**
- Consumes: `fold`, `lower` from `app/js/text.js`.
- Produces:
  - `RULES_VERSION`, `DOMAINS` (`["web","data","embedded","consulting","general"]`), `DOMAIN_LABELS`, `DEFAULT_COLOR` (`"#23377B"`), `COLOR_SWATCHES`, `MAX_BULLET_LENGTH` (230)
  - `BANNED_WORDS` (lowercase, accents kept), `BANNED_PHRASES`, `BANNED_OPENINGS`, `SOLE_AUTHORSHIP` (folded)
  - `rulesForPrompt(): string`, `letterRulesForPrompt(): string`
  - `sanitizeText(value): string`, `sanitizeDeep(value): value`
  - `canonicalNumber(token): string`, `extractNumbers(text): string[]`, `numberSet(...texts): Set<string>`
  - A repository-wide test that fails on any U+2013 or U+2014 character.

- [ ] **Step 1: Write the failing tests**

`app/test/rules.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { fold, lower } from "../js/text.js";
import { DOMAINS, DOMAIN_LABELS, DEFAULT_COLOR, COLOR_SWATCHES, BANNED_WORDS, BANNED_PHRASES, BANNED_OPENINGS, SOLE_AUTHORSHIP, rulesForPrompt, letterRulesForPrompt } from "../js/rules.js";

test("folded rule lists are stored folded", () => {
  for (const term of [...BANNED_PHRASES, ...BANNED_OPENINGS, ...SOLE_AUTHORSHIP]) assert.equal(fold(term), term);
});

test("banned words are lowercase with accents", () => {
  for (const term of BANNED_WORDS) assert.equal(lower(term), term);
  assert.ok(BANNED_WORDS.includes("passionné"));
});

test("every domain has a French label", () => {
  for (const domain of DOMAINS) assert.ok(DOMAIN_LABELS[domain]);
});

test("swatches are hex colors and include the default", () => {
  for (const color of COLOR_SWATCHES) assert.match(color, /^#[0-9A-F]{6}$/);
  assert.ok(COLOR_SWATCHES.includes(DEFAULT_COLOR));
});

test("prompt rule texts carry the key rules without long dashes", () => {
  const rules = rulesForPrompt();
  assert.ok(rules.includes("Je suis disponible dès"));
  assert.ok(rules.includes("j'ai participé à"));
  assert.ok(letterRulesForPrompt().includes("à l'issue de mon stage"));
  assert.ok(!/[\u2013\u2014]/.test(rules + letterRulesForPrompt()));
});
```

`app/test/sanitize.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeText, sanitizeDeep } from "../js/sanitize.js";

test("em dash becomes a comma", () => {
  assert.equal(sanitizeText("Robot \u2014 équipe de 4"), "Robot, équipe de 4");
  assert.equal(sanitizeText("Robot\u2014équipe"), "Robot, équipe");
});

test("en dash between digits becomes à", () => {
  assert.equal(sanitizeText("2024\u20132027"), "2024 à 2027");
  assert.equal(sanitizeText("2024 \u2013 2027"), "2024 à 2027");
});

test("other en dashes become hyphens and edges are cleaned", () => {
  assert.equal(sanitizeText("Paris \u2013 Lyon"), "Paris - Lyon");
  assert.equal(sanitizeText("\u2014 début"), "début");
  assert.equal(sanitizeText(undefined), "");
});

test("sanitizeDeep cleans every string and keeps other values", () => {
  const cleaned = sanitizeDeep({ hook: "a \u2014 b", bullets: { "exp-1": ["2024\u20132025"] }, size: 4, flag: null });
  assert.deepEqual(cleaned, { hook: "a, b", bullets: { "exp-1": ["2024 à 2025"] }, size: 4, flag: null });
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(cleaned)));
});
```

`app/test/numbers.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { extractNumbers, numberSet, canonicalNumber } from "../js/numbers.js";

test("extractNumbers normalises French numbers", () => {
  assert.deepEqual(extractNumbers("de 12 ms à 3 ms"), ["12", "3"]);
  assert.deepEqual(extractNumbers("réduite de 40 % et 40%"), ["40", "40"]);
  assert.deepEqual(extractNumbers("jusqu'à 1,2 m/s"), ["1.2"]);
  assert.deepEqual(extractNumbers("2 000 utilisateurs et 2 000 autres"), ["2000", "2000"]);
  assert.deepEqual(extractNumbers("en 2025 200 personnes"), ["2025", "200"]);
  assert.deepEqual(extractNumbers("C++ 11/17"), ["11", "17"]);
  assert.deepEqual(extractNumbers("3,50 euros"), ["3.5"]);
  assert.deepEqual(extractNumbers(""), []);
});

test("canonicalNumber removes leading zeros and spaces", () => {
  assert.equal(canonicalNumber("05"), "5");
  assert.equal(canonicalNumber("1 200,50"), "1200.5");
});

test("numberSet merges several texts and ignores empty ones", () => {
  const set = numberSet("12 ms", null, "1,2 m/s");
  assert.ok(set.has("12"));
  assert.ok(set.has("1.2"));
  assert.equal(set.size, 2);
});
```

`app/test/no-dashes.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SCANNED = ["app", "corpus", "scripts", "kit", "templates", "web", "docs", "README.md", "package.json"];
const EXTENSIONS = new Set([".js", ".mjs", ".json", ".md", ".html", ".css", ".tex"]);

function files(path) {
  const stats = statSync(path, { throwIfNoEntry: false });
  if (!stats) return [];
  if (stats.isFile()) return EXTENSIONS.has(extname(path)) ? [path] : [];
  return readdirSync(path).flatMap((name) => files(join(path, name)));
}

test("no long dash anywhere in the repository", () => {
  const offenders = SCANNED
    .flatMap((entry) => files(join(ROOT, entry)))
    .filter((file) => /[\u2013\u2014]/.test(readFileSync(file, "utf8")));
  assert.deepEqual(offenders, []);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/rules.test.js app/test/sanitize.test.js app/test/numbers.test.js app/test/no-dashes.test.js`
Expected: FAIL with `Cannot find module` for `rules.js`, `sanitize.js` and `numbers.js`; `no-dashes` PASSES already (it guards existing files).

- [ ] **Step 3: Implement `app/js/rules.js`**

```js
export const RULES_VERSION = "2026.09.29";
export const DOMAINS = ["web", "data", "embedded", "consulting", "general"];
export const DOMAIN_LABELS = {
  web: "Web et full stack",
  data: "Data et IA",
  embedded: "Embarqué et systèmes",
  consulting: "Conseil et gestion de projet",
  general: "Toutes candidatures"
};
export const DEFAULT_COLOR = "#23377B";
export const COLOR_SWATCHES = ["#23377B", "#002D72", "#00205B", "#006699", "#12604A", "#BB244F"];
export const MAX_BULLET_LENGTH = 230;

export const BANNED_WORDS = [
  "passionné", "passionnée", "passionnés", "passionnées",
  "motivé", "motivée", "motivés", "motivées",
  "dynamique", "dynamiques",
  "rigoureux", "rigoureuse", "rigoureuses",
  "riche expérience"
];

export const BANNED_PHRASES = [
  "exactement ce que vous recherchez", "correspond precisement", "resonne parfaitement",
  "libere de", "liberee de", "decharge de", "dechargee de", "une fois termine", "une fois terminee"
];

export const BANNED_OPENINGS = [
  "j'ai developpe", "j'ai concu", "j'ai realise", "actuellement en",
  "etudiant en", "etudiante en", "eleve-ingenieur", "eleve ingenieur"
];

export const SOLE_AUTHORSHIP = ["j'ai developpe", "j'ai concu", "j'ai realise", "j'ai cree", "j'ai construit", "j'ai mis en place"];

const WRITING_RULES = [
  "N'utilise que les informations fournies. N'invente aucune expérience, aucun chiffre, aucune technologie.",
  "Chaque puce suit le schéma action puis résultat concret : ce qui a été fait, et ce que ça a produit (un chiffre, un livrable, un utilisateur).",
  "Reprends le vocabulaire de l'offre quand il correspond à une vraie compétence du profil.",
  "Jamais de tiret long ni de tiret moyen. Utilise des virgules, des deux-points ou des parenthèses.",
  "Jamais les mots « passionné », « motivé », « dynamique », « rigoureux », ni « riche expérience ». Montre, ne déclare pas.",
  "Jamais « exactement ce que vous recherchez », « correspond précisément », « résonne parfaitement », « libéré de », « déchargé de », « une fois terminé ».",
  "Ne commence jamais une phrase, une puce ou un paragraphe par « J'ai développé », « J'ai conçu », « J'ai réalisé », « Actuellement en », « Étudiant en » ou « Élève-ingénieur ». Commence par une accroche technique liée à l'offre ; le statut d'étudiant se mentionne au milieu.",
  "Écris « Je suis disponible dès... », jamais « Disponible dès... ».",
  "Pour un projet collectif, écris « j'ai participé à » ou une formulation nominale, jamais une revendication d'auteur unique.",
  "Intègre les qualités humaines dans le récit des expériences (autonomie, travail en équipe, initiative), jamais sous forme de liste.",
  "Écarte ce qui est hors sujet pour l'offre : un détail qui ne sert pas ce poste affaiblit les autres.",
  "Pas de jargon décoratif, pas de superlatifs, pas de phrase qui pourrait figurer sur le CV de n'importe qui."
];

const LETTER_RULES = [
  "Raconte, n'énumère pas : chaque expérience citée est une histoire courte, avec le contexte, ce qui a été appris, et le lien avec le poste.",
  "Au moins un paragraphe montre que le métier de l'entreprise a été compris : son produit, son marché, ses contraintes, tels que l'offre les décrit.",
  "Les qualités humaines passent par le récit (« j'y ai appris à défendre mes idées sans m'y accrocher »), jamais par une liste.",
  "Les hackathons et projets associatifs servent à montrer un tempérament : livrer vite, travailler sous pression, convaincre une équipe.",
  "Le dernier paragraphe dit ce que la personne apporte comme personne, pas seulement comme profil technique.",
  "Le ton est celui d'une conversation intelligente, pas d'un rapport technique.",
  "Pour parler de la fin d'un stage : « à l'issue de mon stage » ou « fort de mon stage »."
];

function numbered(title, rules) {
  return [title, ...rules.map((rule, index) => `${index + 1}. ${rule}`)].join("\n");
}

export function rulesForPrompt() {
  return numbered("Règles de rédaction, tirées de candidatures réellement refusées :", WRITING_RULES);
}

export function letterRulesForPrompt() {
  return numbered("Règles propres à la lettre de motivation :", LETTER_RULES);
}
```

- [ ] **Step 4: Implement `app/js/sanitize.js`**

```js
export function sanitizeText(value) {
  return String(value ?? "")
    .replace(/(\d)\s*\u2013\s*(\d)/g, "$1 à $2")
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/\u2013/g, "-")
    .replace(/^,\s*/, "")
    .replace(/,\s*$/, "");
}

export function sanitizeDeep(value) {
  if (typeof value === "string") return sanitizeText(value);
  if (Array.isArray(value)) return value.map(sanitizeDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sanitizeDeep(item)]));
  }
  return value;
}
```

- [ ] **Step 5: Implement `app/js/numbers.js`**

```js
const NUMBER = /(?:\d{1,3}(?:[   ]\d{3})+|\d+)(?:[.,]\d+)?/g;

export function canonicalNumber(token) {
  const compact = String(token).replace(/[   ]/g, "").replace(",", ".");
  const value = Number(compact);
  return Number.isFinite(value) ? String(value) : compact;
}

export function extractNumbers(text) {
  return (String(text ?? "").match(NUMBER) ?? []).map(canonicalNumber);
}

export function numberSet(...texts) {
  return new Set(texts.flatMap((text) => extractNumbers(text)));
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `node --test app/test/rules.test.js app/test/sanitize.test.js app/test/numbers.test.js app/test/no-dashes.test.js`
Expected: PASS, 13 tests.

- [ ] **Step 7: Commit**

```bash
git add app/js/rules.js app/js/sanitize.js app/js/numbers.js app/test/rules.test.js app/test/sanitize.test.js app/test/numbers.test.js app/test/no-dashes.test.js
git commit -m "feat: add writing rules, dash sanitizer, number extraction and a repository dash guard"
```

---

### Task 5: Rule checker

**Files:**
- Create: `app/js/checker.js`
- Test: `app/test/checker.test.js`

**Interfaces:**
- Consumes: `fold`, `lower`, `containsTerm`, `startsWithTerm` (Task 2); `BANNED_WORDS`, `BANNED_PHRASES`, `BANNED_OPENINGS`, `SOLE_AUTHORSHIP`, `MAX_BULLET_LENGTH` (Task 4); `extractNumbers`, `numberSet` (Task 4); `profileCorpusText` (Task 3).
- Produces:
  - `Violation = {rule: "R1".."R14", level: "error" | "warning", field: string, excerpt: string, message: string}`
  - Field paths: `"hook"`, `"headline"`, `"availability"`, `"bullets.<id>"`, `"bullets.<id>.<index>"`, `"subject"`, `"paragraphs.<index>"`
  - `checkCv({profile, application}): Violation[]` reads `application.offerText`, `application.analysis.company`, `application.selection`, `application.cvDraft = {headline, hook, bullets}`
  - `checkLetter({profile, application}): Violation[]` reads `application.offerText`, `application.motivation`, `application.analysis.company`, `application.letterDraft = {subject, paragraphs}`
  - `hasErrors(violations): boolean`, `errorFields(violations): string[]`

- [ ] **Step 1: Write the failing tests in `app/test/checker.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkCv, checkLetter, hasErrors, errorFields } from "../js/checker.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const OFFER = "Nexatek Robotics recrute un alternant en développement embarqué C++ sur STM32, équipe de 6 personnes.";

function application(overrides = {}) {
  return {
    offerText: OFFER,
    analysis: { company: "Nexatek Robotics" },
    selection: ["exp-1", "exp-2"],
    motivation: "",
    cvDraft: {
      headline: "Alternance Ingénieur Développement Embarqué C++",
      hook: "Développement embarqué en C et C++ sur STM32 pour Nexatek Robotics, avec un portage temps réel déjà mené en stage.",
      bullets: {
        "exp-1": ["Portage du pilote de capteur vers FreeRTOS, latence ramenée de 12 ms à 3 ms."],
        "exp-2": ["J'ai participé à la régulation PID, asservissement stable jusqu'à 1,2 m/s."]
      }
    },
    ...overrides
  };
}

const rules = (violations) => violations.map((item) => item.rule);
const withDraft = (patch) => application({ cvDraft: { ...application().cvDraft, ...patch } });

test("a clean draft has no violation", () => {
  assert.deepEqual(checkCv({ profile: fixture(), application: application() }), []);
});

test("R1 flags long dashes", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Nexatek Robotics \u2014 embarqué" }) });
  assert.ok(rules(found).includes("R1"));
});

test("R2 flags banned words with accents but not the verb", () => {
  assert.ok(rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Profil passionné, Nexatek Robotics." }) })).includes("R2"));
  assert.ok(!rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Ce domaine me passionne chez Nexatek Robotics." }) })).includes("R2"));
});

test("R2 applies the person's own banned terms", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Note du bac excellente, Nexatek Robotics." }) });
  assert.ok(found.some((item) => item.rule === "R2" && item.excerpt === "note du bac"));
});

test("R3 flags banned phrases", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Libéré de mon stage, je rejoins Nexatek Robotics." }) });
  assert.ok(rules(found).includes("R3"));
});

test("R4 flags banned openings with a typographic apostrophe", () => {
  const draft = withDraft({ bullets: { "exp-1": ["J’ai développé un pilote."], "exp-2": ["J'ai participé à la régulation."] } });
  assert.ok(checkCv({ profile: fixture(), application: draft }).some((item) => item.rule === "R4" && item.field === "bullets.exp-1.0"));
});

test("R5 requires Je suis before disponible dès", () => {
  assert.ok(rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Disponible dès septembre pour Nexatek Robotics." }) })).includes("R5"));
  assert.ok(!rules(checkCv({ profile: fixture(), application: withDraft({ hook: "Je suis disponible dès septembre pour Nexatek Robotics." }) })).includes("R5"));
});

test("R5 warns about the profile availability line", () => {
  const profile = { ...fixture(), availability: { contract: "alternance", display: "Disponible dès septembre 2026" } };
  assert.ok(checkCv({ profile, application: application() }).some((item) => item.rule === "R5" && item.level === "warning" && item.field === "availability"));
});

test("R6 forbids sole authorship on collective projects", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ bullets: { "exp-1": ["Portage du pilote."], "exp-2": ["Régulation PID : j'ai conçu le correcteur."] } }) });
  assert.ok(found.some((item) => item.rule === "R6" && item.field === "bullets.exp-2.0"));
});

test("R7 flags numbers absent from profile and offer", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "Nexatek Robotics : 25 projets livrés, équipe de 6 personnes." }) });
  assert.deepEqual(found.filter((item) => item.rule === "R7").map((item) => item.excerpt), ["25"]);
});

test("R10 requires the company in the hook unless the offer names none", () => {
  const missing = withDraft({ hook: "Développement embarqué en C sur STM32." });
  assert.ok(rules(checkCv({ profile: fixture(), application: missing })).includes("R10"));
  assert.ok(!rules(checkCv({ profile: fixture(), application: { ...missing, analysis: { company: "" } } })).includes("R10"));
});

test("R12 warns on long bullets and R14 reports missing content", () => {
  const found = checkCv({ profile: fixture(), application: withDraft({ hook: "", bullets: { "exp-1": ["x".repeat(231)] } }) });
  assert.ok(found.some((item) => item.rule === "R12" && item.level === "warning"));
  assert.ok(found.some((item) => item.rule === "R14" && item.field === "hook"));
  assert.ok(found.some((item) => item.rule === "R14" && item.field === "bullets.exp-2"));
});

test("checkLetter applies the same rules and requires the company", () => {
  const letterApplication = application({
    motivation: "Leur robot de logistique me parle depuis un salon en 2024.",
    letterDraft: { subject: "Candidature en alternance", paragraphs: ["Actuellement en cycle ingénieur, je vise Nexatek Robotics.", "Un salon en 2024 m'a fait découvrir leur robot."] }
  });
  const found = checkLetter({ profile: fixture(), application: letterApplication });
  assert.ok(found.some((item) => item.rule === "R4" && item.field === "paragraphs.0"));
  assert.ok(!found.some((item) => item.rule === "R7"));
  const noCompany = { ...letterApplication, letterDraft: { subject: "Candidature", paragraphs: ["Un salon en 2024."] } };
  assert.ok(rules(checkLetter({ profile: fixture(), application: noCompany })).includes("R10"));
});

test("hasErrors and errorFields ignore warnings", () => {
  const violations = [
    { rule: "R12", level: "warning", field: "bullets.exp-1.0" },
    { rule: "R2", level: "error", field: "hook" },
    { rule: "R7", level: "error", field: "hook" }
  ];
  assert.equal(hasErrors(violations), true);
  assert.deepEqual(errorFields(violations), ["hook"]);
  assert.equal(hasErrors([violations[0]]), false);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/checker.test.js`
Expected: FAIL with `Cannot find module` for `../js/checker.js`.

- [ ] **Step 3: Implement `app/js/checker.js`**

```js
import { fold, lower, containsTerm, startsWithTerm } from "./text.js";
import { BANNED_WORDS, BANNED_PHRASES, BANNED_OPENINGS, SOLE_AUTHORSHIP, MAX_BULLET_LENGTH } from "./rules.js";
import { extractNumbers, numberSet } from "./numbers.js";
import { profileCorpusText } from "./profile.js";

const DASH = /[\u2013\u2014]/;
const AVAILABILITY = /(?<!je suis )(?<![\p{L}\p{N}])disponible des(?![\p{L}\p{N}])/u;

function violation(rule, level, field, excerpt, message) {
  return { rule, level, field, excerpt: String(excerpt ?? "").slice(0, 120), message };
}

function textViolations({ field, text, banned, numbers, opening }) {
  const found = [];
  const value = String(text ?? "");
  const lowered = lower(value);
  const folded = fold(value);
  if (DASH.test(value)) found.push(violation("R1", "error", field, value, "Tiret long interdit."));
  for (const word of BANNED_WORDS) {
    if (containsTerm(lowered, word)) found.push(violation("R2", "error", field, word, `Mot interdit : « ${word} ».`));
  }
  for (const term of banned) {
    if (containsTerm(folded, fold(term))) found.push(violation("R2", "error", field, term, `Terme que tu as interdit : « ${term} ».`));
  }
  for (const phrase of BANNED_PHRASES) {
    if (containsTerm(folded, phrase)) found.push(violation("R3", "error", field, phrase, "Formulation interdite."));
  }
  if (opening) {
    for (const start of BANNED_OPENINGS) {
      if (startsWithTerm(folded, start)) found.push(violation("R4", "error", field, start, "Début de phrase interdit."));
    }
  }
  if (AVAILABILITY.test(folded)) found.push(violation("R5", "error", field, "Disponible dès", "Écris « Je suis disponible dès »."));
  for (const number of extractNumbers(value)) {
    if (!numbers.has(number)) found.push(violation("R7", "error", field, number, `Chiffre absent de ton profil et de l'offre : ${number}.`));
  }
  return found;
}

export function checkCv({ profile, application }) {
  const draft = application.cvDraft ?? {};
  const numbers = numberSet(profileCorpusText(profile), application.offerText);
  const banned = profile.banned;
  const company = application.analysis?.company?.trim() ?? "";
  const hook = draft.hook ?? "";
  const found = [];
  if (!hook.trim()) found.push(violation("R14", "error", "hook", "", "L'accroche est vide."));
  found.push(...textViolations({ field: "hook", text: hook, banned, numbers, opening: true }));
  found.push(...textViolations({ field: "headline", text: draft.headline, banned, numbers, opening: false }));
  if (company && hook.trim() && !containsTerm(fold(hook), fold(company))) {
    found.push(violation("R10", "error", "hook", company, `L'accroche doit citer ${company}.`));
  }
  for (const id of application.selection) {
    const experience = profile.experiences.find((item) => item.id === id);
    const bullets = draft.bullets?.[id] ?? [];
    if (!bullets.length) found.push(violation("R14", "error", `bullets.${id}`, experience?.title ?? id, "Expérience sans puce."));
    bullets.forEach((bullet, index) => {
      const field = `bullets.${id}.${index}`;
      found.push(...textViolations({ field, text: bullet, banned, numbers, opening: true }));
      if (experience?.team.collective) {
        for (const claim of SOLE_AUTHORSHIP) {
          if (containsTerm(fold(bullet), claim)) found.push(violation("R6", "error", field, claim, "Projet collectif : écris « j'ai participé à »."));
        }
      }
      if (bullet.length > MAX_BULLET_LENGTH) {
        found.push(violation("R12", "warning", field, bullet, `Puce trop longue : ${bullet.length} caractères, ${MAX_BULLET_LENGTH} au plus.`));
      }
    });
  }
  if (AVAILABILITY.test(fold(profile.availability.display))) {
    found.push(violation("R5", "warning", "availability", profile.availability.display, "Dans Mon parcours, écris « Je suis disponible dès »."));
  }
  return found;
}

export function checkLetter({ profile, application }) {
  const letter = application.letterDraft ?? {};
  const numbers = numberSet(profileCorpusText(profile), application.offerText, application.motivation);
  const banned = profile.banned;
  const paragraphs = letter.paragraphs ?? [];
  const found = [...textViolations({ field: "subject", text: letter.subject, banned, numbers, opening: false })];
  if (!paragraphs.some((paragraph) => paragraph.trim())) found.push(violation("R14", "error", "paragraphs.0", "", "La lettre est vide."));
  paragraphs.forEach((paragraph, index) => {
    found.push(...textViolations({ field: `paragraphs.${index}`, text: paragraph, banned, numbers, opening: true }));
  });
  const company = application.analysis?.company?.trim() ?? "";
  const whole = fold([letter.subject ?? "", ...paragraphs].join("\n"));
  if (company && paragraphs.length && !containsTerm(whole, fold(company))) {
    found.push(violation("R10", "error", "paragraphs.0", company, `La lettre doit citer ${company}.`));
  }
  return found;
}

export function hasErrors(violations) {
  return violations.some((item) => item.level === "error");
}

export function errorFields(violations) {
  return [...new Set(violations.filter((item) => item.level === "error").map((item) => item.field))];
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/checker.test.js`
Expected: PASS, 14 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/checker.js app/test/checker.test.js
git commit -m "feat: enforce the writing rules on CV and letter drafts"
```

---

### Task 6: Lessons

**Files:**
- Create: `app/js/lessons.js`
- Test: `app/test/lessons.test.js`

**Interfaces:**
- Consumes: `DOMAINS`, `DOMAIN_LABELS` (Task 4); `slug` (Task 2).
- Produces:
  - `Lesson = {id, domain, company, role, contract, date: "YYYY-MM", missing: string[], superfluous: string[], rule, source: "refus" | "jury" | "personnel"}`
  - `LESSON_SOURCES`, `PERSONAL_CAP` (10), `SHARED_CAP` (12)
  - `validateLesson(lesson): {ok, errors}` (English messages, used by the corpus build)
  - `selectLessons({personal, shared, domain}): {personal: Lesson[], shared: Lesson[]}`
  - `lessonsForPrompt({personal, shared}): string` (empty string when both lists are empty)
  - `lessonToText(lesson): string`, `linesToList(text): string[]`
  - `newPersonalLesson({application, missing, superfluous, rule, date, existingIds}): Lesson`

- [ ] **Step 1: Write the failing tests in `app/test/lessons.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateLesson, selectLessons, lessonsForPrompt, lessonToText, linesToList, newPersonalLesson } from "../js/lessons.js";

const seed = (overrides = {}) => ({
  id: "2026-02-perception",
  domain: "embedded",
  company: "Équipementier automobile",
  role: "Ingénieur R&D",
  contract: "stage",
  date: "2026-02",
  missing: ["C++ absent"],
  superfluous: ["Note du bac"],
  rule: "Citer C++.",
  source: "refus",
  ...overrides
});

test("validateLesson accepts a complete lesson", () => {
  assert.deepEqual(validateLesson(seed()), { ok: true, errors: [] });
});

test("validateLesson reports each problem", () => {
  const result = validateLesson(seed({ id: "perception", domain: "space", date: "2026", source: "rumeur", missing: "x" }));
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 5);
  assert.deepEqual(validateLesson(seed({ rule: " ", missing: [], superfluous: [] })).errors, ["lesson is empty"]);
});

test("selectLessons keeps the domain and general lessons, most recent first, capped", () => {
  const shared = [
    seed({ id: "2026-01-a", date: "2026-01", domain: "web" }),
    seed({ id: "2026-03-b", date: "2026-03", domain: "general" }),
    seed({ id: "2026-02-c", date: "2026-02", domain: "embedded" }),
    ...Array.from({ length: 15 }, (_, index) => seed({ id: `2025-01-x${index}`, date: "2025-01" }))
  ];
  const personal = Array.from({ length: 12 }, (_, index) => seed({ id: `2026-0${(index % 9) + 1}-p${index}`, date: `2026-0${(index % 9) + 1}`, source: "personnel" }));
  const selected = selectLessons({ personal, shared, domain: "embedded" });
  assert.equal(selected.personal.length, 10);
  assert.equal(selected.personal[0].date, "2026-09");
  assert.equal(selected.shared.length, 12);
  assert.deepEqual(selected.shared.slice(0, 2).map((lesson) => lesson.id), ["2026-03-b", "2026-02-c"]);
  assert.ok(!selected.shared.some((lesson) => lesson.domain === "web"));
});

test("lessonsForPrompt renders both blocks or nothing", () => {
  assert.equal(lessonsForPrompt({ personal: [], shared: [] }), "");
  const text = lessonsForPrompt({ personal: [seed({ source: "personnel" })], shared: [seed()] });
  assert.ok(text.includes("Leçons tirées des refus de cette personne"));
  assert.ok(text.includes("Leçons tirées des refus de la promo"));
  assert.ok(text.includes("1. Citer C++. (manquait : C++ absent. en trop : Note du bac)"));
});

test("lessonToText gives a copyable summary", () => {
  const text = lessonToText(seed());
  assert.ok(text.includes("Domaine : Embarqué et systèmes"));
  assert.ok(text.includes("Poste et contrat : Ingénieur R&D, stage"));
  assert.ok(text.includes("Règle à retenir : Citer C++."));
});

test("linesToList splits and trims", () => {
  assert.deepEqual(linesToList(" a \n\n b\r\nc "), ["a", "b", "c"]);
  assert.deepEqual(linesToList(undefined), []);
});

test("newPersonalLesson builds a unique personal lesson from an application", () => {
  const application = { company: "Nexatek Robotics", role: "Alternance embarqué", analysis: { domain: "embedded", contract: "alternance" } };
  const lesson = newPersonalLesson({ application, missing: ["ROS"], superfluous: [], rule: " Citer ROS. ", date: "2026-09", existingIds: ["2026-09-nexatek_robotics"] });
  assert.equal(lesson.id, "2026-09-nexatek_robotics_2");
  assert.equal(lesson.rule, "Citer ROS.");
  assert.equal(lesson.domain, "embedded");
  assert.equal(lesson.source, "personnel");
  assert.deepEqual(validateLesson(lesson), { ok: true, errors: [] });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/lessons.test.js`
Expected: FAIL with `Cannot find module` for `../js/lessons.js`.

- [ ] **Step 3: Implement `app/js/lessons.js`**

```js
import { DOMAINS, DOMAIN_LABELS } from "./rules.js";
import { slug } from "./filenames.js";

export const LESSON_SOURCES = ["refus", "jury", "personnel"];
export const PERSONAL_CAP = 10;
export const SHARED_CAP = 12;
const ID_PATTERN = /^\d{4}-\d{2}-[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

export function validateLesson(lesson) {
  if (!lesson || typeof lesson !== "object") return { ok: false, errors: ["lesson is not an object"] };
  const errors = [];
  if (!ID_PATTERN.test(lesson.id ?? "")) errors.push(`invalid id: ${lesson.id}`);
  if (!DOMAINS.includes(lesson.domain)) errors.push(`invalid domain: ${lesson.domain}`);
  if (!/^\d{4}-\d{2}$/.test(lesson.date ?? "")) errors.push(`invalid date: ${lesson.date}`);
  if (!LESSON_SOURCES.includes(lesson.source)) errors.push(`invalid source: ${lesson.source}`);
  for (const key of ["company", "role", "contract", "rule"]) {
    if (typeof lesson[key] !== "string") errors.push(`${key} must be a string`);
  }
  for (const key of ["missing", "superfluous"]) {
    if (!Array.isArray(lesson[key]) || lesson[key].some((item) => typeof item !== "string")) errors.push(`${key} must be a list of strings`);
  }
  if (errors.length === 0 && !lesson.rule.trim() && !lesson.missing.length && !lesson.superfluous.length) errors.push("lesson is empty");
  return { ok: errors.length === 0, errors };
}

const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

export function selectLessons({ personal, shared, domain }) {
  return {
    personal: [...personal].sort(byDateDesc).slice(0, PERSONAL_CAP),
    shared: shared
      .filter((lesson) => lesson.domain === domain || lesson.domain === "general")
      .sort(byDateDesc)
      .slice(0, SHARED_CAP)
  };
}

function lessonLine(lesson, index) {
  const details = [
    lesson.missing.length ? `manquait : ${lesson.missing.join(" ; ")}` : "",
    lesson.superfluous.length ? `en trop : ${lesson.superfluous.join(" ; ")}` : ""
  ].filter(Boolean).join(". ");
  const rule = lesson.rule.trim() || "voir le détail";
  return `${index + 1}. ${rule}${details ? ` (${details})` : ""}`;
}

export function lessonsForPrompt({ personal, shared }) {
  const blocks = [];
  if (personal.length) blocks.push(["Leçons tirées des refus de cette personne :", ...personal.map(lessonLine)].join("\n"));
  if (shared.length) blocks.push(["Leçons tirées des refus de la promo :", ...shared.map(lessonLine)].join("\n"));
  return blocks.length ? ["Applique ces leçons en priorité.", ...blocks].join("\n\n") : "";
}

export function lessonToText(lesson) {
  return [
    `Domaine : ${DOMAIN_LABELS[lesson.domain] ?? lesson.domain}`,
    `Entreprise ou secteur : ${lesson.company}`,
    `Poste et contrat : ${[lesson.role, lesson.contract].filter(Boolean).join(", ")}`,
    `Ce qui manquait : ${lesson.missing.join(" ; ") || "rien de noté"}`,
    `Ce qui était en trop : ${lesson.superfluous.join(" ; ") || "rien de noté"}`,
    `Règle à retenir : ${lesson.rule || "à formuler"}`
  ].join("\n");
}

export function linesToList(text) {
  return String(text ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

export function newPersonalLesson({ application, missing, superfluous, rule, date, existingIds = [] }) {
  const base = `${date}-${slug(application.company || application.role || "candidature", 30) || "candidature"}`;
  let id = base;
  let counter = 2;
  while (existingIds.includes(id)) {
    id = `${base}_${counter}`;
    counter += 1;
  }
  return {
    id,
    domain: application.analysis?.domain ?? "general",
    company: application.company ?? "",
    role: application.role ?? "",
    contract: application.analysis?.contract ?? "",
    date,
    missing,
    superfluous,
    rule: String(rule ?? "").trim(),
    source: "personnel"
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/lessons.test.js`
Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/lessons.js app/test/lessons.test.js
git commit -m "feat: add lesson validation, selection and prompt rendering"
```

---

### Task 7: Shared corpus and its build script

**Files:**
- Create: `corpus/lessons.json`, `corpus/meta.json`
- Create: `scripts/build-corpus.mjs`
- Generated and committed: `corpus/LESSONS.md`, `app/js/corpus-data.js`
- Test: `app/test/corpus.test.js`

**Interfaces:**
- Consumes: `validateLesson` (Task 6); `DOMAINS`, `DOMAIN_LABELS` (Task 4).
- Produces:
  - `app/js/corpus-data.js` exporting `LESSONS: Lesson[]` and `CORPUS_META: {formUrl: string, lastCuration: string}`
  - `PATHS`, `checkCorpus(lessons, meta)` (throws one `Error` listing every problem), `renderCorpusModule(lessons, meta): string`, `renderLessonsMarkdown(lessons, meta): string`, `buildCorpus(paths = PATHS): Promise<{count}>`
  - `npm run corpus` regenerates both outputs.

- [ ] **Step 1: Create `corpus/lessons.json` from section 8 of Loic's `CLAUDE.md`**

```json
[
  {
    "id": "2026-02-perception-vehicule-autonome",
    "domain": "embedded",
    "company": "Équipementier automobile",
    "role": "Ingénieur R&D perception IA pour véhicules autonomes",
    "contract": "stage",
    "date": "2026-02",
    "missing": [
      "Vision par ordinateur peu visible : détection, suivi et segmentation non détaillés",
      "C++ absent du CV",
      "ROS et ROS2 jamais mentionnés",
      "Fusion de capteurs décrite trop vaguement",
      "Rôle exact sur le SLAM non précisé"
    ],
    "superfluous": [
      "Note du baccalauréat",
      "Accroche vague du type « j'aime explorer de nouvelles approches »",
      "Expérience fintech placée en bonne position",
      "Projet multi-agents agricole hors sujet"
    ],
    "rule": "Pour un poste de perception, placer en tête le projet de robotique en détaillant le travail sur la détection, le lidar et la caméra, citer C++ et ROS même à niveau intermédiaire, et retirer ce qui relève du web ou de la fintech.",
    "source": "refus"
  },
  {
    "id": "2026-04-jury-soft-skills",
    "domain": "general",
    "company": "Jury de simulation d'entretien en CFA",
    "role": "Candidature en alternance",
    "contract": "alternance",
    "date": "2026-04",
    "missing": [
      "Qualités humaines absentes du CV et de la lettre",
      "Aucune preuve dans la lettre que le métier de l'entreprise a été compris"
    ],
    "superfluous": [
      "Listes de technologies sans contexte",
      "Lettre construite comme un rapport technique"
    ],
    "rule": "Raconter chaque expérience avec ce qu'elle a appris, glisser les qualités humaines dans le récit plutôt qu'en liste, et consacrer au moins un paragraphe de la lettre au métier de l'entreprise.",
    "source": "jury"
  },
  {
    "id": "2026-04-fin-de-stage",
    "domain": "general",
    "company": "Jury de simulation d'entretien en CFA",
    "role": "Lettre de motivation",
    "contract": "alternance",
    "date": "2026-04",
    "missing": [],
    "superfluous": ["La formule « libéré de mon stage » pour parler de la fin d'un stage en cours"],
    "rule": "Parler de la fin d'un stage avec « à l'issue de mon stage » ou « fort de mon stage », jamais avec « libéré de » ou « une fois terminé ».",
    "source": "jury"
  }
]
```

- [ ] **Step 2: Ask Loic how to name the first seed**

The first lesson uses the sector label `Équipementier automobile`. Ask Loic whether the corpus should name the company from section 8.1 of his `CLAUDE.md` instead (the corpus is public). If he says yes, replace the `company` value of `2026-02-perception-vehicule-autonome` with the exact name he gives; otherwise keep the label.

- [ ] **Step 3: Create `corpus/meta.json`**

```json
{
  "formUrl": "",
  "lastCuration": "2026-09-29"
}
```

- [ ] **Step 4: Write the failing tests in `app/test/corpus.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkCorpus, renderCorpusModule, renderLessonsMarkdown, buildCorpus, PATHS } from "../../scripts/build-corpus.mjs";
import { LESSONS, CORPUS_META } from "../js/corpus-data.js";

const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const lessons = () => JSON.parse(read(PATHS.lessons));
const meta = () => JSON.parse(read(PATHS.meta));

test("the shipped corpus is valid and non-empty", () => {
  assert.doesNotThrow(() => checkCorpus(lessons(), meta()));
  assert.ok(lessons().length >= 3);
});

test("checkCorpus rejects duplicates, invalid records and bad meta", () => {
  const [first] = lessons();
  assert.throws(() => checkCorpus([first, first], meta()), /duplicate id/);
  assert.throws(() => checkCorpus([{ ...first, domain: "space" }], meta()), /invalid domain/);
  assert.throws(() => checkCorpus(lessons(), { formUrl: 3 }), /meta\.json/);
  assert.throws(() => checkCorpus({}, meta()), /array/);
});

test("the generated module is in sync with corpus/", () => {
  assert.equal(read(PATHS.module), renderCorpusModule(lessons(), meta()));
  assert.deepEqual(LESSONS, lessons());
  assert.deepEqual(CORPUS_META, meta());
});

test("LESSONS.md groups lessons by domain and is in sync", () => {
  const markdown = renderLessonsMarkdown(lessons(), meta());
  assert.ok(markdown.startsWith("# Leçons de la promo"));
  assert.ok(markdown.includes("## Embarqué et systèmes"));
  assert.ok(markdown.includes("## Toutes candidatures"));
  assert.equal(read(PATHS.markdown), markdown);
});

test("buildCorpus writes both outputs", async () => {
  const directory = mkdtempSync(join(tmpdir(), "corpus-"));
  const paths = {
    lessons: join(directory, "lessons.json"),
    meta: join(directory, "meta.json"),
    markdown: join(directory, "LESSONS.md"),
    module: join(directory, "corpus-data.js")
  };
  writeFileSync(paths.lessons, JSON.stringify(lessons()));
  writeFileSync(paths.meta, JSON.stringify(meta()));
  const result = await buildCorpus(paths);
  assert.equal(result.count, lessons().length);
  assert.equal(read(paths.module), renderCorpusModule(lessons(), meta()));
  assert.equal(read(paths.markdown), renderLessonsMarkdown(lessons(), meta()));
});
```

- [ ] **Step 5: Run the tests to verify they fail**

Run: `node --test app/test/corpus.test.js`
Expected: FAIL with `Cannot find module` for `scripts/build-corpus.mjs`.

- [ ] **Step 6: Implement `scripts/build-corpus.mjs`**

```js
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateLesson } from "../app/js/lessons.js";
import { DOMAINS, DOMAIN_LABELS } from "../app/js/rules.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const PATHS = {
  lessons: join(ROOT, "corpus", "lessons.json"),
  meta: join(ROOT, "corpus", "meta.json"),
  markdown: join(ROOT, "corpus", "LESSONS.md"),
  module: join(ROOT, "app", "js", "corpus-data.js")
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
      lines.push(`- Règle : ${lesson.rule}`, "");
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
```

- [ ] **Step 7: Generate the outputs**

Run: `npm run corpus`
Expected: `corpus: 3 lessons`, and the files `app/js/corpus-data.js` and `corpus/LESSONS.md` exist.

- [ ] **Step 8: Run the tests to verify they pass**

Run: `node --test app/test/corpus.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 9: Run the whole suite**

Run: `npm test`
Expected: PASS, every test from Tasks 2 to 7, including the repository dash guard.

- [ ] **Step 10: Commit**

```bash
git add corpus scripts/build-corpus.mjs app/js/corpus-data.js app/test/corpus.test.js
git commit -m "feat: add the shared rejection corpus and its build script"
```

---

### Task 8: Offer analysis post-processing and draft fields

**Files:**
- Create: `app/js/analysis.js`
- Create: `app/js/fields.js`
- Test: `app/test/analysis.test.js`, `app/test/fields.test.js`

**Interfaces:**
- Consumes: `DOMAINS`, `DEFAULT_COLOR` (Task 4); `fold` (Task 2); `profileSkillSet` (Task 3).
- Produces:
  - `Analysis = {company, role, contract, domain, keywords: string[], requirements: string[], selection: {id, reason, keywords}[], skills: {category, items}[], headline, color}`
  - `MAX_SELECTION` (4), `sanitizeAnalysis(raw, profile): Analysis`, `selectionBounds(profile): {min, max}`, `isSelectionValid(ids, profile): boolean`
  - `getField(draft, path)`, `setField(draft, path, value): draft` (pure, only `hook`, `headline`, `subject`, `bullets.<id>`, `bullets.<id>.<index>`, `paragraphs.<index>`)

- [ ] **Step 1: Write the failing tests**

`app/test/analysis.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sanitizeAnalysis, selectionBounds, isSelectionValid } from "../js/analysis.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));

test("sanitizeAnalysis keeps known ids once, at most four", () => {
  const raw = { selection: [{ id: "exp-2", reason: " PID " }, { id: "exp-9" }, { id: "exp-2" }, { id: "exp-1" }, { id: "exp-3" }, { id: "exp-4" }, { id: "exp-1" }] };
  const analysis = sanitizeAnalysis(raw, fixture());
  assert.deepEqual(analysis.selection.map((item) => item.id), ["exp-2", "exp-1", "exp-3", "exp-4"]);
  assert.equal(analysis.selection[0].reason, "PID");
  assert.deepEqual(analysis.selection[1].keywords, []);
});

test("skills are limited to the profile, case and accent insensitive", () => {
  const raw = { skills: [{ category: "Langages", items: ["python", "Rust", "C++"] }, { category: "Cloud", items: ["AWS"] }, { category: "", items: ["C"] }] };
  assert.deepEqual(sanitizeAnalysis(raw, fixture()).skills, [{ category: "Langages", items: ["python", "C++"] }]);
});

test("domain, color and strings default safely", () => {
  const fallback = sanitizeAnalysis({ domain: "space", color: "red", company: 3 }, fixture());
  assert.equal(fallback.domain, "general");
  assert.equal(fallback.color, "#23377B");
  assert.equal(fallback.company, "");
  assert.equal(fallback.headline, "");
  assert.deepEqual(fallback.keywords, []);
  const valid = sanitizeAnalysis({ domain: "data", color: "#00205b" }, fixture());
  assert.equal(valid.domain, "data");
  assert.equal(valid.color, "#00205B");
  assert.deepEqual(sanitizeAnalysis(null, fixture()).selection, []);
});

test("selectionBounds and isSelectionValid", () => {
  assert.deepEqual(selectionBounds(fixture()), { min: 3, max: 4 });
  const small = { ...fixture(), experiences: fixture().experiences.slice(0, 2) };
  assert.deepEqual(selectionBounds(small), { min: 2, max: 4 });
  assert.equal(isSelectionValid(["exp-1", "exp-2", "exp-3"], fixture()), true);
  assert.equal(isSelectionValid(["exp-1", "exp-2"], fixture()), false);
  assert.equal(isSelectionValid(["exp-1", "exp-1", "exp-2"], fixture()), false);
  assert.equal(isSelectionValid(["exp-1", "exp-2", "exp-9"], fixture()), false);
  assert.equal(isSelectionValid(["exp-1", "exp-2"], small), true);
});
```

`app/test/fields.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { getField, setField } from "../js/fields.js";

const draft = () => ({ headline: "H", hook: "A", bullets: { "exp-1": ["b0", "b1"] }, subject: "S", paragraphs: ["p0", "p1"] });

test("getField reads every path shape", () => {
  assert.equal(getField(draft(), "hook"), "A");
  assert.deepEqual(getField(draft(), "bullets.exp-1"), ["b0", "b1"]);
  assert.equal(getField(draft(), "bullets.exp-1.1"), "b1");
  assert.equal(getField(draft(), "bullets.exp-9.0"), "");
  assert.equal(getField(draft(), "paragraphs.1"), "p1");
  assert.equal(getField(draft(), "subject"), "S");
});

test("setField writes without mutating the input", () => {
  const original = draft();
  const next = setField(original, "bullets.exp-1.0", "nouveau");
  assert.equal(next.bullets["exp-1"][0], "nouveau");
  assert.equal(original.bullets["exp-1"][0], "b0");
  assert.deepEqual(setField(original, "bullets.exp-2", [" x ", "", "y"]).bullets["exp-2"], ["x", "y"]);
  assert.equal(setField(original, "paragraphs.0", "P").paragraphs[0], "P");
  assert.equal(setField(original, "hook", "Z").hook, "Z");
});

test("setField ignores wrong types and unknown fields", () => {
  const original = draft();
  assert.deepEqual(setField(original, "hook", ["x"]), original);
  assert.deepEqual(setField(original, "bullets.exp-1", "x"), original);
  assert.deepEqual(setField(original, "__proto__", "x"), original);
  assert.deepEqual(setField(original, "color", "#000000"), original);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/analysis.test.js app/test/fields.test.js`
Expected: FAIL with `Cannot find module` for `analysis.js` and `fields.js`.

- [ ] **Step 3: Implement `app/js/analysis.js`**

```js
import { DOMAINS, DEFAULT_COLOR } from "./rules.js";
import { fold } from "./text.js";
import { profileSkillSet } from "./profile.js";

export const MAX_SELECTION = 4;

const text = (value) => (typeof value === "string" ? value.trim() : "");
const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);

export function selectionBounds(profile) {
  return { min: Math.min(3, profile.experiences.length), max: MAX_SELECTION };
}

export function isSelectionValid(ids, profile) {
  const { min, max } = selectionBounds(profile);
  const known = new Set(profile.experiences.map((item) => item.id));
  return ids.length >= min && ids.length <= max && new Set(ids).size === ids.length && ids.every((id) => known.has(id));
}

export function sanitizeAnalysis(raw, profile) {
  const source = raw && typeof raw === "object" ? raw : {};
  const known = new Set(profile.experiences.map((item) => item.id));
  const seen = new Set();
  const selection = [];
  for (const item of Array.isArray(source.selection) ? source.selection : []) {
    const id = text(item?.id);
    if (!known.has(id) || seen.has(id) || selection.length >= MAX_SELECTION) continue;
    seen.add(id);
    selection.push({ id, reason: text(item.reason), keywords: textList(item.keywords) });
  }
  const skillSet = profileSkillSet(profile);
  const skills = (Array.isArray(source.skills) ? source.skills : [])
    .map((group) => ({ category: text(group?.category), items: textList(group?.items).filter((item) => skillSet.has(fold(item))) }))
    .filter((group) => group.category && group.items.length);
  const color = text(source.color);
  return {
    company: text(source.company),
    role: text(source.role),
    contract: text(source.contract),
    domain: DOMAINS.includes(source.domain) ? source.domain : "general",
    keywords: textList(source.keywords),
    requirements: textList(source.requirements),
    selection,
    skills,
    headline: text(source.headline),
    color: /^#[0-9a-f]{6}$/i.test(color) ? color.toUpperCase() : DEFAULT_COLOR
  };
}
```

- [ ] **Step 4: Implement `app/js/fields.js`**

```js
const TEXT_FIELDS = new Set(["hook", "headline", "subject"]);

export function getField(draft, path) {
  const [head, key, index] = path.split(".");
  if (head === "bullets") {
    const list = draft.bullets?.[key] ?? [];
    return index === undefined ? list : list[Number(index)] ?? "";
  }
  if (head === "paragraphs") return draft.paragraphs?.[Number(key)] ?? "";
  return TEXT_FIELDS.has(head) ? draft[head] ?? "" : "";
}

export function setField(draft, path, value) {
  const next = structuredClone(draft);
  const [head, key, index] = path.split(".");
  if (head === "bullets") {
    next.bullets = { ...(next.bullets ?? {}) };
    if (index === undefined) {
      if (Array.isArray(value)) next.bullets[key] = value.map((item) => String(item).trim()).filter(Boolean);
    } else if (typeof value === "string") {
      const list = [...(next.bullets[key] ?? [])];
      list[Number(index)] = value;
      next.bullets[key] = list;
    }
    return next;
  }
  if (head === "paragraphs") {
    if (typeof value === "string") {
      const list = [...(next.paragraphs ?? [])];
      list[Number(key)] = value;
      next.paragraphs = list;
    }
    return next;
  }
  if (TEXT_FIELDS.has(head) && typeof value === "string") next[head] = value;
  return next;
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `node --test app/test/analysis.test.js app/test/fields.test.js`
Expected: PASS, 7 tests.

- [ ] **Step 6: Commit**

```bash
git add app/js/analysis.js app/js/fields.js app/test/analysis.test.js app/test/fields.test.js
git commit -m "feat: sanitize the offer analysis and address draft fields by path"
```

---

### Task 9: One-page fit

**Files:**
- Create: `app/js/fit.js`
- Test: `app/test/fit.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `Layout = {order: string[] (ranking, best first), bullets: {[id]: string[]}, extrasLimit: number | null, extrasCount: number}`
  - `MAX_FIT_ROUNDS` (20)
  - `layoutFrom(application, extrasCount): Layout`, `applyLayout(application, layout): application`
  - `nextTrim(layout): {layout, action: "bullet" | "extras" | "experience" | "bullet-min"} | null`
  - `fitToOnePage({layout, render}): Promise<{layout, pageCount, blob, fits}>` where `render(layout): Promise<{pageCount, blob}>`

- [ ] **Step 1: Write the failing tests in `app/test/fit.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextTrim, fitToOnePage, layoutFrom, applyLayout } from "../js/fit.js";

const layout = (overrides = {}) => ({
  order: ["a", "b", "c", "d"],
  bullets: { a: ["a1", "a2", "a3"], b: ["b1", "b2", "b3"], c: ["c1", "c2", "c3"], d: ["d1", "d2", "d3"] },
  extrasLimit: null,
  extrasCount: 4,
  ...overrides
});

function sequence(start) {
  const actions = [];
  let current = start;
  for (let step = nextTrim(current); step; step = nextTrim(current)) {
    actions.push(step.action);
    current = step.layout;
  }
  return { actions, final: current };
}

test("nextTrim follows the order of the spec", () => {
  const { actions, final } = sequence(layout());
  assert.deepEqual(actions, ["bullet", "bullet", "bullet", "bullet", "extras", "experience", "bullet-min", "bullet-min", "bullet-min"]);
  assert.deepEqual(final.order, ["a", "b", "c"]);
  assert.deepEqual(final.bullets, { a: ["a1"], b: ["b1"], c: ["c1"] });
  assert.equal(final.extrasLimit, 2);
});

test("nextTrim trims the lowest-ranked experience first", () => {
  const step = nextTrim(layout());
  assert.deepEqual(step.layout.bullets.d, ["d1", "d2"]);
  assert.deepEqual(step.layout.bullets.a, ["a1", "a2", "a3"]);
});

test("nextTrim never mutates its input", () => {
  const start = layout();
  nextTrim(start);
  assert.deepEqual(start, layout());
});

test("extras are skipped when there are two or fewer", () => {
  const { actions } = sequence(layout({ extrasCount: 2, order: ["a", "b", "c"], bullets: { a: ["a1", "a2"], b: ["b1"], c: ["c1"] } }));
  assert.deepEqual(actions, ["bullet-min"]);
});

const pagesFor = (current) => (Object.values(current.bullets).flat().length > 6 ? 2 : 1);

test("fitToOnePage trims until the document fits", async () => {
  let renders = 0;
  const result = await fitToOnePage({
    layout: layout(),
    render: async (current) => {
      renders += 1;
      return { pageCount: pagesFor(current), blob: `blob-${renders}` };
    }
  });
  assert.equal(result.fits, true);
  assert.equal(result.pageCount, 1);
  assert.ok(Object.values(result.layout.bullets).flat().length <= 6);
  assert.equal(result.blob, `blob-${renders}`);
});

test("fitToOnePage stops when nothing is left to trim", async () => {
  const result = await fitToOnePage({ layout: layout(), render: async () => ({ pageCount: 2, blob: "b" }) });
  assert.equal(result.fits, false);
  assert.deepEqual(result.layout.order, ["a", "b", "c"]);
});

test("layoutFrom and applyLayout round-trip an application", () => {
  const application = { selection: ["exp-1", "exp-2"], cvDraft: { hook: "h", bullets: { "exp-1": ["x", "y"], "exp-2": ["z"], "exp-3": ["old"] } }, extrasLimit: null };
  const start = layoutFrom(application, 2);
  assert.deepEqual(start, { order: ["exp-1", "exp-2"], bullets: { "exp-1": ["x", "y"], "exp-2": ["z"] }, extrasLimit: null, extrasCount: 2 });
  const applied = applyLayout(application, { ...start, order: ["exp-1"], bullets: { "exp-1": ["x"] }, extrasLimit: 2 });
  assert.deepEqual(applied.selection, ["exp-1"]);
  assert.deepEqual(applied.cvDraft.bullets["exp-1"], ["x"]);
  assert.equal(applied.cvDraft.hook, "h");
  assert.equal(applied.extrasLimit, 2);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/fit.test.js`
Expected: FAIL with `Cannot find module` for `../js/fit.js`.

- [ ] **Step 3: Implement `app/js/fit.js`**

```js
export const MAX_FIT_ROUNDS = 20;

function copyLayout(layout) {
  return {
    ...layout,
    order: [...layout.order],
    bullets: Object.fromEntries(Object.entries(layout.bullets).map(([id, list]) => [id, [...list]]))
  };
}

export function layoutFrom(application, extrasCount) {
  return {
    order: [...application.selection],
    bullets: Object.fromEntries(application.selection.map((id) => [id, [...(application.cvDraft?.bullets?.[id] ?? [])]])),
    extrasLimit: application.extrasLimit ?? null,
    extrasCount
  };
}

export function applyLayout(application, layout) {
  return {
    ...application,
    selection: [...layout.order],
    cvDraft: { ...application.cvDraft, bullets: { ...application.cvDraft.bullets, ...layout.bullets } },
    extrasLimit: layout.extrasLimit
  };
}

export function nextTrim(layout) {
  const lowestFirst = [...layout.order].reverse();
  const count = (id) => layout.bullets[id]?.length ?? 0;
  const withoutLastBullet = (id, action) => {
    const next = copyLayout(layout);
    next.bullets[id].pop();
    return { layout: next, action };
  };
  const crowded = lowestFirst.find((id) => count(id) > 2);
  if (crowded) return withoutLastBullet(crowded, "bullet");
  if (layout.extrasLimit === null && layout.extrasCount > 2) return { layout: { ...copyLayout(layout), extrasLimit: 2 }, action: "extras" };
  if (layout.order.length > 3) {
    const next = copyLayout(layout);
    const dropped = next.order.pop();
    delete next.bullets[dropped];
    return { layout: next, action: "experience" };
  }
  const reducible = lowestFirst.find((id) => count(id) > 1);
  if (reducible) return withoutLastBullet(reducible, "bullet-min");
  return null;
}

export async function fitToOnePage({ layout, render }) {
  let current = layout;
  let result = await render(current);
  let rounds = 0;
  while (result.pageCount > 1 && rounds < MAX_FIT_ROUNDS) {
    const step = nextTrim(current);
    if (!step) break;
    current = step.layout;
    result = await render(current);
    rounds += 1;
  }
  return { layout: current, pageCount: result.pageCount, blob: result.blob, fits: result.pageCount <= 1 };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/fit.test.js`
Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/fit.js app/test/fit.test.js
git commit -m "feat: trim a CV to one page in the order set by the spec"
```

---

### Task 10: CV and letter view models

**Files:**
- Create: `app/js/cv-model.js`
- Test: `app/test/cv-model.test.js`

**Interfaces:**
- Consumes: `sanitizeText`, `DEFAULT_COLOR` (Task 4).
- Produces:
  - `CvModel = {fullName, headline, availability, city, phone, email, links: {url, label}[], hook, education: {school, degree, period, details}[], skills: {category, items}[], languages: string[], experiences: {id, title, context, period, tech, bullets}[], extras: {title, period, details}[], color}`
  - `LetterModel = {fullName, status, city, phone, email, dateLine, company, subject, paragraphs: string[], color}`
  - `buildCvModel({profile, application}): CvModel` (experiences in `application.selection` order, every string sanitized, skills from `cvDraft.skills` or the whole profile when empty, extras capped by `application.extrasLimit`)
  - `buildLetterModel({profile, application, dateText}): LetterModel`
  - `frenchLongDate(date): string` ("29 septembre 2026")

- [ ] **Step 1: Write the failing tests in `app/test/cv-model.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel, frenchLongDate } from "../js/cv-model.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const application = () => ({
  company: "Nexatek Robotics",
  analysis: { company: "Nexatek Robotics" },
  selection: ["exp-2", "exp-1"],
  color: "#002D72",
  extrasLimit: null,
  cvDraft: {
    headline: "Alternance \u2014 Embarqué",
    hook: "Accroche.",
    bullets: { "exp-1": ["Puce A", " "], "exp-2": ["Puce B"] },
    skills: [{ category: "Langages", items: ["C", "C++"] }]
  },
  letterDraft: { subject: "Candidature", paragraphs: ["Un.", " ", "Deux."] }
});

test("buildCvModel follows the selection order and sanitizes facts", () => {
  const profile = fixture();
  profile.experiences[0].period = "2025\u20132026";
  const model = buildCvModel({ profile, application: application() });
  assert.deepEqual(model.experiences.map((item) => item.id), ["exp-2", "exp-1"]);
  assert.equal(model.headline, "Alternance, Embarqué");
  assert.equal(model.experiences[1].period, "2025 à 2026");
  assert.deepEqual(model.experiences[1].bullets, ["Puce A"]);
  assert.equal(model.experiences[0].context, "ENSEA, projet d'équipe de 4 personnes");
  assert.equal(model.experiences[1].context, "Nexatek, Massy");
  assert.equal(model.experiences[1].tech, "C, STM32, FreeRTOS, I2C");
  assert.equal(model.color, "#002D72");
  assert.deepEqual(model.languages, ["Anglais (C1)"]);
  assert.deepEqual(model.links, [{ url: "https://github.com/exemple", label: "github.com/exemple" }]);
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(model)));
});

test("buildCvModel applies the extras limit and falls back to profile skills", () => {
  assert.equal(buildCvModel({ profile: fixture(), application: { ...application(), extrasLimit: 1 } }).extras.length, 1);
  assert.equal(buildCvModel({ profile: fixture(), application: application() }).extras.length, 2);
  const noSkills = buildCvModel({ profile: fixture(), application: { ...application(), cvDraft: { ...application().cvDraft, skills: [] } } });
  assert.deepEqual(noSkills.skills.map((group) => group.category), ["Langages", "Outils"]);
});

test("buildLetterModel builds the date line and drops empty paragraphs", () => {
  const model = buildLetterModel({ profile: fixture(), application: application(), dateText: "29 septembre 2026" });
  assert.equal(model.dateLine, "Cergy, le 29 septembre 2026");
  assert.equal(model.status, "Cycle ingénieur, systèmes embarqués, ENSEA");
  assert.deepEqual(model.paragraphs, ["Un.", "Deux."]);
  assert.equal(model.company, "Nexatek Robotics");
});

test("frenchLongDate formats in French", () => {
  assert.equal(frenchLongDate(new Date(2026, 8, 29)), "29 septembre 2026");
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/cv-model.test.js`
Expected: FAIL with `Cannot find module` for `../js/cv-model.js`.

- [ ] **Step 3: Implement `app/js/cv-model.js`**

```js
import { sanitizeText } from "./sanitize.js";
import { DEFAULT_COLOR } from "./rules.js";

const clean = (value) => sanitizeText(value ?? "").trim();

function linkLabel(link) {
  return clean(link.label || link.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""));
}

function contextLine(experience) {
  const parts = [experience.organization, experience.location].filter(Boolean);
  if (experience.team.collective) {
    parts.push(experience.team.size ? `projet d'équipe de ${experience.team.size} personnes` : "projet d'équipe");
  }
  return clean(parts.join(", "));
}

export function buildCvModel({ profile, application }) {
  const draft = application.cvDraft ?? { headline: "", hook: "", bullets: {}, skills: [] };
  const extras = [...profile.awards, ...profile.engagements];
  const limit = application.extrasLimit ?? extras.length;
  const skills = draft.skills?.length ? draft.skills : profile.skills;
  return {
    fullName: clean(profile.identity.fullName),
    headline: clean(draft.headline),
    availability: clean(profile.availability.display),
    city: clean(profile.identity.city),
    phone: clean(profile.identity.phone),
    email: clean(profile.identity.email),
    links: profile.identity.links.map((link) => ({ url: link.url, label: linkLabel(link) })),
    hook: clean(draft.hook),
    education: profile.education.map((item) => ({ school: clean(item.school), degree: clean(item.degree), period: clean(item.period), details: clean(item.details) })),
    skills: skills.map((group) => ({ category: clean(group.category), items: group.items.map(clean) })),
    languages: profile.languages.map((item) => clean(item.level ? `${item.name} (${item.level})` : item.name)),
    experiences: application.selection
      .map((id) => profile.experiences.find((item) => item.id === id))
      .filter(Boolean)
      .map((item) => ({
        id: item.id,
        title: clean(item.title),
        context: contextLine(item),
        period: clean(item.period),
        tech: clean(item.tech.slice(0, 4).join(", ")),
        bullets: (draft.bullets?.[item.id] ?? []).map(clean).filter(Boolean)
      })),
    extras: extras.slice(0, limit).map((item) => ({ title: clean(item.title), period: clean(item.period), details: clean(item.details) })),
    color: application.color || DEFAULT_COLOR
  };
}

export function frenchLongDate(date) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function buildLetterModel({ profile, application, dateText }) {
  const letter = application.letterDraft ?? { subject: "", paragraphs: [] };
  const education = profile.education[0];
  const place = clean(profile.identity.city.split(",")[0]);
  return {
    fullName: clean(profile.identity.fullName),
    status: education ? clean([education.degree, education.school].filter(Boolean).join(", ")) : "",
    city: clean(profile.identity.city),
    phone: clean(profile.identity.phone),
    email: clean(profile.identity.email),
    dateLine: place ? `${place}, le ${dateText}` : `Le ${dateText}`,
    company: clean(application.company || application.analysis?.company),
    subject: clean(letter.subject),
    paragraphs: letter.paragraphs.map(clean).filter(Boolean),
    color: application.color || DEFAULT_COLOR
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/cv-model.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/cv-model.js app/test/cv-model.test.js
git commit -m "feat: build sanitized view models for the CV and the letter"
```

---

### Task 11: LaTeX export

**Files:**
- Create: `app/js/render-latex.js`
- Test: `app/test/render-latex.test.js`

**Interfaces:**
- Consumes: `CvModel`, `LetterModel`, `buildCvModel`, `buildLetterModel` (Task 10, tests only).
- Produces: `escapeLatex(value): string`, `escapeUrl(url): string`, `cvToLatex(model: CvModel): string`, `letterToLatex(model: LetterModel): string`. Output follows `templates/cv.tex` and `templates/lm.tex`, never contains `--`, never emits an empty `itemize`.

- [ ] **Step 1: Write the failing tests in `app/test/render-latex.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel } from "../js/cv-model.js";
import { escapeLatex, cvToLatex, letterToLatex } from "../js/render-latex.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const cvModel = () => buildCvModel({
  profile: fixture(),
  application: {
    selection: ["exp-1", "exp-2"],
    color: "#002D72",
    extrasLimit: null,
    cvDraft: {
      headline: "Alternance R&D",
      hook: "Accroche pour Nexatek & co, 40 %.",
      bullets: { "exp-1": ["Puce_A"], "exp-2": ["Puce B"] },
      skills: [{ category: "Langages", items: ["C", "C++"] }]
    }
  }
});
const countOf = (text, pattern) => (text.match(pattern) ?? []).length;

test("escapeLatex escapes special characters and double hyphens", () => {
  assert.equal(escapeLatex("R&D 100% C#_x {a} ~ ^ \\ $5"), "R\\&D 100\\% C\\#\\_x \\{a\\} \\textasciitilde{} \\textasciicircum{} \\textbackslash{} \\$5");
  assert.equal(escapeLatex("a--b---c"), "a-{}-b-{}-{}-c");
  assert.equal(escapeLatex(null), "");
});

test("cvToLatex produces a complete document without long dashes", () => {
  const latex = cvToLatex(cvModel());
  assert.ok(latex.startsWith("\\documentclass[a4paper,11pt]{article}"));
  assert.ok(latex.includes("\\definecolor{primary}{HTML}{002D72}"));
  assert.ok(latex.includes("\\noindent\\small{Accroche pour Nexatek \\& co, 40 \\%.}"));
  assert.ok(latex.includes("\\item \\small{Puce\\_A}"));
  assert.ok(latex.includes("\\section{Distinctions et Engagements}"));
  assert.ok(latex.includes("label=\\tiny$\\bullet$"));
  assert.ok(latex.trimEnd().endsWith("\\end{document}"));
  assert.ok(!/--/.test(latex));
  assert.ok(!/[\u2013\u2014]/.test(latex));
  assert.equal(countOf(latex, /\\begin\{itemize\}/g), countOf(latex, /\\end\{itemize\}/g));
});

test("empty lists are left out", () => {
  const bare = { ...cvModel(), education: [], skills: [], languages: [], extras: [], experiences: [{ id: "exp-1", title: "T", context: "", period: "", tech: "", bullets: [] }] };
  const latex = cvToLatex(bare);
  assert.ok(!latex.includes("\\section{Formation}"));
  assert.ok(!latex.includes("\\section{Compétences Techniques}"));
  assert.ok(!latex.includes("\\section{Distinctions et Engagements}"));
  assert.equal(countOf(latex, /\\begin\{itemize\}/g), 1);
});

test("letterToLatex includes the subject, company and closing", () => {
  const letter = letterToLatex(buildLetterModel({
    profile: fixture(),
    application: { company: "Nexatek Robotics", color: "#23377B", letterDraft: { subject: "Candidature au poste d'alternant", paragraphs: ["Premier paragraphe.", "Second & dernier."] } },
    dateText: "29 septembre 2026"
  }));
  assert.ok(letter.includes("\\noindent\\textbf{Objet :} Candidature au poste d'alternant"));
  assert.ok(letter.includes("\\textbf{Nexatek Robotics}\\\\"));
  assert.ok(letter.includes("Second \\& dernier."));
  assert.ok(letter.includes("Cergy, le 29 septembre 2026"));
  assert.ok(letter.includes("salutations distinguées"));
  assert.ok(!/[\u2013\u2014]/.test(letter));
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/render-latex.test.js`
Expected: FAIL with `Cannot find module` for `../js/render-latex.js`.

- [ ] **Step 3: Implement `app/js/render-latex.js`**

```js
const ESCAPES = {
  "\\": "\\textbackslash{}",
  "&": "\\&",
  "%": "\\%",
  "$": "\\$",
  "#": "\\#",
  "_": "\\_",
  "{": "\\{",
  "}": "\\}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}"
};

export function escapeLatex(value) {
  return String(value ?? "")
    .replace(/[\\&%$#_{}~^]/g, (character) => ESCAPES[character])
    .replace(/-(?=-)/g, "-{}");
}

export function escapeUrl(url) {
  return String(url ?? "").replace(/([%#])/g, "\\$1");
}

const hexColor = (color) => color.replace("#", "").toUpperCase();

function bulletList(items, margin) {
  return items.length ? [`\\begin{itemize}[leftmargin=${margin}, nosep, label=\\tiny$\\bullet$]`, ...items, "\\end{itemize}"] : [];
}

function section(title, body) {
  return body.length ? [`\\section{${title}}`, ...body, ""] : [];
}

export function cvToLatex(model) {
  const e = escapeLatex;
  const contact = [
    model.city && `\\faMapMarker\\ ${e(model.city)}`,
    model.phone && `\\faPhone\\ ${e(model.phone)}`,
    model.email && `\\faEnvelope\\ \\href{mailto:${escapeUrl(model.email)}}{${e(model.email)}}`
  ].filter(Boolean).join(" \\quad\n    ");
  const links = model.links.map((link) => `\\href{${escapeUrl(link.url)}}{${e(link.label)}}`).join(" \\quad\n    ");
  const header = [
    "\\begin{center}",
    `    {\\Large \\textbf{${e(model.fullName)}}} \\\\ \\vspace{4pt}`,
    model.headline && `    \\textbf{\\large ${e(model.headline)}} \\\\`,
    model.availability && `    \\textit{\\small ${e(model.availability)}} \\\\ \\vspace{4pt}`,
    "    \\small",
    contact && `    ${contact}${links ? " \\\\ \\vspace{2pt}" : ""}`,
    links && `    ${links}`,
    "\\end{center}"
  ].filter(Boolean);
  const education = bulletList(model.education.map((item) => [
    `    \\item \\textbf{${e(item.school)}} \\hfill \\textit{${e(item.period)}} \\\\`,
    `    \\small{${e([item.degree, item.details].filter(Boolean).join(". "))}}`
  ].join("\n")), "*");
  const skills = bulletList([
    ...model.skills.map((group) => `    \\item \\small{\\textbf{${e(group.category)} :} ${e(group.items.join(", "))}}`),
    ...(model.languages.length ? [`    \\item \\small{\\textbf{Langues :} ${e(model.languages.join(", "))}}`] : [])
  ], "*");
  const experiences = model.experiences.length ? [
    "\\begin{itemize}[leftmargin=*, label={-}]",
    ...model.experiences.map((item) => [
      `\\item \\textbf{${e(item.title)}} \\hfill \\textit{${e(item.period)}} \\\\`,
      `\\textit{${e(item.context)}} \\hfill \\textit{${e(item.tech)}}`,
      "\\vspace{-2pt}",
      ...bulletList(item.bullets.map((bullet) => `    \\item \\small{${e(bullet)}}`), "0.4cm"),
      "\\vspace{3pt}"
    ].join("\n")),
    "\\end{itemize}"
  ] : [];
  const extras = bulletList(model.extras.map((item) => {
    const period = item.period ? ` (${e(item.period)})` : "";
    const details = item.details ? ` : ${e(item.details)}` : "";
    return `    \\item \\small{\\textbf{${e(item.title)}}${period}${details}}`;
  }), "*");
  return [
    "\\documentclass[a4paper,11pt]{article}",
    "\\usepackage[utf8]{inputenc}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage[french]{babel}",
    "\\usepackage[left=1cm,right=1cm,top=.5cm,bottom=0cm]{geometry}",
    "\\usepackage{enumitem}",
    "\\usepackage{hyperref}",
    "\\usepackage{xcolor}",
    "\\usepackage{titlesec}",
    "\\usepackage{fontawesome5}",
    "\\usepackage{lmodern}",
    "",
    `\\definecolor{primary}{HTML}{${hexColor(model.color)}}`,
    "\\hypersetup{colorlinks=true, linkcolor=primary, urlcolor=primary}",
    "\\titleformat{\\section}{\\large\\bfseries\\color{primary}\\uppercase}{}{0em}{}[\\titlerule]",
    "\\titlespacing{\\section}{0pt}{8pt}{5pt}",
    "",
    "\\begin{document}",
    "",
    ...header,
    "",
    "\\vspace{-6pt}",
    "",
    ...(model.hook ? [`\\noindent\\small{${e(model.hook)}}`, ""] : []),
    ...section("Formation", education),
    ...section("Compétences Techniques", skills),
    ...section("Expériences et Projets", experiences),
    ...section("Distinctions et Engagements", extras),
    "\\end{document}",
    ""
  ].join("\n");
}

export function letterToLatex(model) {
  const e = escapeLatex;
  return [
    "\\documentclass[a4paper,11pt]{article}",
    "\\usepackage[utf8]{inputenc}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage[french]{babel}",
    "\\usepackage[left=2cm,right=2cm,top=2cm,bottom=2cm]{geometry}",
    "\\usepackage{xcolor}",
    "\\usepackage{hyperref}",
    "\\usepackage{fontawesome5}",
    "\\usepackage{parskip}",
    "",
    `\\definecolor{primary}{HTML}{${hexColor(model.color)}}`,
    "\\hypersetup{colorlinks=true, urlcolor=primary}",
    "",
    "\\begin{document}",
    "",
    "\\noindent",
    "\\begin{minipage}[t]{0.5\\textwidth}",
    `    \\textbf{${e(model.fullName)}}\\\\`,
    ...(model.status ? [`    ${e(model.status)}\\\\[3pt]`] : []),
    ...(model.city ? [`    \\faMapMarker\\ ${e(model.city)}\\\\`] : []),
    ...(model.phone ? [`    \\faPhone\\ ${e(model.phone)}\\\\`] : []),
    ...(model.email ? [`    \\faEnvelope\\ \\href{mailto:${escapeUrl(model.email)}}{${e(model.email)}}`] : []),
    "\\end{minipage}",
    "\\hfill",
    "\\begin{minipage}[t]{0.4\\textwidth}",
    "    \\raggedleft",
    `    ${e(model.dateLine)}`,
    "\\end{minipage}",
    "",
    "\\vspace{1.2cm}",
    "",
    "\\hfill",
    "\\begin{minipage}[t]{0.5\\textwidth}",
    "    \\raggedleft",
    ...(model.company ? [`    \\textbf{${e(model.company)}}\\\\`] : []),
    "    Service Recrutement",
    "\\end{minipage}",
    "",
    "\\vspace{1cm}",
    "",
    `\\noindent\\textbf{Objet :} ${e(model.subject)}`,
    "",
    "\\vspace{0.8cm}",
    "",
    "Madame, Monsieur,",
    "",
    ...model.paragraphs.flatMap((paragraph) => [e(paragraph), ""]),
    "Je reste à votre disposition pour un entretien afin d'échanger sur ma candidature.",
    "",
    "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
    "",
    "\\vspace{0.8cm}",
    "",
    `\\textbf{${e(model.fullName)}}`,
    "",
    "\\end{document}",
    ""
  ].join("\n");
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/render-latex.test.js`
Expected: PASS, 4 tests.

- [ ] **Step 5: Check that the export really compiles**

Write the fixture CV to the temp folder and compile it with MiKTeX (installed on Loic's machine):

```bash
node --input-type=module -e "import { readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os'; import { buildCvModel } from './app/js/cv-model.js'; import { cvToLatex } from './app/js/render-latex.js'; const profile = JSON.parse(readFileSync('app/test/fixtures/profile.json', 'utf8')); const application = { selection: ['exp-1', 'exp-2', 'exp-3'], color: '#002D72', extrasLimit: null, cvDraft: { headline: 'Alternance Ingénieur Embarqué', hook: 'Accroche de test pour Nexatek Robotics.', bullets: { 'exp-1': ['Portage vers FreeRTOS, latence ramenée de 12 ms à 3 ms.'], 'exp-2': ['Participation à la régulation PID.'], 'exp-3': ['Couverture de tests de 85 %.'] }, skills: [{ category: 'Langages', items: ['C', 'C++'] }] } }; writeFileSync(join(tmpdir(), 'cv-check.tex'), cvToLatex(buildCvModel({ profile, application }))); console.log(join(tmpdir(), 'cv-check.tex'));"
```

Then compile the printed path:

```bash
pdflatex -interaction=nonstopmode -halt-on-error -output-directory "$TEMP" "$TEMP/cv-check.tex"
```

Expected: exit code 0 and `Output written on ... (1 page`. If it fails, read the first line starting with `!` in `$TEMP/cv-check.log`, fix `cvToLatex`, add a test for that case, and repeat.

- [ ] **Step 6: Commit**

```bash
git add app/js/render-latex.js app/test/render-latex.test.js
git commit -m "feat: export the CV and the letter as LaTeX that always compiles"
```

---

### Task 12: PDF rendering

**Files:**
- Create: `app/js/render-pdf.js`
- Test: `app/test/render-pdf.test.js`

**Interfaces:**
- Consumes: `CvModel`, `LetterModel` (Task 10).
- Produces:
  - `cvDocDefinition(model: CvModel): object` and `letterDocDefinition(model: LetterModel): object` (pdfmake 0.2 document definitions, font Roboto, A4)
  - `renderPdf(definition, pdfMake = globalThis.pdfMake): Promise<{blob, pageCount}>` (adds a `footer` callback that records the page count)

- [ ] **Step 1: Write the failing tests in `app/test/render-pdf.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel } from "../js/cv-model.js";
import { cvDocDefinition, letterDocDefinition, renderPdf } from "../js/render-pdf.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const cvModel = () => buildCvModel({
  profile: fixture(),
  application: {
    selection: ["exp-1", "exp-2"],
    color: "#002D72",
    extrasLimit: null,
    cvDraft: { headline: "Alternance", hook: "Accroche.", bullets: { "exp-1": ["Puce A"], "exp-2": ["Puce B", "Puce C"] }, skills: [{ category: "Langages", items: ["C"] }] }
  }
});
const inOrder = (text, parts) => {
  const positions = parts.map((part) => text.indexOf(part));
  return positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1]));
};

test("cvDocDefinition lays out every section in order", () => {
  const definition = cvDocDefinition(cvModel());
  const serialized = JSON.stringify(definition);
  assert.equal(definition.pageSize, "A4");
  assert.deepEqual(definition.pageMargins, [28, 20, 28, 20]);
  assert.ok(inOrder(serialized, ["Camille MARTIN", "FORMATION", "COMPÉTENCES TECHNIQUES", "EXPÉRIENCES ET PROJETS", "DISTINCTIONS ET ENGAGEMENTS"]));
  assert.ok(serialized.includes("Puce C"));
  assert.ok(serialized.includes("\"lineColor\":\"#002D72\""));
  assert.ok(!serialized.includes("undefined"));
});

test("cvDocDefinition skips empty sections", () => {
  const serialized = JSON.stringify(cvDocDefinition({ ...cvModel(), education: [], extras: [] }));
  assert.ok(!serialized.includes("FORMATION"));
  assert.ok(!serialized.includes("DISTINCTIONS"));
});

test("letterDocDefinition contains the letter parts in order", () => {
  const model = buildLetterModel({
    profile: fixture(),
    application: { company: "Nexatek Robotics", letterDraft: { subject: "Candidature", paragraphs: ["Premier.", "Second."] } },
    dateText: "29 septembre 2026"
  });
  const serialized = JSON.stringify(letterDocDefinition(model));
  assert.ok(inOrder(serialized, ["Cergy, le 29 septembre 2026", "Nexatek Robotics", "Objet : ", "Madame, Monsieur,", "Premier.", "Second.", "salutations distinguées"]));
});

test("renderPdf returns the blob and the page count", async () => {
  let received;
  const fakePdfMake = {
    createPdf(definition) {
      received = definition;
      return {
        getBlob(callback) {
          definition.footer(1, 2);
          definition.footer(2, 2);
          callback("BLOB");
        }
      };
    }
  };
  assert.deepEqual(await renderPdf({ content: [] }, fakePdfMake), { blob: "BLOB", pageCount: 2 });
  assert.equal(typeof received.footer, "function");
});

test("renderPdf rejects when pdfmake is missing or throws", async () => {
  await assert.rejects(renderPdf({ content: [] }, undefined), /pdfmake is not loaded/);
  await assert.rejects(renderPdf({ content: [] }, { createPdf() { throw new Error("boom"); } }), /boom/);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/render-pdf.test.js`
Expected: FAIL with `Cannot find module` for `../js/render-pdf.js`.

- [ ] **Step 3: Implement `app/js/render-pdf.js`**

```js
const PAGE_WIDTH = 595.28;
const SIDE_MARGIN = 28;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * SIDE_MARGIN;
const TWO_CENTIMETERS = 56.69;
const SEPARATOR = "   ·   ";

function section(title, color) {
  return [
    { text: title.toUpperCase(), bold: true, fontSize: 11.5, color, margin: [0, 9, 0, 2] },
    { canvas: [{ type: "line", x1: 0, y1: 0, x2: CONTENT_WIDTH, y2: 0, lineWidth: 0.7, lineColor: color }], margin: [0, 0, 0, 4] }
  ];
}

function row(left, right, leftStyle = {}, rightStyle = {}) {
  return {
    columns: [
      { text: left, ...leftStyle },
      { text: right, italics: true, alignment: "right", width: "auto", ...rightStyle }
    ]
  };
}

export function cvDocDefinition(model) {
  const color = model.color;
  const contact = [model.city, model.phone, model.email].filter(Boolean).join(SEPARATOR);
  const links = model.links.flatMap((link, index) => [...(index ? [SEPARATOR] : []), { text: link.label, link: link.url, color }]);
  const content = [
    { text: model.fullName, fontSize: 17, bold: true, alignment: "center" },
    model.headline && { text: model.headline, fontSize: 12, bold: true, alignment: "center", margin: [0, 3, 0, 0] },
    model.availability && { text: model.availability, italics: true, alignment: "center", margin: [0, 2, 0, 4] },
    contact && { text: contact, alignment: "center", fontSize: 9 },
    links.length > 0 && { text: links, alignment: "center", fontSize: 9, margin: [0, 2, 0, 0] },
    model.hook && { text: model.hook, alignment: "justify", margin: [0, 8, 0, 0] }
  ].filter(Boolean);
  if (model.education.length) {
    content.push(...section("Formation", color));
    model.education.forEach((item) => {
      content.push(row(item.school, item.period, { bold: true }));
      const details = [item.degree, item.details].filter(Boolean).join(". ");
      if (details) content.push({ text: details, margin: [0, 0, 0, 3] });
    });
  }
  const skillLines = [
    ...model.skills.map((group) => ({ text: [{ text: `${group.category} : `, bold: true }, group.items.join(", ")] })),
    ...(model.languages.length ? [{ text: [{ text: "Langues : ", bold: true }, model.languages.join(", ")] }] : [])
  ];
  if (skillLines.length) content.push(...section("Compétences techniques", color), { ul: skillLines });
  if (model.experiences.length) {
    content.push(...section("Expériences et projets", color));
    model.experiences.forEach((item) => {
      content.push({
        margin: [0, 0, 0, 5],
        stack: [
          row(item.title, item.period, { bold: true }),
          row(item.context, item.tech, { italics: true, color: "#444444" }, { color: "#444444" }),
          ...(item.bullets.length ? [{ ul: item.bullets, margin: [6, 2, 0, 0] }] : [])
        ]
      });
    });
  }
  if (model.extras.length) {
    content.push(...section("Distinctions et engagements", color), {
      ul: model.extras.map((item) => ({
        text: [{ text: item.title, bold: true }, item.period ? ` (${item.period})` : "", item.details ? ` : ${item.details}` : ""]
      }))
    });
  }
  return {
    pageSize: "A4",
    pageMargins: [SIDE_MARGIN, 20, SIDE_MARGIN, 20],
    info: { title: `CV ${model.fullName}` },
    defaultStyle: { font: "Roboto", fontSize: 9.5, lineHeight: 1.15, color: "#1A1A1A" },
    content
  };
}

export function letterDocDefinition(model) {
  const sender = [
    { text: model.fullName, bold: true },
    ...[model.status, model.city, model.phone, model.email].filter(Boolean).map((line) => ({ text: line }))
  ];
  return {
    pageSize: "A4",
    pageMargins: [TWO_CENTIMETERS, TWO_CENTIMETERS, TWO_CENTIMETERS, TWO_CENTIMETERS],
    info: { title: `Lettre ${model.fullName}` },
    defaultStyle: { font: "Roboto", fontSize: 10.5, lineHeight: 1.3, color: "#1A1A1A" },
    content: [
      { columns: [{ width: "*", stack: sender }, { width: "auto", text: model.dateLine, alignment: "right" }] },
      { text: [...(model.company ? [{ text: model.company, bold: true }, "\n"] : []), "Service Recrutement"], alignment: "right", margin: [0, 34, 0, 28] },
      { text: [{ text: "Objet : ", bold: true }, model.subject], margin: [0, 0, 0, 22] },
      { text: "Madame, Monsieur,", margin: [0, 0, 0, 12] },
      ...model.paragraphs.map((paragraph) => ({ text: paragraph, alignment: "justify", margin: [0, 0, 0, 10] })),
      { text: "Je reste à votre disposition pour un entretien afin d'échanger sur ma candidature.", margin: [0, 2, 0, 10] },
      { text: "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.", margin: [0, 0, 0, 30] },
      { text: model.fullName, bold: true }
    ]
  };
}

export function renderPdf(definition, pdfMake = globalThis.pdfMake) {
  return new Promise((resolve, reject) => {
    if (!pdfMake?.createPdf) {
      reject(new Error("pdfmake is not loaded"));
      return;
    }
    let pageCount = 0;
    const counted = {
      ...definition,
      footer: (currentPage, count) => {
        pageCount = count;
        return null;
      }
    };
    try {
      pdfMake.createPdf(counted).getBlob((blob) => resolve({ blob, pageCount }));
    } catch (error) {
      reject(error);
    }
  });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/render-pdf.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/render-pdf.js app/test/render-pdf.test.js
git commit -m "feat: render the CV and the letter as PDF with a page count"
```

---

### Task 13: Prompts

**Files:**
- Create: `app/js/prompts.js`
- Test: `app/test/prompts.test.js`

**Interfaces:**
- Consumes: `rulesForPrompt`, `letterRulesForPrompt`, `DEFAULT_COLOR` (Task 4). Reads `Profile` (Task 3) and application records (`offerText`, `motivation`, `analysis`, `selection`).
- Produces:
  - `PROMPT_BYTE_LIMIT` (65536), `PROMPT_TARGET_BYTES` (60000), `OFFER_CHAR_LIMIT` (12000), `CV_CHAR_LIMIT` (40000)
  - `utf8Bytes(text)`, `assertPromptSize(prompt)` (throws `{code: "prompt_too_large", message}`), `guardedCall(call, prompt): Promise` (checks the size, then calls), `shrinkUntilFits(build, text, limit = PROMPT_TARGET_BYTES): {prompt, cut}`
  - `extractProfilePrompt(cvText)`, `mergeAnswersPrompt({experiences, answers: {experienceId, question, answer}[]})`, `analyzeOfferPrompt({profile, offerText})`, `writeCvPrompt({profile, application, lessonsText})`, `writeLetterPrompt({profile, application, lessonsText})`, `repairPrompt({kind: "cv" | "letter", fields, violations, company, experiences})`
  - Every prompt starts with a tag line (`#task:extract`, `#task:merge`, `#task:analyze`, `#task:cv`, `#task:letter`, `#task:repair`) that the dev mock (Task 18) reads.
  - Expected replies: extract `{profile, questions: {experienceIndex, question}[]}`; merge `{experiences}`; analyze `Analysis`; cv `{hook, bullets}`; letter `{subject, paragraphs}`; repair `{fields}`.

- [ ] **Step 1: Write the failing tests in `app/test/prompts.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  utf8Bytes, assertPromptSize, guardedCall, shrinkUntilFits,
  extractProfilePrompt, mergeAnswersPrompt, analyzeOfferPrompt, writeCvPrompt, writeLetterPrompt, repairPrompt
} from "../js/prompts.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const application = () => ({
  offerText: "Nexatek Robotics recrute un alternant en embarqué C++.",
  motivation: "Leur robot logistique.",
  analysis: { company: "Nexatek Robotics", role: "Alternant embarqué", keywords: ["C++"], requirements: ["C"], domain: "embedded" },
  selection: ["exp-1", "exp-2"]
});

test("every prompt starts with its task tag", () => {
  const profile = fixture();
  assert.ok(extractProfilePrompt("CV").startsWith("#task:extract\n"));
  assert.ok(mergeAnswersPrompt({ experiences: [], answers: [] }).startsWith("#task:merge\n"));
  assert.ok(analyzeOfferPrompt({ profile, offerText: "Offre" }).startsWith("#task:analyze\n"));
  assert.ok(writeCvPrompt({ profile, application: application(), lessonsText: "" }).startsWith("#task:cv\n"));
  assert.ok(writeLetterPrompt({ profile, application: application(), lessonsText: "" }).startsWith("#task:letter\n"));
  assert.ok(repairPrompt({ kind: "cv", fields: { hook: "x" }, violations: [], company: "" }).startsWith("#task:repair\n"));
});

test("the analysis prompt summarises experiences without contact details", () => {
  const prompt = analyzeOfferPrompt({ profile: fixture(), offerText: "Offre Nexatek" });
  assert.ok(prompt.includes("\"id\": \"exp-4\""));
  assert.ok(prompt.includes("Contrat recherché : alternance"));
  assert.ok(prompt.includes("Offre Nexatek"));
  assert.ok(!prompt.includes("camille.martin@exemple.fr"));
  assert.ok(!prompt.includes("00 00 00"));
});

test("the offer is cut at 12,000 characters", () => {
  const prompt = analyzeOfferPrompt({ profile: fixture(), offerText: "a".repeat(20000) });
  assert.ok(prompt.includes("a".repeat(12000)));
  assert.ok(!prompt.includes("a".repeat(12001)));
});

test("the CV prompt carries rules, lessons and only the selected experiences", () => {
  const prompt = writeCvPrompt({ profile: fixture(), application: application(), lessonsText: "Applique ces leçons en priorité." });
  assert.ok(prompt.includes("Règles de rédaction"));
  assert.ok(prompt.includes("Applique ces leçons en priorité."));
  assert.ok(prompt.includes("qui cite Nexatek Robotics"));
  assert.ok(prompt.includes("\"id\": \"exp-2\""));
  assert.ok(prompt.includes("\"collective\": \"projet collectif\""));
  assert.ok(!prompt.includes("\"id\": \"exp-3\""));
  assert.ok(prompt.includes("Interdits propres à la personne : note du bac."));
});

test("the letter prompt uses the motivation and the offer", () => {
  const prompt = writeLetterPrompt({ profile: fixture(), application: application(), lessonsText: "" });
  assert.ok(prompt.includes("Règles propres à la lettre"));
  assert.ok(prompt.includes("« Leur robot logistique. »"));
  assert.ok(prompt.includes("métier de Nexatek Robotics"));
  assert.ok(prompt.includes("Nexatek Robotics recrute"));
});

test("the repair prompt lists violations and adds experiences for missing bullets", () => {
  const prompt = repairPrompt({
    kind: "cv",
    fields: { hook: "Profil passionné.", "bullets.exp-2": [] },
    violations: [{ field: "hook", message: "Mot interdit : « passionné ».", excerpt: "passionné" }],
    company: "Nexatek Robotics",
    experiences: [fixture().experiences[1]]
  });
  assert.ok(prompt.includes("- [hook] Mot interdit : « passionné ». (« passionné »)"));
  assert.ok(prompt.includes("Cite Nexatek Robotics"));
  assert.ok(prompt.includes("Robot suiveur de ligne"));
  assert.ok(prompt.includes("{\"fields\""));
});

test("the merge prompt lists answers with their experience", () => {
  const prompt = mergeAnswersPrompt({
    experiences: [fixture().experiences[0]],
    answers: [{ experienceId: "exp-1", question: "Combien ?", answer: "Trois lignes." }]
  });
  assert.ok(prompt.includes("- [exp-1] Combien ? Réponse : Trois lignes."));
});

test("size helpers measure, guard and shrink", async () => {
  assert.equal(utf8Bytes("é"), 2);
  assert.throws(() => assertPromptSize("a".repeat(65537)), (error) => error.code === "prompt_too_large");
  assert.doesNotThrow(() => assertPromptSize("a".repeat(65536)));
  assert.equal(await guardedCall(async (prompt) => prompt.length, "abc"), 3);
  await assert.rejects(guardedCall(async () => "never", "a".repeat(65537)), (error) => error.code === "prompt_too_large");
  const { prompt, cut } = shrinkUntilFits((text) => `#task:x\n${text}`, "é".repeat(50000));
  assert.equal(cut, true);
  assert.ok(utf8Bytes(prompt) <= 60000);
  assert.deepEqual(shrinkUntilFits((text) => text, "court"), { prompt: "court", cut: false });
});

test("no prompt contains a long dash", () => {
  const profile = fixture();
  const all = [
    extractProfilePrompt("CV"),
    analyzeOfferPrompt({ profile, offerText: "Offre" }),
    writeCvPrompt({ profile, application: application(), lessonsText: "" }),
    writeLetterPrompt({ profile, application: application(), lessonsText: "" }),
    repairPrompt({ kind: "letter", fields: { "paragraphs.0": "x" }, violations: [], company: "" })
  ].join("\n");
  assert.ok(!/[\u2013\u2014]/.test(all));
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/prompts.test.js`
Expected: FAIL with `Cannot find module` for `../js/prompts.js`.

- [ ] **Step 3: Implement `app/js/prompts.js`**

```js
import { rulesForPrompt, letterRulesForPrompt, DEFAULT_COLOR } from "./rules.js";

export const PROMPT_BYTE_LIMIT = 65536;
export const PROMPT_TARGET_BYTES = 60000;
export const OFFER_CHAR_LIMIT = 12000;
export const CV_CHAR_LIMIT = 40000;

export function utf8Bytes(text) {
  return new TextEncoder().encode(text).length;
}

export function assertPromptSize(prompt) {
  if (utf8Bytes(prompt) > PROMPT_BYTE_LIMIT) {
    throw { code: "prompt_too_large", message: "prompt exceeds 64 KiB" };
  }
}

export async function guardedCall(call, prompt) {
  assertPromptSize(prompt);
  return call(prompt);
}

export function shrinkUntilFits(build, text, limit = PROMPT_TARGET_BYTES) {
  let current = String(text ?? "");
  let prompt = build(current);
  let cut = false;
  while (utf8Bytes(prompt) > limit && current.length > 500) {
    current = current.slice(0, Math.floor(current.length * 0.75));
    prompt = build(current);
    cut = true;
  }
  return { prompt, cut };
}

const json = (value) => JSON.stringify(value, null, 2);
const quoted = (text) => `"""\n${text}\n"""`;

const EXTRACT_EXAMPLE = {
  profile: {
    identity: { fullName: "Prénom NOM", email: "", phone: "", city: "Ville, Pays", links: [{ kind: "linkedin", url: "https://www.linkedin.com/in/exemple", label: "linkedin.com/in/exemple" }] },
    availability: { contract: "alternance", display: "Je suis disponible dès septembre 2026 pour 12 mois" },
    education: [{ school: "Nom de l'école", degree: "Diplôme et spécialité", period: "2024 à 2027", details: "" }],
    experiences: [{
      kind: "work",
      title: "Stage développeur",
      organization: "Entreprise",
      location: "Ville",
      period: "juin 2025 à août 2025",
      team: { collective: false, size: null, role: "" },
      domain: "embarqué",
      tech: ["C", "STM32"],
      context: "",
      achievements: ["Action menée, puis résultat obtenu"]
    }],
    skills: [{ category: "Langages", items: ["C", "Python"] }],
    languages: [{ name: "Anglais", level: "C1" }],
    awards: [{ title: "", period: "", details: "" }],
    engagements: [{ title: "", period: "", details: "" }]
  },
  questions: [{ experienceIndex: 0, question: "Quel résultat concret ce stage a-t-il produit ?" }]
};

const ANALYSIS_EXAMPLE = {
  company: "Nom de l'entreprise",
  role: "Intitulé du poste",
  contract: "alternance",
  domain: "embedded",
  keywords: ["C++", "STM32"],
  requirements: ["Maîtrise du C"],
  selection: [{ id: "exp-1", reason: "Stage en C sur microcontrôleur, au cœur du poste", keywords: ["C", "STM32"] }],
  skills: [{ category: "Langages", items: ["C", "C++"] }],
  headline: "Alternance Ingénieur Développement Embarqué C++",
  color: DEFAULT_COLOR
};

const CV_EXAMPLE = { hook: "Accroche de deux ou trois phrases.", bullets: { "exp-1": ["Première puce.", "Deuxième puce."] } };
const LETTER_EXAMPLE = { subject: "Candidature en alternance : intitulé du poste", paragraphs: ["Paragraphe 1.", "Paragraphe 2.", "Paragraphe 3.", "Paragraphe 4."] };

export function extractProfilePrompt(cvText) {
  return [
    "#task:extract",
    "Tu reçois le texte brut d'un CV. Transforme-le en profil structuré.",
    "",
    "Règles :",
    `- N'invente rien. Une information absente du CV reste vide ("" ou []).`,
    "- Garde les formulations de la personne ; corrige seulement les fautes évidentes.",
    "- Une expérience est un poste, un stage, une alternance, un projet, une recherche ou un engagement associatif avec des réalisations.",
    `- "kind" vaut "work" (poste, stage, alternance, freelance), "project" (projet d'école ou personnel), "research" (recherche) ou "associative".`,
    `- "team.collective" vaut true seulement si le CV indique un travail en équipe (équipe, groupe, binôme, « nous »).`,
    `- "period" reprend les dates telles qu'écrites, avec « à » entre deux dates, sans tiret long.`,
    `- "availability.display" commence par « Je suis disponible dès » si le CV mentionne une disponibilité, sinon "".`,
    "- Chaque réalisation est une phrase courte : l'action, puis le résultat.",
    "",
    "Ensuite, pose au plus 8 questions pour compléter le profil, dans cet ordre de priorité :",
    "1. les réalisations sans chiffre ni résultat concret ;",
    "2. les projets d'équipe où le rôle personnel n'est pas clair ;",
    "3. les expériences sans contexte (taille d'équipe, utilisateurs, enjeu).",
    `Chaque question porte sur une seule expérience, désignée par son index dans "experiences" (0 pour la première), et se répond en une phrase.`,
    "",
    "Réponds uniquement avec un objet JSON de cette forme (les valeurs de l'exemple sont fictives) :",
    json(EXTRACT_EXAMPLE),
    "",
    "CV :",
    quoted(cvText)
  ].join("\n");
}

export function mergeAnswersPrompt({ experiences, answers }) {
  return [
    "#task:merge",
    "Voici des expériences tirées d'un profil, et les réponses de la personne à des questions sur ces expériences. Intègre les réponses dans les expériences.",
    "",
    "Règles :",
    "- N'ajoute que ce que disent les réponses. N'invente aucun chiffre.",
    "- Une réponse qui apporte un résultat devient une nouvelle réalisation, ou complète la réalisation concernée.",
    `- Une réponse sur le travail en équipe met à jour "team" (collective, size, role).`,
    "- Une réponse vide ou « je ne sais pas » ne change rien.",
    `- Garde exactement les mêmes "id" et la même forme d'objet.`,
    "",
    `Réponds uniquement avec un objet JSON de cette forme : {"experiences": [les expériences mises à jour]}`,
    "",
    "Expériences :",
    json(experiences),
    "",
    "Questions et réponses :",
    ...answers.map((item) => `- [${item.experienceId}] ${item.question} Réponse : ${item.answer}`)
  ].join("\n");
}

function experienceSummary(experience) {
  return {
    id: experience.id,
    kind: experience.kind,
    title: experience.title,
    organization: experience.organization,
    period: experience.period,
    domain: experience.domain,
    tech: experience.tech,
    collective: experience.team.collective,
    firstAchievement: (experience.achievements[0] ?? "").slice(0, 160)
  };
}

function selectedExperiences(profile, application) {
  return application.selection
    .map((id) => profile.experiences.find((item) => item.id === id))
    .filter(Boolean)
    .map((item) => ({ ...item, collective: item.team.collective ? "projet collectif" : "travail personnel" }));
}

export function analyzeOfferPrompt({ profile, offerText }) {
  return [
    "#task:analyze",
    "Tu aides une personne à cibler sa candidature. Analyse l'offre, puis choisis dans son profil les 3 ou 4 expériences les plus utiles pour ce poste.",
    "",
    "Méthode :",
    "1. Relève dans l'offre 5 à 8 mots-clés dominants (langages, outils, domaine métier, type de système) et ses exigences explicites.",
    "2. Classe les expériences selon les mots-clés qu'elles couvrent. Garde les 3 ou 4 meilleures, de la plus pertinente à la moins pertinente, dont au moins une expérience professionnelle si le poste est en entreprise.",
    "3. Pour chaque expérience retenue, donne la raison du choix en une phrase et les mots-clés couverts.",
    "4. Propose au plus 4 catégories de compétences à afficher, en ne reprenant que des compétences présentes dans le profil, les plus utiles d'abord.",
    `5. "domain" vaut "web", "data", "embedded", "consulting" ou "general".`,
    `6. "headline" est le titre du CV : le type de contrat et l'intitulé visé, en quelques mots. Contrat recherché : ${profile.availability.contract || "non précisé"}.`,
    `7. "color" est la couleur principale de l'identité visuelle de l'entreprise si tu la connais avec certitude, en version foncée lisible à l'impression (#RRGGBB) ; sinon "${DEFAULT_COLOR}".`,
    `8. "company" est le nom de l'entreprise tel qu'écrit dans l'offre, ou "" si l'offre ne le donne pas.`,
    "",
    "Réponds uniquement avec un objet JSON de cette forme (les valeurs de l'exemple sont fictives) :",
    json(ANALYSIS_EXAMPLE),
    "",
    "Expériences du profil :",
    json(profile.experiences.map(experienceSummary)),
    "",
    "Compétences du profil :",
    json(profile.skills),
    "",
    "Offre :",
    quoted(String(offerText ?? "").slice(0, OFFER_CHAR_LIMIT))
  ].join("\n");
}

export function writeCvPrompt({ profile, application, lessonsText }) {
  const { company, role, keywords, requirements } = application.analysis;
  const hookLine = company
    ? `- "hook" : l'accroche, 2 ou 3 phrases, qui cite ${company}, relie le parcours aux exigences de l'offre et montre une ou deux qualités humaines prouvées par les expériences.`
    : `- "hook" : l'accroche, 2 ou 3 phrases, qui relie le parcours aux exigences de l'offre et montre une ou deux qualités humaines prouvées par les expériences.`;
  return [
    "#task:cv",
    "Tu écris le contenu d'un CV d'une page ciblé sur une offre. La mise en page, les titres, les dates et les entreprises sont gérés ailleurs : tu écris seulement l'accroche et les puces.",
    "",
    rulesForPrompt(),
    "",
    ...(lessonsText ? [lessonsText, ""] : []),
    "Ce que tu dois produire :",
    hookLine,
    `- "bullets" : pour chaque expérience ci-dessous, sous son "id", 2 à 4 puces de 230 caractères au plus, schéma action puis résultat, avec le vocabulaire de l'offre quand il est vrai.`,
    "- Tout chiffre écrit doit figurer dans le profil ou dans l'offre.",
    `- Pour une expérience marquée "projet collectif", jamais « j'ai développé », « j'ai conçu », « j'ai réalisé », « j'ai créé », « j'ai construit » ni « j'ai mis en place ».`,
    `- Interdits propres à la personne : ${profile.banned.length ? profile.banned.join(" ; ") : "aucun"}.`,
    "",
    "Réponds uniquement avec un objet JSON de cette forme :",
    json(CV_EXAMPLE),
    "",
    "Offre analysée :",
    json({ company, role, keywords, requirements }),
    "",
    `Disponibilité : ${profile.availability.display || "non précisée"}`,
    "",
    "Expériences retenues, dans l'ordre :",
    json(selectedExperiences(profile, application))
  ].join("\n");
}

export function writeLetterPrompt({ profile, application, lessonsText }) {
  const company = application.analysis.company || "l'entreprise";
  const motivation = application.motivation?.trim();
  return [
    "#task:letter",
    "Tu écris le corps d'une lettre de motivation en français pour l'offre ci-dessous.",
    "",
    rulesForPrompt(),
    "",
    letterRulesForPrompt(),
    "",
    ...(lessonsText ? [lessonsText, ""] : []),
    "Ce que tu dois produire :",
    `- "subject" : l'objet de la lettre, par exemple « Candidature en alternance : » suivi de l'intitulé du poste.`,
    `- "paragraphs" : exactement 4 paragraphes.`,
    `  1. Une accroche technique liée au métier de ${company}.`,
    "  2. Une expérience racontée, et ce qu'elle apporte à ce poste.",
    "  3. Une deuxième expérience, avec la qualité humaine qu'elle montre.",
    `  4. Ce qui attire la personne chez ${company}, en partant de sa phrase de motivation, puis sa disponibilité avec « Je suis disponible dès ».`,
    "- N'écris ni « Madame, Monsieur », ni formule de politesse finale, ni signature : ils sont ajoutés ensuite.",
    "- N'affirme rien sur l'entreprise qui ne soit pas dans l'offre ou dans la phrase de motivation.",
    "",
    "Réponds uniquement avec un objet JSON de cette forme :",
    json(LETTER_EXAMPLE),
    "",
    `Phrase de motivation de la personne : ${motivation ? `« ${motivation} »` : "non fournie ; reste sur ce que dit l'offre."}`,
    "",
    `Disponibilité : ${profile.availability.display || "non précisée"}`,
    "",
    "Expériences retenues :",
    json(selectedExperiences(profile, application)),
    "",
    "Offre :",
    quoted(String(application.offerText ?? "").slice(0, OFFER_CHAR_LIMIT))
  ].join("\n");
}

export function repairPrompt({ kind, fields, violations, company, experiences = [] }) {
  const needsBullets = Object.keys(fields).some((path) => /^bullets\.[^.]+$/.test(path));
  return [
    "#task:repair",
    `Certains passages d'${kind === "letter" ? "une lettre de motivation" : "un CV"} enfreignent des règles. Réécris uniquement ces passages, en gardant leur sens et à peu près leur longueur.`,
    "",
    "Règles enfreintes :",
    ...violations.map((item) => `- [${item.field}] ${item.message}${item.excerpt ? ` (« ${item.excerpt} »)` : ""}`),
    "",
    "Rappels :",
    "- Aucun tiret long.",
    "- Ni « passionné », ni « motivé », ni « dynamique », ni « rigoureux ».",
    "- Aucun début par « J'ai développé », « J'ai conçu », « J'ai réalisé », « Actuellement en » ou « Étudiant en ».",
    "- « Je suis disponible dès », jamais « Disponible dès ».",
    "- Supprime tout chiffre signalé comme absent du profil et de l'offre.",
    "- Projet collectif : « j'ai participé à » ou une formulation nominale.",
    ...(company ? [`- Cite ${company} là où c'est demandé.`] : []),
    "",
    "Passages à réécrire (clé, puis texte actuel) :",
    json(fields),
    ...(needsBullets
      ? ["", `Pour une clé "bullets.<id>" sans numéro, la valeur attendue est une liste de 2 à 3 puces tirées de cette expérience :`, json(experiences)]
      : []),
    "",
    `Réponds uniquement avec un objet JSON de cette forme : {"fields": {"<clé>": "texte corrigé"}}`
  ].join("\n");
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/prompts.test.js`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/prompts.js app/test/prompts.test.js
git commit -m "feat: add the prompts for extraction, analysis, writing and repair"
```

---

### Task 14: Application pipeline

**Files:**
- Create: `app/js/pipeline.js`
- Test: `app/test/pipeline.test.js`

**Interfaces:**
- Consumes: `DEFAULT_COLOR` (Task 4); `sanitizeAnalysis` (Task 8); `checkCv`, `checkLetter`, `errorFields`, `hasErrors` (Task 5); `sanitizeDeep` (Task 4); `getField`, `setField` (Task 8); `selectLessons`, `lessonsForPrompt` (Task 6); `analyzeOfferPrompt`, `writeCvPrompt`, `writeLetterPrompt`, `repairPrompt`, `shrinkUntilFits`, `guardedCall` (Task 13).
- Produces:
  - `Application = {id, createdAt, company, role, offerText, step: "analysis" | "selection" | "preview" | "done", status, analysis, selection, cvDraft: {headline, hook, bullets, skills} | null, letterDraft: {subject, paragraphs} | null, motivation, color, extrasLimit, violations, letterViolations, sentAt}`
  - `STATUS_LABELS`, `newApplication(offerText, now?)`, `upsertApplication(profile, application)`, `findApplication(profile, id)`, `setSelection(application, ids)`, `setStatus(application, status, now?)`
  - `runAnalysis({application, profile, call}): Promise<{application, notices}>`
  - `runCv({application, profile, call, corpus}): Promise<{application, notices}>` (at most 2 calls)
  - `runLetter({application, profile, call, corpus, motivation}): Promise<{application, notices}>` (at most 2 calls)
  - `recheckCv(application, profile)`, `recheckLetter(application, profile)`
  - `call(prompt): Promise<object>` is injected: the UI passes the Claude caller, tests pass a scripted fake.

- [ ] **Step 1: Write the failing tests in `app/test/pipeline.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STATUS_LABELS, newApplication, upsertApplication, findApplication, setSelection, setStatus,
  runAnalysis, runCv, runLetter, recheckCv
} from "../js/pipeline.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const NOW = "2026-09-29T08:00:00.000Z";
const OFFER = "Nexatek Robotics recrute un alternant en développement embarqué C++ sur STM32.";
const ANALYSIS = {
  company: "Nexatek Robotics",
  role: "Alternant embarqué",
  contract: "alternance",
  domain: "embedded",
  keywords: ["C++"],
  requirements: ["C"],
  selection: [{ id: "exp-1", reason: "Stage" }, { id: "exp-2", reason: "Robot" }, { id: "exp-3", reason: "CAN" }],
  skills: [{ category: "Langages", items: ["C", "C++", "Rust"] }],
  headline: "Alternance Ingénieur Embarqué",
  color: "#002d72"
};
const GOOD_CV = {
  hook: "Développement embarqué en C et C++ pour Nexatek Robotics, avec un portage temps réel mené en stage.",
  bullets: {
    "exp-1": ["Portage du pilote vers FreeRTOS, latence ramenée de 12 ms à 3 ms."],
    "exp-2": ["J'ai participé à la régulation PID, stable jusqu'à 1,2 m/s."],
    "exp-3": ["Couverture de tests de 85 %."]
  }
};

function scripted(...replies) {
  const prompts = [];
  const call = async (prompt) => {
    prompts.push(prompt);
    if (!replies.length) throw new Error("unexpected call");
    return replies.shift();
  };
  return { call, prompts };
}

async function analysed() {
  return (await runAnalysis({ application: newApplication(OFFER, NOW), profile: fixture(), call: scripted(ANALYSIS).call })).application;
}

async function withCv() {
  return (await runCv({ application: await analysed(), profile: fixture(), call: scripted(GOOD_CV).call, corpus: [] })).application;
}

test("newApplication starts a draft at the analysis step", () => {
  const application = newApplication("  Offre  ", NOW);
  assert.equal(application.id, `app-${Date.parse(NOW)}`);
  assert.equal(application.offerText, "Offre");
  assert.equal(application.step, "analysis");
  assert.equal(application.status, "draft");
});

test("runAnalysis stores the sanitized analysis and moves to selection", async () => {
  const { call, prompts } = scripted(ANALYSIS);
  const { application, notices } = await runAnalysis({ application: newApplication(OFFER, NOW), profile: fixture(), call });
  assert.ok(prompts[0].startsWith("#task:analyze"));
  assert.equal(application.step, "selection");
  assert.equal(application.company, "Nexatek Robotics");
  assert.equal(application.color, "#002D72");
  assert.deepEqual(application.selection, ["exp-1", "exp-2", "exp-3"]);
  assert.deepEqual(application.analysis.skills, [{ category: "Langages", items: ["C", "C++"] }]);
  assert.deepEqual(notices, []);
});

test("runCv makes one call when the draft is clean", async () => {
  const { call, prompts } = scripted(GOOD_CV);
  const { application, notices } = await runCv({ application: await analysed(), profile: fixture(), call, corpus: [] });
  assert.equal(prompts.length, 1);
  assert.equal(application.step, "preview");
  assert.equal(application.cvDraft.headline, "Alternance Ingénieur Embarqué");
  assert.deepEqual(application.cvDraft.skills, [{ category: "Langages", items: ["C", "C++"] }]);
  assert.deepEqual(application.violations, []);
  assert.deepEqual(notices, []);
});

test("runCv repairs once and sanitizes the result", async () => {
  const bad = { ...GOOD_CV, hook: "Profil passionné pour Nexatek Robotics \u2014 embarqué." };
  const { call, prompts } = scripted(bad, { fields: { hook: "Développement embarqué pour Nexatek Robotics, porté par un stage en C." } });
  const { application, notices } = await runCv({ application: await analysed(), profile: fixture(), call, corpus: [] });
  assert.equal(prompts.length, 2);
  assert.ok(prompts[1].startsWith("#task:repair"));
  assert.equal(application.cvDraft.hook, "Développement embarqué pour Nexatek Robotics, porté par un stage en C.");
  assert.equal(application.violations.filter((item) => item.level === "error").length, 0);
  assert.equal(notices.length, 1);
});

test("runCv keeps remaining errors after one repair and never calls a third time", async () => {
  const bad = { ...GOOD_CV, hook: "Profil passionné pour Nexatek Robotics \u2014 embarqué." };
  const { call, prompts } = scripted(bad, { fields: { hook: "Toujours passionné, Nexatek Robotics \u2014 oui." } });
  const { application } = await runCv({ application: await analysed(), profile: fixture(), call, corpus: [] });
  assert.equal(prompts.length, 2);
  assert.ok(application.violations.some((item) => item.rule === "R2"));
  assert.ok(!/[\u2013\u2014]/.test(application.cvDraft.hook));
});

test("runCv sends the lessons of the detected domain only", async () => {
  const lesson = (id, domain, rule) => ({ id, domain, company: "X", role: "Y", contract: "stage", date: "2026-02", missing: [], superfluous: [], rule, source: "refus" });
  const { call, prompts } = scripted(GOOD_CV);
  await runCv({ application: await analysed(), profile: fixture(), call, corpus: [lesson("2026-02-a", "embedded", "Citer ROS."), lesson("2026-02-b", "web", "Citer React.")] });
  assert.ok(prompts[0].includes("Citer ROS."));
  assert.ok(!prompts[0].includes("Citer React."));
});

test("runLetter stores the motivation and the letter, then moves to done", async () => {
  const letter = {
    subject: "Candidature en alternance",
    paragraphs: ["Le robot de Nexatek Robotics m'intéresse.", "Un stage en C.", "Un robot en équipe.", "Je suis disponible dès septembre 2026."]
  };
  const { call, prompts } = scripted(letter);
  const { application } = await runLetter({ application: await withCv(), profile: fixture(), call, corpus: [], motivation: " Leur robot logistique. " });
  assert.ok(prompts[0].includes("« Leur robot logistique. »"));
  assert.equal(application.motivation, "Leur robot logistique.");
  assert.equal(application.letterDraft.paragraphs.length, 4);
  assert.equal(application.step, "done");
  assert.deepEqual(application.letterViolations, []);
});

test("setSelection resets the drafts and returns to selection", () => {
  const application = setSelection({ ...newApplication(OFFER, NOW), cvDraft: { hook: "x" }, violations: [{}], extrasLimit: 2, step: "preview" }, ["exp-2", "exp-1"]);
  assert.deepEqual(application.selection, ["exp-2", "exp-1"]);
  assert.equal(application.cvDraft, null);
  assert.deepEqual(application.violations, []);
  assert.equal(application.extrasLimit, null);
  assert.equal(application.step, "selection");
});

test("upsertApplication adds new applications first and replaces existing ones", () => {
  const first = newApplication("A", "2026-09-29T08:00:00.000Z");
  const second = newApplication("B", "2026-09-29T09:00:00.000Z");
  let profile = upsertApplication(upsertApplication(fixture(), first), second);
  assert.deepEqual(profile.applications.map((item) => item.offerText), ["B", "A"]);
  profile = upsertApplication(profile, { ...first, status: "sent" });
  assert.equal(findApplication(profile, first.id).status, "sent");
  assert.equal(profile.applications.length, 2);
});

test("setStatus records the first sending date only", () => {
  const sent = setStatus(newApplication(OFFER, NOW), "sent", "2026-09-30T10:00:00.000Z");
  assert.equal(sent.sentAt, "2026-09-30T10:00:00.000Z");
  assert.equal(setStatus(sent, "sent", "2026-10-05T10:00:00.000Z").sentAt, "2026-09-30T10:00:00.000Z");
  assert.equal(setStatus(sent, "rejected").status, "rejected");
  assert.equal(STATUS_LABELS.rejected, "Refus");
});

test("a prompt over 64 KiB is refused before any call", async () => {
  const { call, prompts } = scripted();
  const huge = { ...fixture(), experiences: fixture().experiences.map((item) => ({ ...item, context: "x".repeat(20000) })) };
  const application = { ...(await analysed()), selection: ["exp-1", "exp-2", "exp-3", "exp-4"] };
  await assert.rejects(runCv({ application, profile: huge, call, corpus: [] }), (error) => error.code === "prompt_too_large");
  assert.equal(prompts.length, 0);
});

test("recheckCv refreshes violations after a manual edit", async () => {
  const ready = await withCv();
  const edited = recheckCv({ ...ready, cvDraft: { ...ready.cvDraft, hook: "Disponible dès demain, Nexatek Robotics." } }, fixture());
  assert.ok(edited.violations.some((item) => item.rule === "R5"));
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/pipeline.test.js`
Expected: FAIL with `Cannot find module` for `../js/pipeline.js`.

- [ ] **Step 3: Implement `app/js/pipeline.js`**

```js
import { DEFAULT_COLOR } from "./rules.js";
import { sanitizeAnalysis } from "./analysis.js";
import { checkCv, checkLetter, errorFields, hasErrors } from "./checker.js";
import { sanitizeDeep } from "./sanitize.js";
import { getField, setField } from "./fields.js";
import { selectLessons, lessonsForPrompt } from "./lessons.js";
import { analyzeOfferPrompt, writeCvPrompt, writeLetterPrompt, repairPrompt, shrinkUntilFits, guardedCall } from "./prompts.js";

export const STATUS_LABELS = {
  draft: "Brouillon",
  sent: "Envoyée",
  followed_up: "Relancée",
  interview: "Entretien",
  rejected: "Refus",
  accepted: "Acceptée"
};

const text = (value) => (typeof value === "string" ? value.trim() : "");

export function newApplication(offerText, now = new Date().toISOString()) {
  return {
    id: `app-${Date.parse(now)}`,
    createdAt: now,
    company: "",
    role: "",
    offerText: String(offerText ?? "").trim(),
    step: "analysis",
    status: "draft",
    analysis: null,
    selection: [],
    cvDraft: null,
    letterDraft: null,
    motivation: "",
    color: DEFAULT_COLOR,
    extrasLimit: null,
    violations: [],
    letterViolations: [],
    sentAt: ""
  };
}

export function upsertApplication(profile, application) {
  const exists = profile.applications.some((item) => item.id === application.id);
  return {
    ...profile,
    applications: exists
      ? profile.applications.map((item) => (item.id === application.id ? application : item))
      : [application, ...profile.applications]
  };
}

export function findApplication(profile, id) {
  return profile.applications.find((item) => item.id === id);
}

export function setSelection(application, ids) {
  return { ...application, selection: [...ids], cvDraft: null, violations: [], extrasLimit: null, step: "selection" };
}

export function setStatus(application, status, now = new Date().toISOString()) {
  return { ...application, status, sentAt: status === "sent" && !application.sentAt ? now : application.sentAt };
}

export async function runAnalysis({ application, profile, call }) {
  const { prompt, cut } = shrinkUntilFits((offerText) => analyzeOfferPrompt({ profile, offerText }), application.offerText);
  const analysis = sanitizeAnalysis(await guardedCall(call, prompt), profile);
  return {
    application: {
      ...application,
      analysis,
      company: analysis.company,
      role: analysis.role,
      color: analysis.color,
      selection: analysis.selection.map((item) => item.id),
      cvDraft: null,
      letterDraft: null,
      violations: [],
      letterViolations: [],
      extrasLimit: null,
      step: "selection"
    },
    notices: cut ? ["L'offre était très longue : seul son début a été analysé."] : []
  };
}

function lessonsTextFor({ profile, application, corpus }) {
  return lessonsForPrompt(selectLessons({ personal: profile.lessons, shared: corpus, domain: application.analysis?.domain ?? "general" }));
}

function cvDraftFrom(raw, application) {
  const source = raw && typeof raw === "object" ? raw : {};
  const bullets = Object.fromEntries(application.selection.map((id) => {
    const list = source.bullets?.[id];
    return [id, Array.isArray(list) ? list.map(text).filter(Boolean) : []];
  }));
  return { headline: application.analysis.headline, hook: text(source.hook), bullets, skills: application.analysis.skills };
}

function letterDraftFrom(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const paragraphs = Array.isArray(source.paragraphs) ? source.paragraphs.map(text).filter(Boolean).slice(0, 5) : [];
  return { subject: text(source.subject), paragraphs };
}

async function repairDraft({ kind, application, profile, call, violations }) {
  const key = kind === "cv" ? "cvDraft" : "letterDraft";
  const draft = application[key];
  const fields = Object.fromEntries(errorFields(violations).map((path) => [path, getField(draft, path)]));
  const experiences = profile.experiences.filter((item) => `bullets.${item.id}` in fields);
  const raw = await guardedCall(call, repairPrompt({
    kind,
    fields,
    violations: violations.filter((item) => item.level === "error"),
    company: application.analysis?.company ?? "",
    experiences
  }));
  const replacements = raw && typeof raw.fields === "object" && raw.fields ? raw.fields : {};
  let next = draft;
  for (const [path, value] of Object.entries(replacements)) {
    if (path in fields) next = setField(next, path, typeof value === "string" ? value.trim() : value);
  }
  return { ...application, [key]: next };
}

export async function runCv({ application, profile, call, corpus = [] }) {
  const lessonsText = lessonsTextFor({ profile, application, corpus });
  const raw = await guardedCall(call, writeCvPrompt({ profile, application, lessonsText }));
  let working = { ...application, cvDraft: cvDraftFrom(raw, application), extrasLimit: null };
  let repaired = false;
  const first = checkCv({ profile, application: working });
  if (hasErrors(first)) {
    working = await repairDraft({ kind: "cv", application: working, profile, call, violations: first });
    repaired = true;
  }
  working = { ...working, cvDraft: sanitizeDeep(working.cvDraft) };
  return {
    application: { ...working, violations: checkCv({ profile, application: working }), step: "preview" },
    notices: repaired ? ["Une première version enfreignait des règles : elle a été corrigée automatiquement."] : []
  };
}

export async function runLetter({ application, profile, call, corpus = [], motivation = "" }) {
  const withMotivation = { ...application, motivation: text(motivation) };
  const lessonsText = lessonsTextFor({ profile, application: withMotivation, corpus });
  const { prompt, cut } = shrinkUntilFits(
    (offerText) => writeLetterPrompt({ profile, application: { ...withMotivation, offerText }, lessonsText }),
    withMotivation.offerText
  );
  let working = { ...withMotivation, letterDraft: letterDraftFrom(await guardedCall(call, prompt)) };
  let repaired = false;
  const first = checkLetter({ profile, application: working });
  if (hasErrors(first)) {
    working = await repairDraft({ kind: "letter", application: working, profile, call, violations: first });
    repaired = true;
  }
  working = { ...working, letterDraft: sanitizeDeep(working.letterDraft) };
  const notices = [
    ...(cut ? ["L'offre était très longue : seul son début a servi pour la lettre."] : []),
    ...(repaired ? ["Une première version de la lettre enfreignait des règles : elle a été corrigée automatiquement."] : [])
  ];
  return { application: { ...working, letterViolations: checkLetter({ profile, application: working }), step: "done" }, notices };
}

export function recheckCv(application, profile) {
  return { ...application, violations: checkCv({ profile, application }) };
}

export function recheckLetter(application, profile) {
  return { ...application, letterViolations: checkLetter({ profile, application }) };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/pipeline.test.js`
Expected: PASS, 12 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/pipeline.js app/test/pipeline.test.js
git commit -m "feat: run the analyse, CV and letter steps with one bounded repair"
```

---

### Task 15: Onboarding logic

**Files:**
- Create: `app/js/onboarding.js`
- Test: `app/test/onboarding.test.js`

**Interfaces:**
- Consumes: `normalizeProfile`, `normalizeExperience`, `assignIds`, `validateProfile` (Task 3); `extractProfilePrompt`, `mergeAnswersPrompt`, `shrinkUntilFits`, `guardedCall`, `CV_CHAR_LIMIT` (Task 13).
- Produces:
  - `MAX_QUESTIONS` (8), `MIN_CV_CHARS` (80)
  - `runExtraction({cvText, call, now?}): Promise<{profile, questions: {experienceId, question}[], notices}>` (ids assigned by the page only)
  - `runMerge({profile, answers: {experienceId, question, answer}[], call}): Promise<{profile, changed}>` (no call when nothing is answered)

- [ ] **Step 1: Write the failing tests in `app/test/onboarding.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runExtraction, runMerge } from "../js/onboarding.js";
import { validateProfile } from "../js/profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const NOW = "2026-09-29T08:00:00.000Z";

function scripted(...replies) {
  const prompts = [];
  const call = async (prompt) => {
    prompts.push(prompt);
    if (!replies.length) throw new Error("unexpected call");
    return replies.shift();
  };
  return { call, prompts };
}

const EXTRACTED = {
  profile: {
    identity: { fullName: "Camille MARTIN", email: "camille.martin@exemple.fr" },
    availability: { contract: "alternance", display: "Je suis disponible dès septembre 2026" },
    education: [{ id: "x", school: "ENSEA", degree: "Cycle ingénieur", period: "2024 à 2027" }],
    experiences: [
      { id: "exp-99", title: "Stage firmware", kind: "work", achievements: ["Portage vers FreeRTOS"] },
      { title: "" },
      "texte",
      { title: "Robot suiveur", kind: "project", team: { collective: true, size: 4 } }
    ],
    skills: [{ category: "Langages", items: ["C"] }]
  },
  questions: [
    { experienceIndex: 0, question: "Quel gain de latence ?" },
    { experienceIndex: 3, question: "Quel était ton rôle ?" },
    { experienceIndex: 1, question: "Question sur une expérience vide" },
    { experienceIndex: 9, question: "Index hors limites" },
    { experienceIndex: null, question: "Question générale" },
    { experienceIndex: 0, question: " " }
  ]
};

test("runExtraction assigns ids itself and maps questions to experiences", async () => {
  const { call, prompts } = scripted(EXTRACTED);
  const { profile, questions, notices } = await runExtraction({ cvText: "CV de Camille", call, now: NOW });
  assert.ok(prompts[0].startsWith("#task:extract"));
  assert.deepEqual(profile.experiences.map((item) => item.id), ["exp-1", "exp-2"]);
  assert.deepEqual(profile.education.map((item) => item.id), ["edu-1"]);
  assert.equal(profile.experiences[1].team.collective, true);
  assert.deepEqual(questions, [
    { experienceId: "exp-1", question: "Quel gain de latence ?" },
    { experienceId: "exp-2", question: "Quel était ton rôle ?" }
  ]);
  assert.deepEqual(notices, []);
  assert.equal(validateProfile(profile).ok, true);
});

test("runExtraction caps questions and flags long CVs", async () => {
  const many = { profile: EXTRACTED.profile, questions: Array.from({ length: 12 }, (_, index) => ({ experienceIndex: 0, question: `Question ${index}` })) };
  const { questions, notices } = await runExtraction({ cvText: "a".repeat(45000), call: scripted(many).call, now: NOW });
  assert.equal(questions.length, 8);
  assert.equal(notices.length, 1);
});

test("runExtraction survives an empty reply", async () => {
  const { profile, questions } = await runExtraction({ cvText: "CV", call: scripted({}).call, now: NOW });
  assert.deepEqual(profile.experiences, []);
  assert.deepEqual(questions, []);
});

test("runMerge updates only the targeted experiences and keeps ids", async () => {
  const profile = fixture();
  const updated = { ...profile.experiences[0], achievements: [...profile.experiences[0].achievements, "Pilote déployé sur 3 lignes"] };
  const { call, prompts } = scripted({ experiences: [updated, { ...profile.experiences[2], title: "Piratage" }] });
  const result = await runMerge({
    profile,
    answers: [
      { experienceId: "exp-1", question: "Combien de lignes ?", answer: "Trois lignes." },
      { experienceId: "exp-2", question: "Rôle ?", answer: " " }
    ],
    call
  });
  assert.ok(prompts[0].startsWith("#task:merge"));
  assert.equal(result.changed, true);
  assert.equal(result.profile.experiences[0].achievements.length, 3);
  assert.equal(result.profile.experiences[2].title, "Analyseur de trames CAN");
});

test("runMerge makes no call when nothing was answered", async () => {
  const { call, prompts } = scripted();
  const result = await runMerge({ profile: fixture(), answers: [{ experienceId: "exp-1", question: "?", answer: "  " }], call });
  assert.equal(prompts.length, 0);
  assert.equal(result.changed, false);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/onboarding.test.js`
Expected: FAIL with `Cannot find module` for `../js/onboarding.js`.

- [ ] **Step 3: Implement `app/js/onboarding.js`**

```js
import { normalizeProfile, normalizeExperience, assignIds } from "./profile.js";
import { extractProfilePrompt, mergeAnswersPrompt, shrinkUntilFits, guardedCall, CV_CHAR_LIMIT } from "./prompts.js";

export const MAX_QUESTIONS = 8;
export const MIN_CV_CHARS = 80;

function withoutIds(profile) {
  return {
    ...profile,
    education: profile.education.map((item) => ({ ...item, id: "" })),
    experiences: profile.experiences.map((item) => ({ ...item, id: "" }))
  };
}

function keptExperienceIndexes(raw) {
  const list = Array.isArray(raw?.profile?.experiences) ? raw.profile.experiences : [];
  return list.flatMap((item, index) => (item && typeof item === "object" && normalizeExperience(item).title ? [index] : []));
}

export async function runExtraction({ cvText, call, now = new Date().toISOString() }) {
  const source = String(cvText ?? "");
  const { prompt, cut } = shrinkUntilFits((text) => extractProfilePrompt(text), source.slice(0, CV_CHAR_LIMIT));
  const raw = await guardedCall(call, prompt);
  const profile = assignIds(withoutIds(normalizeProfile(raw?.profile, now)));
  const indexToId = new Map(keptExperienceIndexes(raw).map((rawIndex, position) => [rawIndex, profile.experiences[position]?.id]));
  const questions = (Array.isArray(raw?.questions) ? raw.questions : [])
    .map((item) => ({
      experienceId: indexToId.get(item?.experienceIndex) ?? null,
      question: typeof item?.question === "string" ? item.question.trim() : ""
    }))
    .filter((item) => item.experienceId && item.question)
    .slice(0, MAX_QUESTIONS);
  const notices = cut || source.length > CV_CHAR_LIMIT ? ["Ton CV était très long : seul son début a été lu."] : [];
  return { profile, questions, notices };
}

export async function runMerge({ profile, answers, call }) {
  const answered = answers.filter((item) => item.answer.trim());
  if (!answered.length) return { profile, changed: false };
  const ids = [...new Set(answered.map((item) => item.experienceId))];
  const experiences = profile.experiences.filter((item) => ids.includes(item.id));
  const raw = await guardedCall(call, mergeAnswersPrompt({ experiences, answers: answered }));
  const updates = new Map(
    (Array.isArray(raw?.experiences) ? raw.experiences : [])
      .map(normalizeExperience)
      .filter((item) => ids.includes(item.id) && item.title)
      .map((item) => [item.id, item])
  );
  return {
    profile: { ...profile, experiences: profile.experiences.map((item) => updates.get(item.id) ?? item) },
    changed: updates.size > 0
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/onboarding.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/onboarding.js app/test/onboarding.test.js
git commit -m "feat: extract a profile from a CV and merge follow-up answers"
```

---

### Task 16: Storage, autosave, export and import

**Files:**
- Create: `app/js/storage.js`
- Test: `app/test/storage.test.js`

**Interfaces:**
- Consumes: `validateProfile`, `normalizeProfile` (Task 3); `profileFilename` (Task 2).
- Produces:
  - `STORAGE_KEY` (`"candidature-app/profile/v1"`), `EXPORT_REMINDER_DAYS` (14), `SIZE_WARNING_BYTES` (4 MiB)
  - `storageAvailable(storage): boolean`, `loadProfile(storage): Profile | null`, `saveProfile(storage, profile): boolean`
  - `parseProfileText(text): {ok, profile?, errors}` (French errors)
  - `createAutosave(save, delayMs = 500, timers = globalThis): {schedule(profile), flush()}`
  - `needsExportReminder(profile, now?): boolean`, `profileSizeBytes(profile): number`
  - `exportProfile({downloads, profile, now?}): Promise<Profile>` (saves the file, returns the profile with `meta.lastExportAt` set)

- [ ] **Step 1: Write the failing tests in `app/test/storage.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STORAGE_KEY, SIZE_WARNING_BYTES, storageAvailable, loadProfile, saveProfile, parseProfileText,
  createAutosave, needsExportReminder, profileSizeBytes, exportProfile
} from "../js/storage.js";
import { normalizeProfile } from "../js/profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

const blocked = {
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
  removeItem() { throw new Error("blocked"); }
};

test("storageAvailable detects blocked storage", () => {
  assert.equal(storageAvailable(fakeStorage()), true);
  assert.equal(storageAvailable(blocked), false);
});

test("saveProfile and loadProfile round-trip", () => {
  const storage = fakeStorage();
  assert.equal(saveProfile(storage, fixture()), true);
  assert.deepEqual(loadProfile(storage), normalizeProfile(fixture()));
  assert.equal(saveProfile(blocked, fixture()), false);
});

test("loadProfile returns null for missing, invalid or foreign data", () => {
  const storage = fakeStorage();
  assert.equal(loadProfile(storage), null);
  storage.setItem(STORAGE_KEY, "{oops");
  assert.equal(loadProfile(storage), null);
  storage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 7 }));
  assert.equal(loadProfile(storage), null);
  assert.equal(loadProfile(blocked), null);
});

test("parseProfileText explains problems in French", () => {
  assert.deepEqual(parseProfileText("pas du json").errors, ["Ce fichier n'est pas un profil lisible (JSON invalide)."]);
  assert.ok(parseProfileText(JSON.stringify({ schemaVersion: 2 })).errors[0].includes("Version de profil non reconnue"));
  assert.equal(parseProfileText(JSON.stringify(fixture())).ok, true);
});

test("createAutosave coalesces changes and flushes on demand", () => {
  const saved = [];
  let scheduled = null;
  const timers = {
    setTimeout: (fn) => {
      scheduled = fn;
      return 1;
    },
    clearTimeout: () => {
      scheduled = null;
    }
  };
  const autosave = createAutosave((profile) => saved.push(profile), 500, timers);
  autosave.schedule("a");
  autosave.schedule("b");
  assert.deepEqual(saved, []);
  scheduled();
  assert.deepEqual(saved, ["b"]);
  autosave.schedule("c");
  autosave.flush();
  assert.deepEqual(saved, ["b", "c"]);
  autosave.flush();
  assert.deepEqual(saved, ["b", "c"]);
});

test("needsExportReminder after 14 days or when never exported", () => {
  const now = new Date("2026-09-29T12:00:00.000Z");
  const at = (iso) => ({ ...fixture(), meta: { ...fixture().meta, lastExportAt: iso } });
  assert.equal(needsExportReminder(at(""), now), true);
  assert.equal(needsExportReminder(at("2026-09-26T12:00:00.000Z"), now), false);
  assert.equal(needsExportReminder(at("2026-09-10T12:00:00.000Z"), now), true);
});

test("exportProfile saves a dated JSON file and records the export", async () => {
  const saves = [];
  const downloads = {
    save: async (request) => {
      saves.push(request);
      return { status: "saved" };
    }
  };
  const next = await exportProfile({ downloads, profile: fixture(), now: new Date("2026-09-29T12:00:00.000Z") });
  assert.equal(saves[0].filename, "profil_candidature_camille_martin_2026-09-29.json");
  assert.equal(JSON.parse(saves[0].data).meta.lastExportAt, "2026-09-29T12:00:00.000Z");
  assert.equal(next.meta.lastExportAt, "2026-09-29T12:00:00.000Z");
});

test("exportProfile propagates a declined save", async () => {
  const downloads = {
    save: async () => {
      throw { code: "declined" };
    }
  };
  await assert.rejects(exportProfile({ downloads, profile: fixture() }), (error) => error.code === "declined");
});

test("profileSizeBytes measures the serialized profile", () => {
  assert.ok(profileSizeBytes(fixture()) > 1000);
  assert.ok(profileSizeBytes(fixture()) < SIZE_WARNING_BYTES);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/storage.test.js`
Expected: FAIL with `Cannot find module` for `../js/storage.js`.

- [ ] **Step 3: Implement `app/js/storage.js`**

```js
import { validateProfile, normalizeProfile } from "./profile.js";
import { profileFilename } from "./filenames.js";

export const STORAGE_KEY = "candidature-app/profile/v1";
export const EXPORT_REMINDER_DAYS = 14;
export const SIZE_WARNING_BYTES = 4 * 1024 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;

export function storageAvailable(storage) {
  try {
    const probe = `${STORAGE_KEY}/probe`;
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function parseProfileText(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["Ce fichier n'est pas un profil lisible (JSON invalide)."] };
  }
  const result = validateProfile(value);
  return result.ok ? { ok: true, profile: normalizeProfile(value), errors: [] } : { ok: false, errors: result.errors };
}

export function loadProfile(storage) {
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return null;
    const result = parseProfileText(text);
    return result.ok ? result.profile : null;
  } catch {
    return null;
  }
}

export function saveProfile(storage, profile) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function createAutosave(save, delayMs = 500, timers = globalThis) {
  let handle = null;
  let pending = null;
  const flush = () => {
    if (handle !== null) timers.clearTimeout(handle);
    handle = null;
    if (pending === null) return;
    const profile = pending;
    pending = null;
    save(profile);
  };
  const schedule = (profile) => {
    pending = profile;
    if (handle !== null) timers.clearTimeout(handle);
    handle = timers.setTimeout(flush, delayMs);
  };
  return { schedule, flush };
}

export function needsExportReminder(profile, now = new Date()) {
  const last = Date.parse(profile.meta.lastExportAt ?? "");
  return Number.isNaN(last) || now.getTime() - last > EXPORT_REMINDER_DAYS * DAY_MS;
}

export function profileSizeBytes(profile) {
  return new TextEncoder().encode(JSON.stringify(profile)).length;
}

export async function exportProfile({ downloads, profile, now = new Date() }) {
  const exportedAt = now.toISOString();
  const next = { ...profile, meta: { ...profile.meta, lastExportAt: exportedAt } };
  await downloads.save({
    filename: profileFilename({ fullName: profile.identity.fullName, date: exportedAt.slice(0, 10) }),
    data: JSON.stringify(next, null, 2)
  });
  return next;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/storage.test.js`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add app/js/storage.js app/test/storage.test.js
git commit -m "feat: persist the profile locally with autosave, export and import"
```

---

### Task 17: Claude connection

**Files:**
- Create: `app/js/claude.js`
- Test: `app/test/claude.test.js`

**Interfaces:**
- Consumes: `guardedCall` (Task 13).
- Produces:
  - `ERROR_COPY` (French message per error code), `PERMANENT_CODES`, `errorMessage(code): string`, `isPermanent(code): boolean`
  - `connectClaude(host = globalThis.claude): Promise<{sample, downloads}>` (each `null` when unavailable)
  - `makeCaller(sample): ({signal?, fresh?} = {}) => (prompt) => Promise<object>` (the returned function is the `call` that `pipeline.js` and `onboarding.js` expect; it uses `sample.json` with `modelTier: "default"`, passes the signal, and `cache: false` when `fresh`)

- [ ] **Step 1: Write the failing tests in `app/test/claude.test.js`**

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { ERROR_COPY, errorMessage, isPermanent, connectClaude, makeCaller } from "../js/claude.js";

test("connectClaude returns nulls outside claude.ai", async () => {
  assert.deepEqual(await connectClaude(undefined), { sample: null, downloads: null });
  assert.deepEqual(await connectClaude({}), { sample: null, downloads: null });
});

test("connectClaude resolves both capabilities and tolerates failures", async () => {
  const sample = { json: async () => ({}) };
  const host = {
    use: async (name) => {
      if (name === "sample") return sample;
      throw new Error("nope");
    }
  };
  assert.deepEqual(await connectClaude(host), { sample, downloads: null });
});

test("makeCaller uses sample.json with the default tier, the signal and the fresh option", async () => {
  const seen = [];
  const sample = {
    json: async (prompt, options) => {
      seen.push({ prompt, options });
      return { ok: true };
    }
  };
  const signal = new AbortController().signal;
  assert.deepEqual(await makeCaller(sample)({ signal })("#task:x"), { ok: true });
  await makeCaller(sample)({ fresh: true })("#task:y");
  assert.equal(seen[0].prompt, "#task:x");
  assert.deepEqual(seen[0].options, { modelTier: "default", signal });
  assert.deepEqual(seen[1].options, { modelTier: "default", cache: false });
});

test("makeCaller refuses oversized prompts without calling Claude", async () => {
  let calls = 0;
  const sample = {
    json: async () => {
      calls += 1;
      return {};
    }
  };
  await assert.rejects(makeCaller(sample)()("a".repeat(70000)), (error) => error.code === "prompt_too_large");
  assert.equal(calls, 0);
});

test("errorMessage maps codes to French copy with a safe default", () => {
  assert.ok(errorMessage("rate_limited").includes("Quota"));
  assert.equal(errorMessage("mystery"), errorMessage("upstream_error"));
  assert.equal(isPermanent("not_granted"), true);
  assert.equal(isPermanent("rate_limited"), false);
  for (const text of Object.values(ERROR_COPY)) assert.ok(!/[\u2013\u2014]/.test(text));
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node --test app/test/claude.test.js`
Expected: FAIL with `Cannot find module` for `../js/claude.js`.

- [ ] **Step 3: Implement `app/js/claude.js`**

```js
import { guardedCall } from "./prompts.js";

export const ERROR_COPY = {
  not_granted: "Tu n'as pas autorisé cette page à utiliser ton compte Claude. Recharge la page pour qu'elle te le redemande.",
  sampling_disabled: "Claude n'est pas disponible pour ton compte.",
  not_declared: "Cette version de la page ne peut pas appeler Claude.",
  capability_disabled: "Cette vue ne permet pas d'appeler Claude.",
  capability_removed: "Ton application Claude est trop ancienne pour cette page. Mets-la à jour.",
  rate_limited: "Quota Claude atteint pour le moment. Ton travail est sauvegardé : reprends plus tard à cette étape.",
  session_expired: "Ta session claude.ai a expiré. Reconnecte-toi, puis recharge la page.",
  invalid_json: "La réponse de Claude n'était pas au bon format. Réessaie.",
  refused: "Claude a refusé cette demande. Vérifie le texte collé.",
  empty_completion: "Claude n'a rien répondu. Réessaie.",
  prompt_too_large: "Le texte est trop long pour une seule demande. Raccourcis-le.",
  cancelled: "Demande arrêtée.",
  upstream_error: "Erreur passagère du service. Réessaie dans un moment."
};

export const PERMANENT_CODES = ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"];

export function errorMessage(code) {
  return ERROR_COPY[code] ?? ERROR_COPY.upstream_error;
}

export function isPermanent(code) {
  return PERMANENT_CODES.includes(code);
}

export async function connectClaude(host = globalThis.claude) {
  if (!host || typeof host.use !== "function") return { sample: null, downloads: null };
  const [sample, downloads] = await Promise.all([
    host.use("sample").catch(() => null),
    host.use("downloads").catch(() => null)
  ]);
  return { sample, downloads };
}

export function makeCaller(sample) {
  return ({ signal, fresh = false } = {}) => (prompt) => {
    const options = { modelTier: "default" };
    if (signal) options.signal = signal;
    if (fresh) options.cache = false;
    return guardedCall((text) => sample.json(text, options), prompt);
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test app/test/claude.test.js`
Expected: PASS, 5 tests.

- [ ] **Step 5: Run the whole suite**

Run: `npm test`
Expected: PASS for every test file under `app/test`.

- [ ] **Step 6: Commit**

```bash
git add app/js/claude.js app/test/claude.test.js
git commit -m "feat: connect to Claude on the viewer's account with French error copy"
```

---

### Task 18: App shell, styles and dev harness

**Files:**
- Replace: `app/index.html`, `app/js/app.js`
- Delete: `app/js/smoke.js`
- Create: `app/styles.css`, `app/js/ui/dom.js`, `app/js/ui/call-runner.js`, `app/js/ui/banners.js`, `app/js/ui/gate.js`
- Create: `app/dev/index.html`, `app/dev/mock-claude.js`

**Interfaces:**
- Consumes: `connectClaude`, `makeCaller`, `errorMessage`, `isPermanent` (Task 17); `storageAvailable`, `loadProfile`, `saveProfile`, `createAutosave`, `exportProfile`, `needsExportReminder`, `profileSizeBytes`, `SIZE_WARNING_BYTES` (Task 16); `touchProfile` (Task 3); `RULES_VERSION` (Task 4); `LESSONS`, `CORPUS_META` (Task 7).
- Produces:
  - `h(tag, props, ...children)`, `mount(container, ...nodes)`, `field(label, control, hint?)`, `copyText(text): Promise<boolean>` in `ui/dom.js`
  - `createCallRunner(statusElement, {onPermanentError}): run(label, task(signal), {retry?}) => Promise<{ok, result?, code?}>` in `ui/call-runner.js`; after `invalid_json`, `upstream_error` or `empty_completion`, a "Réessayer" button calls `retry`
  - `renderBanners({storageOk, profile, downloads, remind, onExport}): Node[]`, `renderGate({code, kitUrl}): Node`
  - In `app.js`, a `views` registry and a `context` object handed to every view as `renderX(container, context)`: getters `profile`, `applicationId`, `caller`, `downloads`; fields `corpus`, `corpusMeta`, `kitUrl`; methods `patch(profile)` (save, no re-render), `commit(profile)` (save and re-render), `exportNow()`, `remindExport()`, `notify(message)`, `go(tab)`, `openApplication(id)`, `closeApplication()`, `blockClaude(code)`
  - Views registered later: `onboarding` (Task 19), `profile` (Task 20), `offer` (Task 21), `applications` (Task 22), `lessons` (Task 23)
  - Dev harness at `http://localhost:5173/` with a fake `window.claude` that answers by `#task:` tag; `?mock=off` simulates a page opened outside claude.ai.

- [ ] **Step 1: Replace `app/index.html` and delete the smoke module**

```html
<title>Atelier Candidature</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Spectral:wght@600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="styles.css">
<div id="app"><p class="boot">Chargement...</p></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/pdfmake.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/vfs_fonts.min.js"></script>
<script type="module" src="js/app.js"></script>
```

Run: `git rm app/js/smoke.js`

- [ ] **Step 2: Create `app/styles.css`**

```css
:root {
  --ground: #F5F6F8;
  --surface: #FFFFFF;
  --ink: #121821;
  --muted: #5C6675;
  --faint: #8A929E;
  --line: #DDE1E8;
  --accent: #12604A;
  --accent-ink: #FFFFFF;
  --accent-soft: #E4EFEA;
  --alert: #8F3030;
  --alert-soft: #F6E9E9;
  --pending: #8A6A12;
  --pending-soft: #F6F0DE;
  --code-bg: #F0F2F5;
  --display: "Spectral", Georgia, "Times New Roman", serif;
  --body: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  --mono: "IBM Plex Mono", ui-monospace, Consolas, monospace;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --ground: #0F131A;
    --surface: #171C25;
    --ink: #E7EAEF;
    --muted: #A2ABB8;
    --faint: #7C8593;
    --line: #2A313C;
    --accent: #5FBF9C;
    --accent-ink: #0F131A;
    --accent-soft: #14251F;
    --alert: #E08585;
    --alert-soft: #2A1B1B;
    --pending: #D9B85C;
    --pending-soft: #2A2515;
    --code-bg: #10151C;
  }
}

:root[data-theme="dark"] {
  --ground: #0F131A;
  --surface: #171C25;
  --ink: #E7EAEF;
  --muted: #A2ABB8;
  --faint: #7C8593;
  --line: #2A313C;
  --accent: #5FBF9C;
  --accent-ink: #0F131A;
  --accent-soft: #14251F;
  --alert: #E08585;
  --alert-soft: #2A1B1B;
  --pending: #D9B85C;
  --pending-soft: #2A2515;
  --code-bg: #10151C;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--ground);
  color: var(--ink);
  font-family: var(--body);
  font-size: 15px;
  line-height: 1.55;
}

#app { max-width: 980px; margin: 0 auto; padding-inline: 16px; padding-block: 0 48px; }
.boot { color: var(--muted); padding-block: 48px; }

.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-block: 20px 12px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 20px;
}

.brand { font-family: var(--display); font-weight: 600; font-size: 22px; }
.tabs { display: flex; flex-wrap: wrap; gap: 4px; }

.tab {
  font: inherit;
  font-size: 14px;
  background: none;
  border: 1px solid transparent;
  border-radius: 3px;
  padding: 6px 12px;
  color: var(--muted);
  cursor: pointer;
}

.tab:hover { color: var(--ink); }
.tab[aria-current="page"] { color: var(--ink); border-color: var(--line); background: var(--surface); font-weight: 500; }

.panel { display: grid; gap: 20px; }
h1, h2 { font-family: var(--display); font-weight: 600; line-height: 1.2; margin: 0; text-wrap: balance; }
h1 { font-size: clamp(26px, 5vw, 34px); }
h2 { font-size: 21px; }
h3 { font-size: 15px; margin: 0; }
p { margin: 0; max-width: 68ch; }
.eyebrow { font-family: var(--mono); font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--accent); }
.lede { color: var(--muted); font-size: 16px; }
.muted { color: var(--muted); }

.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 3px;
  padding: 18px 20px;
  display: grid;
  gap: 14px;
}

.card-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 10px; }
.grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.field { display: grid; gap: 4px; }
.field-label { font-size: 13px; font-weight: 500; }
.field-hint { font-size: 12.5px; color: var(--muted); }
.field-hint.warn { color: var(--alert); }

input[type="text"], input[type="email"], input[type="url"], input[type="number"], textarea, select {
  font: inherit;
  font-size: 14px;
  color: var(--ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 3px;
  padding: 7px 9px;
  width: 100%;
}

textarea { min-height: 84px; resize: vertical; }
textarea.tall { min-height: 220px; }
input:focus-visible, textarea:focus-visible, select:focus-visible, button:focus-visible, a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.check { display: flex; gap: 8px; align-items: flex-start; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

.button, .button-quiet, .button-danger {
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  border-radius: 3px;
  padding: 8px 14px;
  cursor: pointer;
  border: 1px solid transparent;
}

.button { background: var(--accent); color: var(--accent-ink); }
.button:disabled { background: var(--faint); cursor: not-allowed; }
.button-quiet { background: none; border-color: var(--line); color: var(--ink); }
.button-danger { background: none; border-color: var(--alert); color: var(--alert); }

.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { font-family: var(--mono); font-size: 12px; padding: 2px 8px; border-radius: 2px; background: var(--code-bg); color: var(--muted); }
.chip button { font: inherit; background: none; border: none; color: inherit; cursor: pointer; padding: 0 0 0 4px; }

.status { font-size: 14px; padding: 10px 12px; border-radius: 3px; background: var(--code-bg); display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.status-running { background: var(--pending-soft); color: var(--pending); }
.status-error { background: var(--alert-soft); color: var(--alert); }
.notice { font-size: 14px; padding: 10px 12px; border-radius: 3px; background: var(--accent-soft); color: var(--accent); margin-bottom: 12px; }

.banner {
  font-size: 14px;
  padding: 10px 12px;
  border-radius: 3px;
  border: 1px solid var(--line);
  background: var(--surface);
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.banner-alert { border-color: var(--alert); color: var(--alert); background: var(--alert-soft); }

.warnings { display: grid; gap: 6px; margin: 0; padding-left: 18px; font-size: 13.5px; color: var(--alert); }
.warnings .soft { color: var(--pending); }
[aria-invalid="true"] { border-color: var(--alert); }

.sheet {
  background: #FFFFFF;
  color: #1A1A1A;
  border: 1px solid var(--line);
  border-radius: 2px;
  padding: 24px 28px;
  display: grid;
  gap: 10px;
  box-shadow: 0 1px 3px rgba(18, 24, 33, .08);
}

.sheet input, .sheet textarea { background: #FFFFFF; color: #1A1A1A; border-color: #D5D9E0; }
.sheet-name { text-align: center; font-size: 22px; font-weight: 600; }
.sheet-meta { text-align: center; font-size: 13px; color: #444444; }
.sheet-title { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; border-bottom: 1px solid currentColor; padding-bottom: 2px; }
.sheet-row { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; flex-wrap: wrap; }

.list { display: grid; gap: 0; }
.list-item { display: grid; gap: 8px; padding-block: 12px; border-bottom: 1px solid var(--line); }
.swatch { width: 26px; height: 26px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; }
.swatch[aria-pressed="true"] { border-color: var(--ink); }
.gate { display: grid; gap: 14px; padding-block: 56px; }
.footer { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 12.5px; color: var(--faint); border-top: 1px solid var(--line); margin-top: 32px; padding-top: 14px; }

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; }
}
```

- [ ] **Step 3: Create `app/js/ui/dom.js`**

```js
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") element.className = value;
    else if (key === "text") element.textContent = value;
    else if (key === "value") element.value = value;
    else if (key === "checked") element.checked = Boolean(value);
    else if (key.startsWith("on") && typeof value === "function") element.addEventListener(key.slice(2).toLowerCase(), value);
    else element.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === "") continue;
    element.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return element;
}

export function mount(container, ...nodes) {
  container.replaceChildren(...nodes.flat(Infinity).filter((node) => node instanceof Node));
}

export function field(label, control, hint) {
  return h("label", { class: "field" },
    h("span", { class: "field-label", text: label }),
    control,
    hint ? h("span", { class: "field-hint", text: hint }) : null
  );
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
```

- [ ] **Step 4: Create `app/js/ui/call-runner.js`**

```js
import { h, mount } from "./dom.js";
import { errorMessage, isPermanent } from "../claude.js";

const RETRYABLE_CODES = ["invalid_json", "upstream_error", "empty_completion"];

export function createCallRunner(statusElement, { onPermanentError } = {}) {
  let controller = null;
  return async function run(label, task, { retry } = {}) {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    const started = Date.now();
    const progress = h("span", { text: `${label} : réflexion en cours, 0 s` });
    const stop = h("button", { type: "button", class: "button-quiet", text: "Arrêter", onClick: () => current.abort() });
    mount(statusElement, h("div", { class: "status status-running", role: "status" }, progress, stop));
    const timer = setInterval(() => {
      progress.textContent = `${label} : réflexion en cours, ${Math.round((Date.now() - started) / 1000)} s`;
    }, 1000);
    try {
      const result = await task(current.signal);
      mount(statusElement);
      return { ok: true, result };
    } catch (error) {
      const code = error?.code ?? "upstream_error";
      if (!error?.code) console.error(error);
      const retryable = Boolean(retry) && RETRYABLE_CODES.includes(code);
      mount(statusElement, h("div", {
        class: code === "cancelled" ? "status" : "status status-error",
        role: code === "cancelled" ? "status" : "alert"
      },
        h("span", { text: errorMessage(code) }),
        retryable ? h("button", { type: "button", class: "button-quiet", text: "Réessayer", onClick: retry }) : null
      ));
      if (isPermanent(code)) onPermanentError?.(code);
      return { ok: false, code };
    } finally {
      clearInterval(timer);
      if (controller === current) controller = null;
    }
  };
}
```

- [ ] **Step 5: Create `app/js/ui/banners.js` and `app/js/ui/gate.js`**

`app/js/ui/banners.js`:

```js
import { h } from "./dom.js";
import { needsExportReminder, profileSizeBytes, SIZE_WARNING_BYTES } from "../storage.js";

export function renderBanners({ storageOk, profile, downloads, remind, onExport }) {
  const banners = [];
  if (!storageOk) {
    banners.push(h("div", { class: "banner banner-alert", role: "alert", text: "Ton navigateur bloque la sauvegarde : exporte ton profil avant de fermer la page." }));
  }
  if (profile && profileSizeBytes(profile) > SIZE_WARNING_BYTES) {
    banners.push(h("div", { class: "banner banner-alert", text: "Ton profil devient très lourd. Exporte-le, puis supprime tes candidatures anciennes." }));
  }
  if (profile && downloads && (remind || needsExportReminder(profile))) {
    banners.push(h("div", { class: "banner" },
      h("span", { text: "Ton profil n'existe que dans ce navigateur. Garde-en une copie." }),
      h("button", { type: "button", id: "banner-export", class: "button-quiet", text: "Exporter mon profil", onClick: onExport })
    ));
  }
  return banners;
}
```

`app/js/ui/gate.js`:

```js
import { h } from "./dom.js";
import { errorMessage } from "../claude.js";

export function renderGate({ code, kitUrl }) {
  const reason = code
    ? errorMessage(code)
    : "La page n'arrive pas à joindre Claude. Ouvre-la depuis claude.ai, connecté à ton compte (la version gratuite suffit).";
  return h("section", { class: "gate" },
    h("p", { class: "eyebrow", text: "Atelier Candidature" }),
    h("h1", { text: "Cette app a besoin de ton compte Claude" }),
    h("p", { class: "lede", text: reason }),
    h("p", {}, "Tu utilises ChatGPT ou une autre IA ? ",
      h("a", { href: kitUrl, target: "_blank", rel: "noopener", text: "Le kit de candidature" }),
      " fait la même chose par copier-coller.")
  );
}
```

- [ ] **Step 6: Replace `app/js/app.js`**

```js
import { h, mount } from "./ui/dom.js";
import { renderBanners } from "./ui/banners.js";
import { renderGate } from "./ui/gate.js";
import { connectClaude, makeCaller } from "./claude.js";
import { storageAvailable, loadProfile, saveProfile, createAutosave, exportProfile } from "./storage.js";
import { touchProfile } from "./profile.js";
import { RULES_VERSION } from "./rules.js";
import { LESSONS, CORPUS_META } from "./corpus-data.js";

const KIT_URL = "https://claude.ai/artifact/99VtuEL2HmPud4nfv4WGhp";
const TABS = [
  { id: "offer", label: "Une offre" },
  { id: "profile", label: "Mon parcours" },
  { id: "applications", label: "Mes candidatures" },
  { id: "lessons", label: "Leçons de la promo" }
];
const views = {};

const storage = (() => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
})();
const storageOk = storage ? storageAvailable(storage) : false;
const autosave = createAutosave((profile) => {
  if (storageOk) saveProfile(storage, profile);
});

const state = {
  connected: false,
  sample: null,
  downloads: null,
  caller: null,
  blockedCode: null,
  profile: storageOk ? loadProfile(storage) : null,
  tab: "offer",
  applicationId: null,
  remindExport: false,
  notice: ""
};

function patch(profile) {
  state.profile = touchProfile(profile);
  autosave.schedule(state.profile);
}

function commit(profile) {
  patch(profile);
  render();
}

async function exportNow() {
  if (!state.downloads || !state.profile) return;
  try {
    const exported = await exportProfile({ downloads: state.downloads, profile: state.profile });
    state.remindExport = false;
    state.notice = "Profil exporté.";
    commit(exported);
  } catch (error) {
    state.notice = error?.code === "declined" ? "Export annulé." : "L'export a échoué. Réessaie.";
    render();
  }
}

const context = {
  get profile() { return state.profile; },
  get applicationId() { return state.applicationId; },
  get caller() { return state.caller; },
  get downloads() { return state.downloads; },
  corpus: LESSONS,
  corpusMeta: CORPUS_META,
  kitUrl: KIT_URL,
  patch,
  commit,
  exportNow,
  remindExport() { state.remindExport = true; },
  notify(message) {
    state.notice = message;
    render();
  },
  go(tab) {
    state.tab = tab;
    render();
  },
  openApplication(id) {
    state.applicationId = id;
    state.tab = "offer";
    render();
  },
  closeApplication() {
    state.applicationId = null;
    render();
  },
  blockClaude(code) {
    state.blockedCode = code;
    render();
  }
};

function footer() {
  return h("footer", { class: "footer" },
    h("span", { text: `Règles ${RULES_VERSION}` }),
    h("span", { text: `${LESSONS.length} leçons de la promo` }),
    h("span", { text: "Tes données restent dans ce navigateur. Elles ne partent vers Claude, avec ton compte, que quand tu lances une génération." })
  );
}

function takeNotice() {
  const notice = state.notice;
  state.notice = "";
  return notice ? h("div", { class: "notice", role: "status", text: notice }) : null;
}

function render() {
  const root = document.getElementById("app");
  if (!state.connected) {
    mount(root, h("p", { class: "boot", text: "Connexion à Claude..." }));
    return;
  }
  if (!state.sample || state.blockedCode) {
    mount(root, renderGate({ code: state.blockedCode, kitUrl: KIT_URL }), footer());
    return;
  }
  const panel = h("main", { class: "panel", id: "panel" });
  if (!state.profile && views.onboarding) {
    mount(root,
      h("header", { class: "topbar" }, h("span", { class: "brand", text: "Atelier Candidature" })),
      renderBanners({ storageOk, profile: null, downloads: state.downloads, remind: false, onExport: exportNow }),
      takeNotice(),
      panel,
      footer()
    );
    views.onboarding(panel, context);
    return;
  }
  const tabs = h("nav", { class: "tabs", "aria-label": "Sections" }, TABS.map((tab) => h("button", {
    type: "button",
    id: `tab-${tab.id}`,
    class: "tab",
    "aria-current": state.tab === tab.id ? "page" : null,
    text: tab.label,
    onClick: () => context.go(tab.id)
  })));
  mount(root,
    h("header", { class: "topbar" }, h("span", { class: "brand", text: "Atelier Candidature" }), tabs),
    renderBanners({ storageOk, profile: state.profile, downloads: state.downloads, remind: state.remindExport, onExport: exportNow }),
    takeNotice(),
    panel,
    footer()
  );
  const view = views[state.tab];
  if (view) view(panel, context);
  else mount(panel, h("p", { class: "muted", text: "Cet écran arrive bientôt." }));
}

connectClaude().then(({ sample, downloads }) => {
  state.connected = true;
  state.sample = sample;
  state.downloads = downloads;
  state.caller = sample ? makeCaller(sample) : null;
  render();
});

globalThis.addEventListener("pagehide", () => autosave.flush());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") autosave.flush();
});

render();
```

- [ ] **Step 7: Create the dev harness**

`app/dev/index.html`:

```html
<title>Atelier Candidature (dev)</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Spectral:wght@600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="../styles.css">
<div id="app"><p class="boot">Chargement...</p></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/pdfmake.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/vfs_fonts.min.js"></script>
<script src="mock-claude.js"></script>
<script type="module" src="../js/app.js"></script>
```

`app/dev/mock-claude.js`:

```js
(function () {
  if (new URLSearchParams(location.search).get("mock") === "off") return;

  var experiences = [
    { kind: "work", title: "Stage développeur firmware", organization: "Nexatek", location: "Massy", period: "juin 2025 à août 2025", team: { collective: false, size: null, role: "" }, domain: "embarqué", tech: ["C", "STM32", "FreeRTOS", "I2C"], context: "Capteurs industriels", achievements: ["Portage du pilote de capteur inertiel vers FreeRTOS, latence ramenée de 12 ms à 3 ms", "Correction d'une corruption mémoire isolée en 3 jours"] },
    { kind: "project", title: "Robot suiveur de ligne", organization: "ENSEA", location: "", period: "2025", team: { collective: true, size: 4, role: "" }, domain: "robotique", tech: ["C++", "PID"], context: "Concours inter-promotions, 14 équipes", achievements: ["Asservissement stable jusqu'à 1,2 m/s", "Empreinte mémoire réduite de 40 %"] },
    { kind: "project", title: "Analyseur de trames CAN", organization: "Projet personnel", location: "", period: "2024 à 2025", team: { collective: false, size: null, role: "" }, domain: "automobile", tech: ["C++", "CMake", "GoogleTest"], context: "Open source", achievements: ["Fichiers de 2 Go traités sous 50 Mo de mémoire", "Couverture de tests de 85 %"] },
    { kind: "work", title: "Serveuse", organization: "Brasserie du Port", location: "Cergy", period: "été 2023", team: { collective: false, size: null, role: "" }, domain: "restauration", tech: [], context: "", achievements: ["Service de 80 couverts par soir"] }
  ];
  var profile = {
    identity: { fullName: "Camille MARTIN", email: "camille.martin@exemple.fr", phone: "(+33) 6 00 00 00 00", city: "Cergy, France", links: [{ kind: "github", url: "https://github.com/exemple", label: "github.com/exemple" }] },
    availability: { contract: "alternance", display: "Je suis disponible dès septembre 2026 pour 12 mois" },
    education: [{ school: "ENSEA", degree: "Cycle ingénieur, systèmes embarqués", period: "2024 à 2027", details: "" }],
    experiences: experiences,
    skills: [{ category: "Langages", items: ["C", "C++", "Python"] }, { category: "Outils", items: ["Git", "CMake", "Docker"] }],
    languages: [{ name: "Anglais", level: "C1" }],
    awards: [{ title: "Deuxième place, concours robotique", period: "2025", details: "14 équipes" }],
    engagements: [{ title: "Responsable technique du club robotique", period: "2025", details: "12 membres" }]
  };
  var goodHook = "Développement embarqué en C et C++ sur STM32 pour Nexatek Robotics, avec un portage temps réel sous FreeRTOS mené en stage et l'habitude de documenter pour une équipe.";
  var cvCalls = 0;

  function reply(prompt) {
    var task = (/^#task:(\w+)/.exec(prompt) || [])[1];
    if (task === "extract") {
      return { profile: profile, questions: [{ experienceIndex: 0, question: "Combien de capteurs utilisaient ce pilote en production ?" }, { experienceIndex: 1, question: "Quel était ton rôle précis dans l'équipe ?" }] };
    }
    if (task === "merge") return { experiences: [] };
    if (task === "analyze") {
      return {
        company: "Nexatek Robotics", role: "Alternant développement embarqué", contract: "alternance", domain: "embedded",
        keywords: ["C++", "STM32", "FreeRTOS", "temps réel"], requirements: ["Maîtrise du C", "Travail en équipe"],
        selection: [{ id: "exp-1", reason: "Stage firmware en C sur STM32, au cœur du poste", keywords: ["C", "STM32", "FreeRTOS"] }, { id: "exp-2", reason: "Robot en équipe, régulation temps réel", keywords: ["C++", "temps réel"] }, { id: "exp-3", reason: "Outil C++ testé, rigueur logicielle", keywords: ["C++"] }],
        skills: [{ category: "Langages", items: ["C", "C++", "Python"] }, { category: "Outils", items: ["Git", "CMake", "Docker"] }],
        headline: "Alternance Ingénieur Développement Embarqué C++", color: "#002D72"
      };
    }
    if (task === "cv") {
      cvCalls += 1;
      return {
        hook: cvCalls === 1 ? "Profil passionné pour Nexatek Robotics. " + goodHook : goodHook,
        bullets: {
          "exp-1": ["Portage du pilote de capteur inertiel vers FreeRTOS, latence ramenée de 12 ms à 3 ms.", "Correction d'une corruption mémoire en production, isolée en 3 jours puis documentée pour l'équipe."],
          "exp-2": ["J'ai participé à la régulation PID du robot, avec un asservissement stable jusqu'à 1,2 m/s.", "Empreinte mémoire réduite de 40 % par des tampons statiques."],
          "exp-3": ["Décodage de fichiers de 2 Go sous 50 Mo de mémoire.", "Couverture de tests de 85 % avec GoogleTest."]
        }
      };
    }
    if (task === "repair") return { fields: { hook: goodHook } };
    if (task === "letter") {
      return {
        subject: "Candidature en alternance : développement embarqué",
        paragraphs: [
          "Porter un traitement temps réel sur un microcontrôleur sans perdre une milliseconde, c'est le cœur du métier de Nexatek Robotics, et c'est ce que j'ai appris à faire en stage.",
          "Chez Nexatek, le portage d'un pilote de capteur vers FreeRTOS a ramené la latence de 12 ms à 3 ms. J'y ai appris à mesurer avant de corriger.",
          "Au club robotique de l'ENSEA, j'ai participé à la régulation d'un robot en équipe de quatre. J'y ai appris à défendre une idée sans m'y accrocher.",
          "Les robots de Nexatek Robotics m'attirent parce qu'ils sortent des laboratoires pour aller sur le terrain. Je suis disponible dès septembre 2026 pour 12 mois."
        ]
      };
    }
    return {};
  }

  var sample = function (prompt) {
    return Promise.resolve({ text: JSON.stringify(reply(prompt)), truncated: false, modelTierApplied: "default" });
  };
  sample.json = function (prompt, options) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { resolve(reply(prompt)); }, 800);
      if (options && options.signal) {
        options.signal.addEventListener("abort", function () {
          clearTimeout(timer);
          reject({ code: "cancelled", message: "cancelled" });
        });
      }
    });
  };
  sample.limits = function () { return Promise.resolve({ maxPromptBytes: 65536 }); };

  var downloads = {
    save: function (request) {
      var blob = request.data instanceof Blob ? request.data : new Blob([request.data]);
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = request.filename;
      link.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return Promise.resolve({ status: "saved" });
    }
  };

  window.claude = {
    use: function (name) {
      return Promise.resolve(name === "sample" ? sample : name === "downloads" ? downloads : null);
    }
  };
})();
```

- [ ] **Step 8: Run the unit suite**

Run: `npm test`
Expected: PASS (no test touches the UI; the dash guard now scans the new files too).

- [ ] **Step 9: Check the shell in the Browser pane**

Run: `preview_start` with name `atelier`, then:
1. Navigate to `http://localhost:5173/`. Expected: the top bar "Atelier Candidature", four tabs, the export banner absent (no profile), and "Cet écran arrive bientôt." in the panel.
2. Click each tab. Expected: the active tab changes, no console error (`read_console_messages` with `onlyErrors: true` returns nothing).
3. Navigate to `http://localhost:5173/?mock=off`. Expected within a second: "Cette app a besoin de ton compte Claude" and the link to the kit.
4. Resize to the mobile preset. Expected: tabs wrap, no horizontal scroll. Reset with the desktop preset.

- [ ] **Step 10: Commit**

```bash
git add app/index.html app/styles.css app/js/app.js app/js/ui app/dev
git commit -m "feat: add the app shell, gate, banners and a local dev harness"
```

---

### Task 19: First launch (onboarding view and PDF reading)

**Files:**
- Create: `app/js/pdf-text.js`
- Create: `app/js/ui/onboarding-view.js`
- Modify: `app/js/app.js` (register the view)

**Interfaces:**
- Consumes: `runExtraction`, `runMerge`, `MIN_CV_CHARS` (Task 15); `parseProfileText` (Task 16); `h`, `mount`, `field`, `createCallRunner` (Task 18); the app `context` (Task 18).
- Produces:
  - `extractPdfText(file): Promise<{numPages, text}>`, `MAX_PDF_PAGES` (5) in `pdf-text.js`
  - `renderOnboarding(container, context)`, registered as `views.onboarding`

- [ ] **Step 1: Create `app/js/pdf-text.js`**

```js
const PDFJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
export const MAX_PDF_PAGES = 5;
let ready = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`cannot load ${src}`));
    (document.head ?? document.body).appendChild(script);
  });
}

function ensurePdfjs() {
  if (!ready) {
    ready = loadScript(`${PDFJS_BASE}pdf.min.js`)
      .then(() => loadScript(`${PDFJS_BASE}pdf.worker.min.js`))
      .then(() => {
        if (!globalThis.pdfjsLib || !globalThis.pdfjsWorker) throw new Error("pdf.js did not load");
        globalThis.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}pdf.worker.min.js`;
        return globalThis.pdfjsLib;
      });
    ready.catch(() => {
      ready = null;
    });
  }
  return ready;
}

export async function extractPdfText(file) {
  const lib = await ensurePdfjs();
  const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const pages = [];
  for (let number = 1; number <= Math.min(pdf.numPages, MAX_PDF_PAGES); number += 1) {
    const page = await pdf.getPage(number);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str + (item.hasEOL ? "\n" : " ")).join(""));
  }
  return { numPages: pdf.numPages, text: pages.join("\n").replace(/[ \t]+/g, " ").trim() };
}
```

- [ ] **Step 2: Create `app/js/ui/onboarding-view.js`**

```js
import { h, mount, field } from "./dom.js";
import { createCallRunner } from "./call-runner.js";
import { extractPdfText } from "../pdf-text.js";
import { runExtraction, runMerge, MIN_CV_CHARS } from "../onboarding.js";
import { parseProfileText } from "../storage.js";

export function renderOnboarding(container, context) {
  const local = { cvText: "", profile: null, answers: [], index: 0, notices: [] };
  const status = h("div", { id: "onboarding-status" });
  const run = createCallRunner(status, { onPermanentError: context.blockClaude });

  function finish(profile) {
    context.remindExport();
    context.commit(profile);
    context.go("profile");
    context.notify("Voici ton profil. Relis chaque fiche, corrige ce qui doit l'être, puis exporte-le.");
  }

  async function merge() {
    const outcome = await run("Intégration de tes réponses", (signal) => runMerge({
      profile: local.profile,
      answers: local.answers,
      call: context.caller({ signal })
    }), { retry: merge });
    if (outcome.ok) finish(outcome.result.profile);
  }

  function renderQuestion() {
    const current = local.answers[local.index];
    const experience = local.profile.experiences.find((item) => item.id === current.experienceId);
    const last = local.index === local.answers.length - 1;
    const next = () => {
      if (last) {
        merge();
        return;
      }
      local.index += 1;
      renderQuestion();
    };
    const answer = h("textarea", {
      id: "onboarding-answer",
      value: current.answer,
      onInput: (event) => {
        current.answer = event.target.value;
      }
    });
    mount(container, h("section", { class: "card" },
      h("p", { class: "eyebrow", text: `Question ${local.index + 1} sur ${local.answers.length}` }),
      h("h2", { text: current.question }),
      experience ? h("p", { class: "muted", text: `À propos de : ${experience.title}` }) : null,
      local.notices.map((notice) => h("p", { class: "field-hint", text: notice })),
      field("Ta réponse", answer, "Une phrase suffit : un chiffre, un résultat, ton rôle exact."),
      h("div", { class: "actions" },
        h("button", { type: "button", id: "answer-next", class: "button", text: last ? "Terminer" : "Suivant", onClick: next }),
        h("button", {
          type: "button",
          id: "answer-skip",
          class: "button-quiet",
          text: "Passer",
          onClick: () => {
            current.answer = "";
            next();
          }
        }),
        h("button", { type: "button", id: "answer-finish", class: "button-quiet", text: "Terminer maintenant", onClick: merge }),
        h("button", { type: "button", id: "answer-ignore", class: "button-quiet", text: "Garder le profil sans mes réponses", onClick: () => finish(local.profile) })
      ),
      status
    ));
    answer.focus();
  }

  function renderSource() {
    const pdfStatus = h("p", { class: "field-hint", id: "cv-pdf-status" });
    const analyse = h("button", {
      type: "button",
      id: "cv-analyse",
      class: "button",
      text: "Analyser mon CV",
      disabled: local.cvText.trim().length < MIN_CV_CHARS,
      onClick: onAnalyse
    });
    const textarea = h("textarea", {
      id: "cv-text",
      class: "tall",
      placeholder: "Colle ici le texte de ton CV",
      value: local.cvText,
      onInput: (event) => {
        local.cvText = event.target.value;
        analyse.disabled = local.cvText.trim().length < MIN_CV_CHARS;
      }
    });

    async function onPdf(event) {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      pdfStatus.textContent = "Lecture du PDF...";
      try {
        const { text, numPages } = await extractPdfText(file);
        if (text.length < MIN_CV_CHARS) {
          pdfStatus.textContent = "Ce PDF ne contient presque pas de texte (CV scanné ou exporté en image). Colle plutôt le texte ci-dessous.";
          return;
        }
        local.cvText = text;
        textarea.value = text;
        analyse.disabled = false;
        pdfStatus.textContent = `${numPages} page${numPages > 1 ? "s" : ""} lue${numPages > 1 ? "s" : ""}. Vérifie le texte ci-dessous, puis lance l'analyse.`;
      } catch {
        pdfStatus.textContent = "Impossible de lire ce PDF. Colle plutôt le texte ci-dessous.";
      }
    }

    async function onImport(event) {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      const result = parseProfileText(await file.text());
      if (!result.ok) {
        mount(status, h("div", { class: "status status-error", role: "alert", text: result.errors.join(" ") }));
        return;
      }
      context.commit(result.profile);
      context.go("offer");
      context.notify("Profil importé.");
    }

    async function onAnalyse() {
      analyse.disabled = true;
      const outcome = await run("Lecture de ton CV", (signal) => runExtraction({ cvText: local.cvText, call: context.caller({ signal }) }), { retry: onAnalyse });
      analyse.disabled = false;
      if (!outcome.ok) return;
      const { profile, questions, notices } = outcome.result;
      if (!profile.experiences.length) {
        mount(status, h("div", { class: "status status-error", role: "alert", text: "Aucune expérience trouvée dans ce texte. Vérifie qu'il s'agit bien de ton CV complet." }));
        return;
      }
      local.profile = profile;
      local.notices = notices;
      local.answers = questions.map((question) => ({ ...question, answer: "" }));
      local.index = 0;
      if (local.answers.length) renderQuestion();
      else finish(profile);
    }

    mount(container,
      h("section", { class: "card" },
        h("p", { class: "eyebrow", text: "Premier lancement" }),
        h("h1", { text: "Construisons ton profil" }),
        h("p", { class: "lede", text: "Dépose ton CV actuel en PDF, ou colle son texte. Claude en tire un profil structuré, puis te pose quelques questions pour le compléter. Tu ne le fais qu'une fois." }),
        h("p", { class: "muted", id: "corpus-size", text: `${context.corpus.length} leçons tirées de vrais refus de la promo sont déjà intégrées à tes futurs CV.` }),
        field("Ton CV en PDF", h("input", { type: "file", id: "cv-pdf", accept: "application/pdf,.pdf", onChange: onPdf })),
        pdfStatus,
        field("Ou le texte de ton CV", textarea, "Quelques lignes au minimum : postes, projets, formations."),
        h("div", { class: "actions" }, analyse),
        status
      ),
      h("section", { class: "card" },
        h("h2", { text: "Tu as déjà un profil ?" }),
        h("p", { class: "muted", text: "Si tu as exporté ton profil ailleurs, importe le fichier .json ici." }),
        field("Fichier de profil", h("input", { type: "file", id: "profile-import", accept: "application/json,.json", onChange: onImport }))
      )
    );
  }

  renderSource();
}
```

- [ ] **Step 3: Register the view in `app/js/app.js`**

Add after the `renderGate` import:

```js
import { renderOnboarding } from "./ui/onboarding-view.js";
```

Replace `const views = {};` with:

```js
const views = { onboarding: renderOnboarding };
```

- [ ] **Step 4: Check the flow in the Browser pane**

With the `atelier` server running:
1. Navigate to `http://localhost:5173/`, run `localStorage.clear()` with the JavaScript tool, reload. Expected: "Construisons ton profil".
2. Type at least 80 characters in `#cv-text`, click `#cv-analyse`. Expected: "Lecture de ton CV : réflexion en cours", then "Question 1 sur 2" about "Stage développeur firmware".
3. Type an answer, click `#answer-next`, then `#answer-next` again on question 2 ("Terminer"). Expected: the "Mon parcours" tab is active, the notice "Voici ton profil..." and the export banner are visible.
4. Reload the page. Expected: the profile is still there (the tab bar shows, no onboarding).
5. Check PDF reading in this browser with the JavaScript tool:

```js
const { extractPdfText } = await import("/app/js/pdf-text.js");
const blob = await new Promise((resolve) => pdfMake.createPdf({ content: ["Stage développeur firmware chez Nexatek, latence ramenée de 12 ms à 3 ms."] }).getBlob(resolve));
await extractPdfText(new File([blob], "cv.pdf", { type: "application/pdf" }));
```

Expected: an object with `numPages: 1` and a `text` containing `Nexatek` and `12 ms`.
6. `read_console_messages` with `onlyErrors: true`. Expected: nothing.

- [ ] **Step 5: Commit**

```bash
git add app/js/pdf-text.js app/js/ui/onboarding-view.js app/js/app.js
git commit -m "feat: add the first-launch flow with PDF reading and follow-up questions"
```

---

### Task 20: "Mon parcours" view

**Files:**
- Create: `app/js/ui/profile-view.js`
- Modify: `app/js/app.js` (register the view, add `context.reset()`)

**Interfaces:**
- Consumes: `EXPERIENCE_KINDS`, `LINK_KINDS`, `assignIds` (Task 3); `parseProfileText`, `STORAGE_KEY` (Task 16); `fold` (Task 2); `h`, `mount`, `field` (Task 18); the app `context`.
- Produces:
  - `renderProfile(container, context)`, registered as `views.profile`
  - `context.reset()`: flushes the autosave, removes the stored profile, returns to the first launch

- [ ] **Step 1: Create `app/js/ui/profile-view.js`**

```js
import { h, mount, field } from "./dom.js";
import { EXPERIENCE_KINDS, LINK_KINDS, assignIds } from "../profile.js";
import { parseProfileText } from "../storage.js";
import { fold } from "../text.js";

const KIND_LABELS = { work: "Poste, stage ou alternance", project: "Projet", research: "Recherche", associative: "Associatif" };
const LINK_LABELS = { linkedin: "LinkedIn", github: "GitHub", website: "Site", other: "Autre" };

const IDENTITY_FIELDS = [
  { path: "identity.fullName", label: "Prénom et nom" },
  { path: "identity.email", label: "Email", type: "email" },
  { path: "identity.phone", label: "Téléphone" },
  { path: "identity.city", label: "Ville", hint: "Par exemple : Cergy, France" },
  { path: "availability.contract", label: "Contrat recherché", hint: "stage, alternance, CDI" }
];

const LISTS = [
  {
    listPath: "experiences",
    title: "Expériences et projets",
    hint: "Stages, jobs, projets d'école ou perso, hackathons, associatif. Mets tout : l'app choisira.",
    itemTitle: (item) => item.title,
    blank: () => ({ id: "", kind: "work", title: "", organization: "", location: "", period: "", team: { collective: false, size: null, role: "" }, domain: "", tech: [], context: "", achievements: [] }),
    fields: [
      { path: "title", label: "Intitulé" },
      { path: "kind", label: "Type", type: "select", options: EXPERIENCE_KINDS.map((kind) => ({ value: kind, label: KIND_LABELS[kind] })) },
      { path: "organization", label: "Entreprise ou cadre" },
      { path: "location", label: "Lieu" },
      { path: "period", label: "Dates", hint: "Par exemple : juin 2025 à août 2025" },
      { path: "domain", label: "Domaine" },
      { path: "tech", label: "Technologies", type: "csv", hint: "Séparées par des virgules" },
      { path: "team.collective", label: "Travail en équipe", type: "checkbox" },
      { path: "team.size", label: "Taille de l'équipe", type: "number" },
      { path: "team.role", label: "Ton rôle dans l'équipe" },
      { path: "context", label: "Contexte", type: "textarea", wide: true, hint: "Utilisateurs, enjeu, taille du projet." },
      { path: "achievements", label: "Réalisations", type: "lines", wide: true, hint: "Une par ligne : l'action, puis le résultat. Un chiffre rend tout plus crédible." }
    ]
  },
  {
    listPath: "education",
    title: "Formation",
    itemTitle: (item) => item.school,
    blank: () => ({ id: "", school: "", degree: "", period: "", details: "" }),
    fields: [
      { path: "school", label: "École" },
      { path: "degree", label: "Diplôme et spécialité" },
      { path: "period", label: "Années", hint: "Par exemple : 2024 à 2027" },
      { path: "details", label: "Précisions", type: "textarea", wide: true }
    ]
  },
  {
    listPath: "identity.links",
    title: "Liens",
    itemTitle: (item) => item.url,
    blank: () => ({ kind: "linkedin", url: "", label: "" }),
    fields: [
      { path: "kind", label: "Type", type: "select", options: LINK_KINDS.map((kind) => ({ value: kind, label: LINK_LABELS[kind] })) },
      { path: "url", label: "Adresse", type: "url" },
      { path: "label", label: "Texte affiché", hint: "Par exemple : linkedin.com/in/ton-nom" }
    ]
  },
  {
    listPath: "skills",
    title: "Compétences",
    itemTitle: (item) => item.category,
    blank: () => ({ category: "", items: [] }),
    fields: [
      { path: "category", label: "Catégorie", hint: "Par exemple : Langages" },
      { path: "items", label: "Compétences", type: "csv", wide: true, hint: "Séparées par des virgules. N'en mets que ce dont tu peux parler 5 minutes." }
    ]
  },
  {
    listPath: "languages",
    title: "Langues",
    itemTitle: (item) => item.name,
    blank: () => ({ name: "", level: "" }),
    fields: [
      { path: "name", label: "Langue" },
      { path: "level", label: "Niveau", hint: "Par exemple : C1, natif" }
    ]
  },
  {
    listPath: "awards",
    title: "Prix et distinctions",
    itemTitle: (item) => item.title,
    blank: () => ({ title: "", period: "", details: "" }),
    fields: [
      { path: "title", label: "Intitulé" },
      { path: "period", label: "Année" },
      { path: "details", label: "Contexte", hint: "Classement, nombre de participants" }
    ]
  },
  {
    listPath: "engagements",
    title: "Engagements",
    itemTitle: (item) => item.title,
    blank: () => ({ title: "", period: "", details: "" }),
    fields: [
      { path: "title", label: "Rôle" },
      { path: "period", label: "Année" },
      { path: "details", label: "Ce que tu y as fait" }
    ]
  }
];

function getPath(object, path) {
  return path.split(".").reduce((value, key) => value?.[key], object);
}

function setPath(object, path, value) {
  const keys = path.split(".");
  const copy = structuredClone(object);
  let cursor = copy;
  for (const key of keys.slice(0, -1)) {
    cursor[key] = { ...(cursor[key] ?? {}) };
    cursor = cursor[key];
  }
  cursor[keys[keys.length - 1]] = value;
  return copy;
}

function control({ id, type, value, options, onChange }) {
  if (type === "textarea") {
    return h("textarea", { id, value: value ?? "", onInput: (event) => onChange(event.target.value) });
  }
  if (type === "lines") {
    return h("textarea", {
      id,
      value: (value ?? []).join("\n"),
      onInput: (event) => onChange(event.target.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))
    });
  }
  if (type === "csv") {
    return h("input", {
      type: "text",
      id,
      value: (value ?? []).join(", "),
      onInput: (event) => onChange(event.target.value.split(",").map((item) => item.trim()).filter(Boolean))
    });
  }
  if (type === "select") {
    return h("select", { id, onChange: (event) => onChange(event.target.value) },
      options.map((option) => h("option", { value: option.value, selected: option.value === value, text: option.label })));
  }
  if (type === "checkbox") {
    return h("input", { type: "checkbox", id, checked: Boolean(value), onChange: (event) => onChange(event.target.checked) });
  }
  if (type === "number") {
    return h("input", {
      type: "number",
      id,
      min: "1",
      value: value ?? "",
      onInput: (event) => {
        const size = Number.parseInt(event.target.value, 10);
        onChange(Number.isInteger(size) && size > 0 ? size : null);
      }
    });
  }
  return h("input", { type: type === "email" || type === "url" ? type : "text", id, value: value ?? "", onInput: (event) => onChange(event.target.value) });
}

function renderField(spec, id, value, onChange) {
  const input = control({ id, type: spec.type ?? "text", value, options: spec.options, onChange });
  const node = spec.type === "checkbox"
    ? h("label", { class: "check" }, input, h("span", { text: spec.label }))
    : field(spec.label, input, spec.hint);
  if (spec.wide) node.style.gridColumn = "1 / -1";
  return node;
}

function listEditor(context, list) {
  const items = getPath(context.profile, list.listPath) ?? [];
  const idBase = list.listPath.replace(/\./g, "-");
  const write = (nextList, rerender) => {
    const next = setPath(context.profile, list.listPath, nextList);
    const profile = list.listPath === "experiences" || list.listPath === "education" ? assignIds(next) : next;
    if (rerender) context.commit(profile);
    else context.patch(profile);
  };
  const current = () => [...(getPath(context.profile, list.listPath) ?? [])];
  const update = (index, path, value) => {
    const nextList = current();
    nextList[index] = setPath(nextList[index], path, value);
    write(nextList, false);
  };
  const remove = (index) => write(current().filter((_, position) => position !== index), true);
  return h("section", { class: "card" },
    h("div", { class: "card-head" },
      h("h2", { text: list.title }),
      h("button", { type: "button", id: `${idBase}-add`, class: "button-quiet", text: "Ajouter", onClick: () => write([...current(), list.blank()], true) })
    ),
    list.hint ? h("p", { class: "muted", text: list.hint }) : null,
    items.length
      ? h("div", { class: "list" }, items.map((item, index) => h("div", { class: "list-item" },
        h("div", { class: "card-head" },
          h("h3", { text: list.itemTitle(item) || "Nouvelle entrée" }),
          h("button", { type: "button", id: `${idBase}-${index}-remove`, class: "button-danger", text: "Supprimer", onClick: () => remove(index) })
        ),
        h("div", { class: "grid-2" }, list.fields.map((spec) => renderField(
          spec,
          `${idBase}-${index}-${spec.path.replace(/\./g, "-")}`,
          getPath(item, spec.path),
          (value) => update(index, spec.path, value)
        )))
      )))
      : h("p", { class: "muted", text: "Rien pour l'instant." })
  );
}

function headerCard(context) {
  const status = h("div", { id: "profile-status" });
  const lastExport = context.profile.meta.lastExportAt
    ? `Dernier export : ${new Date(context.profile.meta.lastExportAt).toLocaleDateString("fr-FR")}`
    : "Jamais exporté";

  async function onImport(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const result = parseProfileText(await file.text());
    if (!result.ok) {
      mount(status, h("div", { class: "status status-error", role: "alert", text: result.errors.join(" ") }));
      return;
    }
    const replace = () => {
      context.commit(result.profile);
      context.notify("Profil importé.");
    };
    mount(status, h("div", { class: "status" },
      h("span", { text: "Remplacer ton profil actuel par celui du fichier ?" }),
      h("button", { type: "button", id: "import-confirm", class: "button", text: "Remplacer", onClick: replace }),
      h("button", { type: "button", id: "import-cancel", class: "button-quiet", text: "Annuler", onClick: () => mount(status) })
    ));
  }

  function onReset() {
    mount(status, h("div", { class: "status status-error" },
      h("span", { text: "Effacer tout ton profil de ce navigateur ? Exporte-le d'abord si tu veux le garder." }),
      h("button", { type: "button", id: "reset-confirm", class: "button-danger", text: "Tout effacer", onClick: () => context.reset() }),
      h("button", { type: "button", id: "reset-cancel", class: "button-quiet", text: "Annuler", onClick: () => mount(status) })
    ));
  }

  return h("section", { class: "card" },
    h("div", { class: "card-head" }, h("h1", { text: "Mon parcours" }), h("span", { class: "muted", text: lastExport })),
    h("p", { class: "lede", text: "Tout ce que tu as fait, en détail. L'app y pioche les expériences utiles pour chaque offre, et ne peut rien inventer en dehors." }),
    h("div", { class: "actions" },
      context.downloads ? h("button", { type: "button", id: "profile-export", class: "button", text: "Exporter mon profil", onClick: context.exportNow }) : null,
      h("button", { type: "button", id: "profile-reset", class: "button-quiet", text: "Effacer mon profil", onClick: onReset })
    ),
    field("Importer un profil (.json)", h("input", { type: "file", id: "profile-import-file", accept: "application/json,.json", onChange: onImport })),
    status
  );
}

function identityCard(context) {
  const set = (path, value) => context.patch(setPath(context.profile, path, value));
  const hint = h("span", { id: "availability-hint" });
  const refreshHint = () => {
    const wrong = /^disponible\b/.test(fold(context.profile.availability.display).trim());
    hint.className = wrong ? "field-hint warn" : "field-hint";
    hint.textContent = wrong
      ? "Écris « Je suis disponible dès... » : c'est une règle du kit."
      : "Par exemple : Je suis disponible dès septembre 2026 pour 12 mois";
  };
  refreshHint();
  const display = control({
    id: "availability-display",
    type: "text",
    value: context.profile.availability.display,
    onChange: (value) => {
      set("availability.display", value);
      refreshHint();
    }
  });
  return h("section", { class: "card" },
    h("h2", { text: "Identité et disponibilité" }),
    h("div", { class: "grid-2" }, IDENTITY_FIELDS.map((spec) => renderField(
      spec,
      spec.path.replace(/\./g, "-"),
      getPath(context.profile, spec.path),
      (value) => set(spec.path, value)
    ))),
    h("label", { class: "field" }, h("span", { class: "field-label", text: "Disponibilité, telle qu'elle apparaîtra sur le CV" }), display, hint)
  );
}

function bannedCard(context) {
  return h("section", { class: "card" },
    h("h2", { text: "Ce que tu ne veux jamais voir" }),
    h("p", { class: "muted", text: "Un terme par ligne. Tout CV ou lettre qui en contient un sera signalé et corrigé." }),
    renderField({ path: "banned", label: "Termes interdits", type: "lines" }, "banned", context.profile.banned, (value) => context.patch({ ...context.profile, banned: value }))
  );
}

export function renderProfile(container, context) {
  mount(container,
    headerCard(context),
    identityCard(context),
    LISTS.map((list) => listEditor(context, list)),
    bannedCard(context)
  );
}
```

- [ ] **Step 2: Register the view and add `context.reset()` in `app/js/app.js`**

Add after the `renderOnboarding` import:

```js
import { renderProfile } from "./ui/profile-view.js";
```

Replace `const views = { onboarding: renderOnboarding };` with:

```js
const views = { onboarding: renderOnboarding, profile: renderProfile };
```

Replace the storage import line with:

```js
import { storageAvailable, loadProfile, saveProfile, createAutosave, exportProfile, STORAGE_KEY } from "./storage.js";
```

Replace the end of the `context` object:

```js
  blockClaude(code) {
    state.blockedCode = code;
    render();
  }
};
```

with:

```js
  blockClaude(code) {
    state.blockedCode = code;
    render();
  },
  reset() {
    autosave.flush();
    try {
      storage?.removeItem(STORAGE_KEY);
    } catch {
      state.notice = "Le navigateur n'a pas pu effacer la sauvegarde.";
    }
    state.profile = null;
    state.applicationId = null;
    state.tab = "offer";
    render();
  }
};
```

- [ ] **Step 3: Check the view in the Browser pane**

With the profile created in Task 19 (or after running the first-launch flow again):
1. Click `#tab-profile`. Expected: "Mon parcours", then the cards Identité et disponibilité, Expériences et projets (4 entries), Formation, Liens, Compétences, Langues, Prix et distinctions, Engagements, Ce que tu ne veux jamais voir.
2. Type in `#identity-city`, then reload. Expected: the value is kept.
3. Click `#experiences-add`. Expected: a "Nouvelle entrée" card, and the JavaScript tool returns `"exp-5"` for `JSON.parse(localStorage.getItem("candidature-app/profile/v1")).experiences.at(-1).id`.
4. Type `Disponible dès septembre` in `#availability-display`. Expected: the hint turns red with the rule reminder. Restore `Je suis disponible dès septembre 2026 pour 12 mois`.
5. Click `#profile-export`. Expected: the mock downloads a JSON file, the notice "Profil exporté." appears and the export banner disappears.
6. Click `#profile-reset`, then `#reset-confirm`. Expected: "Construisons ton profil".
7. `read_console_messages` with `onlyErrors: true`. Expected: nothing.

- [ ] **Step 4: Commit**

```bash
git add app/js/ui/profile-view.js app/js/app.js
git commit -m "feat: add the profile editor with export, import and reset"
```

---

### Task 21: "Une offre" view with live preview

**Files:**
- Create: `app/js/ui/preview.js`
- Create: `app/js/ui/offer-view.js`
- Modify: `app/js/app.js` (register the view)

**Interfaces:**
- Consumes: everything from Tasks 8 to 14 (`selectionBounds`, `isSelectionValid`, `setField`, `layoutFrom`, `applyLayout`, `fitToOnePage`, `buildCvModel`, `buildLetterModel`, `frenchLongDate`, `cvToLatex`, `letterToLatex`, `cvDocDefinition`, `letterDocDefinition`, `renderPdf`, the pipeline functions and `STATUS_LABELS`), `cvFilename`, `letterFilename` (Task 2), `COLOR_SWATCHES`, `DOMAIN_LABELS` (Task 4), the UI helpers (Task 18) and the app `context`.
- Produces:
  - `renderCvPreview({model, draft, violations, onEdit, onRemoveSkill}): {node, update(violations)}` and `renderLetterPreview({model, draft, violations, onEdit}): {node, update(violations)}` in `ui/preview.js`. Editable elements carry `data-field` set to the draft path; `update` marks fields with `aria-invalid` and refreshes the warning list.
  - `renderOffer(container, context)`, registered as `views.offer`

- [ ] **Step 1: Create `app/js/ui/preview.js`**

```js
import { h, mount } from "./dom.js";

const EXCERPT_RULES = new Set(["R2", "R3", "R4", "R6", "R7", "R10"]);
const SEPARATOR = "   ·   ";

function fillWarnings(sheet, list, violations) {
  sheet.querySelectorAll("[data-field]").forEach((element) => element.removeAttribute("aria-invalid"));
  for (const item of violations) {
    if (item.level !== "error") continue;
    const element = sheet.querySelector(`[data-field="${CSS.escape(item.field)}"]`);
    if (element) element.setAttribute("aria-invalid", "true");
  }
  mount(list, violations.map((item) => h("li", {
    class: item.level === "error" ? null : "soft",
    text: EXCERPT_RULES.has(item.rule) && item.excerpt ? `${item.message} (« ${item.excerpt} »)` : item.message
  })));
}

function editable(tag, path, value, onEdit, props = {}) {
  return h(tag, {
    ...props,
    id: `edit-${path.replace(/\./g, "-")}`,
    "data-field": path,
    value: value ?? "",
    onInput: (event) => onEdit(path, event.target.value)
  });
}

function sheetTitle(text, color) {
  return h("div", { class: "sheet-title", style: `color: ${color}`, text });
}

export function renderCvPreview({ model, draft, violations, onEdit, onRemoveSkill }) {
  const list = h("ul", { class: "warnings", id: "cv-warnings" });
  const sheet = h("article", { class: "sheet", "aria-label": "Aperçu du CV" },
    h("div", { class: "sheet-name", text: model.fullName }),
    editable("input", "headline", draft.headline, onEdit, { type: "text", "aria-label": "Titre du CV" }),
    model.availability ? h("div", { class: "sheet-meta", text: model.availability }) : null,
    h("div", { class: "sheet-meta", text: [model.city, model.phone, model.email].filter(Boolean).join(SEPARATOR) }),
    editable("textarea", "hook", draft.hook, onEdit, { "aria-label": "Accroche" }),
    model.education.length ? [
      sheetTitle("Formation", model.color),
      model.education.map((item) => h("div", {},
        h("div", { class: "sheet-row" }, h("strong", { text: item.school }), h("em", { text: item.period })),
        h("div", { text: [item.degree, item.details].filter(Boolean).join(". ") })
      ))
    ] : null,
    sheetTitle("Compétences techniques", model.color),
    h("div", { class: "chips" }, model.skills.flatMap((group) => group.items.map((item) => h("span", { class: "chip" },
      `${group.category} : ${item}`,
      h("button", { type: "button", "aria-label": `Retirer ${item}`, text: "×", onClick: () => onRemoveSkill(group.category, item) })
    )))),
    sheetTitle("Expériences et projets", model.color),
    model.experiences.map((item) => h("div", { class: "field" },
      h("div", { class: "sheet-row" }, h("strong", { text: item.title }), h("em", { text: item.period })),
      h("div", { class: "sheet-row" }, h("em", { text: item.context }), h("em", { text: item.tech })),
      (draft.bullets[item.id] ?? []).map((bullet, index) => editable("textarea", `bullets.${item.id}.${index}`, bullet, onEdit, {
        rows: "2",
        "aria-label": `Puce ${index + 1} de ${item.title}`
      }))
    )),
    model.extras.length ? [
      sheetTitle("Distinctions et engagements", model.color),
      model.extras.map((item) => h("div", {
        text: [item.title, item.period ? `(${item.period})` : "", item.details ? `: ${item.details}` : ""].filter(Boolean).join(" ")
      }))
    ] : null
  );
  fillWarnings(sheet, list, violations);
  return { node: h("div", { class: "field" }, sheet, list), update: (next) => fillWarnings(sheet, list, next) };
}

export function renderLetterPreview({ model, draft, violations, onEdit }) {
  const list = h("ul", { class: "warnings", id: "letter-warnings" });
  const sheet = h("article", { class: "sheet", "aria-label": "Aperçu de la lettre" },
    h("div", { class: "sheet-row" }, h("strong", { text: model.fullName }), h("span", { text: model.dateLine })),
    h("div", { class: "sheet-meta", text: [model.company, "Service Recrutement"].filter(Boolean).join(", ") }),
    h("label", { class: "field" }, h("span", { class: "field-label", text: "Objet" }), editable("input", "subject", draft.subject, onEdit, { type: "text" })),
    h("p", { text: "Madame, Monsieur," }),
    draft.paragraphs.map((paragraph, index) => editable("textarea", `paragraphs.${index}`, paragraph, onEdit, {
      rows: "4",
      "aria-label": `Paragraphe ${index + 1}`
    })),
    h("p", { text: "Je reste à votre disposition pour un entretien afin d'échanger sur ma candidature." }),
    h("p", { text: "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées." }),
    h("strong", { text: model.fullName })
  );
  fillWarnings(sheet, list, violations);
  return { node: h("div", { class: "field" }, sheet, list), update: (next) => fillWarnings(sheet, list, next) };
}
```

- [ ] **Step 2: Create `app/js/ui/offer-view.js`**

```js
import { h, mount, field, copyText } from "./dom.js";
import { createCallRunner } from "./call-runner.js";
import { renderCvPreview, renderLetterPreview } from "./preview.js";
import {
  STATUS_LABELS, newApplication, upsertApplication, findApplication, setSelection, setStatus,
  runAnalysis, runCv, runLetter, recheckCv, recheckLetter
} from "../pipeline.js";
import { selectionBounds, isSelectionValid } from "../analysis.js";
import { setField } from "../fields.js";
import { buildCvModel, buildLetterModel, frenchLongDate } from "../cv-model.js";
import { cvDocDefinition, letterDocDefinition, renderPdf } from "../render-pdf.js";
import { cvToLatex, letterToLatex } from "../render-latex.js";
import { layoutFrom, applyLayout, fitToOnePage } from "../fit.js";
import { cvFilename, letterFilename } from "../filenames.js";
import { COLOR_SWATCHES, DOMAIN_LABELS } from "../rules.js";

const MIN_OFFER_CHARS = 80;

export function renderOffer(container, context) {
  const current = () => (context.applicationId ? findApplication(context.profile, context.applicationId) : null);
  const save = (application, rerender = true) => {
    const profile = upsertApplication(context.profile, application);
    if (rerender) context.commit(profile);
    else context.patch(profile);
  };
  const announce = (notices) => {
    if (notices.length) context.notify(notices.join(" "));
  };
  const channel = (id) => {
    const element = h("div", { id });
    return {
      element,
      run: createCallRunner(element, { onPermanentError: context.blockClaude }),
      say: (text, kind = "") => mount(element, h("div", { class: `status ${kind}`.trim(), role: kind ? "alert" : "status", text }))
    };
  };
  const nameParts = (application) => ({ fullName: context.profile.identity.fullName, role: application.role, company: application.company });
  const letterModel = (application) => buildLetterModel({ profile: context.profile, application, dateText: frenchLongDate(new Date()) });

  async function analyse(application, output) {
    save(application, false);
    const outcome = await output.run("Analyse de l'offre", (signal) => runAnalysis({
      application,
      profile: context.profile,
      call: context.caller({ signal })
    }), { retry: () => analyse(application, output) });
    if (!outcome.ok) return;
    save(outcome.result.application, false);
    context.openApplication(application.id);
    announce(outcome.result.notices);
  }

  function renderNew() {
    const output = channel("offer-status");
    let draft = null;
    const offer = h("textarea", { id: "offer-text", class: "tall", placeholder: "Colle ici l'annonce complète : missions, profil recherché, entreprise." });
    const button = h("button", { type: "button", id: "offer-analyse", class: "button", text: "Analyser l'offre" });
    button.addEventListener("click", async () => {
      const text = offer.value.trim();
      if (text.length < MIN_OFFER_CHARS) {
        output.say("Colle l'annonce complète, pas seulement le titre du poste.", "status-error");
        return;
      }
      draft = { ...(draft ?? newApplication(text)), offerText: text };
      button.disabled = true;
      await analyse(draft, output);
      button.disabled = false;
    });
    mount(container, h("section", { class: "card" },
      h("p", { class: "eyebrow", text: "Nouvelle candidature" }),
      h("h1", { text: "Colle une offre" }),
      h("p", { class: "lede", text: "L'annonce entière, pas seulement le titre : ses mots-clés servent à choisir tes expériences." }),
      field("Texte de l'offre", offer),
      h("div", { class: "actions" }, button),
      output.element
    ));
  }

  function renderPending(application) {
    const output = channel("offer-status");
    const retry = h("button", { type: "button", id: "offer-retry", class: "button", text: "Relancer l'analyse" });
    retry.addEventListener("click", async () => {
      retry.disabled = true;
      await analyse(application, output);
      retry.disabled = false;
    });
    const excerpt = application.offerText.length > 280 ? `${application.offerText.slice(0, 280)}...` : application.offerText;
    mount(container, h("section", { class: "card" },
      h("h1", { text: "Analyse à relancer" }),
      h("p", { class: "lede", text: "L'analyse de cette offre n'a pas abouti. Ton texte est gardé : relance-la quand tu veux." }),
      h("p", { class: "muted", text: excerpt }),
      h("div", { class: "actions" }, retry, h("button", { type: "button", id: "offer-back", class: "button-quiet", text: "Nouvelle offre", onClick: context.closeApplication })),
      output.element
    ));
  }

  function summaryCard(application) {
    const analysis = application.analysis;
    return h("section", { class: "card" },
      h("div", { class: "card-head" },
        h("h1", { text: [analysis.role || "Poste", analysis.company].filter(Boolean).join(", ") }),
        h("button", { type: "button", id: "offer-new", class: "button-quiet", text: "Nouvelle offre", onClick: context.closeApplication })
      ),
      h("p", { class: "muted", text: `Domaine détecté : ${DOMAIN_LABELS[analysis.domain]}. Statut : ${STATUS_LABELS[application.status]}.` }),
      analysis.keywords.length ? h("div", { class: "chips" }, analysis.keywords.map((keyword) => h("span", { class: "chip", text: keyword }))) : null
    );
  }

  function renderSelection(application) {
    const output = channel("selection-status");
    const profile = context.profile;
    const bounds = selectionBounds(profile);
    const reasons = new Map(application.analysis.selection.map((item) => [item.id, item]));
    let selection = [...application.selection];
    const counter = h("p", { id: "selection-count" });
    const confirm = h("button", { type: "button", id: "selection-confirm", class: "button", text: "Rédiger le CV" });
    const refresh = () => {
      const valid = isSelectionValid(selection, profile);
      const count = selection.length > 1 ? `${selection.length} expériences choisies` : `${selection.length} expérience choisie`;
      confirm.disabled = !valid;
      counter.className = valid ? "field-hint" : "field-hint warn";
      counter.textContent = `${count}, il en faut entre ${bounds.min} et ${bounds.max}. Celles que tu ajoutes passent en dernier.`;
    };
    const toggle = (id, checked) => {
      selection = checked ? [...selection.filter((item) => item !== id), id] : selection.filter((item) => item !== id);
      save(setSelection(current(), selection), false);
      refresh();
    };
    const ordered = [
      ...selection.map((id) => profile.experiences.find((item) => item.id === id)).filter(Boolean),
      ...profile.experiences.filter((item) => !selection.includes(item.id))
    ];
    const rows = ordered.map((experience) => {
      const reason = reasons.get(experience.id);
      return h("div", { class: "list-item" }, h("label", { class: "check" },
        h("input", {
          type: "checkbox",
          id: `select-${experience.id}`,
          checked: selection.includes(experience.id),
          onChange: (event) => toggle(experience.id, event.target.checked)
        }),
        h("span", { class: "field" },
          h("strong", { text: experience.title }),
          h("span", { class: "muted", text: [experience.organization, experience.period].filter(Boolean).join(", ") }),
          reason?.reason ? h("span", { text: reason.reason }) : null,
          reason?.keywords.length ? h("span", { class: "chips" }, reason.keywords.map((keyword) => h("span", { class: "chip", text: keyword }))) : null
        )
      ));
    });
    confirm.addEventListener("click", async () => {
      confirm.disabled = true;
      const chosen = setSelection(current(), selection);
      save(chosen, false);
      const outcome = await output.run("Rédaction du CV", (signal) => runCv({
        application: chosen,
        profile: context.profile,
        call: context.caller({ signal }),
        corpus: context.corpus
      }), { retry: () => confirm.click() });
      confirm.disabled = false;
      if (!outcome.ok) return;
      save(outcome.result.application);
      announce(outcome.result.notices);
    });
    refresh();
    mount(container,
      summaryCard(application),
      h("section", { class: "card" },
        h("h2", { text: "Les expériences à mettre en avant" }),
        h("p", { class: "muted", text: "Claude propose, tu décides : tu connais ton parcours mieux que lui." }),
        h("div", { class: "list" }, rows),
        counter,
        h("div", { class: "actions" }, confirm),
        output.element
      )
    );
  }

  async function copyLatex(output, text, label) {
    if (await copyText(text)) {
      output.say(`${label} copié.`);
      return;
    }
    mount(output.element, h("div", { class: "field" },
      h("p", { class: "field-hint", text: "Copie automatique impossible : sélectionne le code ci-dessous et copie-le." }),
      h("textarea", { id: "latex-fallback", class: "tall", readonly: true, value: text })
    ));
  }

  function cvCard(application) {
    const output = channel("cv-status");
    const profile = context.profile;
    const preview = renderCvPreview({
      model: buildCvModel({ profile, application }),
      draft: application.cvDraft,
      violations: application.violations,
      onEdit: (path, value) => {
        const latest = current();
        const next = recheckCv({ ...latest, cvDraft: setField(latest.cvDraft, path, value) }, context.profile);
        save(next, false);
        preview.update(next.violations);
      },
      onRemoveSkill: (category, item) => {
        const latest = current();
        const base = latest.cvDraft.skills.length ? latest.cvDraft.skills : context.profile.skills;
        const skills = base
          .map((group) => (group.category === category ? { ...group, items: group.items.filter((value) => value !== item) } : group))
          .filter((group) => group.items.length);
        save({ ...latest, cvDraft: { ...latest.cvDraft, skills } });
      }
    });
    const colors = [...new Set([application.analysis.color, ...COLOR_SWATCHES].filter(Boolean))];
    const swatches = h("div", { class: "actions", role: "group", "aria-label": "Couleur du CV" }, colors.map((color) => h("button", {
      type: "button",
      class: "swatch",
      id: `color-${color.slice(1)}`,
      style: `background: ${color}`,
      "aria-label": `Couleur ${color}`,
      "aria-pressed": String(application.color === color),
      onClick: () => save({ ...current(), color })
    })));

    async function downloadCv() {
      try {
        const latest = current();
        const fit = await fitToOnePage({
          layout: layoutFrom(latest, context.profile.awards.length + context.profile.engagements.length),
          render: (layout) => renderPdf(cvDocDefinition(buildCvModel({ profile: context.profile, application: applyLayout(latest, layout) })))
        });
        const fitted = recheckCv(applyLayout(latest, fit.layout), context.profile);
        const trimmed = JSON.stringify(fit.layout) !== JSON.stringify(layoutFrom(latest, context.profile.awards.length + context.profile.engagements.length));
        await context.downloads.save({ filename: cvFilename(nameParts(fitted)), data: fit.blob });
        const message = fit.fits
          ? (trimmed ? "CV raccourci pour tenir sur une page, puis téléchargé." : "CV téléchargé.")
          : "Le CV fait deux pages : raccourcis une puce à la main.";
        if (trimmed) {
          save(fitted);
          context.notify(message);
        } else {
          save(fitted, false);
          output.say(message, fit.fits ? "" : "status-error");
        }
      } catch (error) {
        const declined = error?.code === "declined";
        output.say(declined ? "Téléchargement annulé." : "La génération du PDF a échoué.", declined ? "" : "status-error");
      }
    }

    async function regenerate() {
      const outcome = await output.run("Nouvelle rédaction du CV", (signal) => runCv({
        application: current(),
        profile: context.profile,
        call: context.caller({ signal, fresh: true }),
        corpus: context.corpus
      }), { retry: regenerate });
      if (!outcome.ok) return;
      save(outcome.result.application);
      announce(outcome.result.notices);
    }

    function markSent() {
      context.remindExport();
      save(setStatus(current(), "sent"));
      context.notify("Candidature marquée comme envoyée. Pense à exporter ton profil.");
    }

    return h("section", { class: "card" },
      h("h2", { text: "Ton CV" }),
      preview.node,
      h("div", { class: "field" }, h("span", { class: "field-label", text: "Couleur" }), swatches),
      h("div", { class: "actions" },
        context.downloads
          ? h("button", { type: "button", id: "cv-download", class: "button", text: "Télécharger le CV (PDF)", onClick: downloadCv })
          : h("p", { class: "muted", text: "Le téléchargement n'est pas disponible dans cette vue." }),
        h("button", {
          type: "button",
          id: "cv-latex",
          class: "button-quiet",
          text: "Copier le code LaTeX",
          onClick: () => copyLatex(output, cvToLatex(buildCvModel({ profile: context.profile, application: current() })), "Code LaTeX du CV")
        }),
        h("button", { type: "button", id: "cv-regenerate", class: "button-quiet", text: "Régénérer le CV", onClick: regenerate }),
        h("button", { type: "button", id: "cv-reselect", class: "button-quiet", text: "Changer d'expériences", onClick: () => save(setSelection(current(), current().selection)) }),
        application.status === "sent" ? null : h("button", { type: "button", id: "cv-sent", class: "button-quiet", text: "Marquer comme envoyée", onClick: markSent })
      ),
      output.element
    );
  }

  function letterCard(application) {
    const output = channel("letter-status");
    const motivation = h("textarea", {
      id: "motivation",
      value: application.motivation,
      placeholder: "Par exemple : leur robot logistique m'a marqué au salon de l'an dernier."
    });
    const write = h("button", { type: "button", id: "letter-write", class: "button", text: application.letterDraft ? "Réécrire la lettre" : "Rédiger la lettre" });
    write.addEventListener("click", async () => {
      write.disabled = true;
      const outcome = await output.run("Rédaction de la lettre", (signal) => runLetter({
        application: current(),
        profile: context.profile,
        call: context.caller({ signal, fresh: Boolean(current().letterDraft) }),
        corpus: context.corpus,
        motivation: motivation.value
      }), { retry: () => write.click() });
      write.disabled = false;
      if (!outcome.ok) return;
      save(outcome.result.application);
      announce(outcome.result.notices);
    });

    async function downloadLetter() {
      try {
        const latest = current();
        const { blob } = await renderPdf(letterDocDefinition(letterModel(latest)));
        await context.downloads.save({ filename: letterFilename(nameParts(latest)), data: blob });
        output.say("Lettre téléchargée.");
      } catch (error) {
        const declined = error?.code === "declined";
        output.say(declined ? "Téléchargement annulé." : "La génération du PDF a échoué.", declined ? "" : "status-error");
      }
    }

    const parts = [
      h("h2", { text: "Lettre de motivation" }),
      field("Qu'est-ce qui t'attire chez eux ?", motivation, "Une ou deux phrases sincères. La lettre part de là, pas de ce que Claude croit savoir de l'entreprise."),
      h("div", { class: "actions" }, write)
    ];
    if (application.letterDraft) {
      const preview = renderLetterPreview({
        model: letterModel(application),
        draft: application.letterDraft,
        violations: application.letterViolations,
        onEdit: (path, value) => {
          const latest = current();
          const next = recheckLetter({ ...latest, letterDraft: setField(latest.letterDraft, path, value) }, context.profile);
          save(next, false);
          preview.update(next.letterViolations);
        }
      });
      parts.push(preview.node, h("div", { class: "actions" },
        context.downloads ? h("button", { type: "button", id: "letter-download", class: "button", text: "Télécharger la lettre (PDF)", onClick: downloadLetter }) : null,
        h("button", {
          type: "button",
          id: "letter-latex",
          class: "button-quiet",
          text: "Copier le code LaTeX de la lettre",
          onClick: () => copyLatex(output, letterToLatex(letterModel(current())), "Code LaTeX de la lettre")
        })
      ));
    }
    parts.push(output.element);
    return h("section", { class: "card" }, parts);
  }

  const application = current();
  if (!application) renderNew();
  else if (application.step === "analysis" || !application.analysis) renderPending(application);
  else if (application.step === "selection" || !application.cvDraft) renderSelection(application);
  else mount(container, summaryCard(application), cvCard(application), letterCard(application));
}
```

- [ ] **Step 3: Register the view in `app/js/app.js`**

Add after the `renderProfile` import:

```js
import { renderOffer } from "./ui/offer-view.js";
```

Replace `const views = { onboarding: renderOnboarding, profile: renderProfile };` with:

```js
const views = { onboarding: renderOnboarding, profile: renderProfile, offer: renderOffer };
```

- [ ] **Step 4: Run the unit suite**

Run: `npm test`
Expected: PASS (the dash guard also scans the two new files).

- [ ] **Step 5: Check the whole flow in the Browser pane**

With the `atelier` server running and a profile created through the first launch (Task 19):
1. Click `#tab-offer`, type at least 80 characters in `#offer-text`, click `#offer-analyse`. Expected: "Analyse de l'offre : réflexion en cours", then "Alternant développement embarqué, Nexatek Robotics" with three experiences checked and "Serveuse" unchecked.
2. Uncheck `#select-exp-3`. Expected: the counter turns red and `#selection-confirm` is disabled. Check it again: enabled.
3. Click `#selection-confirm`. Expected: "Rédaction du CV : réflexion en cours", then the preview, and the notice "Une première version enfreignait des règles : elle a été corrigée automatiquement." (the mock's first draft contains "passionné").
4. Type ` passionné` at the end of `#edit-hook`. Expected: the hook gets a red border and the list shows "Mot interdit : « passionné »." Remove the word: the warning disappears.
5. Click `#color-12604A`. Expected: the section titles of the preview turn green.
6. Click `#cv-download`. Expected: the mock downloads `cv_camille_martin_alternant_developpement_embarque_nexatek_robotics.pdf` and a success message appears.
7. Click `#cv-latex`. Expected: "Code LaTeX du CV copié." or the fallback textarea with code starting with `\documentclass`.
8. Type a sentence in `#motivation`, click `#letter-write`. Expected: a letter preview with four paragraphs and no red warning; `#letter-download` downloads `lm_camille_martin_...pdf`.
9. Click `#cv-sent`. Expected: the notice about exporting, and the export banner.
10. `read_console_messages` with `onlyErrors: true`. Expected: nothing.

- [ ] **Step 6: Commit**

```bash
git add app/js/ui/preview.js app/js/ui/offer-view.js app/js/app.js
git commit -m "feat: add the offer flow with selection, live preview, PDF and letter"
```

---

### Task 22: "Mes candidatures" view

**Files:**
- Create: `app/js/ui/applications-view.js`
- Modify: `app/js/app.js` (register the view)
- Modify: `app/styles.css` (links styled as buttons)

**Interfaces:**
- Consumes: `STATUS_LABELS`, `setStatus`, `upsertApplication`, `findApplication` (Task 14); `newPersonalLesson`, `lessonToText`, `linesToList` (Task 6); UI helpers (Task 18); the app `context` (`corpusMeta.formUrl` decides whether the share link is active).
- Produces: `renderApplications(container, context)`, registered as `views.applications`

- [ ] **Step 1: Create `app/js/ui/applications-view.js`**

```js
import { h, mount, field, copyText } from "./dom.js";
import { STATUS_LABELS, setStatus, upsertApplication, findApplication } from "../pipeline.js";
import { newPersonalLesson, lessonToText, linesToList } from "../lessons.js";

function shareBlock(lesson, context, suffix) {
  const formUrl = context.corpusMeta.formUrl;
  const feedback = h("span", { class: "field-hint", id: `share-feedback-${suffix}` });
  const copy = async () => {
    feedback.textContent = (await copyText(lessonToText(lesson))) ? "Leçon copiée." : "Copie impossible : recopie-la à la main.";
  };
  return h("div", { class: "card" },
    h("h3", { text: "Leçon enregistrée. La partager avec la promo ?" }),
    h("p", { class: "muted", text: "Le formulaire est anonyme : aucun nom, aucun email. Les leçons partagées sont publiées pour toute la promo." }),
    h("div", { class: "actions" },
      h("button", { type: "button", id: `share-copy-${suffix}`, class: "button-quiet", text: "Copier la leçon", onClick: copy }),
      formUrl
        ? h("a", { href: formUrl, target: "_blank", rel: "noopener", class: "button", id: `share-open-${suffix}`, text: "Ouvrir le formulaire" })
        : [
          h("button", { type: "button", id: `share-open-${suffix}`, class: "button", disabled: true, text: "Ouvrir le formulaire" }),
          h("span", { class: "muted", text: "Le formulaire de partage n'est pas encore ouvert." })
        ]
    ),
    feedback
  );
}

function row(application, context) {
  const panel = h("div", { id: `panel-${application.id}` });
  const latest = () => findApplication(context.profile, application.id);
  const date = new Date(application.sentAt || application.createdAt).toLocaleDateString("fr-FR");

  function showLessonForm() {
    const missing = h("textarea", { id: `missing-${application.id}`, placeholder: "Une idée par ligne" });
    const superfluous = h("textarea", { id: `superfluous-${application.id}`, placeholder: "Une idée par ligne" });
    const rule = h("input", { type: "text", id: `rule-${application.id}`, placeholder: "Par exemple : citer ROS dès qu'une offre parle de robotique" });
    const feedback = h("div");
    const saveLesson = () => {
      const profile = context.profile;
      const lesson = newPersonalLesson({
        application: latest(),
        missing: linesToList(missing.value),
        superfluous: linesToList(superfluous.value),
        rule: rule.value,
        date: new Date().toISOString().slice(0, 7),
        existingIds: profile.lessons.map((item) => item.id)
      });
      if (!lesson.rule && !lesson.missing.length && !lesson.superfluous.length) {
        mount(feedback, h("p", { class: "field-hint warn", text: "Écris au moins une chose, sinon il n'y a rien à retenir." }));
        return;
      }
      context.patch({ ...profile, lessons: [lesson, ...profile.lessons] });
      mount(panel, shareBlock(lesson, context, application.id));
    };
    mount(panel, h("div", { class: "card" },
      h("h3", { text: "Ce refus peut servir" }),
      field("Qu'est-ce qui a manqué ?", missing, "Un mot-clé de l'offre absent, une compétence pas mise en avant..."),
      field("Qu'est-ce que tu avais mis à tort ?", superfluous),
      field("La règle à retenir", rule),
      feedback,
      h("div", { class: "actions" },
        h("button", { type: "button", id: `lesson-save-${application.id}`, class: "button", text: "Enregistrer la leçon", onClick: saveLesson }),
        h("button", { type: "button", id: `lesson-skip-${application.id}`, class: "button-quiet", text: "Plus tard", onClick: () => mount(panel) })
      )
    ));
  }

  function changeStatus(status) {
    context.patch(upsertApplication(context.profile, setStatus(latest(), status)));
    if (status === "rejected") showLessonForm();
    else mount(panel);
  }

  function confirmDelete() {
    const remove = () => {
      if (context.applicationId === application.id) context.closeApplication();
      context.commit({ ...context.profile, applications: context.profile.applications.filter((item) => item.id !== application.id) });
    };
    mount(panel, h("div", { class: "status status-error" },
      h("span", { text: "Supprimer cette candidature et ses documents ? Tes leçons sont gardées." }),
      h("button", { type: "button", id: `delete-confirm-${application.id}`, class: "button-danger", text: "Supprimer", onClick: remove }),
      h("button", { type: "button", id: `delete-cancel-${application.id}`, class: "button-quiet", text: "Annuler", onClick: () => mount(panel) })
    ));
  }

  const statusSelect = h("select", {
    id: `status-${application.id}`,
    "aria-label": `Statut de la candidature ${application.company || ""}`.trim(),
    onChange: (event) => changeStatus(event.target.value)
  }, Object.entries(STATUS_LABELS).map(([value, label]) => h("option", { value, selected: value === application.status, text: label })));

  return h("div", { class: "list-item" },
    h("div", { class: "card-head" },
      h("div", { class: "field" },
        h("strong", { text: [application.role || "Poste", application.company].filter(Boolean).join(", ") }),
        h("span", { class: "muted", text: `${application.sentAt ? "Envoyée le" : "Créée le"} ${date}` })
      ),
      h("div", { class: "actions" },
        statusSelect,
        h("button", { type: "button", id: `open-${application.id}`, class: "button-quiet", text: "Ouvrir", onClick: () => context.openApplication(application.id) }),
        h("button", { type: "button", id: `delete-${application.id}`, class: "button-danger", text: "Supprimer", onClick: confirmDelete })
      )
    ),
    panel
  );
}

export function renderApplications(container, context) {
  const applications = [...context.profile.applications].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (!applications.length) {
    mount(container, h("section", { class: "card" },
      h("h1", { text: "Mes candidatures" }),
      h("p", { class: "lede", text: "Aucune candidature pour l'instant. Colle une offre pour commencer." }),
      h("div", { class: "actions" }, h("button", { type: "button", id: "applications-start", class: "button", text: "Coller une offre", onClick: () => context.go("offer") }))
    ));
    return;
  }
  mount(container, h("section", { class: "card" },
    h("h1", { text: "Mes candidatures" }),
    h("p", { class: "lede", text: "Après un refus, note ce qui a manqué : tes candidatures suivantes en tiendront compte." }),
    h("div", { class: "list" }, applications.map((application) => row(application, context)))
  ));
}
```

- [ ] **Step 2: Style links that look like buttons**

Append to `app/styles.css`:

```css
a.button { display: inline-block; text-decoration: none; }
```

- [ ] **Step 3: Register the view in `app/js/app.js`**

Add after the `renderOffer` import:

```js
import { renderApplications } from "./ui/applications-view.js";
```

Replace `const views = { onboarding: renderOnboarding, profile: renderProfile, offer: renderOffer };` with:

```js
const views = { onboarding: renderOnboarding, profile: renderProfile, offer: renderOffer, applications: renderApplications };
```

- [ ] **Step 4: Check the view in the Browser pane**

After the Task 21 flow (one application marked as sent):
1. Click `#tab-applications`. Expected: one row "Alternant développement embarqué, Nexatek Robotics", "Envoyée le" followed by today's date.
2. Select "Refus" in the status list. Expected: the "Ce refus peut servir" form.
3. Click "Enregistrer la leçon" with everything empty. Expected: "Écris au moins une chose, sinon il n'y a rien à retenir."
4. Type `ROS absent du CV` in the first field and `Citer ROS dès qu'une offre parle de robotique` as the rule, save. Expected: the share block, with the form button disabled and the note "Le formulaire de partage n'est pas encore ouvert." The JavaScript tool returns `"personnel"` and `"embedded"` for `const p = JSON.parse(localStorage.getItem("candidature-app/profile/v1")); [p.lessons[0].source, p.lessons[0].domain]`.
5. Click "Ouvrir" on the row. Expected: the "Une offre" tab with that application's CV preview.
6. Back in "Mes candidatures", click "Supprimer", then confirm. Expected: "Aucune candidature pour l'instant."
7. `read_console_messages` with `onlyErrors: true`. Expected: nothing.

- [ ] **Step 5: Commit**

```bash
git add app/js/ui/applications-view.js app/js/app.js app/styles.css
git commit -m "feat: track applications and turn rejections into lessons"
```

---

### Task 23: "Leçons de la promo" view

**Files:**
- Create: `app/js/ui/lessons-view.js`
- Modify: `app/js/app.js` (register the view)

**Interfaces:**
- Consumes: `DOMAINS`, `DOMAIN_LABELS` (Task 4); `lessonToText` (Task 6); UI helpers (Task 18); `context.corpus`, `context.corpusMeta`, `context.profile`.
- Produces: `renderLessons(container, context)`, registered as `views.lessons`

- [ ] **Step 1: Create `app/js/ui/lessons-view.js`**

```js
import { h, mount, copyText } from "./dom.js";
import { DOMAINS, DOMAIN_LABELS } from "../rules.js";
import { lessonToText } from "../lessons.js";

function lessonItem(lesson, extra = null) {
  return h("div", { class: "list-item" },
    h("strong", { text: lesson.rule || "Leçon sans règle formulée" }),
    h("span", { class: "muted", text: `${lesson.company}, ${lesson.role} (${lesson.date})` }),
    lesson.missing.length ? h("span", { text: `Ce qui manquait : ${lesson.missing.join(" ; ")}` }) : null,
    lesson.superfluous.length ? h("span", { text: `Ce qui était en trop : ${lesson.superfluous.join(" ; ")}` }) : null,
    extra
  );
}

function contribute(formUrl) {
  return formUrl
    ? h("a", { href: formUrl, target: "_blank", rel: "noopener", class: "button", id: "lessons-contribute", text: "Partager un refus" })
    : [
      h("button", { type: "button", id: "lessons-contribute", class: "button", disabled: true, text: "Partager un refus" }),
      h("span", { class: "muted", text: "Le formulaire de partage ouvrira bientôt." })
    ];
}

export function renderLessons(container, context) {
  const list = h("div", { class: "list", id: "lessons-list" });
  const filter = h("select", { id: "lessons-filter", "aria-label": "Filtrer par domaine" },
    h("option", { value: "all", text: "Tous les domaines" }),
    DOMAINS.map((domain) => h("option", { value: domain, text: DOMAIN_LABELS[domain] })));

  function draw() {
    const groups = DOMAINS
      .filter((domain) => filter.value === "all" || domain === filter.value)
      .map((domain) => ({ domain, lessons: context.corpus.filter((lesson) => lesson.domain === domain) }))
      .filter((group) => group.lessons.length);
    mount(list, groups.length
      ? groups.map((group) => [h("h3", { text: DOMAIN_LABELS[group.domain] }), group.lessons.map((lesson) => lessonItem(lesson))])
      : h("p", { class: "muted", text: "Aucune leçon dans ce domaine pour l'instant." }));
  }

  filter.addEventListener("change", draw);
  draw();

  const personal = context.profile?.lessons ?? [];
  const personalItems = personal.map((lesson) => {
    const feedback = h("span", { class: "field-hint" });
    const copy = async () => {
      feedback.textContent = (await copyText(lessonToText(lesson))) ? "Copiée." : "Copie impossible.";
    };
    return lessonItem(lesson, h("div", { class: "actions" },
      h("button", { type: "button", id: `copy-${lesson.id}`, class: "button-quiet", text: "Copier", onClick: copy }),
      feedback
    ));
  });
  const updated = new Date(context.corpusMeta.lastCuration).toLocaleDateString("fr-FR");

  mount(container,
    h("section", { class: "card" },
      h("div", { class: "card-head" },
        h("h1", { text: "Leçons de la promo" }),
        h("span", { class: "muted", text: `${context.corpus.length} leçons, mises à jour le ${updated}` })
      ),
      h("p", { class: "lede", text: "Chaque refus vécu par quelqu'un de la promo devient une règle pour tous. Ces leçons sont déjà prises en compte dans tes CV et tes lettres." }),
      h("div", { class: "actions" }, contribute(context.corpusMeta.formUrl), filter),
      list
    ),
    h("section", { class: "card" },
      h("h2", { text: "Mes leçons" }),
      personalItems.length
        ? h("div", { class: "list" }, personalItems)
        : h("p", { class: "muted", text: "Tes propres leçons apparaîtront ici après un refus noté dans « Mes candidatures »." })
    )
  );
}
```

- [ ] **Step 2: Register the view in `app/js/app.js`**

Add after the `renderApplications` import:

```js
import { renderLessons } from "./ui/lessons-view.js";
```

Replace `const views = { onboarding: renderOnboarding, profile: renderProfile, offer: renderOffer, applications: renderApplications };` with:

```js
const views = { onboarding: renderOnboarding, profile: renderProfile, offer: renderOffer, applications: renderApplications, lessons: renderLessons };
```

- [ ] **Step 3: Check the view in the Browser pane**

1. Click `#tab-lessons`. Expected: "Leçons de la promo", "3 leçons, mises à jour le 29/09/2026", the disabled "Partager un refus" button with its note, then the groups "Embarqué et systèmes" and "Toutes candidatures".
2. Select "Embarqué et systèmes" in `#lessons-filter`. Expected: only the perception lesson. Select "Web et full stack". Expected: "Aucune leçon dans ce domaine pour l'instant."
3. If the Task 22 check left a personal lesson, it appears under "Mes leçons" with a "Copier" button; otherwise the empty-state sentence appears.
4. No tab now shows "Cet écran arrive bientôt.".
5. `read_console_messages` with `onlyErrors: true`. Expected: nothing.

- [ ] **Step 4: Commit**

```bash
git add app/js/ui/lessons-view.js app/js/app.js
git commit -m "feat: show the shared rejection corpus and personal lessons"
```

---

### Task 24: Publish, accept, document

**Files:**
- Modify: `README.md`
- Create: `docs/superpowers/acceptance/atelier-v1.md`
- Later, when the form exists: `corpus/meta.json`, `app/js/corpus-data.js`, `corpus/LESSONS.md`

**Interfaces:**
- Consumes: the whole app; the artifact URL recorded in `README.md` by Task 1.
- Produces: the published app, an acceptance record, user and maintainer documentation.

- [ ] **Step 1: Run every check**

Run: `npm run corpus`, then `npm test`
Expected: `corpus: 3 lessons` (or the current count) and every test passing, including the repository dash guard.

- [ ] **Step 2: Publish the app to the artifact created in Task 1**

If this session did not publish that artifact, first call the Artifact tool with `action: "list"`, `scope: "files"` and the README URL, so every published path is known. Then publish:

```json
{
  "url": "<the URL from README.md>",
  "file_path": "app/index.html",
  "label": "Version 1",
  "files": {
    "styles.css": "app/styles.css",
    "js/app.js": "app/js/app.js",
    "js/analysis.js": "app/js/analysis.js",
    "js/checker.js": "app/js/checker.js",
    "js/claude.js": "app/js/claude.js",
    "js/corpus-data.js": "app/js/corpus-data.js",
    "js/cv-model.js": "app/js/cv-model.js",
    "js/fields.js": "app/js/fields.js",
    "js/filenames.js": "app/js/filenames.js",
    "js/fit.js": "app/js/fit.js",
    "js/lessons.js": "app/js/lessons.js",
    "js/numbers.js": "app/js/numbers.js",
    "js/onboarding.js": "app/js/onboarding.js",
    "js/pdf-text.js": "app/js/pdf-text.js",
    "js/pipeline.js": "app/js/pipeline.js",
    "js/profile.js": "app/js/profile.js",
    "js/prompts.js": "app/js/prompts.js",
    "js/render-latex.js": "app/js/render-latex.js",
    "js/render-pdf.js": "app/js/render-pdf.js",
    "js/rules.js": "app/js/rules.js",
    "js/sanitize.js": "app/js/sanitize.js",
    "js/storage.js": "app/js/storage.js",
    "js/text.js": "app/js/text.js",
    "js/ui/applications-view.js": "app/js/ui/applications-view.js",
    "js/ui/banners.js": "app/js/ui/banners.js",
    "js/ui/call-runner.js": "app/js/ui/call-runner.js",
    "js/ui/dom.js": "app/js/ui/dom.js",
    "js/ui/gate.js": "app/js/ui/gate.js",
    "js/ui/lessons-view.js": "app/js/ui/lessons-view.js",
    "js/ui/offer-view.js": "app/js/ui/offer-view.js",
    "js/ui/onboarding-view.js": "app/js/ui/onboarding-view.js",
    "js/ui/preview.js": "app/js/ui/preview.js",
    "js/ui/profile-view.js": "app/js/ui/profile-view.js",
    "js/smoke.js": null
  }
}
```

`capabilities` is omitted on purpose: the declaration of Task 1 (`sample`, `downloads`) is carried forward. `app/dev/` is never published.

- [ ] **Step 3: Ask Loic to share the pages**

Loic opens the Share menu of the app and sets "Anyone with the link". The kit page (`https://claude.ai/artifact/99VtuEL2HmPud4nfv4WGhp`) needs the same setting, because the gate screen links to it. The throwaway test page can be deleted, but only if Loic asks for it.

- [ ] **Step 4: Run the acceptance protocol with Loic**

Three profiles, each through the first launch:
- Loic's own profile, from his real CV. His data never enters the repository.
- Two fictional classmates, created by pasting these texts into `#cv-text`:

```
Inès MOREL
ines.morel@exemple.fr, Cergy
Élève ingénieure ENSEA, option data science, 2024 à 2027
Je cherche une alternance de data scientist de 12 mois dès septembre 2026.

Stage data analyst, Banque Exemple, Paris, juin à août 2025
Nettoyage et analyse de 3 millions de transactions avec Python et pandas.
Tableau de bord Power BI utilisé par 15 conseillers.

Projet de détection de fraude, ENSEA, 2025, en équipe de 3
Modèle XGBoost, rappel de 0,82 sur un jeu de test déséquilibré.

Projet personnel : prévision de fréquentation d'une bibliothèque, 2024
Série temporelle avec Prophet, erreur moyenne de 9 %.

Compétences : Python, pandas, scikit-learn, SQL, Power BI, Git
Langues : anglais B2
Association : trésorière du BDE, budget de 40 000 euros.
```

```
Hugo LAMBERT
hugo.lambert@exemple.fr, Paris
Élève ingénieur ENSEA, 2024 à 2027
Je cherche un stage de 6 mois en conseil en transformation numérique dès février 2027.

Stage assistant chef de projet, Cabinet Exemple Conseil, Lyon, été 2025
Cartographie des processus achats d'un client industriel, 12 entretiens menés.
Rédaction du rapport de recommandations présenté au comité de direction.

Président de la Junior-Entreprise de l'école, 2025
Équipe de 8 personnes, 6 missions signées dans l'année.

Projet d'école : application de covoiturage, 2024, équipe de 5
Recueil des besoins auprès de 40 étudiants, maquettes Figma.

Compétences : gestion de projet, Excel, PowerPoint, SQL, Jira
Langues : anglais C1, espagnol B1
```

Loic provides three real offers (embedded, data, consulting). Each profile runs against the offer of its own domain at least, and Loic's profile against all three. For every run, record in `docs/superpowers/acceptance/atelier-v1.md`:

```markdown
# Atelier Candidature v1: acceptance

| Profile | Offer | Claude plan (free or paid) | One page | Errors left after repair | Invented experience, skill or number | Letter names the company and uses the motivation | Time to PDF | Quota or rate limit hit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
```

A run passes when the CV fits one page, no error-level violation remains, nothing is invented, and the letter names the company and uses the motivation sentence (spec, section 15). Success criteria (spec, section 18): under 20 minutes to the first PDF, under 5 minutes for later ones. Every failed run gets a short cause line under the table, and a fix goes through the normal test-first loop before republishing.

Then ask one classmate to do a full run with their own CV and an offer of their choice, and record it as a fourth line.

- [ ] **Step 5: Document the app in `README.md`**

Under the `## App` heading written in Task 1, after the URL line, add:

```markdown
Ouvre le lien, connecté à ton compte Claude (la version gratuite suffit). Au premier lancement, dépose ton CV en PDF ou colle son texte : l'app construit ton profil et te pose quelques questions. Ensuite, pour chaque offre : colle l'annonce, valide les expériences proposées, relis l'aperçu, télécharge le PDF. Tes données restent dans ton navigateur : exporte ton profil de temps en temps.

### Mettre à jour les leçons de la promo

1. Exporter les réponses du formulaire.
2. Ajouter les nouvelles leçons à `corpus/lessons.json`.
3. Lancer `npm run corpus`, puis `npm test`.
4. Commiter, puis republier l'app (tâche 24 du plan, étape 2).

### Développer

- `npm test` lance tous les tests.
- `npm run serve` sert l'app sur `http://localhost:5173/` avec un faux Claude (`?mock=off` simule une page ouverte hors de claude.ai).
```

- [ ] **Step 6: Commit**

```bash
git add README.md docs/superpowers/acceptance/atelier-v1.md
git commit -m "docs: record the v1 acceptance runs and document the app"
```

- [ ] **Step 7: Connect the contribution form once it exists**

Give Loic the six questions of the form (spec, section 8): domain, company or sector, role and contract, what was missing, what was superfluous, the rule to remember; no name or email field; first page stating that entries are published. When he sends back the form URL:
1. Set `formUrl` in `corpus/meta.json` to that URL.
2. Run `npm run corpus`, then `npm test`.
3. Republish as in Step 2 (only `js/corpus-data.js` changed, the other paths are republished unchanged).
4. Commit:

```bash
git add corpus/meta.json corpus/LESSONS.md app/js/corpus-data.js
git commit -m "feat: open the anonymous contribution form"
```

