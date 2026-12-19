// Applique le thème choisi avant l'affichage (évite un flash de couleur).
try {
	var t = localStorage.getItem('theme');
	if (t === 'clair' || t === 'sombre') document.documentElement.dataset.theme = t;
} catch (e) {}
