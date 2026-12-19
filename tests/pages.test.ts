import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { lire } from './aide.ts';
import { construireSiteTest } from './site-test.ts';

let d = '';
before(() => {
	d = construireSiteTest();
});
const page = (chemin: string) => lire(`${d}/${chemin}/index.html`.replace('//', '/'));

test('accueil : les équipes de l’année et les liens d’année', () => {
	const html = lire(`${d}/annee/2025/index.html`);
	assert.match(html, /VALORANT/);
	assert.match(html, /League of Legends/);
	assert.match(html, /href="\/annee\/2026\/"/);
	assert.ok(existsSync(`${d}/index.html`));
});

test('accueil : le prochain match est annoncé', () => {
	assert.match(page('annee/2026'), /Équipe Future/);
});

test('saison : courbe, bande et badge pour l’événement majeur', () => {
	const html = page('jeux/gm-val/2025');
	assert.match(html, /<svg[^>]*class="courbe courbe-mobile"/);
	assert.match(html, /data-majeur="Masters Test 2025"/);
	assert.match(html, /class="badge badge-majeur[^"]*"[^>]*>Majeur</);
});

test('saison : stats par map et par agent', () => {
	const html = page('jeux/gm-val/2025');
	assert.match(html, /Ascent/);
	assert.match(html, /Jett/);
});

test('match annulé affiché comme tel', () => {
	assert.match(page('matchs/ps-2'), />Annulé</);
});

test('un nom piégé reste du texte', () => {
	const html = page('matchs/ps-3');
	assert.doesNotMatch(html, /<script>alert/);
	assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});

test('match : maps, scores, joueurs, persos et sources', () => {
	const html = page('matchs/ps-3');
	for (const t of ['Ascent', 'Bind', '13', 'Jett', 'href="/joueurs/alpha/"', 'href="https://pandascore.co/"', '1 source']) assert.ok(html.includes(t), t);
});

test('match sans stats détaillées : mention « bientôt »', () => {
	assert.match(page('matchs/ps-1'), /Stats détaillées bientôt disponibles/);
});
