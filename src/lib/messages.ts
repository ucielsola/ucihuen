import es from '../../messages/es.json';
import en from '../../messages/en.json';
import pt from '../../messages/pt.json';

import { airbnbCabinCapacity, lodgingAddressText } from './config';

const messages: Record<string, Record<string, string>> = Object.fromEntries(
	Object.entries({ es, en, pt }).map(([locale, entries]) => [
		locale,
		Object.fromEntries(
			Object.entries(entries).map(([key, value]) => [
				key,
				key === 'faq_booking_answer'
					? value.replace('{capacity}', String(airbnbCabinCapacity))
					: value.replaceAll('{address}', lodgingAddressText)
			])
		)
	])
);

export function getMessages(locale: string): Record<string, string> {
	return messages[locale] || messages['es'];
}

export function t(locale: string, key: string, params?: Record<string, string | number>): string {
	const msg = getMessages(locale)[key] || key;
	if (!params) return msg;
	return Object.entries(params).reduce(
		(str, [k, v]) => str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v)),
		msg
	);
}
