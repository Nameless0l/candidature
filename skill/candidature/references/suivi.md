# Workflow 5: Suivi

Goal: the student always knows what was sent, what is waiting and what to follow up today. Everything is in `suivi.json`, kept in the project like the profile. The file is created by the first `suivi ajouter`.

## When the student says an application was sent

1. Run `suivi ajouter ./candidature/suivi.json ./candidature/profil.json ./candidature/brouillon.json`.
   - Sent on an earlier day: add `--date JJ/MM/AAAA`.
   - Large group or spontaneous application: add `--relance 14`, the first follow-up then waits 14 days instead of 10.
2. From the answer, tell the student the follow-up date (`due.later`, always a working day) and how many applications are open (`summary`).
3. Share the new `suivi.json` and the draft: the command wrote the sending date in the file named by `draft`, copy it into the output folder (`./candidature/sortie/`) under the name given by `shareAs` (`brouillon_<entreprise>.json`). « Remplace ces deux fichiers dans ton projet. »
4. Do not ask whether the student keeps a spreadsheet: give the `tsv` field of `row` in a code block after « Si tu tiens un tableau : », « Colle cette ligne dans la première ligne vide de ton tableau. » No spreadsheet yet and they want one: give the `tsv` field of `table` from `suivi liste`, « Crée un Google Sheet vide et colle en A1. »

## When the student asks where things stand

Run `suivi liste ./candidature/suivi.json` and answer in three short blocks, no table:

- the count by status (`summary`);
- what to do today (`due.now`): each line is a `message` ready to relay, and `late` says how many days it has been waiting;
- what comes next (`due.later`), with the dates.

For each follow-up that is due, offer to write it (workflow 4: `followUp` for the first, `followUp2` for the second and last). When `due.now` says « classe la candidature », two follow-ups got no answer: propose the status « Sans réponse ».

Suggest once: « Reviens une fois par semaine avec ton suivi : je te dis quoi relancer. »

## When something changes

Run `suivi statut ./candidature/suivi.json <id> <statut> --note "<une ligne>"`. The `id` is in `applications` (for example `2026-12-07-nexatek_robotics`). Accents and capitals do not matter. A new application starts as `Envoyée`. Add `--date JJ/MM/AAAA` when the event happened on another day: a follow-up sent yesterday is recorded yesterday, and the next date is counted from there.

Once an application is in `suivi.json`, that file is the source for its status and its follow-ups: the `state` of the draft is not updated after the sending.

| Status | When | Then |
| --- | --- | --- |
| `Relancée` | the student sent a follow-up | recorded with its date; two at most, the command refuses a third |
| `Entretien` | an interview is scheduled or done | workflow 6 (`references/entretien.md`), then the thank-you message |
| `Refus` | a rejection | workflow 7 (`references/profil.md`, section Refus) |
| `Acceptée` | an offer accepted | congratulate, then propose to close the other open applications politely |
| `Sans réponse` | two follow-ups without an answer | nothing more to send |
| `Abandonnée` | the student withdraws | nothing more to send |

After every change, share the new `suivi.json`: « Remplace l'ancien dans ton projet. »

## Spreadsheet

`suivi.json` is the reference. A spreadsheet is a comfortable copy, with these 12 columns: Entreprise, Intitulé du Poste, Priorité (1-3), Lien de l'offre, Source, Date Candidature, Statut, Contact RH, Date Relance, Docs envoyés, Contrat, Contacts RH directs.

- Paste: `table.tsv` of `suivi liste` holds the header and every application, to paste in A1 of an empty sheet. `ligne ./candidature/profil.json ./candidature/brouillon.json` gives one row without a tracking file, and `ligne --entetes` the header row.
- Connector: if a Google Sheets tool is available in this conversation and the student asks you to update their sheet, read the range first, show what you will write, wait for their yes, then write the table. If the tool is missing or refuses, fall back to pasting. Never treat the sheet as the only copy.
