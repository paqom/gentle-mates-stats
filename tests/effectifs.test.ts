import { test } from 'node:test';
import assert from 'node:assert/strict';
import { majEffectif } from '../robot/effectifs.ts';
import type { Equipe, Joueur } from '../src/lib/schema.ts';

const equipe: Equipe = { id: 'gm-rl', jeu: 'rocket-league', nom: 'Gentle Mates', debut: '2024-01-01', ids: { pandascore: 134452 } };
// Forme réelle de /teams/{id} (champ players), valeurs inventées.
const joueurs = [
	{ id: 9001, name: 'Alpha.', nationality: 'FR', role: null, image_url: 'https://cdn.exemple/a.png' },
	{ id: 9002, name: 'Bêta', nationality: null, role: 'Bot', image_url: null },
];

test('effectif actuel : fiche créée ou mise à jour, équipe et pays renseignés', () => {
	const r = majEffectif([], equipe, joueurs);
	assert.deepEqual(r.joueurs, [
		{ id: 'alpha', pseudo: 'Alpha.', pays: 'FR', equipe: 'gm-rl', ids: { pandascore: 9001 } },
		{ id: 'beta', pseudo: 'Bêta', equipe: 'gm-rl', role: 'Bot', ids: { pandascore: 9002 } },
	]);
	assert.deepEqual(r.photos, [{ joueur: 'alpha', url: 'https://cdn.exemple/a.png' }]);
});

test('joueur déjà connu (même identifiant PandaScore) : complété, rien d’écrasé', () => {
	const connus: Joueur[] = [{ id: 'alpha', pseudo: 'Alpha', nom: 'Vrai Nom', ids: { pandascore: 9001 }, photo: { src: '/joueurs/alpha.webp', credit: 'PandaScore' } }];
	const r = majEffectif(connus, equipe, joueurs);
	const a = r.joueurs.find((j) => j.id === 'alpha')!;
	assert.equal(a.pseudo, 'Alpha');
	assert.equal(a.nom, 'Vrai Nom');
	assert.equal(a.equipe, 'gm-rl');
	assert.deepEqual(r.photos, []); // photo déjà là
});

test('ancien joueur de l’équipe plus dans l’effectif : plus rattaché à l’équipe', () => {
	const connus: Joueur[] = [{ id: 'parti', pseudo: 'Parti', equipe: 'gm-rl', ids: { pandascore: 1 } }];
	const r = majEffectif(connus, equipe, joueurs);
	assert.equal(r.joueurs.find((j) => j.id === 'parti')!.equipe, undefined);
});
