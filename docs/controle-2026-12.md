# Contrôle des premières données — 19 décembre 2026

Données collectées par le robot (`npm run robot -- --forcer --depuis 2023-04-01`) : **487 matchs**
de 7 équipes, d'avril 2023 à aujourd'hui (plus les matchs déjà programmés).

## 1. Contrôle automatique à deux sources (LoL)

PandaScore et Leaguepedia, lus séparément, donnent exactement le même résultat (état, score,
gagnant de chaque game) pour **86 matchs LoL sur 101** → statut « vérifié ». Les 15 autres
(Coupe de France, Red Bull League of Its Own, quelques matchs absents de Leaguepedia) restent « 1 source ».
**Aucun désaccord** entre les deux sources.

## 2. Contrôle manuel : finales et grands événements comparés à la presse

| Événement | Nos données | Source de comparaison | Résultat |
|---|---|---|---|
| VCL Ascension EMEA 2023 — finale | 3-0 contre Apeks | [valorantesports.com](https://valorantesports.com/en-GB/news/vct-ascension-emea-recap-france-s-finest-take-the-crown), [Tracker.gg](https://tracker.gg/valorant/articles/gentle-mates-crowned-vct-emea-ascension-champions) | ✅ identique |
| VCT Masters Santiago 2026 | 2-0 EDG, 2-0 Liquid (qualifiés), puis 0-2 NS RedForce, 1-2 All Gamers (éliminés parmi les premiers) | [VLR](https://www.vlr.gg/629245/gentle-mates-deconstructs-edg-to-start-swiss-at-santiago), [The Spike](https://www.thespike.gg/valorant/news/paper-rex-and-gentle-mates-clinch-playoff-spots-at-masters-santiago/7706) | ✅ cohérent |
| VCT Game Changers Championship 2026 — finale | 2-3 contre KRÜ Blaze | [Orange Sports](https://sports.orange.fr/plus-de-sport/article/esport-valorant-gentle-mates-s-incline-en-finale-des-gcc-exclu-CNT000002tvFxu.html) | ✅ identique |
| RLCS Major Boston 2026 — finale | 4-2 contre Vitality, maps V V D D V V | [Esports Insider](https://esportsinsider.com/2026/02/gentle-mates-crowned-rlcs-boston-major-champion), [rocketleague.com](https://www.rocketleague.com/news/at-the-2026-rlcs-boston-major-gentle-mates-get-the-win) | ✅ identique, ordre des maps compris |
| RLCS Club Championship Kick-Off 2027 — finale | 4-1 contre Twisted Minds | [Insider Gaming](https://insider-gaming.com/gentle-mates-win-rlcs-club-championship-2027-kick-off/) | ✅ identique |
| CDL Major 1 2026 — parcours et finale | 0-3 OpTic, 3-2 FaZe, puis 4-3 OpTic en finale | [Esports Insider](https://esportsinsider.com/2026/02/paris-gentle-mates-wins-cdl-major-1-2026) | ✅ identique |
| EMEA Masters Summer 2025 (LoL) | 4 victoires - 2 défaites en phase suisse, puis 1-3 contre Rossmann Centaurs | [Sheep Esports](https://www.sheepesports.com/articles/sources-gentle-mates-set-to-leave-league-of-legends/en) + Leaguepedia | ✅ identique |

**Zéro écart sur les 7 événements contrôlés (34 matchs).**

## 3. Problème trouvé et corrigé

- PandaScore listait à Masters Santiago un match « annulé » contre Paper Rex qui n'a jamais eu lieu
  (case de tableau préparée à l'avance). Le robot ignore désormais tous les matchs annulés (3 retirés).
- Des tournois CoD de 2023-2024 (avant le rachat de l'équipe de Los Angeles) avaient été ajoutés sans
  match : le robot n'ajoute plus un tournoi que si un match gardé y a eu lieu.

## 4. Ce qui n'a pas encore été contrôlé à la main

Le plan prévoyait tous les matchs de majeurs (environ 140) plus 10 matchs au hasard. Ce premier
contrôle couvre les finales et les plus grands événements de chaque jeu ; le reste des majeurs
(autres Majors CoD et RL, Esports World Cup) est à contrôler avant la mise en ligne publique.
Tous ces matchs s'affichent avec le badge « 1 source » tant qu'une deuxième source ne les confirme pas.
