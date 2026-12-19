// Logique du comparateur (sans DOM, testée) : moyennes de carrière et axes du radar.
import { JEUX } from '../lib/jeux.ts';
import type { Jeu } from '../lib/schema.ts';

export type SaisonJoueur = { saison: number; games: number; moyennes: Record<string, number | null> };
export type JoueurStats = { id: string; pseudo: string; photo?: string | null; saisons: SaisonJoueur[] };

export function carriere(j: JoueurStats, jeu: Jeu): Record<string, number | null> {
	const out: Record<string, number | null> = {};
	for (const { cle } of JEUX[jeu].stats) {
		let somme = 0;
		let games = 0;
		for (const s of j.saisons) {
			const v = s.moyennes[cle];
			if (typeof v !== 'number') continue;
			somme += v * s.games;
			games += s.games;
		}
		out[cle] = games ? somme / games : null;
	}
	return out;
}

export function construireComparaison(a: JoueurStats, b: JoueurStats, jeu: Jeu) {
	const ca = carriere(a, jeu);
	const cb = carriere(b, jeu);
	const tableau = JEUX[jeu].stats.map((s) => {
		const va = ca[s.cle];
		const vb = cb[s.cle];
		let meilleur: 'a' | 'b' | null = null;
		if (va !== null && vb !== null && va !== vb) meilleur = (va > vb) === s.plusHautMieux ? 'a' : 'b';
		return { label: s.label, a: va, b: vb, meilleur };
	});
	const axes = JEUX[jeu].stats
		.filter((s) => s.plusHautMieux)
		.map((s) => ({ label: s.label, a: ca[s.cle], b: cb[s.cle], max: Math.max(ca[s.cle] ?? 0, cb[s.cle] ?? 0) }));
	const manquants = axes.filter((x) => x.a === null || x.b === null).map((x) => x.label);
	return { axes, manquants, tableau };
}
