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
	// Les noms ne sont plus écrits dans le graphique (illisibles quand ils se chevauchent) : liste numérotée dessous.
	assert.match(html, /<ol class="legende-majeurs"[^>]*>\s*<li[^>]*>\s*<span class="numero"[^>]*>1<\/span>\s*Masters Test 2025/);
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
	for (const t of ['Ascent', 'Bind', '13', 'Jett', 'href="/joueurs/alpha/"', 'PandaScore', '1 source']) assert.ok(html.includes(t), t);
});

test('match sans stats détaillées : mention « bientôt »', () => {
	assert.match(page('matchs/ps-1'), /Stats détaillées bientôt disponibles/);
});

test('fiche de chaque joueur', () => {
	assert.match(page('joueurs/alpha'), /Alpha/);
	assert.match(page('joueurs/bravo'), /Ahri/);
	assert.match(page('joueurs'), /href="\/joueurs\/alpha\/"/);
});

test('données du comparateur publiées', () => {
	const j = JSON.parse(lire(`${d}/donnees/joueurs-valorant.json`));
	assert.equal(j.joueurs[0].id, 'alpha');
	assert.equal(j.joueurs[0].saisons[0].moyennes.acs, 250);
});

test('pages « Plus »', () => {
	const s = page('plus/sources');
	assert.match(s, /PandaScore/);
	assert.match(s, /Leaguepedia/);
	assert.match(page('plus/adversaires'), /Équipe Test/);
	assert.match(page('plus/calendrier'), /Équipe Future/);
	assert.match(page('plus/records'), /Meilleur ACS sur une game/);
	assert.match(page('plus/effectifs'), /Alpha/);
	assert.match(page('plus/gains'), /bientôt|Gains/);
	assert.match(page('plus'), /href="\/plus\/records\/"/);
	assert.match(page('comparer'), /data-comparateur/);
});

test('PandaScore cité sans lien (conditions d’utilisation)', () => {
	assert.doesNotMatch(page('matchs/ps-3'), /href="https:\/\/[^"]*pandascore\.co/);
});
