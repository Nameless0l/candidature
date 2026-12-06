<h1 align="center">Candidature</h1>

<p align="center">
  <b>A Claude skill that turns a student's CV and a job offer into a one-page CV and cover letter that say nothing false.</b><br>
  Internships and apprenticeships in France, in French or in English. It runs inside claude.ai: nothing to install.
</p>

<p align="center">
  <a href="https://github.com/Nameless0l/candidature/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/Nameless0l/candidature?label=download&color=23377b"></a>
  <a href="https://github.com/Nameless0l/candidature/actions/workflows/test.yml"><img alt="Tests" src="https://github.com/Nameless0l/candidature/actions/workflows/test.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-23377b"></a>
  <a href="README.fr.md"><img alt="Lire en français" src="https://img.shields.io/badge/lire-en%20fran%C3%A7ais-23377b"></a>
</p>

<p align="center"><img src="docs/assets/hero.png" alt="Four documents produced by the skill: a French CV, its cover letter, an English CV with a Vietnamese name, and a CV in the modern layout" width="100%"></p>
<p align="center"><sub>Four documents from the <a href="examples/">examples</a>. Every student and company in this repository is fictional.</sub></p>

## Why

Ask a chatbot for a cover letter and you get two problems. It invents: a tool you never used, a number nobody measured, a team project told as if you did it alone. And it sounds like every other letter the recruiter read that morning.

Candidature keeps Claude as the writer, but puts a checker between Claude and the PDF. Every number, technology and proper noun in the CV and the letter must come from the student's profile or from the offer, or the documents are not built. The student's own sentences go into the letter word for word. Nothing is ever sent for them.

## What it does

```mermaid
flowchart LR
  A["1. Profile<br/>your CV becomes profil.json"] --> B["2. Offers<br/>real ones, still open"]
  B --> C["3. Application<br/>conditions, CV, letter"]
  C --> D["4. Contacts<br/>who to write to, and what"]
  D --> E["5. Tracking<br/>follow-ups on time"]
  E --> F["6. Interview<br/>stories, gaps, questions"]
```

- **Profile.** Claude reads the CV, asks at most eight questions in one message (results with numbers, your exact role in team projects, what each experience taught you, two qualities each backed by a fact) and writes `profil.json`.
- **Offers.** It tells you where the recruiting season stands, searches the sources it can read, and checks that each offer is still open.
- **Conditions before writing.** Start date, duration, contract, level, rhythm, place, nationality or clearance, deadline: each row is compared with your situation. A gap is shown with choices, and you decide.
- **CV and letter.** One page each, in PDF, compiled with LaTeX, in three layouts (« classique », « épuré », « moderne »). The page is filled by adjusting spacing, then by trimming the least relevant lines, never by inventing.
- **The checker.** 19 rules: numbers, technologies and names absent from the profile and the offer, forbidden phrases (« passionné », « exactement ce que vous recherchez »), a team project claimed alone, a letter that does not name the company, messages too long, contacts without a source.
- **Contacts and messages.** People found with the page they come from, a deduced address marked « à vérifier », a short email, a LinkedIn note of 200 characters at most, follow-ups, a thank-you note.
- **Tracking.** `suivi.json` keeps every application, its status and the next follow-up date (ten days, fourteen for a large group, two follow-ups at most).
- **Interview.** Three stories taken from the CV you actually sent, the likely questions, the gaps to own honestly, the questions to ask.
- **Also.** Spontaneous applications, applications in English (British spelling unless the offer says otherwise), lessons drawn from rejections and shared with the class.

## How it stays honest

This is a real run. A deliberately bad draft, kept in the test suite, goes through `node lib/candidature.mjs verifier`:

| The draft said | Rule | Why it was refused |
| --- | --- | --- |
| « Élève-ingénieure passionnée par l'embarqué » | R2, R4 | a forbidden word, in a sentence that opens on a self-presentation |
| « Disponible dès septembre 2026 » | R5 | write « Je suis disponible dès » |
| « un pilote de capteur inertiel sur STM32H7 » | R8 | STM32H7 comes from the offer, not from her profile |
| « 95 % des cas reproduits sur banc » | R7 | 95 is in neither her profile nor the offer |
| « J'ai développé la régulation PID du robot » | R6 | a team project of four: write « j'ai participé à » |
| « ROS 2 » in the skills | R8 | absent from her profile, so it will not be printed |
| « exactement ce que vous recherchez » | R3 | a forbidden phrase |
| a letter of one paragraph | R10, R11 | it must name Orbiway Systems and hold 3 to 5 paragraphs |

The draft the skill actually wrote for this offer passed with no error, and its CV and letter are in [example 1](examples/01-camille-apprenticeship-embedded/).

## Examples

<table>
  <tr>
    <td align="center" width="33%"><a href="examples/01-camille-apprenticeship-embedded/"><img src="examples/01-camille-apprenticeship-embedded/cv.png" alt="Camille's CV" width="240"></a></td>
    <td align="center" width="33%"><a href="examples/02-huong-fpga-internship-english/"><img src="examples/02-huong-fpga-internship-english/cv.png" alt="Huong's CV" width="240"></a></td>
    <td align="center" width="33%"><a href="examples/03-yanis-spontaneous-application/"><img src="examples/03-yanis-spontaneous-application/cv.png" alt="Yanis's CV" width="240"></a></td>
  </tr>
  <tr>
    <td><b>Camille</b>, apprenticeship in embedded software. Her CV gives a date that has passed, the offer starts a year later and names a microcontroller she never used.</td>
    <td><b>Huong</b>, FPGA internship, offer in English. Dates that do not match, two tools she never used, a Vietnamese name printed with all its letters.</td>
    <td><b>Yanis</b>, spontaneous application, no offer published. Nothing may be invented about the company, and the recruiter's address is only deduced.</td>
  </tr>
</table>

Each folder holds the conversation turn by turn, what the checker refused, the conditions table, the messages, the tracking file and the PDFs. See [examples/](examples/).

## Install

1. Download `candidature.zip` from the [latest release](https://github.com/Nameless0l/candidature/releases/latest). Do not unzip it.
2. In claude.ai, open the skills page (https://claude.ai/customize/skills), click **+**, then **Upload a skill**, and choose the zip.
3. In the settings, turn on **Code execution and file creation**, and web search.
4. Create a project called « Candidatures ». In it, write « Crée mon profil » and attach your CV.

The illustrated guide for students, in French, is [docs/guide/guide-candidature.pdf](docs/guide/guide-candidature.pdf) (also attached to each release). To share the skill with a classmate, send them the two files: `candidature.zip` and the guide.

Three files live in the project and carry your work from one conversation to the next: `profil.json` (who you are), `brouillon_<company>.json` (one application) and `suivi.json` (all applications sent). When Claude gives you a new version of one of them, replace the old one in the project.

In Claude Code, install it as a plugin, with Node 22 or newer and a TeX distribution (TeX Live or MiKTeX) for the PDFs:

```
/plugin install candidature --marketplace Nameless0l/candidature
```

The plugin lives in [plugins/candidature/](plugins/candidature/). Anthropic's plugin directory accepts scripts only from verified organizations, so the plugin is installed from this repository.

## What you can say

The skill speaks French to the student. Typical messages:

- « Crée mon profil » (with your CV), « Ajoute mon nouveau stage à mon profil »
- « Trouve-moi des offres d'alternance en embarqué en Île-de-France »
- « Prépare ma candidature pour cette offre » (with the text of the offer pasted)
- « Je veux candidater chez X, ils n'ont rien publié »
- « Trouve-moi qui contacter et prépare les messages »
- « C'est envoyé », « Où en sont mes candidatures ? », « J'ai relancé »
- « J'ai un entretien jeudi », « J'ai eu un refus »
- « diagnostic », when a PDF does not come out

## What it does not do

- It never sends anything and never acts on LinkedIn: it prepares, you click.
- It invents no experience, no number and no contact. What your profile lacks stays out of the CV.
- It cannot read APEC, Indeed, LinkedIn Jobs or JobTeaser, which block automated reading: paste the text of the offer instead.

## Under the hood

```
skill/candidature/      SKILL.md and its references: what Claude reads
lib/                    the command line tool the skill runs (Node, no dependencies)
lib/test/               unit tests, including LaTeX builds when a TeX engine is present
essais/                 three fictional students with a trap each, replayed before every release
examples/               the outputs of those replays, regenerated by npm run examples
corpus/                 lessons drawn from real rejections, anonymized, served by domain
docs/guide/             the student guide (Beamer)
legacy/                 the first version, without a skill: prompts and LaTeX templates for Overleaf
```

Claude writes the content; the command line tool does everything that must not depend on the model's mood: `profil` validates and upgrades the profile, `conditions` compares the offer with the student's situation, `verifier` applies the 19 rules, `generer` compiles both PDFs, fits each on one page and reads the text back from the PDF, `ligne` and `suivi` keep the tracking, `entretien` builds the interview kit, `diagnostic` explains a failed build.

## Develop

Node 22 or newer. A TeX distribution (MiKTeX or TeX Live) for the PDF tests, which are skipped otherwise.

```
npm test            # unit tests
npm run skill       # builds dist/candidature.zip
npm run plugin      # copies the skill into plugins/candidature/
npm run examples    # rebuilds the PDFs and previews in examples/
npm run guide       # rebuilds docs/guide/guide-candidature.pdf
npm run corpus      # regenerates the lessons module after editing corpus/lessons.json
```

Before a release: `npm test`, then the three cases of [essais/](essais/) played in real conversations on each model students use. The log of each run is in [essais/JOURNAL.md](essais/JOURNAL.md).

## Status

Version 1.2.1, December 2026. The three cases were replayed by scripted agents on Sonnet and Haiku; what they revealed was fixed and covered by tests. Still to do: the acceptance run on a free claude.ai account. See [CHANGELOG.md](CHANGELOG.md).

## Contributing

Lessons from rejections make the skill better for everyone: see [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports are welcome too, with the output of « diagnostic » and without any personal data.

## License

[MIT](LICENSE).
