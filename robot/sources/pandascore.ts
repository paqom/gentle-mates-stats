// PandaScore : calendrier et résultats (offre gratuite « Fixture »).
// Conditions (docs/SOURCES.md) : affichage sur notre site seulement, sans lien vers
// PandaScore, et jamais leurs réponses brutes publiées telles quelles.
// Le jeton est personnel : il passe dans l'en-tête, jamais dans l'adresse ni dans un fichier du dépôt.
import { z } from 'astro/zod';
import { MatchSchema, EvenementSchema, type Equipe, type Evenement, type Match } from '../../src/lib/schema.ts';
import type { Collecte } from '../robot.ts';

const API = 'https://api.pandascore.co';

// Seuls les champs utilisés sont lus, et vérifiés : une réponse d'une autre forme est refusée.
const Equipe_ = z.object({ id: z.number().int(), name: z.string() });
const Brut = z.object({
	id: z.number().int().positive(),
	name: z.string().nullable(),
	status: z.string(),
	match_type: z.string(),
	number_of_games: z.number().int().min(1).max(9),
	begin_at: z.string().nullable(),
	scheduled_at: z.string().nullable(),
	forfeit: z.boolean().nullable(),
	winner_id: z.number().int().nullable(),
	opponents: z.array(z.object({ opponent: Equipe_ })),
	results: z.array(z.object({ team_id: z.number().int(), score: z.number().int().min(0) })),
	games: z.array(
		z.object({
			position: z.number().int().min(1),
			status: z.string(),
			length: z.number().nullable(),
			winner: z.object({ id: z.number().int().nullable() }).nullable(),
		}),
	),
	league: z.object({ name: z.string() }),
	tournament: z.object({ tier: z.string().nullable() }).nullable(),
	serie: z.object({ id: z.number().int(), full_name: z.string(), begin_at: z.string().nullable(), end_at: z.string().nullable() }),
});
type Brut = z.infer<typeof Brut>;

const jour = (d: string | null) => (d ? d.slice(0, 10) : undefined);

/** Un match PandaScore converti au format du site (null s'il n'y a rien de sûr à afficher). */
export function convertir(brut: unknown, equipe: Equipe, lu: string): { match: Match; evenement: Evenement } | null {
	const p = Brut.safeParse(brut);
	if (!p.success) return null;
	const m: Brut = p.data;
	const nous = equipe.ids.pandascore;
	const adv = m.opponents.map((o) => o.opponent).find((o) => o.id !== nous);
	const date = m.begin_at ?? m.scheduled_at;
	if (!adv || !date) return null;

	let bestOf: number;
	if (m.match_type === 'best_of') bestOf = m.number_of_games;
	else if (m.match_type === 'first_to') bestOf = 2 * m.number_of_games - 1;
	else return null; // autre format (points, toutes les maps jouées…) : pas affiché plutôt que faux

	// Matchs annulés ignorés : chez PandaScore, ce sont souvent des cases de tableau préparées puis jamais jouées.
	const etats: Record<string, Match['etat']> = { not_started: 'a-venir', postponed: 'a-venir', running: 'en-cours', finished: 'termine' };
	let etat = etats[m.status];
	if (!etat) return null;
	if (etat === 'termine' && m.forfeit) etat = m.winner_id === nous ? 'forfait-adv' : 'forfait-gm';

	const score = (id: number | undefined) => m.results.find((r) => r.team_id === id)?.score ?? 0;
	const avecScore = etat === 'termine' || etat === 'en-cours';
	const games = avecScore
		? m.games
				.filter((g) => g.status === 'finished' && g.winner?.id)
				.map((g) => ({
					numero: g.position,
					gagnant: g.winner!.id === nous ? ('gm' as const) : ('adv' as const),
					...(g.length && g.length > 0 ? { duree: Math.round(g.length) } : {}),
				}))
		: [];

	const nomSerie = m.serie.full_name.toLowerCase().includes(m.league.name.toLowerCase()) ? m.serie.full_name : `${m.league.name} ${m.serie.full_name}`;
	const tier = m.tournament?.tier && /^[sabcd]$/.test(m.tournament.tier) ? m.tournament.tier : undefined;
	const evenement = { id: `ps-s${m.serie.id}`, jeu: equipe.jeu, nom: nomSerie, debut: jour(m.serie.begin_at) ?? jour(date)!, fin: jour(m.serie.end_at), niveau: 'autre' as const, tier };
	if (!evenement.fin) delete (evenement as Partial<Evenement>).fin;
	if (!evenement.tier) delete (evenement as Partial<Evenement>).tier;
	// « Grand final: M8 vs TL » → « Grand final » ; « M8 vs TL » → pas de phase.
	const phase = m.name?.includes(':') ? m.name.split(':')[0].trim().slice(0, 80) : undefined;

	const match = {
		id: `ps-${m.id}`,
		jeu: equipe.jeu,
		equipe: equipe.id,
		date: new Date(date).toISOString().replace('.000Z', 'Z'),
		evenement: evenement.id,
		...(phase ? { phase } : {}),
		adversaire: { nom: adv.name, idSource: String(adv.id) },
		bestOf,
		etat,
		...(avecScore ? { score: [score(nous), score(adv.id)] } : {}),
		games,
		verification: 'une-source' as const,
		sources: [{ nom: 'PandaScore', url: 'https://pandascore.co/', lu }],
	};
	const ok = MatchSchema.safeParse(match);
	const okEvt = EvenementSchema.safeParse(evenement);
	return ok.success && okEvt.success ? { match: ok.data, evenement: okEvt.data } : null;
}

/** Matchs d'une équipe depuis `depuis`, et ceux des 30 prochains jours. */
export async function lireResultatsPandaScore(
	equipe: Equipe,
	depuis: string,
	jeton: string,
	fetchFn: typeof fetch = fetch,
	maintenant: Date = new Date(),
): Promise<Collecte> {
	const id = equipe.ids.pandascore;
	if (!id) throw new Error(`${equipe.id} : pas d'identifiant PandaScore`);
	const jusqua = new Date(maintenant.getTime() + 30 * 86_400_000).toISOString().slice(0, 10);
	const url = new URL(`${API}/matches`);
	url.searchParams.set('filter[opponent_id]', String(id));
	url.searchParams.set('range[scheduled_at]', `${depuis}T00:00:00Z,${jusqua}T23:59:59Z`);
	url.searchParams.set('sort', 'scheduled_at');
	url.searchParams.set('per_page', '100');
	const liste: unknown[] = [];
	for (let page = 1; page <= 20; page++) {
		url.searchParams.set('page', String(page));
		const r = await fetchFn(url, { headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/json' } });
		if (!r.ok) throw new Error(`PandaScore : HTTP ${r.status}`);
		const lot = await r.json();
		if (!Array.isArray(lot)) throw new Error('PandaScore : réponse inattendue');
		liste.push(...lot);
		if (lot.length < 100) break;
	}
	const lu = maintenant.toISOString().slice(0, 10);
	const matchs: Match[] = [];
	const evenements = new Map<string, Evenement>();
	for (const brut of liste) {
		const c = convertir(brut, equipe, lu);
		if (!c) continue;
		matchs.push(c.match);
		if (!evenements.has(c.evenement.id)) evenements.set(c.evenement.id, c.evenement);
	}
	return { matchs, evenements: [...evenements.values()] };
}
