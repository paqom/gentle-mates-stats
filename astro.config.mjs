// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
	output: 'static',
	trailingSlash: 'always',
	build: { inlineStylesheets: 'never', format: 'directory' },
	vite: { build: { assetsInlineLimit: 0 } },
});
