import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants, waitForRenderedMedia } from '../utils/visual.helpers';

async function getPopoverTrigger(card: Locator, id: string): Promise<Locator> {
	const variantHost = card.locator(`sim-${id}`);
	const triggerByDirective = variantHost.locator('[hlmPopoverTrigger]').first();
	if ((await triggerByDirective.count()) > 0) {
		return triggerByDirective;
	}

	return variantHost.getByRole('button').first();
}

async function openPopoverForVariant(page: Page, id: string): Promise<Locator> {
	const card = await componentPreview(page, id);
	const trigger = await getPopoverTrigger(card, id);
	await expect(trigger).toBeVisible();
	await trigger.click();
	await expect(trigger).toHaveAttribute('aria-expanded', 'true', { timeout: 3000 });
	return trigger;
}

test.describe('Popover', () => {
	snapshotVariants('popover', COMPONENT_IDS.popover);

	// Each test opens, captures, and closes the popover, so it also covers the open/close behavior.
	for (const id of COMPONENT_IDS.popover) {
		test(`visual regression — ${id} open, then closes on Escape`, async ({ page }) => {
			const trigger = await openPopoverForVariant(page, id);
			const popover = page.locator('[data-slot="popover-content"]:visible').last();
			await expect(popover).toBeVisible();
			await waitForRenderedMedia(page, popover, id);
			await expect.soft(popover).toHaveScreenshot(`popover/open-${id}.png`, { maxDiffPixelRatio: 0.02 });

			await page.keyboard.press('Escape');
			await expect(trigger).toHaveAttribute('aria-expanded', 'false', { timeout: 3000 });
		});
	}
});
