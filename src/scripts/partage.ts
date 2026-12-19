// « Partager en image » : dessine une carte 1080×1350 (titre + lignes de la
// zone + crédit des données), puis la partage (téléphone) ou la télécharge.
const L = 1080;
const H = 1350;

function lignesDe(zone: HTMLElement): string[] {
	const rangees = [...zone.querySelectorAll('tr')];
	if (rangees.length) return rangees.map((tr) => [...tr.children].map((c) => (c as HTMLElement).innerText.trim()).join('   ')).filter(Boolean);
	return zone.innerText
		.split('\n')
		.map((l) => l.trim())
		.filter((l) => l && !/^Partager/i.test(l));
}

function couper(ctx: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
	const mots = texte.split(' ');
	const out: string[] = [];
	let ligne = '';
	for (const m of mots) {
		const essai = ligne ? `${ligne} ${m}` : m;
		if (ctx.measureText(essai).width > largeur && ligne) {
			out.push(ligne);
			ligne = m;
		} else ligne = essai;
	}
	if (ligne) out.push(ligne);
	return out;
}

async function dessiner(titre: string, lignes: string[]): Promise<Blob> {
	await document.fonts.ready;
	const css = getComputedStyle(document.documentElement);
	const v = (n: string) => css.getPropertyValue(n).trim();
	const c = document.createElement('canvas');
	c.width = L;
	c.height = H;
	const ctx = c.getContext('2d')!;
	ctx.fillStyle = v('--fond');
	ctx.fillRect(0, 0, L, H);
	ctx.fillStyle = v('--texte-2');
	ctx.font = "600 34px 'Barlow', sans-serif";
	ctx.fillText('GENTLE MATES STATS', 80, 120);
	ctx.fillStyle = v('--texte');
	ctx.font = "600 68px 'Barlow Condensed', sans-serif";
	let y = 220;
	for (const l of couper(ctx, titre.toUpperCase(), L - 160)) {
		ctx.fillText(l, 80, y);
		y += 78;
	}
	y += 30;
	ctx.font = "500 40px 'Barlow', sans-serif";
	for (const brute of lignes.slice(0, 16)) {
		for (const l of couper(ctx, brute, L - 160)) {
			if (y > H - 160) break;
			ctx.fillText(l, 80, y);
			y += 56;
		}
	}
	ctx.fillStyle = v('--texte-2');
	ctx.font = "400 28px 'Barlow', sans-serif";
	ctx.fillText('Données : PandaScore, Leaguepedia · site de fan non officiel', 80, H - 80);
	return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), 'image/png'));
}

for (const bouton of document.querySelectorAll<HTMLButtonElement>('[data-partage]')) {
	bouton.addEventListener('click', async () => {
		const zone = bouton.closest<HTMLElement>('[data-partage-zone]');
		if (!zone) return;
		// Sans titre fourni : le titre de la page (h1), lu comme du texte.
		const titre = zone.dataset.partageTitre ?? document.querySelector('h1')?.innerText ?? document.title;
		const blob = await dessiner(titre, lignesDe(zone));
		const fichier = new File([blob], 'gentle-mates-stats.png', { type: 'image/png' });
		if (navigator.canShare?.({ files: [fichier] })) {
			try {
				await navigator.share({ files: [fichier], title: titre });
				return;
			} catch {
				/* partage annulé : on propose le téléchargement */
			}
		}
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = fichier.name;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 5000);
	});
}
