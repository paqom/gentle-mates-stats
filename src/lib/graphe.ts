// Géométrie des graphiques, calculée au build (le SVG est écrit dans la page,
// sans script). Fonctions pures, testées.

export function echelle(domaine: [number, number], plage: [number, number]): (v: number) => number {
	const [d0, d1] = domaine;
	const [p0, p1] = plage;
	if (d1 === d0) return () => (p0 + p1) / 2;
	return (v) => p0 + ((v - d0) / (d1 - d0)) * (p1 - p0);
}

const arrondi = (v: number) => Math.round(v * 10) / 10;
const temps = (d: string) => new Date(d.length === 10 ? d + 'T00:00:00Z' : d).getTime();
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export type PointSaison = { date: string; valeur: number; matchId: string };
export type BandeSaison = { debut: string; fin: string; nom: string };

/** `ecartMin` : distance minimale (px) entre deux noms de mois, pour qu'ils ne se touchent pas. */
export function courbeSaison(points: PointSaison[], bandes: BandeSaison[], l: number, h: number, ecartMin = 0) {
	const ts = points.map((p) => temps(p.date));
	const t0 = Math.min(...ts);
	const t1 = Math.max(...ts);
	const x = echelle([t0, t1], [0, l]);
	const y = echelle([0, 1], [h, 0]);
	const pts = points.map((p, i) => ({ x: arrondi(x(ts[i])), y: arrondi(y(p.valeur)), matchId: p.matchId }));
	const chemin = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

	const bs = bandes
		.map((b) => {
			const debut = Math.max(temps(b.debut), t0);
			const fin = Math.min(temps(b.fin) + 86_400_000 - 1, t1); // la journée de fin est incluse
			if (t1 === t0) return temps(b.debut) <= t0 && t0 <= temps(b.fin) + 86_400_000 ? { x: 0, largeur: l, nom: b.nom } : null;
			if (fin < debut) return null;
			const bx = arrondi(x(debut));
			return { x: bx, largeur: Math.max(2, arrondi(x(fin) - bx)), nom: b.nom };
		})
		.filter((b): b is { x: number; largeur: number; nom: string } => b !== null)
		.map((b) => ({ ...b, largeur: Math.min(b.largeur, l - b.x) }))
		.sort((a, b) => a.x - b.x)
		.map((b, i) => ({ ...b, numero: i + 1 }));

	const axeX: { x: number; label: string }[] = [];
	if (points.length) {
		const d = new Date(t0);
		let m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
		while (m.getTime() <= t1) {
			const tm = Math.max(m.getTime(), t0);
			const repere = { x: arrondi(x(tm)), label: MOIS[m.getUTCMonth()] };
			const precedent = axeX.at(-1);
			if (!precedent || repere.x - precedent.x >= ecartMin) axeX.push(repere);
			else if (axeX.length === 1 && precedent.x === 0) axeX[0] = repere; // mois tronqué du début : il cède sa place
			m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1));
		}
	}
	return { chemin, points: pts, bandes: bs, axeX };
}

export type AxeRadar = { label: string; valeur: number | null; max: number };

export function radar(axes: AxeRadar[], rayon: number) {
	const n = axes.length;
	const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;
	const pos = (i: number, r: number) => ({ x: arrondi(Math.cos(angle(i)) * r) + 0, y: arrondi(Math.sin(angle(i)) * r) + 0 });
	const sommets: string[] = [];
	const manquants: string[] = [];
	axes.forEach((a, i) => {
		if (a.valeur === null || !(a.max > 0)) {
			manquants.push(a.label);
			return;
		}
		const p = pos(i, (Math.min(Math.max(a.valeur, 0), a.max) / a.max) * rayon);
		sommets.push(`${p.x},${p.y}`);
	});
	return {
		polygone: sommets.join(' '),
		axes: axes.map((a, i) => ({ ...pos(i, rayon), label: a.label })),
		manquants,
	};
}
