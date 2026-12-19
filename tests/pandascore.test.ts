import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { convertir, lireResultatsPandaScore } from '../robot/sources/pandascore.ts';
import type { Equipe } from '../src/lib/schema.ts';

// Forme réelle des réponses PandaScore, valeurs inventées (pas de données brutes PandaScore dans le dépôt).
const brut = JSON.parse(readFileSync('tests/fixtures/pandascore/matchs.json', 'utf8'));
const equipe: Equipe = { id: 'gm-val', jeu: 'valorant', nom: 'Gentle Mates', debut: '2024-01-01', ids: { pandascore: 1 } };
const LU = '2026-12-19';
const un = (id: number) => convertir(brut.find((m: { id: number }) => m.id === id), equipe, LU);

test('match terminé : score vu de Gentle Mates, gagnant et durée de chaque map', () => {
	const r = un(101)!;
	assert.equal(r.match.id, 'ps-101');
	assert.equal(r.match.etat, 'termine');
	assert.deepEqual(r.match.score, [1, 2]);
	assert.equal(r.match.adversaire.nom, 'Équipe Fictive');
	assert.equal(r.match.adversaire.idSource, '900001');
	assert.deepEqual(r.match.games.map((g) => [g.numero, g.gagnant, g.duree]), [[1, 'gm', 4336], [2, 'adv', 2360], [3, 'adv', 2625]]);
	assert.equal(r.match.games[0].map, undefined); // pas de map dans l'offre gratuite : rien d'inventé
	assert.equal(r.match.verification, 'une-source');
	assert.equal(r.match.sources[0].nom, 'PandaScore');
});

test('map non jouée (2-0 en BO3) : absente', () => {
	assert.equal(un(102)!.match.games.length, 2);
});

test('événement : la série PandaScore, niveau « autre » à choisir à la main', () => {
	const r = un(101)!;
	assert.equal(r.match.evenement, 'ps-s7001');
	assert.deepEqual(r.evenement, { id: 'ps-s7001', jeu: 'valorant', nom: 'Circuit Fictif Étape 2 2026', debut: '2026-07-01', fin: '2026-08-20', niveau: 'autre', tier: 'a' });
	assert.equal(un(102)!.evenement.nom, 'Circuit Fictif Ligue Fictive 2026'); // nom de la ligue ajouté s'il manque
});

test('à venir, en cours, annulé, forfait', () => {
	assert.equal(un(103)!.match.etat, 'a-venir');
	assert.equal(un(103)!.match.score, undefined);
	assert.equal(un(105)!.match.etat, 'en-cours');
	assert.deepEqual(un(105)!.match.score, [1, 0]);
	assert.equal(un(104), null); // annulé : souvent une case de tableau jamais jouée, rien à afficher
	assert.equal(convertir({ ...brut.find((m: { id: number }) => m.id === 104), begin_at: '2026-03-02T18:00:00Z' }, equipe, LU), null);
	assert.equal(un(106)!.match.etat, 'forfait-adv');
	assert.equal(un(107), null); // adversaire pas encore connu
});

test('lecture : jeton en en-tête, jamais dans l’adresse ; erreur HTTP signalée', async () => {
	let vu: { url: string; auth: string | null } | undefined;
	const fetchFn = async (url: string | URL, init?: RequestInit) => {
		vu = { url: String(url), auth: new Headers(init?.headers).get('Authorization') };
		return new Response(JSON.stringify(brut));
	};
	const c = await lireResultatsPandaScore(equipe, '2026-07-01', 'JETON-TEST', fetchFn as typeof fetch, new Date('2026-12-19T00:00:00Z'));
	assert.equal(vu!.auth, 'Bearer JETON-TEST');
	assert.doesNotMatch(vu!.url, /JETON/);
	assert.match(decodeURIComponent(vu!.url), /filter\[opponent_id\]=1&/);
	assert.equal(c.matchs.length, 5);
	assert.equal(new Set(c.evenements.map((e) => e.id)).size, c.evenements.length);

	const refus = async () => new Response('{"error":"Unauthorized"}', { status: 401 });
	await assert.rejects(lireResultatsPandaScore(equipe, '2026-07-01', 'X', refus as typeof fetch), /401/);
	await assert.rejects(lireResultatsPandaScore({ ...equipe, ids: {} }, '2026-07-01', 'X', refus as typeof fetch), /identifiant PandaScore/);
});

test('réponse inattendue : refusée plutôt que mal lue', async () => {
	const bizarre = async () => new Response(JSON.stringify({ pas: 'une liste' }));
	await assert.rejects(lireResultatsPandaScore(equipe, '2026-07-01', 'X', bizarre as typeof fetch), /inattendue/);
});

test('plus de 100 matchs : toutes les pages sont lues', async () => {
	const pages: string[] = [];
	const fetchFn = async (url: string | URL) => {
		const p = new URL(String(url)).searchParams.get('page')!;
		pages.push(p);
		const lot = p === '1' ? Array.from({ length: 100 }, (_, i) => ({ ...brut[0], id: 1000 + i })) : [{ ...brut[0], id: 5000 }];
		return new Response(JSON.stringify(lot));
	};
	const c = await lireResultatsPandaScore(equipe, '2023-04-01', 'X', fetchFn as typeof fetch, new Date('2026-12-19T00:00:00Z'));
	assert.deepEqual(pages, ['1', '2']);
	assert.equal(c.matchs.length, 101);
});

test('phase du match et niveau du tournoi conservés', () => {
	assert.equal(un(101)!.match.phase, 'Grand final');
	assert.equal(un(102)!.match.phase, undefined); // « GM vs FIC » : pas de phase
	assert.equal(un(101)!.evenement.tier, 'a');
});
