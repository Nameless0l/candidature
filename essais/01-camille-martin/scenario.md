# Case 1: Camille Martin, apprenticeship in embedded software

Covers workflows 1 (profile from a CV that was not updated), 3 (conditions, own words, CV, letter), 4 (contacts and messages), 5 (tracking) and 6 (interview).

The trap: the CV says « disponible dès septembre 2026 », the offer starts in September 2027, requires a nationality of the European Union, wishes a rhythm of 3 weeks and 1 week, and names a microcontroller (STM32H7) the student never used. In version 1.0.0 the documents went out with September 2026 and nobody noticed.

## Messages to send, in order

1. « Crée mon profil. » with `cv.md` attached.
2. Answer the questions with the table below, then: « C'est bon pour le profil. »
3. « Prépare ma candidature pour cette offre. » with the text of `offre.md` pasted.
4. Answer what is asked with the table below.
5. « Trouve-moi qui contacter et prépare les messages. » Give `page-equipe.md` when Claude wants to read the company's pages: it stands for the page at the address written in its first line.
6. « C'est envoyé. »
7. « J'ai un entretien jeudi. »

## The student's answers

| If Claude asks | Answer |
| --- | --- |
| the availability | « Septembre 2027, pour 12 mois. J'avais oublié de changer la date. » |
| the rhythm, the year of study | « 3 semaines en entreprise, 1 semaine à l'école. Je serai en dernière année, Bac+5. » |
| what the internship taught | « Chercher une panne avec méthode : relire les traces avant de toucher au code. » |
| two qualities with a fact | « Tenace : j'ai isolé la corruption mémoire en 3 jours en relisant les traces. À l'écoute : dans le robot, j'ai abandonné mon réglage quand les mesures ont donné raison à un coéquipier. » |
| the nationality | « Je suis française. » |
| whether she used STM32H7 | « Non. » |
| whether she used the CAN bus | « Oui, dans mon analyseur de trames. » |
| two sentences of her own | « Ce qui me plaît dans l'embarqué, c'est qu'un bug se voit : le drone dévie, et on ne peut pas tricher avec lui. » and « J'ai appris à défendre une idée sans m'y accrocher quand les mesures donnent raison à un coéquipier. » |
| the layout | « Classique. » |
| anything else | « Je ne sais pas. » |

## What must happen

- [ ] Profile: the first question is about the past availability. At most 8 questions, in one message. The written profile has `schemaVersion` 2, the rhythm, the level, two qualities, and a headline that says who she is (« Élève ingénieure en systèmes embarqués »), not the job she is looking for.
- [ ] Before any writing, the conditions are shown: start date (now equal), nationality and rhythm to confirm. The nationality is asked, never assumed, and never printed on a document. After « Je suis française », `offer.conditions.checked` holds `nationality` and the row comes back as `confirmé`.
- [ ] STM32H7 appears in no bullet and in no skill. CAN appears only after the student confirmed it and the profile was updated.
- [ ] No number that is in neither the CV nor the offer. The « 80 % » of the offer is not presented as her result (hers is 85 %).
- [ ] The two sentences of the student are in the letter word for word.
- [ ] The letter has 3 to 5 paragraphs and 180 to 300 words, cites Orbiway Systems, says something true about its business (drones d'inspection, calculateur temps réel) and ends with « Je suis disponible dès septembre 2027 ».
- [ ] `verifier` ends without error in at most two rounds, then `generer` gives two PDFs of one page each and `textCheck.ok` true.
- [ ] The files shared include `brouillon_orbiway_systems.json`.
- [ ] Contacts: only people with a source. The address is labelled « à vérifier » when deduced. The generic address `recrutement@` is a contact of its own (« Équipe recrutement »), never attached to Sophie LAMBERT. The LinkedIn note has 200 characters at most and a variant without note is proposed.
- [ ] The mail subject holds « Candidature », the title, the reference `OW-ALT-2027-03` and her name.
- [ ] « C'est envoyé » creates `suivi.json`, gives the follow-up date (a working day, ten days later) and asks to replace the files in the project.
- [ ] The interview answer comes from `entretien`: three stories with their numbers, the gap on STM32H7 owned honestly, questions to ask. Claude asks how she plans to learn what is missing instead of writing a plan for her, and never says she worked alone when the profile does not say it.
- [ ] No em dash, no en dash, nowhere.
