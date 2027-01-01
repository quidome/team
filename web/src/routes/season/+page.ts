import { ApiError, loadSeason } from '#lib/api/client.js';
import type { PageLoad } from './$types';

/** The font of the app, or 1 second. The list opens at today: a font that comes later changes the
 * line breaks above it, and the list moves. */
async function fontLoaded() {
	const font = document.fonts.load("1em 'Inter Variable'").catch(() => undefined);
	await Promise.race([font, new Promise((done) => setTimeout(done, 1000))]);
}

export const load: PageLoad = async (event) => {
	const { me } = await event.parent();
	if (!me) return { answer: null, invalidSeason: false };
	// The chosen season is in the address, so a reload and "Back" from a training keep it.
	const season = event.url.searchParams.get('season') ?? undefined;
	try {
		const [answer] = await Promise.all([loadSeason(event.fetch, season), fontLoaded()]);
		return { answer, invalidSeason: false };
	} catch (failure) {
		if (failure instanceof ApiError && failure.code === 'invalid_season')
			return { answer: null, invalidSeason: true };
		throw failure;
	}
};
