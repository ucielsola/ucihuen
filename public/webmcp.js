import { inquiryMessage, isDate, localDay } from './booking-inquiry.js';

const string = { type: 'string' };
const url = { type: 'string', format: 'uri' };
const integer = { type: 'integer' };
const nullableBoolean = { type: ['boolean', 'null'] };
const list = (items) => ({ type: 'array', items });
const object = (properties, required = Object.keys(properties)) => ({
	type: 'object',
	properties,
	required,
	additionalProperties: false
});

const normalize = (value) =>
	value
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();
const tokens = (value) => normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];

const stopWords = new Set(
	'de del da do das dos el la los las o a em en para por al the in at of near perto un una um uma que se y e and com con with passeio passeios paseo paseos trip trips outing outings'.split(
		' '
	)
);
const hiking = new Set(
	'senderismo trek trekking hiking senderos sendero trails trail trilha trilhas caminhada caminhadas'.split(
		' '
	)
);
const family = new Set(
	'nino ninos nina ninas chicos chicas peques crianca criancas kids child children familia familias family families'.split(
		' '
	)
);
const pets = new Set(
	'perro perros perra perras mascota mascotas pet pets dog dogs cao caes cachorro cachorros animal animais'.split(
		' '
	)
);

function searchExcursions(data, input) {
	const { excursions, excursionsSource: source } = data.agentSiteData;
	const { messages } = data;
	const { query = '', category, difficulty, maxVisitMinutes } = input;
	const terms = [...new Set(tokens(query))].filter((word) => !stopWords.has(word));
	const wantsFamilies = input.families ?? terms.some((term) => family.has(term));
	const wantsPets = input.pets ?? terms.some((term) => pets.has(term));
	const wantsHiking = terms.some((term) => hiking.has(term));
	const keywords = terms.filter(
		(word) => !family.has(word) && !pets.has(word) && !hiking.has(word)
	);
	const results = [];
	for (const excursion of excursions) {
		if (category && !excursion.categoryIds.includes(category)) continue;
		if (wantsHiking && !excursion.categoryIds.includes('hiking')) continue;
		if (wantsFamilies && !excursion.categoryIds.includes('family')) continue;
		if (input.pets !== undefined || wantsPets) {
			if (excursion.petsAllowed !== wantsPets) continue;
		}
		if (difficulty && excursion.difficulty !== difficulty) continue;
		if (
			maxVisitMinutes &&
			(!excursion.visitMinutes || excursion.visitMinutes.max > maxVisitMinutes)
		)
			continue;

		const title = tokens(excursion.name);
		const place = tokens(excursion.town);
		const other = tokens([excursion.description, ...excursion.categories].join(' '));
		const scores = keywords.map((word) =>
			title.includes(word) ? 8 : place.includes(word) ? 4 : other.includes(word) ? 2 : 0
		);
		if (scores.includes(0)) continue;
		const exact = keywords.length && title.join(' ').includes(keywords.join(' '));
		results.push({
			excursion,
			score: scores.reduce((sum, value) => sum + value, 0) + (exact ? 10 : 0)
		});
	}
	const browsing = !terms.length && Object.keys(input).every((key) => key === 'query');
	const matches = results.sort((a, b) => b.score - a.score).map(({ excursion }) => excursion);
	const note = [
		!matches.length && (input.pets !== undefined || wantsPets || difficulty)
			? messages.unknown
			: !matches.length
				? messages.none
				: browsing
					? messages.browse
					: '',
		wantsFamilies ? messages.family : '',
		messages.note
	]
		.filter(Boolean)
		.join(' ');
	return { source, query: query.trim(), results: browsing ? matches.slice(0, 6) : matches, note };
}

function draftInquiry(input, source, config) {
	const { checkin, checkout, guests } = input;
	const today = localDay.format(new Date());
	if (
		(checkin !== undefined && (!isDate(checkin) || checkin < today)) ||
		(checkout !== undefined && (!isDate(checkout) || checkout <= (checkin ?? today)))
	)
		return { source, error: config.dateError };
	if (guests > config.maxCabinCapacity)
		return { source, error: config.capacityError, url: config.chat };

	const missing = Object.keys(config.labels).filter((key) => !Object.hasOwn(input, key));
	const fields = Object.entries(config.labels)
		.filter(([key]) => Object.hasOwn(input, key))
		.map(([key, label]) => ({
			label,
			value: key === 'pets' ? (input.pets ? config.yes : config.no) : String(input[key]),
			date: key === 'checkin' || key === 'checkout'
		}));
	const summary = inquiryMessage(config.locale, config.greeting, fields);
	return {
		source,
		status: missing.length ? 'incomplete' : 'ready',
		missing,
		summary,
		url: summary ? config.chat + '?text=' + encodeURIComponent(summary) : config.chat,
		message: missing.length ? config.incomplete : config.ready
	};
}

function validInput({ properties }, args) {
	return (
		args !== null &&
		typeof args === 'object' &&
		!Array.isArray(args) &&
		Object.entries(args).every(([key, value]) => {
			if (!Object.hasOwn(properties, key)) return false;
			const rule = properties[key];
			if (rule.type === 'integer') return Number.isSafeInteger(value) && value >= rule.minimum;
			if (typeof value !== rule.type) return false;
			if (rule.enum && !rule.enum.includes(value)) return false;
			return rule.maxLength === undefined || [...value].length <= rule.maxLength;
		})
	);
}

function definitions(data) {
	const { agentSiteData, tools, stayTopics, excursionCategories, excursionDifficulties } = data;
	const { stay, booking, excursionsSource, inquiry } = agentSiteData;
	const capacity = { capacity: stay.capacity, cabins: stay.cabins, bedroomNote: stay.bedroomNote };
	const amenities = { amenities: stay.amenities, amenityList: stay.amenityList };
	const stayByTopic = {
		location: { location: stay.location, address: stay.address, map: stay.map },
		capacity,
		amenities,
		nearby: { nearby: stay.nearby }
	};
	const stayFields = {
		source: url,
		name: string,
		location: string,
		address: object({
			streetAddress: string,
			addressLocality: string,
			addressRegion: string,
			postalCode: string,
			addressCountry: string
		}),
		map: url,
		capacity: list(string),
		cabins: list(
			object(
				{
					title: string,
					capacity: integer,
					bedrooms: { type: ['integer', 'null'] },
					bedsInLivingDining: integer,
					floors: string,
					rooms: list(string)
				},
				['title', 'capacity', 'bedrooms', 'floors', 'rooms']
			)
		),
		bedroomNote: string,
		amenities: string,
		amenityList: list(string),
		nearby: string
	};
	const excursion = object({
		name: string,
		description: string,
		town: string,
		drive: string,
		visit: string,
		booking: string,
		categories: list(string),
		categoryIds: list(string),
		directions: url,
		website: { ...url, type: ['string', 'null'] },
		visitMinutes: { ...object({ min: integer, max: integer }), type: ['object', 'null'] },
		difficulty: { type: ['string', 'null'] },
		familyFriendly: nullableBoolean,
		petsAllowed: nullableBoolean,
		isOpen: nullableBoolean
	});
	const positiveInteger = { ...integer, minimum: 1 };
	const date = { ...string, format: 'date', maxLength: 10 };
	return [
		{
			...tools.stay,
			source: stay.source,
			inputSchema: object({ topic: { ...string, enum: stayTopics } }, []),
			outputSchema: object({ ...stayFields, error: string }, ['source']),
			execute: ({ topic = 'all' }) =>
				topic === 'all' ? stay : { source: stay.source, ...stayByTopic[topic] }
		},
		{
			...tools.booking,
			source: booking.source,
			inputSchema: object({}),
			outputSchema: object(
				{
					source: url,
					message: string,
					error: string,
					options: list(
						object({ name: string, url, phone: string, cabinCapacity: integer }, ['name', 'url'])
					)
				},
				['source']
			),
			execute: () => booking
		},
		{
			...tools.excursions,
			source: excursionsSource,
			inputSchema: object(
				{
					query: { ...string, maxLength: 120 },
					category: { ...string, enum: excursionCategories },
					difficulty: { ...string, enum: excursionDifficulties },
					maxVisitMinutes: positiveInteger,
					families: {
						type: 'boolean',
						description: 'Use true for editorial family ideas that guests should verify.'
					},
					pets: {
						type: 'boolean',
						description: 'Only return destinations with a verified policy matching this value.'
					}
				},
				[]
			),
			outputSchema: object(
				{ source: url, error: string, query: string, results: list(excursion), note: string },
				['source']
			),
			execute: (input) => searchExcursions(data, input)
		},
		{
			...tools.inquiry,
			source: booking.source,
			inputSchema: object(
				{
					checkin: date,
					checkout: date,
					guests: positiveInteger,
					pets: { type: 'boolean' }
				},
				[]
			),
			outputSchema: object(
				{
					source: url,
					error: string,
					status: { ...string, enum: ['ready', 'incomplete'] },
					missing: list(string),
					summary: string,
					url,
					message: string
				},
				['source']
			),
			execute: (input) => draftInquiry(input, booking.source, inquiry)
		}
	];
}

export async function registerTools(modelContext, source, load = fetch) {
	const response = await load(source, { signal: AbortSignal.timeout(7500) });
	if (!response.ok) throw new Error(`Agent data returned HTTP ${response.status}`);
	const data = await response.json();
	await Promise.allSettled(
		definitions(data).map(async ({ source, execute, ...tool }) => {
			await modelContext.registerTool({
				...tool,
				annotations: { readOnlyHint: true },
				execute: (args = {}) =>
					validInput(tool.inputSchema, args)
						? execute(args)
						: { source, error: data.messages.invalid }
			});
		})
	).then((results) => {
		for (const result of results) {
			if (result.status === 'rejected')
				console.warn('Ucihuen WebMCP tool registration failed', result.reason);
		}
	});
}
