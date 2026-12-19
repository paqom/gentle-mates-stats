// Le robot est lancé toutes les 15 min par GitHub, mais ne travaille que
// autour des matchs (30 min avant, jusqu'à 6 h après le début) et une fois par nuit.
import type { Match } from '../src/lib/schema.ts';

const AVANT = 30 * 60_000;
const APRES = 6 * 3_600_000;

export function doitTourner(maintenant: Date, aVenir: Match[]): boolean {
	if (maintenant.getUTCHours() === 3 && maintenant.getUTCMinutes() < 30) return true;
	const t = maintenant.getTime();
	return aVenir.some((m) => {
		const debut = new Date(m.date).getTime();
		return t >= debut - AVANT && t <= debut + APRES;
	});
}
