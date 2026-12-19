// Construit le site une fois avec les données d'exemple (dans dist-test/).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

let fait = false;
export function construireSiteTest(): string {
	if (!fait) {
		execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', 'dist-test'], {
			env: { ...process.env, GM_DATA: 'tests/fixtures/donnees-exemple' },
			stdio: 'pipe',
		});
		fait = true;
	}
	if (!existsSync('dist-test/index.html')) throw new Error('construction de test ratée');
	return 'dist-test';
}
