import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const lire = (n: string) => readFileSync(`.github/workflows/${n}`, 'utf8');
const WORKFLOWS = ['robot.yml', 'verif.yml'];

test('chaque action externe est épinglée sur une empreinte complète (40 caractères)', () => {
	for (const w of WORKFLOWS) {
		const uses = [...lire(w).matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
		assert.ok(uses.length > 0, w);
		for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/, `${w} : ${u}`);
	}
});

test('robot : droits limités à écrire le code et ouvrir des tickets, rien d’autre', () => {
	const y = lire('robot.yml');
	assert.match(y, /^permissions: \{\}$/m); // rien par défaut
	const blocs = [...y.matchAll(/^ {4}permissions:\n((?: {6}.+\n)+)/gm)].map((m) => m[1].trim().split('\n').map((l) => l.trim()).sort());
	assert.deepEqual(blocs, [['contents: write', 'issues: write']]);
	assert.match(y, /cron: '\*\/30 \* \* \* \*'/);
	assert.match(y, /^concurrency:/m);
});

test('robot : seuls data/ et les photos des joueurs sont enregistrés, après les tests', () => {
	const y = lire('robot.yml');
	const ajouts = [...y.matchAll(/git add (.+)/g)].map((m) => m[1].trim());
	assert.deepEqual(ajouts, ['data/ public/joueurs/']);
	assert.match(y, /npm run effectifs/); // effectifs et photos tenus à jour
	assert.ok(y.indexOf('npm test') < y.indexOf('git commit'));
	assert.match(y, /PANDASCORE_TOKEN: \$\{\{ secrets\.PANDASCORE_TOKEN \}\}/);
	assert.doesNotMatch(y, /\$\{\{[^}]*(github\.event|inputs)\.[^}]*\}\}/); // aucun texte extérieur injecté dans une commande
});

test('vérification sur chaque envoi : droits en lecture seule', () => {
	const y = lire('verif.yml');
	assert.match(y, /^permissions:\n {2}contents: read$/m);
	assert.match(y, /npm test/);
	assert.ok(existsSync('.github/dependabot.yml'));
});

test('aucun doublon iCloud (« fichier 2.ext ») dans le dépôt', async () => {
	const { execFileSync } = await import('node:child_process');
	const suivis = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');
	assert.deepEqual(suivis.filter((f) => /(^|\/)[^/]* \d+(\.[^/.]+)?$/.test(f)), []);
});
