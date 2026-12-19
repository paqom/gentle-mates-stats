// Graphique de saison : survoler ou toucher un point affiche le match sous le graphique,
// avec un bouton vers sa fiche. Sur écran tactile, un 1er toucher montre, un 2e ouvre.
// Le contenu est cloné depuis la page (aucun HTML injecté).
for (const fig of document.querySelectorAll<HTMLElement>('[data-courbe]')) {
	const info = fig.querySelector<HTMLElement>('[data-info]')!;
	let choisi: string | null = null;
	const montrer = (id: string) => {
		const fiche = fig.querySelector<HTMLElement>(`[data-fiche="${CSS.escape(id)}"]`);
		if (!fiche) return;
		choisi = id;
		info.replaceChildren(fiche.cloneNode(true));
		for (const a of fig.querySelectorAll('[data-point]')) a.classList.toggle('choisi', a.getAttribute('data-point') === id);
	};
	for (const a of fig.querySelectorAll<SVGAElement>('[data-point]')) {
		const id = a.getAttribute('data-point')!;
		a.addEventListener('pointerenter', (e) => {
			if (e.pointerType === 'mouse') montrer(id);
		});
		a.addEventListener('focus', () => montrer(id));
		a.addEventListener('click', (e) => {
			if (choisi !== id) {
				e.preventDefault();
				montrer(id);
			}
		});
	}
}
