// Comparateur : charge /donnees/joueurs-<jeu>.json (même site) et dessine
// le radar et le tableau. Uniquement createElement / textContent : aucun HTML injecté.
import { JEUX } from '../lib/jeux.ts';
import { JEUX_IDS, type Jeu } from '../lib/schema.ts';
import { construireComparaison, type JoueurStats } from './comparaison.ts';

const racine = document.querySelector<HTMLElement>('[data-comparateur]');
const cache = new Map<Jeu, JoueurStats[]>();
async function charger(jeu: Jeu): Promise<JoueurStats[]> {
	if (!cache.has(jeu)) {
		const r = await fetch(`/donnees/joueurs-${jeu}.json`, { credentials: 'omit' });
		if (!r.ok) throw new Error(String(r.status));
		const d = (await r.json()) as { joueurs?: JoueurStats[] };
		cache.set(jeu, Array.isArray(d.joueurs) ? d.joueurs : []);
	}
	return cache.get(jeu)!;
}

const fmt = (v: number | null, d: number) => (v === null ? '—' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));

if (racine) {
	const sJeu = racine.querySelector<HTMLSelectElement>('[data-choix="jeu"]')!;
	const sA = racine.querySelector<HTMLSelectElement>('[data-choix="a"]')!;
	const sB = racine.querySelector<HTMLSelectElement>('[data-choix="b"]')!;
	const etat = racine.querySelector<HTMLElement>('[data-etat]')!;
	const liste = racine.querySelector<HTMLUListElement>('[data-stats]')!;
	const manquants = racine.querySelector<HTMLElement>('[data-manquants]')!;
	const params = new URLSearchParams(location.search);
	const jeuUrl = params.get('jeu');
	if (jeuUrl && (JEUX_IDS as readonly string[]).includes(jeuUrl) && [...sJeu.options].some((o) => o.value === jeuUrl)) sJeu.value = jeuUrl;

	const remplir = (s: HTMLSelectElement, joueurs: JoueurStats[], voulu: string | null, defaut: number) => {
		s.replaceChildren(...joueurs.map((j) => new Option(j.pseudo, j.id)));
		s.value = voulu && joueurs.some((j) => j.id === voulu) ? voulu : (joueurs[Math.min(defaut, joueurs.length - 1)]?.id ?? '');
	};

	const dessiner = (joueurs: JoueurStats[], jeu: Jeu) => {
		const a = joueurs.find((j) => j.id === sA.value);
		const b = joueurs.find((j) => j.id === sB.value);
		liste.replaceChildren();
		if (!a || !b) return;
		history.replaceState(null, '', `?jeu=${jeu}&a=${encodeURIComponent(a.id)}&b=${encodeURIComponent(b.id)}`);
		for (const [cle, j] of [['a', a], ['b', b]] as const) {
			const cadre = racine.querySelector<HTMLElement>(`[data-portrait="${cle}"]`)!;
			if (j.photo && /^\/joueurs\/[a-z0-9-]+\.webp$/.test(j.photo)) {
				const img = document.createElement('img');
				img.src = j.photo;
				img.alt = '';
				cadre.replaceChildren(img);
			} else cadre.textContent = j.pseudo.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase();
			const games = j.saisons.reduce((n, s) => n + s.games, 0);
			racine.querySelector(`[data-games="${cle}"]`)!.textContent = `${games} games chez Gentle Mates`;
		}
		const c = construireComparaison(a, b, jeu);
		const nouveau = (tag: string, classe: string, texte?: string) => {
			const e = document.createElement(tag);
			e.className = classe;
			if (texte !== undefined) e.textContent = texte;
			return e;
		};
		for (const ligne of c.tableau) {
			const def = JEUX[jeu].stats.find((s) => s.label === ligne.label)!;
			const max = Math.max(Math.abs(ligne.a ?? 0), Math.abs(ligne.b ?? 0)) || 1;
			const li = document.createElement('li');
			li.append(nouveau('span', 's-label', def.plusHautMieux ? ligne.label : `${ligne.label} (moins = mieux)`));
			for (const cle of ['a', 'b'] as const) {
				const v = ligne[cle];
				const val = nouveau('span', `s-v${cle}${ligne.meilleur === cle ? ' s-gagne' : ''}`, fmt(v, def.decimales));
				const barre = nouveau('span', `s-b${cle}`);
				const rempli = document.createElement('span');
				rempli.className = `l${Math.round(((Math.abs(v ?? 0)) / max) * 20) * 5}`;
				barre.append(rempli);
				li.append(val, barre);
			}
			liste.append(li);
		}
		manquants.textContent = c.manquants.length ? `Pas encore de données pour : ${c.manquants.join(', ')}.` : '';
		etat.textContent = 'Moyennes par game sur toute leur période chez Gentle Mates. En grand : le meilleur des deux.';
	};

	const changerJeu = async (initial: boolean) => {
		const jeu = sJeu.value as Jeu;
		etat.textContent = 'Chargement…';
		try {
			const joueurs = await charger(jeu);
			remplir(sA, joueurs, initial ? params.get('a') : null, 0);
			remplir(sB, joueurs, initial ? params.get('b') : null, 1);
			dessiner(joueurs, jeu);
		} catch {
			etat.textContent = 'Impossible de charger les stats. Vérifie ta connexion.';
		}
	};

	sJeu.addEventListener('change', () => changerJeu(false));
	for (const s of [sA, sB]) s.addEventListener('change', async () => dessiner(await charger(sJeu.value as Jeu), sJeu.value as Jeu));
	changerJeu(true);
}
