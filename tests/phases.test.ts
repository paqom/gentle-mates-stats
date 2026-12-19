import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phaseFr } from '../src/lib/phases.ts';

test('noms de phase traduits en français clair', () => {
	assert.equal(phaseFr('Grand final'), 'Grande finale');
	assert.equal(phaseFr('Final'), 'Finale');
	assert.equal(phaseFr('Upper bracket final'), 'Finale du tableau haut');
	assert.equal(phaseFr('Lower bracket final'), 'Finale du tableau bas');
	assert.equal(phaseFr('Upper bracket semifinal 1'), 'Demi-finale du tableau haut');
	assert.equal(phaseFr('Lower bracket quarterfinal 2'), 'Quart de finale du tableau bas');
	assert.equal(phaseFr('Lower bracket round 1 match 2'), 'Tableau bas, tour 1');
	assert.equal(phaseFr('Semifinal 1'), 'Demi-finale');
	assert.equal(phaseFr('Quarterfinal 4'), 'Quart de finale');
	assert.equal(phaseFr('Round 3'), 'Tour 3');
	assert.equal(phaseFr('Round 1 match 4'), 'Tour 1');
	assert.equal(phaseFr('Decider match'), 'Match décisif');
	assert.equal(phaseFr('Elimination match'), "Match d'élimination");
	assert.equal(phaseFr('Winners match'), 'Match des vainqueurs');
	assert.equal(phaseFr('Opening match'), "Match d'ouverture");
	assert.equal(phaseFr('Week 3 Day 2'), 'Week 3 Day 2'); // inconnu : laissé tel quel
	assert.equal(phaseFr(undefined), undefined);
});
