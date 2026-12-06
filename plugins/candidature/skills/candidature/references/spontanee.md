# Workflow 3, spontaneous application

Goal: a CV, a letter and a short mail for a company that published no offer. At Bac+3 and above, about one apprentice in four found their company this way and almost one in three through their network, as many as through published offers, and most companies that hire apprentices read spontaneous applications. It is the right move in the low season, before the offers come out.

## 1. Choose the targets

Ask the student which companies they have in mind. If they have none, build a short list of 5 to 10 with them, from pages you actually read:

- companies that hired an apprentice or an intern for the same kind of job before: a closed offer from last year proves the team takes one, and is a lead for the next intake;
- the company pages « recruteurs » of La bonne alternance (labonnealternance.apprentissage.beta.gouv.fr), reached through a web search or its pages by job and city: companies judged likely to hire an apprentice;
- companies whose career site lists many internships or apprenticeships (see the public lists in `references/offres.md`);
- the school's partners, the companies of former students, the employers met at a forum: ask the student, you cannot know them.

One application per conversation, like any other. Advise 5 to 7 targeted applications a week rather than a mass mailing: each one needs a real reason.

## 2. Facts about the company

Without an offer, the letter stands on what you can prove about the company. Find 2 or 3 facts on pages you read: a product, a project, a technology used by the team, a recent announcement, a past offer of the team. Each fact carries its source, and a fact without a source is refused by the checker.

## 3. The draft

Same file as any application, with three differences:

```json
{
  "kind": "spontaneous",
  "offerText": "",
  "offer": { "contract": "Alternance" },
  "target": {
    "activity": "Robots logistiques pour entrepôts",
    "facts": [{ "fact": "L'équipe embarquée a publié en 2026 une offre d'alternance sur le même métier", "source": "https://..." }]
  },
  "analysis": { "company": "Entreprise", "role": "Alternance en développement embarqué", "contract": "alternance", "domain": "embedded", "keywords": [], "requirements": [] }
}
```

- `kind` is `spontaneous`; there is no offer text and no `offer.conditions`: `conditions` only checks the student's own availability.
- `analysis.role` is the job the student proposes, in their words. `keywords` come from the facts and from what such a team needs: keep them few and honest.
- Technologies and names you may cite about the company are those of `target.activity` and `target.facts`.

## 4. Write, check, generate

Follow `references/candidature.md` from step 3 (rules) to step 8 (check and generate), with these changes:

- The hook of the CV cites the company and the job proposed.
- The letter opens on the company, with one of the sourced facts, then says what the student proposes: a contract, a start date, a duration, a rhythm, and the kind of work they can take on. It never pretends an offer exists.
- `letterDraft.subject`: « Candidature spontanée, alternance en <métier> ».
- The student's own sentences matter even more here: ask for the one on « pourquoi cette entreprise » before writing.
- `verifier` warns when a spontaneous application has no sourced fact (R10): go back to step 2 rather than ignore it.

## 5. Send

A spontaneous application is worth sending to a named person (the manager of the team, a recruiter, a former student) more than to a generic form. Look for that person before the first `generer` (`references/contacts.md`, sections 1 and 2), so that the letter is addressed to them from the start; if nobody can be sourced, generate with « Madame, Monsieur ». Then write the messages with the same reference.

- `emailSubject`: « Candidature spontanée, alternance <métier>, Prénom NOM ».
- The mail says in its first line why this company, in the second what the student proposes and from when.
- A message to a former student of the school asks for advice or fifteen minutes, never for a job: `alumniNote` and `alumniMessage`.

Then workflow 5: the tracking records it with the source « Candidature spontanée ». Follow-ups work the same way, and waiting two weeks before the first one is normal here: add `--relance 14` to `suivi ajouter`.
