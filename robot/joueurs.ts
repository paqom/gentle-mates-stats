// Fiches joueurs : chaque joueur Gentle Mates vu dans une feuille de match reçoit une fiche
// (pseudo, nom Leaguepedia), et le match est relié à cette fiche. Les adversaires n'en ont pas.
import type { Joueur, Match } from '../src/lib/schema.ts';

const pseudoDe = (lien: string) => lien.replace(/\s*\(.*\)\s*$/, '').trim(); // « BAO (Jeong Hyeon-woo) » → « BAO »
export const slug = (t: string) =>
	t
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '') || 'joueur';

export function inscrireJoueurs(matchs: Match[], connus: Joueur[]): { matchs: Match[]; joueurs: Joueur[] } {
	const joueurs = [...connus];
	const ids = new Set(joueurs.map((j) => j.id));
	const fiche = (nom: string): string => {
		if (ids.has(nom)) return nom;
		const existant = joueurs.find((j) => j.ids.leaguepedia === nom);
		if (existant) return existant.id;
		const pseudo = pseudoDe(nom);
		let id = slug(pseudo);
		for (let n = 2; ids.has(id); n++) id = `${slug(pseudo)}-${n}`;
		joueurs.push({ id, pseudo, ids: { leaguepedia: nom } });
		ids.add(id);
		return id;
	};
	const relies = matchs.map((m) =>
		m.games.some((g) => g.gm?.length)
			? { ...m, games: m.games.map((g) => (g.gm ? { ...g, gm: g.gm.map((p) => ({ ...p, joueur: fiche(p.joueur) })) } : g)) }
			: m,
	);
	return { matchs: relies, joueurs };
}
