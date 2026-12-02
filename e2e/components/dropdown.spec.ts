import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants, waitForRenderedMedia } from '../utils/visual.helpers';

async function getOpenMenu(page: Page): Promise<Locator> {
	const menu = page.locator('[role="menu"]').first();
	await expect(menu).toBeVisible({ timeout: 3000 });
	return menu;
}

test.describe('Dropdown', () => {
	snapshotVariants('dropdown', COMPONENT_IDS.dropdown);

	for (const id of COMPONENT_IDS.dropdown) {
		test(`visual regression — ${id} open`, async ({ page }) => {
			const card = await componentPreview(page, id);
			await card.getByRole('button').first().click();

			const menu = await getOpenMenu(page);
			await waitForRenderedMedia(page, menu, id);
			await expect(menu).toHaveScreenshot(`dropdown/open-${id}.png`);
		});
	}

	test.describe('Behavior', () => {
		test('opens menu on trigger press and closes on Escape', async ({ page }) => {
			const trigger = (await componentPreview(page, 'dropdown-01')).locator('button').first();
			await trigger.focus();
			await page.keyboard.press('Enter');

			const menu = await getOpenMenu(page);
			await expect(menu).toContainText('Option 1');

			await page.keyboard.press('Escape');
			await expect(menu).not.toBeVisible({ timeout: 3000 });
		});

		test('menu closes after selecting an item', async ({ page }) => {
			const trigger = (await componentPreview(page, 'dropdown-01')).locator('button').first();
			await trigger.click();
			const menu = await getOpenMenu(page);
			const item = menu.locator('[role="menuitem"]').first();
			await item.click();
			await expect(menu).not.toBeVisible({ timeout: 3000 });
		});

		test('supports submenu and checkbox interactions in rich dropdown content', async ({ page }) => {
			const trigger = (await componentPreview(page, 'dropdown-09')).locator('button').first();
			await trigger.dispatchEvent('click');
			const rootMenu = await getOpenMenu(page);
			await rootMenu.getByRole('menuitem', { name: 'Notifications' }).hover();
			const notificationMenu = page
				.locator('[role="menu"]')
				.filter({ has: page.getByRole('menuitemcheckbox', { name: 'Email' }) })
				.first();
			await expect(notificationMenu).toBeVisible({ timeout: 3000 });

			const pushItem = page.getByRole('menuitemcheckbox', { name: 'Push' });
			await expect(pushItem).toHaveAttribute('aria-checked', 'false');
			await pushItem.click();
			await expect(pushItem).toHaveAttribute('aria-checked', 'true');
		});
	});
});
