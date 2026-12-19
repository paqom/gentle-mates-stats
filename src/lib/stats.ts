// Calculs de stats : fonctions pures, sans lecture de fichier.
// Règle : une valeur absente reste absente (null), jamais remplacée par 0.
import { JEUX } from './jeux.ts';
import type { Evenement, Jeu, Majeurs, Match } from './schema.ts';

type VD = 'V' | 'D';

export const compte = (m: Match): boolean => m.etat === 'termine' || m.etat === 'forfait-gm' || m.etat === 'forfait-adv';

export function resultat(m: Match): VD | null {
	if (m.etat === 'forfait-adv') return 'V';
	if (m.etat === 'forfait-gm') return 'D';
	if (m.etat !== 'termine' || !m.score) return null;
	return m.score[0] > m.score[1] ? 'V' : 'D';
}

const comptes = (ms: Match[]) => ms.filter(compte).sort((a, b) => a.date.localeCompare(b.date));

export function bilan(ms: Match[]): { v: number; d: number; pct: number | null } {
	let v = 0;
	let d = 0;
	for (const m of ms) {
		const r = resultat(m);
		if (r === 'V') v++;
		else if (r === 'D') d++;
	}
	return { v, d, pct: v + d ? v / (v + d) : null };
}

export function forme(ms: Match[], n = 5): VD[] {
	return comptes(ms)
		.reverse()
		.slice(0, n)
		.map((m) => resultat(m) as VD);
}

export function serieEnCours(ms: Match[]): { type: VD; longueur: number } | null {
	const f = forme(ms, Infinity);
	if (!f.length) return null;
	let longueur = 0;
	while (longueur < f.length && f[longueur] === f[0]) longueur++;
	return { type: f[0], longueur };
}

export function meilleureSerie(ms: Match[]): { longueur: number; debut: string; fin: string } | null {
	let meilleure: { longueur: number; debut: string; fin: string } | null = null;
	let courante: { longueur: number; debut: string; fin: string } | null = null;
	for (const m of comptes(ms)) {
		if (resultat(m) === 'V') {
			courante = courante ? { ...courante, longueur: courante.longueur + 1, fin: m.date } : { longueur: 1, debut: m.date, fin: m.date };
			if (!meilleure || courante.longueur > meilleure.longueur) meilleure = courante;
		} else courante = null;
	}
	return meilleure;
}

const pct = (v: number, total: number) => (total ? v / total : 0);

export function parMap(ms: Match[]): { map: string; v: number; d: number; pct: number }[] {
	const t = new Map<string, { v: number; d: number }>();
	for (const m of ms) {
		if (!compte(m)) continue;
		for (const g of m.games) {
			if (!g.map || g.gagnant === null) continue;
			const l = t.get(g.map) ?? { v: 0, d: 0 };
			if (g.gagnant === 'gm') l.v++;
			else l.d++;
			t.set(g.map, l);
		}
	}
	return [...t]
		.map(([map, { v, d }]) => ({ map, v, d, pct: pct(v, v + d) }))
		.sort((a, b) => b.v + b.d - (a.v + a.d) || a.map.localeCompare(b.map));
}

export function parPerso(ms: Match[], joueur?: string): { perso: string; joueur: string; games: number; v: number; pct: number }[] {
	const t = new Map<string, { perso: string; joueur: string; games: number; v: number }>();
	for (const m of ms) {
		if (!compte(m)) continue;
		for (const g of m.games) {
			if (g.gagnant === null) continue;
			for (const p of g.gm ?? []) {
				if (!p.perso || (joueur && p.joueur !== joueur)) continue;
				const cle = `${p.joueur}\u0000${p.perso}`;
				const l = t.get(cle) ?? { perso: p.perso, joueur: p.joueur, games: 0, v: 0 };
				l.games++;
				if (g.gagnant === 'gm') l.v++;
				t.set(cle, l);
			}
		}
	}
	return [...t.values()].map((l) => ({ ...l, pct: pct(l.v, l.games) })).sort((a, b) => b.games - a.games || a.perso.localeCompare(b.perso));
}

const normaliser = (nom: string) => nom.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function faceAFace(ms: Match[]): { cle: string; nom: string; v: number; d: number; dernier: string }[] {
	const t = new Map<string, { cle: string; nom: string; v: number; d: number; dernier: string }>();
	for (const m of comptes(ms)) {
		const cle = m.adversaire.idSource ?? normaliser(m.adversaire.nom);
		const l = t.get(cle) ?? { cle, nom: m.adversaire.nom, v: 0, d: 0, dernier: m.date };
		if (resultat(m) === 'V') l.v++;
		else l.d++;
		l.nom = m.adversaire.nom; // matchs triés par date : le dernier nom gagne
		l.dernier = m.date;
		t.set(cle, l);
	}
	return [...t.values()].sort((a, b) => b.v + b.d - (a.v + a.d) || b.dernier.localeCompare(a.dernier));
}

export function estMajeur(e: Evenement, motifs: Majeurs): boolean {
	if (e.niveau === 'majeur') return true;
	return (motifs[e.jeu] ?? []).some((motif) => new RegExp(motif, 'i').test(e.nom));
}

export const annee = (m: Match): number => new Date(m.date).getUTCFullYear();

export function statsJoueur(ms: Match[], joueur: string, jeu: Jeu): { saison: number; games: number; moyennes: Record<string, number | null> }[] {
	const cles = JEUX[jeu].stats.map((s) => s.cle);
	const saisons = new Map<number, { games: number; somme: Record<string, number>; nb: Record<string, number> }>();
	for (const m of ms) {
		if (m.jeu !== jeu || !compte(m)) continue;
		for (const g of m.games) {
			const p = g.gm?.find((x) => x.joueur === joueur);
			if (!p) continue;
			const s = saisons.get(annee(m)) ?? { games: 0, somme: {}, nb: {} };
			s.games++;
			for (const c of cles) {
				if (typeof p.stats[c] !== 'number') continue;
				s.somme[c] = (s.somme[c] ?? 0) + p.stats[c];
				s.nb[c] = (s.nb[c] ?? 0) + 1;
			}
			saisons.set(annee(m), s);
		}
	}
	return [...saisons]
		.sort((a, b) => a[0] - b[0])
		.map(([saison, s]) => ({
			saison,
			games: s.games,
			moyennes: Object.fromEntries(cles.map((c) => [c, s.nb[c] ? s.somme[c] / s.nb[c] : null])),
		}));
}

export type Record_ = { titre: string; valeur: number; joueur?: string; match: string };

export function records(ms: Match[], jeu: Jeu): Record_[] {
	const out: Record_[] = [];
	const joues = ms.filter((m) => m.jeu === jeu && compte(m));
	for (const def of JEUX[jeu].stats.filter((s) => s.plusHautMieux)) {
		let meilleur: Record_ | null = null;
		for (const m of joues)
			for (const g of m.games)
				for (const p of g.gm ?? []) {
					const v = p.stats[def.cle];
					if (typeof v === 'number' && (!meilleur || v > meilleur.valeur)) meilleur = { titre: `Meilleur ${def.label} sur une game`, valeur: v, joueur: p.joueur, match: m.id };
				}
		if (meilleur) out.push(meilleur);
	}
	let long: Record_ | null = null;
	let large: Record_ | null = null;
	for (const m of joues) {
		const nb = m.games.filter((g) => g.gagnant !== null).length;
		if (nb && (!long || nb > long.valeur)) long = { titre: 'Plus long match', valeur: nb, match: m.id };
		if (resultat(m) === 'V' && m.score) {
			const ecart = m.score[0] - m.score[1];
			if (!large || ecart > large.valeur) large = { titre: 'Plus large victoire', valeur: ecart, match: m.id };
		}
	}
	if (long) out.push(long);
	if (large) out.push(large);
	return out;
}

export function gains(evts: Evenement[]): { annee: number; jeu: Jeu; total: number; devise: string }[] {
	const t = new Map<string, { annee: number; jeu: Jeu; total: number; devise: string }>();
	for (const e of evts) {
		if (!e.gains) continue;
		const a = Number(e.debut.slice(0, 4));
		const cle = `${a}|${e.jeu}|${e.gains.devise}`;
		const l = t.get(cle) ?? { annee: a, jeu: e.jeu, total: 0, devise: e.gains.devise };
		l.total += e.gains.montant;
		t.set(cle, l);
	}
	return [...t.values()].sort((a, b) => a.annee - b.annee || a.jeu.localeCompare(b.jeu) || a.devise.localeCompare(b.devise));
}
