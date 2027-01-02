<!--
	Season: all events of the chosen season (the current one by default, `?season=` in the address) in
	one list, earliest first, under a heading per week and per date. The current season opens at
	today. The top part (`SeasonBar`) has the filters "Team" and "Type" and the jump to a month; the
	messages, the hints and the form of "Add training" (only in the current season) show below it and
	stay in view. A tap on a training or a game opens it, and a return from it keeps the filters and
	the place. "Cancel" on a training day that is not opened.
-->
<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		ApiError,
		addTraining,
		cancelTraining,
		loadSeason,
		loadTraining,
		openTraining,
		type ScheduleGame,
		type TrainingRow
	} from '#lib/api/client.js';
	import SeasonBar from '#lib/components/SeasonBar.svelte';
	import SeasonEvents from '#lib/components/SeasonEvents.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { goTo, goToDate, placeInView } from '#lib/place.js';
	import { gameKey, keyOfOrigin, trainingKey } from '#lib/return.js';
	import {
		allEvents,
		emptyLine,
		keepForReturn,
		monthsOf,
		startFilters,
		takeForReturn,
		visible,
		type Filters
	} from '#lib/season.js';
	import { tick } from 'svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// From the load (another season in the address loads again); replaced after a cancel
	// on this page.
	let answer = $derived(data.answer);

	const current = $derived(answer?.season === answer?.current_season);
	let filters = $state(startFilters());
	const events = $derived(answer ? allEvents(answer) : []);
	const shown = $derived(visible(events, filters));
	const months = $derived(monthsOf(shown));
	/** The date of the first line below the top part, for "Month". */
	let dateInView = $state<string | null>(null);

	let busy = $state(false);
	let error = $state<string | null>(null);

	let adding = $state(false);
	let addDate = $state('');
	let addStart = $state('');
	let addEnd = $state('');

	// Every visit, and every other season, opens with the filters of the start at today (an earlier
	// season at its first event), with no open form and no error; a return from a training or a game
	// opened here keeps the filters and the place. `tick` and the scroll run before the browser
	// paints the list, so it does not jump.
	afterNavigate(async ({ from, type }) => {
		const kept = answer ? takeForReturn(answer.season, keyOfOrigin(from)) : null;
		filters = kept?.filters ?? startFilters();
		adding = false;
		error = null;
		await tick();
		const start = () => {
			if (kept?.place) goTo(kept.place);
			else if (answer && current) goToDate(answer.today);
			else window.scrollTo(0, 0);
			follow();
		};
		start();
		// After a reload SvelteKit sets the old scroll position later than this; the next frame is
		// still before the browser paints.
		if (type === 'enter') requestAnimationFrame(start);
	});

	/** "Month" follows the list. */
	function follow() {
		dateInView = placeInView()?.date ?? null;
	}

	/** Another filter: the list stays at the date in view. */
	async function filter(chosen: Filters) {
		const place = placeInView();
		filters = chosen;
		await tick();
		if (place) goTo(place);
		follow();
	}

	function jump(date: string) {
		goToDate(date);
		follow();
	}

	function message(failure: unknown): string {
		return failure instanceof ApiError
			? failure.message
			: 'Something went wrong. Please try again.';
	}

	function chooseSeason(season: string) {
		goto(resolve(`/season?season=${encodeURIComponent(season)}`));
	}

	/** A tap on a training: open it when it is not opened yet, then show it. */
	async function open(row: TrainingRow) {
		busy = true;
		error = null;
		try {
			if (!row.opened) await openTraining(row.date);
			if (answer) keepForReturn(answer.season, trainingKey(row.date), filters, placeInView());
			await goto(resolve('/training/[date]', { date: row.date }));
		} catch (failure) {
			error = message(failure);
		} finally {
			busy = false;
		}
	}

	async function cancel(row: TrainingRow) {
		busy = true;
		error = null;
		try {
			await cancelTraining(row.date);
			answer = await loadSeason(fetch, answer?.season);
		} catch (failure) {
			error = message(failure);
		} finally {
			busy = false;
		}
	}

	/** A tap on a game: keep the filters and the place for the return. */
	function openGame(game: ScheduleGame) {
		if (answer) keepForReturn(answer.season, gameKey(game.id), filters, placeInView());
	}

	function startAdding() {
		adding = true;
		addDate = '';
		addStart = '';
		addEnd = '';
		error = null;
	}

	/** A date is chosen: fill in the times of a weekly training on that day, if there is one. */
	async function dateChosen() {
		if (!addDate) return;
		try {
			const proposed = (await loadTraining(fetch, addDate)).proposed_times;
			if (proposed) {
				addStart = proposed.start;
				addEnd = proposed.end;
			}
		} catch {
			// The times can still be typed.
		}
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = null;
		try {
			await addTraining(addDate, addStart, addEnd);
			if (answer) keepForReturn(answer.season, trainingKey(addDate), filters, placeInView());
			await goto(resolve('/training/[date]', { date: addDate }));
		} catch (failure) {
			error = message(failure);
			busy = false;
		}
	}

	const noTrainings = $derived(
		!events.some((event) => event.training) &&
			filters.type !== 'games' &&
			filters.team !== 'not_ours'
	);
	const notices = $derived(
		adding || error !== null || answer?.games === 'team_needed' || noTrainings
	);
	// The day headings stick below the top part and the messages.
	let barHeight = $state(0);
	let noticesHeight = $state(0);

	const field =
		'h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
</script>

<svelte:window onscroll={follow} onresize={follow} />

<svelte:head>
	<title>Season · Team</title>
</svelte:head>

{#if data.invalidSeason}
	<section class="space-y-4 py-16 text-center">
		<p data-testid="invalid-season">This season cannot be read.</p>
		<Button href={resolve('/season')} variant="outline">Current season</Button>
	</section>
{:else if !answer}
	<section class="py-16 text-center">
		<p class="text-muted-foreground">Log in to see the season.</p>
		<Button href="/auth/login" class="mt-4" data-sveltekit-reload>Log in</Button>
	</section>
{:else}
	{@const page = answer}
	<section
		class="[overflow-anchor:none]"
		style:--bar="{barHeight}px"
		style:--notices="{notices ? noticesHeight : 0}px"
	>
		<SeasonBar
			bind:height={barHeight}
			season={page.season}
			seasons={page.seasons}
			onSeason={chooseSeason}
			onAdd={current ? startAdding : undefined}
			{filters}
			onFilters={filter}
			{months}
			today={current ? page.today : null}
			{dateInView}
			onJump={jump}
		/>

		{#if notices}
			<!-- Always in view, also when the page is at today. -->
			<div
				data-season-notices
				data-testid="notices"
				bind:offsetHeight={noticesHeight}
				class="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-[2] -mx-4 max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] space-y-3 overflow-y-auto border-b bg-background px-4 py-3 [@media(min-height:500px)]:top-[calc(3.5rem+env(safe-area-inset-top)+var(--bar))] [@media(min-height:500px)]:max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top)-var(--bar))]"
			>
				{#if page.games === 'team_needed'}
					<p class="text-sm" data-testid="team-needed">
						<a href={resolve('/')} class="font-medium underline underline-offset-4">
							Choose the team to see its games.
						</a>
					</p>
				{/if}
				{#if noTrainings}
					<p class="text-sm text-muted-foreground" data-testid="no-trainings">
						No training days or trainings this season. Add a weekly training in
						<a href={resolve('/settings')} class="font-medium underline underline-offset-4"
							>Settings</a
						>.
					</p>
				{/if}
				{#if adding}
					<form class="space-y-3" onsubmit={add} data-testid="add-training">
						<h2 class="font-medium">Add training</h2>
						<label class="block space-y-1">
							<span class="text-sm">Date</span>
							<input
								class={field}
								type="date"
								bind:value={addDate}
								onchange={dateChosen}
								min={page.season_first_day}
								max={page.season_last_day}
								required
							/>
						</label>
						<div class="grid grid-cols-2 gap-2">
							<label class="block min-w-0 space-y-1">
								<span class="text-sm">Start</span>
								<input class={field} type="time" bind:value={addStart} required />
							</label>
							<label class="block min-w-0 space-y-1">
								<span class="text-sm">End</span>
								<input class={field} type="time" bind:value={addEnd} required />
							</label>
						</div>
						{#if error}
							<p class="text-sm" role="alert">{error}</p>
						{/if}
						<div class="flex gap-2">
							<Button type="submit" disabled={busy}>Save</Button>
							<Button type="button" variant="ghost" onclick={() => (adding = false)}>Cancel</Button>
						</div>
					</form>
				{:else if error}
					<p class="text-sm" role="alert">{error}</p>
				{/if}
			</div>
		{/if}

		{#if events.length === 0}
			<p class="py-4 text-sm text-muted-foreground" data-testid="season-empty">
				No games or trainings in {page.season} yet.
			</p>
		{:else}
			<SeasonEvents
				events={shown}
				today={page.today}
				todayWeek={page.today_week}
				empty={emptyLine(filters, page.season)}
				showToday={current}
				{busy}
				onOpen={open}
				onCancel={cancel}
				gameSeason={page.season}
				onGame={openGame}
			/>
		{/if}
	</section>
{/if}
