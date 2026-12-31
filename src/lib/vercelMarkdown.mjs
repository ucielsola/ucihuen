import { readFile, writeFile } from 'node:fs/promises';
import { markdownAcceptPattern } from './contentNegotiation.mjs';
import { locales, pagePaths } from './pageCatalog.mjs';

export function vercelMarkdown() {
	return {
		name: 'ucihuen:vercel-markdown',
		hooks: {
			'astro:build:done': async ({ pages }) => {
				const file = new URL('../../.vercel/output/config.json', import.meta.url);
				const manifest = JSON.parse(await readFile(file, 'utf8'));
				const filesystem = manifest.routes.findIndex((route) => route.handle === 'filesystem');
				const renderer = manifest.routes.find((route) => route.src === '^/$')?.dest;
				if (filesystem < 0 || !renderer)
					throw new Error('Missing Vercel filesystem or Astro renderer');

				// Select the representation before Vercel serves a prerendered HTML file.
				const catalog = new Set(
					locales.flatMap((locale) =>
						pagePaths.map((path) =>
							(locale === 'es' ? path : '/' + locale + path).replace(/\/$/, '')
						)
					)
				);
				const paths = pages
					.map(({ pathname }) => '/' + pathname.replace(/^\/|\/$/g, ''))
					.filter((path) => catalog.has(path));
				const src = `^(${paths.join('|')})$`;
				manifest.routes.splice(
					filesystem,
					0,
					{ src, headers: { Vary: 'Accept' }, continue: true },
					{
						src,
						has: [{ type: 'header', key: 'accept', value: `.*${markdownAcceptPattern}.*` }],
						dest: `/${renderer}?x_astro_path=$1`
					}
				);
				await writeFile(file, JSON.stringify(manifest, null, '\t') + '\n');
			}
		}
	};
}
