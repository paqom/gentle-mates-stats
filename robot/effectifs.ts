// Effectifs actuels (PandaScore /teams/{id}) : fiches joueurs, pays, équipe, photos.
import type { Equipe, Joueur } from '../src/lib/schema.ts';
import { slug } from './joueurs.ts';

export type JoueurBrut = { id: number; name: string; nationality: string | null; role: string | null; image_url: string | null };

export function majEffectif(connus: Joueur[], equipe: Equipe, effectif: JoueurBrut[]): { joueurs: Joueur[]; photos: { joueur: string; url: string }[] } {
	const presents = new Set(effectif.map((p) => p.id));
	// Ceux qui ne sont plus dans l'effectif ne sont plus rattachés à l'équipe.
	const joueurs: Joueur[] = connus.map((j) => {
		if (j.equipe !== equipe.id || (j.ids.pandascore && presents.has(j.ids.pandascore))) return j;
		const { equipe: _, ...reste } = j;
		return reste;
	});
	const ids = new Set(joueurs.map((j) => j.id));
	const photos: { joueur: string; url: string }[] = [];
	for (const p of effectif) {
		let j = joueurs.find((x) => x.ids.pandascore === p.id);
		if (!j) {
			let id = slug(p.name);
			for (let n = 2; ids.has(id); n++) id = `${slug(p.name)}-${n}`;
			ids.add(id);
			j = { id, pseudo: p.name.trim(), ids: { pandascore: p.id } };
			joueurs.push(j);
		}
		const i = joueurs.indexOf(j);
		joueurs[i] = {
			...j,
			...(!j.pays && p.nationality && /^[A-Z]{2}$/.test(p.nationality) ? { pays: p.nationality } : {}),
			equipe: equipe.id,
			...(!j.role && p.role ? { role: p.role } : {}),
		};
		// Ordre des clés stable dans le fichier.
		const { id, pseudo, nom, pays, equipe: eq, role, photo, ids: sources } = joueurs[i];
		joueurs[i] = Object.fromEntries(Object.entries({ id, pseudo, nom, pays, equipe: eq, role, photo, ids: sources }).filter(([, v]) => v !== undefined)) as Joueur;
		if (!j.photo && p.image_url) photos.push({ joueur: j.id, url: p.image_url });
	}
	return { joueurs, photos };
}
