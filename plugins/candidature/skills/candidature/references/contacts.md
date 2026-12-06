# Workflow 4: Contacts et messages

Goal: one or two people to write to, each with a source, and short messages ready to copy. The student sends them. Run `regles` if you have not yet in this conversation and follow its `messages` rules.

## 1. Find the people

- Look for people in recruitment or HR at the company (chargé(e) de recrutement, talent acquisition, RH, relations écoles), the manager of the hiring team, and former students of the student's school who work there.
- Searches such as « <entreprise> chargée de recrutement », « <entreprise> talent acquisition LinkedIn », « <entreprise> <école> alternance », plus the company's team, career and press pages. The offer itself often names the recruiter: read it first, it costs nothing.
- Keep only people whose current role at this company appears on a page you read. A contact without a source is refused by the checker (R13): drop the person rather than guess.
- Professional information only: no private phone number, no private social account.
- Without web search in this conversation, say so in one sentence and ask the student to turn it on (« + », then « Web search ») or to paste the company's team or careers page. Never name a person from memory.

Format of a contact in the draft:

```json
{
  "name": "Prénom NOM", "title": "Chargée de recrutement", "relation": "recruteur",
  "linkedin": "https://www.linkedin.com/in/...", "source": "https://page-où-son-poste-est-écrit",
  "email": "", "emailStatus": "", "emailSource": ""
}
```

`relation` is `recruteur`, `manager`, `ancien` or `autre`. `source` is the address of the page that shows the person's role. `linkedin` is a profile link you saw, never one you built.

A generic mailbox (recrutement@, rh@, jobs@, contact@) is a contact of its own, named after the team that reads it (« Équipe recrutement »), with the page that publishes it as `source`. Never attach it to a person: the checker warns about it (R13), and the student would believe they are writing to that person.

## 2. Email addresses

1. An address published on a public page: give it, with `emailStatus` `found` and the page in `emailSource`.
2. Otherwise, if a public page of the company shows its address format (an employee address `prenom.nom@entreprise.fr` in a press release, on a team page or in a legal notice), build the address from that format with `emailStatus` `deduced` and the page of the format in `emailSource`. Write the name in lower case without accents, hyphens kept (`anne-sophie.lefevre@...`). It is shown « à vérifier » everywhere.
3. Otherwise, no address: the contact goes through LinkedIn or the career site. Never invent a format.

A deduced address cannot be verified: many mail servers accept any address without telling. So three guard-rails, every time:

- a published address is always preferred, even a generic one (recrutement@...);
- the first line of the mail says how the address was found: « Votre adresse n'est pas publiée : je l'ai déduite du format visible sur la page presse de <entreprise>. »;
- it is never the only channel: the application also goes through the official form or page.

## 3. The recruiter in the letter

When a named recruiter is found with a source, put them in `letterDraft.recipient`, then run `generer` again so that the letter is addressed to them instead of « Madame, Monsieur ».

`civility` is « Madame » or « Monsieur » only when the source makes it certain: a gendered job title on the page (« Chargée de recrutement », « Directeur technique ») or a civility written next to the name. A first name is never enough. When in doubt, leave it empty and keep the name: the letter then opens with « Madame, Monsieur », and the mail with « Bonjour, ».

## 4. Messages

French, in the student's voice, with the same writing rules as the CV. Put them in `messages`:

| Field | What | Limit |
| --- | --- | --- |
| `emailSubject` | « Candidature, <intitulé>, réf. <référence>, Prénom NOM » | one line |
| `emailBody` | 5 to 6 lines when the letter is attached: the job, one concrete proof from the profile, the availability (« Je suis disponible dès »), the attachments. For an apprenticeship: the kind of contract, the rhythm, the start date and the duration. Signature with the name and the phone number. | 120 words |
| `linkedinNote` | the note of the connection request, no attachment mentioned | 200 characters |
| `linkedinMessage` | the message once the request is accepted, never before | 600 characters |
| `followUp` | first follow-up, with something new if possible (a project finished, a question) | 80 words |
| `followUp2` | second and last follow-up | 60 words |
| `thankYou` | after an interview, within 24 hours, with one precise point of the exchange | 80 words |
| `alumniNote`, `alumniMessage` | to a former student of the school: ask for advice or fifteen minutes, never for a job | 200 and 600 characters |

A mail to a named person opens with « Bonjour Madame NOM, » or « Bonjour Monsieur NOM, » when the civility is certain, with « Bonjour, » otherwise, and with « Bonjour, » for a generic mailbox. The time you ask of someone (« quinze minutes ») is not a figure to prove: the checker lets it pass.

Write only the messages that are useful now: the mail and the LinkedIn note for an application, the follow-up when it is due, the thank-you after an interview.

LinkedIn, on a free account: the note is capped at 200 characters and only a few personalised notes are allowed each month. Always give both options: the request with the note, and the request without a note followed by `linkedinMessage` once accepted. The student chooses where to spend their notes.

Timing, to tell the student:

- first follow-up 10 days after sending, 14 days for a large group, on a working day;
- a second and last one 10 days later;
- never a third: after two follow-ups without an answer, the application is filed as « Sans réponse ».

## 5. Check and hand over

1. Put `contacts` and `messages` into `./candidature/brouillon.json`.
2. Run `verifier ./candidature/profil.json ./candidature/brouillon.json --messages` (only the messages and contacts) or without the option (everything). Fix the errors: a message over its limit (R15), a contact without a source (R13). Weigh the warnings: a subject without the name or the reference, an empty formula such as « n'hésitez pas » (R16).
3. Show each contact with its source, then each message in its own code block, ready to copy. Label a deduced address « à vérifier ».
4. Copy `./candidature/brouillon.json` over `brouillon_<entreprise>.json` in the output folder (`./candidature/sortie/`, next to the PDFs) and share that file: it now holds the contacts and the messages.

Then say: « Envoie-les toi-même, depuis ta boîte et ton compte. Quand c'est parti, dis-le-moi : j'ajoute la candidature à ton suivi et je te donne la date de relance. »
