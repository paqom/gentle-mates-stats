// Lecture et contrôle de toutes les données (dossier data/ par défaut).
// En cas de problème, l'erreur dit en français quel fichier et pourquoi.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'astro/zod';
import {
	EquipeSchema,
	EvenementSchema,
	JoueurSchema,
	MajeursSchema,
	MatchSchema,
	MouvementSchema,
	type Equipe,
	type Evenement,
	type Joueur,
	type Majeurs,
	type Match,
	type Mouvement,
} from './schema.ts';

export type Donnees = {
	equipes: Equipe[];
	joueurs: Joueur[];
	mouvements: Mouvement[];
	evenements: Evenement[];
	matchs: Match[];
	majeurs: Majeurs;
};

class ErreurDonnees extends Error {}

function lireJson(dossier: string, relatif: string): unknown {
	const chemin = join(dossier, relatif);
	try {
		return JSON.parse(readFileSync(chemin, 'utf8'));
	} catch (e) {
		throw new ErreurDonnees(`${relatif} : JSON illisible (${(e as Error).message})`);
	}
}

function valider<T>(schema: z.ZodType<T>, valeur: unknown, relatif: string): T {
	const r = schema.safeParse(valeur);
	if (!r.success) {
		const details = r.error.issues.map((i) => `  - ${i.path.join('.') || '(racine)'} : ${i.message}`).join('\n');
		throw new ErreurDonnees(`${relatif} : données invalides\n${details}`);
	}
	return r.data;
}

const tableau = <T>(schema: z.ZodType<T>) => schema.array();

function lister(dossier: string, relatif: string): string[] {
	const chemin = join(dossier, relatif);
	return existsSync(chemin) ? readdirSync(chemin).filter((f) => !f.startsWith('.')).sort() : [];
}

export function chargerDonnees(dossier = 'data'): Donnees {
	const equipes = valider(tableau(EquipeSchema), lireJson(dossier, 'equipes.json'), 'equipes.json');
	const joueurs = valider(tableau(JoueurSchema), lireJson(dossier, 'joueurs.json'), 'joueurs.json');
	const mouvements = valider(tableau(MouvementSchema), lireJson(dossier, 'effectifs.json'), 'effectifs.json');
	const majeurs = valider(MajeursSchema, lireJson(dossier, 'majeurs.json'), 'majeurs.json');

	const evenements: Evenement[] = [];
	for (const f of lister(dossier, 'evenements').filter((f) => f.endsWith('.json'))) {
		evenements.push(...valider(tableau(EvenementSchema), lireJson(dossier, `evenements/${f}`), `evenements/${f}`));
	}

	const idsEquipes = new Set(equipes.map((e) => e.id));
	const idsEvenements = new Set(evenements.map((e) => e.id));
	const idsJoueurs = new Set(joueurs.map((j) => j.id));
	const vus = new Map<string, string>();
	const matchs: Match[] = [];

	for (const jeu of lister(dossier, 'matchs')) {
		for (const f of lister(dossier, `matchs/${jeu}`).filter((f) => /^\d{4}\.json$/.test(f))) {
			const relatif = `matchs/${jeu}/${f}`;
			const annee = Number(f.slice(0, 4));
			for (const m of valider(tableau(MatchSchema), lireJson(dossier, relatif), relatif)) {
				const ou = `${relatif} (match ${m.id})`;
				if (m.jeu !== jeu) throw new ErreurDonnees(`${ou} : jeu « ${m.jeu} » rangé dans le dossier « ${jeu} »`);
				if (new Date(m.date).getUTCFullYear() !== annee) throw new ErreurDonnees(`${ou} : l'année de la date ne correspond pas au fichier`);
				if (!idsEquipes.has(m.equipe)) throw new ErreurDonnees(`${ou} : équipe inconnue « ${m.equipe} »`);
				if (!idsEvenements.has(m.evenement)) throw new ErreurDonnees(`${ou} : événement inconnu « ${m.evenement} »`);
				if (vus.has(m.id)) throw new ErreurDonnees(`${ou} : identifiant ${m.id} en double (déjà dans ${vus.get(m.id)})`);
				vus.set(m.id, relatif);
				matchs.push(m);
			}
		}
	}

	for (const mv of mouvements) {
		if (!idsJoueurs.has(mv.joueur)) throw new ErreurDonnees(`effectifs.json : joueur inconnu « ${mv.joueur} »`);
		if (!idsEquipes.has(mv.equipe)) throw new ErreurDonnees(`effectifs.json : équipe inconnue « ${mv.equipe} »`);
	}

	matchs.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
	return { equipes, joueurs, mouvements, evenements, matchs, majeurs };
}
