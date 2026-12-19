import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JEUX } from '../src/lib/jeux.ts';
import { JEUX_IDS } from '../src/lib/schema.ts';

test('chaque jeu a sa fiche', () => {
	for (const j of JEUX_IDS) assert.ok(JEUX[j]?.nom, j);
});

test('stats attendues par jeu', () => {
	const cles = (j: keyof typeof JEUX) => JEUX[j].stats.map((s) => s.cle);
	assert.deepEqual(cles('lol'), ['kda', 'kills', 'morts', 'assists', 'cs_min', 'degats_min', 'or_min']);
	assert.deepEqual(cles('valorant'), ['acs', 'kd', 'adr', 'kast', 'hs']);
	assert.deepEqual(cles('cod'), ['kd', 'kills', 'morts', 'degats']);
	assert.deepEqual(cles('rocket-league'), ['buts', 'passes', 'arrets', 'tirs', 'score']);
	assert.deepEqual(cles('cs2'), ['rating', 'adr', 'kd']);
	assert.equal(JEUX.lol.stats.find((s) => s.cle === 'morts')?.plusHautMieux, false);
});

test('le dossier data/ vide est valide', async () => {
	const { chargerDonnees } = await import('../src/lib/donnees.ts');
	assert.equal(chargerDonnees('data').matchs.length, 0);
});
