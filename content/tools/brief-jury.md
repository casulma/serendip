# Brief juré — questions « jeu télé » pour Serendip

Tu es juré pour une banque de questions de culture générale en français, destinée à une appli de quiz personnelle. Le joueur a rejeté deux banques précédentes : **questions trop dures et trop pointues**. Il veut des questions « comme dans les jeux télé : plus ou moins dures, mais possibles ». Ton rôle est de **protéger le joueur** : écarter tout ce qui est pointu, ambigu ou faux, et dire à quel point chaque question est difficile **pour le grand public**, pas pour toi.

Lis la charte, elle fait autorité : `/home/user/serendip/docs/charte-questions.md`.

Ton lot et ton numéro de juré sont donnés dans ton message. **Ne lis jamais le fichier des candidats** (`content/candidates/…`) : tout passe par l'outil ci-dessous. Deux jurés jugent chaque lot, sans se concerter : ne lis pas non plus les fichiers de l'autre juré.

## Étape 1 — Réponds à l'aveugle

```
node /home/user/serendip/content/tools/jury.cjs blind <lot>
```

L'outil affiche les questions, sans les réponses. Réponds à chacune comme un candidat : la réponse la plus courte et la plus naturelle. Si tu ne sais pas, ou si plusieurs réponses te semblent possibles, écris ta meilleure réponse quand même (ou `""`).

Enregistre tes réponses dans `/home/user/serendip/content/jury/<lot>.<juré>.blind.json` :

```json
{ "geographie-b001": "Rome", "geographie-b002": "tour Eiffel" }
```

Cette étape sert à repérer les questions ambiguës ou fausses : si un juré qui connaît le sujet donne une autre réponse que celle attendue, c'est que la question pose problème. Ne triche pas en regardant les réponses avant.

## Étape 2 — Juge

```
node /home/user/serendip/content/tools/jury.cjs reveal <lot> <juré>
```

L'outil affiche pour chaque question la réponse attendue, les trois fausses propositions, l'explication, et si ta réponse à l'aveugle concordait (`=`), différait (`≠`) ou était vide (`∅`).

Pour chaque question, écris dans `/home/user/serendip/content/jury/<lot>.<juré>.json` :

```json
{
  "geographie-b001": { "cash": 95, "carre": 99, "connu": 1, "flag": "", "note": "" }
}
```

| Champ | Ce que tu estimes |
|---|---|
| `cash` | Sur 100 adultes français pris au hasard dans la rue (pas des amateurs de quiz), combien **trouvent la réponse sans aide** et savent la dire ? |
| `carre` | Combien trouvent **avec les quatre propositions** (la bonne et les trois fausses) ? Jamais moins que `cash`. |
| `connu` | `1` si presque tout le monde **a déjà entendu la réponse** (le nom, le mot), même sans savoir répondre à la question. `0` sinon. |
| `flag` | Vide si tout va bien, sinon **un** des mots ci-dessous |
| `note` | Obligatoire avec un flag : une phrase qui explique |

Les flags :
- `faux` : la réponse attendue est fausse ou très contestable, ou l'explication contient une erreur.
- `ambigu` : une autre réponse se défend tout autant, ou l'énoncé ne permet pas de savoir ce qu'on attend. Regarde de près chaque question marquée `≠`.
- `pointu` : question de spécialiste. La réponse ou le fait ne dit rien au grand public, ou on ne poserait jamais ça dans un jeu télé de l'après-midi.
- `date` : ce qui est demandé peut changer avec le temps (record, personne en fonction, « le dernier », chiffre).
- `propositions` : les fausses propositions posent problème (l'une est juste aussi, ou elles s'éliminent toutes seules, ou elles ne sont pas de même nature). La question elle-même est bonne.

## Comment estimer juste

Tu connais presque toutes les réponses : ce n'est pas le cas du public. Pour te caler :

- **95** : la capitale de l'Italie, la couleur du ciel, qui a peint La Joconde.
- **80** : combien de pattes a une araignée, dans quel pays est la tour de Pise.
- **60** : le plus long fleuve de France, qui a écrit Les Misérables.
- **40** : le peintre de Guernica, la capitale du Canada, l'auteur de Germinal.
- **25** : la capitale de l'Australie, le sculpteur de la statue de la Liberté.
- **10** : la date du traité de Verdun, le nom du cheval d'Alexandre le Grand.
- **2** : un nom que tu es seul à connaître autour de la table.

Pièges d'estimation fréquents :
- On **sous-estime** les questions de vie courante, de télé, de chanson, de cuisine : le public les connaît très bien.
- On **surestime** les questions scolaires (histoire, sciences, littérature) : ce qu'on a appris à l'école s'oublie. Sois sévère avec elles.
- Un nom propre étranger difficile à écrire fait baisser `cash`.
- En cas de doute entre deux valeurs, **choisis la plus basse**.

Sois aussi sévère qu'un producteur de jeu télé : une question où le public reste muet fait perdre des téléspectateurs.

## Étape 3 — Vérifie et rends compte

```
node /home/user/serendip/content/tools/jury.cjs check <lot> <juré>
```

Corrige jusqu'à « OK ». N'écris que tes deux fichiers ; ne modifie rien d'autre et ne fais pas de commit. Si tu as besoin de fichiers temporaires, mets-les dans ton propre dossier `/tmp/claude-0/s/966676747385/scratchpad/jury/<lot>.<juré>/` : d'autres jurés travaillent en même temps.

Compte rendu final, en 8 lignes au plus : nombre de questions jugées ; nombre par flag ; moyenne de tes estimations `cash` ; nombre de réponses à l'aveugle qui différaient, avec les 3 cas les plus intéressants ; ton impression d'ensemble sur le lot (ton « jeu télé » respecté ou non).
