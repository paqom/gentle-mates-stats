import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courbeSaison, echelle, radar } from '../src/lib/graphe.ts';

test('echelle linéaire', () => {
	assert.equal(echelle([0, 10], [0, 100])(5), 50);
	assert.equal(echelle([0, 1], [200, 0])(1), 0);
	assert.equal(echelle([3, 3], [0, 100])(3), 50); // domaine nul : au milieu
});

const pts = [
	{ date: '2025-03-01T00:00:00Z', valeur: 1, matchId: 'ps-1' },
	{ date: '2025-04-01T00:00:00Z', valeur: 0.5, matchId: 'ps-2' },
	{ date: '2025-05-01T00:00:00Z', valeur: 2 / 3, matchId: 'ps-3' },
];

test('courbe de saison : un sommet par point', () => {
	const c = courbeSaison(pts, [], 600, 200);
	assert.match(c.chemin, /^M/);
	assert.equal(c.chemin.split(/[ML]/).filter(Boolean).length, 3);
	assert.equal(c.points.length, 3);
	assert.equal(c.points[0].matchId, 'ps-1');
	assert.ok(c.points[0].y < c.points[1].y, '100 % est plus haut que 50 %');
	assert.ok(c.points.every((p) => p.x >= 0 && p.x <= 600 && p.y >= 0 && p.y <= 200));
});

test('bande qui dépasse la saison : rognée', () => {
	const c = courbeSaison(pts, [{ debut: '2025-01-01', fin: '2025-03-15', nom: 'Masters' }], 600, 200);
	assert.equal(c.bandes.length, 1);
	assert.ok(c.bandes[0].x >= 0);
	assert.ok(c.bandes[0].largeur > 0 && c.bandes[0].x + c.bandes[0].largeur <= 600);
	assert.equal(c.bandes[0].nom, 'Masters');
});

test('bande hors saison : écartée', () => {
	const c = courbeSaison(pts, [{ debut: '2024-01-01', fin: '2024-02-01', nom: 'Vieux' }], 600, 200);
	assert.equal(c.bandes.length, 0);
});

test('axe X : un repère par mois en français', () => {
	const c = courbeSaison(pts, [], 600, 200);
	assert.deepEqual(c.axeX.map((a) => a.label), ['mars', 'avr.', 'mai']);
});

test('un seul point : centré', () => {
	const c = courbeSaison([pts[0]], [], 600, 200);
	assert.equal(c.points[0].x, 300);
});

test('radar : valeur absente listée, pas tracée à 0', () => {
	const r = radar(
		[
			{ label: 'ACS', valeur: 250, max: 300 },
			{ label: 'KAST %', valeur: null, max: 100 },
			{ label: 'ADR', valeur: 150, max: 200 },
		],
		100,
	);
	assert.deepEqual(r.manquants, ['KAST %']);
	assert.equal(r.axes.length, 3);
	assert.equal(r.polygone.trim().split(' ').length, 2);
	assert.deepEqual(r.axes[0], { x: 0, y: -100, label: 'ACS' });
});

test('radar : valeur au-delà du max plafonnée', () => {
	const r = radar([{ label: 'A', valeur: 500, max: 100 }, { label: 'B', valeur: 50, max: 100 }, { label: 'C', valeur: 0, max: 100 }], 100);
	assert.equal(r.polygone.split(' ')[0], '0,-100');
});

test('axe X : jamais deux mois collés (le mois tronqué du début cède sa place)', () => {
	const p = [
		{ date: '2026-01-28T12:00:00Z', valeur: 1, matchId: 'a' },
		{ date: '2026-12-13T12:00:00Z', valeur: 0.5, matchId: 'b' },
	];
	const c = courbeSaison(p, [], 300, 200, 34);
	const xs = c.axeX.map((a) => a.x);
	assert.ok(xs.every((x, i) => i === 0 || x - xs[i - 1] >= 34), JSON.stringify(c.axeX));
	assert.notEqual(c.axeX[0].label, 'janv.');
});

test('bandes numérotées dans l’ordre du calendrier', () => {
	const c = courbeSaison(pts, [{ debut: '2025-04-01', fin: '2025-04-05', nom: 'B' }, { debut: '2025-03-01', fin: '2025-03-05', nom: 'A' }], 600, 200);
	assert.deepEqual(c.bandes.map((b) => [b.numero, b.nom]), [[1, 'A'], [2, 'B']]);
});
