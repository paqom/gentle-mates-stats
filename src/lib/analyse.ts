// Analyses « coach » : fonctions pures sur les matchs. Une valeur inconnue reste null.
import { bilan, compte, resultat } from './stats.ts';
import type { Evenement, Match } from './schema.ts';

export type NiveauPhase = 'finale' | 'elimination' | 'phase-finale' | null;

/** Enjeu du match, lu dans le nom de la phase (« Grand final », « Lower bracket… »). */
export function niveauPhase(phase: string | undefined): NiveauPhase {
	if (!phase) return null;
	if (/grand final|^finals?$/i.test(phase)) return 'finale';
	if (/lower bracket|elimination|decider|last chance|tiebreak/i.test(phase)) return 'elimination';
	if (/final|semi|quarter|playoff|upper bracket|round of \d/i.test(phase)) return 'phase-finale';
	return null;
}

const TIER: Record<string, number> = { s: 2, a: 1 };

/** Importance d'un match, de 1 (faible) à 5 (capital). */
export function importance(m: Match, evt: Evenement | undefined, majeur: boolean): number {
	let i = 1 + (TIER[evt?.tier ?? ''] ?? 0) + (majeur ? 1 : 0);
	const n = niveauPhase(m.phase);
	if (n === 'finale') i += 2;
	else if (n === 'elimination' || n === 'phase-finale') i += 1;
	return Math.min(5, i);
}
export const LIBELLE_IMPORTANCE = ['', 'Faible', 'Moyen', 'Important', 'Très important', 'Capital'];

const joues = (m: Match) => m.games.filter((g) => g.gagnant !== null).length;

/** Série décidée à la dernière manche possible (3e map d'un BO3, 5e d'un BO5…). */
export const serre = (m: Match): boolean => compte(m) && m.bestOf > 1 && joues(m) === m.bestOf;

export function maps(ms: Match[]): { v: number; d: number; ecart: number } {
	let v = 0;
	let d = 0;
	for (const m of ms.filter(compte)) for (const g of m.games) g.gagnant === 'gm' ? v++ : g.gagnant === 'adv' && d++;
	return { v, d, ecart: v - d };
}

export type Contexte = { evenement: (id: string) => Evenement | undefined; majeur: (e: Evenement) => boolean };

/** % de victoires où chaque match pèse son importance : une finale gagnée compte plus qu'un match de poule. */
export function performancePonderee(ms: Match[], ctx: Contexte): number | null {
	let gagne = 0;
	let total = 0;
	for (const m of ms.filter(compte)) {
		const e = ctx.evenement(m.evenement);
		const p = importance(m, e, e ? ctx.majeur(e) : false);
		total += p;
		if (resultat(m) === 'V') gagne += p;
	}
	return total ? gagne / total : null;
}

export type LigneEvenement = { evenement: Evenement; v: number; d: number; maps: { v: number; d: number }; issue: 'Vainqueur' | 'Finaliste' | 'Éliminé' | 'En cours'; dernierePhase?: string };

export function bilanParEvenement(ms: Match[], evenement: (id: string) => Evenement): LigneEvenement[] {
	const parEvt = new Map<string, Match[]>();
	for (const m of [...ms].sort((a, b) => a.date.localeCompare(b.date))) parEvt.set(m.evenement, [...(parEvt.get(m.evenement) ?? []), m]);
	return [...parEvt].map(([id, liste]) => {
		const finis = liste.filter(compte);
		const dernier = finis.at(-1);
		const enCours = liste.some((m) => m.etat === 'a-venir' || m.etat === 'en-cours');
		const finale = dernier && niveauPhase(dernier.phase) === 'finale';
		const issue = enCours ? 'En cours' : finale ? (resultat(dernier) === 'V' ? 'Vainqueur' : 'Finaliste') : 'Éliminé';
		const b = bilan(finis);
		const mp = maps(finis);
		return { evenement: evenement(id), v: b.v, d: b.d, maps: { v: mp.v, d: mp.d }, issue, dernierePhase: dernier?.phase };
	}).filter((l) => l.v + l.d > 0 || l.issue === 'En cours');
}

export type Alerte = { niveau: 'rouge' | 'orange' | 'vert'; texte: string };

/** Points d'attention pour un coach, du plus grave au plus positif. */
export function alertes(ms: Match[]): Alerte[] {
	const finis = ms.filter(compte).sort((a, b) => a.date.localeCompare(b.date));
	const a: Alerte[] = [];
	const r = finis.map(resultat).reverse();
	let serie = 0;
	while (serie < r.length && r[serie] === r[0]) serie++;
	if (r[0] === 'D' && serie >= 3) a.push({ niveau: 'rouge', texte: `${serie} défaites de suite` });
	const finales = finis.filter((m) => niveauPhase(m.phase) === 'finale');
	const finalesPerdues = finales.filter((m) => resultat(m) === 'D').length;
	if (finalesPerdues) a.push({ niveau: 'orange', texte: `${finalesPerdues} grande${finalesPerdues > 1 ? 's' : ''} finale${finalesPerdues > 1 ? 's' : ''} perdue${finalesPerdues > 1 ? 's' : ''}` });
	if (r[0] === 'V' && serie >= 5) a.push({ niveau: 'vert', texte: `${serie} victoires de suite` });
	const titres = finales.length - finalesPerdues;
	if (titres) a.push({ niveau: 'vert', texte: `${titres} titre${titres > 1 ? 's' : ''} remporté${titres > 1 ? 's' : ''}` });
	return a;
}

const STATS_VIS_A_VIS = ['kda', 'cs_min', 'degats_min', 'or_min'] as const;
const arr = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

/** LoL : écart moyen du joueur avec son adversaire direct (même poste), et part des games où il est devant. */
export function visAVis(ms: Match[], joueur: string): { games: number; ecarts: Record<string, number>; devant: Record<string, number> } {
	const somme: Record<string, number[]> = {};
	const devant: Record<string, number[]> = {};
	let games = 0;
	for (const m of ms.filter(compte))
		for (const g of m.games) {
			const p = g.gm?.find((x) => x.joueur === joueur && x.role);
			const o = p && g.adv?.find((x) => x.role === p.role);
			if (!p || !o) continue;
			games++;
			for (const cle of STATS_VIS_A_VIS) {
				if (p.stats[cle] === undefined || o.stats[cle] === undefined) continue;
				(somme[cle] ??= []).push(p.stats[cle] - o.stats[cle]);
				(devant[cle] ??= []).push(p.stats[cle] > o.stats[cle] ? 1 : 0);
			}
		}
	const moy = (t: number[]) => t.reduce((s, x) => s + x, 0) / t.length;
	return {
		games,
		ecarts: Object.fromEntries(Object.entries(somme).map(([k, t]) => [k, arr(moy(t))])),
		devant: Object.fromEntries(Object.entries(devant).map(([k, t]) => [k, arr(moy(t))])),
	};
}

/** % de victoires de l'équipe dans les games avec et sans le joueur (LoL : composition connue game par game). */
export function avecSans(ms: Match[], joueur: string): { avec: { games: number; pct: number | null }; sans: { games: number; pct: number | null } } {
	const t = { avec: { g: 0, v: 0 }, sans: { g: 0, v: 0 } };
	for (const m of ms.filter(compte))
		for (const g of m.games) {
			if (!g.gm?.length || g.gagnant === null) continue;
			const c = g.gm.some((p) => p.joueur === joueur) ? t.avec : t.sans;
			c.g++;
			if (g.gagnant === 'gm') c.v++;
		}
	const f = (c: { g: number; v: number }) => ({ games: c.g, pct: c.g ? c.v / c.g : null });
	return { avec: f(t.avec), sans: f(t.sans) };
}

type Ligne = { v: number; d: number; pct: number | null };
const ligne = (ms: Match[]): Ligne => bilan(ms);

/** Résultats par niveau de compétition : majeurs à part, puis niveau du tournoi (S = le plus relevé). */
export function parNiveau(ms: Match[], ctx: Contexte): ({ niveau: string } & Ligne)[] {
	const groupes = new Map<string, Match[]>();
	for (const m of ms.filter(compte)) {
		const e = ctx.evenement(m.evenement);
		const cle = e && ctx.majeur(e) ? 'Majeurs' : e?.tier ? `Niveau ${e.tier.toUpperCase()}` : 'Niveau inconnu';
		groupes.set(cle, [...(groupes.get(cle) ?? []), m]);
	}
	const ordre = ['Majeurs', 'Niveau S', 'Niveau A', 'Niveau B', 'Niveau C', 'Niveau D', 'Niveau inconnu'];
	return ordre.filter((k) => groupes.has(k)).map((niveau) => ({ niveau, ...ligne(groupes.get(niveau)!) }));
}

export function parFormat(ms: Match[]): ({ format: string } & Ligne)[] {
	const groupes = new Map<number, Match[]>();
	for (const m of ms.filter(compte)) groupes.set(m.bestOf, [...(groupes.get(m.bestOf) ?? []), m]);
	return [...groupes].sort((a, b) => a[0] - b[0]).map(([bo, l]) => ({ format: `BO${bo}`, ...ligne(l) }));
}

/** Les moments qui font une saison : finales, matchs à élimination, matchs serrés. */
export function situations(ms: Match[]) {
	const finis = ms.filter(compte);
	const compter = (l: Match[]) => ({ v: l.filter((m) => resultat(m) === 'V').length, total: l.length });
	return {
		finales: compter(finis.filter((m) => niveauPhase(m.phase) === 'finale')),
		elimination: compter(finis.filter((m) => niveauPhase(m.phase) === 'elimination')),
		serres: compter(finis.filter(serre)),
	};
}

const RANG_PHASE = (p?: string) => (/semi/i.test(p ?? '') ? 2 : /quarter/i.test(p ?? '') ? 3 : /final/i.test(p ?? '') ? 2 : 4);
const rangIssue = (l: LigneEvenement) => (l.issue === 'Vainqueur' ? 0 : l.issue === 'Finaliste' ? 1 : RANG_PHASE(l.dernierePhase));

/** Le meilleur parcours de la saison dans un événement majeur (null si aucun majeur joué). */
export function meilleurMajeur(ms: Match[], ctx: Contexte): LigneEvenement | null {
	const majeurs = ms.filter((m) => {
		const e = ctx.evenement(m.evenement);
		return e && ctx.majeur(e);
	});
	const lignes = bilanParEvenement(majeurs, (id) => ctx.evenement(id)!).filter((l) => l.issue !== 'En cours');
	return lignes.sort((a, b) => rangIssue(a) - rangIssue(b) || b.v - a.v)[0] ?? null;
}
