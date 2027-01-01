<!--
	One event, on "Season" and on the start page: a row without a card, with the start time on the
	left. A game of the team has a soft orange background and an orange bar ("Home game against …",
	"Away game at …", the hall and town, the count, the places); another game with places of the
	team a thin blue bar (the two teams and the places); any other game the two teams and no bar; a
	training no bar. An event with nothing left to do (`look` "lighter", from the server) is grey. A
	tap opens the game (with `gameHref`) or the training. "Cancel" shows on a training day that is
	not opened only when `onCancel` is given.
-->
<script lang="ts">
	import type { EventView, ScheduleGame, TrainingRow } from '#lib/api/client.js';
	import { countText } from '#lib/attendance.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { hasTeamPlaces, placesWarnings, rowPlacesText } from '#lib/duties.js';
	import { gameKey, trainingKey } from '#lib/return.js';
	import { formatDay } from '#lib/schedule.js';
	import { gameTitle } from '#lib/start.js';
	import { checkedText, statusText } from '#lib/trainings.js';

	let {
		event,
		busy,
		past = false,
		onOpen,
		onCancel,
		gameHref,
		onGame
	}: {
		event: EventView;
		busy: boolean;
		/** The event is before today. */
		past?: boolean;
		onOpen: (row: TrainingRow) => void;
		/** "Cancel" on a training day that is not opened; no button without it. */
		onCancel?: (row: TrainingRow) => void;
		/** The address of the page of the game: a tap opens it. No link without it. */
		gameHref?: string;
		/** Called before the page of a game opens. */
		onGame?: (game: ScheduleGame) => void;
	} = $props();

	const lighter = $derived(event.look === 'lighter');
	const rowClass =
		'grid min-h-11 w-full grid-cols-[0.25rem_3.25rem_minmax(0,1fr)] gap-x-3 px-2 py-3 text-left';
</script>

{#if event.game}
	{@const game = event.game}
	{@const ofTeam = game.reason === 'team'}
	{@const gone = !game.in_list}
	{@const count =
		ofTeam && !game.not_played && game.attendance ? countText(game.attendance, game.started) : ''}
	{@const bar = ofTeam ? 'bg-team' : hasTeamPlaces(game.places) ? 'bg-duty' : null}
	{@const places = game.places ? rowPlacesText(game.places, past) : ''}
	<li
		class={['border-b', ofTeam && 'rounded-lg border-b-transparent bg-team-soft']}
		data-testid="game"
		data-id={game.id}
		data-place={gameKey(game.id)}
		data-of-team={ofTeam}
		data-look={event.look}
	>
		{#snippet content()}
			<span
				class={bar && ['rounded-full', bar, lighter && 'opacity-40']}
				data-testid={bar ? 'game-bar' : undefined}
				aria-hidden="true"
			></span>
			<span
				class={['pt-px text-sm tabular-nums', lighter ? 'text-muted-foreground' : 'font-medium']}
			>
				{#if game.start_time}
					{game.start_time}
				{:else}
					<span class="text-xs text-muted-foreground italic">time not known yet</span>
				{/if}
			</span>
			<span class={['min-w-0 space-y-0.5', lighter && 'text-muted-foreground']}>
				<span
					class={['block leading-snug', !lighter && 'font-semibold', gone && 'line-through']}
					data-testid="game-title"
				>
					{gameTitle(event)}
				</span>
				{#if ofTeam}
					<span class="block text-sm text-muted-foreground">
						{game.hall}, {game.town}
						{#if game.not_played}· <span data-testid="game-not-played">Not played</span>{/if}
						{#if game.checked}· <span data-testid="game-checked">Checked</span>{/if}
					</span>
					{#if count}
						<span class="block text-sm" data-testid="game-count">{count}</span>
					{/if}
				{:else if game.not_played || game.checked}
					<span class="block text-sm">
						{#if game.not_played}<span data-testid="game-not-played">Not played</span>{/if}
						{#if game.not_played && game.checked}·{/if}
						{#if game.checked}<span data-testid="game-checked">Checked</span>{/if}
					</span>
				{/if}
				{#if places}
					<span class="block text-sm" data-testid="game-places">{places}</span>
				{/if}
				{#each placesWarnings(game).filter((warning) => warning !== 'no longer in the game list') as warning (warning)}
					<span class="block text-sm text-gone" data-testid="places-warning">{warning}</span>
				{/each}
				{#if gone}
					<span class="block text-sm text-gone">no longer in the game list</span>
				{/if}
			</span>
		{/snippet}
		{#if gameHref}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- the page builds the address with resolve() -->
			<a href={gameHref} onclick={() => onGame?.(game)} class={rowClass} data-testid="game-link">
				{@render content()}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{:else}
			<div class={rowClass}>{@render content()}</div>
		{/if}
	</li>
{:else if event.training}
	{@const row = event.training}
	<li
		class="flex items-center border-b"
		data-testid="training-row"
		data-date={row.date}
		data-place={trainingKey(row.date)}
		data-look={event.look}
	>
		<button
			type="button"
			class={[rowClass, 'min-w-0 flex-1 disabled:opacity-60']}
			disabled={busy}
			onclick={() => onOpen(row)}
		>
			<span aria-hidden="true"></span>
			<span
				class={['pt-px text-sm tabular-nums', lighter ? 'text-muted-foreground' : 'font-medium']}
			>
				<span class="sr-only">{formatDay(row.date)}</span>
				{row.start}
			</span>
			<span
				class={[
					'flex min-w-0 flex-wrap justify-between gap-x-3',
					lighter && 'text-muted-foreground'
				]}
			>
				<span class={!lighter ? 'font-semibold' : ''}>
					Training
					{#if row.extra}<span class="text-muted-foreground">· extra</span>{/if}
				</span>
				<span class="text-sm" data-testid="training-status">
					{statusText(row)}{checkedText(row)}
				</span>
			</span>
		</button>
		{#if onCancel && row.status === 'not_opened'}
			<Button
				variant="ghost"
				class="min-h-11"
				disabled={busy}
				onclick={() => onCancel?.(row)}
				aria-label="Cancel training of {formatDay(row.date)}"
			>
				Cancel
			</Button>
		{/if}
	</li>
{/if}
