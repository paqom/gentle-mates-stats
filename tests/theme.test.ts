import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COULEUR_EQUIPE, THEME, cssVariables } from '../src/lib/theme.ts';
import { ratioContraste as r } from '../src/lib/contraste.ts';

test('thème sombre Gentle Mates : contrastes forts sur le fond et sur le verre', () => {
	for (const fond of [THEME.fond, THEME.verreOpaque]) {
		assert.ok(r(THEME.texte, fond) >= 12, `texte ${r(THEME.texte, fond)}`);
		assert.ok(r(THEME.texte2, fond) >= 7, `texte-2 ${r(THEME.texte2, fond)}`);
		for (const k of ['victoire', 'defaite', 'majeur', 'accent', 'serieA', 'serieB', 'alerteOrange'] as const) assert.ok(r(THEME[k], fond) >= 4.5, `${k} ${r(THEME[k], fond)}`);
	}
	assert.ok(r(THEME.surAccent, THEME.accent) >= 4.5, 'texte sur bouton magenta');
});

test('chaque équipe a une couleur lisible sur le fond', () => {
	for (const [id, c] of Object.entries(COULEUR_EQUIPE)) assert.ok(r(c, THEME.fond) >= 4.5, `${id} ${r(c, THEME.fond)}`);
});

test('variables CSS : un seul thème sombre, couleurs des équipes incluses', () => {
	const css = cssVariables();
	assert.match(css, /color-scheme:\s*dark/);
	assert.match(css, /--victoire:/);
	assert.match(css, /--eq-gm-val:/);
	assert.doesNotMatch(css, /prefers-color-scheme/);
});
