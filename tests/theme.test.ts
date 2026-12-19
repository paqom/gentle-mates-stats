import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, cssVariables } from '../src/lib/theme.ts';
import { ratioContraste as r } from '../src/lib/contraste.ts';

for (const [nom, t] of Object.entries(THEMES)) {
	test(`thème ${nom} : contrastes suffisants`, () => {
		assert.ok(r(t.texte, t.fond) >= 7, `texte ${r(t.texte, t.fond)}`);
		assert.ok(r(t.texte2, t.fond) >= 4.5, `texte-2 ${r(t.texte2, t.fond)}`);
		assert.ok(r(t.majeurTexte, t.fond) >= 4.5, `majeur-texte ${r(t.majeurTexte, t.fond)}`);
		for (const k of ['victoire', 'defaite', 'serieA', 'serieB'] as const) assert.ok(r(t[k], t.fond) >= 3, `${k} ${r(t[k], t.fond)}`);
		assert.ok(r(t.surTexteAccent, t.accent) >= 4.5, 'texte sur bouton');
	});
}

test('variables CSS générées pour les deux thèmes', () => {
	const css = cssVariables();
	assert.match(css, /:root\s*\{[^}]*--fond:\s*#e8ebea/i);
	assert.match(css, /prefers-color-scheme:\s*dark/);
	assert.match(css, /\[data-theme='sombre'\]/);
	assert.match(css, /--victoire:/);
});
