# Lessons form

The class corpus (`corpus/lessons.json`) grows from what students send after a rejection, a jury or an interview they obtained. The skill already gives each student a short anonymous text to send (workflow 7). A form makes the collection easier than private messages.

## Questions to put in the form

Keep it anonymous: no name, no email collection.

1. « Domaine » (single choice): Web et full stack, Data et IA, Embarqué et systèmes, Électronique et FPGA, Télécoms et réseaux, Cybersécurité, Automatique et robotique, Énergie et électrotechnique, Conseil et gestion de projet, Toutes candidatures.
2. « Entreprise ou secteur » (short text): « Le nom, ou seulement le secteur si tu préfères. »
3. « Poste et contrat » (short text): « Par exemple : ingénieur perception, stage. »
4. « Mois de la réponse » (short text): « AAAA-MM. »
5. « D'où vient ce retour ? » (single choice): Refus d'une entreprise, Jury ou simulation d'entretien, Mon propre bilan.
6. « Ce qui manquait » (paragraph): « Une idée par ligne. »
7. « Ce qui était en trop » (paragraph): « Une idée par ligne. »
8. « La règle à retenir » (paragraph): « Ce que tu ferais autrement la prochaine fois. »
9. « Sur quelles offres cette règle s'applique-t-elle ? » (short text, optional): « Quelques mots-clés séparés par des virgules, par exemple : perception, véhicule autonome. Laisse vide si elle vaut pour toutes. »

The text the skill prints follows the same order (Domaine, Entreprise ou secteur, Poste et contrat, Ce qui manquait, Ce qui était en trop, Règle à retenir): a student can paste it field by field.

## Monthly curation

1. Read the new answers. Drop what names a person, what is a complaint without a rule, and duplicates of a lesson already in the corpus.
2. Add each lesson kept to `corpus/lessons.json`: `id` (`AAAA-MM-slug`), `domain` (the code of the domain), `company`, `role`, `contract`, `date`, `missing`, `superfluous`, `rule`, `source` (`refus`, `jury` or `personnel`), and `scope` when the answer to question 9 is not empty.
3. Set `lastCuration` in `corpus/meta.json`, and `formUrl` to the public address of the form once it exists: the skill then gives that address to students.
4. Run `npm run corpus`, then `npm test`, then `npm run skill`, and share the new zip.

A lesson is served to every student of its domain (12 at most, the most recent first), and only for the offers that contain one of its `scope` words when it has a scope.
