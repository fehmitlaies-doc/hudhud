# Hudhud 2.0 — Lot 1 (11 déc. 2026)

Branche `hudhud-2-lot1`. La version en ligne (branche `main`, GitHub Pages) n'est pas modifiée tant que le Dr Fehmi n'a pas donné son accord.

## Ce qui change

**Récompenses de l'écriture.** Avant, une lettre déjà tracée ne rapportait plus rien. Maintenant, chaque tracé réussi est récompensé :
- 3 ⭐ la première fois ;
- 2 ⭐ quand on revient à une lettre après au moins 3 jours (révision). Remplacé au lot 2 par la révision programmée (1, 3, 7, 14, 30 jours) ;
- 1 ⭐ quand on la refait le même jour, jusqu'à 3 fois par lettre et par jour ;
- ensuite, un éloge sans étoile, avec « Probier jetzt einen anderen Buchstaben! ».

Autres règles :
- Une même tentative n'est jamais créditée deux fois, ni par un double toucher ni par un rechargement.
- Une erreur ne retire jamais d'étoile.
- Après une erreur corrigée, Hudhud dit « Toll korrigiert! ».
- La mission du jour rapporte 5 ⭐ au lieu de 3.
- Les valeurs se règlent dans `TRACE_REWARD`, en haut du script.

**Données de l'enfant.**
- Au premier lancement, une copie de ses progrès est gardée sur l'appareil (clé `hudhud-v1-vor-lot1`).
- La migration ajoute un journal des tracés (`traceLog`) et ne supprime rien.
- Dans l'espace parent, le bouton « Revenir aux progrès d'avant la mise à jour » remet cette copie.
- Le code de sauvegarde existant fonctionne toujours.

**Runner.**
- Les trains ont 2 à 4 wagons, et 3 à 5 avec rampe. Ils font 3,6 à 9 unités, contre 2,4 à 3,6 avant (1,5 à 3,75 fois plus long). Ils s'allongent au fil de la partie.
- Nouveau : des ponts dans le sens de la course (6 à 10 unités). On y monte par la rampe orange et on y ramasse des pièces. On peut aussi passer dessous.
- Plus tard dans la partie, deux trains peuvent rouler côte à côte, toujours à gauche et à droite.
- Règle de sécurité : il existe toujours un chemin. Un train au milieu reste seul, et deux trains en même temps occupent les voies extérieures, ce qui laisse le milieu libre.
- Le glissement agit pendant le geste, sans attendre que le doigt se lève.
- Correction : les objets des deux premières rangées étaient tous placés au même endroit.

## Vérifié (automatiquement, dans Chromium, le 11 déc. 2026)

`node tests/lot1.mjs` : 21 tests passent. Ils vérifient :
- le barème ;
- la migration d'un état au format actuel (étoiles, tracés, sourates conservés ; copie créée) ;
- un vrai tracé sur le tableau ;
- le double crédit, l'erreur, le rechargement ;
- 40 parties de Runner simulées (2 527 rangées), sans aucune partie impossible.

Contrôle : sans la règle de sécurité, 15 parties sur 40 contiennent un piège.

Captures faites en simulation iPhone 13 et iPad. **Rien n'a été testé sur un vrai iPhone ni sur un vrai iPad.**

## À tester avec l'enfant (10 minutes)

1. Écrire une lettre qu'il connaît déjà : il doit gagner des étoiles.
2. L'écrire encore 3 fois, puis une 4e : à la 4e, il reçoit seulement un éloge.
3. Faire une erreur, puis réussir : aucune étoile perdue.
4. Runner :
   - les trains sont-ils assez longs ?
   - les ponts lui plaisent-ils ?
   - le jeu est-il trop difficile ?
   - le glissement réagit-il bien ?
5. Noter ses phrases exactes.

## Non fait dans ce lot (voir le backlog)

- Perspective, sons, écran de fin, performance mesurée sur appareil réel.
- Récompenses des autres exercices : elles sont cohérentes (1 ⭐ par bonne réponse au quiz et au comptage ; découverte d'une lettre une seule fois).
- Seule exception : décocher « sourate apprise » retire les 5 ⭐ donnés en la cochant. Ce n'est pas une sanction pour une erreur, mais l'annulation d'un clic.
