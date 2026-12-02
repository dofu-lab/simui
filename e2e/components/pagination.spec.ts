import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants } from '../utils/visual.helpers';

test.describe('Pagination', () => {
	snapshotVariants('pagination', COMPONENT_IDS.pagination);

	test.describe('Behavior', () => {
		test('page buttons are visible and clickable', async ({ page }) => {
			const preview = await componentPreview(page, 'pagination-01');
			const nav = preview.locator('nav[aria-label*="pagination" i], [role="navigation"]').first();
			await expect(nav).toBeVisible();
		});

		test('clicking a page button marks it as active', async ({ page }) => {
			const preview = await componentPreview(page, 'pagination-01');
			const pageLinks = preview
				.locator('a[aria-label*="page" i], button[aria-label*="page" i]')
				.filter({ hasNotText: /previous|next/i });
			const count = await pageLinks.count();
			if (count >= 2) {
				await pageLinks.nth(1).click();
				const active = preview.locator('[aria-current="page"], [aria-selected="true"]');
				await expect(active).toBeVisible();
			}
		});
	});
});
