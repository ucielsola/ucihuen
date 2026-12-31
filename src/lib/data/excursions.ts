import { PARK_URL, UCIHUEN_PLACE_ID } from '../config';

export const interests = [
	'nature',
	'beach',
	'food',
	'family',
	'adventure',
	'culture',
	'rain'
] as const;

interface Destination {
	id: number;
	town: string;
	interests: (typeof interests)[number][];
	tags: string[];
	image: string;
	destination: string;
	destinationPlaceId?: string;
	websiteUrl: string | null;
	bookingUrl?: string;
	drive: string;
	visit: 'half_day' | 'day' | `${number}${string} min` | `${number}${string} h`;
	booking: 'none' | 'check' | 'tour' | 'recommended' | 'train' | 'register' | 'pass';
}

function directions(destination: string, destinationPlaceId?: string) {
	const params = new URLSearchParams({
		api: '1',
		origin: 'Cabañas Ucihuen, Lago Puelo, Chubut',
		origin_place_id: UCIHUEN_PLACE_ID,
		destination,
		travelmode: 'driving'
	});
	if (destinationPlaceId) params.set('destination_place_id', destinationPlaceId);
	return `https://www.google.com/maps/dir/?${params}`;
}

// Approximate one-way driving ranges in minutes. Visit times exclude the drive.
const destinations: Destination[] = [
	{
		id: 1,
		town: 'Lago Puelo',
		interests: ['nature', 'beach', 'family', 'adventure'],
		tags: ['nature', 'trails', 'trekking'],
		drive: '5–10',
		visit: 'half_day',
		booking: 'none',
		image: '/paseos/puelo.webp',
		destination: 'Parque Nacional Lago Puelo, Chubut',
		websiteUrl: PARK_URL
	},
	{
		id: 11,
		town: 'Lago Puelo',
		interests: ['food', 'family', 'rain'],
		tags: ['gastronomy', 'family', 'rain'],
		drive: '10–15',
		visit: '30–60 min',
		booking: 'tour',
		image: '/guia-paseos/jauja.png',
		// A name search can send guests to Jauja Fidela instead of the factory on RP16.
		destination: '-42.0056875,-71.5490625',
		destinationPlaceId: 'ChIJzbepGQCVG5YR9OMKp-JvAyo',
		websiteUrl: 'https://jauja.com.ar/locales/fabrica/',
		bookingUrl: 'https://jauja.com.ar/la_fabrica/'
	},
	{
		id: 2,
		town: 'Lago Puelo',
		interests: ['nature', 'beach', 'family'],
		tags: ['beach', 'trekking', 'nature'],
		drive: '5–10',
		visit: '1–3 h',
		booking: 'none',
		image: '/paseos/pasarela.webp',
		destination: 'Pasarela Río Azul, Lago Puelo, Chubut',
		websiteUrl: 'https://turismo.lagopuelo.gob.ar/notas/pasarela-rio-azul.html'
	},
	{
		id: 12,
		town: 'Lago Puelo',
		interests: ['nature', 'adventure'],
		tags: ['trails', 'viewpoint', 'waterfall'],
		drive: '10–20',
		visit: '90 min',
		booking: 'register',
		bookingUrl: 'https://turismo.lagopuelo.gob.ar/registro-de-trekking.html',
		image: '/guia-paseos/rio-blanco.png',
		destination: 'Camping Rincón del Motoco, Lago Puelo, Chubut',
		websiteUrl: 'https://turismo.lagopuelo.gob.ar/fichas/mirador-del-rio-blanco.html'
	},
	{
		id: 9,
		town: 'Lago Puelo',
		interests: ['nature', 'adventure'],
		tags: ['trekking', 'viewpoint', 'nature'],
		drive: '10–15',
		visit: '1–2 h',
		booking: 'none',
		image: '/paseos/mirador.webp',
		destination: 'La Playita, Parque Nacional Lago Puelo, Chubut',
		websiteUrl: `${PARK_URL}/actividades`
	},
	{
		id: 16,
		town: 'Lago Puelo',
		interests: ['nature', 'adventure', 'family'],
		tags: ['boat', 'nature', 'family'],
		drive: '10–15',
		visit: '45 min',
		booking: 'recommended',
		image: '/guia-paseos/nautica.png',
		destination: 'Náutica Puelo, Puerto Parque Nacional Lago Puelo, Chubut',
		websiteUrl: 'https://www.nauticapuelo.com.ar/circuito_costero.html'
	},
	{
		id: 10,
		town: 'Lago Puelo',
		interests: ['culture', 'nature', 'family'],
		tags: ['history', 'trails', 'nature'],
		drive: '5–10',
		visit: '20–40 min',
		booking: 'none',
		image: '/paseos/pobladores.webp',
		destination: '-42.082592,-71.5963947',
		websiteUrl: 'https://turismo.lagopuelo.gob.ar/historia.html'
	},
	{
		id: 3,
		town: 'Lago Puelo',
		interests: ['beach', 'nature'],
		tags: ['beach', 'nature', 'trails'],
		drive: '10–20',
		visit: 'half_day',
		booking: 'check',
		image: '/paseos/cayun.webp',
		destination: '-42.0613616,-71.6141257',
		destinationPlaceId: 'ChIJS3CokWrrG5YR3I2IZoC6g0c',
		websiteUrl: null
	},
	{
		id: 8,
		town: 'Lago Puelo',
		interests: ['nature', 'family'],
		tags: ['nature', 'trails', 'family'],
		drive: '10–20',
		visit: '1–2 h',
		booking: 'none',
		image: '/paseos/confluencia.webp',
		destination: 'Pasarela La Confluencia, Lago Puelo, Chubut',
		websiteUrl: null
	},
	{
		id: 23,
		town: 'Lago Puelo',
		interests: ['nature', 'family'],
		tags: ['nature', 'trails'],
		drive: '4–5',
		visit: '30–60 min',
		booking: 'none',
		image: '/paseos/botanico.webp',
		destination: 'Paseo Botanico, Lago Puelo, Chubut',
		destinationPlaceId: 'ChIJuSWA1W7rG5YRlGjRo69-kik',
		websiteUrl: null
	},
	{
		id: 4,
		town: 'El Bolsón',
		interests: ['culture', 'food', 'family'],
		tags: ['market', 'gastronomy', 'family'],
		drive: '20–30',
		visit: '1–2 h',
		booking: 'none',
		image: '/paseos/feria-artesana.webp',
		destination: 'Feria Regional El Bolsón, Plaza Pagano, Río Negro',
		websiteUrl: 'https://www.turismoelbolson.gob.ar/feria-regional-artesanos'
	},
	{
		id: 13,
		town: 'El Bolsón',
		interests: ['nature', 'culture', 'adventure'],
		tags: ['art', 'trekking', 'nature'],
		drive: '45–65',
		visit: 'half_day',
		booking: 'check',
		image: '/guia-paseos/bosque-tallado.png',
		destination: 'Plataforma Cerro Piltriquitrón, El Bolsón, Río Negro',
		websiteUrl: 'https://www.turismoelbolson.gob.ar/bosque-tallado'
	},
	{
		id: 19,
		town: 'El Bolsón',
		interests: ['culture', 'family', 'rain'],
		tags: ['museum', 'rain', 'family'],
		drive: '20–30',
		visit: '45–90 min',
		booking: 'check',
		image: '/guia-paseos/geomuseo.png',
		destination: 'Geomuseo Eduardo Lucio, El Bolsón, Río Negro',
		websiteUrl: 'https://www.coopetel.org/geomuseo/'
	},
	{
		id: 20,
		town: 'El Bolsón',
		interests: ['nature', 'family'],
		tags: ['viewpoint', 'trails', 'family'],
		drive: '25–35',
		visit: '1–2 h',
		booking: 'none',
		image: '/guia-paseos/cerro-amigo.png',
		destination: 'Reserva Natural Cerro Amigo, El Bolsón, Río Negro',
		websiteUrl: 'https://www.turismoelbolson.gob.ar/cerro-amigo'
	},
	{
		id: 6,
		town: 'El Bolsón',
		interests: ['adventure', 'nature', 'family'],
		tags: ['ski', 'adventure', 'trekking'],
		drive: '60–80',
		visit: 'day',
		booking: 'pass',
		image: '/paseos/ski.webp',
		destination: 'Centro de Ski Cerro Perito Moreno, El Bolsón, Río Negro',
		websiteUrl: 'https://www.laderas.com.ar/'
	},
	{
		id: 21,
		town: 'El Bolsón',
		interests: ['nature', 'food', 'family'],
		tags: ['farm', 'bike', 'gastronomy'],
		drive: '25–35',
		visit: 'half_day',
		booking: 'tour',
		image: '/guia-paseos/nogales.png',
		destination: 'Camino de los Nogales, El Bolsón, Río Negro',
		websiteUrl: 'https://www.turismoelbolson.gob.ar/camino-de-los-nogales'
	},
	{
		id: 5,
		town: 'El Hoyo',
		interests: ['adventure', 'nature', 'family'],
		tags: ['adventure', 'nature', 'family'],
		drive: '25–35',
		visit: '2–3 h',
		booking: 'check',
		image: '/paseos/laberinto.webp',
		destination: 'Laberinto Patagonia, El Hoyo, Chubut',
		websiteUrl: 'https://laberintopatagonia.com/'
	},
	{
		id: 15,
		town: 'El Hoyo',
		interests: ['food', 'family', 'nature'],
		tags: ['farm', 'gastronomy', 'family'],
		drive: '30–40',
		visit: '30–40 min',
		booking: 'none',
		image: '/guia-paseos/latitudsur.png',
		destination: 'LatitudSur Berries, El Hoyo, Chubut',
		websiteUrl: 'https://origenchubut.gob.ar/latitudsur-berries/'
	},
	{
		id: 14,
		town: 'El Hoyo',
		interests: ['nature', 'adventure'],
		tags: ['waterfall', 'trails', 'nature'],
		drive: '25–35',
		visit: '1–2 h',
		booking: 'check',
		image: '/guia-paseos/corbata-blanca.png',
		destination: 'Catarata Corbata Blanca, El Hoyo, Chubut',
		websiteUrl: 'https://chubutpatagonia.gob.ar/destino/el-hoyo/'
	},
	{
		id: 17,
		town: 'El Hoyo',
		interests: ['family', 'culture'],
		tags: ['family', 'art', 'history'],
		drive: '20–30',
		visit: '2 h',
		booking: 'check',
		image: '/guia-paseos/arcosauria.png',
		destination: 'Parque Temático Arcosauria, El Hoyo, Chubut',
		websiteUrl: 'https://chubutpatagonia.gob.ar/experiencia/arcosauria-el-hoyo/'
	},
	{
		id: 7,
		town: 'El Hoyo',
		interests: ['beach', 'nature', 'family', 'adventure'],
		tags: ['beach', 'water_sports', 'nature'],
		drive: '45–60',
		visit: 'day',
		booking: 'check',
		image: '/paseos/patriada.webp',
		destination: 'Puerto Patriada, El Hoyo, Chubut',
		websiteUrl: 'https://turismoelhoyo.ar/site/'
	},
	{
		id: 18,
		town: 'El Hoyo',
		interests: ['food'],
		tags: ['wine', 'gastronomy'],
		drive: '25–35',
		visit: '1–2 h',
		booking: 'recommended',
		image: '/guia-paseos/patagonian-wines.png',
		destination: 'Patagonian Wines, El Hoyo, Chubut',
		websiteUrl: 'https://patagonianwines.com/'
	},
	{
		id: 22,
		town: 'El Maitén',
		interests: ['culture', 'family', 'rain'],
		tags: ['train', 'museum', 'history'],
		drive: '70–90',
		visit: 'half_day',
		booking: 'train',
		image: '/guia-paseos/trochita.png',
		destination: 'Estación La Trochita, El Maitén, Chubut',
		websiteUrl: 'https://latrochita.org.ar/estacion-el-maiten/'
	}
];

export const excursions = destinations.map(
	({ tags, destination, destinationPlaceId, ...item }) => ({
		...item,
		tags,
		titleKey: `excursion_${item.id}_title`,
		descKey: `excursion_${item.id}_desc`,
		tagKeys: tags.map((tag) => `excursion_tag_${tag}`),
		mapsUrl: directions(destination, destinationPlaceId)
	})
);

export type Excursion = (typeof excursions)[number];

export function excursionInfo(item: Excursion, m: Record<string, string>) {
	return {
		drive: `${item.drive} min`,
		visit:
			item.visit === 'half_day' || item.visit === 'day' ? m[`excursion_${item.visit}`] : item.visit,
		booking: m[`excursion_booking_${item.booking}`]
	};
}

export function excursionMinutes(visit: Excursion['visit']) {
	const range = /^(\d+)(?:–(\d+))? (min|h)$/.exec(visit);
	if (!range) return null;
	const [, min, max = min, unit] = range;
	const multiplier = unit === 'h' ? 60 : 1;
	return { min: Number(min) * multiplier, max: Number(max) * multiplier };
}
