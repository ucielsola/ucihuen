import { lodgingAddress, MAP_URL } from '../config';
import { sitePageUrl } from '../i18n';
import { getMessages, t } from '../messages';

const cabins = [
	{
		id: 'cab-1',
		capacity: 7,
		bedrooms: 2,
		roomKeys: ['room_living_dining', 'room_kitchen', 'room_bathroom']
	},
	{
		id: 'cab-2',
		capacity: 4,
		bedrooms: 1,
		bedsInLivingDining: 2,
		roomKeys: ['room_kitchen_dining', 'room_living_beds', 'room_bathroom']
	}
];

export function getCabins(locale: string) {
	const m = getMessages(locale);
	return cabins.map(({ id, capacity, bedrooms, bedsInLivingDining, roomKeys }) => {
		const rooms = roomKeys.map((key) => t(locale, key, { beds: bedsInLivingDining ?? 0 }));
		rooms.unshift(m[`room_bedrooms_${bedrooms}`]);
		return {
			id,
			capacity,
			bedrooms,
			bedsInLivingDining,
			title: t(locale, 'cabin_title', { capacity }),
			mobileGuests: t(locale, 'cabin_mobile_guests', { capacity }),
			floors: m[`cabin_${capacity}_floors`],
			alt: m[`cabin_${capacity}_alt`],
			rooms,
			gallerySubtitle: rooms.join(' | ')
		};
	});
}

export const maxCabinCapacity = Math.max(...cabins.map(({ capacity }) => capacity));

export const amenityIcons = {
	amenity_pets: 'mascota',
	amenity_parking: 'auto',
	amenity_heating: 'calefaccion',
	amenity_wifi: 'wifi',
	amenity_grill: 'parrilla',
	amenity_hot_water: 'agua',
	amenity_tv: 'tele',
	amenity_bathroom_kit: 'higiene',
	amenity_bedding: 'sabanas',
	amenity_patio: 'patio',
	amenity_fire_extinguisher: 'extintor',
	amenity_hair_dryer: 'secador',
	amenity_kitchen_kit: 'cocina',
	amenity_smoking: 'fumadores',
	amenity_extra_pillows: 'almohada',
	amenity_first_aid: 'botiquin'
};

export function getStay(locale: string) {
	const m = getMessages(locale);
	const cabins = getCabins(locale);
	const fourGuestCabin = cabins.find((cabin) => cabin.id === 'cab-2')!;
	return {
		name: 'Cabañas Ucihuen',
		source: sitePageUrl('/', locale),
		location: m.faq_location_answer,
		address: lodgingAddress,
		map: MAP_URL,
		capacity: cabins.map((cabin) => cabin.title),
		cabins,
		bedroomNote: t(locale, 'agent_bedroom_note', {
			capacity: fourGuestCabin.capacity,
			bedrooms: fourGuestCabin.bedrooms,
			beds: fourGuestCabin.bedsInLivingDining!
		}),
		amenities: m.home_amenities_desc,
		amenityList: Object.keys(amenityIcons).map((key) => m[key]),
		nearby: `${m.home_desc_2_before} ${m.home_desc_2_link}${m.home_desc_2_after}`
	};
}
