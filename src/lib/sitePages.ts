import { localizeHref } from './i18n';
import { locales, pagePaths, pages } from './pageCatalog.mjs';

import { getMessages } from './messages';

export { pagePaths } from './pageCatalog.mjs';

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
			lastmod: '2026-12-31'
		};
	});
});
