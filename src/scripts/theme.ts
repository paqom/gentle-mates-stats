// Bouton « Thème » : automatique → clair → sombre → automatique.
const ordre = ['auto', 'clair', 'sombre'] as const;
type Choix = (typeof ordre)[number];
const libelle: Record<Choix, string> = { auto: 'Thème : auto', clair: 'Thème : clair', sombre: 'Thème : sombre' };

function lire(): Choix {
	try {
		const t = localStorage.getItem('theme');
		return t === 'clair' || t === 'sombre' ? t : 'auto';
	} catch {
		return 'auto';
	}
}

function appliquer(c: Choix) {
	if (c === 'auto') delete document.documentElement.dataset.theme;
	else document.documentElement.dataset.theme = c;
	try {
		if (c === 'auto') localStorage.removeItem('theme');
		else localStorage.setItem('theme', c);
	} catch {}
	for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bouton-theme]')) b.textContent = libelle[c];
}

appliquer(lire());
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bouton-theme]')) {
	b.addEventListener('click', () => appliquer(ordre[(ordre.indexOf(lire()) + 1) % ordre.length]));
}
