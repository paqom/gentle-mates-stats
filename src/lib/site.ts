// Données prêtes pour les pages : chargées une seule fois au build, avec des
// index pratiques. GM_DATA permet de construire le site avec les données de test.
import { chargerDonnees, type Donnees } from './donnees.ts';
import { JEUX } from './jeux.ts';
import type { Equipe, Evenement, Match } from './schema.ts';
import { annee, bilan, estMajeur } from './stats.ts';
import { importance, type Contexte } from './analyse.ts';

let cache: Donnees | null = null;
export function donnees(): Donnees {
	cache ??= chargerDonnees(process.env.GM_DATA ?? 'data');
	return cache;
}

export const equipe = (id: string): Equipe => donnees().equipes.find((e) => e.id === id)!;
export const evenement = (id: string): Evenement => donnees().evenements.find((e) => e.id === id)!;
export const majeur = (e: Evenement): boolean => estMajeur(e, donnees().majeurs);
export const matchMajeur = (m: Match): boolean => majeur(evenement(m.evenement));

export function nomEquipe(e: Equipe): string {
	return e.division ? `${JEUX[e.jeu].nom} · ${e.division}` : JEUX[e.jeu].nom;
}

const NOMS_COURTS: Record<string, [string, string]> = {
	'gm-val': ['VALORANT', 'VAL'],
	'gm-val-gc': ['Game Changers', 'GC'],
	'gm-rl': ['Rocket League', 'RL'],
	'gm-cod': ['Call of Duty', 'CoD'],
	'gm-cod-la': ['CoD · LA Guerrillas M8', 'LA'],
	'gm-cod-ewc': ['CoD · Esports World Cup', 'EWC'],
	'gm-lol': ['League of Legends', 'LoL'],
};
export const nomCourt = (e: Equipe): string => NOMS_COURTS[e.id]?.[0] ?? nomEquipe(e);
export const abrege = (e: Equipe): string => NOMS_COURTS[e.id]?.[1] ?? JEUX[e.jeu].court;
export const estArchive = (e: Equipe): boolean => !!e.fin && e.fin < new Date().toISOString().slice(0, 10);

/** Dernière saison jouée par l'équipe (sa page par défaut). */
export function derniereSaison(id: string): number | null {
	// Saison du dernier match déjà joué (une saison qui n'a que des matchs à venir ne compte pas encore).
	const maintenant = new Date().toISOString();
	const ms = matchsEquipe(id);
	const passes = ms.filter((m) => m.date <= maintenant);
	const ans = (passes.length ? passes : ms).map(annee);
	return ans.length ? Math.max(...ans) : null;
}

/** Équipes du menu : celles qui ont au moins un match, actives d'abord. */
export function equipesMenu() {
	return donnees()
		.equipes.filter((e) => derniereSaison(e.id) !== null)
		.map((e) => ({ id: e.id, nom: nomCourt(e), abrege: abrege(e), archive: estArchive(e), href: `/jeux/${e.id}/${derniereSaison(e.id)}/` }));
}

export function joueur(idOuPseudo: string): { pseudo: string; lien?: string } {
	const j = donnees().joueurs.find((x) => x.id === idOuPseudo);
	return j ? { pseudo: j.pseudo, lien: `/joueurs/${j.id}/` } : { pseudo: idOuPseudo };
}

export function annees(): number[] {
	const set = new Set(donnees().matchs.map(annee));
	set.add(anneeCourante());
	return [...set].sort((a, b) => b - a);
}

export function anneeCourante(): number {
	return new Date().getUTCFullYear();
}

export const matchsEquipe = (equipeId: string, an?: number): Match[] =>
	donnees().matchs.filter((m) => m.equipe === equipeId && (an === undefined || annee(m) === an));

export function equipesDeLAnnee(an: number): Equipe[] {
	return donnees().equipes.filter((e) => matchsEquipe(e.id, an).length > 0);
}

export function meilleurResultat(ms: Match[]): Evenement | null {
	// L'événement majeur le plus récent joué ; sinon le plus récent tout court.
	const evts = [...new Set(ms.map((m) => m.evenement))].map(evenement);
	return evts.filter(majeur).at(-1) ?? evts.at(-1) ?? null;
}

export const pourcent = (p: number | null): string => (p === null ? '—' : `${Math.round(p * 100)} %`);

export function dateCourte(iso: string): string {
	return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' });
}
export function dateHeure(iso: string): string {
	return new Date(iso).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
}

export { bilan };

export const contexte: Contexte = { evenement: (id) => donnees().evenements.find((e) => e.id === id), majeur: (e) => majeur(e) };
export const importanceMatch = (m: Match): number => importance(m, evenement(m.evenement), matchMajeur(m));

/** Drapeau (emoji) et nom du pays en français à partir du code ISO à 2 lettres. */
export function pays(code?: string): { drapeau: string; nom: string } | null {
	if (!code || !/^[A-Z]{2}$/.test(code)) return null;
	const drapeau = String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
	let nom = code;
	try {
		nom = new Intl.DisplayNames('fr', { type: 'region' }).of(code) ?? code;
	} catch {}
	return { drapeau, nom };
}

export const initiales = (pseudo: string): string => (pseudo.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2) || '?').toUpperCase();
