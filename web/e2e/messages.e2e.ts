// The pages of the messages and their buttons (stories C, D and E of duties). The server's clock is
// Monday 12 October 2026 (DEV_NOW), and the test data has no game in that week; other tests depend
// on that. So the tests with a message fix the answers of the server here;
// `crates/server/tests/server/messages.rs` tests the text from stored data, and that the button and the
// message agree.
import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalScroll, watchConsole } from './helpers';

const TEXT = `Week 12 oktober – 18 oktober

Tafel en scheidsrechter:
za 17 okt 16:00 Blue Drakes X12 1 – De Dunckers X12 1
  Scheidsrechter: Gijs
  Tafel: Eva, nog 1 open`;

/** The answers of the server for a week with a message. */
async function answers(page: Page, text: string) {
	await page.route('**/api/start', async (route) => {
		const response = await route.fetch();
		const answer = await response.json();
		await route.fulfill({
			response,
			json: { ...answer, messages: { ...answer.messages, week: true } }
		});
	});
	await page.route('**/api/messages/week', (route) => route.fulfill({ json: { text } }));
}

test('the start page opens the message of the week, and "Back" returns', async ({ page }) => {
	const errors = watchConsole(page);
	await answers(page, TEXT);
	await page.goto('/');
	const messages = page.getByTestId('messages');
	// One quiet link, without a heading "Messages".
	await expect(messages.getByRole('heading')).toHaveCount(0);
	await expect(messages.getByRole('link')).toHaveText(['Message of the week ›']);
	await messages.getByRole('link', { name: 'Message of the week' }).click();
	await expect(page).toHaveURL(/\/messages\/week$/);

	await expect(page.getByTestId('message-text')).toHaveText(TEXT);

	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page.getByTestId('messages')).toBeVisible();
	expect(errors).toEqual([]);
});

test('"Copy" puts the text of the message on the clipboard', async ({ page }) => {
	const errors = watchConsole(page);
	await answers(page, TEXT);
	await page.goto('/messages/week');

	await page.getByTestId('copy').click();
	await expect(page.getByTestId('copy-state')).toHaveText('Copied');
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT);
	expect(errors).toEqual([]);
});

test('when the browser refuses the clipboard, the text stays to select', async ({ page }) => {
	await page.addInitScript(() => {
		navigator.clipboard.writeText = () =>
			Promise.reject(new DOMException('Refused', 'NotAllowedError'));
	});
	await answers(page, TEXT);
	await page.goto('/messages/week');
	await page.getByTestId('copy').click();
	await expect(page.getByTestId('copy-state')).toHaveText('Select the text and copy it.');
	await expect(page.getByTestId('message-text')).toHaveText(TEXT);
});

test('the message page fits a phone and is accessible', async ({ page }) => {
	await answers(page, TEXT);
	await page.goto('/messages/week');
	await expect(page.getByTestId('message-text')).toBeVisible();
	await expectNoHorizontalScroll(page, 390);
	await expectAccessible(page);
});

test('without a message of the week the start page has no button for it, and the page says so', async ({
	page
}) => {
	// The real answers: the test data has nothing in this week.
	await page.goto('/');
	await expect(page.getByTestId('next')).toBeVisible();
	// No places this week: no committee message on the start page either (it is on "Duties").
	await expect(page.getByTestId('messages')).toHaveCount(0);

	await page.goto('/messages/week');
	await expect(page.getByTestId('no-message')).toHaveText('No message this week.');
	await expect(page.getByTestId('copy')).toHaveCount(0);
});

// The committee message exists in every week, so these tests read the real routes. The test data
// has no game in the week of the clock.
const COMMITTEE = `Tafel en scheidsrechters Blue Drakes M16 1, week 12 oktober – 18 oktober

Geen tafel- of scheidsrechtersdiensten deze week.`;

test('the start page opens the committee message, and "Back" returns', async ({ page }) => {
	const errors = watchConsole(page);
	// A week with places of the team: the start page offers the committee message.
	await page.route('**/api/start', async (route) => {
		const start = await (await route.fetch()).json();
		start.messages.committee = true;
		await route.fulfill({ json: start });
	});
	await page.goto('/');
	await page.getByTestId('messages').getByRole('link', { name: 'Committee message' }).click();
	await expect(page).toHaveURL(/\/messages\/committee$/);
	await expect(page.getByRole('heading', { name: 'Committee message' })).toBeVisible();
	await expect(page.getByTestId('message-text')).toHaveText(COMMITTEE);

	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page.getByTestId('messages')).toBeVisible();
	expect(errors).toEqual([]);
});

test('"Duties" opens the committee message, and "Back" returns to "Duties"', async ({ page }) => {
	const errors = watchConsole(page);
	await page.goto('/duties');
	await page.getByTestId('overviews').getByRole('link', { name: 'Committee message' }).click();
	await expect(page).toHaveURL(/\/messages\/committee\?from=duties$/);
	await expect(page.getByTestId('message-text')).toHaveText(COMMITTEE);

	await page.getByRole('link', { name: 'Back' }).click();
	await expect(page).toHaveURL(/\/duties$/);
	await expect(page.getByTestId('overviews')).toBeVisible();
	expect(errors).toEqual([]);
});

test('without a team the committee page says so', async ({ page }) => {
	await page.route('**/api/messages/committee', (route) => route.fulfill({ json: { text: null } }));
	await page.goto('/messages/committee');
	await expect(page.getByTestId('no-message')).toHaveText('No message: no team chosen.');
	await expect(page.getByTestId('copy')).toHaveCount(0);
});

test('"Copy" puts the committee message on the clipboard', async ({ page }) => {
	await page.goto('/messages/committee');
	await page.getByTestId('copy').click();
	await expect(page.getByTestId('copy-state')).toHaveText('Copied');
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(COMMITTEE);
});

test('the committee message fits a phone and is accessible', async ({ page }) => {
	await page.goto('/messages/committee');
	await expect(page.getByTestId('message-text')).toBeVisible();
	await expectNoHorizontalScroll(page, 390);
	await expectAccessible(page);
});

const OVERVIEWS = [
	{
		name: 'Driving overview',
		path: 'driving',
		text: `Rijden Blue Drakes M16 1

za 31 okt 14:30 Uit tegen B.Z. '72 M16 1, Woerden
  Anna, Bram, Cas, nog 1 open`
	},
	{
		name: 'Table and referee overview',
		path: 'table-referee',
		text: `Tafel en scheidsrechter Blue Drakes M16 1

Geen tafel- of scheidsrechtersdiensten gepland.`
	}
];

async function overviewAnswer(page: Page, path: string, text: string | null) {
	await page.route(`**/api/messages/${path}`, (route) => route.fulfill({ json: { text } }));
}

for (const { name, path, text } of OVERVIEWS) {
	test(`"Duties" opens the ${name}, and "Back" returns`, async ({ page }) => {
		const errors = watchConsole(page);
		await overviewAnswer(page, path, text);
		await page.goto('/duties');
		await page.getByTestId('overviews').getByRole('link', { name }).click();
		await expect(page).toHaveURL(new RegExp(`/duties/${path}$`));
		await expect(page.getByRole('heading', { name })).toBeVisible();
		await expect(page.getByTestId('message-text')).toHaveText(text);

		await page.getByRole('link', { name: 'Back' }).click();
		await expect(page).toHaveURL(/\/duties$/);
		expect(errors).toEqual([]);
	});

	test(`without a team the ${name} says so`, async ({ page }) => {
		await overviewAnswer(page, path, null);
		await page.goto(`/duties/${path}`);
		await expect(page.getByTestId('no-message')).toHaveText('No overview: no team chosen.');
		await expect(page.getByTestId('copy')).toHaveCount(0);
	});

	test(`the ${name} fits a phone and is accessible`, async ({ page }) => {
		await overviewAnswer(page, path, text);
		await page.goto(`/duties/${path}`);
		await expect(page.getByTestId('message-text')).toBeVisible();
		await expectNoHorizontalScroll(page, 390);
		await expectAccessible(page);
	});
}

test('"Copy" puts an overview that says "Geen …" on the clipboard', async ({ page }) => {
	const { path, text } = OVERVIEWS[1];
	await overviewAnswer(page, path, text);
	await page.goto(`/duties/${path}`);
	await page.getByTestId('copy').click();
	await expect(page.getByTestId('copy-state')).toHaveText('Copied');
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
});
