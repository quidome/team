// The place in the one list of "Season": the first line below the top part, and how to go there. A
// place is an event (or a day) and its date, not a number of pixels, so it stays right when a filter
// changes or a game is gone.
//
// In the page: each day is a section with `data-day` (its date) that starts with a sticky heading,
// so the section is measured and not the heading; each row has `data-place` (the key of its event);
// the top part has `data-season-bar` and the messages below it `data-season-notices`.

/** `key`: of the row, or of the day when its heading is the first line. `offset`: the distance from
 * the top part to it, in pixels; negative for a row that is partly out of view. */
export type Place = { key: string; date: string; offset: number };

const dayKey = (date: string) => `day:${date}`;

/** The lower edge of what stays in view at the top of the screen. On a low screen the top part
 * scrolls away with the list. */
function topEdge(): number {
	const bar = document.querySelector<HTMLElement>('[data-season-bar]');
	const notices = document.querySelector<HTMLElement>('[data-season-notices]');
	const style = bar && getComputedStyle(bar);
	const edge =
		bar && style?.position === 'sticky'
			? parseFloat(style.top) + bar.offsetHeight
			: (document.querySelector('header')?.offsetHeight ?? 0);
	return edge + (notices?.offsetHeight ?? 0);
}

const daySections = () => [...document.querySelectorAll<HTMLElement>('[data-day]')];

/** The first line below the top part; `null` without a list. After the end of the list: its last
 * day. */
export function placeInView(): Place | null {
	const edge = topEdge();
	const days = daySections();
	const last = days.at(-1);
	if (!last) return null;
	const heading = (last.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
	const day = days.find((day) => day.getBoundingClientRect().bottom > edge + heading / 2) ?? last;
	const date = day.dataset.day ?? '';
	const top = day.getBoundingClientRect().top;
	if (top < edge - 1) {
		// The heading sticks over the rows: the first line is the first row that shows below it.
		for (const row of day.querySelectorAll<HTMLElement>('[data-place]')) {
			const box = row.getBoundingClientRect();
			if (box.bottom > edge + heading + 4)
				return { key: row.dataset.place ?? '', date, offset: box.top - edge };
		}
	}
	return { key: dayKey(date), date, offset: top - edge };
}

function scrollTo(element: HTMLElement, offset: number) {
	window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - topEdge() - offset);
}

/** Makes the day of `date` the first line, else the first day after it, else the last day. */
export function goToDate(date: string) {
	const days = daySections();
	const day = days.find((day) => (day.dataset.day ?? '') >= date) ?? days.at(-1);
	if (day) scrollTo(day, 0);
}

/** Shows the list at `place` again; when its row or day is gone, as `goToDate`. */
export function goTo(place: Place) {
	const same =
		daySections().find((day) => dayKey(day.dataset.day ?? '') === place.key) ??
		[...document.querySelectorAll<HTMLElement>('[data-place]')].find(
			(row) => row.dataset.place === place.key
		);
	if (same) scrollTo(same, place.offset);
	else goToDate(place.date);
}
