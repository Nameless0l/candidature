# Guide d'utilisation

Ce guide suppose que tu n'as jamais rien installé et que tu travailles uniquement
dans ton navigateur. Compte 15 minutes la première fois, puis 5 minutes par
candidature.

## Ce qu'il te faut

- Un navigateur
- Un compte sur une IA : Claude (claude.ai) ou ChatGPT, la version gratuite suffit
- Un compte Overleaf gratuit (overleaf.com), pour transformer le résultat en PDF
- Ton CV actuel, même mauvais, même incomplet

---

## Étape 1 : préparer ton assistant

**Si tu as un abonnement payant (Claude Pro ou ChatGPT Plus) :**

1. Crée un nouveau Projet (Claude) ou un GPT personnalisé (ChatGPT).
2. Ouvre `01-instructions-ia.md`, copie tout son contenu, colle-le dans le champ
   des instructions du Projet.
3. Ajoute ton fichier `02-mon-profil.md` rempli dans les fichiers du Projet.

C'est fait une fois pour toutes. Toutes tes candidatures partiront de là.

**Si tu es en version gratuite :**

1. Ouvre une nouvelle conversation.
2. Colle le contenu de `01-instructions-ia.md`, puis ajoute cette phrase à la fin :

   > Voilà tes instructions. Confirme que tu les as lues, puis attends que je
   > t'envoie mon profil.

3. Garde cette conversation ouverte et reviens-y à chaque candidature. Si elle
   devient trop longue, recommence à l'étape 1.

---

## Étape 2 : remplir ton profil

C'est l'étape la plus importante, et celle où tu gagnes le plus de temps en
laissant l'IA travailler.

1. Ouvre `02-mon-profil.md` et copie son contenu dans la conversation.
2. Joins ton CV actuel (PDF ou Word). Si tu ne peux pas joindre de fichier, copie
   simplement son texte.
3. Envoie ce message :

   > Voici le modèle de profil et mon CV actuel. Remplis le modèle à partir de mon
   > CV, en gardant exactement sa structure. N'invente rien : si une information
   > ne figure pas dans mon CV, laisse le champ vide. À la fin, pose-moi la liste
   > des questions nécessaires pour compléter ce qui manque, en priorité les
   > résultats chiffrés et le contexte de chaque expérience.

4. Réponds à ses questions. C'est le moment de creuser : combien d'utilisateurs,
   combien de temps gagné, qui s'en servait, ce qui était difficile.
5. Demande la version finale, copie-la, et garde-la précieusement dans un fichier
   ou un document en ligne. **C'est ton fichier le plus précieux du kit.**

> Ton profil n'est jamais terminé. Chaque nouveau projet, chaque nouveau stage,
> tu l'ajoutes. Cinq minutes maintenant t'évitent une heure plus tard.

---

## Étape 3 : générer une candidature

Pour chaque offre :

1. Copie l'offre d'emploi en entier (l'annonce complète, pas juste le titre).
2. Envoie ce message :

   > Voici une offre. Génère mon CV en LaTeX, ciblé sur cette offre, puis ma
   > lettre de motivation. Avant d'écrire, dis-moi quelles expériences tu as
   > choisies et pourquoi. Applique ta checklist finale.
   >
   > Offre :
   > [colle l'offre ici]

3. Lis les expériences qu'elle a choisies. **Si le choix te semble mauvais, dis-le**
   avant de la laisser écrire : "remplace le projet X par le projet Y, plus proche
   de l'offre".
4. Récupère le code LaTeX du CV. Il commence par `\documentclass` et se termine par
   `\end{document}`.

---

## Étape 4 : obtenir le PDF

1. Va sur overleaf.com et crée un compte gratuit.
2. Clique sur **New Project**, puis **Blank Project**, donne-lui un nom.
3. Efface tout le contenu du fichier `main.tex` qui s'affiche.
4. Colle le code LaTeX de ton CV à la place.
5. Clique sur **Recompile**. Le PDF apparaît à droite.
6. Clique sur l'icône de téléchargement au-dessus du PDF pour le récupérer.

Répète l'opération pour la lettre de motivation, dans un deuxième projet.

**Astuce :** garde un projet Overleaf "CV" et un projet "Lettre" que tu réutilises
en remplaçant le contenu à chaque fois. Tu vas plus vite.

---

## Étape 5 : après l'envoi

1. Note la candidature quelque part : entreprise, poste, date, lien de l'offre,
   statut. Un simple tableur suffit.
2. En cas de refus, ouvre la section 10 de ton profil et écris ce qui a manqué.
   L'IA le lira la prochaine fois, et ne refera pas la même erreur.

C'est ce qui sépare un générateur de CV d'un système qui progresse.

---

## En cas de problème

**Overleaf affiche une erreur rouge et pas de PDF.**
Copie le message d'erreur, renvoie-le à l'IA avec "corrige ce code LaTeX, voici
l'erreur". Dans 9 cas sur 10 c'est un caractère spécial mal échappé.

**Le CV déborde sur deux pages.**
Demande : "le CV fait deux pages, enlève l'expérience la moins pertinente pour
cette offre". Ne réduis jamais la taille de police.

**Les accents s'affichent bizarrement.**
Vérifie que la première ligne après `\documentclass` contient bien
`\usepackage[utf8]{inputenc}`, et que tu as copié le code en entier.

**Le texte ressemble à du texte d'IA.**
Dis-le franchement : "cette lettre sonne générée, réécris-la en racontant mes
expériences comme une histoire, et parle davantage de ce que fait l'entreprise".

**L'IA invente des choses que je n'ai pas faites.**
Réponds : "tu as inventé [X], il n'est pas dans mon profil, retire-le". Puis
vérifie que ton profil est bien joint à la conversation.
