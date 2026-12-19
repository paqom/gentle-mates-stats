// Lecture hors ligne : après chaque construction, écrit dist/sw.js, le petit
// programme que le téléphone garde pour servir le site sans réseau.
// - À l'installation : toutes les pages, sauf les feuilles de match de plus de
//   90 jours (gardées seulement si on les ouvre), plus styles, scripts, polices.
// - Pages : réseau d'abord (nouveaux résultats), copie si pas de réseau.
// - Fichiers à nom unique (/_astro/) : copie d'abord.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

async function lister(dossier, base = dossier) {
	const res = [];
	for (const e of await fs.readdir(dossier, { withFileTypes: true })) {
		const p = path.join(dossier, e.name);
		if (e.isDirectory()) res.push(...(await lister(p, base)));
		else res.push('/' + path.relative(base, p).split(path.sep).join('/'));
	}
	return res;
}

const JOURS_90 = 90 * 86_400_000;

export default function horsLigne() {
	return {
		name: 'hors-ligne',
		hooks: {
			'astro:build:done': async ({ dir, logger }) => {
				const dist = fileURLToPath(dir);
				const fichiers = (await lister(dist)).filter((f) => f !== '/sw.js');
				const recent = async (f) => {
					// Feuille de match : on lit sa date dans la page (balise <time datetime>).
					const html = await fs.readFile(path.join(dist, f), 'utf8');
					const d = html.match(/data-date-match="([^"]+)"/)?.[1];
					return !d || Date.now() - new Date(d).getTime() < JOURS_90;
				};
				const garder = [];
				for (const f of fichiers.sort()) {
					if (f.startsWith('/matchs/') && f.endsWith('index.html') && !(await recent(f))) continue;
					if (/\.(html|css|js|json|woff2|png|svg|webmanifest)$/.test(f)) garder.push(f);
				}
				const urls = garder.map((f) => f.replace(/index\.html$/, ''));
				const modele = await fs.readFile(new URL('./sw-modele.js', import.meta.url), 'utf8');
				const empreinte = crypto.createHash('sha1').update(modele);
				for (const f of garder) empreinte.update(f).update(await fs.readFile(path.join(dist, f)));
				const version = empreinte.digest('hex').slice(0, 10);
				await fs.writeFile(path.join(dist, 'sw.js'), modele.replace('__VERSION__', version).replace('__URLS__', JSON.stringify(urls)));
				logger.info(`sw.js : ${urls.length} fichiers gardés pour la lecture hors ligne (version ${version})`);
			},
		},
	};
}
