// The page "Season": one list of all events, the filters "Team" and "Type", the months to jump to,
// the empty line and the week headings. The server says for each event whether it is ours and what
// is lighter, and gives it its ISO week.
import type { EventView, SeasonAnswer } from '#lib/api/client.js';
import type { Place } from '#lib/place.js';
import { keepReturn, takeReturn } from '#lib/return.js';

export type TeamFilter = 'ours' | 'not_ours' | 'all';
export type TypeFilter = 'all' | 'games' | 'trainings';
export type Filters = { team: TeamFilter; type: TypeFilter };

export const teamFilters: { value: TeamFilter; label: string }[] = [
	{ value: 'ours', label: 'Ours' },
	{ value: 'not_ours', label: 'Not ours' },
	{ value: 'all', label: 'All teams' }
];

export const typeFilters: { value: TypeFilter; label: string }[] = [
	{ value: 'all', label: 'All types' },
	{ value: 'games', label: 'Games' },
	{ value: 'trainings', label: 'Trainings' }
];

/** The filters at each visit. */
export const startFilters = (): Filters => ({ team: 'ours', type: 'all' });

/** Trainings are always ours: "Not ours" while "Trainings" is on sets "All types". */
export function chooseTeam(filters: Filters, team: TeamFilter): Filters {
	return { team, type: team === 'not_ours' && filters.type === 'trainings' ? 'all' : filters.type };
}

/** "Trainings" while "Not ours" is on sets "Ours" (see `chooseTeam`). */
export function chooseType(filters: Filters, type: TypeFilter): Filters {
	return {
		team: type === 'trainings' && filters.team === 'not_ours' ? 'ours' : filters.team,
		type
	};
}

/** What "Season" keeps while a training or a game opened from it is shown (`return.ts`). */
type Return = { season: string; filters: Filters; place: Place | null };

/** Keeps the filters and the place of the page before it opens the training or game of `key`. */
export function keepForReturn(season: string, key: string, filters: Filters, place: Place | null) {
	keepReturn<Return>('season', key, { season, filters, place });
}

/** What was kept for a return from the training or game of `key` in `season`, once; else
 * `null`. */
export function takeForReturn(season: string, key: string | undefined): Return | null {
	const kept = takeReturn<Return>('season', key);
	// A tab that was open during a release can hold what the older page kept.
	return kept?.season === season && kept.filters ? kept : null;
}

/** All events of the season, earliest date first. The order within a date is that of the server. */
export function allEvents(answer: Pick<SeasonAnswer, 'coming' | 'past'>): EventView[] {
	return [...answer.past, ...answer.coming].sort((a, b) =>
		a.date < b.date ? -1 : a.date > b.date ? 1 : 0
	);
}

/** The events that fit both filters. */
export function visible(events: EventView[], filters: Filters): EventView[] {
	return events.filter(
		(event) =>
			(filters.team === 'all' || event.ours === (filters.team === 'ours')) &&
			(filters.type === 'all' || !!event.training === (filters.type === 'trainings'))
	);
}

/** The line when no event fits: "No games of other teams in 2026-2027." */
export function emptyLine(filters: Filters, season: string): string {
	if (filters.type === 'trainings') return `No trainings in ${season}.`;
	if (filters.team === 'not_ours') return `No games of other teams in ${season}.`;
	const what = filters.type === 'games' ? 'games' : 'events';
	return filters.team === 'ours'
		? `No ${what} of the team in ${season}.`
		: `No ${what} in ${season}.`;
}

/** The months with an event, each with the date of its first event. */
export function monthsOf(events: EventView[]): { month: string; first: string }[] {
	const months: { month: string; first: string }[] = [];
	for (const { date } of events) {
		const month = date.slice(0, 7);
		if (months.at(-1)?.month !== month) months.push({ month, first: date });
	}
	return months;
}

/** "Jan" for a date or month such as "2027-01". */
export function monthName(month: string): string {
	return new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Europe/Amsterdam' }).format(
		new Date(`${month.slice(0, 7)}-15T12:00:00Z`)
	);
}

/** "26 Oct" for a Dutch date such as "2026-10-26". */
function dayMonth(date: string): string {
	return new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		timeZone: 'Europe/Amsterdam'
	}).format(new Date(`${date}T12:00:00Z`));
}

/** "Week 44 · 26 Oct – 1 Nov". */
export function weekHeading(
	week: Pick<EventView, 'week' | 'week_first_day' | 'week_last_day'>
): string {
	return `Week ${week.week} · ${dayMonth(week.week_first_day)} – ${dayMonth(week.week_last_day)}`;
}

/** The events grouped by date; the order of the server stays ("Next" on the start page). */
export function groupByDate(events: EventView[]): { date: string; events: EventView[] }[] {
	const days: { date: string; events: EventView[] }[] = [];
	for (const event of events) {
		const last = days.at(-1);
		if (last?.date === event.date) last.events.push(event);
		else days.push({ date: event.date, events: [event] });
	}
	return days;
}

type Week = Pick<EventView, 'week' | 'week_first_day' | 'week_last_day'>;
type Day = { date: string; events: EventView[] };

/** The ISO week of `date`, for today without an event; the server gives the week of each event. */
function weekOf(date: string): Week {
	const dayLength = 24 * 60 * 60 * 1000;
	const monday = (time: number) => time - ((new Date(time).getUTCDay() + 6) % 7) * dayLength;
	const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
	const first = monday(Date.parse(`${date}T12:00:00Z`));
	// The year of an ISO week is that of its Thursday; 4 January is always in week 1.
	const year = new Date(first + 3 * dayLength).getUTCFullYear();
	const weekOne = monday(Date.parse(`${year}-01-04T12:00:00Z`));
	return {
		week: Math.round((first - weekOne) / (7 * dayLength)) + 1,
		week_first_day: iso(first),
		week_last_day: iso(first + 6 * dayLength)
	};
}

/** The events grouped by week, then by date, in their order. With `today`, that date is always one
 * of the days, also without an event. */
export function groupByWeek(
	events: EventView[],
	today: string | null
): { week: Week; days: Day[] }[] {
	const days = groupByDate(events);
	if (today && !days.some((day) => day.date === today)) {
		const next = days.findIndex((day) => day.date > today);
		days.splice(next === -1 ? days.length : next, 0, { date: today, events: [] });
	}
	const weeks: { week: Week; days: Day[] }[] = [];
	for (const day of days) {
		const week = day.events[0] ?? weekOf(day.date);
		const last = weeks.at(-1);
		if (last?.week.week_first_day === week.week_first_day) last.days.push(day);
		else weeks.push({ week, days: [day] });
	}
	return weeks;
}
