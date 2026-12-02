import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants, waitForRenderedMedia } from '../utils/visual.helpers';

/** The dialog an example opened. The isolated preview itself sits in a sheet with role="dialog". */
function openedDialog(page: Page): Locator {
	return page
		.locator('[role="dialog"]')
		.filter({ hasNot: page.getByTestId('component-preview-animation-host') })
		.first();
}

test.describe('Dialog', () => {
	snapshotVariants('dialog', COMPONENT_IDS.dialog);

	test.describe('Open snapshots', () => {
		for (const id of COMPONENT_IDS.dialog) {
			test(`captures open state in ${id}`, async ({ page }) => {
				const trigger = (await componentPreview(page, id)).locator('button').first();
				await trigger.click();

				const dialog = openedDialog(page);
				await expect(dialog).toBeVisible({ timeout: 3000 });
				await waitForRenderedMedia(page, dialog, id);
				await expect(dialog).toHaveScreenshot(`dialog-open/${id}.png`, { maxDiffPixelRatio: 0.02 });
			});
		}
	});

	test.describe('Behavior', () => {
		test('closes dialog on Escape key', async ({ page }) => {
			const trigger = (await componentPreview(page, 'dialog-01')).locator('button').first();
			await trigger.click();
			const dialog = openedDialog(page);
			await expect(dialog).toBeVisible({ timeout: 3000 });
			await page.keyboard.press('Escape');
			await expect(dialog).not.toBeVisible({ timeout: 3000 });
		});

		test('closes dialog on close button click', async ({ page }) => {
			const trigger = (await componentPreview(page, 'dialog-01')).locator('button').first();
			await trigger.click();
			const dialog = openedDialog(page);
			await expect(dialog).toBeVisible({ timeout: 3000 });
			const closeBtn = dialog.locator('button[aria-label*="close" i], button[aria-label*="Close" i]').first();
			if ((await closeBtn.count()) > 0) {
				await closeBtn.click();
				await expect(dialog).not.toBeVisible({ timeout: 3000 });
			}
		});
	});
});
