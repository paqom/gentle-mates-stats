import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Match } from '../src/lib/schema.ts';
import { controler } from '../robot/controles.ts';
import { fusionner } from '../robot/fusion.ts';
import { doitTourner } from '../robot/fenetre.ts';

const ps = { nom: 'PandaScore', url: 'https://pandascore.co/', lu: '2026-12-19' };
const lp = { nom: 'Leaguepedia', url: 'https://lol.fandom.com/wiki/X', lu: '2026-12-19' };
const base: Match = {
	id: 'ps-1',
	jeu: 'lol',
	equipe: 'gm-lol',
	date: '2025-10-07T14:45:00Z',
	evenement: 'e',
	adversaire: { nom: 'Adv' },
	bestOf: 3,
	etat: 'termine',
	score: [2, 1],
	games: [
		{ numero: 1, gagnant: 'gm' },
		{ numero: 2, gagnant: 'adv' },
		{ numero: 3, gagnant: 'gm' },
	],
	verification: 'une-source',
	sources: [ps],
};
const deLp = (m: Partial<Match> = {}): Match => ({
	...base,
	games: base.games.map((g) => ({ ...g, map: undefined, gm: [{ joueur: 'comp', perso: 'Jinx', stats: { kills: 3 } }] })),
	sources: [lp],
	...m,
});

test('deux sources d’accord : vérifié, détails réunis', () => {
	const { match } = fusionner(undefined, [base, deLp()]);
	assert.equal(match.verification, 'verifie');
	assert.equal(match.games[0].gm?.[0].perso, 'Jinx');
	assert.deepEqual(match.sources.map((s) => s.nom).sort(), ['Leaguepedia', 'PandaScore']);
});

test('une seule source : « 1 source »', () => {
	assert.equal(fusionner(undefined, [base]).match.verification, 'une-source');
});

test('scores différents : en attente, rien d’inventé', () => {
	const { match, journal } = fusionner(undefined, [base, deLp({ score: [2, 0], games: [{ numero: 1, gagnant: 'gm' }, { numero: 2, gagnant: 'gm' }] })]);
	assert.equal(match.verification, 'en-attente');
	assert.deepEqual(match.score, [2, 1]);
	assert.ok(journal.length > 0);
});

test('vérifié + nouvelle version sans map : la map reste', () => {
	const ancien: Match = { ...base, verification: 'verifie', games: base.games.map((g) => ({ ...g, map: 'Summoner’s Rift' })), sources: [ps, lp] };
	const { match } = fusionner(ancien, [base]);
	assert.equal(match.games[0].map, 'Summoner’s Rift');
	assert.equal(match.verification, 'verifie');
});

test('vérifié + autre score : reste vérifié, le journal le signale', () => {
	const ancien: Match = { ...base, verification: 'verifie', sources: [ps, lp] };
	const { match, journal } = fusionner(ancien, [{ ...base, score: [2, 0], games: [{ numero: 1, gagnant: 'gm' }, { numero: 2, gagnant: 'gm' }] }]);
	assert.equal(match.verification, 'verifie');
	assert.deepEqual(match.score, [2, 1]);
	assert.match(journal.join('\n'), /ps-1/);
});

test('match à venir devenu terminé : mis à jour', () => {
	const ancien: Match = { ...base, etat: 'a-venir', score: undefined, games: [] };
	assert.equal(fusionner(ancien, [base]).match.etat, 'termine');
});

test('match en cours : jamais écrit comme terminé', () => {
	const enCours: Match = { ...base, etat: 'en-cours', score: [1, 0], games: [{ numero: 1, gagnant: 'gm' }] };
	assert.equal(fusionner(undefined, [enCours]).match.etat, 'en-cours');
});

test('contrôle : maps gagnées ≠ score', () => {
	const m: Match = { ...base, score: [2, 0], games: [{ numero: 1, gagnant: 'gm' }, { numero: 2, gagnant: 'adv' }, { numero: 3, gagnant: 'gm' }] };
	assert.ok(controler(m, new Date('2026-12-19T00:00:00Z')).length > 0);
	assert.deepEqual(controler(base, new Date('2026-12-19T00:00:00Z')), []);
});

test('contrôle : match terminé dans le futur', () => {
	assert.ok(controler({ ...base, date: '2027-01-01T00:00:00Z' }, new Date('2026-12-19T00:00:00Z')).length > 0);
});

test('contrôle échoué : en attente', () => {
	const faux: Match = { ...base, score: [2, 0] };
	assert.equal(fusionner(undefined, [faux]).match.verification, 'en-attente');
});

test('fenêtre de passage du robot', () => {
	const a = (date: string): Match => ({ ...base, etat: 'a-venir', score: undefined, games: [], date });
	assert.equal(doitTourner(new Date('2026-12-19T02:00:00Z'), []), false);
	assert.equal(doitTourner(new Date('2026-12-19T03:10:00Z'), []), true);
	assert.equal(doitTourner(new Date('2026-12-19T15:00:00Z'), [a('2026-12-19T14:00:00Z')]), true);
	assert.equal(doitTourner(new Date('2026-12-19T13:40:00Z'), [a('2026-12-19T14:00:00Z')]), true);
	assert.equal(doitTourner(new Date('2026-12-19T21:00:00Z'), [a('2026-12-19T14:00:00Z')]), false);
	assert.equal(doitTourner(new Date('2026-12-19T12:00:00Z'), [a('2026-12-19T14:00:00Z')]), false);
});
