# Gentle Mates Stats

Site de fan **non officiel**, sans lien avec Gentle Mates : résultats et statistiques des équipes
Gentle Mates (VALORANT, League of Legends, Rocket League, Call of Duty) depuis avril 2023.

- Site statique (Astro), sans base de données ni compte, sans script tiers.
- Un robot GitHub (`.github/workflows/robot.yml`) lit les résultats après chaque match et les enregistre dans `data/`.
- Chaque résultat affiche son niveau de vérification : « vérifié » (deux sources d'accord), « 1 source », ou « en attente ».

## Sources des données

- **PandaScore** — calendrier et résultats. Données reproduites ici à titre d'information, sous forme résumée, conformément à leurs conditions d'utilisation.
- **Leaguepedia** (lol.fandom.com) — détail des games de League of Legends, contenu sous licence [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

Détails et règles d'accès : [docs/SOURCES.md](docs/SOURCES.md). Équipes suivies : [docs/EQUIPES.md](docs/EQUIPES.md).

## Développement

```bash
npm ci
npm test        # tests (données d'exemple) + contrôles de sécurité
npm run build   # site dans dist/
npm run robot -- --forcer   # collecte (jeton PandaScore requis, jamais dans le dépôt)
```

Gentle Mates, VALORANT, League of Legends, Rocket League et Call of Duty sont des marques de leurs propriétaires respectifs.
