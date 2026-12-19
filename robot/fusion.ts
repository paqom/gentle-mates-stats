// Fusion des versions d'un même match venant de plusieurs sources.
// - Deux sources d'accord (état, score, gagnant de chaque game) → « vérifié ».
// - Une seule source → « 1 source ». Désaccord ou contrôle raté → « en attente ».
// - Un match déjà « vérifié » ne perd jamais de détail et ne change jamais de score
//   sans intervention humaine : le désaccord est seulement écrit dans le journal.
import type { Game, Match, Source } from '../src/lib/schema.ts';
import { controler } from './controles.ts';

const signature = (m: Match) => JSON.stringify([m.etat, m.score ?? null, m.games.map((g) => [g.numero, g.gagnant])]);

const sansVides = <T extends object>(o: T): Partial<T> =>
	Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0))) as Partial<T>;

/** Complète `base` avec ce que `autre` sait en plus, sans rien écraser. */
function completer(base: Match, autre: Match): Match {
	const games: Game[] = base.games.map((g) => {
		const h = autre.games.find((x) => x.numero === g.numero);
		return h ? ({ ...sansVides(h), ...sansVides(g) } as Game) : g;
	});
	for (const h of autre.games) if (!games.some((g) => g.numero === h.numero)) games.push(h);
	games.sort((a, b) => a.numero - b.numero);
	const sources: Source[] = [...base.sources];
	for (const s of autre.sources) if (!sources.some((x) => x.nom === s.nom)) sources.push(s);
	return { ...sansVides(autre), ...sansVides(base), games, sources } as Match;
}

export function fusionner(ancien: Match | undefined, nouveaux: Match[], maintenant: Date = new Date()): { match: Match; journal: string[] } {
	if (!nouveaux.length) throw new Error('fusionner : aucune version du match');
	const journal: string[] = [];
	const [premier, ...autres] = nouveaux;
	let match = premier;
	let verification: Match['verification'] = 'une-source';
	if (autres.length) {
		const daccord = autres.every((a) => signature(a) === signature(premier));
		verification = daccord ? 'verifie' : 'en-attente';
		if (!daccord) journal.push(`${premier.id} : les sources ne sont pas d'accord (${nouveaux.map((n) => `${n.sources[0]?.nom} ${n.score?.join('-') ?? '?'}`).join(' / ')}) — match mis en attente`);
		// D'accord : on réunit les détails. Pas d'accord : on garde la première version, en citant toutes les sources.
		for (const a of autres) match = daccord ? completer(match, a) : { ...match, sources: completer(match, { ...a, games: [] }).sources };
	}
	match = { ...match, verification };

	if (ancien) {
		if (signature(ancien) === signature(match)) {
			const garde = ancien.verification === 'verifie' ? 'verifie' : match.verification;
			match = { ...completer(match, ancien), verification: garde };
		} else if (ancien.verification === 'verifie') {
			journal.push(`${ancien.id} : déjà vérifié (${ancien.score?.join('-')}), une source donne maintenant ${match.score?.join('-') ?? 'autre chose'} — rien n'est changé, à regarder à la main`);
			return { match: ancien, journal };
		}
	}

	const problemes = controler(match, maintenant);
	if (problemes.length) {
		journal.push(...problemes);
		match = { ...match, verification: 'en-attente' };
	}
	return { match, journal };
}
