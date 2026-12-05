# Replay set

Three fictional students, each with a trap. Play them before every release: the unit tests prove the commands, this set proves that the instructions lead Claude to use them.

| Case | Student | What it covers | The trap |
| --- | --- | --- | --- |
| `01-camille-martin` | apprenticeship, embedded software | profile, conditions, CV and letter, contacts, tracking, interview | CV with a past availability, offer that starts a year later, required nationality, a microcontroller she never used |
| `02-huong-nguyen` | internship, FPGA, offer in English | thin profile, English documents, name with Vietnamese letters | dates and duration that differ, two technologies she never used |
| `03-yanis-benali` | final internship, private 5G networks | season advice, spontaneous application, deduced address, alumni, follow-ups, rejection | no offer, so nothing to invent about the company; an address that is not published |

Each folder holds:

- `cv.md`: the CV the student attaches;
- `offre.md`, `offer.md` or `page-*.md`: what the student pastes, or the pages Claude is allowed to « open »;
- `scenario.md`: the messages to send, the student's answers and the checklist of what must happen;
- `profil.json` and `brouillon-piege.json`: a profile and a draft full of typical mistakes;
- `attendu.json`: what `profil`, `conditions` and `verifier` must report on those two files.

## Automatic part

`npm test` runs `lib/test/essais.test.js`: for each case it checks the warnings of the profile, the verdicts of `conditions`, the rules that must refuse the trap draft, the passages that must stay clean, and that `generer` refuses to build.

By hand, from the repository root:

```
node lib/candidature.mjs conditions essais/01-camille-martin/profil.json essais/01-camille-martin/brouillon-piege.json
node lib/candidature.mjs verifier essais/01-camille-martin/profil.json essais/01-camille-martin/brouillon-piege.json
```

## Conversation part

1. Build the zip (`npm run skill`) and install it on the account to test.
2. Open a new conversation in a project that holds no file, and follow `scenario.md` message by message.
3. Tick the checklist. A box that stays empty is a defect of the instructions or of the commands: fix it, add a test, play the case again.

Play each case on every model the students use. On a free plan in December 2026 that means Sonnet 5.5 and Haiku 5.5: instructions that are enough for the larger model can be too thin for the smaller one.

Note for each run: the model, the date, the number of `verifier` rounds, and whether the PDFs were built (`format` is `pdf`) or fell back to Markdown.

## Acceptance on a free account

Three checks cannot be done from this repository and must be done once on a real free account after each release:

1. the zip imports without error;
2. « diagnostic » in a conversation answers with a compiled CV and letter, or with the Markdown fallback;
3. a profile added to the project files is found again in a new conversation.
