# Candidature

Un skill Claude qui accompagne un étudiant ingénieur dans ses candidatures de stage et d'alternance : profil, offres, CV et lettre d'une page, contacts, messages, suivi des relances, préparation d'entretien. Tout se passe dans claude.ai, sans rien installer sur son ordinateur. L'étudiant envoie lui-même chaque candidature.

Version actuelle : 1.2.0. Le détail des changements est dans [CHANGELOG.md](CHANGELOG.md).

## Ce que fait le skill

- **Profil** : il lit ton CV, pose au plus 8 questions (résultats chiffrés, rôle dans les projets d'équipe, ce que chaque expérience t'a appris, qualités avec un fait) et produit `profil.json`.
- **Offres** : il dit où en est la saison de recrutement, cherche sur les sources lisibles, et vérifie que chaque offre est encore ouverte.
- **Conditions** : avant d'écrire, il compare l'offre à ta situation (date de début, durée, contrat, niveau, rythme, lieu, nationalité, date limite) et te laisse décider en cas d'écart.
- **CV et lettre** : une page chacun, en PDF, avec trois gabarits. Tes propres phrases sont reprises mot pour mot dans la lettre.
- **Vérification** : un contrôle automatique refuse les chiffres, technologies et noms absents de ton profil et de l'offre, les formules interdites, les messages trop longs, les contacts sans source.
- **Contacts et messages** : des personnes trouvées avec leur source, un mail court, une note LinkedIn de 200 caractères, les relances, le remerciement.
- **Suivi** : `suivi.json` garde tes candidatures, leurs statuts et les relances à faire (J+10, J+14 pour un grand groupe, deux relances au plus).
- **Entretien** : trois histoires tirées du CV envoyé, les questions probables, les points faibles à assumer, les questions à poser.
- **Aussi** : candidature spontanée, candidature en anglais, leçons tirées des refus.

## Installer

Le guide illustré est dans `docs/guide/guide-candidature.pdf`. Pour partager le skill, envoie deux fichiers : `dist/candidature.zip` et ce guide.

1. Dans claude.ai, ouvre **Plugins** (l'ancien « Customize ») puis les skills : https://claude.ai/customize/skills
2. Vérifie dans les réglages que la création de fichiers et l'exécution de code sont activées (« Code execution and file creation »), ainsi que la recherche web.
3. Importe `dist/candidature.zip` (bouton « + », puis « Upload a skill »).
4. Crée un projet « Candidatures » : c'est là que vivront tes trois fichiers.
5. Dans ce projet, écris « Crée mon profil » en joignant ton CV.

Pour mettre à jour : supprime l'ancien skill (il s'appelait « atelier-candidature » avant la version 1.2.0), importe le nouveau zip. Ton profil reste dans ton projet, et un profil d'une ancienne version est mis à niveau tout seul.

## Les trois fichiers à garder dans ton projet

| Fichier | Contenu |
| --- | --- |
| `profil.json` | qui tu es : parcours, compétences, qualités, disponibilité, leçons |
| `brouillon_<entreprise>.json` | une candidature : offre, textes, contacts, messages, avancement |
| `suivi.json` | toutes tes candidatures envoyées, leurs statuts et leurs relances |

Une nouvelle conversation ne se souvient de rien d'autre. Chaque fois que Claude te rend un de ces fichiers, remplace l'ancien dans le projet.

## Ce qu'on peut lui demander

- « Crée mon profil » (avec ton CV), « Ajoute mon nouveau stage à mon profil »
- « Trouve-moi des offres d'alternance en embarqué en Île-de-France »
- « Prépare ma candidature pour cette offre » (en collant le texte de l'offre)
- « Je veux candidater chez X, ils n'ont rien publié »
- « Trouve-moi qui contacter et prépare les messages »
- « C'est envoyé », « Où en sont mes candidatures ? », « J'ai relancé »
- « J'ai un entretien jeudi »
- « J'ai eu un refus »
- « diagnostic », si un PDF ne sort pas

Conseil pour un compte gratuit : une conversation par candidature, et colle le texte de l'offre plutôt que son lien.

## Ce que le skill ne fait pas

- Il n'envoie rien à ta place, et il n'agit jamais sur LinkedIn : il prépare, tu cliques.
- Il n'invente ni expérience, ni chiffre, ni contact. Ce qui manque à ton profil reste absent du CV.
- Il ne lit pas APEC, Indeed, LinkedIn Jobs ni JobTeaser, qui bloquent la lecture automatique : colle le texte de l'offre.

## Développer

Le dépôt contient le skill (`skill/candidature/`), ses scripts (`lib/`, copiés dans le zip sous `scripts/`), le corpus de leçons (`corpus/`) et le jeu d'essais (`essais/`).

- `npm test` lance les tests (Node 22 ou plus récent). Les tests de compilation demandent une distribution LaTeX et sont sautés sinon.
- `npm run skill` fabrique le zip `dist/candidature.zip`.
- `npm run corpus` régénère le corpus après une modification de `corpus/lessons.json` (voir `corpus/FORMULAIRE.md`).
- `node lib/candidature.mjs <commande>` appelle directement une commande du skill, par exemple `node lib/candidature.mjs diagnostic ./sortie`.

Avant chaque version : `npm test`, puis les trois cas de `essais/` joués dans une vraie conversation, sur chaque modèle utilisé par les étudiants.

## Ce qui reste à vérifier sur un vrai compte

Trois points ne se testent pas depuis ce dépôt : l'import du zip sur un compte gratuit, la présence de LaTeX dans l'environnement de claude.ai (sinon le skill bascule sur des documents sans LaTeX) et la relecture du profil dans une nouvelle conversation du projet. La marche à suivre est dans `essais/README.md`.

## L'ancien kit

Les dossiers `kit/`, `templates/` et `web/` contiennent la première version, sans skill : des instructions à coller dans une IA, un profil en Markdown et deux modèles LaTeX à compiler sur Overleaf. Elle reste utilisable sans exécution de code, mais sans vérification automatique, sans contrôle des conditions de l'offre et sans suivi.

## Licence

Usage libre. Adapte-le, partage-le.
