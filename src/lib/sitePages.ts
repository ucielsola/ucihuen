import { locales, localizeHref } from './i18n';
import { getMessages } from './messages';

const pages = {
	'/': 'home',
	'/galeria': 'gallery',
	'/paseos': 'excursions',
	'/about': 'trust_about',
	'/contact': 'trust_contact',
	'/privacy': 'trust_privacy',
	'/agents': 'trust_agents',
	'/glossary': 'trust_glossary'
} as const;

export const pagePaths = Object.keys(pages) as (keyof typeof pages)[];

export function markdownPath(path: string, locale: string) {
	const href = localizeHref(path, locale).replace(/\/$/, '');
	return href ? href + '.md' : '/index.md';
}

export const sitePages = locales.flatMap((locale) => {
	const m = getMessages(locale);
	return pagePaths.map((path) => {
		const key = pages[path];
		return {
			path,
			locale,
			href: localizeHref(path, locale).replace(/\/$/, '') || '/',
			markdown: markdownPath(path, locale),
			title: m[key + '_title'],
			description: m[key + (key.startsWith('trust_') ? '_meta' : '_meta_description')],
			// Bump when the public page or its shared navigation changes.
			lastmod: '2026-12-22'
		};
	});
});
