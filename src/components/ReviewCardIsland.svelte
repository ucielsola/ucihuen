<script lang="ts">
	import { getMessages, t } from '$lib/messages';
	import type { Review } from '$lib/services/reviews';
	import { highlightSegments } from '$lib/utils/reviewSearch';

	let {
		review,
		imageLoaded,
		locale,
		searchQuery = '',
		onOpen
	}: {
		review: Review;
		imageLoaded: boolean;
		locale: string;
		searchQuery?: string;
		onOpen: () => void;
	} = $props();

	const m = $derived(getMessages(locale));
	const source = $derived(review.source ?? 'google');
	const isBooking = $derived(source === 'booking');
	const isAirbnb = $derived(source === 'airbnb');
	const name = $derived(review.autor_name || m.review_anonymous);
	const rating = $derived(Number(review.review_rating));
	const sourceLabel = $derived(
		isBooking ? m.review_source_booking : isAirbnb ? m.review_source_airbnb : m.review_source
	);
	const textSegments = $derived(highlightSegments(review.review_text, searchQuery));

	const initials = $derived(
		name
			.split(/\s+/, 2)
			.map((n) => n[0])
			.join('')
			.toUpperCase()
	);
</script>

<article class="review-card">
	<div class="review-header">
		<div class="avatar-wrapper">
			{#if imageLoaded && review.autor_image}
				<img src={review.autor_image} alt="" class="avatar" />
			{:else}
				<div class="avatar-placeholder" aria-hidden="true">
					<span>{initials}</span>
				</div>
			{/if}

			<span class="name">{name}</span>
		</div>

		{#if isBooking}
			<span class="booking-logo" aria-hidden="true">B.</span>
		{:else if isAirbnb}
			<span class="airbnb-logo" aria-hidden="true">A</span>
		{:else}
			<svg
				class="google-logo"
				viewBox="0 0 24 24"
				xmlns="http://www.w3.org/2000/svg"
				aria-hidden="true"
			>
				<path
					d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
					fill="#4285F4"
				/>
				<path
					d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
					fill="#34A853"
				/>
				<path
					d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
					fill="#FBBC05"
				/>
				<path
					d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
					fill="#EA4335"
				/>
			</svg>
		{/if}
	</div>

	<div class="rating-wrapper">
		{#if isBooking}
			<span
				class="booking-score"
				aria-label={t(locale, 'review_rating_out_of_ten', { rating })}
			>
				{review.review_rating}
			</span>
		{:else}
			<div class="stars" role="img" aria-label={t(locale, 'review_rating', { rating })}>
				{#each [1, 2, 3, 4, 5] as star}
					<svg
						class="star"
						viewBox="0 0 20 20"
						fill={star <= rating ? '#FBBC05' : '#E0E0E0'}
						xmlns="http://www.w3.org/2000/svg"
						aria-hidden="true"
					>
						<path
							d="M10 1l2.39 4.84 5.34.78-3.87 3.77.91 5.33L10 13.28l-4.77 2.51.91-5.33L2.27 6.69l5.34-.78L10 1z"
						/>
					</svg>
				{/each}
			</div>
		{/if}
		{#if review.review_date}
			<span class="date">{review.review_date}</span>
		{/if}
	</div>

	<p class="review-text">
		{#each textSegments as segment}{#if segment.match}<mark class="search-highlight"
					>{segment.text}</mark
				>{:else}{segment.text}{/if}{/each}
	</p>

	<footer class="review-actions">
		<button
			type="button"
			aria-haspopup="dialog"
			aria-label={m.review_read_by.replace('{name}', () => name)}
			onclick={onOpen}>{m.review_read}</button
		>
		{#if review.review_link}
			<a href={review.review_link} target="_blank" rel="noopener noreferrer">{sourceLabel}</a>
		{/if}
	</footer>
</article>

<style>
	.review-card {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		height: 16.5rem;
		padding: 1.25rem 1.25rem 0.5rem;
		border: 1px solid rgba(0, 0, 0, 0.08);
		border-radius: 12px;
		background-color: var(--surface-color);
		box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08);
		color: var(--text-color);
		transition: all 0.3s var(--easing);
		overflow: hidden;
	}

	.review-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.avatar-wrapper {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
	}

	.avatar,
	.avatar-placeholder {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.avatar {
		object-fit: cover;
		border: 2px solid rgba(0, 0, 0, 0.08);
	}

	.avatar-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		background-color: var(--primary-color);
		color: white;
		font-size: 0.75rem;
		font-weight: var(--font-semibold);
		border: 2px solid rgba(0, 0, 0, 0.08);
	}

	.name {
		font-size: 0.875rem;
		font-weight: var(--font-semibold);
		line-height: 1.25;
		color: var(--base-color);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.google-logo {
		width: 1.25rem;
		height: 1.25rem;
		opacity: 0.7;
		transition: opacity 0.2s;
		flex-shrink: 0;
	}

	.booking-logo {
		display: inline-grid;
		place-items: center;
		width: 1.35rem;
		height: 1.35rem;
		border-radius: 4px;
		background-color: #003580;
		color: white;
		font-size: 0.7rem;
		font-weight: 700;
		line-height: 1;
		opacity: 0.85;
		transition: opacity 0.2s;
		flex-shrink: 0;
	}

	.airbnb-logo {
		display: inline-grid;
		place-items: center;
		width: 1.35rem;
		height: 1.35rem;
		border-radius: 50%;
		background-color: #ff385c;
		color: white;
		font-size: 0.7rem;
		font-weight: 700;
		line-height: 1;
		opacity: 0.85;
		transition: opacity 0.2s;
		flex-shrink: 0;
	}

	.booking-score {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.65rem;
		height: 1.35rem;
		padding-inline: 0.35rem;
		border-radius: 4px 4px 4px 0;
		background-color: #003580;
		color: white;
		font-size: 0.75rem;
		font-weight: var(--font-semibold);
		font-variant-numeric: tabular-nums;
	}

	.rating-wrapper {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.stars {
		display: flex;
		gap: 0.125rem;
	}

	.star {
		width: 1rem;
		height: 1rem;
	}

	.date {
		font-size: 0.75rem;
		color: #666;
	}

	.review-text {
		font-size: 0.875rem;
		line-height: 1.6;
		color: var(--base-color);
		display: -webkit-box;
		-webkit-line-clamp: 4;
		-webkit-box-orient: vertical;
		overflow: hidden;
		overflow-wrap: anywhere;
		opacity: 0.85;
	}

	.search-highlight {
		background-color: color-mix(in srgb, var(--honey) 45%, transparent);
		color: inherit;
		border-radius: 3px;
		padding-inline: 0.1em;
	}

	.review-actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem;
		margin-top: auto;
		border-top: 1px solid rgba(0, 0, 0, 0.05);
	}

	.review-actions button,
	.review-actions a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0;
		color: var(--primary-color);
		font-size: var(--text-xs);
		text-underline-offset: 0.2em;
	}

	.review-actions button {
		border: 0;
		background: none;
		font-weight: var(--font-semibold);
		cursor: pointer;
	}

	.review-actions button:hover,
	.review-actions a:hover {
		text-decoration: underline;
	}

	.review-card:hover {
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
		transform: translateY(-2px);
	}

	.review-card:hover .google-logo,
	.review-card:hover .booking-logo,
	.review-card:hover .airbnb-logo {
		opacity: 1;
	}
</style>
