// Format de toutes les données du site (dossier data/). Un fichier qui ne
// respecte pas ce format arrête la construction : rien de faux n'est publié.
import { z } from 'astro/zod';

export const JEUX_IDS = ['valorant', 'lol', 'rocket-league', 'cod', 'cs2', 'fortnite', 'warzone', 'aoe'] as const;
export const JeuSchema = z.enum(JEUX_IDS);
export type Jeu = z.infer<typeof JeuSchema>;

// Seules sources dont un lien peut apparaître sur le site.
export const SOURCES_AUTORISEES = [
	'pandascore.co',
	'lol.fandom.com',
	'liquipedia.net',
	'gentlemates.com',
	'valorantesports.com',
	'lolesports.com',
	'callofdutyleague.com',
	'fortnite.com',
	'rocketleague.com',
];

export function lienAutorise(url: string): boolean {
	let u: URL;
	try {
		u = new URL(url);
	} catch {
		return false;
	}
	if (u.protocol !== 'https:' || u.username || u.password) return false;
	return SOURCES_AUTORISEES.some((d) => u.hostname === d || u.hostname.endsWith('.' + d));
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date au format AAAA-MM-JJ');
const dateHeure = z.string().datetime({ message: 'date et heure ISO en UTC (ex. 2025-03-10T15:00:00Z)' });
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'identifiant en minuscules, chiffres et tirets');
const texte = z.string().min(1).max(200);

export const SourceSchema = z.object({
	nom: texte,
	url: z.string().refine(lienAutorise, 'lien de source non autorisé (https et domaine connu uniquement)'),
	lu: date,
});
export type Source = z.infer<typeof SourceSchema>;

const stats = z.record(z.string().regex(/^[a-z_]+$/), z.number().finite());

export const ParticipationSchema = z.object({
	joueur: texte,
	perso: texte.optional(),
	role: texte.optional(),
	stats,
});
export type Participation = z.infer<typeof ParticipationSchema>;

const score = z.tuple([z.number().int().min(0), z.number().int().min(0)]);

export const GameSchema = z.object({
	numero: z.number().int().min(1),
	map: texte.optional(),
	gagnant: z.enum(['gm', 'adv']).nullable(),
	duree: z.number().positive().optional(), // en secondes
	score: score.optional(),
	gm: z.array(ParticipationSchema).optional(),
	adv: z.array(ParticipationSchema).optional(),
});
export type Game = z.infer<typeof GameSchema>;

export const ETATS = ['a-venir', 'en-cours', 'termine', 'annule', 'forfait-gm', 'forfait-adv'] as const;

export const MatchSchema = z
	.object({
		id: z.string().regex(/^[a-z]+-[a-z0-9-]+$/, 'identifiant « source-idSource »'),
		jeu: JeuSchema,
		equipe: id,
		date: dateHeure,
		evenement: id,
		phase: texte.optional(),
		adversaire: z.object({ nom: texte, idSource: z.string().max(40).optional() }),
		bestOf: z.number().int().min(1).max(9),
		etat: z.enum(ETATS),
		score: score.optional(),
		games: z.array(GameSchema),
		verification: z.enum(['verifie', 'une-source', 'en-attente']),
		sources: z.array(SourceSchema).min(1),
	})
	.superRefine((m, ctx) => {
		const max = Math.ceil(m.bestOf / 2);
		if (m.etat === 'termine' && !m.score) ctx.addIssue({ code: 'custom', path: ['score'], message: 'match terminé sans score' });
		if (m.score) {
			const [a, b] = m.score;
			if (a > max || b > max) ctx.addIssue({ code: 'custom', path: ['score'], message: `score impossible pour un BO${m.bestOf}` });
			if (m.etat === 'termine' && a === b) ctx.addIssue({ code: 'custom', path: ['score'], message: 'égalité impossible pour un match terminé' });
		}
		const numeros = m.games.map((g) => g.numero);
		if (new Set(numeros).size !== numeros.length) ctx.addIssue({ code: 'custom', path: ['games'], message: 'numéro de game en double' });
	});
export type Match = z.infer<typeof MatchSchema>;

export const EvenementSchema = z.object({
	id,
	jeu: JeuSchema,
	nom: texte,
	debut: date,
	fin: date.optional(),
	niveau: z.enum(['majeur', 'regional', 'qualif', 'autre']),
	tier: z.enum(['s', 'a', 'b', 'c', 'd']).optional(), // niveau du tournoi selon PandaScore (s = le plus haut)
	gains: z
		.object({
			montant: z.number().min(0),
			devise: z.enum(['USD', 'EUR']),
			place: texte.optional(),
			source: SourceSchema,
		})
		.optional(),
});
export type Evenement = z.infer<typeof EvenementSchema>;

const idsSources = z.object({ pandascore: z.number().int().positive().optional(), leaguepedia: texte.optional() });

export const EquipeSchema = z.object({
	id,
	jeu: JeuSchema,
	nom: texte,
	division: texte.optional(),
	debut: date,
	fin: date.optional(),
	ids: idsSources,
});
export type Equipe = z.infer<typeof EquipeSchema>;

export const JoueurSchema = z.object({
	id,
	pseudo: texte,
	nom: texte.optional(),
	pays: z.string().regex(/^[A-Z]{2}$/).optional(),
	equipe: id.optional(), // équipe Gentle Mates actuelle
	role: texte.optional(),
	photo: z.object({ src: z.string().regex(/^\/joueurs\/[a-z0-9-]+\.webp$/), credit: texte }).optional(),
	ids: idsSources,
});
export type Joueur = z.infer<typeof JoueurSchema>;

export const MouvementSchema = z.object({
	joueur: id,
	equipe: id,
	type: z.enum(['arrivee', 'depart']),
	date,
	role: texte.optional(),
	source: SourceSchema,
});
export type Mouvement = z.infer<typeof MouvementSchema>;

export const MajeursSchema = z.partialRecord(JeuSchema, z.array(z.string().min(1).max(80)));
export type Majeurs = z.infer<typeof MajeursSchema>;
