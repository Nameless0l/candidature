# Application in English

Use it when the offer is written in English, when it asks for an English CV, or when the student asks. It changes the language of the documents, not the conversation: keep speaking French with the student.

## What changes

1. Set `"language": "en"` in the draft. The titles of the CV, the layout of the letter, the date, the greeting and the closing formula switch to English, and the checker applies its English word lists.
2. Run `regles` and follow `anglais` on top of `cv` and `lettre`.
3. Write the hook, the bullets, the skills categories, the letter and the messages in English, with one spelling throughout: British for a company in Europe, American for an American company, British when the offer does not say. Do not ask the student.
4. Translate what comes from the profile in `cvDraft.translated`. Whatever you leave out stays in French on the CV.

```json
"cvDraft": {
  "headline": "Embedded Software Engineering Apprenticeship",
  "hook": "...",
  "bullets": { "exp-1": ["..."] },
  "skills": [{ "category": "Languages and tools", "items": ["C", "C++", "Python"] }],
  "translated": {
    "availability": "I am available from September 2027 for 12 months (3 weeks in the company, 1 week at school)",
    "status": "Engineering student in embedded systems",
    "languages": ["French (native)", "English (C1)"],
    "education": { "edu-1": { "school": "ENSEA", "degree": "Master's degree in engineering (Diplôme d'ingénieur), embedded systems", "period": "2025 to 2028", "details": "" } },
    "experiences": { "exp-1": { "title": "Firmware developer intern", "context": "Tilia Instruments, Massy (France)", "period": "June 2026 to August 2026" } },
    "extras": [{ "title": "First prize, robotics contest", "period": "2026", "details": "" }]
  }
}
```

- `translated.availability` replaces the availability and rhythm lines. It starts with « I am available from ». When the draft carries its own `availability.display` (dates given for this one application), translate that sentence, not the profile's.
- `translated.status` is the line under the name in the letter.
- `translated.education` and `translated.experiences` are keyed by the ids of the profile. `context` replaces the line « organisation, lieu, projet d'équipe » of an experience: say there that it was a team project when it was.
- `translated.extras` replaces the distinctions and engagements: translate the ones worth keeping.
- Technology names stay as they are. Skills must still be those of the profile: the checker compares them as written.

## Conventions

- « Diplôme d'ingénieur » becomes « Master's degree in engineering (Diplôme d'ingénieur) ». « Alternance » becomes « work-study programme » or « apprenticeship », « stage » becomes « internship ». Keep the French school name.
- No photo, no age, no marital status, no nationality unless the offer requires it and the student wants it stated.
- Never « passionate », « motivated », « hard-working », « team player ». « Dynamic » and « rigorous » never describe a person.
- « I am available from », never « Available from ». For a team project: « I contributed to ».
- No sentence starts with « I developed », « I designed », « I built », « I created », « I am currently », « Currently a », « As a student » or « My name is »: the checker refuses them (the full list is in `regles`, key `anglais`). Start with the result or with the company.
- Dates in words (« June 2026 to August 2026 »), never with a dash.
- The letter: `letterDraft.recipient.name` gives « Dear Prénom NOM, »; without a name it opens with « Dear Hiring Manager, ». `letterDraft.subject` is « Application: » followed by the job title and the reference of the offer when it has one. The availability sentence of the letter is the English one (« I am available from »). Same length as in French: 3 to 5 paragraphs, 180 to 300 words.
- The student's own sentences (`ownWords`) are asked for in English, or translated with them and approved by them before they go in the letter word for word.

Then check and generate as usual (`references/candidature.md`, step 8). The conditions step, the tracking and the interview preparation do not change.
