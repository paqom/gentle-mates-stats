# Sources de données — ce qu'on lit, et à quelles conditions

Relevé le 19 décembre 2026. À relire si une source change ses conditions.

## PandaScore (résultats : VALORANT, LoL, Call of Duty, Rocket League)

- Conditions : https://www.pandascore.co/terms-and-condition
- Offre « Fixture » gratuite, attribuée par défaut à la création du compte : calendrier et résultats des matchs. Les détails (maps, stats joueurs) sont dans les offres payantes (Historical et plus).
- **§ 6.3** : PandaScore autorise à reproduire les données **sur son propre site, à titre d'information**, sans les commercialiser. Il est **interdit de donner un accès direct** à leur base, à leur API, ou à une partie du site pandascore.co (en particulier les adresses de leur application) → sur notre site, « PandaScore » est cité **sans lien**.
- **§ 6.4** : interdit de transmettre les données brutes telles quelles à un tiers, gratuitement ou non → on ne publie que nos fichiers normalisés (date, adversaire, score, gagnant de chaque map), jamais les réponses brutes de l'API. ⚠️ Point à trancher avec le propriétaire du site avant de rendre le dépôt public (voir le plan, Task 13).
- Constaté le 19/12/2026 avec l'offre gratuite : date, adversaire, score, gagnant et durée de chaque map ; **pas le nom des maps** ni les stats joueurs. Limite : 1 000 requêtes par heure.
- Les données de test (`tests/fixtures/pandascore/`) ont la forme des vraies réponses mais des valeurs inventées : aucune réponse brute de PandaScore n'est dans le dépôt.
- Le jeton d'accès est personnel : secret GitHub `PANDASCORE_TOKEN`, jamais dans le dépôt.
- Rythme : le robot fait quelques requêtes par passage, 1 par seconde au plus.

## Leaguepedia (détail des games LoL)

- Wiki lol.fandom.com, contenu sous licence **CC BY-SA 3.0** → crédit « Leaguepedia » avec lien vers la page du tournoi, sur chaque match concerné et en pied de page.
- API Cargo (`https://lol.fandom.com/api.php?action=cargoquery`) utilisable sans compte. Pour un visiteur anonyme, la limite constatée par d'autres projets est d'environ **une requête toutes les 30 à 40 s** ; le dépassement renvoie une erreur `ratelimited` dans la réponse (code HTTP 200).
- Notre robot : User-Agent `GentleMatesStats/1.0 (https://github.com/paqom/gentle-mates-stats)`, **40 s entre deux requêtes**, et il arrête la lecture au premier `ratelimited` (nouvel essai au passage suivant).
- Tables lues : `ScoreboardGames` (équipes, gagnant, date, durée, numéro de game) et `ScoreboardPlayers` (joueur, équipe, champion, kills, morts, assists, CS, or, dégâts).

## Liquipedia (plus tard, si la demande d'accès gratuit est acceptée)

- Conditions : https://liquipedia.net/api-terms-of-use — lecture automatique des pages interdite, API MediaWiki réservée à l'édition, seule l'API LPDB avec clé. Plan gratuit : code du projet open source, crédit CC BY-SA.

## Sources interdites aux robots (jamais lues automatiquement)

- vlr.gg (conditions d'utilisation : pas d'accès automatisé), HLTV.
