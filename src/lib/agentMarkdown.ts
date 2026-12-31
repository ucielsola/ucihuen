import {
	AIRBNB_URL,
	airbnbCabinCapacity,
	bookingOptions,
	BOOKING_URL,
	lodgingAddressText,
	MAP_URL,
	PARK_URL
} from './config';
import { excursionInfo, excursions } from './data/excursions';
import { getStay } from './data/stay';
import { sitePageUrl } from './i18n';
import { getMessages, t } from './messages';

const m = getMessages('es');
const { cabins, location, amenities, amenityList } = getStay('es');
const title = '# Cabañas Ucihuen';
const capacities = cabins.map(({ capacity }) => capacity).sort((a, b) => a - b);
const summary = `> Alquiler de cabañas para ${capacities.join(' y ')} personas en Lago Puelo, Chubut, Patagonia Argentina.`;
const parkDistance = `${m.home_desc_2_before} ${m.home_desc_2_link}.`;
const bookingNote = `Los precios y la disponibilidad se consultan para las fechas y el número de huéspedes en los canales de reserva. El sitio no publica tarifas ni un calendario propio y no confirma reservas. El anuncio de Airbnb enlazado corresponde a la cabaña para ${airbnbCabinCapacity} personas.`;
const bookingLinks = bookingOptions
	.map(
		({ name, url, phone, cabinCapacity }) =>
			`- [${cabinCapacity ? t('es', 'booking_airbnb_scope', { capacity: cabinCapacity }) : name}](${url}): ${phone ? `Consultas y reservas directas al ${phone}.` : 'Consultar fechas y tarifas en el anuncio.'}`
	)
	.join('\n');
const languages = `- [Español](${sitePageUrl('/')}): Alojamiento, comodidades y preguntas frecuentes.
- [English](${sitePageUrl('/', 'en')}): Cabin information, amenities, and FAQs.
- [Português](${sitePageUrl('/', 'pt')}): Informações das cabanas, comodidades e perguntas frequentes.`;

export const llmsMarkdown = `${title}

${summary}

${location} ${parkDistance} Para tarifas y disponibilidad, consultá los canales de reserva. Las herramientas WebMCP son de solo lectura.

## Información para asistentes

- [Referencia completa](${sitePageUrl('/llms-full.txt')}): Cabañas, comodidades, ubicación, paseos, reservas y preguntas frecuentes en Markdown.
- [Resumen del alojamiento](${sitePageUrl('/agent-home.md')}): Versión Markdown de la información principal de la portada en español.
- [Recursos para agentes](${sitePageUrl('/agents')}): Herramientas WebMCP, parámetros y límites.

## Páginas para visitantes

${languages}
- [Galería](${sitePageUrl('/galeria')}): Fotos de las cabañas y del predio.
- [Paseos](${sitePageUrl('/paseos')}): ${excursions.length} excursiones con indicaciones y enlaces a destinos.
- [Contacto](${sitePageUrl('/contact')}): Dirección y consultas directas.

## Reservas

- [Canales de reserva](${sitePageUrl('/contact.md')}): Enlaces oficiales de Booking.com, Airbnb y WhatsApp.

## Optional

- [Mapa del sitio Markdown](${sitePageUrl('/sitemap.md')}): Índice de documentos en español, inglés y portugués.
- [Mapa del sitio XML](${sitePageUrl('/sitemap.xml')}): Páginas canónicas en español, inglés y portugués.
`;

const cabinSections = cabins
	.map(
		({ id, title, floors, rooms }) => `### ${title}

${floors}. ${rooms.join(', ')}. [Ver fotos](${sitePageUrl('/galeria')}#${id}).
`
	)
	.join('\n');

const excursionSections = [...excursions]
	.sort((a, b) => a.id - b.id)
	.map((item) => {
		const { id, titleKey, descKey, mapsUrl, websiteUrl, town } = item;
		const { drive, visit, booking } = excursionInfo(item, m);
		return `### ${id}. ${m[titleKey]}

${m[descKey]}

- ${town} · ${m.excursion_drive}: ${drive} · ${m.excursion_duration}: ${visit} · ${m.excursion_reservation}: ${booking}
- [Cómo llegar](${mapsUrl})${websiteUrl ? `\n- [Información del destino](${websiteUrl})` : ''}
`;
	})
	.join('\n');

const faq = ['pets', 'parking', 'breakfast', 'wifi']
	.map((topic) => `### ${m[`faq_${topic}_question`]}\n\n${m[`faq_${topic}_answer`]}\n`)
	.join('\n');

export const llmsFullMarkdown = `${title}

${summary}

${location} El alojamiento está en la Comarca Andina del Paralelo 42°, cerca de El Bolsón y El Hoyo.

## Cabañas

${cabinSections}
## Comodidades

${amenities}

Equipamiento y servicios publicados:

${amenityList.map((name) => `- ${name}`).join('\n')}

## Ubicación y acceso

${parkDistance}

- [Cómo llegar a Cabañas Ucihuen](${MAP_URL}): Buscá ${lodgingAddressText}.
- [Acceso al Parque Nacional Lago Puelo](${PARK_URL}/horarios-como-llegar): Información de Parques Nacionales sobre el acceso por la Ruta Provincial 16.

## Paseos y excursiones

La [guía de paseos](${sitePageUrl('/paseos')}) reúne ${excursions.length} destinos. ${m.excursions_note}

${excursionSections}
## Tarifas, reservas y contacto

${bookingNote}

${bookingLinks}
- [Contacto del alojamiento](${sitePageUrl('/contact')}): Dirección y canales oficiales.

## Reseñas de huéspedes

La [portada](${sitePageUrl('/')}#resenas) muestra reseñas de [Booking.com](${BOOKING_URL}#tab-reviews) y [Airbnb](${AIRBNB_URL}), y puede sumar reseñas de Google cuando están disponibles. Consultá los anuncios o la [ficha en Google Maps](${MAP_URL}) para leer las reseñas en su fuente.

## Preguntas frecuentes

${faq}
## Idiomas y documentación

${languages}
- [Recursos para agentes](${sitePageUrl('/agents')}): Herramientas WebMCP de solo lectura para consultar datos publicados, canales de reserva y paseos, y preparar un borrador de WhatsApp que el visitante puede revisar y enviar.
`;

export const agentHomeMarkdown = `${title}

${summary}

## Alojamiento

${location} ${parkDistance}

${cabins.map((cabin) => `- ${cabin.title}. ${cabin.floors}. ${cabin.rooms.join(', ')}.`).join('\n')}

${amenities}

${m.faq_pets_answer}

## Consultas y reservas

${bookingNote}

${bookingLinks}

## Más información

- [Fotos de las cabañas](${sitePageUrl('/galeria')})
- [Paseos recomendados](${sitePageUrl('/paseos')})
- [Información ampliada](${sitePageUrl('/llms-full.txt')})
- [Recursos para agentes](${sitePageUrl('/agents')})
`;
