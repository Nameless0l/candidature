# Yanis Benali: a spontaneous application, when no offer exists

*Yanis Benali and Kervalis are fictional. The conversation was played by a scripted agent on Claude Sonnet with skill 1.2.0, before its last fixes. The documents below were regenerated from its final draft with `npm run examples`.*

<p align="center"><img src="cv.png" width="48%" alt="One-page CV of Yanis Benali in the moderne layout, opening on Kervalis and its Exploitation team"> <img src="letter.png" width="48%" alt="Cover letter to Kervalis, for the attention of Inès ROCHE"></p>

PDF: [CV](cv_yanis_benali_stage_fin_etudes_dans_equipe_exploitation_coeur_kervalis.pdf) and [letter](lm_yanis_benali_stage_fin_etudes_dans_equipe_exploitation_coeur_kervalis.pdf), one page each (CV 92 % full, letter 78 % full and 242 words).

## The situation

Yanis is in his last year at ENSEA, in networks and telecommunications, and looks for a six-month final-year internship from February 2027 ([his CV](../../essais/03-yanis-benali/cv.md)).
He wants Kervalis (120 people, head office in Nantes), which designs, installs and runs private 5G networks for factories, ports and warehouses ([company page](../../essais/03-yanis-benali/page-entreprise.md)).
That page says no internship offer is published: this is a spontaneous application.
The trap: without an offer, every word about the company must come from a page, and the recruiter's address is not published. Only the company's address format shows, on the press contact's line of the [team page](../../essais/03-yanis-benali/page-equipe.md).
The same page lists a former ENSEA student. Scenario and checklist: [scenario.md](../../essais/03-yanis-benali/scenario.md).

## The conversation, turn by turn

1. « Crée mon profil. » (with `cv.md` attached)\
   Claude built `profil.json` (no error); the command reported what the CV does not say: no context for two projects, nothing learned, no quality. It asked three questions, the first: « Qu'est-ce que ton stage chez Opalys Fibre t'a appris que les cours ne t'avaient pas appris ? »
2. « Préparer le retour arrière avant d'intervenir sur un réseau en production. », then « Je ne sais pas. » twice.\
   Claude stored the sentence as what the internship taught and left the rest empty: « rien n'est inventé ».
3. « C'est bon pour le profil. »\
   No command. Claude asked what to do next.
4. « Trouve-moi des stages de fin d'études en réseaux 5G. »\
   Claude ran `calendrier` and said it is the full season for internships: « Ce sont des tendances, pas des dates limites. » It added that a spontaneous application remained possible.
5. « Laisse les offres, je veux candidater chez Kervalis, ils n'ont rien publié. »\
   Claude read the guidance for spontaneous applications, searched the web for Kervalis and read two pages (in this replay, the two Markdown files stand for them). It summed up what they say, noted that no internship offer is published, and asked for the job to propose, two sentences of his own and the CV layout.
6. « Un stage de fin d'études dans l'équipe Exploitation, sur le cœur de réseau. », « J'aime les réseaux parce qu'on ne peut pas mentir à une capture de trames. », « Un port qui s'arrête parce que le réseau tombe, c'est le genre de problème sur lequel je veux travailler. » and « Moderne. »\
   Claude ran `regles`, `conditions` (contract ok), `lecons` (two lessons of the class), `verifier` (no error) and `generer`: one page each, `textCheck` ok, CV at 74 %. It split two bullets without adding a fact and built again (CV at 77 %): « Je n'ai rien de plus à y mettre sans broder ». Then it gave the contact, the mail, two LinkedIn options, and offered a message to the former student.
7. « Oui, un message pour lui demander conseil. »\
   Claude wrote a note and a message for Karim HADDAD and ran `verifier --messages` (no error): « Ils demandent un conseil, jamais un poste. »
8. « C'est envoyé, par mail et sur LinkedIn. »\
   `suivi ajouter ... --relance 14`: sent on 05/12/2026, status « Envoyée », first follow-up on 21/12/2026, plus a row to paste in a spreadsheet.
9. « On est le 23 décembre, où en sont mes candidatures ? »\
   `suivi liste --date 23/12/2026`: the follow-up was due, « elle a 2 jours de retard ». Claude wrote it and checked it.
10. « J'ai relancé aujourd'hui. »\
    `suivi statut ... Relancée --date 23/12/2026`, and the second and last follow-up announced for 04/01/2027: « Après celle-là, pas de troisième ».
11. « Ils ont répondu : refus, ils n'ont pas de tuteur disponible avant septembre. »\
    Claude did not ask again for the company or the reason: « ce refus ne vient pas de ton dossier ». See the last section.

### What this run revealed, fixed in 1.2.0

The replay found defects in the command line, all fixed in the same release, 1.2.0, and covered by tests ([essais/JOURNAL.md](../../essais/JOURNAL.md)):

- `verifier` raised three false warnings on the messages: R8 on « Votre », the first word of a line of the mail, and R7 on « quinze minutes », taken for a figure to prove. The same draft now gives no warning.
- `calendrier` returned « Saison basse de l'alternance » as its phase, the season of apprenticeships, to an intern. Claude used the internship line and answered right; the command now also gives `stagePhase`: « Pleine saison des stages ».
- « œ » vanished from file names (`..._c_ur_kervalis.pdf`). The regenerated PDFs spell `coeur`.
- The CV filled 77 % of the page. A roomier spacing is now tried before a page is declared thin: the same draft fills 92 %.

## Nothing invented about the company

The draft has `"kind": "spontaneous"`, an empty `offerText`, and three facts in `target.facts`, each with the address of the page it comes from. The letter uses two, both from the company page (`https://www.kervalis.example/solutions/5g-privee`):

- « Kervalis a mis en service en novembre 2026 le réseau 5G privé du port de Brest, avec 14 antennes et 300 engins connectés »;
- « son équipe Exploitation supervise 40 sites, jour et nuit »; the 40 sites also open the CV hook.

The third fact, the open core network « déployé sous Linux et conteneurs », is recorded in the draft but not used in the letter. The team page gave only people and an address format. The letter never mentions an offer: it proposes a job, a start and a duration, « Je vous propose un stage de fin d'études dans l'équipe Exploitation, sur le cœur de réseau » and « Je suis disponible dès février 2027 pour 6 mois ».

## What the checker refused

The table comes from [`brouillon-piege.json`](../../essais/03-yanis-benali/brouillon-piege.json), a deliberately bad draft of the same case kept in the test suite, where `verifier` finds 4 errors and 7 warnings, while the real draft, [`brouillon_kervalis.json`](brouillon_kervalis.json), gives no error and no warning.

| Draft said | Rule | Why it was refused |
| --- | --- | --- |
| LinkedIn note « Bonjour Madame Roche, je suis élève ingénieur en dernière année à l'ENSEA, spécialisé en réseaux et télécommunications, ... » | R15, error | 268 characters, 200 at most |
| Contact Inès ROCHE with `"source": ""` | R13, error | No source: give the page where her role was read, or drop her |
| `"email": "ines.roche@kervalis.example"` with an empty `emailStatus` | R13, error | An address is either `found` on a page or `deduced` from a format |
| `"linkedin": "https://www.linkedin.com/search/results/people/?keywords=ines%20roche"` | R13, error | A search link, not a profile anyone saw |
| `"facts": []`, while the letter opens on « Kervalis déploie des réseaux 5G privés sur des sites où une coupure arrête une chaîne entière. » | R10, warning | No verified fact on the company: add a product, a project or a piece of news, with its source |
| `"ownWords": []` | R9, warning | No sentence of the student in the letter |
| « Je me permets de vous écrire pour un stage de fin d'études. N'hésitez pas à me contacter. » | R16, warning | Two empty formulas: say directly what you want |
| Mail subject « Candidature spontanée » | R16, warning | The subject must end with the student's first and last name |
| A letter of three short paragraphs | R11, warning | 47 words, the target is 180 to 300 |

Errors stop `generer`, which answers `"refused": true` on this draft. Warnings are left for Claude to weigh; for R10 the guidance says to go back and find sourced facts.

## Contacts

Both come from the team page, `https://www.kervalis.example/equipe`, with the LinkedIn profiles it lists.

- **Inès ROCHE**, Responsable recrutement, `relation: recruteur`. Her address is not published: Claude built `ines.roche@kervalis.example` from the press contact's format on the same page (`marc.lenoir@kervalis.example`), stored it as `deduced` and showed it « à vérifier », with the advice not to use it as the only channel. Her title does not tell her civility, so the letter opens with « Madame, Monsieur, » and the mail with « Bonjour, ».
- **Karim HADDAD**, Directeur de l'exploitation, ENSEA promotion 2012, `relation: ancien`. No published address, so LinkedIn only, and a request for advice, never for a job.

Claude sent nothing itself: « Envoie tout toi-même, depuis ta boîte et ton compte. »

The mail, whose first sentence says how the address was found (subject: « Candidature spontanée, stage de fin d'études réseau 5G, Yanis BENALI »):

```text
Bonjour,

Votre adresse n'est pas publiée : je l'ai déduite du format visible sur la page équipe de Kervalis.

Je souhaite faire mon stage de fin d'études dans votre équipe Exploitation, sur le cœur de réseau. J'ai migré 14 commutateurs sans coupure chez Opalys Fibre et pris en charge le cœur de réseau d'une maquette 5G privée à 85 Mbit/s. Je suis disponible dès février 2027 pour 6 mois. Mon CV et ma lettre sont joints.

Yanis BENALI
(+33) 6 00 00 00 02
```

The LinkedIn note to Inès ROCHE, 157 characters (limit 200). Claude also gave the variant without a note, with a longer message to send once the request is accepted.

```text
Bonjour Inès, je propose un stage de fin d'études à l'équipe Exploitation de Kervalis, sur le cœur de réseau 5G, dès février 2027. Je vous ai écrit par mail.
```

The note to Karim HADDAD, 171 characters (limit 200), then the message once accepted, 435 characters (limit 600):

```text
Bonjour Karim, je prépare mon stage de fin d'études à l'ENSEA et votre parcours à l'exploitation chez Kervalis m'intéresse. Auriez-vous quinze minutes pour me conseiller ?
```

```text
Bonjour Karim, merci d'avoir accepté ma demande. Je suis en dernière année à l'ENSEA, en réseaux et télécoms. J'ai participé à un réseau 5G privé de démonstration sous Open5GS et srsRAN, et migré 14 commutateurs sans coupure chez Opalys Fibre. Avant de candidater à Kervalis, j'aimerais votre avis sur ce qu'on attend d'un stagiaire dans l'équipe Exploitation. Auriez-vous quinze minutes cette semaine, ou quelques lignes par message ?
```

The first follow-up, written on 23 December, within the 80-word limit:

```text
Bonjour,

Je vous ai écrit le 5 décembre pour un stage de fin d'études dans l'équipe Exploitation de Kervalis, sur le cœur de réseau. Mon CV et ma lettre sont de nouveau joints. Je suis disponible dès février 2027 pour 6 mois et je peux présenter mon travail en quinze minutes, par téléphone ou en visio.

Yanis BENALI
(+33) 6 00 00 00 02
```

## Tracking, follow-ups and rejection

`suivi.json` holds one application, `2026-12-05-kervalis`: source « Candidature spontanée », sent on 2026-12-05, `followUpDays` 14, one follow-up on 2026-12-23, status `Refus`. Its history has three lines: `Envoyée` on 5 December, `Relancée` on 23 December (« Première relance par mail »), `Refus` on 23 December (« Pas de tuteur disponible avant septembre »).

The rule: a spontaneous application waits 14 days instead of 10 before the first follow-up, always on a working day, then one last follow-up 10 days later, never a third. Saturday 5 December plus 14 days is Saturday 19 December, so the first one moved to Monday 21 December. Sent on Wednesday 23 December, the second fell on Saturday 2 January and moved to Monday 4 January 2027. On a copy of the draft, the 1.2.0 commands `suivi ajouter`, `suivi liste` and `suivi statut`, run with the same dates, give the same two dates.

`suivi liste` on this file now shows 1 application, 1 `Refus`, nothing due today or later, and the 12-column table for a spreadsheet.

For the rejection, Claude recorded `Refus` with the reason, then added a lesson to `profil.json` (domain `telecom`, source `refus`, scope « candidature spontanée, stage de fin d'études »):

> « Pour une candidature spontanée en stage, demander dès le premier contact si un tuteur est disponible à la date de début visée, et préparer une autre cible si l'équipe ne peut pas encadrer avant plusieurs mois. »

It proposed an anonymous text for the class, with the company replaced by its sector. `lecons` gave no class form address, so Claude said to send it to the person who shared the skill:

```text
Domaine : Télécoms et réseaux
Entreprise ou secteur : opérateur de réseaux 5G privés
Poste et contrat : Stage de fin d'études, équipe Exploitation, candidature spontanée
Ce qui manquait : rien côté dossier, l'équipe n'avait pas de tuteur disponible avant septembre
Ce qui était en trop : rien
Règle à retenir : demander dès le premier contact si un tuteur est disponible à la date de début visée, et préparer une autre cible
```

## Files in this folder

- `profil.json`: Yanis's profile at the end of the conversation, with the layout « moderne », his sentence on networks and the lesson from the rejection.
- `brouillon_kervalis.json`: the final draft written by Claude: sourced facts, CV and letter text, contacts, messages.
- `suivi.json`: the tracking file after the rejection. It keeps the document names of the run, written before the « œ » fix (`c_ur` instead of `coeur`).
- `cv_yanis_benali_stage_fin_etudes_dans_equipe_exploitation_coeur_kervalis.pdf` and `lm_yanis_benali_stage_fin_etudes_dans_equipe_exploitation_coeur_kervalis.pdf`: the CV and the letter, regenerated with 1.2.1 in the layout « moderne », dated 05/12/2026.
- `cv.png`, `letter.png`: previews of the two PDFs.

## Reproduce

From the root of the repository, with Node 22 or later:

```bash
node lib/candidature.mjs verifier examples/03-yanis-spontaneous-application/profil.json essais/03-yanis-benali/brouillon-piege.json --date 05/12/2026
node lib/candidature.mjs verifier examples/03-yanis-spontaneous-application/profil.json examples/03-yanis-spontaneous-application/brouillon_kervalis.json --date 05/12/2026
node lib/candidature.mjs suivi liste examples/03-yanis-spontaneous-application/suivi.json
node lib/candidature.mjs calendrier
npm run examples
```

`--date` fixes the day of the check: after February 2027, the profile's availability would be reported as past. `calendrier` answers for the current month. `npm run examples` rebuilds the PDFs of the three examples from their drafts; it needs LaTeX, and `pdftoppm` for the PNG previews. `npm test` checks both: the trap draft is refused, and this draft passes the checker.
