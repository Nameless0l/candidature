# Atelier Candidature Skill: design spec

- Date: 2026-10-07
- Status: approved in conversation
- Owner: Nameless0l
- Supersedes: `2026-09-29-candidature-app-design.md`. The artifact app failed its gating
  test (section 3 of that spec): Claude features of a new artifact do not run for viewers
  outside the owner's organization. Its rules, checker, profile schema, corpus and LaTeX
  export are reused here.

## 1. Goal

Give every classmate the same job search system Loic runs with Claude Code: find fresh
offers, produce a one-page CV and a cover letter tailored to one offer in LaTeX, find one
or two recruitment contacts, write the email and LinkedIn messages, and log the
application. A classmate needs a browser and a Claude account, free or paid. Loic runs no
infrastructure, pays for nobody's usage and holds nobody's data.

The product is a Claude Skill (`atelier-candidature`) that each classmate imports once
into their own claude.ai account and uses inside a Claude Project.

## 2. Verified constraints

Measured on 2026-10-07 with the test bench skill (`bench/skill/banc-essai-candidature`).

| Check | Pro account (NK) | Free account |
| --- | --- | --- |
| Custom skill import and trigger | Works | Works |
| Web search, offers with real links | 3 offers | 3 offers, one from May 2025, one undated |
| Public contact search | Careers page found, no public address, none invented | Same |
| Python | 3.13.16 | 3.12.3 |
| Node | v22.22.0 | v22.22.2 |
| pdflatex | Present | Present, TeX Live 2023 |
| reportlab | 5.0.1 | 4.4.10 |
| Network from code | Yes | Partial (HTTP 403 on cdnjs) |
| PDF handed to the user | 1 page | 1 page |

Consequences:

- Everything the scripts need ships inside the skill. Nothing is downloaded at run time.
- Offer freshness must be checked explicitly (section 8.2).
- `/mnt/user-data/outputs/` did not exist on the Pro account. The skill never hardcodes an
  output folder: Claude writes files in its working directory and shares them.
- Claude in Chrome exists on paid plans only (Pro, Max, Team, Enterprise).

Still unverified, checked by the validation gates of section 13:

1. The LaTeX packages of the templates (`fontawesome5`, `titlesec`, `enumitem`,
   `babel` French, `lmodern`) exist in the sandbox TeX Live.
2. Claude Projects exist on the free plan, and how project files reach the sandbox
   (mounted file or context text only).
3. The skill loads in the Claude in Chrome side panel of a Pro account.

## 3. Scope

In v1:

- Profile creation from the current CV, stored in the classmate's Claude Project.
- Offer search on the web, fresh offers only, ranked against the profile.
- CV and cover letter for one offer, LaTeX templates, PDF and `.tex`, CV on one page.
- One or two recruitment contacts with sources, email and LinkedIn messages, follow-up.
- A row to paste into the classmate's own Google Sheet.
- Lessons from rejections, personal and shared.
- Claude in Chrome mode for paid plans: search everywhere with the classmate's sessions,
  recruiters, application forms.

Not in v1:

- Any send, connection request or form submission without the classmate's confirmation.
- Bulk messaging.
- DOCX export.
- ChatGPT support (the prompt kit in `kit/` covers it).
- Data exchanged between classmates at run time. The shared corpus is curated by hand.

## 4. Installation and distribution

Once per classmate, guided by a public guide page:

1. Settings > Capabilities: turn on "Code execution and file creation" and web search.
2. Customize > Skills: import `atelier-candidature-<version>.zip`.
3. Create a project named "Candidatures".
4. Create an empty Google Sheet and paste the header row that Claude gives (section 10).

Distribution:

- The guide page is an artifact with no runtime capability, shared by link, so anyone can
  read it. It explains the four steps in French and links the zip.
- The zip is published as a release of a public GitHub repository. Creating the remote
  and publishing are Loic's call at release time.
- Each version carries a number in the SKILL.md frontmatter (`metadata.version`). To
  update, the classmate imports the new zip, which also carries the latest shared lessons.

## 5. Architecture

### 5.1 Skill content

```
atelier-candidature/
  SKILL.md            workflow overview, absolute rules, when to read each reference
  references/
    profil.md         profile creation, follow-up questions, profile updates
    offres.md         offer search, sources, freshness, ranking
    candidature.md    offer analysis, experience selection, hook, bullets, letter
    contacts.md       recruiter search, address policy, email and LinkedIn messages
    chrome.md         Claude in Chrome mode
  scripts/
    atelier.mjs       command line entry point
    *.js              shared modules copied from lib/
```

SKILL.md stays short (under 200 lines). Each reference is read only when its step starts,
to save the classmate's quota.

### 5.2 Repository layout

- `lib/`: the reusable modules moved from `app/js/` (`text`, `filenames`, `profile`,
  `rules`, `sanitize`, `numbers`, `checker`, `lessons`, `corpus-data`, `analysis`,
  `fields`, `fit`, `cv-model`, `render-latex`) and the new `atelier.mjs`.
- `lib/test/`: their tests and fixtures.
- `skill/atelier-candidature/`: SKILL.md and references.
- `scripts/build-skill.mjs`: copies `lib/*.js` and `lib/atelier.mjs` into the skill's
  `scripts/` folder and writes `dist/atelier-candidature-<version>.zip` with the skill
  folder at the zip root. No dependency: zip written with `node:zlib`.
- `scripts/build-corpus.mjs` writes `lib/corpus-data.js`.
- Removed: `app/` (page, UI, `claude.js`, `storage.js`, `pipeline.js`, `onboarding.js`,
  `prompts.js`, `render-pdf.js`, smoke files), `scripts/serve.mjs`, `.claude/launch.json`.
  The writing guidance of `prompts.js` moves into the references before deletion.
- The repository dash guard scans `lib`, `skill`, `bench`, `corpus`, `scripts`, `kit`,
  `templates`, `docs`, `README.md` and `package.json`.

## 6. Command line contract

`node scripts/atelier.mjs <command> [arguments]`. Every command prints one JSON object on
stdout. Exit code 0 means success, 1 means a refusal or violations, 2 means bad usage.
Messages meant for the classmate are in French.

| Command | Input | Output |
| --- | --- | --- |
| `profil <in> [--write <out>]` | a profile file | `{ok, errors, warnings, written, counts}`; normalizes, assigns ids, writes `<out>` when asked |
| `regles` | none | `{cv, lettre}`: the writing rules of `lib/rules.js` |
| `lecons <profil> <domain>` | profile, domain | `{text}`: the lessons block for this domain |
| `verifier <profil> <brouillon>` | profile, draft | `{errors, warnings}` for CV, letter and messages |
| `generer <profil> <brouillon> <dir>` | profile, draft, output folder | `{cv: {pdf, tex, pages, trims}, letter: {pdf, tex, pages}}`; refuses with the violations when `verifier` finds errors |
| `ligne <profil> <brouillon> [--date <iso>]` or `ligne --entetes` | profile and draft | `{tsv, columns}`: the Google Sheet row, or the header row |
| `diagnostic <dir>` | output folder | environment probe and a compile of a built-in fictional CV and letter, as a French report |

Warnings: `profil` warns about achievements without a number or result, team projects
without a personal role, and an availability line that does not start with
"Je suis disponible dès".

## 7. Data

### 7.1 Profile (`profil.json`)

The schema of `lib/profile.js`, version 1, without the `applications` field (the Sheet
tracks applications): `identity`, `availability`, `education`, `experiences` (ids `exp-N`,
`team`, `tech`, `achievements`), `skills`, `languages`, `awards`, `engagements`,
`banned`, `lessons`. It lives in the classmate's Claude Project. When it changes, Claude
hands back a new file and the classmate replaces the old one in the project.

### 7.2 Draft (`brouillon.json`)

Lives in the sandbox for one application. It keeps the field names the checker already
reads, plus the offer, contacts and messages:

```json
{
  "offerText": "",
  "offer": { "url": "", "source": "", "publishedAt": "", "contract": "" },
  "analysis": { "company": "", "role": "", "contract": "", "domain": "general", "keywords": [], "requirements": [], "selection": [], "skills": [], "headline": "", "color": "#23377B" },
  "selection": ["exp-1"],
  "cvDraft": { "headline": "", "hook": "", "bullets": { "exp-1": [] }, "skills": [] },
  "letterDraft": { "subject": "", "paragraphs": [] },
  "motivation": "",
  "color": "#23377B",
  "extrasLimit": null,
  "contacts": [{ "name": "", "title": "", "linkedin": "", "email": "", "emailStatus": "found", "source": "" }],
  "messages": { "emailSubject": "", "emailBody": "", "linkedinNote": "", "linkedinMessage": "", "followUp": "" }
}
```

`analysis` goes through `sanitizeAnalysis` before use. `emailStatus` is `found` or
`deduced`.

### 7.3 Files handed to the classmate

Names from `lib/filenames.js`: CV and letter as PDF and `.tex`, and `profil.json` when the
profile changes.

## 8. Workflows

The classmate talks to Claude in French inside the "Candidatures" project. Each workflow
can be its own conversation, which keeps a free quota usable: one for offers, then one
per application.

### 8.1 Profile

The classmate attaches their current CV (PDF). Claude extracts the profile without
inventing anything, asks at most 8 follow-up questions in priority order (achievements
without a result, team projects without a personal role, experiences without context),
merges the answers, runs `profil --write`, and hands back `profil.json` with the
instruction to add it to the project. Claude then gives the Sheet header row from
`ligne --entetes`.

### 8.2 Offers

Criteria come from the classmate or from the profile: contract, domain, place, start
date. Claude searches job boards and company sites and returns 5 to 10 offers:

- published less than 30 days ago, with the date shown;
- an undated offer is kept only when its page shows it is still open, and is flagged;
- each with title, company, place, date, link, source and the profile keywords it covers;
- ranked by keyword coverage;
- only links seen in search results, never a rebuilt URL.

### 8.3 Application

From an offer link or pasted text, Claude:

1. reads the offer and fills `analysis` (keywords, requirements, domain, company color);
2. selects 3 or 4 experiences (`selectionBounds`), at least one professional one when the
   job is in a company;
3. runs `lecons` for the domain and applies the lessons;
4. writes the headline, the hook (2 or 3 sentences citing the company), 2 to 4 bullets per
   experience (action then result, 230 characters at most), the skills, and the letter
   (subject and 4 paragraphs);
5. runs `verifier` and fixes errors, two rounds at most, then reports what remains;
6. runs `generer` and shares the CV and letter PDFs and `.tex`.

### 8.4 Contacts and messages

Claude finds one or two people in recruitment or HR at the company: name, title,
LinkedIn URL, email, and the source URL of each fact.

Address policy:

- an address published on a public page is given with its source (`found`);
- otherwise, when the company's address format appears on a public source (for example
  `prenom.nom@entreprise.fr` on a press page), Claude builds the address from it, marks
  it "à vérifier" and gives the source of the format (`deduced`);
- Claude never invents a format.

Then Claude writes the email (subject and body, CV and letter attached by the
classmate), the LinkedIn connection note (300 characters at most), the LinkedIn message
sent after acceptance, and a follow-up message for day 7. `verifier` checks all of them.

### 8.5 Tracking

`ligne` produces the Sheet row: status "Envoyée", today's date, follow-up date at day 7,
file names, contacts. The classmate pastes it into their Sheet.

### 8.6 Rejection

The classmate reports a rejection. Claude helps write a lesson (missing skills,
superfluous content, rule), adds it to the profile's `lessons` through `profil --write`,
hands back `profil.json`, and writes a short anonymized text the classmate can send to
Loic for the shared corpus.

## 9. Claude in Chrome mode

Used when the conversation has the Claude in Chrome tools. Claude searches everywhere
with the classmate's own sessions: LinkedIn Jobs, Indeed, Welcome to the Jungle,
HelloWork, APEC, company career sites. It finds recruiters on LinkedIn and elsewhere,
prepares connection requests and messages, and fills application forms with the profile
and the generated PDFs.

Rules:

- the classmate confirms every send, connection request and form submission, one at a
  time;
- no bulk action;
- Claude never types a password and never accepts terms on the classmate's behalf;
- Claude stops at a CAPTCHA and asks the classmate to solve it.

The same freshness, sourcing and writing rules apply.

## 10. Google Sheet columns

Columns, in Loic's order: Entreprise, Intitulé du Poste, Priorité (1-3), Lien de
l'offre, Source, Date Candidature, Statut, Contact RH, Date Relance, Docs envoyés, Stage,
Contacts RH directs. `ligne` fills them in this order, tab separated, dates as
JJ/MM/AAAA, "Stage" holding the contract type.

## 11. Quality rules

- R1 to R14 from `lib/rules.js` apply to the CV and the letter as today.
- Messages (email, LinkedIn note, LinkedIn message, follow-up) get R1 (no long dash), R2
  (banned words), R3 (banned phrases), R4 (banned openings), R5 ("Je suis disponible
  dès") and R7 as a warning (numbers present in the profile, the offer or the
  classmate's contact details).
- New R15: the LinkedIn connection note is at most 300 characters (error).
- Checker messages speak about the conversation, not the old page ("Dans Mon parcours"
  becomes "Dans ton profil").
- One page: `generer` compiles with pdflatex, reads the page count from the log, and
  trims with `nextTrim` (lowest-ranked bullet first, extras, fourth experience, then
  bullets down to one) for at most 20 rounds. The trims are reported.
- If a LaTeX package is missing, `generer` retries once with a reduced preamble (no
  `fontawesome5` icons, no `lmodern`) and reports it.

## 12. Shared corpus

`corpus/lessons.json` stays the curated source. `npm run corpus` regenerates
`lib/corpus-data.js`, which ships in the skill. Classmates send anonymized lessons to
Loic, who curates them and publishes a new version.

## 13. Testing and validation

Repository:

- `npm test` runs every test under `lib/test/` with `node --test`.
- Each `atelier.mjs` command has tests on fixtures run through `child_process`.
- `generer` and `diagnostic` tests compile for real with the local pdflatex and are
  skipped when pdflatex is absent.
- The dash guard covers the whole repository.

Validation gates in Claude's sandbox, before distribution:

1. `diagnostic` on a free account: the CV and the letter compile, one page each.
2. A Claude Project on a free account holds `profil.json`, and Claude can use it from
   code.
3. On NK's Pro account, the skill loads in the Claude in Chrome side panel.

Acceptance: one complete application (offers, CV, letter, contacts, messages, row) on a
free account with three profiles: Loic's real profile, kept out of the repository, and
two fictional ones. Pass criteria: at least 3 offers under 30 days, CV on one page, no
checker error, every contact sourced, row pasted into a Sheet without editing.

## 14. Risks

- A full application may exhaust a free quota. Mitigation: one conversation per step,
  references read only when needed, scripts doing the checking.
- Project files may only reach Claude as context text. Mitigation: SKILL.md tells Claude
  to look for the file in the sandbox first and otherwise write it from the project
  content before running a command.
- Job boards and LinkedIn change their pages. Mitigation: the instructions describe
  goals and rules, not page layouts.
