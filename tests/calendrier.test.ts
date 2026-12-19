import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grilleMois, jourParis, lundiDe, semaine } from '../src/lib/calendrier.ts';

test('jour à Paris : un match à 23 h 30 UTC compte pour le lendemain', () => {
	assert.equal(jourParis('2026-12-19T23:30:00Z'), '2026-12-20');
	assert.equal(jourParis('2026-07-01T21:59:00Z'), '2026-07-01'); // été : UTC+2
	assert.equal(jourParis('2026-07-01T22:00:00Z'), '2026-07-02');
});

test('semaine du lundi au dimanche', () => {
	assert.equal(lundiDe('2026-12-19'), '2026-12-14'); // samedi → lundi 14
	assert.equal(lundiDe('2026-12-14'), '2026-12-14');
	assert.equal(lundiDe('2026-12-20'), '2026-12-14'); // dimanche
	assert.deepEqual(semaine('2026-12-14'), ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
});

test('grille du mois : semaines complètes, cases hors du mois à null', () => {
	const g = grilleMois(2026, 12); // décembre 2026 commence un mardi
	assert.equal(g[0][0], null);
	assert.equal(g[0][1], '2026-12-01');
	assert.equal(g.at(-1)!.filter(Boolean).at(-1), '2026-12-31');
	assert.ok(g.every((s) => s.length === 7));
	assert.equal(g.flat().filter(Boolean).length, 31);
});
