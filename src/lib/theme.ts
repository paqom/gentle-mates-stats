// Couleurs du site (source unique). Inspirées de l'appli Gentle Mates :
// noir profond, halos magenta, verre dépoli, une couleur par jeu.
// Toutes passent le contraste AA sur le fond (tests/theme.test.ts).
export const THEME = {
	fond: '#0a0a0d',
	verreOpaque: '#1c1b22', // teinte moyenne d'une carte en verre sur le fond (pour les tests de contraste)
	texte: '#ffffff',
	texte2: '#c4c5d0',
	trait: '#ffffff1f',
	accent: '#ff3d9a', // magenta Gentle Mates
	surAccent: '#0a0a0d',
	victoire: '#34d39b',
	defaite: '#ff6268',
	majeur: '#ffcf4a', // or : événements majeurs
	alerteOrange: '#ffa64d',
	serieA: '#ff3d9a',
	serieB: '#5fb8ff',
	majeurVoile: '#ffcf4a',
	majeurTexte: '#ffcf4a',
} as const;

// Une couleur par équipe (reprend l'esprit des couleurs de jeu de l'appli officielle).
export const COULEUR_EQUIPE: Record<string, string> = {
	'gm-val': '#ff5a74',
	'gm-val-gc': '#ff8ccf',
	'gm-rl': '#5fb8ff',
	'gm-cod': '#b893ff',
	'gm-cod-la': '#9fa3ff',
	'gm-cod-ewc': '#d0a8ff',
	'gm-lol': '#3ed6c8',
};
export const couleurEquipe = (id: string): string => COULEUR_EQUIPE[id] ?? THEME.accent;

const nomVar = (k: string) => '--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase());

export function cssVariables(): string {
	const lignes = [...Object.entries(THEME).map(([k, v]) => `\t${nomVar(k)}: ${v};`), ...Object.entries(COULEUR_EQUIPE).map(([k, v]) => `\t--eq-${k}: ${v};`)];
	return `:root {\n\tcolor-scheme: dark;\n${lignes.join('\n')}\n}\n`;
}
