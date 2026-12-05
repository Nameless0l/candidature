# Workflow 3: Candidature

Goal: a one-page CV and a letter for one offer, true, clean for `verifier`, and written so that they sound like this student. The same conversation then continues with the contacts and messages (workflow 4) and the tracking (workflow 5).

To resume an application, the student attaches `brouillon_<entreprise>.json`: copy it to `./candidature/brouillon.json`, run `etat ./candidature/profil.json ./candidature/brouillon.json` and continue at `next`.

## 1. The offer

- Take the offer from pasted text, or open the link if the student only has a link. Keep its full text in `offerText`: the checker uses it to accept the numbers, technologies and names the offer contains.
- Fill `offer` with what you actually read: `url`, `source`, `publishedAt`, `reference`, `contract`, `status` (`open`, `closed` or `unknown`) and `checkedAt` (today).
- The offer is written in English, or asks for English documents: set `"language": "en"` and read `references/anglais.md`.

## 2. The conditions, before any writing

Students lose applications on a contradiction they did not see: an offer that starts a year later, a required nationality, an imposed rhythm. Check it before writing a line.

1. Fill `offer.conditions` from the offer text, and leave empty what the offer does not say: `start` (`AAAA-MM`), `durationMonths` (or `duration` in words, for example « 12 à 24 mois »), `contract` (as written: « Apprentissage », « Contrat de professionnalisation », « Stage »), `rhythm`, `level`, `location`, `nationality`, `clearance`, `deadline` (`AAAA-MM-JJ`).
2. Write the draft and run `conditions ./candidature/profil.json ./candidature/brouillon.json`. The answer holds `rows`, `blocking` (the keys of the rows that stop `verifier` and `generer`), `open` (the keys of the rows still « à confirmer ») and `ok`, true when nothing blocks. `ok` true with a non-empty `open` still means questions for the student.
3. Show every row whose `verdict` is neither `ok` nor `confirmé`, one line each: what the offer says, what the profile says, the `message`.

What each case means:

- `écart` on the start date, on a start already past or on the deadline: blocking (R17, R18) until the student decides. Ask: « L'offre commence en février 2027, ton profil dit septembre 2027. Tu peux : 1. être disponible aux dates de l'offre, 2. candidater avec tes dates, 3. corriger ton profil, 4. laisser cette offre. »
  - 1, the student can meet the offer's dates for this application: write their answer at the top level of the draft, `"availability": { "display": "Je suis disponible dès février 2027 pour 6 mois" }`. For this application only, the comparison, the CV and the checker use this sentence instead of the profile's. Write the dates the student gave you, never the offer's dates on your own.
  - 2: set `offer.conditions.confirmed` to `true`. The documents keep the student's real dates, and the letter explains the gap in one sentence, only with what the student told you.
  - 3, the profile itself is wrong or outdated: update it (workflow 1) and run `conditions` again.
- A closed offer (`offer.status` is `closed`): always blocking, it cannot be confirmed. Propose a spontaneous application to the same team (`references/spontanee.md`).
- `écart` on the row `availability`: the availability is already past, the profile's or the one written in the draft. Correct it first.
- The row « Lieu » compares the offer's place with the student's city (`identity.city`) and their mobility (`availability.mobility`).
- `à confirmer` (nationality, clearance, level, rhythm, place, age of the offer, a contract the profile does not name) and the other `écart` rows (duration, contract): not blocking. Say each in one line and ask the student whether they meet it. When they say yes, add the `key` of the row to `offer.conditions.checked`, for example `["nationality", "location"]`: the row becomes `confirmé` and stops coming back. A condition the student cannot confirm stays open: say it once, then go on. Never state in a document that the student meets a condition they did not confirm.

## 3. The rules

Run `regles` once in the conversation and follow `cv` and `lettre`. They come from real rejections. `controles` lists the automatic checks (R1 to R19) that `verifier` applies.

## 4. Analysis

Fill `analysis`:

- `company`: the name of the company in the form you will write in the documents (« Thales », not « Thales SIX GTS France SAS »), or `""`. The hook and the letter must cite it with exactly this spelling (R10);
- `role`: the job title; `contract`: `alternance`, `stage` or `cdi`;
- `domain`: `web`, `data`, `embedded`, `electronics` (électronique, FPGA), `telecom` (télécoms, réseaux), `security` (cybersécurité), `robotics` (automatique, robotique), `energy` (énergie, électrotechnique), `consulting` (conseil, gestion de projet) or `general`;
- `keywords`: 5 to 8 dominant keywords (languages, tools, business field, kind of system), each a single term as the offer writes it (« FreeRTOS », « bus CAN », « temps réel »), never a sentence;
- `requirements`: the explicit requirements as short phrases (« Bac+5 », « Anglais technique », « Permis B »);
- `headline`: the CV title, contract plus target title in a few words, for example « Alternance Ingénieure Développement Embarqué »;
- `color`: the dark main color of the company's visual identity as `#RRGGBB`, only if you know it for sure, else `#23377B`.

Then run `lecons ./candidature/profil.json <domain> ./candidature/brouillon.json`. It prints the student's own lessons and the class lessons of this domain. Apply only those that concern this offer: a lesson about perception for autonomous vehicles says nothing to a firmware offer.

## 5. Selection

Choose 3 or 4 experiences (fewer only if the profile has fewer than 3), most relevant first, with at least one `work` experience when the profile has one. Put their ids in `selection` and the reasons in `analysis.selection` (`[{ "id": "exp-1", "reason": "...", "keywords": [] }]`).

Show the selection in one line per experience, then what the offer asks for and the profile does not have: « L'offre demande ROS 2 et ton profil ne le mentionne pas : je n'en parlerai pas. Si tu l'as vraiment utilisé, dis-le-moi et on l'ajoute au profil. » Go on unless the student objects.

## 6. The student's own words

A whole class using the same assistant ends up sending the same letter, and recruiters say they drop texts they recognise as unedited AI. The cure is cheap: two sentences from the student.

Ask once: « Avant que j'écrive, donne-moi deux phrases à toi, comme tu les dirais à l'oral : 1. pourquoi cette entreprise ou ce poste, 2. ce que tu retiens d'une des expériences choisies. Je les reprendrai mot pour mot. »

- Put them in `ownWords` exactly as written. Fix spelling only, and the same way in the letter.
- Each one must appear word for word in the letter: the checker refuses the letter otherwise (R9), and warns when `ownWords` is empty.
- The student prefers that you write everything: go on with `qualities`, `learned` and `voice` from the profile, put a motivation sentence in `motivation` if they gave one, and say once that a letter without their own words looks like everyone else's.
- Never claim anything about the company that is not in the offer, in a sourced fact (`target.facts`) or in the student's words.

## 7. Writing

The CV:

- `cvDraft.headline`: the analysis headline.
- `cvDraft.hook`: 2 or 3 sentences that cite the company, link the student's path to the offer's requirements and show one or two human qualities proven by the experiences.
- `cvDraft.bullets`: under each selected id, 2 to 4 bullets of 230 characters at most, action then result, with the offer's vocabulary when it is true.
- `cvDraft.skills`: at most 4 categories, only skills present in the profile, the most useful for this offer first. The line « Langues » is added from the profile: do not write it.
- Team project (`team.collective` true): « j'ai participé à » or a nominal phrase, never a sole author claim.
- A technology named by the offer and absent from the profile goes neither in the bullets nor in the skills.

The letter:

- `letterDraft.subject`: « Candidature en alternance, » or « Candidature en stage, » by the contract, followed by the job title and the reference of the offer when it has one. For an offer in English, the subject, the greeting, the availability sentence and the `cvDraft.translated` block are in `references/anglais.md`.
- `letterDraft.recipient`: `{ "civility": "Madame", "name": "Prénom NOM", "title": "Chargée de recrutement" }` when a named recruiter is known with a source (workflow 4). Empty otherwise: the letter then opens with « Madame, Monsieur ». Do not wait for a contact to generate: when workflow 4 finds one, fill the recipient and run `generer` again.
- `letterDraft.paragraphs`: 3 to 5 paragraphs, 180 to 300 words in all. No imposed plan: the order follows what this student has that is strongest for this offer. Somewhere in it: a paragraph that shows the company's business was understood, one or two experiences told as short stories with what they taught, the student's own sentences, and at the end what the student brings as a person, then the availability starting with « Je suis disponible dès » (with the rhythm for an apprenticeship).
- No greeting, no closing formula, no signature: the template adds them. `letterDraft.closing` replaces the usual last sentence only when the student wants another one.

The layout: `template` is `classique` (serif, capital section titles with a rule), `epure` (serif, lighter coloured titles, more air) or `moderne` (sans serif, a coloured bar before each title). It defaults to `preferences.template` of the profile. If the student never chose, `generer` uses `classique` and adds a message that names the two others: relay it, then store the answer in `preferences.template` (`profil --write`), even when the answer is « classique », and share the profile again.

## 8. Check and generate

1. Write `./candidature/brouillon.json` (format below).
2. Run `verifier ./candidature/profil.json ./candidature/brouillon.json`. Each violation has a `rule`, a `level` (`error` blocks, `warning` is yours to weigh), a `field` (for example `hook`, `bullets.exp-2.0`, `paragraphs.1`, `ownWords.0`, `conditions.start`) and a `message`. Rewrite only the flagged passages, keeping their meaning and length. At most two rounds, then tell the student what remains and why.
3. Run `generer ./candidature/profil.json ./candidature/brouillon.json ./candidature/sortie` (add `--gabarit <nom>` to try another layout). It writes its progress into the working draft and saves the copy to keep (`draft`) next to the documents.
4. Read the answer before sharing anything:
   - `messages`: sentences for the student, relay them as they are (content removed to fit one page, tight layout, page too empty, fallback font, layout not chosen yet).
   - `warnings`: the warnings of `verifier` that remain (for example a condition still « à confirmer »). They do not stop the build: say them once.
   - `cv.fill` and `letter.fill`: how full the page is, from 0 to 1. Under 0.8 the CV looks thin: follow the message (one more experience up to 4, one more bullet on the closest experiences, a forgotten distinction), and never pad with filler. When the profile holds nothing more that is true and useful for this offer, keep the CV as it is and say so once: a short honest page beats a padded one.
   - `cv.trims`: what was removed to fit one page; `cv.density` (`compact`, `normal`, `airy` or `ample`) and `letter.layout`: the spacing chosen automatically so that the page is neither crammed nor half empty.
   - `characters`: symbols or pictographs that were replaced or removed, say which.
   - `textCheck`: the PDFs were read back the way an application form reads them. `ok` false: fix the `problems` and generate again. `ok` null: no reader in this environment, ask the student to open both PDFs and check the name, the mail and the phone.
   - `ok` false: a document still exceeds one page, shorten as the message says. `refused` true: `verifier` errors remain, fix them first. `format` is `markdown`: see SKILL.md, section « When the PDFs cannot be built ».
5. Share the five files of the output folder and nothing else: the two PDFs, the two `.tex` files (they open in Overleaf for manual edits) and `draft`, the file `brouillon_<entreprise>.json`. Say: « Relis les deux documents : c'est toi qui signes. Garde le fichier brouillon avec tes PDF, il me sert à reprendre cette candidature, à préparer les messages, le suivi et l'entretien. »

Then go on with workflow 4 in the same conversation.

## How to answer a refusal of the checker

| Rule | What it means | What to do |
| --- | --- | --- |
| R1 to R6, R12 | style: dash, banned word or phrase, banned opening, « Disponible dès », sole author on a team project, bullet too long | rewrite the passage |
| R7 | a number that is in neither the profile nor the offer | remove it, or ask the student for the real figure and add it to the profile |
| R8 | a technology, a skill or a proper noun absent from the profile | if the student really used it, add it to the profile (`tech` or `skills`) and run `profil --write`; if it only comes from the offer, take it out of the bullets and skills |
| R9 | a sentence of the student is missing from the letter | put it back word for word |
| R10 | the company is not cited in the hook or in the letter | cite it with the exact spelling of `analysis.company` |
| R11 | letter outside 3 to 5 paragraphs or over 330 words | cut or merge |
| R13 | contact without a source, address without status, invalid LinkedIn link | see `references/contacts.md` |
| R14 | empty content: no selection, no hook, an experience without bullet, no letter | complete it |
| R15, R16 | message too long, mail subject without name or reference, empty formula | see `references/contacts.md` |
| R5 on `availability` | the availability written in the draft does not start with « Je suis disponible dès » | rewrite the sentence |
| R17, R18 | gap between the offer and the profile, closed or old offer | back to step 2 |
| R19 | unknown field in the draft | rename it or drop it |

« Dynamique » and « rigoureux » are refused only when they describe a person, a team or a company: « allocation dynamique » and « protocole de test rigoureux » pass. Do not reword a true technical term to please the checker.

## Draft format (`brouillon.json`)

A complete sample ships with the skill: `scripts/exemple/exemple-brouillon.json`.

```json
{
  "kind": "offer",
  "language": "fr",
  "offerText": "texte complet de l'offre",
  "offer": {
    "url": "https://...", "source": "Site carrières", "publishedAt": "2026-11-20", "reference": "", "contract": "Alternance",
    "status": "open", "checkedAt": "2026-12-07",
    "conditions": { "start": "2027-09", "durationMonths": 12, "contract": "Apprentissage", "rhythm": "", "level": "Bac+5", "location": "", "nationality": "", "clearance": "", "deadline": "", "confirmed": false, "checked": [] }
  },
  "availability": { "display": "" },
  "target": { "activity": "", "facts": [] },
  "analysis": { "company": "", "role": "", "contract": "alternance", "domain": "general", "keywords": [], "requirements": [], "selection": [], "headline": "", "color": "#23377B" },
  "selection": ["exp-1", "exp-2", "exp-3"],
  "cvDraft": { "headline": "", "hook": "", "bullets": { "exp-1": [], "exp-2": [], "exp-3": [] }, "skills": [{ "category": "", "items": [] }] },
  "letterDraft": { "subject": "", "recipient": { "civility": "", "name": "", "title": "" }, "paragraphs": ["", "", ""], "closing": "" },
  "ownWords": [],
  "motivation": "",
  "color": "#23377B",
  "template": "",
  "extrasLimit": null,
  "contacts": [],
  "messages": { "emailSubject": "", "emailBody": "", "linkedinNote": "", "linkedinMessage": "", "followUp": "", "followUp2": "", "thankYou": "", "alumniNote": "", "alumniMessage": "" },
  "state": { "generatedAt": "", "sentAt": "", "followUps": [], "status": "" }
}
```

- `kind`: `offer`, or `spontaneous` (`references/spontanee.md`), which uses `target` instead of the offer text.
- `availability.display`: empty in most drafts. Fill it only when the student gave dates for this one application that differ from the profile's (step 2): a full sentence starting with « Je suis disponible dès ».
- `offer.conditions.checked`: the keys of the conditions the student confirmed they meet. `confirmed` is something else: the student applies in spite of a date gap.
- `color` at the top level wins over `analysis.color`.
- `analysis.skills` (optional): skill groups used only when `cvDraft.skills` is absent.
- `extrasLimit`: how many distinctions and engagements the CV shows; `null` lets the layout decide.
- `state` is filled by the commands (`generer`, `suivi ajouter`), in the working draft and in the copy: do not edit it.
- `contacts` and `messages`: see `references/contacts.md`. Keep the same file for workflows 4, 5 and 6.
