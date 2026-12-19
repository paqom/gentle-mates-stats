// Fiche de chaque jeu : nom affiché, nom des personnages, présence de maps,
// et stats individuelles suivies (dans l'ordre d'affichage).
import type { Jeu } from './schema.ts';

export type StatDef = { cle: string; label: string; plusHautMieux: boolean; decimales: number };
export type FicheJeu = {
	nom: string;
	court: string;
	persoLabel?: 'Agent' | 'Champion' | 'Opérateur' | 'Civilisation';
	aDesMaps: boolean;
	battleRoyale: boolean;
	stats: StatDef[];
};

const s = (cle: string, label: string, decimales = 0, plusHautMieux = true): StatDef => ({ cle, label, plusHautMieux, decimales });

export const JEUX: Record<Jeu, FicheJeu> = {
	valorant: {
		nom: 'VALORANT',
		court: 'VAL',
		persoLabel: 'Agent',
		aDesMaps: true,
		battleRoyale: false,
		stats: [s('acs', 'ACS'), s('kd', 'K/D', 2), s('adr', 'ADR'), s('kast', 'KAST %'), s('hs', 'HS %')],
	},
	lol: {
		nom: 'League of Legends',
		court: 'LoL',
		persoLabel: 'Champion',
		aDesMaps: false,
		battleRoyale: false,
		stats: [
			s('kda', 'KDA', 2),
			s('kills', 'Kills', 1),
			s('morts', 'Morts', 1, false),
			s('assists', 'Assists', 1),
			s('cs_min', 'CS/min', 1),
			s('degats_min', 'Dégâts/min'),
			s('or_min', 'Or/min'),
		],
	},
	'rocket-league': {
		nom: 'Rocket League',
		court: 'RL',
		aDesMaps: false,
		battleRoyale: false,
		stats: [s('buts', 'Buts', 2), s('passes', 'Passes', 2), s('arrets', 'Arrêts', 2), s('tirs', 'Tirs', 2), s('score', 'Score')],
	},
	cod: {
		nom: 'Call of Duty',
		court: 'CoD',
		persoLabel: 'Opérateur',
		aDesMaps: true,
		battleRoyale: false,
		stats: [s('kd', 'K/D', 2), s('kills', 'Kills', 1), s('morts', 'Morts', 1, false), s('degats', 'Dégâts')],
	},
	cs2: {
		nom: 'Counter-Strike 2',
		court: 'CS2',
		aDesMaps: true,
		battleRoyale: false,
		stats: [s('rating', 'Rating', 2), s('adr', 'ADR'), s('kd', 'K/D', 2)],
	},
	fortnite: { nom: 'Fortnite', court: 'FN', aDesMaps: false, battleRoyale: true, stats: [] },
	warzone: { nom: 'Call of Duty Warzone', court: 'WZ', aDesMaps: false, battleRoyale: true, stats: [] },
	aoe: { nom: 'Age of Empires', court: 'AoE', persoLabel: 'Civilisation', aDesMaps: true, battleRoyale: false, stats: [] },
};
