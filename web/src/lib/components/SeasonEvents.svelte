<!--
	The one list of the page "Season": the events under a heading per week and per date, each row an
	`EventRow`. In the current season today is always one of the days ("Today · Fri 1 Jan"). `place.ts`
	finds the days and rows with `data-day` and `data-place`.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { EventView, ScheduleGame, SeasonAnswer, TrainingRow } from '#lib/api/client.js';
	import EventRow from '#lib/components/EventRow.svelte';
	import { formatDay } from '#lib/schedule.js';
	import { groupByWeek, weekHeading } from '#lib/season.js';

	let {
		events,
		today,
		todayWeek,
		showToday,
		empty,
		busy,
		onOpen,
		onCancel,
		gameSeason,
		onGame
	}: {
		events: EventView[];
		/** The Dutch date of today. */
		today: string;
		/** The week of today. */
		todayWeek: SeasonAnswer['today_week'];
		/** The current season: today shows also without an event. */
		showToday: boolean;
		/** The line when no event fits; below the line of today, so that it is in view. */
		empty: string;
		busy: boolean;
		onOpen: (row: TrainingRow) => void;
		/** "Cancel" on a training day that is not opened. */
		onCancel: (row: TrainingRow) => void;
		/** The season of the games. */
		gameSeason: string;
		/** Called before the page of a game opens. */
		onGame: (game: ScheduleGame) => void;
	} = $props();

	const weeks = $derived(groupByWeek(events, showToday ? { date: today, week: todayWeek } : null));

	/** "Today · Mon 12 Oct", "Tue 13 Oct". */
	function dayHeading(date: string): string {
		return showToday && date === today ? `Today · ${formatDay(date)}` : formatDay(date);
	}
</script>

{#snippet noEvents()}
	<p class="py-4 text-sm text-muted-foreground" data-testid="no-events">{empty}</p>
{/snippet}

<!-- The last day is as high as the screen, so that it can be the first line too. -->
<div data-testid="season-list">
	{#each weeks as { week, days }, w (week.week_first_day)}
		<section aria-labelledby="week-{week.week_first_day}">
			<h2
				id="week-{week.week_first_day}"
				class="pt-5 pb-1 text-base font-semibold tracking-tight"
				data-testid="week"
			>
				{weekHeading(week)}
			</h2>
			{#each days as day, d (day.date)}
				<section
					aria-labelledby="day-{day.date}"
					data-day={day.date}
					class={w === weeks.length - 1 && d === days.length - 1
						? 'min-h-[calc(100lvh-3.5rem)]'
						: undefined}
				>
					<h3
						id="day-{day.date}"
						class={[
							'sticky top-[calc(3.5rem+env(safe-area-inset-top)+var(--notices))] z-[1] -mx-4 bg-background px-4 py-2 text-sm font-semibold [@media(min-height:500px)]:top-[calc(3.5rem+env(safe-area-inset-top)+var(--bar)+var(--notices))]',
							showToday && day.date === today ? 'text-foreground' : 'text-muted-foreground'
						]}
						data-testid="day"
					>
						{dayHeading(day.date)}
					</h3>
					{#if events.length === 0}{@render noEvents()}{/if}
					<ul>
						{#each day.events as event (event.game ? `g${event.game.id}` : `t${event.date}`)}
							<EventRow
								{event}
								{busy}
								past={day.date < today}
								{onOpen}
								{onCancel}
								gameHref={event.game
									? resolve('/game/[season]/[id]', {
											season: gameSeason,
											id: String(event.game.id)
										})
									: undefined}
								{onGame}
							/>
						{/each}
					</ul>
				</section>
			{/each}
		</section>
	{:else}
		{@render noEvents()}
	{/each}
</div>
