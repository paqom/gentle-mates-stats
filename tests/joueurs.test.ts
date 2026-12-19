import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inscrireJoueurs } from '../robot/joueurs.ts';
import type { Joueur, Match } from '../src/lib/schema.ts';

const m = (gm: string[], adv: string[] = ['Adverse']): Match => ({
	id: 'ps-1', jeu: 'lol', equipe: 'gm-lol', date: '2025-01-01T00:00:00Z', evenement: 'e', adversaire: { nom: 'X' }, bestOf: 1, etat: 'termine', score: [1, 0],
	games: [{ numero: 1, gagnant: 'gm', gm: gm.map((j) => ({ joueur: j, stats: {} })), adv: adv.map((j) => ({ joueur: j, stats: {} })) }],
	verification: 'verifie', sources: [{ nom: 'Leaguepedia', url: 'https://lol.fandom.com/wiki/X', lu: '2026-12-19' }],
});

test('joueurs Gentle Mates inconnus : fiche créée, match relié à la fiche', () => {
	const r = inscrireJoueurs([m(['Comp', 'BAO (Jeong Hyeon-woo)'])], []);
	assert.deepEqual(r.joueurs, [
		{ id: 'comp', pseudo: 'Comp', ids: { leaguepedia: 'Comp' } },
		{ id: 'bao', pseudo: 'BAO', ids: { leaguepedia: 'BAO (Jeong Hyeon-woo)' } },
	]);
	assert.deepEqual(r.matchs[0].games[0].gm!.map((p) => p.joueur), ['comp', 'bao']);
	assert.equal(r.matchs[0].games[0].adv![0].joueur, 'Adverse'); // adversaires : pas de fiche
});

test('joueur déjà connu (par id ou par nom Leaguepedia) : rien de nouveau', () => {
	const connus: Joueur[] = [{ id: 'comp', pseudo: 'Comp', ids: { leaguepedia: 'Comp' } }];
	const r = inscrireJoueurs([m(['Comp', 'comp'])], connus);
	assert.equal(r.joueurs.length, 1);
	assert.deepEqual(r.matchs[0].games[0].gm!.map((p) => p.joueur), ['comp', 'comp']);
});

test('même pseudo pour deux personnes différentes : identifiants distincts', () => {
	const connus: Joueur[] = [{ id: 'comp', pseudo: 'Comp', ids: { leaguepedia: 'Comp (Autre)' } }];
	const r = inscrireJoueurs([m(['Comp'])], connus);
	assert.equal(r.joueurs[1].id, 'comp-2');
});
