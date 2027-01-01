import { ApiError, loadSeason } from '#lib/api/client.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async (event) => {
	const { me } = await event.parent();
	if (!me) return { answer: null, invalidSeason: false };
	// The chosen season is in the address, so a reload and "Back" from a training keep it.
	const season = event.url.searchParams.get('season') ?? undefined;
	try {
		return { answer: await loadSeason(event.fetch, season), invalidSeason: false };
	} catch (failure) {
		if (failure instanceof ApiError && failure.code === 'invalid_season')
			return { answer: null, invalidSeason: true };
		throw failure;
	}
};
