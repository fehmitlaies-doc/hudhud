# Hudhud 2.0 — Lot 3a : « Weiterlernen » et carte de révision visible (12 déc. 2026)

Branche `hudhud-2-lot3`, construite sur `main` (lots 1 et 2 en ligne). Rien de ce lot n'est en ligne.

## Ce qui change

- **Bouton vert « ▶️ Weiterlernen » en haut de l'accueil.** Il propose une seule étape, la plus utile :
  1. la révision du jour encore à faire, la plus urgente d'abord ;
  2. sinon, la première tâche de la mission du jour encore à faire ;
  3. sinon, « 🌙 Für heute alles geschafft! ». Le bouton n'ouvre alors rien d'autre : Hudhud félicite l'enfant, sans prolonger la séance.
- **Le libre accès reste entier.** Les mondes, le quiz et le Spielplatz ne changent pas.
- **La carte « Meine Wiederholungen » est toujours visible.** Avant, elle était cachée quand rien n'était dû, ce qui prêtait à confusion. Elle affiche maintenant un message dans deux cas :
  - appareil sans données : « Noch nichts zu wiederholen. Schreib einen Buchstaben: morgen kommt er hier wieder! » ;
  - aucune révision due aujourd'hui : « Heute gibt es nichts zu wiederholen. 🌟 ».

## Vérifié (automatiquement, dans Chromium, le 12 déc. 2026)

- `node tests/lot3.mjs` : 10 contrôles réussis.
- `tests/lot1.mjs` (21) et `tests/lot2.mjs` (31) réussis. Un contrôle du lot 2 a été adapté à la carte toujours visible.
- Captures faites en simulation iPhone et iPad. **Rien n'a été testé sur un vrai appareil.**

## À tester avec l'enfant

1. Sans aide, comprend-il le bouton vert et l'utilise-t-il ?
2. Quand tout est fait, accepte-t-il « Für heute alles geschafft » ?

## Reste du lot 3 (pas commencé)

- Référentiel de compétences et niveau réglable par le parent.
- Audit des écrans : arabe, RTL, boutons, consignes.
- Runner : perspective, sons, écran de fin.

# Lot 3b : audit des écrans (12 déc. 2026)

Branche `hudhud-2-lot3b`, construite sur `main`.

Nouvel outil `tests/audit-ecrans.mjs`. Il parcourt les 10 écrans en simulation iPhone (375 px) et iPad (820 px) et contrôle trois points :
- les zones tactiles font au moins 44 px ;
- le texte arabe fait au moins 18 px ;
- le texte arabe porte la balise `lang="ar"`.

Avant : 22 boutons trop petits et 13 textes arabes trop petits.
- Boutons « Anhören », « Zeig mir wie », lecture des versets, choix عربي/ABC/abc/123, thèmes des mots.
- Noms arabes des mondes à 13,6 px et réponses arabes du quiz à 16,8 px.
- Balise `lang="ar"` : rien à corriger.

Après : aucun problème (`node tests/audit-ecrans.mjs --strict`). Lots 1, 2 et 3a toujours réussis. Les captures iPhone montrent que tout tient sans débordement. **Rien n'a été testé sur un vrai appareil.**
