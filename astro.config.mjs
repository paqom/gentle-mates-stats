// @ts-check
import { defineConfig } from 'astro/config';
import horsLigne from './integrations/hors-ligne.mjs';

export default defineConfig({
	output: 'static',
	integrations: [horsLigne()],
	trailingSlash: 'always',
	build: { inlineStylesheets: 'never', format: 'directory' },
	vite: { build: { assetsInlineLimit: 0 } },
});
