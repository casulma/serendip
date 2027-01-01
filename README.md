# Serendip

Appli mobile personnelle de culture générale, dans l'esprit des jeux télévisés, 100 % hors ligne. Pour chaque question on choisit de répondre en **Cash** (on tape la réponse), en **Carré** (4 propositions) ou en **Duo** (2 propositions). Les questions ratées reviennent plus tard, marquées « À revoir ». Spécification : `docs/fonctionnel.md`.

- `content/` : la banque de questions et sa chaîne de fabrication.
- `app/` : l'appli Expo (React Native), Android d'abord.

## Questions

Règles de rédaction : `docs/charte-questions.md`. La fabrication se fait en quatre temps :

1. **Rédaction** par lots thématiques (`content/tools/lots.json`) dans `content/candidates/`, selon `content/tools/brief-redacteur.md`.
2. **Contrôles** de chaque lot : format (`node content/tools/validate.cjs <lot>`) et Wikipédia (`node content/tools/wikicheck.cjs <lot>`).
3. **Jury à l'aveugle** : un juré répond sans voir la réponse, puis estime la part du public qui trouverait (`content/tools/brief-jury.md`). Un sélectionneur retire ensuite les 15 % les plus faibles du lot (`content/tools/brief-selection.md`). Verdicts dans `content/jury/`.
4. **Sélection** : seules les questions que le jury valide entrent dans `content/questions/`, avec le niveau qu'il a mesuré.

```bash
pnpm install
pnpm --filter @serendip/content select   # candidates + jury → content/questions/ (rapport : out/report-selection.md)
pnpm --filter @serendip/content all      # vérifie contre Wikipédia puis construit out/pack.json
```

## Appli

Le pack est copié dans `app/assets/pack/` par `app/scripts/sync-pack.mjs` (lancé par `start`, `typecheck` et le build EAS).

```bash
cd app
npx eas-cli login
npx eas-cli build -p android --profile preview
```

Vérifications avant commit : `pnpm lint && pnpm typecheck && pnpm test`.
