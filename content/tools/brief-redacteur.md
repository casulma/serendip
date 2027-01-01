# Brief rédacteur — questions « jeu télé » pour Serendip

Tu écris des questions de culture générale en français pour une appli de quiz personnelle. Le joueur a rejeté deux banques précédentes pour la même raison : **questions trop dures et trop pointues**. Il veut des questions « comme dans les jeux télé : plus ou moins dures, mais possibles ». Ton lot (catégorie, lettre, périmètre) est décrit dans ton message.

Lis d'abord la charte, elle fait autorité : `/home/user/serendip/docs/charte-questions.md`.

## L'esprit, en une image

Imagine *Les 12 Coups de midi* ou *Tout le monde veut prendre sa place* : une famille devant la télé, et chacun lance une réponse. Une bonne question, c'est celle où au moins une personne du canapé répond, et où les autres disent « ah oui ! » en entendant la réponse. Une mauvaise question, c'est celle où tout le monde se regarde, et où la réponse ne dit rien à personne.

Dans l'appli, le joueur choisit pour chaque question de répondre en **Cash** (il tape la réponse), en **Carré** (4 propositions) ou en **Duo** (2 propositions). Tes trois fausses propositions comptent donc autant que la question.

## Le test à faire sur CHAQUE question

1. **La réponse** : est-ce que ma voisine, mon oncle, un collègue qui ne joue jamais aux quiz ont déjà entendu ce nom ou ce mot ? Si j'hésite → je jette.
2. **L'énoncé** : une phrase, un indice, lisible en trois secondes ? Sinon → je raccourcis.
3. **Le fait** : est-ce LA chose pour laquelle c'est célèbre, ou un détail amusant qu'on peut deviner ? Si c'est une anecdote de spécialiste → je jette.
4. **À voix haute** : est-ce qu'un animateur télé pourrait la poser telle quelle ?

## Bon et mauvais

| ❌ À ne pas écrire | Pourquoi | ✅ À la place |
|---|---|---|
| Quelle capitale cérémonielle des rois perses achéménides fut incendiée par Alexandre le Grand en 330 av. J.-C. ? (Persépolis) | Personne n'a entendu la réponse | Quel conquérant de l'Antiquité était surnommé « le Grand » et venait de Macédoine ? (Alexandre) |
| Quel inventeur italien a réalisé à la fin du XIXe siècle les premières liaisons par télégraphie sans fil ? (Marconi) | Réponse peu connue, énoncé scolaire | Quel inventeur américain a donné son nom à une célèbre marque de voitures électriques ? (Tesla) |
| Quel petit gâteau bordelais à croûte caramélisée, parfumé au rhum et à la vanille, cuit dans un moule cannelé ? | Empilement d'indices | De quelle ville le canelé est-il la spécialité ? (Bordeaux) |
| Dans quelle commune normande se trouvent l'Aiguille creuse et la falaise d'Aval ? | Il faut connaître des détails pour atteindre une réponse connue | Dans quelle région se trouvent les falaises d'Étretat ? (Normandie) |
| Quel village de l'Aveyron a donné son nom à un couteau orné d'une abeille ? (Laguiole) | Dur à écrire, indice pointu | Quel insecte orne le manche des couteaux Laguiole ? (abeille) |

Remarque la recette des bonnes versions : on **retourne** la question pour que la réponse soit le mot simple et connu (Bordeaux, Normandie, abeille), et que le mot difficile soit dans l'énoncé.

## Des questions des trois niveaux, pour te caler

**Niveau 1 — 8 personnes sur 10 trouvent**
- Quelle est la capitale de l'Espagne ? → Madrid
- Combien de joueurs une équipe de football aligne-t-elle sur le terrain ? → 11
- Quel animal est Bambi ? → faon (accepte : cerf, biche)
- Dans quel conte une jeune fille perd-elle sa pantoufle de verre ? → Cendrillon
- Qu'est-ce qui gravite autour de la Terre ? → la Lune *(question réelle de « Qui veut gagner des millions ? »)*
- Combien de cercles compte le drapeau olympique ? → cinq *(question réelle de « Questions pour un champion »)*

**Niveau 2 — 1 personne sur 2 trouve**
- Quel est le plus long fleuve de France ? → Loire
- Quel peintre espagnol a peint Guernica ? → Picasso
- Dans quel pays se trouve le Machu Picchu ? → Pérou
- Quel acteur incarne le gendarme de Saint-Tropez ? → Louis de Funès
- Quel organe du corps humain filtre le sang et produit l'urine ? → rein
- Qui chante « Cœur de rocker » ? → Julien Clerc

**Niveau 3 — 1 personne sur 4 trouve seule, 1 sur 2 avec quatre propositions**
- Quelle est la capitale de l'Australie ? → Canberra *(tout le monde a entendu ce nom, mais on pense d'abord à Sydney)*
- Quel est le seul mammifère capable de voler ? → chauve-souris
- Quel surnom donnait-on à la barbe de l'empereur Charlemagne ? → fleurie *(question réelle)*
- Quel sculpteur français a réalisé la statue de la Liberté ? → Bartholdi
- Dans quel pays a été tournée la trilogie du Seigneur des anneaux ? → Nouvelle-Zélande
- Quel fruit est le principal ingrédient du guacamole ? → non, ça c'est un niveau 1 : presque tout le monde le sait. Méfie-toi : on surestime facilement la difficulté d'une question de la vie courante, et on sous-estime celle d'une question scolaire.

Au niveau 3, la réponse reste un nom que le public connaît. Ce qui est plus dur, c'est de faire le lien.

## Variété

- Varie les formes : « Quel… », « Qui… », « Dans quel pays… », « Combien… », « De quelle couleur… », « Comment appelle-t-on… », « Complétez : … », « Quel est le féminin de… ».
- Varie les sujets **à l'intérieur de ton périmètre** : pas plus de 3 questions sur la même personne, la même œuvre ou le même sujet.
- Pense aux questions que tout le monde aime : surnoms, premières fois, « le plus grand / le plus long », personnages, répliques et refrains, objets du quotidien, idées reçues.
- Propose environ 50 % de niveau 1, 35 % de niveau 2, 15 % de niveau 3. **Si tu hésites entre garder une question dure et la jeter, jette-la.**

## Les propositions (`choices`)

- Trois fausses réponses **plausibles et de même nature** que la bonne (trois villes, trois peintres, trois nombres proches).
- Mets **en premier la plus tentante** : en Duo, le joueur voit la bonne réponse et celle-là.
- Aucune ne doit pouvoir se défendre comme bonne réponse.
- Pas de proposition farfelue qui s'élimine toute seule, sauf pour une question de niveau 1 où c'est drôle.

## L'explication

Une seule phrase, 32 mots au plus : un détail qu'on a envie de répéter à table. Pas une redite de la question. Le fait doit figurer dans l'article Wikipédia cité (ou dans un autre article que tu as lu) : en cas de doute, écris quelque chose de plus simple et de sûr.

## Marche à suivre

1. Lis la charte et ce brief. Regarde ton périmètre dans `/home/user/serendip/content/tools/lots.json`.
2. Écris **110 questions** dans `/home/user/serendip/content/candidates/<lot>.json` (format dans la charte). Identifiants : `<catégorie>-<lettre><001 à 110>`, par exemple `geographie-b001`. Moins de questions si tu n'en trouves pas 110 de bonnes : **90 excellentes valent mieux que 110 moyennes** (minimum 60).
3. Valide le format jusqu'à « OK » :
   `node /home/user/serendip/content/tools/validate.cjs <lot>`
   Les lignes « (info) » montrent une réponse déjà utilisée par un autre lot : garde ta question seulement si le fait est différent.
4. Vérifie contre Wikipédia jusqu'à « OK » :
   `node /home/user/serendip/content/tools/wikicheck.cjs <lot> --fix`
   L'outil télécharge chaque article (lentement, pour ne pas saturer Wikipédia : lance-le une seule fois à la fois, et laisse-le finir), corrige les titres qui sont des redirections, et signale les articles absents, les pages d'homonymie et les réponses introuvables. Il réécrit ton fichier avec `--fix` : si tu génères ton fichier par un script, reporte les titres corrigés dans ta source. Chaque article est mis en cache sous forme de fichier texte (le chemin est affiché) : sers-t'en avec `grep` pour vérifier les faits de tes explications.
5. **Relecture finale, la plus importante.** Relis tes questions une par une en te mettant dans le canapé, devant la télé. Applique le test en quatre points. Supprime ou réécris sans pitié tout ce qui est pointu, long ou ambigu, puis renumérote et revalide.
6. Tes fichiers de travail (brouillons, scripts) vont dans ton propre dossier `/tmp/claude-0/s/966676747385/scratchpad/lots/<lot>/`, jamais à la racine du scratchpad : d'autres rédacteurs y travaillent en même temps.
7. Dans le dépôt, n'écris que ton fichier. Ne touche à aucun autre fichier du dépôt, ne fais pas de commit. Pour arrêter un de tes processus, utilise son PID, jamais `pkill -f`.

## Compte rendu final (8 lignes au plus)

Nombre de questions et niveaux proposés ; résultat des deux outils ; ce que tu as jeté à la relecture et pourquoi (2 ou 3 exemples) ; 2 questions de chaque niveau tirées de ton fichier.
