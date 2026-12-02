import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants } from '../utils/visual.helpers';

test.describe('Breadcrumb', () => {
	snapshotVariants('breadcrumb', COMPONENT_IDS.breadcrumb);

	test.describe('Behavior', () => {
		test('breadcrumb links have href attributes', async ({ page }) => {
			const links = (await componentPreview(page, 'breadcrumb-01')).locator('a');
			const count = await links.count();
			expect(count).toBeGreaterThan(0);
			for (let i = 0; i < count; i++) {
				const href = await links.nth(i).getAttribute('href');
				expect(href).not.toBeNull();
			}
		});

		test('opens the dropdown menu when pressing the breadcrumb ellipsis in breadcrumb-01', async ({ page }) => {
			const card = await componentPreview(page, 'breadcrumb-01');
			const trigger = card.locator('hlm-breadcrumb-ellipsis');
			const menu = page.locator('[role="menu"]').first();
			await trigger.dispatchEvent('click');
			await expect(menu).toBeVisible({ timeout: 3000 });
			await expect.soft(menu).toHaveScreenshot(`breadcrumb-menu/breadcrumb-01.png`);
		});

		test('opens the dropdown menu when pressing the breadcrumb ellipsis in breadcrumb-02', async ({ page }) => {
			const card = await componentPreview(page, 'breadcrumb-02');
			const trigger = card.locator('[data-slot="dropdown-menu-trigger"]');
			const menu = page.locator('[role="menu"]').first();
			await trigger.dispatchEvent('click');
			await expect(menu).toBeVisible({ timeout: 3000 });
			await expect.soft(menu).toHaveScreenshot(`breadcrumb-menu/breadcrumb-02.png`);
		});
	});
});
