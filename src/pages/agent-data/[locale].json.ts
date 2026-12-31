import type { APIRoute, GetStaticPaths } from 'astro';
import { bookingOptions, WHATSAPP_CHAT_URL } from '../../lib/config';
import {
	excursionCategories,
	excursionDifficulties,
	getAgentTools,
	inquiryFields,
	stayTopics
} from '../../lib/data/agentTools';
import { excursionInfo, excursionMinutes, excursions } from '../../lib/data/excursions';
import { getStay, maxCabinCapacity } from '../../lib/data/stay';
import { locales, sitePageUrl } from '../../lib/i18n';
import { getMessages, t } from '../../lib/messages';

export const getStaticPaths: GetStaticPaths = () =>
	locales.map((locale) => ({ params: { locale } }));

export const GET: APIRoute = ({ params }) => {
	const locale = params.locale!;
	const m = getMessages(locale);
	const stay = getStay(locale);
	const agentSiteData = {
		stay: {
			...stay,
			cabins: stay.cabins.map(
				({ title, capacity, bedrooms, bedsInLivingDining, floors, rooms }) => ({
					title,
					capacity,
					bedrooms,
					bedsInLivingDining,
					floors,
					rooms
				})
			)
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
			categoryIds: [
				...excursion.interests,
				...(excursion.tags.some((tag) => ['trails', 'trekking'].includes(tag)) ? ['hiking'] : [])
			],
			directions: excursion.mapsUrl,
			website: excursion.websiteUrl,
			visitMinutes: excursionMinutes(excursion.visit),
			difficulty: null,
			familyFriendly: null,
			petsAllowed: null,
			isOpen: null
		})),
		inquiry: {
			locale,
			maxCabinCapacity,
			chat: WHATSAPP_CHAT_URL,
			greeting: m.inquiry_greeting,
			labels: Object.fromEntries(inquiryFields.map((key) => [key, m[`inquiry_${key}`]])),
			yes: m.inquiry_yes,
			no: m.inquiry_no,
			incomplete: m.agent_inquiry_incomplete,
			ready: m.agent_inquiry_ready,
			dateError: m.agent_inquiry_date_error,
			capacityError: t(locale, 'agent_inquiry_capacity_error', { capacity: maxCabinCapacity })
		}
	};

	return Response.json({
		agentSiteData,
		tools: getAgentTools(locale),
		stayTopics,
		excursionCategories,
		excursionDifficulties,
		messages: {
			invalid: m.agent_invalid_arguments,
			note: m.excursions_note,
			browse: m.agent_excursion_browse,
			none: m.agent_excursion_none,
			family: m.agent_excursion_family,
			unknown: m.agent_excursion_unknown
		}
	});
};
