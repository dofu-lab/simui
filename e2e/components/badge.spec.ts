import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, expectPreviewScreenshot, snapshotVariants } from '../utils/visual.helpers';

const HOVER_BADGE_IDS = ['badge-20', 'badge-21', 'badge-22', 'badge-23'] as const;

test.describe('Badge', () => {
	snapshotVariants('badge', COMPONENT_IDS.badge);

	test.describe('Hover badges', () => {
		for (const id of HOVER_BADGE_IDS) {
			test(`hover state for ${id}`, async ({ page }) => {
				const card = await componentPreview(page, id);
				const badge = card.locator(`sim-${id} > span`).first();
				await badge.scrollIntoViewIfNeeded();

				const backgroundBeforeHover = await badge.evaluate((element) => getComputedStyle(element).backgroundColor);
				await badge.hover();
				const backgroundAfterHover = await badge.evaluate((element) => getComputedStyle(element).backgroundColor);

				expect(backgroundAfterHover).not.toBe(backgroundBeforeHover);
				await expectPreviewScreenshot(page, card, `badge-hover/${id}.png`);
			});
		}
	});
});
