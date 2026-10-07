# Workflow 3: Candidature

Goal: a one-page CV and a cover letter tailored to one offer, both clean for `verifier`.

## 1. The offer

Take the offer from a link (open it) or from pasted text. Keep its full text in `offerText`: the checker uses it to accept the numbers it contains.

## 2. The rules

Run `regles` once and follow every rule in `cv` and `lettre`. They come from real rejections.

## 3. Analysis

Fill `analysis`:

- `company`: the name as written in the offer, or `""`;
- `role`: the job title; `contract`: alternance, stage, CDI;
- `domain`: `web`, `data`, `embedded`, `consulting` or `general`;
- `keywords`: 5 to 8 dominant keywords (languages, tools, business field, kind of system); `requirements`: the explicit requirements;
- `headline`: the CV title, contract plus target title in a few words, for example « Alternance Ingénieur Développement Embarqué C++ »;
- `color`: the dark main color of the company's visual identity as `#RRGGBB`, only if you know it for sure, else `#23377B`.

Then run `lecons ./atelier/profil.json <domain>` and apply the lessons it prints.

## 4. Selection

Choose 3 or 4 experiences (2 if the profile has only 2), most relevant first, with at least one `work` experience when the job is in a company. Put their ids in `selection` and the reasons in `analysis.selection` (`[{ "id": "exp-1", "reason": "...", "keywords": [] }]`). Show the selection in one line per experience and go on unless the student objects.

## 5. Writing

- `cvDraft.headline`: the analysis headline.
- `cvDraft.hook`: 2 or 3 sentences that cite the company, link the student's path to the offer's requirements and show one or two human qualities proven by the experiences.
- `cvDraft.bullets`: under each selected id, 2 to 4 bullets of 230 characters at most, action then result, with the offer's vocabulary when it is true.
- `cvDraft.skills`: at most 4 categories, only skills present in the profile, the most useful first.
- Team project (`team.collective` true): « j'ai participé à » or a nominal phrase, never a sole author claim.
- `letterDraft.subject`: for example « Candidature en alternance : » followed by the job title.
- `letterDraft.paragraphs`: exactly 4 paragraphs. 1: a technical hook tied to the company's business. 2: one experience told as a short story, and what it brings to this job. 3: a second experience and the human quality it shows. 4: what attracts the student to this company (from the offer or their motivation sentence), then the availability starting with « Je suis disponible dès ». No « Madame, Monsieur », no closing formula, no signature: the template adds them.
- Ask the student for one sentence on why this company, if they want to give one, and put it in `motivation`. Never claim anything about the company that is not in the offer or in that sentence.

## 6. Check and generate

1. Write `./atelier/brouillon.json` (format below).
2. Run `verifier ./atelier/profil.json ./atelier/brouillon.json`. Each error gives a `field` (for example `hook`, `bullets.exp-2.0`, `paragraphs.1`) and a `message`. Rewrite only those passages, keeping their meaning and length. At most two rounds, then tell the student what remains and why.
3. Run `generer ./atelier/profil.json ./atelier/brouillon.json ./atelier/sortie`.
4. Share the four files (`cv_...pdf`, `cv_...tex`, `lm_...pdf`, `lm_...tex`). If `cv.trims` is not empty, say what was removed to fit one page. If `reduced` is true, say the icons were left out because a LaTeX package was missing. Mention that the `.tex` files open in Overleaf for manual edits.
5. If `generer` answers `refused`, fix the listed errors first.

Then suggest workflow 4 (contacts and messages).

## Draft format (`brouillon.json`)

```json
{
  "offerText": "texte complet de l'offre",
  "offer": { "url": "https://...", "source": "Welcome to the Jungle", "publishedAt": "2026-10-01", "contract": "Alternance" },
  "analysis": { "company": "", "role": "", "contract": "", "domain": "general", "keywords": [], "requirements": [], "selection": [], "skills": [], "headline": "", "color": "#23377B" },
  "selection": ["exp-1", "exp-2", "exp-3"],
  "cvDraft": { "headline": "", "hook": "", "bullets": { "exp-1": [], "exp-2": [], "exp-3": [] }, "skills": [{ "category": "", "items": [] }] },
  "letterDraft": { "subject": "", "paragraphs": ["", "", "", ""] },
  "motivation": "",
  "color": "#23377B",
  "extrasLimit": null,
  "contacts": [],
  "messages": { "emailSubject": "", "emailBody": "", "linkedinNote": "", "linkedinMessage": "", "followUp": "" }
}
```

Keep the same file for workflows 4 and 5.
