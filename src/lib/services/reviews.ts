import { getSecret } from 'astro:env/server';
import { UCIHUEN_PLACE_ID } from '../config';

const CACHE_TTL_MS = 10 * 60 * 1000;
const PLACE_URL =
	'https://api.uciel.xyz/api/google-reviews/places/' + encodeURIComponent(UCIHUEN_PLACE_ID);

type ReviewSource = 'google' | 'booking' | 'airbnb';

interface Review {
	id: string;
	source?: ReviewSource;
	autor_name: string;
	autor_image: string | null;
	review_text: string;
	review_title?: string | null;
	review_positive?: string | null;
	review_negative?: string | null;
	review_link: string;
	review_rating: string;
	review_date: string;
	review_timestamp?: number | null;
	response: { text: string; date: string } | null;
}

interface ReviewTopic {
	id: string;
	keyword: string;
	mentions: number;
}

interface ReviewSummary {
	rating: number | null;
	reviews_count: number | null;
	topics: ReviewTopic[];
}

interface ReviewsResult {
	reviews: Review[];
	summary: ReviewSummary | null;
	reviewsUnavailable: boolean;
}

interface ApiReview {
	review_id: string;
	author: string | null;
	author_image: string | null;
	rating: number;
	snippet: string;
	iso_date: string | null;
	review_url: string | null;
	response_snippet?: string | null;
	response_date?: string | null;
	metadata: {
		original_text: string | null;
		response?: { original_text: string | null } | null;
	} | null;
}

function withCache<T>(load: () => Promise<T>): () => Promise<T> {
	let cached: { data: T; expires: number } | undefined;
	let pending: Promise<T> | undefined;

	return () => {
		if (cached && cached.expires > Date.now()) return Promise.resolve(cached.data);
		pending ??= load()
			.then((data) => {
				cached = { data, expires: Date.now() + CACHE_TTL_MS };
				return data;
			})
			.finally(() => {
				pending = undefined;
			});
		return pending;
	};
}

function formatIsoDate(iso?: string | null): string {
	if (!iso) return '';
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '';
	const day = String(date.getUTCDate()).padStart(2, '0');
	const month = String(date.getUTCMonth() + 1).padStart(2, '0');
	return `${day}/${month}/${date.getUTCFullYear()}`;
}

function httpsUrl(value: string | null): string | null {
	if (!value || !URL.canParse(value)) return null;
	const url = new URL(value);
	return url.protocol === 'https:' ? url.href : null;
}

function mapApiReview(review: ApiReview): Review {
	const responseText =
		review.metadata?.response?.original_text?.trim() || review.response_snippet?.trim();
	const parsedDate = review.iso_date ? Date.parse(review.iso_date) : Number.NaN;

	return {
		id: review.review_id,
		source: 'google',
		autor_name: review.author?.trim() ?? '',
		autor_image: httpsUrl(review.author_image),
		review_text: review.metadata?.original_text?.trim() || review.snippet.trim(),
		review_link: httpsUrl(review.review_url) ?? '',
		review_rating: String(review.rating),
		review_date: formatIsoDate(review.iso_date),
		review_timestamp: Number.isNaN(parsedDate) ? null : parsedDate,
		response: responseText
			? { text: responseText, date: formatIsoDate(review.response_date) }
			: null
	};
}

async function fetchPlace(path: string): Promise<Response> {
	const apiKey = getSecret('UCIEL_API_KEY');
	if (!apiKey) throw new Error('UCIEL_API_KEY is missing');

	return fetch(PLACE_URL + path, {
		headers: { Authorization: `Bearer ${apiKey}` },
		signal: AbortSignal.timeout(5000)
	});
}

const getPlaceSummary = withCache(async (): Promise<ReviewSummary | null> => {
	const response = await fetchPlace('/summary');
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Google reviews summary returned HTTP ${response.status}`);

	const { rating, reviews_count, topics }: ReviewSummary = await response.json();
	return {
		rating,
		reviews_count,
		topics: topics
			.filter(({ keyword, mentions }) => keyword.trim() && mentions > 0)
			.sort((a, b) => b.mentions - a.mentions)
			.slice(0, 3)
			.map(({ id, keyword, mentions }) => ({ id, keyword, mentions }))
	};
});

const getPlaceReviews = withCache(async (): Promise<Review[]> => {
	const response = await fetchPlace('/reviews?includeResponses=true');
	if (!response.ok) throw new Error(`Google reviews list returned HTTP ${response.status}`);

	const { reviews }: { reviews: ApiReview[] } = await response.json();
	return reviews.map(mapApiReview).filter(({ review_text }) => review_text);
});

export async function getReviews(): Promise<{ data: ReviewsResult; cacheable: boolean }> {
	const [summary, reviews] = await Promise.allSettled([getPlaceSummary(), getPlaceReviews()]);
	if (summary.status === 'rejected' && reviews.status === 'rejected') {
		throw new AggregateError([summary.reason, reviews.reason], 'Google reviews are unavailable');
	}
	if (summary.status === 'rejected')
		console.error('Unable to load the Google summary:', summary.reason);
	if (reviews.status === 'rejected')
		console.error('Unable to load Google reviews:', reviews.reason);

	return {
		data: {
			summary: summary.status === 'fulfilled' ? summary.value : null,
			reviews: reviews.status === 'fulfilled' ? reviews.value : [],
			reviewsUnavailable: reviews.status === 'rejected'
		},
		cacheable: summary.status === 'fulfilled' && reviews.status === 'fulfilled'
	};
}

export type { Review, ReviewSource, ReviewsResult };
