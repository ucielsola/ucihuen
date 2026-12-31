export const localDay = new Intl.DateTimeFormat('sv-SE', {
	timeZone: 'America/Argentina/Buenos_Aires'
});

export function isDate(value) {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(value);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function inquiryMessage(locale, greeting, fields) {
	const displayDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
	const lines = fields
		.filter(({ value }) => value !== '')
		.map(
			({ label, value, date }) =>
				`*${label}*: ${date ? displayDate.format(new Date(value)) : value}`
		);
	return lines.length ? `${greeting}\n\n${lines.join('\n')}` : '';
}
