<h1 align="center">Candidature</h1>

<p align="center">
  <b>Un skill Claude qui transforme ton CV et une offre en un CV et une lettre d'une page, sans rien inventer.</b><br>
  Stages et alternances en France, en français ou en anglais. Tout se passe dans claude.ai : rien à installer.
</p>

<p align="center">
  <a href="https://github.com/Nameless0l/candidature/releases/latest"><img alt="Dernière version" src="https://img.shields.io/github/v/release/Nameless0l/candidature?label=t%C3%A9l%C3%A9charger&color=23377b"></a>
  <a href="https://github.com/Nameless0l/candidature/actions/workflows/test.yml"><img alt="Tests" src="https://github.com/Nameless0l/candidature/actions/workflows/test.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licence MIT" src="https://img.shields.io/badge/licence-MIT-23377b"></a>
  <a href="README.md"><img alt="Read in English" src="https://img.shields.io/badge/read-in%20English-23377b"></a>
</p>

<p align="center"><img src="docs/assets/hero.png" alt="Quatre documents produits par le skill : un CV en français, sa lettre, un CV en anglais avec un nom vietnamien, un CV en mise en page moderne" width="100%"></p>
<p align="center"><sub>Quatre documents tirés des <a href="examples/">exemples</a>. Tous les étudiants et toutes les entreprises de ce dépôt sont fictifs.</sub></p>

## Pourquoi

Demande une lettre de motivation à un chatbot et tu obtiens deux problèmes. Il invente : un outil que tu n'as jamais utilisé, un chiffre que personne n'a mesuré, un projet d'équipe raconté comme si tu l'avais fait seul. Et sa lettre ressemble à toutes celles que le recruteur a lues le matin même.

Candidature garde Claude comme rédacteur, mais place un vérificateur entre Claude et le PDF. Chaque chiffre, chaque technologie et chaque nom propre du CV et de la lettre doit venir de ton profil ou de l'offre, sinon les documents ne sont pas fabriqués. Tes propres phrases sont reprises mot pour mot dans la lettre. Rien n'est jamais envoyé à ta place.

<p align="center"><img src="docs/assets/parcours.png" alt="Le parcours en six étapes : profil, offres, candidature, contacts, suivi, entretien" width="80%"></p>

## Ce que fait le skill

- **Profil.** Claude lit ton CV, pose au plus huit questions en un seul message (résultats chiffrés, ton rôle exact dans les projets d'équipe, ce que chaque expérience t'a appris, deux qualités prouvées par un fait) et écrit `profil.json`.
- **Offres.** Il dit où en est la saison de recrutement, cherche sur les sources qu'il peut lire, et vérifie que chaque offre est encore ouverte.
- **Conditions avant d'écrire.** Date de début, durée, contrat, niveau, rythme, lieu, nationalité ou habilitation, date limite : chaque ligne est comparée à ta situation. En cas d'écart, il te propose des choix, et c'est toi qui décides.
- **CV et lettre.** Une page chacun, en PDF compilé avec LaTeX, en trois mises en page (« classique », « épuré », « moderne »). La page est remplie en jouant sur les espacements, puis en retirant les lignes les moins utiles, jamais en inventant.
- **Le vérificateur.** 19 règles : chiffres, technologies et noms absents du profil et de l'offre, formules interdites (« passionné », « exactement ce que vous recherchez »), projet d'équipe revendiqué seul, lettre qui ne cite pas l'entreprise, messages trop longs, contacts sans source.
- **Contacts et messages.** Des personnes trouvées avec la page d'où elles viennent, une adresse déduite marquée « à vérifier », un mail court, une note LinkedIn de 200 caractères au plus, les relances, le mot de remerciement.
- **Suivi.** `suivi.json` garde toutes tes candidatures, leur statut et la prochaine relance (dix jours, quatorze pour un grand groupe, deux relances au plus).
- **Entretien.** Trois histoires tirées du CV que tu as vraiment envoyé, les questions probables, les points faibles à assumer, les questions à poser.
- **Aussi.** Candidature spontanée, candidature en anglais, leçons tirées des refus et partagées avec la promo.

## Comment il reste honnête

Voici un vrai passage. Un brouillon volontairement mauvais, gardé dans les tests, passe par `node lib/candidature.mjs verifier` :

| Le brouillon disait | Règle | Pourquoi c'est refusé |
| --- | --- | --- |
| « Élève-ingénieure passionnée par l'embarqué » | R2, R4 | un mot interdit, dans une phrase qui commence par se présenter |
| « Disponible dès septembre 2026 » | R5 | il faut écrire « Je suis disponible dès » |
| « un pilote de capteur inertiel sur STM32H7 » | R8 | STM32H7 vient de l'offre, pas de son profil |
| « 95 % des cas reproduits sur banc » | R7 | 95 n'est ni dans son profil ni dans l'offre |
| « J'ai développé la régulation PID du robot » | R6 | un projet à quatre : il faut écrire « j'ai participé à » |
| « ROS 2 » dans les compétences | R8 | absent de son profil, donc jamais imprimé |
| « exactement ce que vous recherchez » | R3 | une formule interdite |
| une lettre d'un seul paragraphe | R10, R11 | elle doit citer Orbiway Systems et compter 3 à 5 paragraphes |

Le brouillon que le skill a réellement écrit pour cette offre est passé sans aucune erreur. Son CV et sa lettre sont dans [l'exemple 1](examples/01-camille-apprenticeship-embedded/).

## Exemples

<table>
  <tr>
    <td align="center" width="33%"><a href="examples/01-camille-apprenticeship-embedded/"><img src="examples/01-camille-apprenticeship-embedded/cv.png" alt="CV de Camille" width="240"></a></td>
    <td align="center" width="33%"><a href="examples/02-huong-fpga-internship-english/"><img src="examples/02-huong-fpga-internship-english/cv.png" alt="CV de Huong" width="240"></a></td>
    <td align="center" width="33%"><a href="examples/03-yanis-spontaneous-application/"><img src="examples/03-yanis-spontaneous-application/cv.png" alt="CV de Yanis" width="240"></a></td>
  </tr>
  <tr>
    <td><b>Camille</b>, alternance en logiciel embarqué. Son CV donne une date déjà passée, l'offre commence un an plus tard et cite un microcontrôleur qu'elle n'a jamais utilisé.</td>
    <td><b>Huong</b>, stage FPGA, offre en anglais. Des dates qui ne collent pas, deux outils jamais utilisés, un nom vietnamien imprimé avec toutes ses lettres.</td>
    <td><b>Yanis</b>, candidature spontanée, aucune offre publiée. Rien ne doit être inventé sur l'entreprise, et l'adresse du recruteur n'est que déduite.</td>
  </tr>
</table>

Chaque dossier contient la conversation tour par tour, ce que le vérificateur a refusé, le tableau des conditions, les messages, le fichier de suivi et les PDF. Les pages des exemples sont en anglais, les extraits de conversation restent en français.

## Installer

1. Télécharge `candidature.zip` depuis la [dernière version](https://github.com/Nameless0l/candidature/releases/latest). Ne le décompresse pas.
2. Dans claude.ai, ouvre la page des skills (https://claude.ai/customize/skills), clique sur **+**, puis **Upload a skill**, et choisis le zip.
3. Dans les réglages, active **Code execution and file creation**, ainsi que la recherche web.
4. Crée un projet « Candidatures ». Écris-y « Crée mon profil » en joignant ton CV.

Le guide illustré, pas à pas, est [docs/guide/guide-candidature.pdf](docs/guide/guide-candidature.pdf) (il est aussi joint à chaque version). Pour partager le skill avec un camarade, envoie-lui deux fichiers : `candidature.zip` et le guide.

Trois fichiers vivent dans le projet et gardent ton travail d'une conversation à l'autre : `profil.json` (qui tu es), `brouillon_<entreprise>.json` (une candidature) et `suivi.json` (toutes tes candidatures envoyées). Quand Claude te rend une nouvelle version de l'un d'eux, remplace l'ancienne dans le projet.

Dans Claude Code, installe-le comme plugin, avec Node 22 ou plus récent et une distribution TeX (TeX Live ou MiKTeX) pour les PDF :

```
/plugin install candidature --marketplace Nameless0l/candidature
```

Le plugin est dans [plugins/candidature/](plugins/candidature/). L'annuaire de plugins d'Anthropic n'accepte les scripts que des organisations vérifiées : le plugin s'installe donc depuis ce dépôt.

## Ce qu'on peut lui demander

- « Crée mon profil » (avec ton CV), « Ajoute mon nouveau stage à mon profil »
- « Trouve-moi des offres d'alternance en embarqué en Île-de-France »
- « Prépare ma candidature pour cette offre » (en collant le texte de l'offre)
- « Je veux candidater chez X, ils n'ont rien publié »
- « Trouve-moi qui contacter et prépare les messages »
- « C'est envoyé », « Où en sont mes candidatures ? », « J'ai relancé »
- « J'ai un entretien jeudi », « J'ai eu un refus »
- « diagnostic », si un PDF ne sort pas

Conseil pour un compte gratuit : une conversation par candidature, et colle le texte de l'offre plutôt que son lien.

## Ce que le skill ne fait pas

- Il n'envoie rien à ta place et n'agit jamais sur LinkedIn : il prépare, tu cliques.
- Il n'invente ni expérience, ni chiffre, ni contact. Ce qui manque à ton profil reste absent du CV.
- Il ne lit pas APEC, Indeed, LinkedIn Jobs ni JobTeaser, qui bloquent la lecture automatique : colle le texte de l'offre.

## Sous le capot

```
skill/candidature/      SKILL.md et ses références : ce que Claude lit
lib/                    l'outil en ligne de commande que le skill appelle (Node, sans dépendance)
lib/test/               les tests, dont la compilation LaTeX quand un moteur TeX est présent
essais/                 trois étudiants fictifs, chacun avec un piège, rejoués avant chaque version
examples/               les sorties de ces rejeux, régénérées par npm run examples
corpus/                 les leçons tirées de vrais refus, anonymisées, servies par domaine
docs/guide/             le guide de l'étudiant (Beamer)
legacy/                 la première version, sans skill : consignes et modèles LaTeX pour Overleaf
```

Claude écrit le contenu ; l'outil en ligne de commande fait tout ce qui ne doit pas dépendre de l'humeur du modèle : `profil` valide et met à niveau le profil, `conditions` compare l'offre à ta situation, `verifier` applique les 19 règles, `generer` compile les deux PDF, tient chacun sur une page et relit le texte du PDF, `ligne` et `suivi` tiennent le suivi, `entretien` prépare l'entretien, `diagnostic` explique une compilation ratée.

## Développer

Node 22 ou plus récent. Une distribution TeX (MiKTeX ou TeX Live) pour les tests de PDF, sautés sinon.

```
npm test            # les tests
npm run skill       # fabrique dist/candidature.zip
npm run plugin      # copie le skill dans plugins/candidature/
npm run examples    # régénère les PDF et les aperçus de examples/
npm run guide       # régénère docs/guide/guide-candidature.pdf
npm run corpus      # régénère le module des leçons après une modification de corpus/lessons.json
```

Avant chaque version : `npm test`, puis les trois cas de [essais/](essais/) joués dans de vraies conversations, sur chaque modèle utilisé par les étudiants. Le journal de chaque passage est dans [essais/JOURNAL.md](essais/JOURNAL.md).

## État

Version 1.2.1, décembre 2026. Les trois cas ont été rejoués par des agents scriptés sur Sonnet et Haiku ; ce qu'ils ont révélé a été corrigé et couvert par des tests. Reste à faire : la recette sur un compte claude.ai gratuit. Voir [CHANGELOG.md](CHANGELOG.md).

## Contribuer

Les leçons tirées des refus rendent le skill meilleur pour tout le monde : voir [CONTRIBUTING.md](CONTRIBUTING.md). Les signalements de bug sont bienvenus aussi, avec la sortie de « diagnostic » et sans aucune donnée personnelle.

## Licence

[MIT](LICENSE).
