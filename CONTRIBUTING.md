# Contributing

Thank you for helping. Four ways, from the quickest to the longest.

## 1. Share a lesson from a rejection

After « J'ai eu un refus », the skill writes a short anonymous text: the domain, the company or its sector, the role, what was missing, what was too much, the rule to remember. Open an issue with the **Leçon tirée d'un refus** template and paste it field by field. Remove every name of a person. The issue is public and linked to your GitHub account: if you prefer, give only the sector instead of the company.

Kept lessons go into `corpus/lessons.json` and reach every student of the same domain with the next release (see [corpus/FORMULAIRE.md](corpus/FORMULAIRE.md) for the curation).

## 2. Report a bug

Open an issue with the **Bug** template: what you asked, what Claude did, and the output of « diagnostic » when a PDF did not come out. Never attach your real CV, your `profil.json` or a draft with your data: describe the problem, or reproduce it with one of the fictional students of `essais/`.

## 3. Replay a case

The three students of [essais/](essais/) each hide a trap. Play one in a real claude.ai conversation, following its `scenario.md` message by message, tick its checklist and add what you saw to [essais/JOURNAL.md](essais/JOURNAL.md): the model, the plan (free or paid), the number of `verifier` rounds, the boxes left empty. An empty box is a defect worth a pull request.

## 4. Change the code or the instructions

```
npm test
```

Node 22 or newer; a TeX distribution for the PDF tests (skipped without one).

House rules, most of them enforced by tests:

- No em dash and no en dash anywhere, in code, documents or messages (`lib/test/no-dashes.test.js`).
- What a student reads is in French, with every accent. Code, comments, commit messages and repository documents are in English.
- Fictional people only: `.example` domains and phone numbers like (+33) 6 00 00 00 00.
- A change in `skill/candidature/` that changes behaviour comes with a test, and with a line in [CHANGELOG.md](CHANGELOG.md).
- After any change in `skill/candidature/` or `lib/`, run `npm run plugin` and commit `plugins/candidature/`: a test fails while the plugin copy is stale.
- When an example's draft or the layouts change, run `npm run examples` and commit the new PDFs and previews.

## Releasing

1. `npm test`, then the three replays on each model students use.
2. Bump `metadata.version` in `skill/candidature/SKILL.md` and `version` in `package.json`, and complete `CHANGELOG.md`.
3. `npm run skill`, `npm run plugin` and `npm run guide`.
4. Create the release with `dist/candidature.zip` and `docs/guide/guide-candidature.pdf` attached.
