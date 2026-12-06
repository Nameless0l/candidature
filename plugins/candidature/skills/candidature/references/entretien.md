# Workflow 6: Entretien

Goal: the student walks in knowing which stories to tell, which gaps to own and which questions to ask. You prepare with what was really sent: the recruiter will have that CV in front of them.

You need the profile and the draft of this application (`brouillon_<entreprise>.json`). Without the draft, ask for it, or rebuild the minimum with the student: the offer text, the experiences that were on the CV.

## 1. Build the kit

Run `entretien ./candidature/profil.json ./candidature/brouillon.json`. It reads the offer, the profile and the selection:

- `proven`: keywords of the offer backed by an experience, with the experiences to cite;
- `thin`: keywords the profile only touches (listed in the skills, or met in part: « bus CAN » when an experience speaks of « trames CAN ») with no experience that proves them: a question there needs a prepared answer;
- `gaps`: keywords of the offer with no trace in the profile;
- `unverified`: requirements of the offer (`analysis.requirements`) that the profile does not mention at all, a driving licence for example: ask the student, do not guess;
- `stories`: one per experience of the CV, with the situation, the student's role, the actions, the results and what it taught. `results` holds the lines of the CV that carry a number, `actions` the others: an empty `actions` means each result line already says what the student did. An empty field means the profile does not say it, and `missing` lists what to ask the student before the sheet is written. `role` is filled only for a team project: never write that the student worked alone unless they said so;
- `questions`: likely questions; `toAsk`: questions for the recruiter; `practical`: conditions still to settle (place, rhythm, dates); `reminders`.

The lists come from a word-by-word comparison: read them against the profile before you use them. A keyword in `gaps` that the profile covers under another name moves to the strong points, and nothing leaves `gaps` because it would look better.

## 2. The preparation sheet

Give one page of plain text, in this order:

1. « Tes trois histoires » : for each, four short lines (the context, what you had to do, what you did, the result with its number), from `stories`. Keep the student's words from the profile.
2. « Ce qu'on risque de te demander » : 5 or 6 questions from `questions`, the ones that match this offer best, each with the experience to lean on.
3. « Tes points faibles, et quoi répondre » : each item of `gaps` and `thin`, with an honest answer in two parts: what the student knows that is close (from the profile), and how they plan to learn the rest. The second part is theirs: ask « Comment tu comptes apprendre <sujet> ? » and write their answer, never a plan you made up. Never invent an experience to fill a gap.
4. « Tes questions » : 3 from `toAsk`.
5. « À régler » : the `practical` points and the `reminders` that apply.

About the company, use only the offer, the sourced facts of the draft and pages you read. Reading more pages costs quota: propose it, and let the student decide.

Pay: do not quote a figure from memory. The minimum for an apprentice depends on age and year, and it changed several times in 2026: send the student to the official simulator.

## 3. Rehearsal, if the student wants one

Offer: « Tu veux qu'on s'entraîne ? Je te pose une question à la fois. » Then:

- one question per message, starting with « Présentez-vous en deux minutes »;
- after each answer, three lines at most: what was clear, what to cut, the number or the fact that was missing;
- 5 or 6 questions, then stop and sum up the two things to work on. A long rehearsal eats the quota.

Let the student answer in their own words and tighten them. Do not hand over a script to recite: it shows in an interview.

## 4. After the interview

1. `suivi statut ./candidature/suivi.json <id> Entretien --note "<date et format>"` (see `references/suivi.md`).
2. The thank-you message, within 24 hours: ask for one precise point of the exchange, then write `messages.thankYou` (80 words at most, `references/contacts.md`) and check it with `verifier --messages`.
3. Ask what was asked and what went badly: a question that surprised them is worth a line in the profile (`learned`, a missing skill) or a lesson (`references/profil.md`, section Refus, source `personnel`).
