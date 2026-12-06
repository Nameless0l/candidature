# Workflow 1: Profil

Goal: a complete, truthful `profil.json` that the student adds to their project. Every later document is written from this file only, including its human side: companies that recruit an apprentice rank motivation and behaviour above technique, so a profile without qualities gives a generic letter.

## Create the profile from a CV

1. Read the CV the student attached (PDF or text). If nothing is attached, ask: « Joins ton CV actuel en PDF, ou colle son texte. »
2. Build the profile with the structure below. Invent nothing: absent information stays empty (`""`, `[]` or `null`). Keep the student's wording and fix only obvious typos.
   - `experiences` are jobs, internships, apprenticeships, school or personal projects, research and associative roles with achievements. `kind` is `work`, `project`, `research` or `associative`.
   - `team.collective` is true only if the CV says the work was done in a team; `team.size` is a number or null; `team.role` is the student's own part.
   - Dates keep the CV's wording, with « à » between two dates, never a dash.
   - Each achievement is one short sentence: the action, then the result.
   - `tech` lists every technology really used in that experience, and `skills` every skill the student claims. The checker later refuses any technology that is in neither the profile nor the offer, so a tool forgotten here cannot appear on a CV.
   - `availability.display` is a full sentence: « Je suis disponible dès septembre 2027 pour 12 mois ». It is the source of the dates: the command reads the start month and the duration from it, and the sentence wins over `start` and `durationMonths` when they disagree. Fill `start` (`AAAA-MM`) or `durationMonths` yourself only when the sentence cannot say them.
   - `identity.headline` says who the student is, in one short line (« Élève ingénieur en systèmes embarqués »), never the job they are looking for: it is printed under the name in every letter.
   - Leave the `id` fields empty: the command numbers them.
3. Write it to `./candidature/profil-brut.json` and run `profil ./candidature/profil-brut.json --write ./candidature/profil.json`.
4. Use the `warnings` to ask at most 8 questions, in one numbered message, in this order. Each question targets one item and takes one sentence to answer, and the student may skip any of them.
   1. an availability that is missing, unreadable or already past, and the contract sought (alternance, stage, CDI) when the CV does not say it;
   2. for an apprenticeship, the rhythm of the school (`availability.rhythm`); for an apprenticeship or a contract still unknown, the year of study (`availability.level`); for everyone, where they can work besides their city (`availability.mobility`) when the CV does not say it;
   3. achievements without a result or a number;
   4. team projects without the student's own role;
   5. experiences without context (team size, users, stakes);
   6. what the two or three main experiences taught them (`learned`), with the right word for each, internship or project: « Qu'est-ce que ce projet t'a appris que les cours ne t'avaient pas appris ? »;
   7. two human qualities, each with a fact that shows it (`qualities`): « Donne-moi deux qualités, et pour chacune un moment où tu l'as montrée. »;
   8. missing contact details.
5. Merge the answers: only what they say, no invented number. An empty answer or « je ne sais pas » changes nothing: the field stays empty. A contract left empty comes back at each offer as a row « à confirmer » of `conditions`. Run `profil --write` again.
6. Share `profil.json` and say: « Ajoute ce fichier dans les fichiers du projet « Candidatures », en remplaçant l'ancien s'il existe. Je m'en servirai dans chaque conversation du projet. »

## Structure

Fictional values. A complete sample ships with the skill: `scripts/exemple/exemple-profil.json`.

```json
{
  "schemaVersion": 2,
  "identity": {
    "fullName": "Prénom NOM", "email": "", "phone": "", "city": "Ville, Pays",
    "links": [{ "kind": "linkedin", "url": "https://www.linkedin.com/in/exemple", "label": "linkedin.com/in/exemple" }],
    "headline": "Élève ingénieure en systèmes embarqués",
    "workRight": ""
  },
  "availability": {
    "contract": "alternance",
    "display": "Je suis disponible dès septembre 2027 pour 12 mois",
    "rhythm": "3 semaines en entreprise, 1 semaine à l'école",
    "level": "Bac+5, dernière année du cycle ingénieur",
    "mobility": "Île-de-France"
  },
  "summary": "",
  "qualities": [{ "name": "Persévérance", "proof": "Trois jours à isoler une corruption mémoire en relisant les traces" }],
  "voice": ["Ce qui me plaît dans l'embarqué, c'est qu'un bug se voit."],
  "education": [{ "id": "", "school": "ENSEA", "degree": "Cycle ingénieur, spécialité", "period": "2025 à 2028", "details": "" }],
  "experiences": [{
    "id": "", "kind": "work", "title": "Stage développeur", "organization": "Entreprise", "location": "Ville", "period": "juin 2026 à août 2026",
    "team": { "collective": false, "size": null, "role": "" }, "domain": "embarqué", "tech": ["C", "STM32"],
    "context": "Équipe de 6 personnes, capteurs livrés à 40 clients",
    "achievements": ["Action menée, puis résultat obtenu"],
    "learned": "Ce que cette expérience m'a appris"
  }],
  "skills": [{ "category": "Langages", "items": ["C", "Python"] }],
  "languages": [{ "name": "Anglais", "level": "C1" }],
  "awards": [],
  "engagements": [],
  "banned": [],
  "lessons": [],
  "preferences": { "template": "", "language": "fr" }
}
```

- `identity.headline`: who the student is, in one line of 60 characters at most. It is printed under the name in the letter, and it is the CV title when a draft gives none. The job sought is chosen for each application (`analysis.headline` in the draft): the command warns when the headline starts with « Alternance », « Stage » or « Recherche ».
- `identity.workRight`: optional, and not one of the 8 questions. Ask it once, the first time an offer shows a row « Nationalité ou droit au travail » or « Habilitation », and only say why: « Certaines offres exigent une nationalité ou une habilitation. Si tu veux que je le vérifie pour toi, dis-moi ta situation (par exemple « citoyenne française » ou « titre de séjour étudiant »). Sinon, laisse vide. » Never insist and never print it on a document.
- `availability.contract`: `alternance`, `stage`, `cdi`, or the student's own words. `mobility`: where they can work besides their city.
- `qualities`: the student's words, each with a fact. `voice`: two or three sentences written by the student about what they like or look for, kept as written: they set the tone of the letters.
- `links` kinds: `linkedin`, `github`, `website`, `other`.
- `banned`: what the student never wants on a CV, for example « note du bac ».
- `awards` and `engagements`: `{ "title": "", "period": "", "details": "" }`.
- `preferences.template`: `classique`, `epure` or `moderne`, the layout the student chose (asked once, at the first application); `preferences.language`: `fr` or `en`.
- Fields the command does not know are reported as « Champ inconnu ignoré » and dropped: move their content to a known field.

## Update the profile

New experience, new skill, correction, new availability: apply the change, run `profil --write`, share the new file and ask the student to replace the old one in the project. A profile made with an older version of the skill is upgraded by the same command: then ask the new questions (rhythm, level, `learned`, `qualities`).

## Refus (workflow 7)

A rejection is worth a rule for the next application, and the same goes for what worked when an interview was obtained.

1. Ask in one message, and only for what the student has not said yet: the company, the job, the contract, and any feedback (what was missing, what was too much). Without feedback, help the student infer it from the offer and the CV that was sent.
2. Add a lesson to `lessons`:

```json
{ "id": "AAAA-MM-entreprise", "domain": "embedded", "company": "Entreprise", "role": "Intitulé", "contract": "alternance", "date": "AAAA-MM", "missing": ["ce qui manquait"], "superfluous": ["ce qui était en trop"], "rule": "Règle à appliquer la prochaine fois", "scope": "", "source": "refus" }
```

   - `domain`: `web`, `data`, `embedded`, `electronics`, `telecom`, `security`, `robotics`, `energy`, `consulting` or `general`.
   - `source`: `refus`, `jury` or `personnel`.
   - `id`: the month, then a short lowercase slug of the company, for example `2026-10-nexatek`.
   - `scope`: optional words separated by commas that say which offers the lesson concerns, for example `perception, véhicule autonome`. Leave it empty when the rule holds for every application.
3. If the application is in `suivi.json`, run `suivi statut <suivi.json> <id> Refus --note "<retour reçu>"` (see `references/suivi.md`).
4. Run `profil --write`, share `profil.json` and ask the student to replace it in the project.
5. Offer to share the lesson with the class, as a short anonymous text in a code block: no person's name, and the company replaced by its sector if the student prefers.

```
Domaine : Embarqué et systèmes
Entreprise ou secteur : équipementier automobile
Poste et contrat : Ingénieur perception, stage
Ce qui manquait : C++ ; détails sur la fusion de capteurs
Ce qui était en trop : expériences web en première position
Règle à retenir : ...
```

   Then run `lecons ./candidature/profil.json general` and read `corpus.form`. If it holds an address, say: « Si tu veux en faire profiter la promo, colle ce texte dans le formulaire : <adresse>. » If it is empty, say: « Si tu veux en faire profiter la promo, envoie ce texte à la personne qui t'a partagé le skill. »
