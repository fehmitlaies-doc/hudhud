# Hudhud 2.0 — Lot 2 : révision intelligente (12 déc. 2026)

Branche `hudhud-2-lot2`, construite sur le lot 1. Rien n'est en ligne : `main` n'a pas changé.

## Ce qui change

- Chaque lettre devient une fiche, pour le quiz arabe et pour l'écriture. Une fiche note :
  - les tentatives, réussites et erreurs ;
  - les réussites seul ou avec aide ;
  - la dernière date, le niveau (0 à 5) et la prochaine révision.
- Réussite seule le jour prévu : un niveau de plus. La lettre revient après 1, 3, 7, 14, puis 30 jours.
- Réussite après une erreur : niveau gardé, la lettre revient le lendemain.
- Erreur au quiz : un niveau de moins, la lettre revient le lendemain. Aucune étoile n'est retirée.
- Dans la même séance :
  - quiz : une question ratée revient 2 questions plus tard, une fois, avec « Noch einmal 💪 » ;
  - écriture : une lettre réussie après une erreur revient au bouton « Nächster », après 2 autres lettres.
- Accueil : carte « 🔁 Meine Wiederholungen » sous la mission du jour.
  - Au plus 5 révisions par jour, même après une longue absence. La liste est fixée pour la journée.
  - Toucher une lettre ✏️ ouvre l'écriture. Toucher une lettre 🧠 lance un petit quiz avec les lettres dues.
- Écriture : les 2 ⭐ de révision sont donnés quand la révision est due. La règle « après 3 jours » du lot 1 disparaît.
- Espace parents :
  - nombre de révisions du jour et lettres bien ancrées ;
  - explication en une phrase ;
  - bouton pour revenir aux progrès d'avant les révisions.

## Données

- Le tout reste dans le même `localStorage` (`hudhud-v1`), sur l'appareil seulement. Aucun envoi, aucun service payant.
- Migration (schéma 3), sans perte :
  - chaque lettre déjà tracée devient une fiche de niveau 1, due le lendemain de sa dernière écriture ou aujourd'hui ;
  - les statistiques du quiz (`lstats`) deviennent des fiches dues aujourd'hui. Une lettre plus souvent ratée que réussie est au niveau 0 et passe en premier.
- `traceLog` et `lstats` restent tels quels.
- Copie automatique avant migration :
  - `hudhud-v1-vor-lot1` si les données datent d'avant le lot 1 ;
  - `hudhud-v1-vor-lot2` si elles datent du lot 1.
- Un ancien code de sauvegarde restauré recrée ses propres fiches. Il ne garde pas celles de l'appareil.

## Vérifié (automatiquement, dans Chromium, le 12 déc. 2026)

`node tests/lot2.mjs` : 31 contrôles, tous réussis.
- Calendrier, erreur et aide.
- 5 révisions au plus après 30 jours d'absence.
- Ordre des révisions.
- Migration :
  - étoiles, tracés, sourates et `lstats` conservés ;
  - copies de sauvegarde ;
  - passage lot 1 → lot 2.
- Carte, quiz de révision, question reproposée et lettre reproposée à l'écriture.
- Rechargement, espace parents, restauration d'un ancien code, appareil neuf sans carte vide.
- Aucune erreur JavaScript.

`node tests/lot1.mjs` : 21 contrôles, tous réussis. Deux contrôles adaptés à la nouvelle règle de révision.

Captures en simulation iPad et iPhone. **Rien n'a été testé sur un vrai iPhone ni sur un vrai iPad.**

## À tester avec l'enfant (10 minutes, puis le lendemain)

1. Jour 1 : sur l'accueil, la carte « Meine Wiederholungen » montre-t-elle des lettres ? Les comprend-il sans aide ?
2. Toucher une lettre ✏️ et l'écrire : il gagne 2 ⭐ et la lettre devient verte ✓.
3. Toucher une lettre 🧠 : petit quiz. Se tromper exprès une fois : la question revient, sans perte d'étoile.
4. Au quiz normal, une erreur ajoute une question. Le trouve-t-il juste ou agaçant ?
5. Jour 2 : les lettres ratées la veille reviennent-elles ?
6. Noter ses phrases exactes.

## Limites connues

- Les mots, les sons (Vokale), les nombres et le Coran n'ont pas encore de fiche. Seules les lettres arabes du quiz et l'écriture en ont.
- Les intervalles sont fixes (1, 3, 7, 14, 30). Ils ne s'adaptent pas encore au temps de réponse.
- La carte ne compte pas pour la mission du jour, pour ne pas allonger la séance.
