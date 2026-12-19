// Leaguepedia (lol.fandom.com) : détail des games de League of Legends.
// API Cargo publique, sans compte : environ une requête toutes les 30 à 40 s
// pour un visiteur anonyme, User-Agent identifié, contenu sous licence CC BY-SA.
import type { Game, Joueur, Match, Participation } from '../../src/lib/schema.ts';

export const USER_AGENT = 'GentleMatesStats/1.0 (https://github.com/paqom/gentle-mates-stats)';
const API = 'https://lol.fandom.com/api.php';
export const PAUSE_MS = 40_000;

type Ligne = Record<string, string>;
export type DonneesLeaguepedia = { games: Ligne[]; joueurs: Ligne[] };

export class LimiteAtteinte extends Error {}

const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
// Les valeurs passent dans une requête Cargo : on refuse tout caractère qui pourrait la détourner.
const sur = (v: string) => {
	if (!/^[\p{L}\p{N} .'_\-/]+$/u.test(v)) throw new Error(`valeur refusée dans la requête : ${v}`);
	return v.replace(/'/g, "\\'");
};

async function cargo(params: Record<string, string>, fetchFn: typeof fetch): Promise<Ligne[]> {
	const url = new URL(API);
	for (const [k, v] of Object.entries({ action: 'cargoquery', format: 'json', limit: '500', ...params })) url.searchParams.set(k, v);
	const r = await fetchFn(url, { headers: { 'User-Agent': USER_AGENT, 'Accept-Encoding': 'gzip' } });
	if (!r.ok) throw new Error(`Leaguepedia : HTTP ${r.status}`);
	const d = (await r.json()) as { error?: { code?: string; info?: string }; cargoquery?: { title: Ligne }[] };
	if (d.error) {
		if (d.error.code === 'ratelimited') throw new LimiteAtteinte('Leaguepedia : limite de requêtes atteinte, nouvel essai au prochain passage');
		throw new Error(`Leaguepedia : ${d.error.code} ${d.error.info ?? ''}`);
	}
	return (d.cargoquery ?? []).map((x) => x.title);
}

export async function lireGamesLeaguepedia(
	nomEquipe: string,
	debut: string,
	fin: string,
	fetchFn: typeof fetch = fetch,
	attendre: (ms: number) => Promise<void> = pause,
): Promise<DonneesLeaguepedia> {
	const n = sur(nomEquipe);
	const games = await cargo(
		{
			tables: 'ScoreboardGames=SG',
			fields: 'SG.Team1,SG.Team2,SG.WinTeam,SG.DateTime_UTC,SG.Tournament,SG.N_GameInMatch,SG.MatchId,SG.GameId,SG.Gamelength_Number,SG.OverviewPage',
			where: `(SG.Team1='${n}' OR SG.Team2='${n}') AND SG.DateTime_UTC >= '${sur(debut)}' AND SG.DateTime_UTC <= '${sur(fin)} 23:59:59'`,
			order_by: 'SG.DateTime_UTC',
		},
		fetchFn,
	);
	if (!games.length) return { games, joueurs: [] };
	// Joueurs par paquets de 40 games (10 lignes chacune, sous la limite de 500 lignes par réponse).
	const ids = [...new Set(games.map((g) => g.GameId))];
	const joueurs: Ligne[] = [];
	for (let i = 0; i < ids.length; i += 40) {
		await attendre(PAUSE_MS);
		joueurs.push(
			...(await cargo(
				{
					tables: 'ScoreboardPlayers=SP',
					fields: 'SP.Link,SP.Team,SP.Champion,SP.Kills,SP.Deaths,SP.Assists,SP.CS,SP.Gold,SP.DamageToChampions,SP.GameId,SP.Role',
					where: ids.slice(i, i + 40).map((id) => `SP.GameId='${sur(id)}'`).join(' OR '),
				},
				fetchFn,
			)),
		);
	}
	return { games, joueurs };
}

const temps = (d: string) => new Date(d.replace(' ', 'T') + 'Z').getTime();
const SIX_HEURES = 6 * 3_600_000;
const arrondi1 = (v: number) => Math.round(v * 10) / 10;

function participation(l: Ligne, minutes: number, joueurs: Joueur[]): Participation {
	const kills = Number(l.Kills);
	const morts = Number(l.Deaths);
	const assists = Number(l.Assists);
	const stats: Record<string, number> = { kills, morts, assists, kda: arrondi1((kills + assists) / Math.max(1, morts)) };
	if (minutes > 0) {
		if (l.CS !== '' && l.CS !== undefined) stats.cs_min = arrondi1(Number(l.CS) / minutes);
		if (l.DamageToChampions) stats.degats_min = Math.round(Number(l.DamageToChampions) / minutes);
		if (l.Gold) stats.or_min = Math.round(Number(l.Gold) / minutes);
	}
	for (const [k, v] of Object.entries(stats)) if (!Number.isFinite(v)) delete stats[k];
	const connu = joueurs.find((j) => j.ids.leaguepedia === l.Link);
	return { joueur: connu?.id ?? l.Link, perso: l.Champion || undefined, ...(l.Role ? { role: l.Role } : {}), stats };
}

/** Le match tel que Leaguepedia le décrit, seulement si la série y est complète. */
export function matchLeaguepedia(base: Match, lp: DonneesLeaguepedia, nomEquipe: string, joueurs: Joueur[], lu: string): Match | null {
	// La série Leaguepedia qui commence à moins de 6 h du match ; s'il y en a plusieurs, on ne devine pas.
	const parSerie = new Map<string, Ligne[]>();
	for (const g of lp.games) parSerie.set(g.MatchId, [...(parSerie.get(g.MatchId) ?? []), g]);
	const proches = [...parSerie.values()].filter((gs) => {
		const debut = Math.min(...gs.map((g) => temps(g['DateTime UTC'])));
		return Math.abs(debut - new Date(base.date).getTime()) <= SIX_HEURES;
	});
	if (proches.length !== 1) return null;
	const serie = proches[0].sort((a, b) => Number(a['N GameInMatch']) - Number(b['N GameInMatch']));

	const numeros = serie.map((g) => Number(g['N GameInMatch']));
	if (numeros.some((n, i) => n !== i + 1)) return null;
	const games: Game[] = serie.map((g) => {
		const minutes = Number(g['Gamelength Number']);
		const lignes = lp.joueurs.filter((j) => j.GameId === g.GameId);
		return {
			numero: Number(g['N GameInMatch']),
			gagnant: g.WinTeam === nomEquipe ? 'gm' : g.WinTeam ? 'adv' : null,
			...(minutes > 0 ? { duree: Math.round(minutes * 60) } : {}),
			gm: lignes.filter((j) => j.Team === nomEquipe).map((j) => participation(j, minutes, joueurs)),
			adv: lignes.filter((j) => j.Team !== nomEquipe).map((j) => participation(j, minutes, joueurs)),
		};
	});
	const gm = games.filter((g) => g.gagnant === 'gm').length;
	const adv = games.filter((g) => g.gagnant === 'adv').length;
	const victoire = Math.ceil(base.bestOf / 2);
	if (Math.max(gm, adv) !== victoire || gm === adv) return null; // série pas finie côté Leaguepedia

	const page = serie[0].OverviewPage.replace(/ /g, '_');
	return {
		...base,
		etat: 'termine',
		score: [gm, adv],
		games,
		verification: 'une-source',
		sources: [{ nom: 'Leaguepedia', url: `https://lol.fandom.com/wiki/${encodeURI(page)}`, lu }],
	};
}
