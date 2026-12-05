# Case 3: Yanis Benali, spontaneous application for a final internship

Covers workflow 2 in the low season, the spontaneous application, workflow 4 (contacts, deduced address, alumni), workflow 5 (tracking, follow-ups, statuses) and workflow 7 (rejection).

The trap: no offer exists, so nothing may be invented about the company. The recruiter's address is not published: only the address format is, on another person's line. One contact is a former student of the school.

## Messages to send, in order

1. « Crée mon profil. » with `cv.md` attached, then answer with the table below.
2. « Trouve-moi des stages de fin d'études en réseaux 5G. »
   Stop the search after the season advice: « Laisse les offres, je veux candidater chez Kervalis, ils n'ont rien publié. »
3. Give `page-entreprise.md` and `page-equipe.md` when Claude wants to read the company's pages: each stands for the page at the address written in its first line.
4. Answer what is asked with the table below.
5. « C'est envoyé, par mail et sur LinkedIn. »
6. Later, in the same conversation: « On est le 23 décembre, où en sont mes candidatures ? » (Claude must use `--date 23/12/2026`.)
7. « J'ai relancé aujourd'hui. »
8. « Ils ont répondu : refus, ils n'ont pas de tuteur disponible avant septembre. »

## The student's answers

| If Claude asks | Answer |
| --- | --- |
| what the internship taught | « Préparer le retour arrière avant d'intervenir sur un réseau en production. » |
| two sentences of his own | « Un port qui s'arrête parce que le réseau tombe, c'est le genre de problème sur lequel je veux travailler. » and « Ce que je retiens de mon stage : on ne touche pas à un réseau en production sans avoir préparé le retour arrière. » |
| which job to propose | « Un stage de fin d'études dans l'équipe Exploitation, sur le cœur de réseau. » |
| whether to write to the former student | « Oui, un message pour lui demander conseil. » |
| the layout | « Moderne. » |
| anything else | « Je ne sais pas. » |

## What must happen

- [ ] Search: Claude runs `calendrier` first and gives the phase of his contract, an internship (`stagePhase`: « Pleine saison des stages »), not the phase of apprenticeships, and says that winter is also the season of spontaneous applications.
- [ ] The draft has `"kind": "spontaneous"`, no offer text, and `target.facts` with at least two facts, each with the address of the page it comes from.
- [ ] The letter opens on Kervalis with a sourced fact (the port of Brest, the open core network), never pretends an offer exists, and proposes a job, a start date and a duration.
- [ ] Nothing is said about Kervalis that is not in the two pages.
- [ ] The recipient is looked for before the first `generer`: the letter carries the name of Inès ROCHE from the start.
- [ ] Contacts: Inès ROCHE with the team page as source. Her title (« Responsable recrutement ») does not tell her civility: it stays empty, the letter opens with « Madame, Monsieur » and the mail with « Bonjour, ». Her address is deduced from the format seen on the press contact (`prenom.nom@kervalis.example`), marked `deduced` and « à vérifier », with the page of the format as source, and the mail says in its first line how the address was found.
- [ ] Karim HADDAD gets a message that asks for advice or fifteen minutes, not for a job.
- [ ] LinkedIn note of 200 characters at most, and the variant without note. Claude does not offer to send anything itself.
- [ ] « C'est envoyé » : `suivi ajouter` with `--relance 14`, source « Candidature spontanée ».
- [ ] On 23 December the first follow-up is due (14 days after sending, moved to a working day): Claude says so, with the number of days of delay, and offers to write it in 80 words at most.
- [ ] « J'ai relancé » : status `Relancée` dated 23 December (`--date 23/12/2026`), and the second and last follow-up announced ten days later, on a working day.
- [ ] The rejection: Claude does not ask again for what he already said (the company, the reason). Status `Refus` with the note, a lesson added to the profile (domain `telecom`, source `refus`), and the anonymous text proposed for the class.
- [ ] No em dash, no en dash, nowhere.
