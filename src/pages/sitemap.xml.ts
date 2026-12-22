import type { APIRoute } from 'astro';
import { locales, sitePageUrl } from '../lib/i18n';

import { pagePaths, sitePages } from '../lib/sitePages';

export const GET: APIRoute = () => {
	const urls = pagePaths.flatMap((path) => {
		const alternatives = [...locales, 'x-default']
			.map((locale) => {
				const href = sitePageUrl(path, locale === 'x-default' ? 'es' : locale);
				return `    <xhtml:link rel="alternate" hreflang="${locale}" href="${href}" />`;
			})
			.join('\n');

		return sitePages
			.filter((page) => page.path === path)
			.map(
				({ locale, lastmod }) => `  <url>
    <loc>${sitePageUrl(path, locale)}</loc>
    <lastmod>${lastmod}</lastmod>
${alternatives}
  </url>`
			);
	});

	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>\n`,
		{ headers: { 'Content-Type': 'application/xml' } }
	);
};
