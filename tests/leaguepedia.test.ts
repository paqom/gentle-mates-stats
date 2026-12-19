import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lireGamesLeaguepedia, matchLeaguepedia, type DonneesLeaguepedia } from '../robot/sources/leaguepedia.ts';
import type { Joueur, Match } from '../src/lib/schema.ts';

const fx = (n: string) => JSON.parse(readFileSync(`tests/fixtures/leaguepedia/${n}`, 'utf8'));
const lignes = (n: string) => fx(n).cargoquery.map((r: { title: unknown }) => r.title);
const lp: DonneesLeaguepedia = { games: lignes('games-round6.json'), joueurs: lignes('joueurs-round6.json') };
const joueurs: Joueur[] = [{ id: 'comp', pseudo: 'Comp', ids: { leaguepedia: 'Comp' } }];

const base: Match = {
	id: 'ps-999',
	jeu: 'lol',
	equipe: 'gm-lol',
	date: '2025-10-07T14:45:00Z',
	evenement: 'lol-em-2025-ete',
	adversaire: { nom: 'StormMedia Fajnie Mieć Skład', idSource: '1' },
	bestOf: 3,
	etat: 'termine',
	score: [2, 0],
	games: [],
	verification: 'une-source',
	sources: [{ nom: 'PandaScore', url: 'https://pandascore.co/', lu: '2026-12-19' }],
};

test('version Leaguepedia du match : score, gagnants, durée', () => {
	const m = matchLeaguepedia(base, lp, 'Gentle Mates', joueurs, '2026-12-19')!;
	assert.equal(m.id, 'ps-999');
	assert.deepEqual(m.score, [2, 0]);
	assert.deepEqual(m.games.map((g) => g.gagnant), ['gm', 'gm']);
	assert.equal(m.games[0].duree, Math.round(32.466666666667 * 60));
	assert.equal(m.sources[0].nom, 'Leaguepedia');
	assert.match(m.sources[0].url, /^https:\/\/lol\.fandom\.com\/wiki\/EMEA_Masters\/2025_Season\/Summer_Main_Event$/);
});

test('5 joueurs de chaque côté, champions et stats calculées', () => {
	const m = matchLeaguepedia(base, lp, 'Gentle Mates', joueurs, '2026-12-19')!;
	const g2 = m.games[1];
	assert.equal(g2.gm!.length, 5);
	assert.equal(g2.adv!.length, 5);
	const comp = g2.gm!.find((p) => p.joueur === 'comp')!; // pseudo Leaguepedia relié à l'id du site
	assert.equal(comp.perso, 'Jinx');
	assert.equal(comp.role, 'Bot'); // pour comparer au joueur adverse du même poste
	assert.equal(comp.stats.kills, 11);
	assert.equal(comp.stats.morts, 2);
	assert.equal(comp.stats.kda, 9); // (11 + 7) / 2
	assert.equal(comp.stats.cs_min, Math.round((241 / 28.016666666667) * 10) / 10);
	assert.equal(comp.stats.degats_min, Math.round(25276 / 28.016666666667));
	assert.equal(comp.stats.or_min, Math.round(15468 / 28.016666666667));
});

test('kda sans mort : kills + assists', () => {
	const m = matchLeaguepedia(base, lp, 'Gentle Mates', joueurs, '2026-12-19')!;
	const sansMort = m.games.flatMap((g) => g.gm!).find((p) => p.stats.morts === 0);
	if (sansMort) assert.equal(sansMort.stats.kda, sansMort.stats.kills + sansMort.stats.assists);
});

test('série incomplète chez Leaguepedia : rien (pas d’invention)', () => {
	const partiel = { games: lp.games.filter((g) => g['N GameInMatch'] === '1'), joueurs: lp.joueurs };
	assert.equal(matchLeaguepedia(base, partiel, 'Gentle Mates', joueurs, '2026-12-19'), null);
});

test('aucun match Leaguepedia proche de la date : rien', () => {
	assert.equal(matchLeaguepedia({ ...base, date: '2025-10-20T14:45:00Z' }, lp, 'Gentle Mates', joueurs, '2026-12-19'), null);
});

test('lecture : User-Agent identifié, deux requêtes espacées, limite détectée', async () => {
	const appels: { url: string; ua: string | null }[] = [];
	const attentes: number[] = [];
	const reponses = [fx('games-round6.json'), fx('joueurs-round6.json')];
	const fetchFn = async (url: string | URL, init?: RequestInit) => {
		appels.push({ url: String(url), ua: new Headers(init?.headers).get('User-Agent') });
		return new Response(JSON.stringify(reponses.shift()));
	};
	const r = await lireGamesLeaguepedia('Gentle Mates', '2025-10-01', '2025-10-31', fetchFn as typeof fetch, async (ms) => void attentes.push(ms));
	assert.equal(appels.length, 2);
	assert.match(appels[0].ua!, /^GentleMatesStats\/1\.0 \(https:\/\/github\.com\/paqom\/gentle-mates-stats\)$/);
	assert.match(decodeURIComponent(appels[0].url), /ScoreboardGames/);
	assert.ok(attentes[0] >= 40_000);
	assert.equal(r.games.length, 2);
	assert.equal(r.joueurs.length, 20);

	const limite = async () => new Response(JSON.stringify({ error: { code: 'ratelimited', info: 'too fast' } }));
	await assert.rejects(lireGamesLeaguepedia('Gentle Mates', '2025-10-01', '2025-10-31', limite as typeof fetch, async () => {}), /limite/i);
});

test('beaucoup de games : joueurs lus par paquets de 40 games, avec une pause entre chaque', async () => {
	const games = Array.from({ length: 90 }, (_, i) => ({ ...lp.games[0], GameId: `G_${i}`, MatchId: `M_${i}` }));
	const requetes: string[] = [];
	let n = 0;
	const fetchFn = async (url: string | URL) => {
		requetes.push(new URL(String(url)).searchParams.get('where')!);
		return new Response(JSON.stringify({ cargoquery: (n++ === 0 ? games : []).map((title) => ({ title })) }));
	};
	const attentes: number[] = [];
	await lireGamesLeaguepedia('Gentle Mates', '2024-01-01', '2025-12-31', fetchFn as typeof fetch, async (ms) => void attentes.push(ms));
	assert.equal(requetes.length, 4); // 1 pour les games + 3 paquets (40 + 40 + 10)
	assert.equal(attentes.length, 3);
	assert.ok(requetes.slice(1).every((w) => w.split(' OR ').length <= 40));
});
