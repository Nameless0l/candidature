# Changelog

## Unreleased

- The skill is also a Claude plugin, in `plugins/candidature/`, installed from this repository's Claude Code marketplace: manifest, icon, a README that says what the plugin runs and sends, and the MIT license. `npm run plugin` copies the skill and its scripts into it, and a test fails while the copy is stale or breaks a rule of the directory (file names, sizes, README length).
- The repository is a plugin marketplace for Claude Code: `/plugin install candidature --marketplace Nameless0l/candidature`.

## 1.2.1 (2026-12-05)

The repository is public.

- Letter: « À l'attention de » becomes « À l'attention d' » before a name that starts with a vowel or an h (« À l'attention d'Inès ROCHE »).
- `examples/`: the three replayed students, with their conversation, what the checker refused, the conditions, the messages, the tracking and the PDFs. `npm run examples` rebuilds the documents, and `npm test` checks that every example draft still passes the checker.
- An English README with a French version, a contributing guide, issue templates for bugs and for lessons from rejections, continuous integration on Node 22 and 24, and the MIT license.
- The first version without a skill moved to `legacy/`.

## 1.2.0 (2026-12-05)

Result of the audit of 4 December 2026 (`travail_claude/audit_atelier_candidature_2026-12-04.md` in the author's notes). Profiles and drafts written by 1.0.0 still load: `profil --write` upgrades a profile to schema 2.

### New name

The skill is now called `candidature` (it was `atelier-candidature`). It is shared as two files, `candidature.zip` and `guide-candidature.pdf`, with no workshop around it. The command is `scripts/candidature.mjs` and the working folder `./candidature/`. claude.ai sees a new skill: remove the old one before importing this one.

### The offer is confronted with the student

- New command `conditions`: start date, duration, contract, level, rhythm, place, nationality, clearance, deadline, status and age of the offer, compared with the profile.
- `verifier` and `generer` refuse a draft whose start date differs, whose start or deadline is past, or whose offer is closed (R17, R18), until the student confirms the gap. A closed offer cannot be confirmed.
- The profile gains `availability.rhythm`, `availability.level`, `availability.mobility` and an optional `identity.workRight`. An availability already past is reported.

### The checker controls what « invent nothing » promised

- Technologies, skills and proper nouns are checked against the profile and the offer (R8). A technology named only by the offer is refused in bullets and skills.
- « Dynamique » and « rigoureux » are refused only when they describe a person, a team or a company. Feminine forms of the banned openings are covered, and the check runs sentence by sentence.
- Numbers inside technology names (IPv6, Cortex-M7, Bac+5) are no longer reported; numbers written in words are.
- Letter: 3 to 5 paragraphs, 330 words at most, company cited (R10, R11). Messages: every limit of the references is enforced (R15), and the mail subject must carry the name and the reference (R16).
- A contact without a source, an address without status and a LinkedIn link that is not a profile are refused (R13).
- A CV without any selected experience is refused (R14).
- Rule numbers are the same in `regles` and in `verifier`.

### Documents

- Three CV layouts (`classique`, `epure`, `moderne`), a real bottom margin, no icons, no page number, PDF title and author filled, hyphenation off, title, organisation and dates on one line of text.
- `generer` returns the fill ratio of each page with advice, tightens a dense CV before trimming it, tightens a long letter and says clearly when it still exceeds one page.
- Characters that used to break the build are normalised or replaced with a message: narrow no-break space, mathematical signs, pictographs, Greek letters. Names with letters outside the usual fonts switch to xelatex or lualatex when present.
- The PDFs are read back at the end of `generer` (`textCheck`): mail glued to another word, missing phone, stray page number, word cut at a line end.
- Without LaTeX, `generer` writes the same content in Markdown for a document export.
- File names are cut at a word, dates use Paris time, a number stays tied to its unit, colons in technical terms keep their spacing.

### Workflows

- One conversation per application: `generer` saves `brouillon_<entreprise>.json`, and `etat` says where an application stands and what comes next.
- The student's own sentences (`ownWords`) go into the letter word for word (R9). The profile gains `qualities`, `voice`, `learned` and a headline.
- Offers: `calendrier` gives the season, the sources that can and cannot be read are named, status and age are two separate checks (30 days first, up to 90 when still open).
- Spontaneous applications (`kind: spontaneous`, sourced facts about the company) and messages to former students.
- English applications (`language: en`, `cvDraft.translated`, English rule set).
- After sending: `suivi ajouter`, `suivi statut`, `suivi liste` keep `suivi.json`, with follow-ups at 10 days (14 with `--relance 14`), on working days that are not French public holidays, a second and last follow-up, never a third.
- `entretien` prepares the stories, the likely questions, the gaps and the questions to ask.
- LinkedIn note at 200 characters, with a variant without note. In Claude in Chrome the assistant no longer acts on LinkedIn: it prepares, the student clicks.
- Ten domains instead of five: electronics, telecom, security, robotics and energy are added. Lessons can carry a `scope` and are served only for the offers they concern.
- The tracking column « Stage » is renamed « Contrat ». `diagnostic` and `version` print the version of the skill.

### Packaging

- The samples are named `exemple-profil.json` and `exemple-brouillon.json`, so a search for the student's profile no longer finds them.
- The description puts its trigger words in the first 200 characters. At 952 characters it imports on claude.ai (checked on 5 December 2026), so one zip is enough.
- Tests check that the documented commands, options, rule codes, limits and JSON examples match the code, and that the zip runs on its own.
- `essais/` holds three replayable cases with their traps, partly automated.

### Fixed after the three replays

The three cases of `essais/` were played from the first message to the last (see `essais/JOURNAL.md`). What they revealed:

- The availability sentence of the profile wins over `start` and `durationMonths`: an edited sentence no longer leaves a stale date behind.
- `conditions` answers `ok`, `blocking` and `open`. `offer.conditions.checked` records the conditions the student confirmed (nationality, clearance, place): the row becomes « confirmé » and stops coming back.
- A draft can carry its own `availability.display` when the student can meet the dates of one offer: the comparison, the CV, the letter and the messages use it for this application only.
- `profil` warns when the headline describes the job sought, or runs over 60 characters: it is printed under the name in the letter.
- The first word of each line of a mail is a sentence start (no more R8 on « Votre » or « Cette »), and the time asked of a contact (« quinze minutes ») is not a figure to prove (R7).
- `entretien`: an empty role when the profile does not say it, `missing` lists what to ask the student, keywords of several words are matched word by word, a technology the profile only touches is « à étayer » rather than absent, and the requirements with no trace in the profile go to `unverified` instead of the gaps.
- R13 warns when a generic mailbox is attached to a person.
- `generer` writes its progress into the working draft as well as into the saved copy, and `suivi ajouter` says which file to share under which name. A draft that cannot be written is saved next to the tracking file.
- File names spell out « œ », « æ », « ß » and barred letters instead of dropping them.
- `calendrier` gives `stagePhase` next to `phase`, so an intern is not told about the season of apprenticeships.
- A thin CV is spread out before it is declared thin: the airy spacing is tried under 80 % of the page, and a roomier one after it.
- The English rules list the openings the checker refuses and settle the spelling: British in Europe.
- The references say where the layout choice is stored, what a headline is, how to greet a contact whose civility is unknown, and that a condition the student has not confirmed is never written as met.
- `profil` warns when the contract sought is missing, and `conditions` then shows the contract of the offer as a row « à confirmer ».
- `generer` reminds the student of the two other layouts until `preferences.template` is set.
- `entretien`: a line of a story sits in `actions` or in `results`, never in both.
- Guidance completed after a second run on Haiku: English subject and spelling, right to work asked when an offer requires it, fields compared by the row « Lieu », folder of the draft copy, `warnings` of `generer`, contacts without web search.

## 1.0.0 (2026-10-07)

First skill: profile, offers, CV and letter in LaTeX, contacts and messages, tracking row.
