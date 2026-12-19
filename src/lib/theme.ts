// Couleurs du site (source unique). Inspirées de gentlemates.com (relevé du
// 19/12/2026 : noir, blanc cassé, ardoise, accent rose-violet), les couleurs
// de données sont validées pour le daltonisme (skill dataviz).
export type Theme = {
	fond: string; // fond neumorphique (les surfaces ont la même couleur, le relief vient des ombres)
	ombreClaire: string;
	ombreSombre: string;
	texte: string;
	texte2: string;
	trait: string; // grilles, séparateurs (discrets)
	accent: string; // boutons actifs
	surTexteAccent: string;
	victoire: string;
	defaite: string;
	serieA: string;
	serieB: string;
	majeurVoile: string; // bande « majeur » sur les graphiques
	majeurTexte: string;
};

export const THEMES: Record<'clair' | 'sombre', Theme> = {
	clair: {
		fond: '#e8ebea',
		ombreClaire: '#ffffff',
		ombreSombre: '#c3c8c7',
		texte: '#0b0b0c',
		texte2: '#4f5562',
		trait: '#c9ced3',
		accent: '#0b0b0c',
		surTexteAccent: '#f1f3f2',
		victoire: '#00876f',
		defaite: '#cf3a3f',
		serieA: '#a23db5',
		serieB: '#c4620f',
		majeurVoile: '#ec81f2',
		majeurTexte: '#8a2c9c',
	},
	sombre: {
		fond: '#1a1c20',
		ombreClaire: '#262930',
		ombreSombre: '#0e0f12',
		texte: '#f1f3f2',
		texte2: '#a9afba',
		trait: '#34383f',
		accent: '#f1f3f2',
		surTexteAccent: '#0b0b0c',
		victoire: '#1aa78a',
		defaite: '#e5585d',
		serieA: '#b763cc',
		serieB: '#e07a2e',
		majeurVoile: '#ec81f2',
		majeurTexte: '#efb8fa',
	},
};

const nomVar = (k: string) => '--' + k.replace(/[A-Z0-9]/g, (c) => '-' + c.toLowerCase());
const bloc = (t: Theme) =>
	Object.entries(t)
		.map(([k, v]) => `\t${nomVar(k)}: ${v};`)
		.join('\n');

export function cssVariables(): string {
	return [
		`:root {\n\tcolor-scheme: light;\n${bloc(THEMES.clair)}\n}`,
		`@media (prefers-color-scheme: dark) {\n\t:root:where(:not([data-theme='clair'])) {\n\tcolor-scheme: dark;\n${bloc(THEMES.sombre)}\n\t}\n}`,
		`:root[data-theme='sombre'] {\n\tcolor-scheme: dark;\n${bloc(THEMES.sombre)}\n}`,
		'',
	].join('\n');
}
