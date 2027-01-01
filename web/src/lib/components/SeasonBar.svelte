<!--
	The top part of the page "Season", two lines: the season (a choice when there are more), "Add
	training" and "Back"; then the filters "Team" and "Type" and the jump "Month". It stays in view
	below the header of the app; on a low screen (a phone held sideways) it scrolls away.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		chooseTeam,
		chooseType,
		monthName,
		teamFilters,
		typeFilters,
		type Filters,
		type TeamFilter,
		type TypeFilter
	} from '#lib/season.js';

	let {
		height = $bindable(),
		season,
		seasons,
		onSeason,
		onAdd,
		filters,
		onFilters,
		months,
		today,
		dateInView,
		onJump
	}: {
		height: number;
		season: string;
		seasons: string[];
		onSeason: (season: string) => void;
		/** "Add training"; no button without it. */
		onAdd?: () => void;
		filters: Filters;
		onFilters: (filters: Filters) => void;
		/** The months with an event, each with the date of its first event. */
		months: { month: string; first: string }[];
		/** Today in the current season, for the jump "Today". */
		today: string | null;
		/** The date of the first line in view. */
		dateInView: string | null;
		onJump: (date: string) => void;
	} = $props();

	const inView = $derived(
		dateInView === null ? 'Month' : dateInView === today ? 'Today' : monthName(dateInView)
	);

	/** The select goes back to its first option, the month in view, so the same month can be chosen
	 * again. */
	function jump(select: HTMLSelectElement) {
		const date = select.value;
		select.value = '';
		if (date) onJump(date);
	}

	const select =
		'h-11 rounded-md border border-input bg-background text-base shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';
	const inRow = `${select} min-w-0 flex-auto px-2 max-[359px]:px-1 max-[359px]:text-sm`;
</script>

<div
	data-season-bar
	data-testid="season-bar"
	bind:offsetHeight={height}
	class="top-[calc(3.5rem+env(safe-area-inset-top))] z-[3] -mx-4 -mt-6 space-y-2 border-b bg-background px-4 py-2 [@media(min-height:500px)]:sticky"
>
	<div class="flex items-center gap-2">
		<div class="min-w-0 flex-1">
			{#if seasons.length > 1}
				<h1 class="sr-only">Season {season}</h1>
				<select
					class={[select, 'max-w-full px-2 font-semibold']}
					aria-label="Season"
					value={season}
					onchange={(event) => onSeason(event.currentTarget.value)}
					data-testid="season-choice"
				>
					{#each seasons as option (option)}
						<option value={option}>{option}</option>
					{/each}
				</select>
			{:else}
				<h1 class="text-lg font-semibold tracking-tight">
					<span class="max-[359px]:sr-only">Season</span>
					{season}
				</h1>
			{/if}
		</div>
		{#if onAdd}
			<Button variant="outline" class="h-11" onclick={onAdd} aria-label="Add training">
				<span class="hidden min-[380px]:inline">Add training</span>
				<span class="text-lg min-[380px]:hidden">+</span>
			</Button>
		{/if}
		<Button href={resolve('/')} variant="ghost" class="h-11">Back</Button>
	</div>
	<div class="flex gap-2 max-[359px]:gap-1.5">
		<select
			class={inRow}
			aria-label="Team"
			value={filters.team}
			onchange={(event) => onFilters(chooseTeam(filters, event.currentTarget.value as TeamFilter))}
		>
			{#each teamFilters as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
		<select
			class={inRow}
			aria-label="Type"
			value={filters.type}
			onchange={(event) => onFilters(chooseType(filters, event.currentTarget.value as TypeFilter))}
		>
			{#each typeFilters as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
		<select
			class={inRow}
			aria-label="Month"
			value=""
			onchange={(event) => jump(event.currentTarget)}
			data-testid="month"
		>
			<option value="" hidden>{inView}</option>
			{#if today}<option value={today}>Today</option>{/if}
			{#each months as { month, first } (month)}
				<option value={first}>{monthName(month)}</option>
			{/each}
		</select>
	</div>
</div>
