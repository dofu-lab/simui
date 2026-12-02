import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants } from '../utils/visual.helpers';

test.describe('Banner', () => {
	snapshotVariants('banner', COMPONENT_IDS.banner);

	test.describe('Behavior', () => {
		test('banner renders visible content', async ({ page }) => {
			const banner = await componentPreview(page, 'banner-01');
			await expect(banner.locator('sim-banner-01')).toBeVisible();
		});
	});
});
