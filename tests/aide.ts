// Petits outils partagés par les tests (lecture du site construit).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export function fichiers(dossier: string, extension: string): string[] {
	const out: string[] = [];
	for (const nom of readdirSync(dossier)) {
		const chemin = join(dossier, nom);
		if (statSync(chemin).isDirectory()) out.push(...fichiers(chemin, extension));
		else if (chemin.endsWith(extension)) out.push(chemin);
	}
	return out;
}

export const lire = (chemin: string) => readFileSync(chemin, 'utf8');
