const modelContext = document.modelContext ?? navigator.modelContext;
if (typeof modelContext?.registerTool === 'function') {
	void (async () => {
		const response = await fetch(document.currentScript.dataset.source);
		if (!response.ok) return;
		const { agentSiteData, tools, stayTopics } = await response.json();
		const string = { type: 'string' };
		const url = { type: 'string', format: 'uri' };
		const list = (items) => ({ type: 'array', items });
		const object = (properties, required = Object.keys(properties)) => ({
			type: 'object',
			properties,
			required,
			additionalProperties: false
		});
		const { stay, booking, excursions, excursionsSource } = agentSiteData;
		const capacity = {
			capacity: stay.capacity,
			cabins: stay.cabins,
			bedroomNote: stay.bedroomNote
		};
		const amenities = { amenities: stay.amenities, amenityList: stay.amenityList };
		const stayByTopic = {
			location: { location: stay.location },
			capacity,
			amenities,
			nearby: { nearby: stay.nearby }
		};
		const definitions = [
			{
				...tools.stay,
				inputSchema: object({ topic: { type: 'string', enum: stayTopics } }, []),
				outputSchema: object(
					{
						source: url,
						name: string,
						location: string,
						capacity: list(string),
						cabins: list(
							object({
								title: string,
								capacity: { type: 'integer' },
								bedrooms: { type: ['integer', 'null'] },
								floors: string,
								rooms: list(string)
							})
						),
						bedroomNote: string,
						amenities: string,
						amenityList: list(string),
						nearby: string
					},
					['source']
				),
				execute: ({ topic = 'all' } = {}) =>
					stayTopics.includes(topic) && topic !== 'all'
						? { source: stay.source, ...stayByTopic[topic] }
						: stay
			},
			{
				...tools.booking,
				inputSchema: object({}),
				outputSchema: object({
					source: url,
					message: string,
					options: list(object({ name: string, url, phone: string }, ['name', 'url']))
				}),
				execute: () => booking
			},
			{
				...tools.excursions,
				inputSchema: object({ query: { type: 'string', minLength: 1, maxLength: 120 } }),
				outputSchema: object({
					source: url,
					query: string,
					results: list(
						object({
							name: string,
							description: string,
							town: string,
							drive: string,
							visit: string,
							booking: string,
							categories: list(string),
							directions: url,
							website: { type: ['string', 'null'], format: 'uri' }
						})
					)
				}),
				execute: ({ query } = {}) => {
					const search = typeof query === 'string' ? [...query.trim()].slice(0, 120).join('') : '';
					const normalize = (value) =>
						value
							.normalize('NFD')
							.replace(/\p{Diacritic}/gu, '')
							.toLocaleLowerCase();
					const term = normalize(search);
					const results = term
						? excursions.filter((excursion) =>
								normalize(
									[
										excursion.name,
										excursion.town,
										excursion.description,
										...excursion.categories
									].join(' ')
								).includes(term)
							)
						: [];
					return { source: excursionsSource, query: search, results };
				}
			}
		];

		for (const tool of definitions) {
			try {
				await modelContext.registerTool({ ...tool, annotations: { readOnlyHint: true } });
			} catch {
				// A rejected registration should leave the other tools and HTML available.
			}
		}
	})().catch(() => {});
}
