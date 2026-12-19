// Le site construit avec les données d'exemple (dans dist-test/), fabriqué par
// « npm test » juste avant les tests.
import { existsSync } from 'node:fs';

export function construireSiteTest(): string {
	if (!existsSync('dist-test/index.html')) throw new Error('lancer les tests avec « npm test » (construit dist-test/)');
	return 'dist-test';
}
