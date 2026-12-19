import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { lire } from './aide.ts';

test('service worker généré avec les pages essentielles', () => {
	assert.ok(existsSync('dist-test/sw.js'));
	const sw = lire('dist-test/sw.js');
	const liste = JSON.parse(sw.match(/const A_GARDER = (\[.*?\]);/s)![1]);
	assert.ok(liste.includes('/'));
	assert.ok(liste.includes('/plus/sources/'));
	assert.ok(liste.includes('/donnees/joueurs-valorant.json'));
	assert.ok(!liste.some((u: string) => u.endsWith('.html')), 'adresses de pages, pas de fichiers .html');
	assert.doesNotMatch(sw, /__VERSION__|__URLS__/);
});

test('manifeste installable', () => {
	const m = JSON.parse(lire('dist-test/manifest.webmanifest'));
	assert.equal(m.display, 'standalone');
	assert.equal(m.lang, 'fr');
	const tailles = m.icons.map((i: { sizes: string }) => i.sizes);
	assert.ok(tailles.includes('192x192') && tailles.includes('512x512'));
	for (const i of m.icons) assert.ok(existsSync('dist-test' + i.src), i.src);
});

test('les pages annoncent le manifeste et l’icône iPhone', () => {
	const html = lire('dist-test/index.html');
	assert.match(html, /<link rel="manifest" href="\/manifest.webmanifest">/);
	assert.match(html, /<link rel="apple-touch-icon" href="\/icones\/icone-180.png">/);
});
