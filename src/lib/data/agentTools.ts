import { getMessages, t } from '../messages';

import { interests } from './excursions';

export const excursionCategories = [...interests, 'hiking'];
export const excursionDifficulties = ['easy', 'moderate', 'hard'];
export const inquiryFields = ['checkin', 'checkout', 'guests', 'pets'] as const;

export const stayTopics = ['all', 'location', 'capacity', 'amenities', 'nearby'];

export function getAgentTools(locale: string) {
	const m = getMessages(locale);
	return {
		stay: {
			name: 'get_stay_information',
			title: m.webmcp_stay_tool_title,
			description: m.webmcp_stay_description
		},
		booking: {
			name: 'get_booking_options',
			title: m.webmcp_booking_tool_title,
			description: m.webmcp_booking_description
		},
		excursions: {
			name: 'find_local_excursions',
			title: m.webmcp_excursions_tool_title,
			description: m.webmcp_excursions_description
		},
		inquiry: {
			name: 'prepare_booking_inquiry',
			title: m.webmcp_inquiry_tool_title,
			description: m.webmcp_inquiry_description
		}
	};
}

export function getAgentParameters(locale: string) {
	return {
		stay: 'topic: ' + stayTopics.join(' | '),
		booking: '',
		excursions: t(locale, 'agent_excursion_parameters', {
			categories: excursionCategories.join(' | '),
			difficulties: excursionDifficulties.join(' | ')
		}),
		inquiry: getMessages(locale).agent_inquiry_parameters
	};
}
