// What a page keeps while an event opened from it is shown, so a return from that event (with
// "Back", the browser's back, or after "Delete training") shows the page as it was. One thing for
// each page, in the storage of the tab.

const storageKey = (page: string) => `team.return.${page}`;

/** The key of what a row opens: the date of a training, `game:<id>` for a game. */
export const trainingKey = (date: string) => date;
export const gameKey = (id: number | string) => `game:${id}`;

/** Keeps `state` of `page` before it opens the training or game of `key`. */
export function keepReturn<State>(page: string, key: string, state: State) {
	try {
		sessionStorage.setItem(storageKey(page), JSON.stringify({ key, state }));
	} catch {
		// No storage: the return is a new visit.
	}
}

/** What `page` kept for a return from the training or game of `key`, once; else `null`. Call it
 * at every visit (without a key when it is no return), so nothing old stays. */
export function takeReturn<State>(page: string, key: string | undefined): State | null {
	try {
		const text = sessionStorage.getItem(storageKey(page));
		sessionStorage.removeItem(storageKey(page));
		const kept = text ? (JSON.parse(text) as { key: string; state: State }) : null;
		return kept && key !== undefined && kept.key === key ? kept.state : null;
	} catch {
		return null;
	}
}

/** The training or game of `from` has the key `to` now (a training got another date): what `page`
 * kept for it stays. */
export function moveReturn(page: string, from: string, to: string) {
	try {
		const text = sessionStorage.getItem(storageKey(page));
		const kept = text ? (JSON.parse(text) as { key: string; state: unknown }) : null;
		if (kept?.key === from) keepReturn(page, to, kept.state);
	} catch {
		// As without storage: the return is a new visit.
	}
}

/** The key of the training or game a navigation comes from; `undefined` from any other page. */
export function keyOfOrigin(
	from: { route: { id: string | null }; params: Record<string, string> | null } | null | undefined
): string | undefined {
	if (from?.route.id === '/training/[date]' && from.params?.date)
		return trainingKey(from.params.date);
	if (from?.route.id === '/game/[season]/[id]' && from.params?.id) return gameKey(from.params.id);
	return undefined;
}
