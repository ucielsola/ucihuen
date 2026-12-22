import { bookingOptions } from '../../lib/config';
import { getAgentTools, stayTopics } from '../../lib/data/agentTools';
import { excursionInfo, excursions } from '../../lib/data/excursions';
import { amenityIcons, getCabins } from '../../lib/data/stay';
import { sitePageUrl } from '../../lib/i18n';
import { getMessages } from '../../lib/messages';

import type { APIRoute, GetStaticPaths } from 'astro';
import { locales } from '../../lib/i18n';

export const getStaticPaths: GetStaticPaths = () =>
	locales.map((locale) => ({ params: { locale } }));

export const GET: APIRoute = ({ params }) => {
	const locale = params.locale!;
	const m = getMessages(locale);
	const tools = getAgentTools(locale);
	const cabins = getCabins(locale);

	const agentSiteData = {
		stay: {
			name: 'Cabañas Ucihuen',
			source: sitePageUrl('/', locale),
			location: m.faq_location_answer,
			capacity: cabins.map((cabin) => cabin.title),
			cabins: cabins.map(({ title, capacity, bedrooms, floors, rooms }) => ({
				title,
				capacity,
				bedrooms,
				floors,
				rooms
			})),
			bedroomNote: m.agent_bedroom_note,
			amenities: m.home_amenities_desc,
			amenityList: Object.keys(amenityIcons).map((key) => m[key]),
			nearby: `${m.home_desc_2_before} ${m.home_desc_2_link}${m.home_desc_2_after}`
		},
		booking: {
			source: sitePageUrl('/contact', locale),
			message: m.booking_agent_availability,
			options: bookingOptions
		},
		excursionsSource: sitePageUrl('/paseos', locale),
		excursions: excursions.map((excursion) => ({
			name: m[excursion.titleKey],
			description: m[excursion.descKey],
			town: excursion.town,
			...excursionInfo(excursion, m),
			categories: [
				...new Set([
					...excursion.tagKeys.map((key) => m[key]),
					...excursion.interests.map((key) => m[`excursion_filter_${key}`])
				])
			],
			directions: excursion.mapsUrl,
			website: excursion.websiteUrl
		}))
	};

	return Response.json({ agentSiteData, tools, stayTopics });
};
