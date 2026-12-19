// npm run effectifs : met à jour les effectifs actuels et les photos (PandaScore).
// Les photos sont recopiées sur le site (public/joueurs/), jamais affichées depuis PandaScore.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { chargerDonnees } from '../src/lib/donnees.ts';
import type { Joueur } from '../src/lib/schema.ts';
import { majEffectif, type JoueurBrut } from './effectifs.ts';

const jeton = process.env.PANDASCORE_TOKEN?.trim() || readFileSync(join(homedir(), '.config/gentle-mates-stats/pandascore'), 'utf8').trim();
const entetes = { Authorization: `Bearer ${jeton}`, Accept: 'application/json' };
const aujourdhui = new Date().toISOString().slice(0, 10);

async function photo(url: string, id: string): Promise<boolean> {
	const u = new URL(url);
	if (u.protocol !== 'https:' || !u.hostname.endsWith('pandascore.co')) return false; // seulement le CDN de PandaScore
	const r = await fetch(u);
	if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) return false;
	const brut = Buffer.from(await r.arrayBuffer());
	if (brut.length > 8_000_000) return false;
	mkdirSync('public/joueurs', { recursive: true });
	// Réencodage complet (supprime toute métadonnée), cadrage carré sur le haut (visage).
	await sharp(brut).resize(480, 480, { fit: 'cover', position: 'top' }).webp({ quality: 82 }).toFile(`public/joueurs/${id}.webp`);
	return true;
}

let joueurs: Joueur[] = chargerDonnees().joueurs;
for (const equipe of chargerDonnees().equipes.filter((e) => e.ids.pandascore && (!e.fin || e.fin >= aujourdhui))) {
	const r = await fetch(`https://api.pandascore.co/teams/${equipe.ids.pandascore}`, { headers: entetes }).catch(() => null);
	if (!r?.ok) {
		// Pas bloquant : noté dans le journal du robot (qui ouvre un ticket), les autres équipes continuent.
		appendFileSync('robot-journal.txt', `Effectifs ${equipe.id} : PandaScore indisponible (${r?.status ?? 'réseau'}).\n`);
		continue;
	}
	const t = (await r.json()) as { players?: JoueurBrut[] };
	const maj = majEffectif(joueurs, equipe, (t.players ?? []).filter((p) => typeof p.id === 'number' && typeof p.name === 'string'));
	joueurs = maj.joueurs;
	for (const p of maj.photos) {
		const ok = await photo(p.url, p.joueur).catch(() => false);
		const i = joueurs.findIndex((j) => j.id === p.joueur);
		if (ok) joueurs[i] = { ...joueurs[i], photo: { src: `/joueurs/${p.joueur}.webp`, credit: 'PandaScore' } };
		console.log(`${equipe.id} · ${joueurs[i].pseudo} : ${ok ? 'photo' : 'pas de photo'}`);
	}
	console.log(`${equipe.id} : ${t.players?.length ?? 0} joueurs`);
}
writeFileSync('data/joueurs.json', JSON.stringify(joueurs.sort((a, b) => a.id.localeCompare(b.id)), null, 2) + '\n');
chargerDonnees(); // vérifie que tout reste valide
console.log(existsSync('public/joueurs') ? 'Photos dans public/joueurs/' : 'Aucune photo');
