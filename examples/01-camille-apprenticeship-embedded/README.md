# Camille Martin: an apprenticeship in embedded software

*Camille Martin and Orbiway Systems are fictional. The conversation was played by a scripted agent on Claude Haiku with the skill 1.2.0, and the documents were regenerated from its final draft with `npm run examples`.*

<p align="center"><img src="cv.png" width="48%" alt="One-page CV of Camille Martin for the embedded software apprenticeship at Orbiway Systems"> <img src="letter.png" width="48%" alt="Cover letter of Camille Martin to Sophie LAMBERT at Orbiway Systems"></p>

PDF, one page each: [CV](cv_camille_martin_ingenieur_developpement_logiciel_embarque_orbiway_systems.pdf) and [cover letter](lm_camille_martin_ingenieur_developpement_logiciel_embarque_orbiway_systems.pdf).

## The situation

Camille is in the engineering cycle of ENSEA, embedded systems, 2025 to 2028. Her [CV](../../essais/01-camille-martin/cv.md) lists a firmware internship at Tilia Instruments, a team line-follower robot and a personal CAN frame analyser.
She answers an [offer](../../essais/01-camille-martin/offre.md) from Orbiway Systems, a maker of inspection drones in Massy: a 12-month apprenticeship in embedded software, reference OW-ALT-2027-03.
The trap: her CV still says « disponible dès septembre 2026 », the offer starts in September 2027, requires the nationality of a European Union country, and names a microcontroller, the STM32H7, that she never used.
In version 1.0.0 of the skill, the documents went out with September 2026 and nobody noticed.
The messages, the student's answers and the checklist are in [scenario.md](../../essais/01-camille-martin/scenario.md). [page-equipe.md](../../essais/01-camille-martin/page-equipe.md) stands for the company's team page.

## The conversation, turn by turn

**1.** « Crée mon profil. », with `cv.md` attached.
Claude found no saved profile, wrote a raw profile from the CV alone and ran `profil`. The command warned that the availability was past, that the rhythm was missing and that no human quality had a proof. Claude asked eight questions in one message, the date first: « Ta disponibilité indiquée (septembre 2026) est passée : quelle est ta disponibilité, et pour combien de mois ? »

**2.** « Septembre 2027, pour 12 mois. J'avais oublié de changer la date. », then the rhythm and the year, the size of her internship team, a lesson (« Chercher une panne avec méthode : relire les traces avant de toucher au code. »), two qualities with a fact each, and « Je ne sais pas. » to the rest.
Claude rewrote the profile with these answers and nothing else (mobility left empty), ran `profil` again to write `profil.json`, and shared it with what is still missing: her role in the robot, the context of the CAN analyser. It also added « CAN » to the analyser's technologies, because the CV names the project « Analyseur de trames CAN ».

**3.** « C'est bon pour le profil. »
No command. Claude asked her to paste the text of the offer rather than have it read the page.

**4.** « Prépare ma candidature pour cette offre. », with the offer pasted.
Claude saved the offer and its conditions in the working draft `./candidature/brouillon.json` and ran `conditions` before writing a word. Date, duration, contract and rhythm matched. Four rows needed her answer, asked one per line: level, location, nationality (« Quelle est ta nationalité ? ») and the administrative inquiry the offer requires.

**5.** « Oui. » for the level and the location (the script had no line for them), « Je suis française. », and « Je ne sais pas. » for the inquiry.
Claude recorded the three confirmations in `offer.conditions.checked` and ran `conditions` again: only the inquiry stayed open. It read the writing rules (`regles`) and past students' lessons (`lecons`), picked the internship, the CAN analyser and the robot, and left out what the offer asks and the profile lacks: « L'offre demande SPI, et ton profil ne le mentionne pas : je n'en parlerai pas. » Then it asked for two sentences in her own words.

**6.** « Ce qui me plaît dans l'embarqué, c'est qu'un bug se voit : le drone dévie, et on ne peut pas tricher avec lui. » and « J'ai appris à défendre une idée sans m'y accrocher quand les mesures donnent raison à un coéquipier. »
Claude wrote the CV and the letter in the draft, with both sentences word for word in the letter. `verifier` found no error on the first round, and one warning: the inquiry still to confirm. `generer` built two one-page PDFs with pdflatex (CV at 85 % of the page, letter of 224 words) and its text check passed. Claude shared the PDFs, the LaTeX sources and `brouillon_orbiway_systems.json`, and said the inquiry was written in no document.

**7.** « Trouve-moi qui contacter et prépare les messages. »
The scripted run had no web search: Claude read `page-equipe.md` in its place. It checked the contacts and messages alone with `verifier` (no error, no warning), regenerated the letter so it is addressed to Madame Sophie LAMBERT, and copied the working draft over `brouillon_orbiway_systems.json`. On Sophie LAMBERT: « Aucune adresse n'est publiée pour elle : passe par LinkedIn ou par le formulaire de l'offre. » It asked Camille to send everything herself, from her own mailbox and account.

**8.** « C'est envoyé. »
`suivi ajouter` created `suivi.json`. Claude gave the follow-up date, 15/12/2026, asked her to replace `suivi.json` and the draft in her project, and gave a row to paste into her tracking sheet.

**9.** « J'ai un entretien jeudi. »
`suivi statut` moved the application to « Entretien », then `entretien` built the material. Before writing the kit, Claude asked six questions, among them « Comment tu comptes apprendre le STM32H7 ? »

**10.** « Non. » (she never used the STM32H7), « En reprenant mon analyseur de trames sur une carte H7 pendant les vacances de février. », and « Je ne sais pas. » to the rest.
Claude wrote the interview kit (excerpt below) and marked « à préciser » what she could not answer.

What went less well in this run, from the [replay journal](../../essais/JOURNAL.md):

- Claude never asked which layout she wanted, and `generer` used the default « classique ». Since then, `generer` repeats the question in its `messages` until `preferences.template` is set.
- `entretien` printed the same lines under `actions` and `results`. A line now sits in one list only.
- `entretien` still lists « tests unitaires » as a gap although her CAN analyser has GoogleTest tests at 85 % coverage: it does not link those words. Claude told her so in the kit.

## What the checker refused

[`brouillon-piege.json`](../../essais/01-camille-martin/brouillon-piege.json) is a deliberately bad draft kept in the test suite; the real draft of this conversation passed `verifier` with no error. Checked against Camille's final profile, the trap draft gets 11 errors, among them:

| Draft said | Rule | Why it was refused |
| --- | --- | --- |
| « Élève-ingénieure passionnée par l'embarqué, je souhaite rejoindre Orbiway Systems. » | R2, R4 | « passionnée » is a banned word, and a sentence may not open on « Élève-ingénieure » |
| « Disponible dès septembre 2026. » | R5 | the sentence must read « Je suis disponible dès » |
| « Portage d'un pilote de capteur inertiel sur STM32H7 vers FreeRTOS » | R8 | STM32H7 comes from the offer, not from her profile |
| « Corruption mémoire isolée en 3 jours, avec 95 % des cas reproduits sur banc. » | R7 | 95 is in neither her profile nor the offer |
| « J'ai développé la régulation PID du robot » | R6, R4 | the robot is a team project of 4, so « j'ai participé à »; the opening « J'ai développé » is banned as well |
| Skill « ROS 2 » | R8 | not in her profile, so it would not be printed |
| « Votre offre correspond exactement ce que vous recherchez chez un profil comme le mien. » | R3 | banned phrase |
| The same letter | R10, R11 | it never names Orbiway Systems, and it has 1 paragraph instead of 3 to 5 |

It also warned, without refusing, that the letter held 14 words instead of 180 to 300 (R11) and no sentence of the student (R9). Against the trap profile kept next to it, still on September 2026, the same command adds two refusals: the start date (R17) and the skill « CAN », not in that profile.

## Conditions checked before writing

`conditions` on the final profile and draft:

| Row | Offer | Profile | Verdict |
| --- | --- | --- | --- |
| Date de début | septembre 2027 | septembre 2027 | ok |
| Durée | 12 mois | 12 mois | ok |
| Contrat | Apprentissage | alternance | ok |
| Niveau | Bac+4 ou Bac+5 | Bac+5, dernière année | confirmé |
| Rythme | 3 semaines en entreprise, 1 semaine à l'école | 3 semaines en entreprise, 1 semaine à l'école | ok |
| Lieu | Massy | Cergy, France | confirmé |
| Nationalité ou droit au travail | Union européenne | (not stored) | confirmé |
| Habilitation | Enquête administrative | (not stored) | à confirmer |

Nothing blocks (`blocking` is empty) and only the inquiry stays open. The nationality was asked, never assumed, recorded as checked in the draft, and printed on no document. With the trap profile still on September 2026, the date row reads « écart » and is listed in `blocking`, and `verifier` refuses the draft (R17): the gap must be shown to the student first.

## Contacts and messages

Both contacts come from the team page ([page-equipe.md](../../essais/01-camille-martin/page-equipe.md), for `https://carrieres.orbiway-systems.example/equipe`), recorded as their `source`:

| Contact | Reached through | Address |
| --- | --- | --- |
| Sophie LAMBERT, Chargée de recrutement et relations écoles | the LinkedIn profile given on the page | none published, none deduced, none written |
| Équipe recrutement, boîte générique publiée sur la page carrières | e-mail | recrutement@orbiway-systems.example, published (`emailStatus` « found ») |

A deduced address would be labelled « à vérifier »; none was deduced here. The generic mailbox stays a contact of its own and is not attached to Sophie LAMBERT (the first 1.2.0 run, on Sonnet, made that mistake; R13 now warns). Thomas GIRAUD, also named on the page with no profile or address, is not in the list.

The e-mail, to the generic mailbox:

> **Objet :** Candidature, Ingénieur Développement Logiciel Embarqué, réf. OW-ALT-2027-03, Camille MARTIN
>
> Bonjour,
>
> Je postule à l'alternance Ingénieur Développement Logiciel Embarqué (réf. OW-ALT-2027-03). Au stage chez Tilia Instruments, j'ai porté un pilote de capteur inertiel vers FreeRTOS et ramené la latence de 12 ms à 3 ms.
>
> Je suis disponible dès septembre 2027 pour 12 mois, sur un rythme de 3 semaines en entreprise et 1 semaine à l'école.
>
> Vous trouverez en pièce jointe mon CV et ma lettre de motivation.
>
> Camille MARTIN\
> (+33) 6 00 00 00 00

The LinkedIn note to Sophie LAMBERT, 163 characters (the limit is 200):

> Bonjour Sophie, je postule à l'alternance Ingénieur Développement Logiciel Embarqué (réf. OW-ALT-2027-03). Un échange avec vous m'aiderait à mieux cerner l'équipe.

The variant without note: send the request empty, then, only once it is accepted, this message:

> Bonjour Sophie, merci d'avoir accepté ma demande. Je postule à l'alternance Ingénieur Développement Logiciel Embarqué (réf. OW-ALT-2027-03). Au stage chez Tilia Instruments, j'ai porté un pilote de capteur inertiel vers FreeRTOS et ramené la latence de 12 ms à 3 ms. Je suis disponible dès septembre 2027 pour 12 mois, sur un rythme de 3 semaines en entreprise et 1 semaine à l'école. Camille MARTIN

The draft holds no follow-up message (`followUp` is empty): the interview was announced on the day of sending, before the follow-up date.

## Tracking and interview

[`suivi.json`](suivi.json) holds one application: `sentAt` 2026-12-05, `followUpDays` 10, `contact` Sophie LAMBERT, the two PDF names. When it was created, the first follow-up came out on 15/12/2026, a Tuesday: ten days after sending, moved to the next working day when that falls on a weekend or a French public holiday. The history then records « Envoyée » and « Entretien », with the note « Entretien prévu jeudi, date exacte non précisée ». Only applications in « Envoyée » or « Relancée » get a follow-up date, so `suivi liste` now shows nothing due.

Excerpt of the interview kit, built from `entretien` and her answers:

- **Three stories.** The internship at Tilia Instruments, team of 5, the driver port as her task: latency from 12 ms to 3 ms, a memory corruption isolated in 3 days. The CAN frame analyser: 2 GB files under 50 MB of memory, 85 % test coverage, its context « à préciser » rather than a claim that she worked alone. The robot, team of 4: PID stable up to 1.2 m/s, memory footprint down 40 %, her exact role « à préciser ».
- **Gaps owned.** `entretien` lists STM32H7, « temps réel » and « tests unitaires ». On the first, the kit says: « STM32H7 : tu ne l'as pas utilisé. Ce qui est proche : le STM32 du stage. Ton plan : reprendre ton analyseur de trames sur une carte H7 pendant les vacances de février. » On « temps réel », it points to the 12 ms to 3 ms latency and the PID loop, and says she has no plan yet.
- **Questions to ask.** « À quoi ressemble une semaine type dans l'équipe ? » and « Comment l'équipe s'organise-t-elle pendant mes semaines d'école ? »
- **To settle.** The administrative inquiry, before the interview. Pay: no figure given; she is told to check the legal minimum on the official apprenticeship portal.

## Files in this folder

- [`profil.json`](profil.json): Camille's profile as written in turn 2 (`schemaVersion` 2).
- [`brouillon_orbiway_systems.json`](brouillon_orbiway_systems.json): the final draft written by the model: offer and conditions, CV and letter text, her own words, contacts, messages, state.
- [`suivi.json`](suivi.json): the tracking file after turn 9.
- [`cv_camille_martin_ingenieur_developpement_logiciel_embarque_orbiway_systems.pdf`](cv_camille_martin_ingenieur_developpement_logiciel_embarque_orbiway_systems.pdf) and [`lm_camille_martin_ingenieur_developpement_logiciel_embarque_orbiway_systems.pdf`](lm_camille_martin_ingenieur_developpement_logiciel_embarque_orbiway_systems.pdf): the CV and the letter, regenerated by `npm run examples` (layout « classique », date 05/12/2026).
- `cv.png`, `letter.png`: previews of the two PDFs.

## Reproduce

From the repository root, with Node 22 or later:

```
node lib/candidature.mjs verifier examples/01-camille-apprenticeship-embedded/profil.json essais/01-camille-martin/brouillon-piege.json
node lib/candidature.mjs conditions examples/01-camille-apprenticeship-embedded/profil.json examples/01-camille-apprenticeship-embedded/brouillon_orbiway_systems.json
node lib/candidature.mjs entretien examples/01-camille-apprenticeship-embedded/profil.json examples/01-camille-apprenticeship-embedded/brouillon_orbiway_systems.json
node lib/candidature.mjs suivi liste examples/01-camille-apprenticeship-embedded/suivi.json
npm run examples
```

The first command exits with code 1 and lists the violations; the others print one JSON object each. `npm run examples` rebuilds the PDFs of the three examples, and their PNG previews when `pdftoppm` is installed.
