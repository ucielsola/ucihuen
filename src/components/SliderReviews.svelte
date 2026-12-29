<script lang="ts">
	import { tick } from 'svelte';
	import { ChevronLeft, ChevronRight, Pause, Play, Search, X } from 'lucide-svelte';
	import { MAP_URL } from '$lib/config';
	import { airbnbReviews, airbnbReviewsSummary } from '$lib/data/airbnbReviews';
	import { bookingReviews, bookingReviewsSummary } from '$lib/data/bookingReviews';
	import { getMessages, t } from '$lib/messages';
	import type { Review, ReviewsResult } from '$lib/services/reviews';
	import { highlightSegments, matchesReview } from '$lib/utils/reviewSearch';
	import ReviewCard from './ReviewCardIsland.svelte';

	let { locale = 'es' }: { locale?: string } = $props();
	const m = $derived(getMessages(locale));
	const numberFormat = $derived(new Intl.NumberFormat(locale));

	const topicMessageKeys: Record<string, string> = {
		'service by the owner': 'review_topic_owner_service',
		'equipped cabin': 'review_topic_equipped_cabin',
		patio: 'review_topic_patio',
		'cabin comfort': 'review_topic_cabin_comfort',
		'4-person cabin': 'review_topic_four_person_cabin',
		'spacious cabin': 'review_topic_spacious_cabin',
		'clean cabin': 'review_topic_clean_cabin',
		'proximity to the lake': 'review_topic_near_lake',
		'friendly cat': 'review_topic_friendly_cat',
		'proximity to the city center': 'review_topic_near_center'
	};

	const BATCH = 8;
	let result = $state<ReviewsResult>();
	let loaded = $state(BATCH);
	let loading = $state(true);
	let selectedReview = $state<Review | null>(null);
	let reviewDialog: HTMLDialogElement;
	let track = $state<HTMLDivElement>();
	let carousel = $state({ first: 1, last: 1, canNavigate: false });
	let scrollRaf: number | undefined;
	let autoAdvance = $state(true);
	let reducedMotion = $state(false);
	let pageVisible = $state(true);
	let hovering = $state(false);
	let reviewFocused = $state(false);
	let searchQuery = $state('');

	const trimmedQuery = $derived(searchQuery.trim());
	const allReviews = $derived(
		[...(result?.reviews ?? []), ...bookingReviews, ...airbnbReviews].sort(
			(a, b) => (b.review_timestamp ?? 0) - (a.review_timestamp ?? 0)
		)
	);
	const reviews = $derived(
		trimmedQuery ? allReviews.filter((review) => matchesReview(review, trimmedQuery)) : allReviews
	);
	const summary = $derived(result?.summary);
	const firstVisible = $derived(numberFormat.format(carousel.first));
	const lastVisible = $derived(numberFormat.format(carousel.last));
	const visibleRange = $derived(
		carousel.first === carousel.last ? firstVisible : `${firstVisible}–${lastVisible}`
	);

	$effect(() => {
		const controller = new AbortController();

		fetch('/api/reviews', { signal: controller.signal })
			.then(async (response) => {
				if (!response.ok) throw new Error('Unable to load reviews');
				return (await response.json()) as ReviewsResult;
			})
			.catch(() => undefined)
			.then((data) => {
				if (!controller.signal.aborted) {
					result = data;
					loading = false;
				}
			});

		return () => controller.abort();
	});

	$effect(() => {
		if (loaded < reviews.length) {
			const timer = setTimeout(() => {
				loaded = Math.min(loaded + BATCH, reviews.length);
			}, 800);
			return () => clearTimeout(timer);
		}
	});

	$effect(() => {
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const updateMotion = () => {
			reducedMotion = motion.matches;
			autoAdvance = !motion.matches;
		};
		const updateVisibility = () => {
			pageVisible = !document.hidden;
		};

		updateMotion();
		updateVisibility();
		motion.addEventListener('change', updateMotion);
		document.addEventListener('visibilitychange', updateVisibility);
		return () => {
			motion.removeEventListener('change', updateMotion);
			document.removeEventListener('visibilitychange', updateVisibility);
		};
	});

	$effect(() => {
		const el = track;
		if (
			!el ||
			!carousel.canNavigate ||
			!autoAdvance ||
			!pageVisible ||
			hovering ||
			reviewFocused ||
			selectedReview ||
			trimmedQuery
		)
			return;

		const timer = setTimeout(nextSlide, 3000);
		return () => clearTimeout(timer);
	});

	function getScrollStep(el: HTMLDivElement): { step: number; gap: number } {
		const slides = el.children;
		if (slides.length >= 2) {
			const first = slides[0] as HTMLElement;
			const second = slides[1] as HTMLElement;
			const step = second.offsetLeft - first.offsetLeft;
			const gap = Math.max(0, step - first.offsetWidth);
			if (step > 0) return { step, gap };
		}
		if (slides.length === 1) {
			const first = slides[0] as HTMLElement;
			return { step: first.offsetWidth, gap: 0 };
		}
		return { step: el.clientWidth, gap: 0 };
	}

	function updateCarousel() {
		const el = track;
		const total = reviews.length;
		if (!el || !total) {
			carousel = { first: 1, last: 1, canNavigate: false };
			return;
		}
		const { step, gap } = getScrollStep(el);
		const canNavigate = el.scrollWidth > el.clientWidth + 2;
		const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
		const visible = step > 0 ? Math.max(1, Math.floor((el.clientWidth + gap) / step)) : 1;
		const first = atEnd
			? Math.max(1, total - visible + 1)
			: step > 0
				? Math.max(1, Math.min(total, Math.round(el.scrollLeft / step) + 1))
				: 1;
		const last = atEnd ? total : Math.min(total, first + visible - 1);
		carousel = { first, last, canNavigate };
	}

	function scheduleCarouselUpdate() {
		if (scrollRaf != null) return;
		scrollRaf = requestAnimationFrame(() => {
			scrollRaf = undefined;
			updateCarousel();
		});
	}

	function scrollBehavior(): ScrollBehavior {
		return reducedMotion ? 'auto' : 'smooth';
	}

	function nextSlide() {
		const el = track;
		if (!el) return;
		const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
		if (atEnd) {
			el.scrollTo({ left: 0, behavior: scrollBehavior() });
			return;
		}
		const { step } = getScrollStep(el);
		el.scrollBy({ left: step, behavior: scrollBehavior() });
	}

	function prevSlide() {
		const el = track;
		if (!el) return;
		if (el.scrollLeft <= 2) {
			el.scrollTo({ left: el.scrollWidth, behavior: scrollBehavior() });
			return;
		}
		const { step } = getScrollStep(el);
		el.scrollBy({ left: -step, behavior: scrollBehavior() });
	}

	$effect(() => {
		const el = track;
		const count = reviews.length;
		const query = trimmedQuery;
		if (!el || !count) return;

		let active = true;
		tick().then(() => {
			if (!active) return;
			if (query) el.scrollTo({ left: 0, behavior: 'auto' });
			updateCarousel();
		});

		const observer = new ResizeObserver(scheduleCarouselUpdate);
		observer.observe(el);
		return () => {
			active = false;
			observer.disconnect();
			if (scrollRaf != null) {
				cancelAnimationFrame(scrollRaf);
				scrollRaf = undefined;
			}
		};
	});

	function leaveReview(event: FocusEvent & { currentTarget: HTMLDivElement }) {
		if (!event.currentTarget.contains(event.relatedTarget as Node | null)) reviewFocused = false;
	}

	async function openReview(review: Review) {
		if (reviewDialog.open) return;
		selectedReview = review;
		await tick();
		reviewDialog.showModal();
	}

	function closeReview() {
		selectedReview = null;
	}

	function handleDialogClick(event: MouseEvent) {
		if (!reviewDialog || event.target !== reviewDialog) return;
		const rect = reviewDialog.getBoundingClientRect();
		const clickedOutside =
			event.clientX < rect.left ||
			event.clientX > rect.right ||
			event.clientY < rect.top ||
			event.clientY > rect.bottom;
		if (clickedOutside) reviewDialog.close();
	}
</script>

<div class="reviews-summary">
	<div class="review-ratings">
		{#if summary && summary.rating != null && summary.reviews_count != null}
			<a class="google-rating" href={MAP_URL} target="_blank" rel="noopener noreferrer">
				<svg
					class="google-badge"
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
				<strong
					>{t(locale, 'review_rating', { rating: numberFormat.format(summary.rating) })}</strong
				>
				<span aria-hidden="true">·</span>
				<span>
					{t(
						locale,
						summary.reviews_count === 1 ? 'review_google_count_one' : 'review_google_count',
						{
							count: numberFormat.format(summary.reviews_count)
						}
					)}
				</span>
			</a>
		{/if}
		<a
			class="google-rating"
			href={bookingReviewsSummary.url}
			target="_blank"
			rel="noopener noreferrer"
		>
			<span class="booking-badge" aria-hidden="true">B.</span>
			<strong>
				{t(locale, 'review_rating_out_of_ten', {
					rating: numberFormat.format(bookingReviewsSummary.rating)
				})}
			</strong>
			<span aria-hidden="true">·</span>
			<span>
				{t(
					locale,
					bookingReviewsSummary.reviews_count === 1
						? 'review_booking_count_one'
						: 'review_booking_count',
					{
						count: numberFormat.format(bookingReviewsSummary.reviews_count)
					}
				)}
			</span>
		</a>
		<a
			class="google-rating"
			href={airbnbReviewsSummary.url}
			target="_blank"
			rel="noopener noreferrer"
		>
			<span class="airbnb-badge" aria-hidden="true">A</span>
			<strong>
				{t(locale, 'review_rating', {
					rating: numberFormat.format(airbnbReviewsSummary.rating)
				})}
			</strong>
			<span aria-hidden="true">·</span>
			<span>
				{t(
					locale,
					airbnbReviewsSummary.reviews_count === 1
						? 'review_airbnb_count_one'
						: 'review_airbnb_count',
					{
						count: numberFormat.format(airbnbReviewsSummary.reviews_count)
					}
				)}
			</span>
		</a>
	</div>
	{#if summary?.topics.length}
		<div class="review-topics">
			<h3>{m.review_topics_heading}</h3>
			<ul>
				{#each summary.topics as topic (topic.id)}
					<li>
						<strong
							>{m[topicMessageKeys[topic.keyword.trim().toLowerCase()]] ?? topic.keyword}</strong
						>
						<span>
							{t(locale, topic.mentions === 1 ? 'review_mentions_one' : 'review_mentions', {
								count: numberFormat.format(topic.mentions)
							})}
						</span>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
	<div class="review-search" role="search">
		<label class="review-search-field">
			<span class="sr-only">{m.review_search_label}</span>
			<Search size={18} aria-hidden="true" />
			<input
				type="search"
				bind:value={searchQuery}
				placeholder={m.review_search_placeholder}
				autocomplete="off"
				spellcheck="false"
			/>
			{#if searchQuery}
				<button
					type="button"
					class="review-search-clear"
					aria-label={m.review_search_clear}
					onclick={() => (searchQuery = '')}
				>
					<X size={16} aria-hidden="true" />
				</button>
			{/if}
		</label>
		{#if trimmedQuery && reviews.length}
			<p class="review-search-count" role="status">
				{t(locale, reviews.length === 1 ? 'review_search_results_one' : 'review_search_results', {
					count: numberFormat.format(reviews.length)
				})}
			</p>
		{/if}
	</div>
</div>

{#if reviews.length}
	<div
		id="swiper-container"
		role="group"
		aria-label={m.home_reviews_title}
		onpointerenter={(event) => {
			if (event.pointerType === 'mouse') hovering = true;
		}}
		onpointerleave={() => (hovering = false)}
		onfocusin={() => (reviewFocused = true)}
		onfocusout={leaveReview}
	>
		<div
			bind:this={track}
			class="reviews-track"
			onscroll={scheduleCarouselUpdate}
		>
			{#each reviews as review, i (review.id)}
				<div class="review-slide">
					<ReviewCard
						{review}
						imageLoaded={i < loaded}
						{locale}
						searchQuery={trimmedQuery}
						onOpen={() => openReview(review)}
					/>
				</div>
			{/each}
		</div>
	</div>
	{#if carousel.canNavigate}
		<div class="review-controls" role="group" aria-label={m.review_carousel_controls}>
			<button type="button" aria-label={m.review_previous} onclick={prevSlide}>
				<ChevronLeft size={20} aria-hidden="true" />
			</button>
			<span>
				{t(locale, 'review_carousel_position', {
					visible: visibleRange,
					total: numberFormat.format(reviews.length)
				})}
			</span>
			<button type="button" aria-label={m.review_next} onclick={nextSlide}>
				<ChevronRight size={20} aria-hidden="true" />
			</button>
			<button
				type="button"
				aria-label={autoAdvance ? m.review_pause : m.review_play}
				onclick={() => (autoAdvance = !autoAdvance)}
			>
				{#if autoAdvance}
					<Pause size={18} aria-hidden="true" />
				{:else}
					<Play size={18} aria-hidden="true" />
				{/if}
			</button>
		</div>
	{/if}
{:else if trimmedQuery}
	<p class="reviews-status" role="status">
		{t(locale, 'review_search_empty', { query: trimmedQuery })}
	</p>
{:else if loading}
	<p class="reviews-status" role="status">{m.home_reviews_loading}</p>
{:else}
	<p class="reviews-status" role="status">
		{!result || result.reviewsUnavailable ? m.home_reviews_unavailable : m.home_reviews_empty}
	</p>
{/if}

<dialog
	bind:this={reviewDialog}
	class="review-dialog"
	aria-labelledby="review-dialog-title"
	onclose={closeReview}
	onclick={handleDialogClick}
>
	{#if selectedReview}
		{@const isBooking = selectedReview.source === 'booking'}
		{@const isAirbnb = selectedReview.source === 'airbnb'}
		<header class="review-dialog-header">
			<div>
				<h3 id="review-dialog-title">{selectedReview.autor_name || m.review_anonymous}</h3>
				<p class="review-dialog-meta">
					{#if isBooking}
						<span class="booking-badge" aria-hidden="true">B.</span>
						{t(locale, 'review_rating_out_of_ten', { rating: selectedReview.review_rating })}
					{:else if isAirbnb}
						<span class="airbnb-badge" aria-hidden="true">A</span>
						{t(locale, 'review_rating', { rating: selectedReview.review_rating })}
					{:else}
						<svg
							class="google-badge"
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
						{t(locale, 'review_rating', { rating: selectedReview.review_rating })}
					{/if}
					{#if selectedReview.review_date}
						<span aria-hidden="true">·</span>
						{selectedReview.review_date}
					{/if}
				</p>
			</div>
			<form method="dialog">
				<button type="submit" class="review-close" aria-label={m.aria_close}>
					<X size={22} aria-hidden="true" />
				</button>
			</form>
		</header>
		{#if isBooking && (selectedReview.review_positive || selectedReview.review_negative)}
			{#if selectedReview.review_title}
				<p class="review-dialog-subtitle">
					{#each highlightSegments(selectedReview.review_title, trimmedQuery) as segment}{#if segment.match}<mark
								class="search-highlight">{segment.text}</mark
							>{:else}{segment.text}{/if}{/each}
				</p>
			{/if}
			{#if selectedReview.review_positive}
				<div class="review-detail-block">
					<h4>{m.review_positive_label}</h4>
					<p class="review-dialog-text">
						{#each highlightSegments(selectedReview.review_positive, trimmedQuery) as segment}{#if segment.match}<mark
									class="search-highlight">{segment.text}</mark
								>{:else}{segment.text}{/if}{/each}
					</p>
				</div>
			{/if}
			{#if selectedReview.review_negative}
				<div class="review-detail-block">
					<h4>{m.review_negative_label}</h4>
					<p class="review-dialog-text">
						{#each highlightSegments(selectedReview.review_negative, trimmedQuery) as segment}{#if segment.match}<mark
									class="search-highlight">{segment.text}</mark
								>{:else}{segment.text}{/if}{/each}
					</p>
				</div>
			{/if}
		{:else}
			<p class="review-dialog-text">
				{#each highlightSegments(selectedReview.review_text, trimmedQuery) as segment}{#if segment.match}<mark
							class="search-highlight">{segment.text}</mark
						>{:else}{segment.text}{/if}{/each}
			</p>
		{/if}
		{#if selectedReview.response}
			<section class="review-response">
				<h4>{m.review_property_response}</h4>
				{#if selectedReview.response.date}
					<p class="review-dialog-meta">{selectedReview.response.date}</p>
				{/if}
				<p class="review-dialog-text">
					{#each highlightSegments(selectedReview.response.text, trimmedQuery) as segment}{#if segment.match}<mark
								class="search-highlight">{segment.text}</mark
							>{:else}{segment.text}{/if}{/each}
				</p>
			</section>
		{/if}
		{#if selectedReview.review_link}
			<a
				class="review-source"
				href={selectedReview.review_link}
				target="_blank"
				rel="noopener noreferrer"
				>{isBooking
					? m.review_source_booking
					: isAirbnb
						? m.review_source_airbnb
						: m.review_source}</a
			>
		{/if}
	{/if}
</dialog>

<style>
	.reviews-status {
		margin: 0;
		padding: 1rem var(--padding-inline);
		text-align: center;
		color: var(--base-color);
	}
	.reviews-summary {
		margin-bottom: 1.5rem;
		padding-inline: var(--padding-inline);
		text-align: center;
	}
	.review-ratings {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem 1.5rem;
	}
	.google-badge {
		width: 1.25rem;
		height: 1.25rem;
		flex-shrink: 0;
	}
	.booking-badge {
		display: inline-grid;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 4px;
		background-color: #003580;
		color: white;
		font-size: 0.65rem;
		font-weight: 700;
		line-height: 1;
	}
	.airbnb-badge {
		display: inline-grid;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		background-color: #ff385c;
		color: white;
		font-size: 0.65rem;
		font-weight: 700;
		line-height: 1;
	}
	.google-rating {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 44px;
		color: var(--base-color);
	}
	.google-rating:hover {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.google-rating :global(svg),
	.review-dialog-meta :global(svg) {
		color: var(--primary-color);
	}
	.review-topics {
		margin-top: 0.75rem;
	}
	.review-topics ul {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		margin-top: 0.75rem;
		padding: 0;
		list-style: none;
	}
	.review-topics li {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0 0.6rem;
		padding: 0.4rem 0.85rem;
		border: 1px solid var(--rule);
		border-radius: var(--radius);
		background: var(--linen);
		font-size: var(--text-sm);
	}
	.review-topics li span {
		color: var(--leaf);
	}
	.review-search {
		margin-top: 1.25rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.45rem;
	}
	.review-search-field {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: min(28rem, 100%);
		min-height: 44px;
		padding-inline: 0.9rem 0.45rem;
		border: 1px solid var(--rule);
		border-radius: 999px;
		background: var(--surface-color);
		color: var(--base-color);
		transition: border-color 0.2s var(--easing);
	}
	.review-search-field:focus-within {
		border-color: var(--primary-color);
	}
	.review-search-field :global(svg) {
		color: var(--leaf);
		flex-shrink: 0;
	}
	.review-search-field input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: var(--text-sm);
		outline: none;
	}
	.review-search-field input::-webkit-search-cancel-button {
		display: none;
	}
	.review-search-clear {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--base-color);
		cursor: pointer;
	}
	.review-search-clear:hover {
		background: var(--linen);
	}
	.review-search-count {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--leaf);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
	.search-highlight {
		background-color: color-mix(in srgb, var(--honey) 45%, transparent);
		color: inherit;
		border-radius: 3px;
		padding-inline: 0.1em;
	}
	.reviews-track {
		--slides-per-view: 1.105;
		--slide-gap: 10px;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: calc(
			(100% - (var(--slides-per-view) - 1) * var(--slide-gap)) / var(--slides-per-view)
		);
		gap: var(--slide-gap);
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		padding-block: 4px 12px;
	}
	.reviews-track::-webkit-scrollbar {
		display: none;
	}
	.review-slide {
		min-width: 0;
		scroll-snap-align: start;
	}
	@media (min-width: 1024px) {
		.reviews-track {
			--slides-per-view: 3.2;
			--slide-gap: 20px;
		}
	}
	@media (min-width: 1280px) {
		.reviews-track {
			--slides-per-view: 3.5;
		}
	}
	@media (min-width: 1440px) {
		.reviews-track {
			--slides-per-view: 3.9;
		}
	}
	@media (min-width: 1600px) {
		.reviews-track {
			--slides-per-view: 4.3;
		}
	}
	@media (min-width: 1700px) {
		.reviews-track {
			--slides-per-view: 4.95;
		}
	}
	.review-controls {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
		margin-top: 1rem;
		padding-inline: var(--padding-inline);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
	.review-controls span {
		min-width: 6.5em;
		text-align: center;
	}
	.review-controls button:hover {
		border-color: var(--primary-color);
		color: var(--primary-color);
	}
	.review-dialog {
		width: min(40rem, calc(100% - 2rem));
		max-height: calc(100% - 2rem);
		margin: auto;
		padding: clamp(1rem, 4vw, 1.75rem);
		border: 1px solid var(--rule);
		border-radius: var(--radius);
		background: var(--surface-color);
		color: var(--base-color);
		overflow-wrap: anywhere;
		overscroll-behavior: contain;
	}
	.review-dialog::backdrop {
		background: var(--backdrop);
	}
	.review-dialog-header,
	.review-dialog-meta {
		display: flex;
		gap: 0.5rem;
	}
	.review-dialog-header {
		justify-content: space-between;
		align-items: start;
		margin-bottom: 1rem;
	}
	.review-dialog-header h3 {
		font-size: var(--text-2xl);
	}
	.review-dialog-meta {
		align-items: center;
		font-size: var(--text-sm);
	}
	.review-close,
	.review-controls button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--rule);
		border-radius: 50%;
		background: var(--linen);
		color: var(--base-color);
		cursor: pointer;
	}
	.review-dialog-text {
		white-space: pre-line;
	}
	.review-dialog-subtitle {
		margin-bottom: 0.75rem;
		font-weight: var(--font-semibold);
	}
	.review-detail-block + .review-detail-block {
		margin-top: 0.85rem;
	}
	.review-detail-block h4 {
		margin-bottom: 0.25rem;
		font-size: var(--text-sm);
		font-weight: var(--font-semibold);
		color: var(--leaf);
	}
	.review-response {
		margin-block-start: 1rem;
		padding: 0.85rem 1rem;
		border-inline-start: 2px solid var(--honey);
		background: var(--linen);
	}
	.review-response h4 {
		font-weight: var(--font-semibold);
	}
	.review-response .review-dialog-text {
		margin-top: 0.4rem;
	}
	.review-source {
		display: inline-block;
		margin-block-start: 1rem;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
