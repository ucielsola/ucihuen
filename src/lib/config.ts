export const SITE_URL: string = 'https://ucihuen.com.ar';
export const WHATSAPP_URL: string = 'https://wa.link/hfh2e3';
export const AIRBNB_URL: string = 'https://www.airbnb.com.ar/rooms/1320462855669343724';
export const BOOKING_URL: string = 'https://www.booking.com/hotel/ar/cabana-ucihuen.es-ar.html';
export const PHONE: string = '+54 9 11 3158-6242';
export const WHATSAPP_CHAT_URL = 'https://wa.me/' + PHONE.replace(/\D/g, '');
export const PARK_URL =
	'https://www.argentina.gob.ar/parquesnacionales/regionpatagonia/parque-nacional-lago-puelo';
export const MAP_URL =
	'https://www.google.com/maps/search/?api=1&query=Caba%C3%B1as%20Ucihuen%2C%20Lago%20Puelo';

export const lodgingAddress = {
	streetAddress: 'Los Coihues entre Los Alerces y Las Lauras',
	addressLocality: 'Lago Puelo',
	addressRegion: 'Chubut',
	postalCode: '9211',
	addressCountry: 'AR'
};
export const lodgingAddressText = `${lodgingAddress.streetAddress}, Villa Turística ${lodgingAddress.addressLocality}, ${lodgingAddress.addressRegion}, Argentina`;
export const airbnbCabinCapacity = 4;

export const bookingOptions = [
	{ name: 'Booking.com', url: BOOKING_URL },
	{ name: 'Airbnb', url: AIRBNB_URL, cabinCapacity: airbnbCabinCapacity },
	{ name: 'WhatsApp', url: WHATSAPP_URL, phone: PHONE }
];

export const UCIHUEN_PLACE_ID =
	import.meta.env.PUBLIC_GOOGLE_PLACE_ID || 'ChIJVVRMDZnsG5YR8o8ztZR29ec';

export const DIRECTIONS_URL =
	'https://www.google.com/maps/dir/?' +
	new URLSearchParams({
		api: '1',
		destination: 'Cabañas Ucihuen, Lago Puelo, Chubut',
		destination_place_id: UCIHUEN_PLACE_ID
	});

export function directionsWhatsApp(message: string) {
	return WHATSAPP_CHAT_URL + '?text=' + encodeURIComponent(message);
}
