import type { Review } from '../services/reviews';

export interface TextSegment {
	text: string;
	match: boolean;
}

function normalize(value: string): string {
	return value
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();
}

function normalizeWithMap(value: string): { normalized: string; starts: number[]; ends: number[] } {
	let normalized = '';
	const starts: number[] = [];
	const ends: number[] = [];

	let i = 0;
	for (const char of value) {
		const len = char.length;
		const stripped = normalize(char);
		for (const nc of stripped) {
			normalized += nc;
			starts.push(i);
			ends.push(i + len);
		}
		i += len;
	}

	return { normalized, starts, ends };
}

function editDistance(a: string, b: string, max: number): number {
	if (Math.abs(a.length - b.length) > max) return max + 1;
	if (a === b) return 0;

	const prev = new Array<number>(b.length + 1);
	const curr = new Array<number>(b.length + 1);
	for (let j = 0; j <= b.length; j++) prev[j] = j;

	for (let i = 1; i <= a.length; i++) {
		curr[0] = i;
		let rowMin = curr[0];
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
			if (curr[j] < rowMin) rowMin = curr[j];
		}
		if (rowMin > max) return max + 1;
		for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
	}

	return prev[b.length];
}

function maxDistanceFor(token: string): number {
	if (token.length >= 7) return 2;
	if (token.length >= 4) return 1;
	return 0;
}

export function tokenizeQuery(query: string): string[] {
	return normalize(query)
		.split(/\s+/)
		.filter((token) => token.length > 0);
}

function matchesToken(normalizedText: string, words: string[], token: string): boolean {
	if (normalizedText.includes(token)) return true;
	const maxDist = maxDistanceFor(token);
	if (maxDist === 0) return false;
	return words.some((word) => editDistance(word, token, maxDist) <= maxDist);
}

export function matchesReview(review: Review, query: string): boolean {
	const tokens = tokenizeQuery(query);
	if (!tokens.length) return true;

	const haystack = [
		review.autor_name,
		review.review_title,
		review.review_text,
		review.review_positive,
		review.review_negative,
		review.response?.text
	]
		.filter(Boolean)
		.join(' ');

	const normalizedText = normalize(haystack);
	const words = normalizedText.match(/[\p{L}\p{N}]+/gu) ?? [];
	return tokens.every((token) => matchesToken(normalizedText, words, token));
}

export function highlightSegments(text: string, query: string): TextSegment[] {
	const tokens = tokenizeQuery(query);
	if (!text || !tokens.length) return [{ text, match: false }];

	const { normalized, starts, ends } = normalizeWithMap(text);
	const ranges: [number, number][] = [];

	for (const token of tokens) {
		let from = 0;
		let foundExact = false;
		while (from <= normalized.length - token.length) {
			const idx = normalized.indexOf(token, from);
			if (idx === -1) break;
			foundExact = true;
			ranges.push([starts[idx], ends[idx + token.length - 1]]);
			from = idx + token.length;
		}

		if (!foundExact) {
			const maxDist = maxDistanceFor(token);
			if (maxDist > 0) {
				const wordRe = /[\p{L}\p{N}]+/gu;
				let match: RegExpExecArray | null;
				while ((match = wordRe.exec(normalized)) !== null) {
					if (editDistance(match[0], token, maxDist) <= maxDist) {
						ranges.push([starts[match.index], ends[match.index + match[0].length - 1]]);
					}
				}
			}
		}
	}

	if (!ranges.length) return [{ text, match: false }];

	ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
	const merged: [number, number][] = [ranges[0]];
	for (let i = 1; i < ranges.length; i++) {
		const last = merged[merged.length - 1];
		if (ranges[i][0] <= last[1]) {
			if (ranges[i][1] > last[1]) last[1] = ranges[i][1];
		} else {
			merged.push(ranges[i]);
		}
	}

	const segments: TextSegment[] = [];
	let cursor = 0;
	for (const [start, end] of merged) {
		if (start > cursor) segments.push({ text: text.slice(cursor, start), match: false });
		segments.push({ text: text.slice(start, end), match: true });
		cursor = end;
	}
	if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });

	return segments;
}
