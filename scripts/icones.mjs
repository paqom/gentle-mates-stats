// Fabrique les icônes de l'appli (PNG) depuis scripts/icone.svg : npm run icones
import sharp from 'sharp';
const svg = new URL('./icone.svg', import.meta.url).pathname;
const sortie = (n) => new URL(`../public/icones/${n}`, import.meta.url).pathname;
for (const [nom, taille] of [['icone-180.png', 180], ['icone-192.png', 192], ['icone-512.png', 512]]) await sharp(svg).resize(taille, taille).png().toFile(sortie(nom));
// Version « masquable » : marge de sécurité autour du dessin.
await sharp(svg).resize(400, 400).extend({ top: 56, bottom: 56, left: 56, right: 56, background: '#0b0b0c' }).png().toFile(sortie('icone-masquable-512.png'));
await sharp(svg).resize(32, 32).png().toFile(new URL('../public/favicon.png', import.meta.url).pathname);
console.log('Icônes écrites dans public/icones/');
