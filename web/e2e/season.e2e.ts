// The page "Season" (story A of start page and season). The server's clock is Monday 12 October
// 2026 (DEV_NOW), so the season is 2026-2027. These tests run after the training tests (one
// database, in this order): the games of the fake source and the Tuesday trainings exist.
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	chooseFilter,
	expectAccessible,
	expectFilter,
	expectNoHorizontalScroll,
	watchConsole
} from './helpers';

test.describe.configure({ mode: 'serial' });

const list = (page: Page) => page.getByTestId('season-list');
const month = (page: Page) => page.getByTestId('month');
const row = (page: Page, date: string) =>
	page.locator(`[data-testid="training-row"][data-date="${date}"]`);

/** The day of `date` is the first line below the top part (and the messages). */
async function expectFirstLine(page: Page, date: string) {
	await expect
		.poll(() =>
			page.evaluate((date) => {
				const day = document.querySelector(`[data-day="${date}"]`);
				const top =
					document.querySelector('[data-season-notices]') ??
					document.querySelector('[data-season-bar]');
				if (!day || !top) return 'not there';
				const distance = day.getBoundingClientRect().top - top.getBoundingClientRect().bottom;
				return Math.abs(distance) <= 2 ? 'first line' : distance;
			}, date)
		)
		.toBe('first line');
}

/** `line` is below the top part and the messages, so nothing covers it. */
async function expectInView(page: Page, line: Locator) {
	await expect(line).toBeInViewport();
	const covered = await line.evaluate((line) => {
		const box = line.getBoundingClientRect();
		const top = document.elementFromPoint(box.left + 5, box.top + box.height / 2);
		return !line.contains(top);
	});
	expect(covered, 'covered by the top part').toBe(false);
}

/** The month that the list "Month" shows. */
async function expectMonth(page: Page, name: string) {
	await expect(month(page).locator('option').first()).toHaveText(name);
	await expect(month(page)).toHaveValue('');
}

type Answer = { coming: { date: string }[]; past: { date: string }[] };

/** Changes the answer of the server. */
async function answerWith(page: Page, change: (answer: Answer) => void) {
	await page.route('**/api/season*', async (route) => {
		const answer = await (await route.fetch()).json();
		change(answer);
		await route.fulfill({ json: answer });
	});
}

test('without a team, "Season" shows the trainings and asks for the team', async ({ page }) => {
	// The choose tests end with a club saved without a team.
	await page.goto('/season');
	await expect(page.getByTestId('team-needed')).toHaveText('Choose the team to see its games.');
	await expect(page.getByTestId('training-row').first()).toBeVisible();
	await expect(page.getByTestId('game')).toHaveCount(0);
	// Nor can the game list be read.
	await page.goto('/game-list');
	await expect(page.getByTestId('team-needed')).toHaveText('Choose the team first.');
	await expect(page.getByRole('button', { name: 'Read the game list' })).toHaveCount(0);

	// Choose Blue Drakes M16 1 again for the next tests; the choice reads the game list.
	await page.goto('/choose');
	await page.getByRole('button', { name: 'Other club' }).click();
	await page.getByLabel('Club name').fill('drakes');
	await page.getByRole('button', { name: 'Search' }).click();
	await page.getByTestId('club-result').filter({ hasText: 'Blue Drakes' }).click();
	await page.getByTestId('team-choice').filter({ hasText: 'M16 1' }).click();
	await expect(page.getByTestId('chosen-team')).toHaveText('Blue Drakes M16 1');
	await expect(page.getByTestId('next')).toBeVisible();
});

test('"Season" is first in the links and opens at today', async ({ page }) => {
	const errors = watchConsole(page);
	await page.goto('/');
	const links = page.getByTestId('team-links').getByRole('link');
	await expect(links).toHaveText(['Season', 'Attendance', 'Duties', 'Report', 'More']);
	await links.first().click();

	await expect(page.getByRole('heading', { name: 'Season 2026-2027' })).toBeVisible();
	await expectFilter(page, 'Team', 'Ours');
	await expectFilter(page, 'Type', 'All types');
	// Today has no event: it is a line of the list all the same, with the past above it.
	await expectFirstLine(page, '2026-10-12');
	await expect(list(page).locator('[data-day="2026-10-12"]')).toHaveText('Today · Mon 12 Oct');
	await expectMonth(page, 'Today');
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	const days = await list(page)
		.locator('[data-day]')
		.evaluateAll((days) => days.map((day) => (day as HTMLElement).dataset.day));
	expect(days).toEqual([...days].sort());
	expect(days[0]! < '2026-10-12').toBe(true);

	// A reload opens at today again, also from another place.
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.reload();
	await expectFirstLine(page, '2026-10-12');
	expect(errors).toEqual([]);
});

test('the list is never painted at another place than today', async ({ page }) => {
	// At a first visit the font comes late; other line breaks above today would move the list.
	await page.route('**/*.woff2', async (route) => {
		await new Promise((done) => setTimeout(done, 500));
		await route.continue();
	});
	await page.setViewportSize({ width: 360, height: 844 });
	await page.addInitScript(() => {
		const seen: number[] = [];
		(window as unknown as { seen: number[] }).seen = seen;
		const sample = () => {
			const day = document.querySelector('[data-day="2026-10-12"]');
			const bar = document.querySelector('[data-season-bar]');
			if (day && bar)
				seen.push(Math.round(day.getBoundingClientRect().top - bar.getBoundingClientRect().bottom));
		};
		// After each paint: a message that is sent in the frame arrives when the frame is painted.
		const loop = () =>
			requestAnimationFrame(() => {
				const channel = new MessageChannel();
				channel.port1.onmessage = sample;
				channel.port2.postMessage(0);
				loop();
			});
		loop();
	});
	await page.goto('/season');
	await expectFirstLine(page, '2026-10-12');
	const expectStill = async () => {
		await page.waitForTimeout(300);
		const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
		expect(seen.length).toBeGreaterThan(3);
		expect(seen.filter((distance) => Math.abs(distance) > 2)).toEqual([]);
	};
	await expectStill();
	// Also after a reload from another place.
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.reload();
	await expectFirstLine(page, '2026-10-12');
	await expectStill();
});

test('today is the first line with nothing after it, and with an event today', async ({ page }) => {
	await answerWith(page, (answer) => (answer.coming = []));
	await page.goto('/season');
	await expectFirstLine(page, '2026-10-12');
	await expect(list(page).locator('[data-day]').last()).toHaveAttribute('data-day', '2026-10-12');
	await page.unrouteAll();

	await answerWith(page, (answer) => (answer.coming[0].date = '2026-10-12'));
	await page.goto('/season');
	await expectFirstLine(page, '2026-10-12');
	const today = list(page).locator('[data-day="2026-10-12"]');
	await expect(today.getByTestId('day')).toHaveText('Today · Mon 12 Oct');
	await expect(today.getByRole('listitem')).toHaveCount(1);
});

test('"Month" jumps to a past and a later month, and back to today', async ({ page }) => {
	await page.goto('/season');
	const first = async (start: string) =>
		(await list(page).locator(`[data-day^="${start}"]`).first().getAttribute('data-day'))!;
	const september = await first('2026-09');
	await month(page).selectOption({ label: 'Sept' });
	await expectFirstLine(page, september);
	await expectMonth(page, 'Sept');

	// The month that shows can be chosen again after a scroll.
	await page.evaluate(() => window.scrollBy(0, 300));
	await expectMonth(page, 'Sept');
	await month(page).selectOption(september);
	await expectFirstLine(page, september);

	const december = await first('2026-12');
	await month(page).selectOption(december);
	await expectFirstLine(page, december);
	await expectMonth(page, 'Dec');

	await month(page).selectOption('2026-10-12');
	await expectFirstLine(page, '2026-10-12');
	await expectMonth(page, 'Today');

	// "Month" follows the list: the last event, and further.
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	const last = (await list(page).locator('[data-day]').last().getAttribute('data-day'))!;
	await expectMonth(
		page,
		new Date(`${last}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'short' })
	);
});

test('a last month with one event can be the first line', async ({ page }) => {
	await answerWith(page, (answer) => {
		answer.coming = answer.coming.filter((event) => event.date < '2026-12-01').slice(0, 3);
		answer.coming[2].date = '2027-02-02';
	});
	await page.goto('/season');
	await month(page).selectOption('2027-02-02');
	await expectFirstLine(page, '2027-02-02');
	await expectMonth(page, 'Feb');
});

test('the filters, and the rule for "Not ours" and "Trainings"', async ({ page }) => {
	await page.goto('/season');
	const games = page.getByTestId('game');
	const trainings = page.getByTestId('training-row');
	await expect(games.first()).toBeAttached();
	await expect(trainings.first()).toBeAttached();

	await chooseFilter(page, 'Type', 'Games');
	await expect(trainings).toHaveCount(0);
	await expect(page.locator('[data-testid="game"][data-of-team="false"]')).toHaveCount(0);
	await chooseFilter(page, 'Type', 'Trainings');
	await expect(games).toHaveCount(0);
	await expect(trainings.first()).toBeAttached();

	// Trainings are always ours.
	await chooseFilter(page, 'Team', 'Not ours');
	await expectFilter(page, 'Type', 'All types');
	await expect(trainings).toHaveCount(0);
	await expect(page.locator('[data-testid="game"][data-of-team="true"]')).toHaveCount(0);
	await expect(games.first()).toBeAttached();
	await chooseFilter(page, 'Type', 'Trainings');
	await expectFilter(page, 'Team', 'Ours');
	await expect(games).toHaveCount(0);

	await chooseFilter(page, 'Team', 'All teams');
	await chooseFilter(page, 'Type', 'All types');
	await expect(trainings.first()).toBeAttached();
	await expect(page.locator('[data-testid="game"][data-of-team="false"]').first()).toBeAttached();
});

test('a change of filter stays at the date in view', async ({ page }) => {
	await page.goto('/season');
	// At the line of today it stays there.
	await chooseFilter(page, 'Type', 'Games');
	await expectFirstLine(page, '2026-10-12');
	await expectMonth(page, 'Today');

	// From a training day without a game to the first game after it.
	await chooseFilter(page, 'Type', 'All types');
	await month(page).selectOption({ label: 'Dec' });
	await expectMonth(page, 'Dec');
	await chooseFilter(page, 'Type', 'Games');
	const next = await list(page)
		.locator('[data-day]')
		.evaluateAll((days) =>
			days.map((day) => (day as HTMLElement).dataset.day!).find((day) => day >= '2026-12-01')
		);
	await expectFirstLine(page, next!);
});

test('the rows are those of the start page', async ({ page }) => {
	await page.goto('/season');
	await chooseFilter(page, 'Team', 'All teams');
	// A game of the team: home or away with its opponent, the hall, and the orange bar.
	const ofTeam = page.locator('[data-testid="game"][data-of-team="true"]');
	for (const title of [/^Home game against /, /^Away game at /]) {
		const row = ofTeam.filter({ has: page.getByTestId('game-title').filter({ hasText: title }) });
		await expect(row.first().getByTestId('game-bar')).toHaveCount(1);
	}
	// A game that is not ours: the two teams and no bar.
	const other = page
		.locator('[data-day="2026-10-31"]')
		.locator('[data-testid="game"][data-of-team="false"]')
		.first();
	await expect(other.getByTestId('game-title')).toHaveText(/ – /);
	await expect(other.getByTestId('game-bar')).toHaveCount(0);
	await expect(other.getByTestId('game-places')).toHaveText('Schedule not entered');
	// In the past nothing is left to do for it: lighter, without "Schedule not entered".
	const before = page
		.locator('[data-day="2026-10-03"]')
		.locator('[data-testid="game"][data-of-team="false"]')
		.first();
	await expect(before).toHaveAttribute('data-look', 'lighter');
	await expect(before).not.toContainText('Schedule not entered');
	await expect(before.getByTestId('game-bar')).toHaveCount(0);
	await expectAccessible(page);
	await expectNoHorizontalScroll(page, 320);
});

test('filters that leave no event say so', async ({ page }) => {
	await answerWith(page, (answer) => {
		type Row = { date: string; ours?: boolean };
		answer.past = answer.past.filter((event: Row) => event.ours);
		answer.coming = answer.coming.filter((event: Row) => event.ours);
	});
	await page.goto('/season');
	await chooseFilter(page, 'Team', 'Not ours');
	await expect(page.getByTestId('no-events')).toHaveText('No games of other teams in 2026-2027.');
	await expectInView(page, page.getByTestId('no-events'));
	await expectFirstLine(page, '2026-10-12');
	await expect(list(page)).toHaveText(/Today · Mon 12 Oct/);
});

test('without trainings the hint shows, but not with "Games" or "Not ours"', async ({ page }) => {
	await answerWith(page, (answer) => {
		type Row = { date: string; game?: unknown };
		answer.past = answer.past.filter((event: Row) => event.game);
		answer.coming = answer.coming.filter((event: Row) => event.game);
	});
	await page.goto('/season');
	await expect(page.getByTestId('no-trainings')).toBeInViewport();
	await expectFirstLine(page, '2026-10-12');
	await chooseFilter(page, 'Type', 'Trainings');
	await expect(page.getByTestId('no-events')).toHaveText('No trainings in 2026-2027.');
	await expectInView(page, page.getByTestId('no-events'));
	await expect(page.getByTestId('no-trainings')).toBeInViewport();
	await chooseFilter(page, 'Type', 'Games');
	await expect(page.getByTestId('no-trainings')).toHaveCount(0);
	await chooseFilter(page, 'Team', 'Not ours');
	await chooseFilter(page, 'Type', 'All types');
	await expect(page.getByTestId('no-trainings')).toHaveCount(0);
});

test('the filters are not kept between visits', async ({ page }) => {
	await page.goto('/season');
	await chooseFilter(page, 'Team', 'All teams');
	await chooseFilter(page, 'Type', 'Games');
	await page.getByRole('link', { name: 'Back' }).click();
	await page.getByTestId('team-links').getByRole('link', { name: 'Season' }).click();
	await expectFilter(page, 'Team', 'Ours');
	await expectFilter(page, 'Type', 'All types');
	await expectFirstLine(page, '2026-10-12');
});

test('a tap on a training opens it', async ({ page }) => {
	await page.goto('/season');
	const training = page.getByTestId('training-row').first();
	const date = await training.getAttribute('data-date');
	await training.getByRole('button').first().click();
	await expect(page).toHaveURL(new RegExp(`/training/${date}$`));
});

test('"Add training" on "Season"', async ({ page }) => {
	await page.goto('/season');
	await chooseFilter(page, 'Type', 'Trainings');
	await month(page).selectOption({ label: 'Nov' });
	await page.getByRole('button', { name: 'Add training' }).click();
	const form = page.getByTestId('add-training');
	await expect(form.getByLabel('Date')).toHaveAttribute('min', '2026-07-01');
	await expect(form.getByLabel('Date')).toHaveAttribute('max', '2027-06-30');
	await form.getByLabel('Date').fill('2026-11-28');
	await form.getByLabel('Start').fill('10:00');
	await form.getByLabel('End').fill('11:30');
	await form.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(/\/training\/2026-11-28$/);
	await expect(page.getByTestId('training-heading')).toHaveText('Sat 28 Nov · 10:00–11:30');

	// "Back" returns to "Season" with the same filters and place, where the training shows as a row.
	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page).toHaveURL(/\/season\?season=2026-2027$/);
	await expectFilter(page, 'Type', 'Trainings');
	await expectMonth(page, 'Nov');
	await expect(page.locator('[data-testid="training-row"][data-date="2026-11-28"]')).toContainText(
		'extra'
	);
});

test('the form of "Add training" and its error are in view at today', async ({ page }) => {
	await page.goto('/season');
	await expectFirstLine(page, '2026-10-12');
	await page.getByRole('button', { name: 'Add training' }).click();
	const form = page.getByTestId('add-training');
	await expect(form.getByLabel('Date')).toBeInViewport();
	await expect(form.getByRole('button', { name: 'Save' })).toBeInViewport();
	await expectFirstLine(page, '2026-10-12');
	await expectAccessible(page);
	await form.getByRole('button', { name: 'Cancel' }).click();
	await expect(form).toHaveCount(0);
	await expectFirstLine(page, '2026-10-12');
});

test('"Cancel" on a training day not opened, also when it fails', async ({ page }) => {
	await page.goto('/season');
	const training = row(page, '2026-12-01');
	const cancel = training.getByRole('button', { name: 'Cancel training of Tue 1 Dec' });
	await page.route('**/api/trainings/**', (route) => route.fulfill({ status: 500, json: {} }));
	await cancel.click();
	await expect(page.getByTestId('notices').getByRole('alert')).toBeInViewport();
	await expect(training).toBeInViewport();
	await page.unrouteAll();

	await cancel.click();
	await expect(training.getByTestId('training-status')).toHaveText('Cancelled');
	await expect(training).toBeInViewport();
	await expect(training).toHaveAttribute('data-look', 'lighter');
	await expect(training.getByRole('button', { name: /^Cancel/ })).toHaveCount(0);
	await expect(page.getByTestId('notices')).toHaveCount(0);
	// A cancelled training always shows.
	await page.reload();
	await expect(training.getByTestId('training-status')).toHaveText('Cancelled');
});

test('after a reading on the page "Game list", "Season" shows the new games', async ({ page }) => {
	// After the tap, "Season" answers with another hall.
	let read = false;
	await page.route('**/api/readings', async (route) => {
		read = true;
		await route.continue();
	});
	await page.route('**/api/season*', async (route) => {
		const answer = await (await route.fetch()).json();
		const first = answer.coming.find(
			(event: { game?: { reason: string } }) => event.game?.reason === 'team'
		);
		if (read && first) first.game.hall = 'Read again';
		await route.fulfill({ json: answer });
	});
	await page.goto('/season');
	await expect(page.getByTestId('game').first()).toBeAttached();
	await expect(page.getByText('Read again')).toHaveCount(0);

	await page.goto('/game-list');
	await page.getByRole('button', { name: 'Read the game list' }).click();
	await expect(page.getByTestId('reading-result')).toBeVisible();
	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page).toHaveURL(/\/more$/);
	await page.getByRole('link', { name: 'Back' }).click();
	await page.getByTestId('team-links').getByRole('link', { name: 'Season' }).click();
	await expect(list(page).getByText('Read again')).toBeVisible();
	await page.unrouteAll({ behavior: 'ignoreErrors' });

	// An earlier season has no "Add training".
	await page.goto('/season?season=2025-2026');
	await expect(page.getByTestId('season-empty')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Add training' })).toHaveCount(0);
});

test('"Back" returns to the page the training was opened from', async ({ page }) => {
	// From the line of training days not opened on "Attendance".
	await page.goto('/attendance');
	await page.getByTestId('not-opened').getByRole('link').click();
	await expect(page).toHaveURL(/\/training\/\d{4}-\d{2}-\d{2}\?from=attendance$/);
	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page).toHaveURL(/\/attendance\?season=2026-2027$/);

	// "Change" to another date keeps where the training was opened from.
	await page.goto('/training/2026-11-28?from=start');
	await page.getByRole('button', { name: 'Change' }).click();
	const change = page.getByTestId('change-training');
	await change.getByLabel('Date').fill('2026-11-29');
	await change.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(/\/training\/2026-11-29\?from=start$/);
	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page).toHaveURL(/\/$/);
});

test('"Back" after "Change" of the date keeps the filters and the place', async ({ page }) => {
	await page.goto('/season');
	await chooseFilter(page, 'Type', 'Trainings');
	await month(page).selectOption({ label: 'Nov' });
	const top = async () =>
		Math.round((await list(page).locator('[data-day="2026-11-17"]').boundingBox())!.y);
	const before = await top();
	await list(page)
		.locator('[data-day="2026-11-29"]')
		.getByTestId('training-row')
		.getByRole('button')
		.first()
		// Not a tap: that scrolls the row into view, and then the place is another one.
		.dispatchEvent('click');
	await expect(page).toHaveURL(/\/training\/2026-11-29$/);

	// Two changes; the second one sets the first date again.
	for (const date of ['2026-11-30', '2026-11-29']) {
		await page.getByRole('button', { name: 'Change' }).click();
		const change = page.getByTestId('change-training');
		await change.getByLabel('Date').fill(date);
		await change.getByRole('button', { name: 'Save' }).click();
		await expect(page).toHaveURL(new RegExp(`/training/${date}$`));
	}
	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page).toHaveURL(/\/season\?season=2026-2027$/);
	await expectFilter(page, 'Type', 'Trainings');
	await expectMonth(page, 'Nov');
	expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(2);
});

test('a return from a training or a game keeps the filters and the place', async ({ page }) => {
	await page.goto('/season');
	await chooseFilter(page, 'Team', 'All teams');
	await chooseFilter(page, 'Type', 'Trainings');
	await month(page).selectOption({ label: 'Nov' });
	// In the middle of the month, not at the heading of a day.
	await page.evaluate(() => window.scrollBy(0, 260));
	const training = list(page).locator('[data-day="2026-11-17"]').getByTestId('training-row');
	const top = async (of: typeof training) => Math.round((await of.boundingBox())!.y);
	await expect(training).toBeInViewport();
	const before = await top(training);
	await training.getByRole('button').first().click();
	await expect(page).toHaveURL(/\/training\/2026-11-17$/);

	// With "Back".
	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page).toHaveURL(/\/season\?season=2026-2027$/);
	await expectFilter(page, 'Team', 'All teams');
	await expectFilter(page, 'Type', 'Trainings');
	expect(Math.abs((await top(training)) - before)).toBeLessThanOrEqual(2);

	// With the browser's back, from a game.
	await chooseFilter(page, 'Type', 'Games');
	const game = page.getByTestId('game').nth(3);
	await game.scrollIntoViewIfNeeded();
	await game.getByTestId('game-link').click();
	await expect(page).toHaveURL(/\/game\//);
	await page.goBack();
	await expectFilter(page, 'Type', 'Games');
	await expect(game).toBeInViewport();

	// A new visit from the start page opens with the filters of the start, at today.
	await page.goto('/');
	await page.getByTestId('team-links').getByRole('link', { name: 'Season' }).click();
	await expectFilter(page, 'Team', 'Ours');
	await expectFirstLine(page, '2026-10-12');
});

test('"Delete training" goes to "Season", at the same place', async ({ page }) => {
	await page.goto('/season');
	await chooseFilter(page, 'Type', 'Trainings');
	await row(page, '2026-11-29').getByRole('button').first().click();
	await expect(page).toHaveURL(/\/training\/2026-11-29$/);
	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByRole('button', { name: 'Delete training' }).click();
	await expect(page).toHaveURL(/\/season\?season=2026-2027$/);
	await expect(page.locator('[data-testid="training-row"][data-date="2026-11-29"]')).toHaveCount(0);
	await expectFilter(page, 'Type', 'Trainings');
	await expect(row(page, '2026-12-01')).toBeInViewport();
});

test('another season is in the address and kept after a reload', async ({ page }) => {
	await page.goto('/season?season=2025-2026');
	await expect(page.getByRole('heading', { name: 'Season 2025-2026' })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Season 2025-2026' })).toBeVisible();
	await expect(page.getByTestId('season-empty')).toHaveText(
		'No games or trainings in 2025-2026 yet.'
	);
	await expect(page.getByTestId('no-trainings')).toHaveText(
		'No training days or trainings this season. Add a weekly training in Settings.'
	);
	await page.getByTestId('season-choice').selectOption('2026-2027');
	await expect(page).toHaveURL(/\/season\?season=2026-2027$/);
	await expect(page.getByRole('heading', { name: 'Season 2026-2027' })).toBeVisible();
});

test('another season opens with the filters of the start', async ({ page }) => {
	await page.route('**/api/season*', async (route) => {
		const answer = await (await route.fetch()).json();
		await route.fulfill({ json: { ...answer, seasons: ['2026-2027', '2025-2026'] } });
	});
	await page.goto('/season');
	await chooseFilter(page, 'Team', 'All teams');
	await chooseFilter(page, 'Type', 'Games');
	await page.getByTestId('season-choice').selectOption('2025-2026');
	await expect(page).toHaveURL(/\/season\?season=2025-2026$/);
	await expectFilter(page, 'Team', 'Ours');
	await expectFilter(page, 'Type', 'All types');
});

test('a season that cannot be read', async ({ page }) => {
	await page.goto('/season?season=abc');
	await expect(page.getByTestId('invalid-season')).toHaveText('This season cannot be read.');
	await page.getByRole('link', { name: 'Current season' }).click();
	await expect(page.getByRole('heading', { name: 'Season 2026-2027' })).toBeVisible();
});

test('an earlier season opens at its first event, without "Today"', async ({ page }) => {
	// The events of this season as those of an earlier one.
	await page.route('**/api/season*', async (route) => {
		const current = await (await page.request.get('/api/season')).json();
		const answer = await (await route.fetch()).json();
		answer.past = [...current.past, ...current.coming];
		await route.fulfill({ json: answer });
	});
	await page.goto('/season?season=2025-2026');
	await expect(list(page).getByTestId('week').first()).toBeInViewport();
	await expect(
		page.getByTestId('game').or(page.getByTestId('training-row')).first()
	).toBeInViewport();
	await expect(page.getByText('Today')).toHaveCount(0);
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('the top part is small, and nothing is cut off on a small phone', async ({ page }) => {
	const errors = watchConsole(page);
	// Also with more than one season: then the season is a choice.
	let seasons = ['2026-2027', '2025-2026'];
	await page.route('**/api/season*', async (route) => {
		const answer = await (await route.fetch()).json();
		await route.fulfill({ json: { ...answer, seasons } });
	});
	for (const choice of [seasons, ['2026-2027']]) {
		seasons = choice;
		for (const width of [390, 360, 320]) {
			await page.setViewportSize({ width, height: 844 });
			await page.goto('/season');
			await expectFirstLine(page, '2026-10-12');
			const bar = (await page.getByTestId('season-bar').boundingBox())!;
			expect(bar.y + bar.height).toBeLessThanOrEqual(200);
			// A list that is narrower than its longest choice cuts it off; the same for the rest.
			const cut = await page.getByTestId('season-bar').evaluate((bar) =>
				[...bar.querySelectorAll<HTMLElement>('select, a, button, h1:not(.sr-only)')]
					.filter((element) => {
						const width = element.offsetWidth;
						const copy = element.cloneNode(true) as HTMLElement;
						copy.style.cssText = 'position:absolute;width:max-content;flex:none;max-width:none';
						element.parentElement!.append(copy);
						const needed = copy.offsetWidth;
						copy.remove();
						return needed > width + 1;
					})
					.map((element) => element.getAttribute('aria-label') ?? element.textContent)
			);
			expect(cut, `cut off at ${width}`).toEqual([]);
			await expectNoHorizontalScroll(page, width);
		}
	}
	await expect(page.getByRole('button', { name: 'Add training' })).toBeVisible();
	for (const colorScheme of ['light', 'dark'] as const) {
		await page.emulateMedia({ colorScheme });
		await expectAccessible(page);
	}
	expect(errors).toEqual([]);
});

test('on a low screen the top part scrolls away', async ({ page }) => {
	await page.setViewportSize({ width: 844, height: 390 });
	await page.goto('/season');
	const today = list(page).locator('[data-day="2026-10-12"]');
	await expect(today).toBeInViewport();
	await expect(page.getByTestId('season-bar')).not.toBeInViewport();
	const header = (await page.getByRole('banner').boundingBox())!;
	expect(Math.abs((await today.boundingBox())!.y - header.height)).toBeLessThanOrEqual(2);
	// A message is in view all the same.
	await page.route('**/api/trainings/**', (route) => route.fulfill({ status: 500, json: {} }));
	await page
		.getByRole('button', { name: /^Cancel training of/ })
		.last()
		.click();
	await expect(page.getByRole('alert')).toBeInViewport();
});
