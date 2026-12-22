import { defineMiddleware } from 'astro:middleware';
import { SITE_URL } from './lib/config';
import { markdownResponse } from './lib/contentNegotiation.mjs';
import { renderPageMarkdown } from './lib/pageMarkdown';
import { sitePages } from './lib/sitePages';

export const onRequest = defineMiddleware(async (context, next) => {
	const { pathname } = context.url;
	const page = sitePages.find(({ href, markdown }) => pathname === href || pathname === markdown);
	if (!page) return next();

	const direct = pathname === page.markdown;
	const accept = direct ? 'text/markdown' : context.request.headers.get('accept');
	const markdown = markdownResponse(accept, () => renderPageMarkdown(page));
	if (markdown) {
		markdown.headers.set('Link', `<${SITE_URL}${page.href}>; rel="canonical"`);
		return markdown;
	}

	const response = await next();
	const vary =
		response.headers
			.get('Vary')
			?.split(',')
			.map((value) => value.trim()) ?? [];
	if (!vary.some((value) => ['accept', '*'].includes(value.toLowerCase()))) {
		response.headers.set('Vary', [...vary, 'Accept'].join(', '));
	}
	return response;
});
