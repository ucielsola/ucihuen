import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { dev } from 'astro';
import { markdownResponse } from '../src/lib/contentNegotiation.mjs';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const built = (path) => read(`../dist/client/${path}`);
const site = 'https://ucihuen.com.ar';
const locales = ['es', 'en', 'pt'];
const excursionCount = 22;
const homepage = await renderProductionHomepage();
const webMcpSource = await built('webmcp.js');

async function renderProductionHomepage() {
	const { default: handler } =
		await import('../.vercel/output/functions/_render.func/dist/server/entry.mjs');
	const server = createServer(handler);
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
	try {
		const url = `http://127.0.0.1:${server.address().port}/`;
		const html = await fetch(url, { headers: { Accept: 'text/html' } });
		const markdown = await fetch(url, { headers: { Accept: 'text/markdown' } });
		return {
			html: await html.text(),
			markdown: await markdown.text(),
			variesByAccept: /\bAccept\b/i.test(html.headers.get('Vary') || ''),
			htmlStatus: html.status,
			markdownStatus: markdown.status,
			markdownType: markdown.headers.get('Content-Type')
		};
	} finally {
		server.close();
	}
}

function htmlFor(path) {
	return path === '/' ? homepage.html : built(`${path.slice(1)}/index.html`);
}

function markdownLinks(markdown) {
	return [...markdown.matchAll(/\[[^\]\n]+\]\(([^\s)]+)\)/g)].map(([, href]) => href);
}

function htmlText(html) {
	return html.replace(/<script\b[^>]*>.*?<\/script>/gs, '').replace(/<[^>]+>/g, ' ');
}

test('homepage offers Organization and LodgingBusiness identity data', async () => {
	const html = await read('../dist/client/en/index.html');
	const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
	const schemas = blocks.map(([, json]) => JSON.parse(json));
	assert.match(html, /<h1\b/);
	assert.match(html, /<html lang="en"/);
	assert.match(html, /<link rel="canonical"/);
	assert.match(html, /<meta property="og:image"/);
	assert.match(html, /<meta property="og:type"/);
	assert.ok(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').length > 500);
	const organization = schemas.find((schema) => schema['@type'] === 'Organization');
	assert.ok(organization, 'homepage includes Organization JSON-LD');
	assert.equal(organization.name, 'Cabañas Ucihuen');
	assert.ok(organization.contactPoint.telephone);
	assert.ok(organization.contactPoint.contactType);
	assert.equal(organization.address['@type'], 'PostalAddress');
	assert.ok(schemas.some((schema) => schema['@type'] === 'LodgingBusiness'));
});

test('trust pages are published in all locales with substantial translated content', async () => {
	for (const locale of locales) {
		for (const page of ['about', 'contact', 'privacy', 'agents']) {
			const prefix = locale === 'es' ? '' : `${locale}/`;
			const html = await read(`../dist/client/${prefix}${page}/index.html`);
			const visibleText = htmlText(html).replace(/\s+/g, ' ');
			assert.ok(visibleText.length >= 500, `${locale}/${page} has at least 500 characters`);
		}
	}
});

test('llms.txt follows the proposal and llms-full.txt has a single, ordered hierarchy', async () => {
	const llms = await built('llms.txt');
	const full = await built('llms-full.txt');
	for (const markdown of [llms, full]) {
		assert.match(markdown, /^# Cabañas Ucihuen\n\n> [^\n]+\n\n/);
		assert.equal([...markdown.matchAll(/^# /gm)].length, 1);
		assert.equal(markdown.match(/^> /gm).length, 1);
		assert.ok(markdownLinks(markdown).length >= 10);
	}

	const [context, ...sections] = llms.split(/^## /m);
	assert.match(context, /tarifas y disponibilidad/);
	assert.doesNotMatch(context.slice(1), /^#+ /m);
	assert.ok(sections.length >= 3);
	for (const section of sections) {
		const [heading, ...links] = section.trimEnd().split('\n');
		assert.ok(heading);
		assert.equal(links.shift(), '');
		assert.ok(links.length > 0);
		for (const line of links) assert.match(line, /^- \[[^\]]+\]\(https:\/\/[^\s)]+\): .+$/);
	}
	assert.match(llms, /^## Optional$/m);

	let hasSection = false;
	for (const [, hashes] of full.matchAll(/^(#+) .+/gm)) {
		assert.ok(hashes.length <= 3);
		if (hashes.length === 2) hasSection = true;
		if (hashes.length === 3) assert.ok(hasSection, 'H3 follows an H2');
	}
	assert.equal([...full.matchAll(/^### \d+\. /gm)].length, excursionCount);
	for (const heading of [
		'Cabañas',
		'Ubicación y acceso',
		'Tarifas, reservas y contacto',
		'Reseñas de huéspedes',
		'Preguntas frecuentes',
		'Idiomas y documentación'
	]) {
		assert.ok(full.includes(`## ${heading}\n`));
	}
});

test('each translated guide publishes all excursions and their planning details without JavaScript', async () => {
	for (const locale of locales) {
		const m = JSON.parse(await read(`../messages/${locale}.json`));
		const html = await htmlFor(locale === 'es' ? '/paseos' : `/${locale}/paseos`);
		const cards = [
			...html.matchAll(/<article [^>]*data-interests="([^"]+)"[^>]*>(.*?)<\/article>/gs)
		];
		assert.equal(cards.length, excursionCount);
		const filters = [...html.matchAll(/data-filter="([^"]+)"/g)].map(([, key]) => key);
		assert.equal(filters.length, 8);
		for (const key of filters.slice(1)) {
			assert.ok(cards.some(([, tags]) => tags.split(' ').includes(key)));
			assert.ok(html.replaceAll('&amp;', '&').includes(m[`excursion_filter_${key}`]));
		}
		for (const [, , card] of cards) {
			const id = card.match(/id="excursion-(\d+)"/)[1];
			assert.ok(card.includes(m[`excursion_${id}_title`]));
			const text = htmlText(card)
				.replaceAll('&#39;', "'")
				.replaceAll('&amp;', '&')
				.replaceAll('&quot;', '"');
			assert.ok(text.includes(m[`excursion_${id}_desc`]), `${locale} excursion ${id}`);
			assert.equal([...card.matchAll(/<dd\b/g)].length, 3);
			assert.ok(card.includes('origin_place_id=') && card.includes('travelmode=driving'));
			if (id === '11') {
				const href = card.match(/href="(https:\/\/www\.google\.com\/maps\/dir\/[^"]+)"/)[1];
				const route = new URL(href.replaceAll('&amp;', '&')).searchParams;
				assert.match(route.get('origin'), /Ucihuen/);
				assert.equal(route.get('destination'), '-42.0056875,-71.5490625');
				assert.equal(route.get('destination_place_id'), 'ChIJzbepGQCVG5YR9OMKp-JvAyo');
			}
		}
	}
});

test('Markdown links are absolute HTTPS URLs and resolve to production files and anchors on site', async () => {
	for (const file of ['llms.txt', 'llms-full.txt', 'agent-home.md']) {
		const markdown = await built(file);
		assert.equal(await read(`../.vercel/output/static/${file}`), markdown);
		for (const href of new Set(markdownLinks(markdown))) {
			const url = new URL(href);
			assert.equal(url.protocol, 'https:');
			assert.ok(url.hostname.includes('.'));
			assert.equal(url.username + url.password, '');
			if (url.origin !== site) continue;
			const { pathname, hash } = url;
			assert.ok(pathname === '/' || !pathname.endsWith('/'), `canonical URL for ${href}`);
			if (pathname === '/contact.md') continue; // Dynamic mirrors are checked over HTTP below.
			if (pathname.includes('.')) {
				assert.ok(await built(pathname.slice(1)));
			} else {
				const html = await htmlFor(pathname);
				assert.ok(html.includes(`<link rel="canonical" href="${site}${pathname}"`), href);
				if (hash) assert.ok(html.includes(`id="${hash.slice(1)}"`), `anchor for ${href}`);
			}
		}
	}
});

test('Markdown negotiation varies production homepage responses and leaves normal HTML available', async () => {
	const body = homepage.markdown;
	assert.equal(homepage.htmlStatus, 200);
	assert.equal(homepage.markdownStatus, 200);
	assert.equal(homepage.markdownType, 'text/markdown; charset=utf-8');
	assert.match(body, /^---\ntitle: /);
	assert.equal(homepage.variesByAccept, true);
	const response = markdownResponse('text/html, text/markdown;q=0.9', body);
	assert.ok(response);
	assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
	assert.equal(response.headers.get('Vary'), 'Accept');
	assert.equal(await response.text(), body);
	assert.equal(markdownResponse('text/markdown;q=0, text/html', body), null);
	assert.equal(markdownResponse('text/html', body), null);
	const notFound = markdownResponse(
		'text/markdown',
		'# Not found\n\nSee [llms.txt](https://ucihuen.com.ar/llms.txt).',
		404
	);
	assert.equal(notFound.status, 404);
	assert.equal(notFound.headers.get('Cache-Control'), 'no-store');
});

test('Vercel config preserves Astro-generated homepage and function routing', async () => {
	const config = JSON.parse(await read('../vercel.json'));
	assert.equal(config.trailingSlash, false);
	assert.equal(config.cleanUrls, true);
	assert.ok(config.rewrites.some((rule) => rule.destination === '/:page.md'));
	const output = JSON.parse(await read('../.vercel/output/config.json'));
	assert.ok(output.routes.some((route) => route.handle === 'filesystem'));
	assert.ok(output.routes.some((route) => route.src === '^/api/reviews/?$'));
	assert.ok(output.routes.some((route) => route.src === '^/$' && route.dest === '_render'));
	assert.ok(
		output.routes.some((route) => route.src === '^(?:/(.*?))?/?$' && route.dest === '_render')
	);
});

test('sitemap lists all localized canonicals with reciprocal hreflang, and robots allows crawling', async () => {
	const sitemap = await built('sitemap.xml');
	const urls = new Map(
		[...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(.*?)<\/url>/gs)].map(
			([, canonical, links]) => [canonical, links]
		)
	);
	assert.equal(urls.size, 24);
	const robots = await built('robots.txt');
	assert.match(robots, /^User-agent: \*\nAllow: \/$/m);
	assert.ok(robots.includes(`Sitemap: ${site}/sitemap.xml`));

	for (const page of [
		'/',
		'/galeria',
		'/paseos',
		'/about',
		'/contact',
		'/privacy',
		'/agents',
		'/glossary'
	]) {
		const paths = locales.map((locale) =>
			locale === 'es' ? page : `/${locale}${page === '/' ? '' : page}`
		);
		const variants = [...locales, 'x-default'].map(
			(locale, index) => `rel="alternate" hreflang="${locale}" href="${site}${paths[index % 3]}"`
		);
		for (const [index, path] of paths.entries()) {
			const html = await htmlFor(path);
			const attributes = urls.get(site + path);
			assert.ok(attributes, `sitemap includes ${path}`);
			assert.ok(html.includes(`<html lang="${locales[index]}"`), path);
			assert.ok(html.includes(`<link rel="canonical" href="${site}${path}"`), path);
			assert.ok(html.includes('<link rel="describedby" href="/llms.txt"'), path);
			assert.match(attributes, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
			const mirror = path === '/' ? '/index.md' : path + '.md';
			assert.ok(html.includes(`rel="alternate" type="text/markdown" href="${mirror}"`));
			for (const variant of variants) {
				assert.ok(attributes.includes(variant), path);
				assert.ok(html.includes(variant), path);
			}
			const prefix = index === 0 ? '' : `/${locales[index]}`;
			assert.ok(
				html.includes(`<link rel="describedby" href="${prefix}/agents"`),
				`localized agent guide from ${path}`
			);
		}
	}
});

test('booking facts and source-qualified cabin details appear in the published references', async () => {
	const llms = await built('llms.txt');
	const full = await built('llms-full.txt');
	const booking = [
		'https://www.booking.com/hotel/ar/cabana-ucihuen.es-ar.html',
		'https://www.airbnb.com.ar/rooms/1320462855669343724',
		'https://wa.link/hfh2e3'
	];
	const phone = '+54 9 11 3158-6242';
	assert.ok(llms.includes(site + '/contact.md'));
	assert.doesNotMatch(llms, /\.html\)/);
	for (const doc of [full, homepage.markdown]) {
		for (const url of booking) assert.ok(markdownLinks(doc).includes(url));
		assert.ok(doc.includes(phone));
	}

	const spanish = JSON.parse(await read('../messages/es.json'));
	for (const key of [
		'faq_location_answer',
		'faq_pets_answer',
		'faq_breakfast_answer',
		'faq_parking_answer',
		'home_amenities_desc'
	]) {
		assert.ok(full.includes(spanish[key]), key);
	}
	assert.match(full, /### Cabaña para 7 personas\n\nDos plantas\. 2 Habitaciones/);
	const fourPersonCabin = full.split('### Cabaña para 4 personas\n\n')[1]?.split('\n## ')[0];
	assert.ok(fourPersonCabin);
	assert.match(fourPersonCabin, /^Una planta\. Cocina-Comedor, Living con futones, Baño\./);
	assert.ok(fourPersonCabin.includes(spanish.agent_bedroom_note));
	assert.match(fourPersonCabin, /la portada indica 2 habitaciones y la galería indica 1/);
	assert.doesNotMatch(fourPersonCabin, /Airbnb|Booking\.com/);
	assert.match(full, /A menos de 3 kilómetros, se encuentra el Parque Nacional Lago Puelo/);
	assert.match(full, /El sitio no publica tarifas ni un calendario propio/);
	assert.match(full, /Airbnb enlazado corresponde a la cabaña para 4 personas/);
	for (let i = 1; i <= excursionCount; i++) {
		assert.ok(full.includes(`### ${i}. ${spanish[`excursion_${i}_title`]}`));
		assert.ok(full.includes(spanish[`excursion_${i}_desc`]));
	}

	for (const locale of locales) {
		const prefix = locale === 'es' ? '' : `/${locale}`;
		const home = await htmlFor(prefix || '/');
		const contact = await htmlFor(prefix + '/contact');
		for (const html of [home, contact]) {
			for (const url of booking) assert.ok(html.includes(`href="${url}"`), url);
			assert.ok(htmlText(html).includes(phone));
		}
	}
});

test('visitor cabin cards, gallery, FAQ and footer keep their original localized presentation', async () => {
	const bedrooms = {
		es: ['2 Habitaciones', '1 Habitación'],
		en: ['2 Bedrooms', '1 BEDROOM'],
		pt: ['2 Quartos', '1 Quarto']
	};
	const faqTopics = ['location', 'capacity', 'pets', 'wifi', 'booking', 'breakfast', 'parking'];

	for (const locale of locales) {
		const prefix = locale === 'es' ? '' : `/${locale}`;
		const m = JSON.parse(await read(`../messages/${locale}.json`));
		const home = await htmlFor(prefix || '/');
		const gallery = await htmlFor(prefix + '/galeria');
		const homeCard = home.match(/href="[^"]*#cab-2"[^>]*>(.*?)<\/a>/s)?.[1];
		const gallerySubtitle = gallery.match(/<article id="cab-2"[^>]*>.*?<h3[^>]*>(.*?)<\/h3>/s)?.[1];
		assert.ok(homeCard?.includes(bedrooms[locale][0]), `homepage bedrooms in ${locale}`);
		assert.equal(gallerySubtitle, m.gallery_cab2_subtitle);
		assert.equal(gallerySubtitle.split(' | ')[0], bedrooms[locale][1]);
		if (locale === 'en') assert.ok(homeCard.includes('Cabin for 4 guests'));

		const questions = [
			...home.matchAll(/<summary class="faq__question\b[^"]*"[^>]*>\s*<span[^>]*>([^<]+)<\/span>/g)
		];
		assert.deepEqual(
			questions.map(([, question]) => question),
			faqTopics.map((key) => m[`faq_${key}_question`])
		);
		for (const topic of faqTopics) {
			assert.ok(htmlText(home).includes(m[`faq_${topic}_answer`]), `FAQ ${topic} in ${locale}`);
		}
		assert.ok(!htmlText(home).includes(m.agent_bedroom_note));
		assert.ok(!htmlText(gallery).includes(m.agent_bedroom_note));

		const footerNav = home.match(/<nav class="trust-links\b[^"]*"[^>]*>(.*?)<\/nav>/s)?.[1];
		assert.ok(footerNav);
		assert.deepEqual(
			[...footerNav.matchAll(/href="([^"]+)"/g)].map(([, href]) => href),
			['/about', '/contact', '/privacy', '/glossary'].map((path) => prefix + path)
		);
	}
});

async function webMcpData(html) {
	const source = html.match(/<script [^>]*src="\/webmcp.js"[^>]*data-source="([^"]+)"/)?.[1];
	assert.ok(source, 'built page loads WebMCP with a locale-specific data URL');
	return { source, data: JSON.parse(await built(source.slice(1))) };
}

async function registeredTools({ source, data }, { legacy = false, reject } = {}) {
	const tools = new Map();
	const modelContext = {
		async registerTool(tool) {
			if (tool.name === reject) throw new Error('Registration rejected');
			tools.set(tool.name, tool);
		}
	};
	const script = { currentScript: { dataset: { source } } };
	runInNewContext(webMcpSource, {
		document: legacy ? script : { ...script, modelContext },
		navigator: legacy ? { modelContext } : {},
		fetch: async (url) => {
			assert.equal(url, source);
			return { ok: true, json: async () => data };
		}
	});
	await new Promise(setImmediate);
	return tools;
}

// Check the JSON Schema keywords used by the tools against actual callback results.
function assertSchema(schema, value) {
	const type =
		value === null
			? 'null'
			: Array.isArray(value)
				? 'array'
				: Number.isInteger(value)
					? 'integer'
					: typeof value;
	assert.ok([schema.type].flat().includes(type), `expected ${schema.type}, got ${type}`);
	if (type === 'object') {
		for (const key of schema.required) assert.ok(Object.hasOwn(value, key), key);
		assert.equal(schema.additionalProperties, false);
		for (const [key, field] of Object.entries(value)) {
			assert.ok(Object.hasOwn(schema.properties, key), key);
			assertSchema(schema.properties[key], field);
		}
	}
	if (type === 'array') for (const item of value) assertSchema(schema.items, item);
	if (type === 'string' && schema.format === 'uri') {
		const url = new URL(value);
		assert.equal(url.protocol, 'https:');
		assert.equal(url.username + url.password, '');
	}
}

test('built WebMCP callbacks match the localized guide and publish read-only site data', async () => {
	for (const locale of locales) {
		const path = locale === 'es' ? '' : `/${locale}`;
		const m = JSON.parse(await read(`../messages/${locale}.json`));
		const html = await htmlFor(path + '/agents');
		const tools = await registeredTools(await webMcpData(html));
		const names = ['get_stay_information', 'get_booking_options', 'find_local_excursions'];
		assert.deepEqual([...tools.keys()], names);
		for (const tool of tools.values()) {
			assert.ok(html.includes(`<code>${tool.name}</code>`));
			assert.ok(htmlText(html).includes(tool.description));
			assert.deepEqual(JSON.parse(JSON.stringify(tool.annotations)), { readOnlyHint: true });
			assert.equal(tool.inputSchema.type, 'object');
			assert.equal(tool.inputSchema.additionalProperties, false);
		}
		assert.ok(html.includes('href="/llms.txt"') && html.includes('href="/llms-full.txt"'));
		const [stay, booking, excursions] = names.map((name) => tools.get(name));
		const topics = ['all', 'location', 'capacity', 'amenities', 'nearby'];
		assert.deepEqual(Array.from(stay.inputSchema.properties.topic.enum), topics);
		assert.equal(stay.inputSchema.required.length, 0);
		assertSchema(stay.outputSchema, await stay.execute({}));
		for (const topic of topics) {
			const result = await stay.execute({ topic });
			assertSchema(stay.outputSchema, result);
			assert.ok(Object.hasOwn(result, topic === 'all' ? 'name' : topic));
			assert.equal(result.source, site + (path || '/'));
		}
		const capacity = await stay.execute({ topic: 'capacity' });
		assert.deepEqual(
			Array.from(capacity.cabins, (cabin) => [cabin.capacity, cabin.bedrooms]),
			[
				[7, 2],
				[4, null]
			]
		);
		assert.equal(capacity.bedroomNote, m.agent_bedroom_note);
		assert.doesNotMatch(capacity.bedroomNote, /Airbnb|Booking\.com/);
		assert.ok(!capacity.cabins[1].rooms.includes(m.room_bedrooms_2));
		const amenities = await stay.execute({ topic: 'amenities' });
		assert.ok(amenities.amenityList.includes(m.amenity_pets));
		assert.ok(amenities.amenityList.includes(m.amenity_parking));
		assert.equal(amenities.amenities, m.home_amenities_desc);

		assert.deepEqual(Object.keys(booking.inputSchema.properties), []);
		const options = await booking.execute();
		assertSchema(booking.outputSchema, options);
		assert.equal(options.source, site + path + '/contact');
		assert.equal(options.message, m.booking_agent_availability);
		const contact = await htmlFor(path + '/contact');
		for (const { url, phone } of options.options) {
			assert.ok(contact.includes(`href="${url}"`));
			if (phone) assert.ok(htmlText(contact).includes(phone));
		}

		assert.deepEqual(Array.from(excursions.inputSchema.required), ['query']);
		assert.equal(excursions.inputSchema.properties.query.maxLength, 120);
		const factory = await excursions.execute({ query: 'Jauja' });
		assertSchema(excursions.outputSchema, factory);
		assert.equal(factory.results[0].name, m.excursion_11_title);
		assert.equal(factory.results[0].booking, m.excursion_booking_tour);
		assert.equal(factory.results[0].town, 'Lago Puelo');
		assert.ok(factory.results[0].categories.includes(m.excursion_filter_rain));
		const found = await excursions.execute({ query: 'RÍO AZUL' });
		assertSchema(excursions.outputSchema, found);
		assert.equal(found.source, site + path + '/paseos');
		assert.ok(
			found.results.some(
				({ name, description }) =>
					name === m.excursion_2_title && description === m.excursion_2_desc
			)
		);
		for (const query of ['', '   ', 'not-a-local-activity', 'a'.repeat(130)]) {
			const empty = await excursions.execute({ query });
			assertSchema(excursions.outputSchema, empty);
			assert.equal(empty.results.length, 0);
			assert.ok(empty.query.length <= 120);
		}
	}
});

test('WebMCP is optional and each registration can fail independently', async () => {
	const data = await webMcpData(await htmlFor('/agents'));
	assert.doesNotThrow(() => runInNewContext(webMcpSource, { document: {}, navigator: {} }));
	assert.doesNotThrow(() =>
		runInNewContext(webMcpSource, { document: { modelContext: {} }, navigator: {} })
	);
	const legacy = await registeredTools(data, { legacy: true, reject: 'get_stay_information' });
	assert.deepEqual([...legacy.keys()], ['get_booking_options', 'find_local_excursions']);
});

test('public agent endpoints return the appropriate media types over local HTTP', async () => {
	const server = await dev({ logLevel: 'silent', server: { host: '127.0.0.1' } });
	try {
		const origin = `http://127.0.0.1:${server.address.port}`;
		for (const locale of locales) {
			const prefix = locale === 'es' ? '' : '/' + locale;
			for (const suffix of [
				'',
				'/about',
				'/contact',
				'/privacy',
				'/agents',
				'/glossary',
				'/paseos',
				'/galeria'
			]) {
				const canonical = prefix + suffix || '/';
				const mirror = canonical === '/' ? '/index.md' : canonical + '.md';
				const direct = await fetch(origin + mirror);
				assert.equal(direct.status, 200, mirror);
				assert.match(direct.headers.get('Content-Type'), /^text\/markdown/);
				assert.equal(direct.headers.get('Link'), `<${site}${canonical}>; rel="canonical"`);
				assert.match(await direct.text(), /\n## Sitemap\n/);
				const html = await fetch(origin + canonical, {
					headers: { Accept: 'text/markdown;q=0, text/html' }
				});
				assert.match(html.headers.get('Content-Type'), /^text\/html/);
			}
		}

		for (const [path, expected] of Object.entries({
			'/llms.txt': 'text/plain',
			'/llms-full.txt': 'text/plain',
			'/agent-home.md': 'text/markdown',
			'/agents': 'text/html',
			'/robots.txt': 'text/plain',
			'/sitemap.xml': 'application/xml'
		})) {
			const response = await fetch(origin + path, { redirect: 'manual' });
			assert.equal(response.status, 200, path);
			assert.equal(response.headers.get('content-type')?.split(';')[0], expected, path);
			const body = await response.text();
			if (expected !== 'text/html') assert.equal(body, await built(path.slice(1)));
		}
	} finally {
		await server.stop();
	}
});

test('WhatsApp inquiries offer optional stay details and an independent chat link', async () => {
	for (const locale of locales) {
		const prefix = locale === 'es' ? '' : '/' + locale;
		const m = JSON.parse(await read(`../messages/${locale}.json`));
		for (const path of [prefix || '/', prefix + '/contact']) {
			const html = await htmlFor(path);
			assert.match(
				html,
				/<a [^>]*id="whatsapp-inquiry-trigger"[^>]*href="https:\/\/wa\.link\/hfh2e3"/
			);
			const dialog = html.match(/<dialog id="whatsapp-inquiry"[^>]*>(.*?)<\/dialog>/s)?.[1];
			assert.ok(dialog, path);
			const direct = dialog.match(/<a [^>]*href="(https:\/\/wa\.me\/\d+)"[^>]*>(.*?)<\/a>/s);
			assert.ok(direct?.[2].includes(m.inquiry_skip));
			assert.ok(dialog.includes(`action="${direct[1]}"`));
			const form = dialog.match(/<form\b.*?<\/form>/s)?.[0];
			assert.ok(form?.includes(m.inquiry_continue));
			assert.doesNotMatch(form, /\brequired\b/);
			assert.match(form, /<input type="text" id="name" autocomplete="name"/);
			for (const field of ['name', 'checkin', 'checkout', 'guests', 'pets', 'note']) {
				assert.ok(form.includes(`id="${field}"`));
				assert.ok(form.includes(m['inquiry_' + field]));
			}
			assert.match(form, /<option\b[^>]*value=""[^>]*>/);
			assert.deepEqual(
				[...form.matchAll(/<option\b[^>]*>(.*?)<\/option>/g)].map(([, text]) => text),
				[m.inquiry_unspecified, m.inquiry_yes, m.inquiry_no]
			);
		}
	}
});

test('each homepage includes one Instagram profile below the weather and before reviews', async () => {
	for (const locale of locales) {
		const home = await htmlFor(locale === 'es' ? '/' : '/' + locale);
		const m = JSON.parse(await read(`../messages/${locale}.json`));
		const aside = home.match(/<aside\b[^>]*>(.*?)<\/aside>/s)?.[1];
		assert.ok(aside?.includes('weather-reserved'));
		assert.equal(home.match(/data-instgrm-permalink=/g)?.length, 1);
		assert.ok(aside.indexOf('weather-reserved') < aside.indexOf('data-instgrm-permalink'));
		assert.ok(aside.includes('href="https://www.instagram.com/ucihuen/"'));
		assert.ok(htmlText(aside).includes(m.instagram_profile));
		assert.ok(home.indexOf('</aside>') < home.indexOf('id="resenas"'));
	}
});

test('localized homepages keep the original video, directions and CDN gallery', async () => {
	for (const locale of locales) {
		const prefix = locale === 'es' ? '' : '/' + locale;
		const home = await htmlFor(prefix || '/');
		const m = JSON.parse(await read('../messages/' + locale + '.json'));
		assert.match(home, /youtube\.com\/embed\/ZwqyXout2Xo\?autoplay=1/);
		assert.ok(home.includes(m.home_directions));
		assert.ok(home.includes(m.home_nearby));
		assert.ok(home.includes('destination_place_id='));
		assert.ok(home.includes(encodeURIComponent(m.home_request_text)));
		for (const anchor of ['cabanas', 'ubicacion', 'consultar'])
			assert.ok(home.includes('id="' + anchor + '"'));
		const gallery = await htmlFor(prefix + '/galeria');
		const photos = new Set(
			[...gallery.matchAll(/ucihuen-2026\/([a-z]+)\.webp/g)].map((match) => match[1])
		);
		assert.equal(photos.size, 15);
		for (const name of photos) assert.ok(m['photo_' + name]);
		assert.ok(home.includes('ucihuen-2026/matrimonial.webp'));
		assert.ok(home.includes('ucihuen-2026/parque.webp'));
	}
});
