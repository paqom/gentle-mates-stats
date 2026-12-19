import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fichiers, lire } from './aide.ts';
import { construireSiteTest } from './site-test.ts';

const CSP =
	"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

const pages = () => {
	assert.ok(existsSync('dist'), 'lancer « npm run build » avant les tests');
	// Le site réel et le site construit avec les données d'exemple (plus de pages).
	return [...fichiers('dist', '.html'), ...fichiers(construireSiteTest(), '.html')];
};

test('aucun script inline dans dist', () => {
	for (const f of pages()) {
		const balises = lire(f).match(/<script\b[^>]*>/gi) ?? [];
		for (const b of balises) assert.match(b, /\ssrc=/, `${f} : script inline ${b}`);
	}
});

test('aucun attribut style', () => {
	for (const f of pages()) assert.doesNotMatch(lire(f), /\sstyle=/i, `${f} : attribut style`);
});

test('aucune ressource externe', () => {
	for (const f of pages()) {
		const html = lire(f);
		const balises = html.match(/<(script|link|img|source|iframe)\b[^>]*>/gi) ?? [];
		for (const b of balises) assert.doesNotMatch(b, /(src|href|srcset)="(https?:)?\/\//i, `${f} : ${b}`);
	}
});

test('vercel.json porte les en-têtes', () => {
	const conf = JSON.parse(lire('vercel.json'));
	const bloc = conf.headers[0];
	assert.equal(bloc.source, '/(.*)');
	const h = Object.fromEntries(bloc.headers.map((x: { key: string; value: string }) => [x.key, x.value]));
	assert.equal(h['Content-Security-Policy'], CSP);
	assert.equal(h['Strict-Transport-Security'], 'max-age=63072000; includeSubDomains; preload');
	assert.equal(h['X-Content-Type-Options'], 'nosniff');
	assert.equal(h['X-Frame-Options'], 'DENY');
	assert.equal(h['Referrer-Policy'], 'no-referrer');
	assert.equal(h['Permissions-Policy'], 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
	assert.equal(h['Cross-Origin-Opener-Policy'], 'same-origin');
});
