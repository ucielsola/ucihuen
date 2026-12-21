import { getMessages } from '../messages';
import { sliderUrl, sliderSrcset, modalUrl, lqipUrl } from '../imagekit';

const names = [
	'matrimonial',
	'comedor',
	'frente',
	'individuales',
	'cocina',
	'cabecera',
	'parque',
	'living',
	'cucheta',
	'escalera',
	'dormitorio',
	'pasillo',
	'bano',
	'camas',
	'sillon'
];

export const photoPath = (name: string) => 'ucihuen-2026/' + name + '.webp';

export function getPhotos(locale: string) {
	const m = getMessages(locale);
	return names.map((name, id) => {
		const path = photoPath(name);
		return {
			id,
			alt: m['photo_' + name],
			src: sliderUrl(path, 800),
			srcset: sliderSrcset(path),
			modalSrc: modalUrl(path),
			lqip: lqipUrl(path)
		};
	});
}
