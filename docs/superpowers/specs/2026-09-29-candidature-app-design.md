# Candidature App: design spec

- Date: 2026-09-29
- Status: approved in conversation, pending written review
- Owner: Nameless0l
- Supersedes: `2026-09-28-standalone-page-and-corpus-design.md` (its shared corpus is
  merged here, section 8)

## 1. Goal

Loic's personal system (a large `CLAUDE.md`, Claude Code, LaTeX templates) produces
a CV and a cover letter tailored to each job offer. The goal is to let classmates who
only have a browser benefit from the same system, without Loic running any
infrastructure, paying for anyone's usage, or holding anyone's personal data.

Two outcomes:

1. A classmate with no technical background gets a tailored CV and letter as PDF files,
   from a single link, keeping their data in their own browser.
2. Every rejection anyone in the group experiences can become a rule the next person
   benefits from, through a shared corpus of lessons curated by hand.

The product is a single web page published as a Claude Artifact. It calls Claude on
the viewer's own account, keeps each person's profile in their own browser, and
produces the PDF in the browser.

### What was rejected, and why

| Option | Why it was dropped |
| --- | --- |
| Prompt kit (`kit/`, already in this repo) | About twelve manual steps across three sites, rules in prose that the model only partly follows, and a profile stored in a text file that must be pasted again in every conversation. Kept as a fallback for ChatGPT users. |
| SaaS (Next.js, Postgres, TeX Live server) | Hosting, an API bill, auth, quotas, and Loic becoming the GDPR data controller for the CVs of the whole class. |
| Standalone page assembling a prompt for any AI, PDF through Overleaf (spec of 2026-09-28) | Written before the capability test, on the assumption that no capability was usable. The test showed that `sample` and `downloads` work and that the page can be shared by public link, which removes the copy-paste and Overleaf steps. Its shared rejection corpus is kept (section 8). |
| Shared Claude Skill | Installation through Claude settings, most likely a paid plan, no guided screens. Remains the fallback if the gating test in section 3 fails. |

## 2. Non-goals for v1

- No server, no database, no accounts managed by Loic.
- No data exchanged between classmates at run time. The shared corpus is curated by
  hand and shipped with the page.
- No automated ingestion of contributions into the corpus.
- No CV import from photos.
- No DOCX export.
- No recruiter contact search, no spreadsheet sync.
- No ChatGPT support (the kit covers it).

## 3. Verified constraints

Measured on 2026-09-28 with a throwaway test page (`Banc d'essai Candidature`), opened
by the owner in Chrome on Windows.

| Capability | Result |
| --- | --- |
| `sample` (Claude on the viewer's account) | Works. Default tier answered in 3.5 s, JSON valid. `sample.json` present. |
| Prompt size | 64 KiB maximum per call. |
| Images in `sample` | Unavailable in this view. |
| Page tools in `sample` | Available (not used in v1). |
| `downloads` | PDF saved after the viewer's confirmation. |
| `localStorage` | Available. |
| Sharing | A page declaring `sample` and `downloads` can be shared as "Anyone with the link". |
| pdfmake 0.2.12 from cdnjs | One-page CV in 137 ms, 40 KB, Roboto. |
| `sample` for a non-owner viewer (desktop browser, signed in, outside the owner's organization, public link, 2026-10-07) | Unavailable: `use("sample")`, `use("downloads")` and `use("user")` all resolve `null`. The viewer bar shows "Content is user-generated and unverified." |

Facts from the platform contract (runtime 0.2.61):

- The `db` capability makes an artifact organization-internal. Visitors from outside
  the owner's organization hold the `view` level and cannot write, not even their own
  private subtree. **The app does not use `db`.**
- The `downloads` allowlist excludes `.tex`. LaTeX export is a copy to the clipboard.
- A `sample` call spends the viewer's usage and asks for consent on the first call of
  each view.

Still open when this spec was written:

1. **Gating test.** Can a viewer who is not the owner call `sample` through the public
   link? If not, implementation stops and the project falls back to the shared Skill,
   reusing the profile schema, the rules, the checker and the corpus from this spec.
   **Result (2026-10-07): failed.** The Claude Help Center confirms the platform rule:
   parts of a new artifact that use Claude do not work for people outside the owner's
   organization, whether they arrive by link or by email invitation, and legacy chat
   artifacts, which allowed it, cannot be created after September 16, 2026. Sources:
   https://support.claude.com/en/articles/9547008-publish-and-share-artifacts and
   https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them.
   Implementation stopped before Task 18 of the plan; the new direction is Loic's call.
2. Can a free Claude plan use `sample`, and for how many applications per day?
3. Does pdf.js 3.11.174 extract clean text from real CVs inside the viewer (test 03 of
   the test page)?

## 4. Architecture

One artifact made of an `index.html` page and supporting JavaScript files published
with it. No build step for the app code; only the shared corpus is turned into a
module by a small script (section 8).

- Declared capabilities: `sample`, `downloads`.
- External scripts, pinned, from cdnjs: pdfmake 0.2.12 with `vfs_fonts`, loaded at
  startup; pdf.js 3.11.174 with its worker loaded as a classic script, loaded on first
  use only.
- Everything else is plain browser JavaScript.

```
viewer's browser
  app (this artifact)
    profile + applications  <->  localStorage, JSON export/import via downloads
    shared corpus (shipped with the page) + personal lessons  ->  prompt builders
    prompt builders  ->  sample (Claude, viewer's account)  ->  JSON drafts
    checker + sanitizer + fit  ->  pdfmake  ->  PDF via downloads
                                 ->  LaTeX string  ->  clipboard
```

### Units

Pure units have no DOM access and run unchanged in Node for tests.

| Unit | Kind | Responsibility |
| --- | --- | --- |
| `profile.js` | pure | Schema, `emptyProfile()`, `validateProfile()`, id assignment, lookups. |
| `rules.js` | pure | Single source of the writing rules: banned words, phrases, openings, sole-authorship verbs, `RULES_VERSION`, and the French rules text sent to Claude. |
| `lessons.js` | pure | Lesson validation, and the selection of lessons for a prompt (section 8). |
| `corpus-data.js` | generated | The shared corpus and its metadata as an ES module. |
| `prompts.js` | pure | Builds every prompt string from profile, offer, lessons and drafts. |
| `checker.js` | pure | Runs the rules of section 7 on a draft, returns violations. |
| `sanitize.js` | pure | Final deterministic pass that removes long dashes. |
| `fit.js` | pure | Decides what to trim next when the CV overflows one page. |
| `render-pdf.js` | pure builders, one browser function | `cvDocDefinition()`, `letterDocDefinition()` build pdfmake definitions; `renderPdf()` returns `{blob, pageCount}`. |
| `render-latex.js` | pure | CV and letter as LaTeX strings, escaped, following `templates/`. |
| `filenames.js` | pure | ASCII slugs for exported files. |
| `claude.js` | browser | Wraps `claude.use("sample")`: availability, calls with abort, French error copy. |
| `storage.js` | browser | Autosave, availability check, export and import. |
| `pdf-text.js` | browser | Lazy pdf.js loading and text extraction. |
| `pipeline.js` | browser | Application state machine, persistence of each step, resume. |
| `onboarding.js` | browser | Profile creation flow. |
| `ui/*.js`, `app.js` | browser | Screens and routing. |

## 5. Profile, schema version 1

One JSON document per person. Keys are English; displayed values are French and
written by the person.

```json
{
  "schemaVersion": 1,
  "meta": { "createdAt": "", "updatedAt": "", "lastExportAt": "" },
  "identity": {
    "fullName": "", "email": "", "phone": "", "city": "",
    "links": [{ "kind": "linkedin|github|website|other", "url": "", "label": "" }]
  },
  "availability": { "contract": "", "display": "Je suis disponible dès septembre 2026 pour 12 mois" },
  "education": [{ "id": "edu-1", "school": "", "degree": "", "period": "", "details": "" }],
  "experiences": [{
    "id": "exp-1",
    "kind": "work|project|research|associative",
    "title": "", "organization": "", "location": "", "period": "",
    "team": { "collective": false, "size": null, "role": "" },
    "domain": "", "tech": [], "context": "", "achievements": [""]
  }],
  "skills": [{ "category": "", "items": [""] }],
  "languages": [{ "name": "", "level": "" }],
  "awards": [{ "title": "", "period": "", "details": "" }],
  "engagements": [{ "title": "", "period": "", "details": "" }],
  "banned": [""],
  "lessons": [],
  "applications": []
}
```

Rules:

1. **Ids are assigned by the page, never by Claude.** Experiences get `exp-<n>`,
   education `edu-<n>`. An id never changes once assigned.
2. **Periods are display strings** ("juin 2025 à août 2025"). No date parsing.
3. `team.collective` drives the sole-authorship rule of section 7.
4. `lessons` holds personal lessons, in the Lesson shape of section 8 with
   `source: "personnel"`.
5. Lessons and applications live in the same document, so one export file carries a
   person's whole history.

### Application record

```json
{
  "id": "app-<timestamp>",
  "createdAt": "", "company": "", "role": "", "offerText": "",
  "step": "analysis|selection|cv|preview|letter|done",
  "status": "draft|sent|followed_up|interview|rejected|accepted",
  "analysis": null, "selection": [], "cvDraft": null, "letterDraft": null,
  "motivation": "", "color": "#23377B", "violations": [], "sentAt": ""
}
```

Each step writes its output into the record before the next step starts. A generation
interrupted by a quota error or a closed tab resumes at `step` without repeating the
calls already made.

## 6. Application pipeline

| Step | Actor | Claude calls |
| --- | --- | --- |
| 1. Analyse the offer and propose 3 or 4 experiences with reasons | Claude | 1 |
| 2. Validate or swap experiences | Person | 0 |
| 3. Write the CV: hook and bullets | Claude | 1 |
| 4. Check the rules | Code | 0 |
| 5. Targeted repair when an error-level rule fails | Claude | 0 or 1 |
| 6. Preview, manual edits, PDF | Person | 0 |
| 7. Optional letter, preceded by "Qu'est-ce qui t'attire chez eux ?" | Claude, then code | 1 or 2 |

Nominal cost: 2 calls per application; 3 to 5 with the letter and repairs.

### Step 1, analyse

Input: the offer text (cut at 12,000 characters), and a profile summary with, per
experience, `id`, `kind`, `title`, `organization`, `period`, `tech`, `domain`,
`team.collective` and the first achievement cut at 160 characters.

Output:

```json
{
  "company": "", "role": "", "contract": "",
  "domain": "web|data|embedded|consulting|general",
  "keywords": [""], "requirements": [""],
  "selection": [{ "id": "exp-3", "reason": "", "keywords": [""] }],
  "skills": [{ "category": "", "items": [""] }],
  "headline": "",
  "color": "#RRGGBB"
}
```

Post-processing without Claude: unknown ids are dropped; skills absent from the
profile's `skills` and `tech` are dropped (case and accent insensitive); an unknown
domain becomes `general`; an invalid color falls back to `#23377B`.

### Step 2, selection

The person sees each proposed experience with its reason and matched keywords, and can
add or remove experiences from the full list. Maximum 4. Minimum 3, or every
experience when the profile has fewer than 3. The order shown is the ranking used by
`fit.js`; an experience added by the person is ranked last.

### Step 3, write the CV

Input: `rulesForPrompt()`, the lessons chosen by `lessons.js` for the detected domain
(section 8), the person's banned list, the analysis, `availability.display`, and the
selected experiences in full, in ranking order.

Output:

```json
{ "hook": "", "bullets": { "exp-3": ["", ""] } }
```

Titles, organizations, periods, education, awards and engagements are never part of
Claude's output: the renderer reads them from the profile, which makes an invented
experience impossible by construction. Skills come from the step 1 proposal after
filtering against the profile, so an invented skill cannot be displayed either.

### Steps 4 and 5, check and repair

The checker (section 7) runs on the draft. Error-level violations trigger at most one
repair call per document, carrying only the offending fields and the list of
violations; the reply replaces those fields. The checker then runs again. What remains
is shown as warnings next to the offending text, never hidden. `sanitize.js` always
runs last.

### Step 6, preview and export

An HTML preview mirrors the PDF layout. The headline, the hook and each bullet are
editable; skills can be removed; the color can be picked among a few swatches. Every
edit re-runs the checker. Actions: "Télécharger le CV" (PDF), "Copier le code LaTeX",
"Marquer comme envoyée".

### Step 7, letter

Optional. Before the call, the person writes one or two sentences answering "Qu'est-ce
qui t'attire chez eux ?". Input: the letter rules (section 7 of
`kit/01-instructions-ia.md`), the selected lessons, the analysis, the selected
experiences, the motivation sentence, identity and availability. Output:
`{ "subject": "", "paragraphs": ["", "", "", ""] }`. Same check, repair and sanitize
path as the CV.

## 7. Rules enforced by code

| Id | Rule | Level | Handling |
| --- | --- | --- | --- |
| R1 | No U+2014 or U+2013 anywhere; no `--` in LaTeX output | error | Repair, then `sanitize.js` guarantees it: U+2014 becomes ", ", U+2013 between digits becomes " à ", any other U+2013 becomes "-". |
| R2 | Banned words: passionné, motivé, dynamique, rigoureux, "riche expérience", plus the person's `banned` list. Case, accent and gender insensitive, whole words. | error | Repair |
| R3 | Banned phrases: "exactement ce que vous recherchez", "correspond précisément", "résonne parfaitement", "libéré de", "déchargé de", "une fois terminé" | error | Repair |
| R4 | Banned openings for the hook, any bullet or any letter paragraph: "J'ai développé", "J'ai conçu", "J'ai réalisé", "Actuellement en", "Étudiant en", "Étudiante en", "Élève-ingénieur", "Élève ingénieur". Both apostrophes (' and ’) match. | error | Repair |
| R5 | "Disponible dès" not preceded by "Je suis" | error | Repair |
| R6 | Bullets of a collective experience claim sole authorship ("j'ai développé", "j'ai conçu", "j'ai réalisé", "j'ai créé", "j'ai construit", "j'ai mis en place") | error | Repair |
| R7 | A number in the hook, a bullet or the letter does not appear in the corpus (profile text, offer text, motivation). Normalisation: "40 %" and "40%" give 40; "1,2" equals "1.2"; "2 000" gives 2000. | error | Repair |
| R8 | A displayed skill is not in the profile | fixed | Dropped silently in step 1 |
| R9 | A selected id is not in the profile | fixed | Dropped silently in step 1 |
| R10 | The company name is missing from the hook, or from the letter. Skipped when the offer does not name the company (`analysis.company` empty). | error | Repair |
| R11 | Experience count outside the step 2 bounds | blocked | The UI prevents it |
| R12 | A bullet is longer than 230 characters | warning | Included in a repair when one happens anyway |
| R13 | The CV is longer than one page | fit | `fit.js`, no Claude call |
| R14 | Empty hook, or a selected experience without bullets | error | Repair |

### One-page fit

After rendering, while the PDF has more than one page, apply the next action and render
again, at most 20 times:

1. Remove the last bullet of the lowest-ranked experience that still has more than two
   bullets; repeat up the ranking.
2. Keep only the first two awards and engagements.
3. Drop the lowest-ranked experience when more than three are selected.
4. Remove bullets down to one per experience, from the lowest ranked.
5. Stop and show "Le CV fait deux pages : raccourcis une puce à la main."

## 8. Shared rejection corpus

Merged from the design of 2026-09-28. A rejection one person lives through becomes a
rule for everyone: this is the part no other CV tool has.

### Files

| File | Role |
| --- | --- |
| `corpus/lessons.json` | Source of truth: an array of Lesson records. |
| `corpus/meta.json` | Contribution form URL (empty until the form exists) and date of the last curation. |
| `corpus/LESSONS.md` | Generated, readable on GitHub. |
| `app/js/corpus-data.js` | Generated ES module exporting `LESSONS` and `CORPUS_META`, published with the page. |

`scripts/build-corpus.mjs` runs on Node with no dependencies. It validates
`lessons.json`, then regenerates `LESSONS.md` and `corpus-data.js`. It fails loudly on
an invalid record, a duplicate id or a missing file, rather than producing a page with
a hole in it.

### Lesson record

Shared by the corpus and by personal lessons.

```json
{
  "id": "2026-02-perception-embarquee",
  "domain": "web|data|embedded|consulting|general",
  "company": "",
  "role": "",
  "contract": "",
  "date": "2026-02",
  "missing": [""],
  "superfluous": [""],
  "rule": "",
  "source": "refus|jury|personnel"
}
```

- `id` is `YYYY-MM` plus a slug, unique within its list.
- `company` may be a sector label when the contributor prefers it.
- Personal lessons carry `source: "personnel"` and never leave the browser unless the
  person chooses to share them.

### Selection for a prompt

`lessons.js` returns every personal lesson, most recent first, capped at 10, followed
by the corpus lessons whose domain equals the domain detected in step 1 or is
`general`, most recent first, capped at 12. The caps keep prompts bounded as the corpus
grows.

### Seed

The corpus ships non-empty, from section 8 of Loic's `CLAUDE.md`: the perception role
rejection of February 2026, the CFA jury feedback, and the cover-letter lessons. Before
the first publish, Loic decides for each seed whether the company is named or replaced
by a sector label.

### Contribution

- A Google Form owned by Loic, with no name or email field, stating on its first page
  that entries are published. Six questions mapping to the Lesson record: domain,
  company or sector, role and contract, what was missing, what was superfluous, the
  rule to remember.
- Until its URL is filled in `corpus/meta.json`, the contribute button is disabled with
  a one-line note, and the page stays publishable.
- In the app, after recording a rejection, the person sees "Partager cette leçon avec la
  promo", with a "Copier la leçon" button and a link to the form. Nothing is prefilled
  through the URL.

### Curation

Monthly, by hand, about ten minutes: export the form responses, add records to
`lessons.json`, run the script, commit, republish. Automating it would require a
server.

## 9. Onboarding

1. The person drops a PDF (pdf.js extraction, first 5 pages) or pastes the text of
   their CV. Extracted text under 80 characters means a scanned PDF: the page asks for
   pasted text instead.
2. Call `extractProfile`: CV text (cut at 40,000 characters) and the schema with a
   filled example, under instructions to invent nothing, keep the person's wording, and
   mark team work when the CV says so. Output: the profile without ids, plus up to 8
   questions ranked by value: missing figures first, then unclear team roles, then
   missing context.
3. The page assigns ids and validates.
4. Questions are shown one at a time, with "Passer" and "Terminer".
5. Call `mergeAnswers`: the affected experiences and the question and answer pairs.
   Output: those experiences, updated. The page merges them by id.
6. The person reviews the cards, then is prompted to export the profile.

Cost: 2 calls, once.

## 10. Rendering

**CV PDF.** pdfmake, A4, Roboto, margins of 28 pt on the sides and 20 pt at top and
bottom. Header: name, headline, availability in italics, contact line, links. Then the
hook, "Formation", "Compétences techniques", "Expériences et projets", and
"Distinctions et engagements" when present. Section titles are uppercase in the primary
color above a thin rule; periods are right-aligned. The page count comes from the
`footer(currentPage, pageCount)` callback.

**Letter PDF.** A4, 2 cm margins, sender block, "<city>, le <long French date>",
recipient block (company, "Service Recrutement"), subject line, "Madame, Monsieur,",
the paragraphs, the closing formula, the name.

**LaTeX export.** Strings that follow `templates/cv.tex` and `templates/lm.tex`: `&`,
`%`, `_`, `#`, `$`, `{`, `}`, `~`, `^` and `\` escaped, periods written with " à ",
every `itemize` with an explicit label. Copied to the clipboard.

**File names.** `cv_<prenom>_<nom>_<poste>_<entreprise>.pdf` and the same with `lm_`,
lowercase ASCII with underscores.

## 11. Storage

- Key `candidature-app/profile/v1`, whole profile as JSON. Every access is wrapped in
  `try`/`catch`.
- Autosave 500 ms after the last change.
- When storage is unavailable, a banner says so on load: "Ton navigateur bloque la
  sauvegarde : exporte ton profil avant de fermer la page."
- Export: pretty-printed JSON through `downloads.save`, named
  `profil_candidature_<prenom>_<nom>_<aaaa-mm-jj>.json`. Updates `meta.lastExportAt`.
- Import: a `.json` file, validated, replacing the current profile after confirmation.
- Export reminder after onboarding, after each application marked as sent, and when the
  last export is older than 14 days.
- A warning when the document exceeds 4 MB.

## 12. Claude calls

- `claude.use("sample")` at boot. `null`, `not_granted` or `sampling_disabled` show a
  gate screen that explains the app needs a Claude account and links to the kit.
- Calls only on an explicit click. `modelTier: "default"`. `sample.json` for every
  structured step. Default caching, except "Régénérer", which passes `cache: false`.
- One `AbortController` per call and a "Stop" button. "Réflexion en cours, <n> s"
  until text arrives.
- `invalid_json` and `upstream_error` offer a "Réessayer" button; nothing retries on its
  own. `rate_limited` says the work is saved and can resume later.
- Before each call, the UTF-8 size of the prompt is measured; above 60 KB the offer or
  CV text is cut further and the person is told.

## 13. Interface

- Screens: gate (when Claude is unavailable), first launch, "Mon parcours", "Une
  offre", "Mes candidatures", "Leçons de la promo".
- The first-launch screen states the promise in one sentence and shows the corpus size.
- "Leçons de la promo" lists the corpus grouped by domain, filterable, with the
  contribute button.
- A rejected application asks "Qu'est-ce qui a manqué ?", "Qu'est-ce que tu avais mis à
  tort ?" and "La règle à retenir" (all optional), then stores a personal lesson whose
  domain, company, role and contract come from the application's analysis. The share
  prompt of section 8 follows.
- French copy with accents and no long dashes; the rules version and the corpus size
  are shown in the footer.
- Light and dark themes through tokens, reusing the palette of `web/index.html`.
- Usable from 360 px wide; designed for desktop.
- Every form control has a stable `id`.
- A short privacy note: the data stays in the browser and is only sent to Claude,
  through the person's account, when they start a generation.

## 14. Privacy

- No server and no database: the owner cannot read anyone's profile.
- The corpus is public and pairs companies with rejection reasons. The form says
  entries are published; contributors may use a sector label instead of a company name.
- Loic stores no personal data beyond what people choose to submit through the form.
- Test fixtures use fictional people only. Loic's real profile never enters this
  repository.

## 15. Testing

- **Unit tests** with `node --test` (Node 18 or later, no dependencies) for every pure
  unit: profile validation and id assignment, each checker rule including apostrophe
  and accent variants, number normalisation, skill filtering, the sanitizer, the fit
  order with a fake page counter, lesson validation and selection, LaTeX escaping, file
  names, and prompt builders (required sections present, size under 64 KiB with a
  large fixture profile and a full corpus).
- **Corpus build.** Tests cover `build-corpus.mjs` on valid and invalid inputs, and one
  test fails when `corpus-data.js` is out of sync with `lessons.json`.
- **Module loading.** Pages use `<script type="module">`. The first implementation task
  publishes a minimal page importing one module, to confirm same-origin module loading
  in the viewer. If it fails, the units switch to classic scripts attached to one
  global namespace, with a small loader for Node tests.
- **Acceptance in the published app.** Three profiles (Loic's own, kept outside the
  repo, and two fictional classmates, one data and one consulting) against three real
  offers (embedded, data, consulting). A run passes when the CV fits one page, no
  error-level violation remains after repair, and no experience, skill or number is
  invented. The letter must name the company and use the motivation sentence.

## 16. Layout

```
candidature-kit/
  app/
    index.html
    js/
      app.js  claude.js  storage.js  profile.js  rules.js  lessons.js
      corpus-data.js  prompts.js  checker.js  sanitize.js  fit.js
      render-pdf.js  render-latex.js  filenames.js  pdf-text.js
      pipeline.js  onboarding.js
      ui/
    test/
      *.test.js
      fixtures/
  corpus/
    lessons.json  meta.json  LESSONS.md
  scripts/
    build-corpus.mjs
  package.json        "type": "module", "test": "node --test app/test"
  kit/  templates/  web/   unchanged
```

## 17. Risks

| Risk | Mitigation |
| --- | --- |
| Non-owner viewers cannot call `sample` | Gating test before any implementation; Skill fallback. |
| Free-plan quota too small | Two calls per application, resumable steps, no automatic retries. |
| A lower model tier on free plans lowers quality | The checker and repair path do not depend on the tier. |
| Poor text extraction from some PDFs | Pasted text fallback. |
| Browser data loss | Export reminders and a banner when storage is blocked. |
| False positives from R7 | Tuned on the acceptance fixtures; a false positive costs at most one repair call. |
| The corpus stays empty | The app is worth shipping without it; Loic's own rejections keep it growing. |
| Company names in a public corpus | Sector labels allowed; the form states that entries are published. |

## 18. Success criteria

- A classmate with no technical background downloads a tailored CV in under 20 minutes
  on first use, and in under 5 minutes on later applications.
- No generated CV needs a manual fix to fit one page or to remove a rule violation in
  the acceptance runs.
- The corpus holds at least ten entries two months after launch.
- Loic stores no personal data beyond voluntary form submissions.
