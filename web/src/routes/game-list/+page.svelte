<!--
	Game list (story 4 of the review of "Season"): reads the game list by hand, with the result, the
	time of the last good reading and the warnings (`ReadGameList`). Opened from "More", or from an
	open item of the start page (`?from=start`): "Back" returns there.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import ReadGameList from '#lib/components/ReadGameList.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const back = $derived(
		page.url.searchParams.get('from') === 'start' ? resolve('/') : resolve('/more')
	);
</script>

<svelte:head>
	<title>Game list · Team</title>
</svelte:head>

{#if !data.selection}
	<section class="py-16 text-center">
		<p class="text-muted-foreground">Log in to read the game list.</p>
		<Button href="/auth/login" class="mt-4" data-sveltekit-reload>Log in</Button>
	</section>
{:else}
	<section class="space-y-6">
		<div class="flex items-center justify-between gap-3">
			<h1 class="text-2xl font-semibold tracking-tight">Game list</h1>
			<Button href={back} variant="ghost">Back</Button>
		</div>
		{#if data.readings}
			{#key data.readings}
				<ReadGameList readings={data.readings} />
			{/key}
		{:else}
			<p class="text-sm" data-testid="team-needed">
				<a href={resolve('/')} class="font-medium underline underline-offset-4">
					Choose the team first.
				</a>
			</p>
		{/if}
	</section>
{/if}
