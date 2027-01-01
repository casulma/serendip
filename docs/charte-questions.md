# Charte des questions Serendip (v3)

Le modèle, ce sont les **jeux télévisés de culture générale** : *Les 12 Coups de midi*, *Tout le monde veut prendre sa place*, *Qui veut gagner des millions ?*, *Questions pour un champion*. Des questions plus ou moins dures, mais **toujours possibles** : devant sa télé, on a l'impression qu'on aurait pu répondre.

## La règle d'or

> Quand le joueur découvre la réponse, il doit se dire « ah oui, bien sûr ! » ou « je l'avais sur le bout de la langue » — jamais « connais pas ».

Ce qui rend une question dure, c'est **le chemin** vers la réponse, jamais l'obscurité de la réponse. Une question dure porte sur quelque chose que tout le monde connaît, vu sous un angle moins évident.

## Les quatre exigences

1. **Une réponse connue de tous.** Un nom, un lieu, un objet, un mot que n'importe quel adulte a déjà entendu : à l'école, à la télé, dans la vie courante. Si un Français sur deux n'a jamais entendu la réponse, la question est à jeter, quel que soit son niveau.
2. **Un énoncé court.** Une seule phrase, 8 à 15 mots en général, 22 au plus. Un seul indice, pas d'empilement (« Quel écrivain, né à…, auteur de…, prix… »).
3. **Un fait central.** On interroge sur ce qui rend la chose célèbre, ou sur un détail amusant et devinable. Pas sur une anecdote de spécialiste.
4. **Une réponse facile à donner.** 1 à 3 mots, simples à écrire. Le nom de famille seul suffit toujours pour une personne.

## Les trois niveaux

Tous les niveaux respectent les quatre exigences. Le niveau mesure seulement la part du public qui trouve **sans aide**.

| Niveau | Nom | Repère | Exemples |
|---|---|---|---|
| 1 | Facile | 8 personnes sur 10 trouvent | « Quelle est la capitale de l'Italie ? » · « Combien de pattes a une araignée ? » · « Qui a peint La Joconde ? » |
| 2 | Moyen | 1 personne sur 2 trouve | « Quel est le plus long fleuve de France ? » · « Quel peintre espagnol a peint Guernica ? » · « Dans quel pays se trouve le Machu Picchu ? » |
| 3 | Corsé | 1 personne sur 4 trouve seule, mais une sur deux avec quatre propositions | « Quelle est la capitale de l'Australie ? » · « Quel est le seul mammifère capable de voler ? » |

Il n'y a **pas de niveau « expert »**. Une question que seuls les passionnés de quiz trouvent n'a pas sa place, même au niveau 3.

## Format (`content/candidates/<lot>.json`, puis `content/questions/<categorie>.json`)

```json
{
  "category": "geographie",
  "questions": [
    {
      "id": "geographie-b001",
      "difficulty": 1,
      "question": "Quelle est la capitale de l'Italie ?",
      "answer": "Rome",
      "accept": [],
      "choices": ["Milan", "Naples", "Venise"],
      "explanation": "Rome abrite aussi un autre État en plein cœur de la ville : le Vatican, le plus petit pays du monde.",
      "wikipedia": "Rome"
    }
  ]
}
```

| Champ | Règle |
|---|---|
| `id` | `<categorie>-<lettre du lot><3 chiffres>` |
| `difficulty` | 1, 2 ou 3 : proposition du rédacteur. Le niveau final est fixé par le jury |
| `question` | Une phrase, finit par « ? », 22 mots au plus. Ne contient pas la réponse |
| `answer` | 1 à 3 mots (4 au plus), la forme la plus courante. Sans article : « tour Eiffel », « kangourou » |
| `accept` | Autres formes justes : autre nom, orthographe admise, chiffres et lettres. Le nom de famille seul et les fautes de frappe sont déjà acceptés par l'appli |
| `choices` | 3 fausses réponses **plausibles et de même nature**. La première est la plus tentante : c'est elle qui reste en « Duo » |
| `explanation` | Une phrase (32 mots au plus) : un détail qui fait sourire ou qu'on a envie de répéter. Vérifiée dans l'article |
| `wikipedia` | Titre exact d'un article de Wikipédia en français où figure la réponse |

## Ce qu'on ne veut pas

- Une réponse que le grand public n'a jamais entendue (Persépolis, Talos, le Deccan, Hispaniola).
- Un énoncé qui empile les indices savants pour « aider ».
- Les dates : pas de date de naissance, et une année comme réponse dans 1 question sur 20 au plus, parmi les dates que tout le monde a apprises (1789, 1515, 1918, 1969…).
- Les chiffres précis (populations, superficies, records qui changent).
- L'actualité et ce qui peut changer : personnes en fonction, records en cours, « le dernier en date ».
- Les questions pièges où deux réponses se défendent, et les énoncés ambigus.
- Deux questions sur le même fait.

## Comment la banque est fabriquée

1. **Rédaction** par lots thématiques (`content/tools/lots.json`), avec surproduction.
2. **Vérification** : format (`content/tools/validate.cjs`) et Wikipédia (`content/tools/wikicheck.cjs`).
3. **Jury à l'aveugle** : un juré (deux pour les premiers lots) répond sans voir la réponse, puis estime la part du public qui trouverait. Une question où le juré donne une autre réponse est ambiguë : elle est écartée. Une question jugée trop pointue ou trop dure aussi.
4. **Sélectionneur** : il retire les 15 % les plus faibles de chaque lot (doublons, énoncés qui soufflent la réponse, questions plates).
5. **Sélection** (`content/src/select.ts`) : seules les questions validées par le jury entrent dans `content/questions/`, avec le niveau fixé par le jury.
