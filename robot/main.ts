// Point de départ du robot : npm run robot (ajouter -- --forcer pour ignorer la fenêtre horaire).
// Jeton PandaScore : variable PANDASCORE_TOKEN (GitHub), sinon ~/.config/gentle-mates-stats/pandascore (ce Mac).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { executer } from './robot.ts';
import { lireResultatsPandaScore } from './sources/pandascore.ts';

function jeton(): string {
	const env = process.env.PANDASCORE_TOKEN?.trim();
	if (env) return env;
	const fichier = join(homedir(), '.config/gentle-mates-stats/pandascore');
	if (existsSync(fichier)) return readFileSync(fichier, 'utf8').trim();
	throw new Error('jeton PandaScore introuvable (PANDASCORE_TOKEN ou ~/.config/gentle-mates-stats/pandascore)');
}

// --depuis AAAA-MM-JJ : reprise de l'historique.
function depuis(): string | undefined {
	const i = process.argv.indexOf('--depuis');
	if (i < 0) return undefined;
	const d = process.argv[i + 1];
	if (!/^\d{4}-\d{2}-\d{2}$/.test(d ?? '')) throw new Error('--depuis attend une date AAAA-MM-JJ');
	return d;
}

try {
	const cle = jeton();
	const { ecrits, journal } = await executer({
		forcer: process.argv.includes('--forcer'),
		depuis: depuis(),
		resultats: (equipe, depuis) => lireResultatsPandaScore(equipe, depuis, cle),
	});
	console.log(ecrits.length ? `Fichiers mis à jour : ${ecrits.join(', ')}` : 'Rien de nouveau.');
	// Le journal sert à ouvrir un ticket sur GitHub quand quelque chose doit être regardé à la main.
	writeFileSync('robot-journal.txt', journal.map((l) => `- ${l}`).join('\n') + (journal.length ? '\n' : ''));
	if (journal.length) console.log(`À regarder :\n${journal.map((l) => `- ${l}`).join('\n')}`);
} catch (e) {
	const message = (e as Error).message;
	writeFileSync('robot-journal.txt', `- Le robot s'est arrêté : ${message}\n`);
	console.error(`Le robot s'est arrêté : ${message}`);
	process.exitCode = 1;
}
