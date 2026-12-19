// Objectif sportif de chaque équipe sur une saison, et où elle en est.
// La mesure retenue : le nombre d'événements majeurs joués (s'y qualifier est l'enjeu de chaque circuit).
import { compte, resultat } from './stats.ts';
import { niveauPhase, type Contexte } from './analyse.ts';
import type { Match } from './schema.ts';

export const OBJECTIFS: Record<string, { titre: string; detail: string; cible: number }> = {
	'gm-val': { titre: 'Jouer les événements internationaux', detail: 'Se qualifier pour les Masters et pour Champions via la ligue VCT EMEA.', cible: 3 },
	'gm-val-gc': { titre: 'Aller au Game Changers Championship', detail: 'Finir assez haut en Game Changers EMEA pour jouer le championnat du monde.', cible: 1 },
	'gm-rl': { titre: 'Être à chaque Major et aux Mondiaux', detail: 'Se qualifier par les Opens pour chaque Major, puis pour le championnat du monde.', cible: 3 },
	'gm-cod': { titre: 'Peser sur chaque Major et aller aux Champs', detail: 'Accumuler des points CDL à chaque Major pour se qualifier pour les Champs.', cible: 5 },
	'gm-cod-la': { titre: 'Exister en CDL', detail: 'Première saison en franchise : jouer les Majors.', cible: 4 },
	'gm-cod-ewc': { titre: 'Bien figurer à l’Esports World Cup', detail: 'Une seule compétition par an.', cible: 1 },
	'gm-lol': { titre: 'Se qualifier pour les EMEA Masters', detail: 'Finir en haut de la LFL à chaque split.', cible: 2 },
};

export function avancement(equipe: string, matchsSaison: Match[], ctx: Contexte) {
	const o = OBJECTIFS[equipe];
	if (!o) return null;
	const majeurs = new Set<string>();
	let titresMajeurs = 0;
	for (const m of matchsSaison) {
		const e = ctx.evenement(m.evenement);
		if (!e || !ctx.majeur(e)) continue;
		majeurs.add(e.id);
		if (compte(m) && niveauPhase(m.phase) === 'finale' && resultat(m) === 'V') titresMajeurs++;
	}
	return { ...o, majeursJoues: majeurs.size, titresMajeurs, ratio: Math.min(1, majeurs.size / o.cible) };
}
