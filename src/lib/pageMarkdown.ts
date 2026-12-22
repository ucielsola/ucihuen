import { bookingOptions, MAP_URL, PHONE, SITE_URL } from './config';
import { getAgentTools, stayTopics } from './data/agentTools';
import { excursionInfo, excursions } from './data/excursions';
import { getPhotos } from './data/photos';
import { amenityIcons, getCabins } from './data/stay';
import { sitePageUrl } from './i18n';
import { getMessages, t } from './messages';
import { type sitePages } from './sitePages';

type SitePage = (typeof sitePages)[number];

export function renderPageMarkdown(page: SitePage) {
	const { path, locale, title, description, lastmod } = page;
	const m = getMessages(locale);
	const cabins = getCabins(locale);
	const booking = bookingOptions
		.map(({ name, url, phone }) => `- [${name}](${url})${phone ? ' · ' + phone : ''}`)
		.join('\n');
	let content: string;

	switch (path) {
		case '/':
			content = [
				m.home_intro,
				`## ${m.home_plan_title}\n\n${m.home_plan_body}`,
				`## ${m.nav_cabins}\n\n` +
					cabins
						.map(
							(cabin) =>
								`### ${cabin.title}\n\n${cabin.floors}. ${cabin.rooms.join(', ')}.\n\n[${m.nav_gallery}](${sitePageUrl('/galeria', locale)}#${cabin.id})${cabin.bedrooms === null ? '\n\n' + m.agent_bedroom_note : ''}`
						)
						.join('\n\n'),
				`## ${m.home_map}\n\n${m.faq_location_answer}\n\n${m.home_desc_2_before} ${m.home_desc_2_link}${m.home_desc_2_after}\n\n[${m.home_directions}](${MAP_URL})`,
				`## ${m.home_amenities_title}\n\n${m.home_amenities_desc}\n\n` +
					Object.keys(amenityIcons)
						.map((key) => '- ' + m[key])
						.join('\n'),
				...['pets', 'parking', 'breakfast', 'wifi'].map(
					(key) => `## ${m[`faq_${key}_question`]}\n\n${m[`faq_${key}_answer`]}`
				)
			].join('\n\n');
			break;
		case '/galeria':
			content = [
				m.gallery_meta_description,
				m.gallery_visitor_intro,
				...cabins.map(
					(cabin) =>
						`## ${cabin.title}\n\n${cabin.gallerySubtitle}\n\n[${m.nav_gallery}](${sitePageUrl(path, locale)}#${cabin.id})`
				),
				`## ${m.gallery_ext_heading}\n\n${m.gallery_ext_subtitle}`,
				...getPhotos(locale).map((photo) => `- [${photo.alt}](${photo.modalSrc})`)
			].join('\n\n');
			break;
		case '/paseos':
			content = [
				m.excursions_intro,
				m.excursions_note,
				...excursions.map((item) => {
					const { drive, visit, booking } = excursionInfo(item, m);
					return `## ${m[item.titleKey]}\n\n${m[item.descKey]}\n\n${item.town} · ${m.excursion_drive}: ${drive} · ${m.excursion_duration}: ${visit} · ${m.excursion_reservation}: ${booking}.\n\n[${m.home_directions}](${item.mapsUrl})${item.websiteUrl ? ' · [' + item.town + '](' + item.websiteUrl + ')' : ''}`;
				})
			].join('\n\n');
			break;
		default:
			content = t(locale, `trust_${path.slice(1)}_body`, { phone: PHONE });
	}

	if (path === '/agents') {
		content +=
			'\n\n' +
			Object.values(getAgentTools(locale))
				.map((tool) => `- \`${tool.name}\` — ${tool.description}`)
				.join('\n');
		content +=
			'\n\n' +
			`\`get_stay_information\` — \`topic\`: ${stayTopics.join(', ')}.\n\n[llms.txt](${SITE_URL}/llms.txt) · [llms-full.txt](${SITE_URL}/llms-full.txt)`;
	}
	if (path === '/' || path === '/contact') {
		content += `\n\n## ${m.home_booking}\n\n${m.booking_agent_availability}\n\n${booking}`;
	}

	return `---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(description)}
last_updated: ${lastmod}
---

# ${title}

${content}

## Sitemap

- [Sitemap](${SITE_URL}/sitemap.md)
`;
}
