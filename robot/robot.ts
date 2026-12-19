// Un passage du robot : lire les sources, fusionner, écrire data/, vérifier.
// Si les données ne sont plus valides après écriture, tout est remis comme avant.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chargerDonnees } from '../src/lib/donnees.ts';
import type { Equipe, Evenement, Joueur, Match } from '../src/lib/schema.ts';
import { doitTourner } from './fenetre.ts';
import { fusionner } from './fusion.ts';
import { inscrireJoueurs } from './joueurs.ts';
import { lireGamesLeaguepedia, matchLeaguepedia } from './sources/leaguepedia.ts';

export type Collecte = { matchs: Match[]; evenements: Evenement[] };
export type SourceResultats = (equipe: Equipe, depuis: string) => Promise<Collecte>;
export type SourceDetails = (equipe: Equipe, bases: Match[], joueurs: Joueur[], lu: string) => Promise<Match[]>;

/** Détail LoL : version Leaguepedia de chaque match terminé (quand la série y est complète). */
export const detailsLeaguepedia: SourceDetails = async (equipe, bases, joueurs, lu) => {
	const nom = equipe.ids.leaguepedia;
	const finis = bases.filter((m) => m.etat === 'termine');
	if (!nom || !finis.length) return [];
	const jour = (m: Match, decalage: number) => new Date(new Date(m.date).getTime() + decalage * 86_400_000).toISOString().slice(0, 10);
	const dates = finis.map((m) => m.date).sort();
	const premier = finis.find((m) => m.date === dates[0])!;
	const dernier = finis.find((m) => m.date === dates.at(-1))!;
	const lp = await lireGamesLeaguepedia(nom, jour(premier, -1), jour(dernier, 1));
	return finis.map((m) => matchLeaguepedia(m, lp, nom, joueurs, lu)).filter((m): m is Match => m !== null);
};

const JOUR = 86_400_000;
const enJson = (v: unknown) => JSON.stringify(v, null, 2) + '\n';
const annee = (m: Match) => new Date(m.date).getUTCFullYear();

export async function executer(o: {
	dossier?: string;
	maintenant?: Date;
	resultats: SourceResultats;
	details?: SourceDetails;
	forcer?: boolean;
	/** Reprise de l'historique : lire depuis cette date (AAAA-MM-JJ) au lieu des 14 derniers jours. */
	depuis?: string;
}): Promise<{ ecrits: string[]; journal: string[] }> {
	const dossier = o.dossier ?? 'data';
	const maintenant = o.maintenant ?? new Date();
	const details = o.details ?? detailsLeaguepedia;
	const journal: string[] = [];
	const donnees = chargerDonnees(dossier);
	const ouverts = donnees.matchs.filter((m) => m.etat === 'a-venir' || m.etat === 'en-cours');
	if (!o.forcer && !doitTourner(maintenant, ouverts)) return { ecrits: [], journal };

	const lu = maintenant.toISOString().slice(0, 10);
	const depuis = o.depuis ?? new Date(maintenant.getTime() - 14 * JOUR).toISOString().slice(0, 10);
	const matchs = new Map(donnees.matchs.map((m) => [m.id, m]));
	const evenements = new Map(donnees.evenements.map((e) => [e.id, e]));
	const actives = donnees.equipes.filter((e) => !e.fin || e.fin >= depuis);
	// Une source peut rendre des matchs d'avant le rachat ou d'après le départ : seuls ceux de la période Gentle Mates comptent.
	const dansPeriode = (e: Equipe, m: Match) => m.date.slice(0, 10) >= e.debut && (!e.fin || m.date.slice(0, 10) <= e.fin);

	for (const equipe of actives) {
		let collecte: Collecte;
		try {
			collecte = await o.resultats(equipe, depuis);
			collecte = { ...collecte, matchs: collecte.matchs.filter((m) => dansPeriode(equipe, m)) };
		} catch (e) {
			journal.push(`${equipe.id} : lecture des résultats impossible (${(e as Error).message})`);
			continue;
		}
		// Un événement déjà connu n'est jamais réécrit (nom, niveau choisis à la main) : seules ses infos manquantes sont complétées.
		// Seulement les événements où un match gardé a eu lieu.
		const utiles = new Set(collecte.matchs.map((m) => m.evenement));
		for (const evt of collecte.evenements) if (utiles.has(evt.id)) evenements.set(evt.id, { ...evt, ...evenements.get(evt.id) });

		let autres: Match[] = [];
		if (equipe.jeu === 'lol' && equipe.ids.leaguepedia) {
			try {
				autres = await details(equipe, collecte.matchs, donnees.joueurs, lu);
			} catch (e) {
				journal.push(`${equipe.id} : Leaguepedia non lu cette fois (${(e as Error).message})`);
			}
		}
		for (const m of collecte.matchs) {
			const versions = [m, ...autres.filter((a) => a.id === m.id)];
			const { match, journal: j } = fusionner(matchs.get(m.id), versions, maintenant);
			journal.push(...j);
			matchs.set(match.id, match);
		}
	}

	// Chaque joueur Gentle Mates vu dans une feuille de match reçoit sa fiche.
	const inscrits = inscrireJoueurs([...matchs.values()], donnees.joueurs);
	for (const m of inscrits.matchs) matchs.set(m.id, m);

	// Fichiers à écrire : un par jeu et par année pour les matchs, un par jeu pour les événements, les joueurs.
	const fichiers = new Map<string, unknown[]>();
	fichiers.set('joueurs.json', inscrits.joueurs);
	for (const m of matchs.values()) {
		const f = `matchs/${m.jeu}/${annee(m)}.json`;
		fichiers.set(f, [...(fichiers.get(f) ?? []), m]);
	}
	for (const e of evenements.values()) {
		const f = `evenements/${e.jeu}.json`;
		fichiers.set(f, [...(fichiers.get(f) ?? []), e]);
	}
	const sauvegarde = new Map<string, string | null>();
	const ecrits: string[] = [];
	for (const [f, liste] of [...fichiers].sort(([a], [b]) => a.localeCompare(b))) {
		const cle = (x: unknown) => (x as Match).date ?? (x as Evenement).debut ?? '';
		liste.sort((a, b) => cle(a).localeCompare(cle(b)) || (a as Match).id.localeCompare((b as Match).id));
		const chemin = join(dossier, f);
		const avant = existsSync(chemin) ? readFileSync(chemin, 'utf8') : null;
		const apres = enJson(liste);
		if (avant !== null && JSON.stringify(JSON.parse(avant)) === JSON.stringify(liste)) continue;
		sauvegarde.set(chemin, avant);
		mkdirSync(dirname(chemin), { recursive: true });
		writeFileSync(chemin, apres);
		ecrits.push(f);
	}

	try {
		chargerDonnees(dossier);
	} catch (e) {
		for (const [chemin, avant] of sauvegarde) avant === null ? rmSync(chemin) : writeFileSync(chemin, avant);
		throw new Error(`données invalides après la collecte, rien n'a été gardé : ${(e as Error).message}`);
	}
	return { ecrits, journal };
}
