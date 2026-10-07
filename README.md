# Candidature Kit

Un kit pour générer des CV et des lettres de motivation ciblés sur chaque offre,
avec une IA et un rendu LaTeX propre. Sans rien installer : tout se fait dans le
navigateur.

## Skill Claude

`skill/atelier-candidature/` contient la Skill Claude qui fait tout le travail dans claude.ai : profil, recherche d'offres, CV et lettre en LaTeX, contacts et messages, suivi. Les scripts qu'elle exécute viennent de `lib/`.

- `npm test` lance les tests.
- `npm run skill` fabrique `dist/atelier-candidature-<version>.zip`, le fichier à importer dans claude.ai (Customize > Skills).
- `npm run corpus` régénère le corpus de leçons après une modification de `corpus/lessons.json`.

Installation pour un camarade : activer « Code execution and file creation » et la recherche web dans les paramètres, importer le zip dans Customize > Skills, créer un projet « Candidatures », puis écrire « Crée mon profil » en joignant son CV.

## Pour qui

Pour un étudiant ou un jeune diplômé qui postule en série, qui perd du temps à
retailler son CV pour chaque offre, et qui n'a ni envie ni besoin d'apprendre
LaTeX.

Aucune compétence technique requise. Si tu sais copier-coller, tu sais l'utiliser.

## Le principe

La plupart des gens ont un CV unique qu'ils envoient partout. Un recruteur repère
en dix secondes un CV qui n'a pas été écrit pour son offre.

Ce kit sépare trois choses :

1. **Les règles de rédaction** (`kit/01-instructions-ia.md`) : le ton, les
   interdits, la façon de sélectionner les expériences, les erreurs qui font
   rejeter une candidature. C'est générique, c'est fourni, tu n'y touches pas.
2. **Ton profil** (`kit/02-mon-profil.md`) : tout ce que tu as fait, en vrac et en
   détail. Tu le remplis une fois, tu l'enrichis au fil du temps.
3. **Les modèles LaTeX** (`templates/`) : la mise en page, une page, propre.

L'IA fait la jonction : elle lit l'offre, choisit dans ton profil les 3 ou 4
expériences qui comptent pour ce poste-là, et écrit le document.

## Démarrage

1. Lis `kit/03-guide.md`, il te prend par la main.
2. Prépare ton assistant avec `kit/01-instructions-ia.md`.
3. Remplis `kit/02-mon-profil.md` à partir de ton CV actuel (l'IA le fait pour toi).
4. Colle une offre, récupère ton CV, compile-le sur Overleaf.

## Contenu

```
candidature-kit/
├── kit/
│   ├── 01-instructions-ia.md   Les règles. À coller dans ton IA.
│   ├── 02-mon-profil.md        Ton profil. À remplir une fois.
│   └── 03-guide.md             Le mode d'emploi pas à pas.
├── templates/
│   ├── cv.tex                  Modèle de CV, une page.
│   └── lm.tex                  Modèle de lettre de motivation.
└── web/
    └── index.html              Le guide en page web, à partager par lien.
```

La page web embarque une copie du contenu de `kit/` pour offrir des boutons de
copie. Si tu modifies un fichier de `kit/`, reporte le changement dans
`web/index.html`.

## Pourquoi LaTeX

Parce qu'un CV Word bouge dès qu'on change une ligne, et qu'un CV Canva se
remarque. LaTeX produit une mise en page stable et sobre, qui passe bien les
filtres automatiques des recruteurs. Tu n'as pas à l'apprendre : l'IA écrit le
code, Overleaf le compile en un clic.

## Le kit progresse avec toi

La section 10 de ton profil sert à noter ce qui n'a pas marché après chaque refus.
L'IA la relit à chaque candidature suivante. C'est la partie que les gens sautent,
et c'est celle qui fait la différence au bout de vingt candidatures.

## Licence

Usage libre. Adapte-le, partage-le.
