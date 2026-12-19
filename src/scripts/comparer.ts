// Comparateur : charge /donnees/joueurs-<jeu>.json (même site) et dessine
// le radar et le tableau. Uniquement createElement / textContent : aucun HTML injecté.
import { radar } from '../lib/graphe.ts';
import { JEUX } from '../lib/jeux.ts';
import { JEUX_IDS, type Jeu } from '../lib/schema.ts';
import { construireComparaison, type JoueurStats } from './comparaison.ts';

const racine = document.querySelector<HTMLElement>('[data-comparateur]');
const SVG = 'http://www.w3.org/2000/svg';

function el<K extends keyof SVGElementTagNameMap>(nom: K, attrs: Record<string, string | number>, texte?: string) {
	const e = document.createElementNS(SVG, nom);
	for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
	if (texte !== undefined) e.textContent = texte;
	return e;
}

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
	const svg = racine.querySelector<SVGSVGElement>('[data-radar]')!;
	const corps = racine.querySelector<HTMLTableSectionElement>('[data-tableau] tbody')!;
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
		svg.replaceChildren();
		corps.replaceChildren();
		if (!a || !b) return;
		history.replaceState(null, '', `?jeu=${jeu}&a=${encodeURIComponent(a.id)}&b=${encodeURIComponent(b.id)}`);
		for (const [cle, j] of [['a', a], ['b', b]] as const) racine.querySelector(`[data-nom="${cle}"]`)!.textContent = j.pseudo;
		const c = construireComparaison(a, b, jeu);
		const R = 110;
		// Le radar ne trace que les stats connues pour les deux joueurs (sinon la forme serait trompeuse).
		const complets = c.axes.filter((x) => x.a !== null && x.b !== null);
		const axesA = complets.map((x) => ({ label: x.label, valeur: x.a, max: x.max }));
		const axesB = complets.map((x) => ({ label: x.label, valeur: x.b, max: x.max }));
		if (complets.length < 3) {
			svg.append(el('text', { class: 'radar-label', x: 0, y: 0, 'text-anchor': 'middle' }, 'Pas assez de stats communes pour le radar'));
		} else {
			const ra = radar(axesA, R);
			const grille = complets.map((x) => ({ label: x.label, valeur: 1, max: 1 }));
			for (const f of [0.5, 1]) svg.append(el('polygon', { class: 'radar-grille', points: radar(grille, R * f).polygone }));
			for (const ax of ra.axes) {
				svg.append(el('line', { class: 'radar-grille', x1: 0, y1: 0, x2: ax.x, y2: ax.y }));
				const ancre = Math.abs(ax.x) < 1 ? 'middle' : ax.x > 0 ? 'start' : 'end';
				svg.append(el('text', { class: 'radar-label', x: ax.x * 1.12, y: ax.y * 1.12 + 4, 'text-anchor': ancre }, ax.label));
			}
			svg.append(el('polygon', { class: 'radar-a', points: ra.polygone }));
			svg.append(el('polygon', { class: 'radar-b', points: radar(axesB, R).polygone }));
		}
		for (const ligne of c.tableau) {
			const d = JEUX[jeu].stats.find((s) => s.label === ligne.label)!.decimales;
			const tr = document.createElement('tr');
			const th = document.createElement('td');
			th.textContent = ligne.label;
			tr.append(th);
			for (const cle of ['a', 'b'] as const) {
				const td = document.createElement('td');
				td.textContent = fmt(ligne[cle], d);
				if (ligne.meilleur === cle) td.className = 'meilleur';
				tr.append(td);
			}
			corps.append(tr);
		}
		manquants.textContent = c.manquants.length ? `Pas encore de données pour : ${c.manquants.join(', ')}.` : '';
		etat.textContent = `${a.pseudo} (violet) contre ${b.pseudo} (orange). En gras : le meilleur des deux.`;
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
