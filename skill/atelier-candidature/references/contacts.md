# Workflow 4: Contacts et messages

Goal: one or two people to write to, with sources, and messages ready to copy. The student sends them.

## Find the people

- Look for people in recruitment or HR at the company (chargé(e) de recrutement, talent acquisition, RH, relations écoles), or the manager of the hiring team.
- Searches such as « <entreprise> chargée de recrutement », « <entreprise> talent acquisition LinkedIn », the company's team or press pages.
- Keep only people whose current role at this company appears in a source you read. For each: name, title, LinkedIn URL (only one you saw), email, and the source URL of each fact.
- Professional information only: no private phone number, no private social account.

## Email addresses

1. An address published on a public page: give it with its source, `emailStatus` `found`.
2. Otherwise, if a public source shows the company's address format (for example an employee address `prenom.nom@entreprise.fr` on a press release), build the address from that format, mark it « à vérifier », give the source of the format, `emailStatus` `deduced`.
3. Otherwise, no address: the contact goes through LinkedIn or the careers site. Never invent a format.

## Messages

French, in the student's voice, with the same writing rules as the CV:

- `emailSubject` and `emailBody`: 150 words at most; the job title, one concrete proof from the profile, the availability (« Je suis disponible dès »), the CV and the letter attached; signature with the student's name and phone number.
- `linkedinNote`: the connection note, 300 characters at most, no attachment mentioned.
- `linkedinMessage`: the message once the connection is accepted, 600 characters at most.
- `followUp`: the follow-up for day 7, 80 words at most.

Put `contacts` and `messages` into `./atelier/brouillon.json`, run `verifier`, fix the errors, then show the contacts with their sources and each message in its own code block, ready to copy.

Then say: « Envoie-les toi-même. Une fois la candidature envoyée, dis-le-moi et je te donne la ligne de suivi. »
