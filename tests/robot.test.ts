import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { executer, type Collecte } from '../robot/robot.ts';
import { chargerDonnees } from '../src/lib/donnees.ts';
import type { Match } from '../src/lib/schema.ts';

const copie = () => {
	const d = mkdtempSync(join(tmpdir(), 'gm-robot-'));
	cpSync('tests/fixtures/donnees-exemple', d, { recursive: true });
	return d;
};
const ps = { nom: 'PandaScore', url: 'https://pandascore.co/', lu: '2026-12-19' };
const nouveau: Match = {
	id: 'ps-20',
	jeu: 'valorant',
	equipe: 'gm-val',
	date: '2025-06-03T15:00:00Z',
	evenement: 'val-masters-2025',
	adversaire: { nom: 'Équipe Neuve', idSource: '12' },
	bestOf: 3,
	etat: 'termine',
	score: [2, 0],
	games: [],
	verification: 'une-source',
	sources: [ps],
};
const NUIT = new Date('2026-12-19T03:05:00Z');

test('écrit le nouveau match, trié par date, et les données restent valides', async () => {
	const d = copie();
	try {
		const r = await executer({ dossier: d, maintenant: NUIT, resultats: async (e): Promise<Collecte> => ({ matchs: e.id === 'gm-val' ? [nouveau] : [], evenements: [] }) });
		assert.deepEqual(r.ecrits, ['matchs/valorant/2025.json']);
		const brut = readFileSync(join(d, 'matchs/valorant/2025.json'), 'utf8');
		assert.ok(brut.endsWith(']\n'));
		assert.match(brut, /^\[\n  \{/);
		const liste = JSON.parse(brut) as Match[];
		const dates = liste.map((m) => m.date);
		assert.deepEqual(dates, [...dates].sort());
		assert.ok(chargerDonnees(d).matchs.some((m) => m.id === 'ps-20'));
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('nouvel événement ajouté, événement existant jamais réécrit', async () => {
	const d = copie();
	try {
		const evt = { id: 'val-champions-2025', jeu: 'valorant' as const, nom: 'Champions 2025', debut: '2025-08-01', niveau: 'autre' as const };
		const modifie = { id: 'val-masters-2025', jeu: 'valorant' as const, nom: 'Nom changé', debut: '2025-06-01', niveau: 'autre' as const, tier: 's' as const };
		const m: Match = { ...nouveau, id: 'ps-23', date: '2025-08-02T15:00:00Z', evenement: 'val-champions-2025' };
		const m2: Match = { ...nouveau, id: 'ps-24' };
		await executer({ dossier: d, maintenant: NUIT, resultats: async (e) => (e.id === 'gm-val' ? { matchs: [m, nouveau, m2], evenements: [evt, modifie] } : { matchs: [], evenements: [] }) });
		const evts = chargerDonnees(d).evenements;
		assert.ok(evts.some((e) => e.id === 'val-champions-2025'));
		assert.equal(evts.find((e) => e.id === 'val-masters-2025')!.nom, 'Masters Test 2025');
		assert.equal(evts.find((e) => e.id === 'val-masters-2025')!.tier, 's'); // une info manquante est complétée
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('hors fenêtre : aucune source lue', async () => {
	const d = copie();
	try {
		let appels = 0;
		const r = await executer({ dossier: d, maintenant: new Date('2026-12-19T10:00:00Z'), resultats: async () => (appels++, { matchs: [], evenements: [] }) });
		assert.equal(appels, 0);
		assert.deepEqual(r.ecrits, []);
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('données invalides après écriture : fichiers remis en l’état, erreur', async () => {
	const d = copie();
	try {
		const avant = readFileSync(join(d, 'matchs/valorant/2025.json'), 'utf8');
		const casse = { ...nouveau, evenement: 'inconnu' };
		await assert.rejects(executer({ dossier: d, maintenant: NUIT, resultats: async (e) => ({ matchs: e.id === 'gm-val' ? [casse] : [], evenements: [] }) }), /inconnu/);
		assert.equal(readFileSync(join(d, 'matchs/valorant/2025.json'), 'utf8'), avant);
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('LoL : version Leaguepedia demandée et fusionnée ; limite atteinte = 1 source, pas d’échec', async () => {
	const d = copie();
	try {
		const lol: Match = { ...nouveau, id: 'ps-30', jeu: 'lol', equipe: 'gm-lol', evenement: chargerDonnees(d).evenements.find((e) => e.jeu === 'lol')!.id, date: '2025-07-01T15:00:00Z' };
		const r = await executer({
			dossier: d,
			maintenant: NUIT,
			resultats: async (e) => ({ matchs: e.id === 'gm-lol' ? [lol] : [], evenements: [] }),
			details: async () => {
				throw Object.assign(new Error('limite'), { name: 'LimiteAtteinte' });
			},
		});
		const m = chargerDonnees(d).matchs.find((x) => x.id === 'ps-30')!;
		assert.equal(m.verification, 'une-source');
		assert.match(r.journal.join('\n'), /limite/i);
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('matchs hors de la période de l’équipe ignorés (avant rachat, après départ)', async () => {
	const d = copie();
	try {
		const avant: Match = { ...nouveau, id: 'ps-21', date: '2023-12-01T15:00:00Z' }; // gm-val commence le 2024-01-01
		await executer({ dossier: d, maintenant: NUIT, resultats: async (e) => ({ matchs: e.id === 'gm-val' ? [avant, nouveau] : [], evenements: [] }) });
		const ids = chargerDonnees(d).matchs.map((m) => m.id);
		assert.ok(ids.includes('ps-20'));
		assert.ok(!ids.includes('ps-21'));
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('reprise de l’historique : --depuis transmis, équipes terminées incluses', async () => {
	const d = copie();
	try {
		const vus: [string, string][] = [];
		const equipes = JSON.parse(readFileSync(join(d, 'equipes.json'), 'utf8'));
		equipes[1].fin = '2025-12-31';
		writeFileSync(join(d, 'equipes.json'), JSON.stringify(equipes));
		await executer({ dossier: d, maintenant: new Date('2026-12-19T10:00:00Z'), forcer: true, depuis: '2023-04-01', resultats: async (e, depuis) => (vus.push([e.id, depuis]), { matchs: [], evenements: [] }) });
		assert.deepEqual(vus, [['gm-val', '2023-04-01'], ['gm-lol', '2023-04-01']]);
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('un événement n’est ajouté que si un match gardé y renvoie', async () => {
	const d = copie();
	try {
		const evt = { id: 'val-vieux', jeu: 'valorant' as const, nom: 'Tournoi d’avant', debut: '2023-11-01', niveau: 'autre' as const };
		const avant: Match = { ...nouveau, id: 'ps-22', date: '2023-11-02T15:00:00Z', evenement: 'val-vieux' }; // avant le début de gm-val
		await executer({ dossier: d, maintenant: NUIT, resultats: async (e) => ({ matchs: e.id === 'gm-val' ? [avant] : [], evenements: e.id === 'gm-val' ? [evt] : [] }) });
		assert.ok(!chargerDonnees(d).evenements.some((e) => e.id === 'val-vieux'));
	} finally {
		rmSync(d, { recursive: true });
	}
});

test('nouveau joueur Gentle Mates dans une feuille de match : fiche ajoutée à joueurs.json', async () => {
	const d = copie();
	try {
		const avecJoueur: Match = { ...nouveau, games: [{ numero: 1, gagnant: 'gm', gm: [{ joueur: 'Nouvelle Recrue', stats: {} }] }, { numero: 2, gagnant: 'gm' }] };
		await executer({ dossier: d, maintenant: NUIT, resultats: async (e) => ({ matchs: e.id === 'gm-val' ? [avecJoueur] : [], evenements: [] }) });
		const donnees = chargerDonnees(d);
		assert.ok(donnees.joueurs.some((j) => j.id === 'nouvelle-recrue' && j.pseudo === 'Nouvelle Recrue'));
		assert.equal(donnees.matchs.find((m) => m.id === 'ps-20')!.games[0].gm![0].joueur, 'nouvelle-recrue');
	} finally {
		rmSync(d, { recursive: true });
	}
});
