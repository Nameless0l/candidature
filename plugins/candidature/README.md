# Candidature

A Claude skill for students in France who apply for internships (stage) and apprenticeships (alternance). It speaks French to the student and writes the documents in French, or in English when the offer or the student asks for it.

From the student's CV and an offer, Claude writes a one-page CV and a one-page cover letter. Before any PDF is built, a checker refuses every number, technology or proper noun that comes neither from the student's profile nor from the offer, and the offer's conditions (start date, duration, contract, rhythm, place, clearance, deadline) are compared with the student's situation.

## What you can ask

- « Crée mon profil », with your CV attached
- « Prépare ma candidature pour cette offre », with the text of the offer pasted
- « Trouve-moi des offres d'alternance en embarqué en Île-de-France »
- « Trouve-moi qui contacter et prépare les messages »
- « Où en sont mes candidatures ? », « J'ai un entretien jeudi », « J'ai eu un refus »

## What it runs, reads and sends

- Node scripts bundled in `skills/candidature/scripts/`, with no dependency and no network access: profile, offer conditions, checker, LaTeX rendering, tracking.
- A LaTeX engine (pdflatex, xelatex or lualatex) to build the PDFs, then `pdftotext` or Python's `pypdf`, when present, to read the text of each PDF back.
- It reads the CV, the offers and the files you give it (`profil.json`, `brouillon_<entreprise>.json`, `suivi.json`) and writes its work in `./candidature/`.
- The scripts send nothing anywhere. Claude uses its own web search, when you turn it on, to find offers and contacts. When the Claude in Chrome tools are available, it can read a page you have open, and fill an application form on a company's career site, which it submits only after the student says yes. It never acts on LinkedIn.

## Requirements

- claude.ai: turn on **Code execution and file creation**, and web search for offers and contacts.
- Claude Code: Node 22 or newer, and a TeX distribution (TeX Live or MiKTeX) for the PDFs. Install it with `/plugin install candidature --marketplace Nameless0l/candidature`.

## More

The source, an illustrated guide for students in French and three worked examples are at https://github.com/Nameless0l/candidature.

## License

MIT
