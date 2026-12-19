import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Evenement, Game, Match } from '../src/lib/schema.ts';
import {
	annee,
	bilan,
	compte,
	estMajeur,
	faceAFace,
	forme,
	gains,
	meilleureSerie,
	parMap,
	parPerso,
	records,
	resultat,
	serieEnCours,
	statsJoueur,
} from '../src/lib/stats.ts';

let n = 0;
function m(p: Partial<Match> & { date: string }): Match {
	n++;
	const etat = p.etat ?? 'termine';
	return {
		id: `ps-${n}`,
		jeu: 'valorant',
		equipe: 'gm-val',
		evenement: 'e',
		adversaire: { nom: 'Adv', idSource: '1' },
		bestOf: 3,
		etat,
		score: etat === 'termine' ? [2, 0] : undefined,
		games: [],
		verification: 'une-source',
		sources: [{ nom: 'PandaScore', url: 'https://pandascore.co/', lu: '2026-12-19' }],
		...p,
	};
}
const V = (date: string, p: Partial<Match> = {}) => m({ date, score: [2, 0], ...p });
const D = (date: string, p: Partial<Match> = {}) => m({ date, score: [0, 2], ...p });
const g = (numero: number, gagnant: 'gm' | 'adv', p: Partial<Game> = {}): Game => ({ numero, gagnant, ...p });

test('compte et resultat : annulé et à venir exclus, forfaits comptés', () => {
	assert.equal(compte(m({ date: '2025-01-01T00:00:00Z', etat: 'annule' })), false);
	assert.equal(compte(m({ date: '2025-01-01T00:00:00Z', etat: 'a-venir' })), false);
	assert.equal(compte(m({ date: '2025-01-01T00:00:00Z', etat: 'en-cours' })), false);
	assert.equal(resultat(m({ date: '2025-01-01T00:00:00Z', etat: 'forfait-adv' })), 'V');
	assert.equal(resultat(m({ date: '2025-01-01T00:00:00Z', etat: 'forfait-gm' })), 'D');
	assert.equal(resultat(m({ date: '2025-01-01T00:00:00Z', etat: 'annule' })), null);
	assert.equal(resultat(D('2025-01-01T00:00:00Z')), 'D');
});

test('bilan ignore les matchs annulés', () => {
	const ms = [V('2025-01-01T00:00:00Z'), D('2025-01-02T00:00:00Z'), V('2025-01-03T00:00:00Z'), m({ date: '2025-01-04T00:00:00Z', etat: 'annule' })];
	assert.deepEqual(bilan(ms), { v: 2, d: 1, pct: 2 / 3 });
	assert.deepEqual(bilan([]), { v: 0, d: 0, pct: null });
});

test('forme : les n derniers, plus récent en premier', () => {
	const ms = [V('2025-01-01T00:00:00Z'), D('2025-01-02T00:00:00Z'), V('2025-01-03T00:00:00Z')];
	assert.deepEqual(forme(ms, 2), ['V', 'D']);
});

test('séries en cours et meilleure série', () => {
	const ms = [D('2025-01-01T00:00:00Z'), V('2025-01-02T00:00:00Z'), V('2025-01-03T00:00:00Z'), V('2025-01-04T00:00:00Z'), D('2025-01-05T00:00:00Z'), D('2025-01-06T00:00:00Z')];
	assert.deepEqual(serieEnCours(ms), { type: 'D', longueur: 2 });
	assert.deepEqual(meilleureSerie(ms), { longueur: 3, debut: '2025-01-02T00:00:00Z', fin: '2025-01-04T00:00:00Z' });
	assert.equal(serieEnCours([]), null);
	assert.equal(meilleureSerie([D('2025-01-01T00:00:00Z')]), null);
});

test('parMap : games avec map et gagnant uniquement, triées par nombre', () => {
	const ms = [
		V('2025-01-01T00:00:00Z', { games: [g(1, 'gm', { map: 'Ascent' }), g(2, 'adv', { map: 'Bind' }), g(3, 'gm', { map: 'Ascent' })] }),
		D('2025-01-02T00:00:00Z', { games: [g(1, 'adv', { map: 'Ascent' }), { numero: 2, gagnant: null, map: 'Bind' }, g(3, 'gm')] }),
	];
	assert.deepEqual(parMap(ms), [
		{ map: 'Ascent', v: 2, d: 1, pct: 2 / 3 },
		{ map: 'Bind', v: 0, d: 1, pct: 0 },
	]);
});

test('parPerso par joueur', () => {
	const ms = [
		V('2025-01-01T00:00:00Z', {
			games: [
				g(1, 'gm', { gm: [{ joueur: 'alpha', perso: 'Jett', stats: {} }, { joueur: 'bravo', perso: 'Sova', stats: {} }] }),
				g(2, 'adv', { gm: [{ joueur: 'alpha', perso: 'Jett', stats: {} }] }),
			],
		}),
	];
	assert.deepEqual(parPerso(ms, 'alpha'), [{ perso: 'Jett', joueur: 'alpha', games: 2, v: 1, pct: 0.5 }]);
	assert.equal(parPerso(ms).length, 2);
});

test('face-à-face : un adversaire renommé reste une seule ligne, sous son dernier nom', () => {
	const ms = [
		V('2025-01-01T00:00:00Z', { adversaire: { nom: 'Team A', idSource: '42' } }),
		D('2025-06-01T00:00:00Z', { adversaire: { nom: 'Team B', idSource: '42' } }),
		V('2025-07-01T00:00:00Z', { adversaire: { nom: 'Sans Id' } }),
		m({ date: '2025-08-01T00:00:00Z', etat: 'annule', adversaire: { nom: 'Team B', idSource: '42' } }),
	];
	const ff = faceAFace(ms);
	const t = ff.find((x) => x.cle === '42');
	assert.deepEqual(t, { cle: '42', nom: 'Team B', v: 1, d: 1, dernier: '2025-06-01T00:00:00Z' });
	assert.equal(ff.length, 2);
});

test('estMajeur : niveau ou motif du nom', () => {
	const e = (nom: string, niveau: Evenement['niveau'] = 'autre'): Evenement => ({ id: 'x', jeu: 'valorant', nom, debut: '2025-01-01', niveau });
	const motifs = { valorant: ['Masters', 'Champions'] };
	assert.equal(estMajeur(e('VCT 2025: Masters Toronto'), motifs), true);
	assert.equal(estMajeur(e('vct 2025: champions paris'), motifs), true);
	assert.equal(estMajeur(e('Ligue'), motifs), false);
	assert.equal(estMajeur(e('Ligue', 'majeur'), motifs), true);
});

test('statsJoueur : moyennes par saison, null si la stat est absente', () => {
	const ms = [
		V('2024-05-01T00:00:00Z', { games: [g(1, 'gm', { gm: [{ joueur: 'alpha', stats: { acs: 200 } }] })] }),
		V('2025-05-01T00:00:00Z', { games: [g(1, 'gm', { gm: [{ joueur: 'alpha', stats: { acs: 200, kd: 1 } }] }), g(2, 'gm', { gm: [{ joueur: 'alpha', stats: { acs: 300 } }] })] }),
	];
	const r = statsJoueur(ms, 'alpha', 'valorant');
	assert.equal(r.length, 2);
	assert.deepEqual(r[1], { saison: 2025, games: 2, moyennes: { acs: 250, kd: 1, adr: null, kast: null, hs: null } });
	assert.equal(r[0].moyennes.kd, null);
});

test('records : meilleure stat sur une game, plus long match, plus large victoire', () => {
	const ms = [
		V('2025-01-01T00:00:00Z', { id: 'ps-a', score: [2, 1], games: [g(1, 'gm', { gm: [{ joueur: 'alpha', stats: { acs: 310 } }] }), g(2, 'adv'), g(3, 'gm')] }),
		V('2025-01-02T00:00:00Z', { id: 'ps-b', score: [2, 0], games: [g(1, 'gm', { gm: [{ joueur: 'bravo', stats: { acs: 280 } }] }), g(2, 'gm')] }),
	];
	const r = records(ms, 'valorant');
	assert.deepEqual(r.find((x) => x.titre === 'Meilleur ACS sur une game'), { titre: 'Meilleur ACS sur une game', valeur: 310, joueur: 'alpha', match: 'ps-a' });
	assert.deepEqual(r.find((x) => x.titre === 'Plus long match'), { titre: 'Plus long match', valeur: 3, match: 'ps-a' });
	assert.deepEqual(r.find((x) => x.titre === 'Plus large victoire'), { titre: 'Plus large victoire', valeur: 2, match: 'ps-b' });
	assert.equal(r.some((x) => x.titre.includes('K/D')), false);
});

test('gains par année et par jeu, une ligne par devise', () => {
	const src = { nom: 'Liquipedia', url: 'https://liquipedia.net/', lu: '2026-12-19' };
	const ev = (debut: string, montant: number, devise: 'USD' | 'EUR'): Evenement => ({ id: 'x', jeu: 'valorant', nom: 'E', debut, niveau: 'autre', gains: { montant, devise, source: src } });
	assert.deepEqual(gains([ev('2025-01-01', 100, 'USD'), ev('2025-06-01', 50, 'USD'), ev('2025-06-01', 20, 'EUR'), { id: 'y', jeu: 'lol', nom: 'F', debut: '2025-01-01', niveau: 'autre' }]), [
		{ annee: 2025, jeu: 'valorant', total: 20, devise: 'EUR' },
		{ annee: 2025, jeu: 'valorant', total: 150, devise: 'USD' },
	]);
});

test('annee utilise la date UTC', () => {
	assert.equal(annee(V('2025-12-31T23:30:00Z')), 2025);
	assert.equal(annee(V('2026-01-01T00:10:00+02:00')), 2025);
});
