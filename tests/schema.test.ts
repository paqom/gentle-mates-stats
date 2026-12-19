import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MatchSchema } from '../src/lib/schema.ts';
import { chargerDonnees } from '../src/lib/donnees.ts';

const EXEMPLE = 'tests/fixtures/donnees-exemple';
const source = { nom: 'PandaScore', url: 'https://pandascore.co/', lu: '2026-12-19' };
const base = {
	id: 'ps-1',
	jeu: 'valorant',
	equipe: 'gm-val',
	date: '2025-03-10T15:00:00Z',
	evenement: 'e',
	adversaire: { nom: 'Adv' },
	bestOf: 3,
	etat: 'termine',
	score: [2, 1],
	games: [],
	verification: 'une-source',
	sources: [source],
};

test('un match valide passe', () => {
	assert.equal(MatchSchema.safeParse(base).success, true);
});

test('score impossible pour un BO1', () => {
	const r = MatchSchema.safeParse({ ...base, bestOf: 1, score: [2, 1] });
	assert.equal(r.success, false);
	assert.match(JSON.stringify(r.error?.issues), /score impossible pour un BO1/);
});

test('match terminé sans score refusé', () => {
	const { score, ...sansScore } = base;
	assert.equal(MatchSchema.safeParse(sansScore).success, false);
});

test('égalité refusée pour un match terminé', () => {
	assert.equal(MatchSchema.safeParse({ ...base, score: [1, 1] }).success, false);
});

for (const url of ['http://pandascore.co/', 'javascript:alert(1)', 'https://exemple-pirate.com/', 'https://pandascore.co.pirate.com/']) {
	test(`lien de source refusé : ${url}`, () => {
		assert.equal(MatchSchema.safeParse({ ...base, sources: [{ ...source, url }] }).success, false);
	});
}

test('sous-domaine autorisé accepté', () => {
	assert.equal(MatchSchema.safeParse({ ...base, sources: [{ ...source, url: 'https://api.pandascore.co/x' }] }).success, true);
});

test('un nom contenant du HTML reste du texte accepté', () => {
	assert.equal(MatchSchema.safeParse({ ...base, adversaire: { nom: '<script>alert(1)</script>' } }).success, true);
});

test('chargerDonnees renvoie les matchs triés par date', () => {
	const d = chargerDonnees(EXEMPLE);
	const dates = d.matchs.map((m) => m.date);
	assert.deepEqual(dates, [...dates].sort());
	assert.equal(d.matchs.length, 5);
	assert.equal(d.equipes.length, 2);
	assert.deepEqual(d.majeurs.valorant, ['Masters', 'Champions']);
});

function copieExemple(): string {
	const dossier = mkdtempSync(join(tmpdir(), 'gm-'));
	cpSync(EXEMPLE, dossier, { recursive: true });
	return dossier;
}

test('équipe inconnue refusée avec le nom du fichier', () => {
	const d = copieExemple();
	const f = join(d, 'matchs/lol/2025.json');
	const ms = JSON.parse(readFileSync(f, 'utf8'));
	ms[0].equipe = 'inconnue';
	writeFileSync(f, JSON.stringify(ms));
	assert.throws(() => chargerDonnees(d), /matchs\/lol\/2025\.json.*inconnue/s);
});

test('match rangé dans le mauvais fichier d’année refusé', () => {
	const d = copieExemple();
	const f = join(d, 'matchs/lol/2025.json');
	const ms = JSON.parse(readFileSync(f, 'utf8'));
	ms[0].date = '2024-05-01T10:00:00Z';
	writeFileSync(f, JSON.stringify(ms));
	assert.throws(() => chargerDonnees(d), /2025\.json.*année/s);
});

test('identifiant de match en double refusé', () => {
	const d = copieExemple();
	const f = join(d, 'matchs/lol/2026.json');
	const ms = JSON.parse(readFileSync(f, 'utf8'));
	ms[0].id = 'ps-10';
	writeFileSync(f, JSON.stringify(ms));
	assert.throws(() => chargerDonnees(d), /ps-10.*double/s);
});
