import { bookingOptions, MAP_URL, PHONE, SITE_URL } from './config';
import { getAgentParameters, getAgentTools } from './data/agentTools';
import { excursionInfo, excursions } from './data/excursions';
import { getPhotos } from './data/photos';
import { getStay } from './data/stay';
import { sitePageUrl } from './i18n';
import { getMessages, t } from './messages';
import { type sitePages } from './sitePages';

type SitePage = (typeof sitePages)[number];

export function renderPageMarkdown(page: SitePage) {
	const { path, locale, title, description, lastmod } = page;
	const m = getMessages(locale);
	const stay = getStay(locale);
	const cabins = stay.cabins;
	const booking = bookingOptions
		.map(
			({ name, url, phone, cabinCapacity }) =>
				`- [${cabinCapacity ? t(locale, 'booking_airbnb_scope', { capacity: cabinCapacity }) : name}](${url})${phone ? ' · ' + phone : ''}`
		)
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
								`### ${cabin.title}\n\n${cabin.floors}. ${cabin.rooms.join(', ')}.\n\n[${m.nav_gallery}](${sitePageUrl('/galeria', locale)}#${cabin.id})`
						)
						.join('\n\n'),
				`## ${m.home_map}\n\n${stay.location}\n\n${stay.nearby}\n\n[${m.home_directions}](${MAP_URL})`,
				`## ${m.home_amenities_title}\n\n${stay.amenities}\n\n` +
					stay.amenityList.map((name) => '- ' + name).join('\n'),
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
		const params = getAgentParameters(locale);
		content +=
			'\n\n' +
			Object.entries(getAgentTools(locale))
				.map(([key, tool]) => `- \`${tool.name}\` — ${tool.description} ${params[key]}`.trimEnd())
				.join('\n');
		content += `\n\n[llms.txt](${SITE_URL}/llms.txt) · [llms-full.txt](${SITE_URL}/llms-full.txt)`;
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
