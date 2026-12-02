import type { Locator } from '@playwright/test';
import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, expectPreviewScreenshot, snapshotVariants } from '../utils/visual.helpers';

async function activateTab(card: Locator, tabIndex: number): Promise<void> {
	const targetTab = card.locator('[role="tab"]').nth(tabIndex);
	await targetTab.click({ force: true });
	await expect(targetTab).toHaveAttribute('data-state', 'active');

	const activePanels = card.locator('[role="tabpanel"]:not([hidden]):not([data-state="inactive"])');
	await expect(activePanels).toHaveCount(1);
}

test.describe('Tabs', () => {
	snapshotVariants('tabs', COMPONENT_IDS.tabs);

	// Each test also checks that the second and third tabs open, so it covers the tab behavior too.
	for (const id of COMPONENT_IDS.tabs) {
		test(`visual regression — ${id} second and third tab`, async ({ page }) => {
			const card = await componentPreview(page, id);
			await card.scrollIntoViewIfNeeded();
			const totalTabs = await card.locator('[role="tab"]').count();
			expect(totalTabs, `${id} should expose at least two tabs`).toBeGreaterThanOrEqual(2);

			await activateTab(card, 1);
			await expectPreviewScreenshot(page, card, `tabs-open-second/${id}.png`, { soft: true });

			if (totalTabs >= 3) {
				await activateTab(card, 2);
				await expectPreviewScreenshot(page, card, `tabs-open-third/${id}.png`, { soft: true });
			}
		});
	}
});
