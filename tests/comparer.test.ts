import { test } from 'node:test';
import assert from 'node:assert/strict';
import { construireComparaison, carriere } from '../src/scripts/comparaison.ts';

const a = { id: 'alpha', pseudo: 'Alpha', saisons: [
	{ saison: 2024, games: 10, moyennes: { acs: 200, kd: 1, adr: 140, kast: 70, hs: 25 } },
	{ saison: 2025, games: 30, moyennes: { acs: 240, kd: 1.2, adr: 150, kast: null, hs: 30 } },
] };
const b = { id: 'bravo', pseudo: 'Bravo', saisons: [{ saison: 2025, games: 20, moyennes: { acs: 220, kd: 1.1, adr: 145, kast: null, hs: 20 } }] };

test('carrière : moyenne pondérée par les games, null si jamais mesurée', () => {
	const c = carriere(a, 'valorant');
	assert.equal(c.acs, 230); // (200*10 + 240*30) / 40
	assert.equal(c.kast, 70); // seule la saison 2024 l'a
	assert.equal(carriere(b, 'valorant').kast, null);
});

test('comparaison : axe sans donnée pour un joueur listé comme manquant', () => {
	const r = construireComparaison(a, b, 'valorant');
	assert.ok(r.manquants.includes('KAST %'));
	assert.equal(r.axes.find((x) => x.label === 'ACS')?.max, 230);
	assert.deepEqual(r.tableau.find((x) => x.label === 'ACS'), { label: 'ACS', a: 230, b: 220, meilleur: 'a' });
});

test('comparaison : « morts », plus bas = mieux, hors du radar mais au tableau', () => {
	const x = { id: 'x', pseudo: 'X', saisons: [{ saison: 2025, games: 1, moyennes: { kda: 3, kills: 4, morts: 2, assists: 5, cs_min: 8, degats_min: 500, or_min: 400 } }] };
	const y = { id: 'y', pseudo: 'Y', saisons: [{ saison: 2025, games: 1, moyennes: { kda: 2, kills: 3, morts: 3, assists: 4, cs_min: 7, degats_min: 450, or_min: 380 } }] };
	const r = construireComparaison(x, y, 'lol');
	assert.equal(r.axes.some((s) => s.label === 'Morts'), false);
	assert.equal(r.tableau.find((s) => s.label === 'Morts')?.meilleur, 'a');
});
