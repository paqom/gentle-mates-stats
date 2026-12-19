// Stats des joueurs par jeu, pour le comparateur (fichier statique).
import type { APIRoute } from 'astro';
import { JEUX_IDS, type Jeu } from '../../lib/schema.ts';
import { donnees } from '../../lib/site.ts';
import { statsJoueur } from '../../lib/stats.ts';

export function joueursDuJeu(jeu: Jeu) {
	const { matchs, joueurs } = donnees();
	const ms = matchs.filter((m) => m.jeu === jeu);
	return joueurs
		.map((j) => ({ id: j.id, pseudo: j.pseudo, photo: j.photo?.src ?? null, saisons: statsJoueur(ms, j.id, jeu) }))
		.filter((j) => j.saisons.length > 0)
		.sort((a, b) => a.pseudo.localeCompare(b.pseudo, 'fr'));
}

export function getStaticPaths() {
	return JEUX_IDS.filter((jeu) => joueursDuJeu(jeu).length > 0).map((jeu) => ({ params: { jeu } }));
}

export const GET: APIRoute = ({ params }) =>
	new Response(JSON.stringify({ joueurs: joueursDuJeu(params.jeu as Jeu) }), { headers: { 'Content-Type': 'application/json' } });
