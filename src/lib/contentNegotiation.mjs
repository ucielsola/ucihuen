// Shared by Astro and Vercel's pre-filesystem route. Use a portable regex for both.
const markdownType = '[tT][eE][xX][tT]/[mM][aA][rR][kK][dD][oO][wW][nN]';
const parameter = '[a-pr-zA-PR-Z][\\w-]*|[qQ][\\w-]+';
const option = `(?:;\\s*(?:${parameter})\\s*=\\s*[^;,]+)*`;
const quality = '(?:;\\s*[qQ]\\s*=\\s*(?:1(?:\\.0*)?|0?\\.0*[1-9][0-9]*))?';
export const markdownAcceptPattern = `(?:^|,)\\s*${markdownType}\\s*${option}${quality}\\s*${option}(?:,|$)`;
const acceptsMarkdown = new RegExp(markdownAcceptPattern);

export function markdownResponse(accept, body, status = 200) {
	if (!acceptsMarkdown.test(accept ?? '')) return null;

	return new Response(typeof body === 'function' ? body() : body, {
		status,
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			Vary: 'Accept',
			'Cache-Control': 'private, no-store'
		}
	});
}
