// Noms de phase des tournois (fournis en anglais par les sources) traduits en français clair.
const TOUR: [RegExp, string][] = [
	[/^grand final/i, 'Grande finale'],
	[/^finals?$/i, 'Finale'],
	[/semi-?final/i, 'Demi-finale'],
	[/quarter-?final/i, 'Quart de finale'],
	[/round of 16|eighth-?final/i, 'Huitième de finale'],
	[/^final\b|bracket final/i, 'Finale'],
	[/decider/i, 'Match décisif'],
	[/elimination match/i, "Match d'élimination"],
	[/winners? match/i, 'Match des vainqueurs'],
	[/opening match/i, "Match d'ouverture"],
	[/last chance/i, 'Dernière chance'],
	[/tie-?break/i, 'Départage'],
];

export function phaseFr(phase: string | undefined): string | undefined {
	if (!phase) return phase;
	const tableau = /upper bracket/i.test(phase) ? 'haut' : /lower bracket/i.test(phase) ? 'bas' : null;
	const tour = phase.match(/round (\d+)/i);
	const nom = TOUR.find(([re]) => re.test(phase))?.[1];
	if (nom) {
		if (!tableau || nom === 'Grande finale') return nom;
		return `${nom} du tableau ${tableau}`;
	}
	if (tour) return tableau ? `Tableau ${tableau}, tour ${tour[1]}` : `Tour ${tour[1]}`;
	return phase;
}
