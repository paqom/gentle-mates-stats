// Contrôles de cohérence d'un match avant de l'écrire. Liste vide = tout va bien.
import type { Match } from '../src/lib/schema.ts';

export function controler(m: Match, maintenant: Date = new Date()): string[] {
	const pb: string[] = [];
	const max = Math.ceil(m.bestOf / 2);
	if (m.score) {
		const [a, b] = m.score;
		if (a > max || b > max) pb.push(`${m.id} : score ${a}-${b} impossible pour un BO${m.bestOf}`);
		// Quand toutes les games ont un gagnant connu, leur décompte doit donner le score.
		if (m.games.length && m.games.every((g) => g.gagnant)) {
			const gm = m.games.filter((g) => g.gagnant === 'gm').length;
			const adv = m.games.length - gm;
			if (gm !== a || adv !== b) pb.push(`${m.id} : games gagnées ${gm}-${adv} ≠ score ${a}-${b}`);
		}
	}
	if (m.etat === 'termine' && new Date(m.date).getTime() > maintenant.getTime())
		pb.push(`${m.id} : match terminé avec une date dans le futur (${m.date})`);
	return pb;
}
