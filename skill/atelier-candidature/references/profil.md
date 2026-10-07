# Workflow 1: Profil

Goal: a complete, truthful `profil.json` that the student adds to their project.

## Create the profile from a CV

1. Read the CV the student attached (PDF or text). If nothing is attached, ask: « Joins ton CV actuel en PDF, ou colle son texte. »
2. Build the profile with the structure below. Invent nothing: absent information stays empty (`""` or `[]`). Keep the student's wording and fix only obvious typos.
   - Experiences are jobs, internships, apprenticeships, school or personal projects, research and associative roles with achievements. `kind` is `work`, `project`, `research` or `associative`.
   - `team.collective` is true only if the CV says the work was done in a team; `team.size` is a number or null; `team.role` is the student's own part.
   - Dates keep the CV's wording, with « à » between two dates, never a dash.
   - Each achievement is one short sentence: the action, then the result.
   - `availability.display` starts with « Je suis disponible dès » when the CV gives an availability.
   - Leave the `id` fields empty: the command numbers them.
3. Write it to `./atelier/profil-brut.json` and run `profil ./atelier/profil-brut.json --write ./atelier/profil.json`.
4. Use the `warnings` to ask at most 8 questions, in one numbered message, in this order: achievements without a result or a number, team projects without the student's own role, experiences without context (team size, users, stakes), missing availability, missing contact details. Each question targets one experience and takes one sentence to answer.
5. Merge the answers: only what they say, no invented number. An empty answer or « je ne sais pas » changes nothing. Run `profil --write` again.
6. Share `profil.json` and say: « Ajoute ce fichier dans les fichiers du projet « Candidatures », en remplaçant l'ancien s'il existe. Je m'en servirai dans chaque conversation du projet. »
7. If the student has no tracking sheet yet, give the header row (SKILL.md, section Suivi).

Structure, with fictional values:

```json
{
  "schemaVersion": 1,
  "identity": { "fullName": "Prénom NOM", "email": "", "phone": "", "city": "Ville, Pays", "links": [{ "kind": "linkedin", "url": "https://www.linkedin.com/in/exemple", "label": "linkedin.com/in/exemple" }] },
  "availability": { "contract": "alternance", "display": "Je suis disponible dès septembre 2026 pour 12 mois" },
  "education": [{ "id": "", "school": "ENSEA", "degree": "Cycle ingénieur, spécialité", "period": "2024 à 2027", "details": "" }],
  "experiences": [{
    "id": "", "kind": "work", "title": "Stage développeur", "organization": "Entreprise", "location": "Ville", "period": "juin 2025 à août 2025",
    "team": { "collective": false, "size": null, "role": "" }, "domain": "embarqué", "tech": ["C", "STM32"], "context": "",
    "achievements": ["Action menée, puis résultat obtenu"]
  }],
  "skills": [{ "category": "Langages", "items": ["C", "Python"] }],
  "languages": [{ "name": "Anglais", "level": "C1" }],
  "awards": [],
  "engagements": [],
  "banned": [],
  "lessons": []
}
```

`banned` lists what the student never wants on a CV, for example « note du bac ». `awards` and `engagements` take `{ "title": "", "period": "", "details": "" }`.

## Update the profile

New experience, new skill, correction: apply the change, run `profil --write`, share the new file and ask the student to replace the old one in the project.

## Refus (workflow 6)

1. Ask in one message: the company, the job, the contract, and any feedback (what was missing, what was too much). Without feedback, help the student infer it from the offer and the CV that was sent.
2. Add a lesson to `lessons`:

```json
{ "id": "AAAA-MM-entreprise", "domain": "embedded", "company": "Entreprise", "role": "Intitulé", "contract": "alternance", "date": "AAAA-MM", "missing": ["ce qui manquait"], "superfluous": ["ce qui était en trop"], "rule": "Règle à appliquer la prochaine fois", "source": "refus" }
```

   `domain` is `web`, `data`, `embedded`, `consulting` or `general`. `source` is `refus`, `jury` or `personnel`. `id` is the month followed by a short lowercase slug of the company, for example `2026-10-nexatek`.
3. Run `profil --write`, share `profil.json` and ask the student to replace it in the project.
4. Write the same lesson as a short anonymous text the student can send to the person who shared the skill, so the whole class benefits: no person's name, and the company replaced by its sector if the student prefers.
