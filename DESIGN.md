# Design de GM Stats

Décisions de design du site. Chaque page les suit ; les valeurs sont dans `src/styles/global.css`
(espacements, formes, surfaces) et `src/lib/theme.ts` (couleurs).

## Direction
Le tableau de bord d'un staff esport, aux couleurs de Gentle Mates (DA de l'appli officielle) :
fond sombre uni, surfaces opaques, titres en capitales serrées (Barlow Condensed), chiffres en grand.
**Exclu :** halos, dégradés décoratifs, verre sur le contenu, ombres colorées, cartes empilées.

## Couleurs (rôles)
- Fond `--fond` #0a0a0d, uni. Cartes `--surface` #16151a, survol `--surface-2` #1f1e24, creux `--surface-creux`.
- Texte `--texte` blanc, texte secondaire `--texte-2` (contraste ≥ 4,5:1 sur les cartes).
- Rose `--accent` : action, onglet actif, sélection. Rien d'autre.
- Couleur d'équipe `--eq` : identifie une équipe (pastille, liseré d'un match). Jamais décorative.
- Victoire vert, défaite rouge, majeur doré : toujours avec un mot ou une lettre (V/D, « Majeur »).

## Espacements et formes
- Espacements : `--esp-1` à `--esp-7` (4, 8, 12, 16, 24, 32, 48 px).
- Rayons : 8 px (petits éléments), 12 px (creux), 16 px (cartes). Boutons et filtres en pilule.
- Cartes : filet 1 px, sans ombre. Une liste de matchs = un seul bloc, lignes séparées par un filet.

## Mise en page (3 tailles)
- Téléphone (< 760 px) : rangée d'équipes en haut, 5 onglets en bas (Accueil, Joueurs, Comparer,
  Agenda, Plus). C'est le seul endroit en verre : la barre passe au-dessus de la page.
- Tablette (760–1199 px) : rail d'icônes à gauche.
- Ordinateur (≥ 1200 px) : barre latérale avec les noms ; lignes de match sur une seule ligne.
- Aucune page ne défile de côté ; les grands tableaux défilent dans leur propre cadre.

## Titres
Le titre de page d'abord, la précision (saison, contexte) juste en dessous, en texte normal.
