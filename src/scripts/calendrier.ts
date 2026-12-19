// Calendrier : n'affiche que la semaine / le mois d'aujourd'hui, flèches pour naviguer,
// filtre par équipe. Aucun HTML injecté : seulement des attributs hidden et des classes.
const aujourdhui = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });

for (const j of document.querySelectorAll<HTMLElement>(`[data-jour="${aujourdhui}"]`)) j.classList.add('aujourdhui');

function navigation(racine: HTMLElement, selecteur: string, cle: string, actuel: (v: string) => boolean, bouton: string) {
	const blocs = [...racine.querySelectorAll<HTMLElement>(selecteur)];
	if (!blocs.length) return;
	let i = blocs.findIndex((b) => actuel(b.dataset[cle]!));
	if (i < 0) i = blocs.length - 1;
	const montrer = () => blocs.forEach((b, k) => (b.hidden = k !== i));
	montrer();
	racine.addEventListener('click', (e) => {
		const b = (e.target as HTMLElement).closest<HTMLElement>(`[${bouton}]`);
		if (!b) return;
		i = Math.min(blocs.length - 1, Math.max(0, i + Number(b.getAttribute(bouton))));
		montrer();
	});
}

for (const r of document.querySelectorAll<HTMLElement>('[data-semaines]')) {
	navigation(r, '[data-lundi]', 'lundi', (lundi) => lundi <= aujourdhui && aujourdhui <= new Date(new Date(lundi + 'T12:00:00Z').getTime() + 6 * 864e5).toISOString().slice(0, 10), 'data-sem');
}
for (const r of document.querySelectorAll<HTMLElement>('[data-mois-liste]')) {
	navigation(r, '[data-mois]', 'mois', (mois) => mois === aujourdhui.slice(0, 7), 'data-mois-nav');
}

// Filtre par équipe
for (const zone of document.querySelectorAll<HTMLElement>('[data-filtrable]')) {
	const boutons = [...zone.querySelectorAll<HTMLButtonElement>('[data-filtre]')];
	for (const b of boutons) {
		b.addEventListener('click', () => {
			const f = b.dataset.filtre!;
			for (const x of boutons) x.setAttribute('aria-pressed', String(x === b));
			for (const el of zone.querySelectorAll<HTMLElement>('[data-equipe]')) el.hidden = f !== 'tous' && el.dataset.equipe !== f;
			for (const jour of zone.querySelectorAll<HTMLElement>('[data-groupe-jour]')) jour.hidden = !jour.querySelector('[data-equipe]:not([hidden])');
		});
	}
}
