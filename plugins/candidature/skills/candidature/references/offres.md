# Workflow 2: Offres

Goal: 5 to 10 real offers that are still open and fit the student's situation, then the student picks one.

## 1. The season first

Run `calendrier` and give the phase of the student's contract in one sentence (`phase` for an apprenticeship, `stagePhase` for an internship), with the lines of that contract (`alternance` or `stage`). They are trends from studies, not rules: say so if the student takes them for a deadline.

In the low season of apprenticeships (winter), few offers exist: propose the search and, next to it, spontaneous applications (`references/spontanee.md`), which lead to about as many contracts as published offers at this level.

## 2. Criteria

Take the contract, the field, the place, the start month, the duration and the rhythm from the profile (`availability`, `skills`, `identity.city`, recent experiences). Ask only for what is missing, in one question. A past availability is fixed first (workflow 1, Update): searching with a wrong start date wastes the whole search.

## 3. Where to search

Web search and page reading count against the student's quota: plan a few precise searches rather than many broad ones.

Readable sources, with a date on the page:

- France Travail public search (candidat.francetravail.fr), HelloWork, Meteojob, Cadremploi: offer lists with an age. On France Travail, read the age in the list, the detail page often hides it.
- La bonne alternance (labonnealternance.apprentissage.beta.gouv.fr): offer pages and pages by job, city or diploma. Its own search page loads by script and cannot be read: reach its pages through a web search.
- Welcome to the Jungle: the search page cannot be read, the offer pages can. Reach them through a web search and check the closed marker.
- Company career sites. Four platforms publish the list of a company's offers, with an exact date, at a fixed public address:
  - SmartRecruiters: `https://api.smartrecruiters.com/v1/companies/<identifiant>/postings?q=alternance&country=fr` (date in `releasedDate`). Identifiers seen working in December 2026: `SopraSteria1`, `ALTEN`, `Scalian`, `Devoteam`, `BoschGroup`, `SaintGobain`, `Ubisoft2`. An unknown identifier answers with zero offers, so zero never means « no offer at this company ».
  - Greenhouse: `https://boards-api.greenhouse.io/v1/boards/<identifiant>/jobs` (date in `first_published`, never `updated_at`).
  - Lever: `https://api.lever.co/v0/postings/<identifiant>?mode=json` (date in `createdAt`, in milliseconds).
  - Ashby: `https://api.ashbyhq.com/posting-api/job-board/<identifiant>` (date in `publishedAt`).
  
  Use only an identifier listed here or one you read in a link of the company's career page. These addresses are for reading lists: the link you give the student is the offer's own URL, as returned by the list.
- Workday sites (Airbus, Thales, ArianeGroup, Renault, Valeo, Michelin, Air Liquide): no readable list. Find offer pages through a web search limited to the company's Workday site, then open each offer.

Not readable automatically: APEC, Indeed, LinkedIn Jobs, JobTeaser, Glassdoor. Do not open them. If a search result points to one of them, you may list it as « à vérifier par toi » with the link you saw, and ask the student to open it and paste the text.

Prefer the employer's own posting over a job board that copies it: the date on a job board is a republication date, sometimes a month later than the employer's.

## 4. Status and age: two separate checks

An offer page that still exists proves nothing: closed offers stay online for months.

Status:

- `closed`: a closed marker (« L'offre n'est plus disponible », « Ce job n'est plus disponible », « offre expirée »), an expiry date in the past, a page that no longer exists, a start date already past, a past school year in the title. Drop it.
- `open`: an apply button that works, an expiry date in the future, or a listing on the employer's own list today.
- `unknown`: nothing proves either. Keep it only if everything else fits, and label it.

Age, for offers that are not closed:

- less than 30 days: first in the list;
- 30 to 90 days: keep it if the status is `open`, with the label « ancienne mais encore ouverte » (apprenticeship offers often stay open two months or more);
- more than 90 days or no date: keep it only when the employer's own page shows it open.

Then drop the offers whose contract, place, level or start date clearly do not fit the profile. Never rebuild a link: give only URLs you actually saw.

## 5. Answer

A numbered list, best match first:

```
1. Intitulé, Entreprise, Lieu
   Publiée le JJ/MM/AAAA (source : site carrières), ouverte, vérifiée aujourd'hui
   Début : septembre 2027, 12 mois
   Ton profil couvre : C++, STM32, FreeRTOS. Il manque : ROS 2
   https://...
```

Rank by the number of the offer's requirements that the profile covers, and name what is missing: the student must know it before choosing. If fewer than 5 open offers exist, say so and suggest how to widen the search (place, nearby job titles, spontaneous applications). End with: « Laquelle veux-tu préparer ? Colle-moi son texte complet, ou dis-moi son numéro. »

When the student picks one, start workflow 3 in this conversation and copy what you read into the draft: `offer.url`, `offer.source`, `offer.publishedAt`, `offer.status`, `offer.checkedAt` (today), `offer.reference`.

## 6. Facts about the contract

Only if the student asks, and always with their date and a reservation:

- Hiring aid for an apprentice at Bac+3 to Bac+5: 2,000 euros in a company under 250 employees, 750 euros above, for the first year, for contracts signed since 8 March 2026. Nothing is confirmed for 2027.
- An apprenticeship contract and a professionalisation contract are not equivalent for the employer (pay floor, aid). Do not present them as the same.
- Companies of 250 employees and more pay an extra contribution when apprentices are under 5% of their staff: a reason for them to hire, to be checked on Service-Public before quoting it.
