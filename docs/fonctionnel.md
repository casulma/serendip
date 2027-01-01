# Serendip — spécification fonctionnelle

Quiz de culture générale dans l'esprit des jeux télévisés, 100 % hors ligne. Des questions plus ou moins dures, mais toujours possibles.

## Contenu
- Banque de questions en 12 thèmes et 3 niveaux : Facile, Moyen, Corsé. Règles de rédaction : `docs/charte-questions.md`.
- Chaque question est rédigée par Claude, jugée à l'aveugle par un jury, triée par un sélectionneur, puis vérifiée contre l'article Wikipédia FR qu'elle cite.
- Rien d'éphémère : pas d'actualité, pas de records en cours.

## Une partie
- 5, 10, 15 ou 20 questions (10 par défaut).
- **Partie rapide** : les thèmes activés dans les réglages, pris à tour de rôle. **Thème** : un seul thème, choisi sur l'accueil. **Révision** : seulement les questions à revoir.
- Pour chaque question, on choisit comment répondre :
  - **Cash** : on tape la réponse, 3 points. Sont pardonnés les majuscules, accents et articles, les petites fautes de frappe sur les mots longs, le nom de famille seul, les chiffres en lettres. Les nombres doivent être exacts.
  - **Carré** : 4 propositions, 2 points.
  - **Duo** : 2 propositions (la bonne et la plus tentante), 1 point.
  - On peut descendre de Cash à Carré, puis de Carré à Duo, jamais remonter. « Je passe » vaut zéro.
- Un réglage permet d'ouvrir chaque question directement en Cash ou en Carré.
- Correction immédiate : bonne réponse, une phrase d'explication, lien vers l'article Wikipédia.
- « J'avais bon » : si le correcteur refuse une réponse tapée qui était juste, on la compte juste.
- Fin de partie : score sur 3 points par question, nombre de bonnes réponses par mode, récapitulatif.
- Quitter en cours de partie demande confirmation ; la partie abandonnée n'est pas comptée, ses réponses le sont.

## Questions à revoir
- Une question ratée, passée, ou trouvée en Carré ou en Duo passe **à revoir**.
- À partir du lendemain, elle revient dans les parties suivantes (30 % d'une partie au plus), avec le badge **À revoir**.
- Trouvée en Cash, elle sort des questions à revoir.
- L'accueil affiche leur nombre et permet de les réviser tout de suite.

## Progrès
Parties jouées, taux de réussite, série de jours consécutifs, questions sues ; réussite par mode de réponse et par thème.

## Réglages
Nombre de questions, niveaux, mode de réponse par défaut, thèmes de la partie rapide, règles du jeu, effacement de la progression.

## Interface
Français, thèmes clair et sombre, une couleur et un pictogramme par thème, retour haptique sur les réponses.

## Mise à jour de la banque
Au lancement, si la banque embarquée a changé, elle remplace l'ancienne. La progression est conservée pour les questions qui existent encore.
