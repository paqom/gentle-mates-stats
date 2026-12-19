// Dates du calendrier, toujours à l'heure de Paris. Jours au format AAAA-MM-JJ.
export const jourParis = (iso: string): string => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });

const decaler = (jour: string, n: number): string => {
	const d = new Date(jour + 'T12:00:00Z');
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
};
const jourSemaine = (jour: string) => (new Date(jour + 'T12:00:00Z').getUTCDay() + 6) % 7; // 0 = lundi

export const lundiDe = (jour: string): string => decaler(jour, -jourSemaine(jour));
export const semaine = (lundi: string): string[] => Array.from({ length: 7 }, (_, i) => decaler(lundi, i));

/** Semaines du mois (lundi → dimanche), null pour les cases d'un autre mois. */
export function grilleMois(annee: number, mois: number): (string | null)[][] {
	const premier = `${annee}-${String(mois).padStart(2, '0')}-01`;
	const semaines: (string | null)[][] = [];
	let lundi = lundiDe(premier);
	while (true) {
		const jours = semaine(lundi).map((j) => (j.slice(0, 7) === premier.slice(0, 7) ? j : null));
		if (!jours.some(Boolean)) break;
		semaines.push(jours);
		lundi = decaler(lundi, 7);
	}
	return semaines;
}

export const JOURS_COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
export const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
