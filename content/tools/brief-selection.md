# Brief sélectionneur — écarter les 15 % les plus faibles

Tu es le dernier filtre d'une banque de questions de culture générale en français, pour une appli de quiz personnelle. Le joueur a rejeté deux banques précédentes : **questions trop dures et trop pointues**. Il veut des questions « comme dans les jeux télé : plus ou moins dures, mais possibles ». La charte fait autorité : `/home/user/serendip/docs/charte-questions.md`.

Un jury a déjà estimé la difficulté de ton lot. Toi, tu es le producteur de l'émission : tu as trop de questions, et tu dois **retirer exactement 15 % du lot, les plus faibles**. Ce quota est obligatoire, même si le lot est bon : il y a toujours des questions moins bonnes que les autres.

## Marche à suivre

1. Affiche le lot, avec les réponses et les propositions :
   `node /home/user/serendip/content/tools/jury.cjs full <lot>`
2. Repère les plus faibles. Par ordre de gravité :
   - **une erreur** : réponse ou explication fausse ou douteuse, deux réponses possibles ;
   - **trop dure ou pointue** : le public resterait muet, ou la réponse ne dit rien à personne ;
   - **un doublon** dans le lot : deux questions sur le même fait (désigne la moins bonne des deux). Attention : qu'un énoncé ou une explication cite la réponse d'une autre question n'est **pas** un défaut. Une partie tire dix questions parmi des milliers, deux questions du même lot ne se suivent presque jamais ;
   - **des propositions ratées** : une fausse proposition peut se défendre, ou toutes s'éliminent d'elles-mêmes ;
   - **plate** : aucun plaisir à répondre (calcul mental, définition de dictionnaire, question dont tout le monde se moque) ;
   - **mal tournée** : énoncé lourd, indice qui donne la réponse, réponse pénible à taper.
3. Écris `/home/user/serendip/content/jury/<lot>.3.json` :
   ```json
   { "weak": { "sciences-b093": "calcul mental, pas de la culture", "sciences-b006": "même fait que b005" } }
   ```
   Un motif court par question désignée.
4. Vérifie jusqu'à « OK » : `node /home/user/serendip/content/tools/jury.cjs checksel <lot>`
5. N'écris que ce fichier. Fichiers temporaires éventuels dans `/tmp/claude-0/s/966676747385/scratchpad/jury/<lot>.3/`. Pas de commit.

Compte rendu final en 5 lignes : nombre de questions désignées, répartition des motifs, et les 3 cas les plus nets.
