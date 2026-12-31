import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import vercel from '@astrojs/vercel';
import { vercelMarkdown } from './src/lib/vercelMarkdown.mjs';

export default defineConfig({
	output: 'static',
	scopedStyleStrategy: 'class',
	build: { inlineStylesheets: 'never' },
	vite: { build: { assetsInlineLimit: 0 } },
	adapter: vercel(),
	integrations: [svelte(), vercelMarkdown()],
	i18n: {
		defaultLocale: 'es',
		locales: ['es', 'en', 'pt'],
		routing: {
			prefixDefaultLocale: false
		}
	}
});
