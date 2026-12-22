import type { APIRoute } from 'astro';
import { SITE_URL } from '../lib/config';
import { locales } from '../lib/i18n';
import { sitePages } from '../lib/sitePages';

const names: Record<string, string> = { es: 'Español', en: 'English', pt: 'Português' };

export const GET: APIRoute = () => {
	const sections = locales.map((locale) => {
		const links = sitePages
			.filter((page) => page.locale === locale)
			.map((page) => `- [${page.title}](${SITE_URL}${page.markdown}): ${page.description}`);
		return `## ${names[locale]}\n\n${links.join('\n')}`;
	});
	return new Response(`# Cabañas Ucihuen\n\n${sections.join('\n\n')}\n`, {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
};
