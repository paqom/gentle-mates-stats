import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alertes, avecSans, bilanParEvenement, importance, maps, niveauPhase, performancePonderee, serre, visAVis } from '../src/lib/analyse.ts';
import type { Evenement, Match } from '../src/lib/schema.ts';

let n = 0;
const m = (o: Partial<Match> & { r?: string }): Match => {
	const r = o.r ?? 'V';
	const games = [...r].map((c, i) => ({ numero: i + 1, gagnant: c === 'V' ? ('gm' as const) : ('adv' as const) }));
	const v = games.filter((g) => g.gagnant === 'gm').length;
	return {
		id: `ps-${++n}`, jeu: 'valorant', equipe: 'gm-val', date: new Date(Date.UTC(2026, 0, 1) + n * 86_400_000).toISOString().replace('.000Z', 'Z'), evenement: 'e1', adversaire: { nom: 'Adv' },
		bestOf: Math.max(1, 2 * Math.max(v, r.length - v) - 1), etat: 'termine', score: [v, r.length - v], games, verification: 'une-source',
		sources: [{ nom: 'PandaScore', url: 'https://pandascore.co/', lu: '2026-12-19' }], ...o,
	};
};
const evt = (o: Partial<Evenement> = {}): Evenement => ({ id: 'e1', jeu: 'valorant', nom: 'Ligue', debut: '2026-01-01', niveau: 'autre', ...o });

test('phase : finale, élimination, phase finale ou rien', () => {
	assert.equal(niveauPhase('Grand final'), 'finale');
	assert.equal(niveauPhase('Lower bracket round 1 match 1'), 'elimination');
	assert.equal(niveauPhase('Decider match'), 'elimination');
	assert.equal(niveauPhase('Upper bracket quarterfinal 4'), 'phase-finale');
	assert.equal(niveauPhase('Round 2'), null);
	assert.equal(niveauPhase(undefined), null);
});

test('importance de 1 à 5 : niveau du tournoi, majeur, enjeu du match', () => {
	assert.equal(importance(m({}), evt(), false), 1);
	assert.equal(importance(m({ phase: 'Grand final' }), evt({ tier: 's' }), true), 5);
	assert.equal(importance(m({ phase: 'Lower bracket final' }), evt({ tier: 'a' }), false), 3);
	assert.equal(importance(m({ phase: 'Semifinal 1' }), evt({ tier: 'c' }), false), 2); // phase finale : +1
	assert.equal(importance(m({ phase: 'Grand final' }), evt({ tier: 'c' }), false), 3); // finale : +2
});

test('match serré : décidé à la dernière manche possible', () => {
	assert.equal(serre(m({ r: 'VDV' })), true);
	assert.equal(serre(m({ r: 'VV' })), false);
	assert.equal(serre(m({ r: 'V', bestOf: 1 })), false);
});

test('maps : gagnées, perdues, écart', () => {
	assert.deepEqual(maps([m({ r: 'VDV' }), m({ r: 'DD' })]), { v: 2, d: 3, ecart: -1 });
});

test('performance pondérée : une victoire importante compte plus', () => {
	const ctx = { evenement: () => evt({ tier: 's' }), majeur: () => true };
	const ms = [m({ r: 'VV', phase: 'Grand final' }), m({ r: 'DD' })];
	const p = performancePonderee(ms, ctx)!;
	assert.ok(p > 0.5); // 1 victoire sur 2, mais la victoire est la finale
});

test('bilan par tournoi : vainqueur, finaliste, éliminé', () => {
	const e = [evt({ id: 'a', nom: 'A' }), evt({ id: 'b', nom: 'B' })];
	const ms = [m({ evenement: 'a', r: 'VV' }), m({ evenement: 'a', r: 'VDV', phase: 'Grand final' }), m({ evenement: 'b', r: 'DD', phase: 'Grand final' })];
	const t = bilanParEvenement(ms, (id) => e.find((x) => x.id === id)!);
	assert.deepEqual(t.map((l) => [l.evenement.nom, l.v, l.d, l.issue]), [['A', 2, 0, 'Vainqueur'], ['B', 0, 1, 'Finaliste']]);
});

test('alertes : série de défaites, finales perdues, matchs serrés', () => {
	const ms = [m({ r: 'VV' }), m({ r: 'DD' }), m({ r: 'DVD' }), m({ r: 'DD', phase: 'Grand final' })];
	const a = alertes(ms);
	assert.ok(a.some((x) => x.niveau === 'rouge' && /3 défaites de suite/.test(x.texte)), JSON.stringify(a));
	assert.ok(a.some((x) => /finale/.test(x.texte)));
	assert.deepEqual(alertes([m({ r: 'VV' }), m({ r: 'VV' }), m({ r: 'VV' }), m({ r: 'VV' }), m({ r: 'VV' })]).map((x) => x.niveau), ['vert']);
});

const lol = (gm: { joueur: string; role: string; s: Record<string, number> }[], adv: { role: string; s: Record<string, number> }[], gagne = true): Match =>
	m({
		jeu: 'lol', r: gagne ? 'V' : 'D', bestOf: 1,
		games: [{ numero: 1, gagnant: gagne ? 'gm' : 'adv', gm: gm.map((p) => ({ joueur: p.joueur, role: p.role, stats: p.s })), adv: adv.map((p) => ({ joueur: 'x', role: p.role, stats: p.s })) }],
	});

test('vis-à-vis LoL : écart moyen avec le joueur adverse du même poste', () => {
	const ms = [
		lol([{ joueur: 'comp', role: 'Bot', s: { cs_min: 10, degats_min: 900, kda: 6 } }], [{ role: 'Bot', s: { cs_min: 8, degats_min: 600, kda: 2 } }]),
		lol([{ joueur: 'comp', role: 'Bot', s: { cs_min: 9, degats_min: 700, kda: 1 } }], [{ role: 'Bot', s: { cs_min: 9, degats_min: 800, kda: 3 } }], false),
	];
	const v = visAVis(ms, 'comp');
	assert.equal(v.games, 2);
	assert.deepEqual(v.ecarts, { cs_min: 1, degats_min: 100, kda: 1 });
	assert.equal(v.devant.cs_min, 0.5); // devant dans 1 game sur 2
});

test('avec ou sans le joueur : % de victoires de l’équipe', () => {
	const ms = [lol([{ joueur: 'a', role: 'Mid', s: {} }], [], true), lol([{ joueur: 'b', role: 'Mid', s: {} }], [], false), lol([{ joueur: 'a', role: 'Mid', s: {} }], [], false)];
	assert.deepEqual(avecSans(ms, 'a'), { avec: { games: 2, pct: 0.5 }, sans: { games: 1, pct: 0 } });
});

test('objectif de saison : majeurs joués sur l’objectif, titres', async () => {
	const { avancement, OBJECTIFS } = await import('../src/lib/objectifs.ts');
	assert.ok(OBJECTIFS['gm-val'].cible > 0);
	const e = [evt({ id: 'maj1', nom: 'Masters A' }), evt({ id: 'maj2', nom: 'Masters B' }), evt({ id: 'pt', nom: 'Petit' })];
	const ctx = { evenement: (id: string) => e.find((x) => x.id === id), majeur: (x: Evenement) => x.nom.startsWith('Masters') };
	const ms = [m({ evenement: 'maj1', phase: 'Grand final' }), m({ evenement: 'maj1' }), m({ evenement: 'pt' })];
	const a = avancement('gm-val', ms, ctx);
	assert.equal(a.majeursJoues, 1);
	assert.equal(a.titresMajeurs, 1);
	assert.equal(a.cible, OBJECTIFS['gm-val'].cible);
	assert.equal(avancement('inconnue', ms, ctx), null);
});

test('par niveau de tournoi : majeurs à part, puis S, A, B…', async () => {
	const { parNiveau } = await import('../src/lib/analyse.ts');
	const e = [evt({ id: 'maj', nom: 'Masters', tier: 's' }), evt({ id: 's', tier: 's' }), evt({ id: 'c', tier: 'c' }), evt({ id: 'x' })];
	const ctx = { evenement: (id: string) => e.find((x) => x.id === id), majeur: (x: Evenement) => x.nom === 'Masters' };
	const ms = [m({ evenement: 'maj', r: 'DD' }), m({ evenement: 's' }), m({ evenement: 'c' }), m({ evenement: 'c', r: 'DD' }), m({ evenement: 'x' })];
	assert.deepEqual(
		parNiveau(ms, ctx).map((l) => [l.niveau, l.v, l.d]),
		[['Majeurs', 0, 1], ['Niveau S', 1, 0], ['Niveau C', 1, 1], ['Niveau inconnu', 1, 0]],
	);
});

test('par format : BO1, BO3, BO5…', async () => {
	const { parFormat } = await import('../src/lib/analyse.ts');
	assert.deepEqual(parFormat([m({ r: 'VV' }), m({ r: 'VDD' }), m({ r: 'V', bestOf: 1 })]).map((l) => [l.format, l.v, l.d]), [['BO1', 1, 0], ['BO3', 1, 1]]);
});

test('situations : finales, élimination, matchs serrés (gagnés / joués)', async () => {
	const { situations } = await import('../src/lib/analyse.ts');
	const s = situations([m({ r: 'VDV', phase: 'Grand final' }), m({ r: 'DD', phase: 'Lower bracket final' }), m({ r: 'DVD' })]);
	assert.deepEqual(s, { finales: { v: 1, total: 1 }, elimination: { v: 0, total: 1 }, serres: { v: 1, total: 2 } });
});

test('meilleur résultat en majeur : vainqueur > finaliste > tour le plus avancé', async () => {
	const { meilleurMajeur } = await import('../src/lib/analyse.ts');
	const e = [evt({ id: 'a', nom: 'Masters A' }), evt({ id: 'b', nom: 'Masters B' }), evt({ id: 'p', nom: 'Petit' })];
	const ctx = { evenement: (id: string) => e.find((x) => x.id === id), majeur: (x: Evenement) => x.nom.startsWith('Masters') };
	const ms = [m({ evenement: 'a', r: 'DD', phase: 'Upper bracket quarterfinal 1' }), m({ evenement: 'b', r: 'DD', phase: 'Lower bracket semifinal' }), m({ evenement: 'p', phase: 'Grand final' })];
	const r = meilleurMajeur(ms, ctx)!;
	assert.equal(r.evenement.nom, 'Masters B');
	assert.equal(r.issue, 'Éliminé');
	assert.equal(meilleurMajeur([m({ evenement: 'p' })], ctx), null);
	const titre = meilleurMajeur([...ms, m({ evenement: 'a', r: 'VV', phase: 'Grand final' })], ctx)!;
	assert.equal(titre.issue, 'Vainqueur');
});
