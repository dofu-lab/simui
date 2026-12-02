import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { mockDate } from '../utils/fixed-date';
import { componentPreview, snapshotVariants } from '../utils/visual.helpers';

/** The dialog the calendar opened. The isolated preview itself sits in a sheet with role="dialog". */
function openedDialog(page: Page): Locator {
	return page.getByRole('dialog').filter({ hasNot: page.getByTestId('component-preview-animation-host') });
}

test.describe('Event Calendar', () => {
	test.beforeEach(async ({ page }) => {
		// The event calendar renders the current month, so pin "today" before the page loads.
		await mockDate(page);
	});

	snapshotVariants('event-calendar', COMPONENT_IDS['event-calendar'], { maxDiffPixelRatio: 0.02 });

	test.describe('Behavior', () => {
		test.beforeEach(async ({ page }) => {
			await componentPreview(page, 'event-calendar-01');
		});

		test('event dialog remains reactive with OnPush change detection', async ({ page }) => {
			await page.getByRole('button', { name: 'New Event' }).click();

			const dialog = openedDialog(page);
			await expect(dialog).toBeVisible();
			await expect(dialog.getByText('Start time')).toBeVisible();

			await dialog.getByText('All day').click();
			await expect(dialog.getByText('Start time')).toBeHidden();

			await dialog.getByRole('button', { name: 'Cancel' }).click();
			await expect(dialog).toBeHidden();
		});

		test('calendar views render from the same event data', async ({ page }) => {
			await expect(page.getByText('Team Meeting').first()).toBeVisible();

			await page.getByRole('button', { name: /Month/ }).click();
			await page.getByRole('menuitem', { name: /Week/ }).click();
			await expect(page.locator('[data-slot="week-view"]')).toBeVisible();
			await expect(page.getByText('Team Meeting').first()).toBeVisible();

			await page.getByRole('button', { name: /Week/ }).click();
			await page.getByRole('menuitem', { name: /Day/ }).click();
			await expect(page.locator('[data-slot="day-view"]')).toBeVisible();
			await expect(page.getByText('Team Meeting').first()).toBeVisible();

			await page.getByRole('button', { name: /Day/ }).click();
			await page.getByRole('menuitem', { name: /Agenda/ }).click();
			await expect(page.getByText('Team Meeting').first()).toBeVisible();
		});

		test('clicking an empty day slot opens event creation dialog', async ({ page }) => {
			await page.getByRole('button', { name: /Month/ }).click();
			await page.getByRole('menuitem', { name: /Day/ }).click();

			await page
				.locator('[id^="day-Wed Jan 15 2025 09:00"]')
				.first()
				.click({ position: { x: 8, y: 8 } });

			const dialog = openedDialog(page);
			await expect(dialog).toBeVisible();
			await expect(dialog.getByText('Start time')).toBeVisible();
			await expect(dialog.getByText('End time')).toBeVisible();
		});
	});
});
