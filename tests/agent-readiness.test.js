import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { startProductionServer } from './production-server.mjs';
import { registerTools } from '../dist/client/webmcp.js';
import { markdownResponse } from '../src/lib/contentNegotiation.mjs';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const built = (path) => read(`../dist/client/${path}`);
const site = 'https://ucihuen.com.ar';
const expand = (value) =>
	value
		.replace(
			'{address}',
			'Los Coihues entre Los Alerces y Las Lauras, Villa Turística Lago Puelo, Chubut, Argentina'
		)
		.replace('{capacity}', '4');
const locales = ['es', 'en', 'pt'];
const excursionCount = 23;
const homepage = await renderProductionHomepage();
const webMcpSource = homepage.html.match(/<script [^>]*data-webmcp=[^>]*>(.*?)<\/script>/s)[1];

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
	assert.match(notFound.headers.get('Cache-Control'), /no-store/);
});

test('Vercel config preserves Astro-generated homepage and function routing', async () => {
	const config = JSON.parse(await read('../vercel.json'));
	assert.equal(config.trailingSlash, false);
	assert.equal(config.cleanUrls, true);
	const output = JSON.parse(await read('../.vercel/output/config.json'));
	const filesystem = output.routes.findIndex((route) => route.handle === 'filesystem');
	assert.ok(filesystem > 0);
	const negotiation = output.routes.slice(0, filesystem).find((route) => route.has);
	assert.ok(negotiation);
	assert.match(negotiation.dest, /_render/);
	assert.match('/en/contact', new RegExp(negotiation.src));
	assert.doesNotMatch('/agent-data/es.json', new RegExp(negotiation.src));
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
		assert.ok(full.includes(expand(spanish[key])), key);
	}
	assert.match(full, /### Cabaña para 7 personas\n\nDos plantas\. 2 Habitaciones/);
	const fourPersonCabin = full.split('### Cabaña para 4 personas\n\n')[1]?.split('\n## ')[0];
	assert.ok(fourPersonCabin);
	assert.match(
		fourPersonCabin,
		/^Una planta\. 1 Dormitorio, Cocina-Comedor, Living-comedor con 2 camas, Baño\./
	);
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

test('visitor cabin cards and gallery agree, and FAQ and footer keep their localized presentation', async () => {
	const faqTopics = ['location', 'capacity', 'pets', 'wifi', 'booking', 'breakfast', 'parking'];

	for (const locale of locales) {
		const prefix = locale === 'es' ? '' : `/${locale}`;
		const m = JSON.parse(await read(`../messages/${locale}.json`));
		const home = await htmlFor(prefix || '/');
		const gallery = await htmlFor(prefix + '/galeria');
		const homeCard = home.match(/href="[^"]*#cab-2"[^>]*>(.*?)<\/a>/s)?.[1];
		const gallerySubtitle = gallery.match(/<article id="cab-2"[^>]*>.*?<h3[^>]*>(.*?)<\/h3>/s)?.[1];
		assert.ok(homeCard?.includes(m.room_bedrooms_1));
		assert.ok(gallerySubtitle?.startsWith(m.room_bedrooms_1));
		for (const text of [homeCard, gallerySubtitle]) {
			assert.ok(text.includes(m.room_living_beds.replace('{beds}', '2')));
			assert.ok(!text.includes(m.room_bedrooms_2));
		}
		if (locale === 'en') assert.ok(homeCard.includes('Cabin for 4 guests'));

		const questions = [
			...home.matchAll(/<summary class="faq__question\b[^"]*"[^>]*>\s*<span[^>]*>([^<]+)<\/span>/g)
		];
		assert.deepEqual(
			questions.map(([, question]) => question),
			faqTopics.map((key) => m[`faq_${key}_question`])
		);
		for (const topic of faqTopics) {
			assert.ok(
				htmlText(home).includes(expand(m[`faq_${topic}_answer`])),
				`FAQ ${topic} in ${locale}`
			);
		}

		const footerNav = home.match(/<nav class="trust-links\b[^"]*"[^>]*>(.*?)<\/nav>/s)?.[1];
		assert.ok(footerNav);
		assert.deepEqual(
			[...footerNav.matchAll(/href="([^"]+)"/g)].map(([, href]) => href),
			['/about', '/contact', '/privacy', '/glossary'].map((path) => prefix + path)
		);
	}
});

async function webMcpData(html) {
	const source = html.match(
		/<script [^>]*data-webmcp="\/webmcp.js"[^>]*data-source="([^"]+)"/
	)?.[1];
	assert.ok(source, 'built page loads WebMCP with a locale-specific data URL');
	return { source, data: JSON.parse(await built(source.slice(1))) };
}

async function registeredTools({ source, data }) {
	const tools = new Map();
	await registerTools(
		{ registerTool: (tool) => tools.set(tool.name, tool) },
		source,
		async (url) => {
			assert.equal(url, source);
			return { ok: true, json: async () => data };
		}
	);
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
	if (schema.enum) assert.ok(schema.enum.includes(value));
	if (schema.maxLength) assert.ok([...value].length <= schema.maxLength);
	if (schema.minimum) assert.ok(value >= schema.minimum);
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
		const names = [
			'get_stay_information',
			'get_booking_options',
			'find_local_excursions',
			'prepare_booking_inquiry'
		];
		assert.deepEqual([...tools.keys()], names);
		for (const tool of tools.values()) {
			assert.ok(html.includes(`<code>${tool.name}</code>`));
			assert.ok(htmlText(html).includes(tool.description));
			assert.deepEqual(JSON.parse(JSON.stringify(tool.annotations)), { readOnlyHint: true });
			assert.equal(tool.inputSchema.type, 'object');
			assert.equal(tool.inputSchema.additionalProperties, false);
		}
		assert.ok(html.includes('href="/llms.txt"') && html.includes('href="/llms-full.txt"'));
		const [stay, booking, excursions, inquiry] = names.map((name) => tools.get(name));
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
				[4, 1]
			]
		);
		assert.equal(
			capacity.bedroomNote,
			expand(m.agent_bedroom_note).replace('{bedrooms}', '1').replace('{beds}', '2')
		);
		assert.equal(capacity.cabins[1].bedsInLivingDining, 2);
		assert.ok(capacity.cabins[1].rooms.includes(m.room_living_beds.replace('{beds}', '2')));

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

		assert.deepEqual(excursions.inputSchema.required, []);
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
		assert.equal(found.results[0].name, m.excursion_2_title);
		for (const query of ['senderismo', 'hiking', 'trilhas']) {
			const result = excursions.execute({ query });
			assert.ok(result.results.length > 0);
			assert.ok(result.results.every(({ categoryIds }) => categoryIds.includes('hiking')));
		}
		for (const query of ['paseo con niños', 'outings with kids', 'passeio com crianças']) {
			const result = excursions.execute({ query });
			assert.ok(result.results.length > 0);
			assert.ok(result.results.every(({ familyFriendly }) => familyFriendly === null));
			assert.ok(result.note.includes(m.agent_excursion_family));
		}
		for (const query of ['con perro', 'with dog', 'com cachorro']) {
			assert.deepEqual(excursions.execute({ query }).results, []);
		}
		const short = excursions.execute({ category: 'nature', maxVisitMinutes: 60, families: true });
		assert.ok(short.results.length > 0);
		assert.ok(
			short.results.every(
				({ categoryIds, visitMinutes, isOpen, petsAllowed }) =>
					categoryIds.includes('nature') &&
					visitMinutes.max <= 60 &&
					isOpen === null &&
					petsAllowed === null
			)
		);
		assert.notEqual(short.results[0].drive, short.results[0].visit);
		assert.deepEqual(excursions.execute({ difficulty: 'easy' }).results, []);
		assert.deepEqual(excursions.execute({ pets: false }).results, []);
		assert.deepEqual(excursions.execute({ query: 'not-a-local-activity' }).results, []);
		assert.equal(excursions.execute({ query: '   ' }).results.length, 6);
		for (const invalid of [
			{ query: 'a'.repeat(121) },
			{ category: 'unsupported' },
			{ maxVisitMinutes: 0 },
			{ families: 'true' }
		]) {
			assert.equal(excursions.execute(invalid).error, m.agent_invalid_arguments);
		}
		assert.equal(stay.execute({ topic: 'unknown' }).error, m.agent_invalid_arguments);
		assert.equal(booking.execute(null).error, m.agent_invalid_arguments);
		assert.equal(options.options.find(({ name }) => name === 'Airbnb').cabinCapacity, 4);

		const year = new Date().getUTCFullYear() + 2;
		const fields = { checkin: `${year}-10-15`, checkout: `${year}-10-18`, guests: 6, pets: false };
		assertSchema(inquiry.inputSchema, fields);
		const originalFetch = globalThis.fetch;
		let draft;
		try {
			globalThis.fetch = () => assert.fail('Draft must not initiate a network request');
			draft = inquiry.execute(fields);
		} finally {
			globalThis.fetch = originalFetch;
		}
		assertSchema(inquiry.outputSchema, draft);
		assert.equal(draft.status, 'ready');
		assert.deepEqual(draft.missing, []);
		const draftUrl = new URL(draft.url);
		assert.equal(draftUrl.host, 'wa.me');
		assert.equal(draftUrl.searchParams.get('text'), draft.summary);
		assert.ok(draft.summary.includes(m.inquiry_no));
		assert.ok(draft.summary.includes(m.inquiry_greeting));
		const partial = inquiry.execute({ guests: 4, pets: true });
		assert.equal(partial.status, 'incomplete');
		assert.deepEqual(partial.missing, ['checkin', 'checkout']);
		assert.ok(partial.summary.includes(m.inquiry_yes));
		assert.equal(new URL(inquiry.execute().url).search, '');
		for (const invalid of [
			{ ...fields, checkin: `${year}-02-30` },
			{ ...fields, checkout: fields.checkin },
			{ ...fields, checkout: `${year}-10-14` },
			{ checkin: '2000-01-01' },
			{ checkout: '2000-01-02' },
			{ guests: 8 },
			{ guests: 0 },
			{ guests: 2.5 },
			{ guests: '4' },
			{ pets: 'true' },
			{ checkin: 'tomorrow' },
			{ surprise: true }
		]) {
			const outcome = inquiry.execute(invalid);
			assertSchema(inquiry.outputSchema, outcome);
			assert.ok(outcome.error);
			if (outcome.url) assert.equal(new URL(outcome.url).search, '');
		}
	}
});

test('WebMCP bootstrap is optional, waits for asynchronous registration and tolerates partial failure', async (t) => {
	const { source, data } = await webMcpData(await htmlFor('/agents'));
	let moduleLoads = 0;
	const script = webMcpSource.replace('import(webmcp)', 'loadModule(webmcp)');
	const loadModule = async (path) => {
		assert.equal(path, '/webmcp.js');
		moduleLoads++;
		return { registerTools: (context, endpoint) => registerTools(context, endpoint, fetchData) };
	};
	let finishFetch;
	const fetchData = (url) => {
		assert.equal(url, source);
		return new Promise((resolve) => {
			finishFetch = resolve;
		});
	};
	const page = { currentScript: { dataset: { webmcp: '/webmcp.js', source } } };
	runInNewContext(script, { document: page, navigator: {}, loadModule });
	assert.equal(moduleLoads, 0);
	let ready;
	const names = [];
	const warn = t.mock.method(console, 'warn', () => {});
	const context = {
		waitForToolsUntil(promise) {
			ready = promise;
		},
		async registerTool(tool) {
			if (tool.name === 'get_stay_information') throw new Error('registration rejected');
			names.push(tool.name);
		}
	};
	runInNewContext(script, {
		document: { ...page, modelContext: {} },
		navigator: { modelContext: context },
		loadModule
	});
	assert.equal(typeof ready.then, 'function');
	await new Promise(setImmediate);
	assert.deepEqual(names, []);
	finishFetch({ ok: true, json: async () => data });
	await ready;
	assert.deepEqual(names, [
		'get_booking_options',
		'find_local_excursions',
		'prepare_booking_inquiry'
	]);
	assert.equal(warn.mock.callCount(), 1);

	for (const load of [
		async () => ({ ok: false, status: 503 }),
		async () => {
			throw new Error('network down');
		},
		async () => ({
			ok: true,
			json: async () => {
				throw new Error('invalid JSON');
			}
		})
	]) {
		await assert.rejects(
			registerTools({ registerTool: () => assert.fail('registered on failed load') }, source, load)
		);
	}
});

test('public agent endpoints return the appropriate media types over local HTTP', async () => {
	const server = await startProductionServer();
	try {
		const { origin } = server;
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
				for (const accept of [
					'text/html',
					'TEXT/MARKDOWN;q=0',
					'text/markdown;q=0.000, text/html',
					'text/*'
				]) {
					const html = await fetch(origin + canonical, { headers: { Accept: accept } });
					assert.equal(html.status, 200, canonical);
					assert.match(html.headers.get('Content-Type'), /^text\/html/);
					assert.match(html.headers.get('Vary'), /Accept/i);
					await html.text();
				}
				for (const accept of [
					'text/markdown',
					'text/html, TEXT/MARKDOWN; charset=utf-8;q=0.9',
					'text/markdown;q=1.000'
				]) {
					const negotiated = await fetch(origin + canonical, { headers: { Accept: accept } });
					assert.equal(negotiated.status, 200, canonical);
					assert.match(negotiated.headers.get('Content-Type'), /^text\/markdown/);
					assert.match(negotiated.headers.get('Vary'), /Accept/i);
					assert.match(negotiated.headers.get('Cache-Control'), /no-store/);
					assert.match(await negotiated.text(), /\n## Sitemap\n/);
				}
				assert.match((await fetch(origin + canonical)).headers.get('Content-Type'), /^text\/html/);
				if (!suffix) {
					const { data } = await webMcpData(await htmlFor(canonical));
					const schemas = [
						...(await htmlFor(canonical)).matchAll(
							/<script type="application\/ld\+json">(.*?)<\/script>/gs
						)
					];
					const schema = schemas
						.map(([, json]) => JSON.parse(json))
						.find((item) => item['@type'] === 'LodgingBusiness');
					assert.deepEqual(
						schema.amenityFeature.map(({ name }) => name),
						data.agentSiteData.stay.amenityList
					);
					assert.equal(schema.address.streetAddress, data.agentSiteData.stay.address.streetAddress);
					const [large, small] = schema.containsPlace;
					for (const [index, room] of [large, small].entries()) {
						const cabin = data.agentSiteData.stay.cabins[index];
						assert.equal(room.occupancy.maxValue, cabin.capacity);
						assert.equal(room.numberOfBedrooms, cabin.bedrooms);
						assert.equal(room.description, cabin.rooms.join(' · '));
						assert.ok(
							(await (await fetch(origin + mirror)).text()).includes(cabin.rooms.join(', '))
						);
					}
					assert.equal(large.sameAs, undefined);
					assert.equal(
						small.sameAs,
						data.agentSiteData.booking.options.find(({ name }) => name === 'Airbnb').url
					);
				}
			}
		}

		for (const [path, expected] of Object.entries({
			'/llms.txt': 'text/plain',
			'/llms-full.txt': 'text/plain',
			'/agent-home.md': 'text/markdown',
			'/agents': 'text/html',
			'/robots.txt': 'text/plain',
			'/sitemap.xml': 'application/xml',
			'/sitemap.md': 'text/markdown',
			'/contact.md': 'text/markdown',
			'/webmcp.js': 'application/javascript',
			'/booking-inquiry.js': 'application/javascript',
			...Object.fromEntries(
				locales.map((locale) => [`/agent-data/${locale}.json`, 'application/json'])
			)
		})) {
			const response = await fetch(origin + path, { redirect: 'manual' });
			assert.equal(response.status, 200, path);
			assert.equal(response.headers.get('content-type')?.split(';')[0], expected, path);
			const body = await response.text();
			if (expected !== 'text/html' && path !== '/contact.md')
				assert.equal(body, await built(path.slice(1)));
		}
	} finally {
		server.close();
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
