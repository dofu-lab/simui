import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { mockDate } from '../utils/fixed-date';
import { componentPreview, snapshotVariants } from '../utils/visual.helpers';

const TOAST_TRIGGER_VARIANTS = [
	'notification-27',
	'notification-28',
	'notification-29',
	'notification-30',
	'notification-31',
	'notification-32',
	'notification-33',
];

test.describe('Notification', () => {
	test.beforeEach(async ({ page }) => {
		// notification-27's toast description renders the current time, so pin it before the page loads.
		await mockDate(page);
	});

	snapshotVariants('notification', COMPONENT_IDS.notification);

	for (const variantId of TOAST_TRIGGER_VARIANTS) {
		test(`visual regression — ${variantId} toast`, async ({ page }) => {
			const trigger = (await componentPreview(page, variantId)).locator('button').first();
			await expect(trigger).toBeVisible();
			await trigger.click();

			const toast = page.locator('[data-sonner-toast]').first();
			await expect(toast).toBeVisible({ timeout: 5000 });
			await expect(toast).toHaveScreenshot(`notification/${variantId}-toast.png`, { maxDiffPixelRatio: 0.02 });
		});
	}

	test.describe('Behavior', () => {
		test('static notification renders with expected structure', async ({ page }) => {
			// notification-01 is a static alert card; verify it renders
			const card = await componentPreview(page, 'notification-01');
			await expect(card.locator('sim-notification-01')).toBeVisible();
		});
	});
});
