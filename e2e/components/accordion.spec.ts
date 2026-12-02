import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, expectPreviewScreenshot, snapshotVariants } from '../utils/visual.helpers';

test.describe('Accordion', () => {
	snapshotVariants('accordion', COMPONENT_IDS.accordion);

	// Each test also checks that every item expands, so it covers the expand behavior too.
	test.describe('Expanded snapshots', () => {
		for (const id of COMPONENT_IDS.accordion) {
			test(`captures expanded states in ${id}`, async ({ page }) => {
				const card = await componentPreview(page, id);
				const items = card.locator('hlm-accordion > hlm-accordion-item');
				const itemCount = await items.count();
				expect(itemCount).toBeGreaterThan(0);

				for (let i = 0; i < itemCount; i++) {
					const item = items.nth(i);
					const trigger = item.locator('button[data-slot="accordion-trigger"]').first();
					const content = item.locator('hlm-accordion-content').first();

					await trigger.scrollIntoViewIfNeeded();
					const expanded = await trigger.getAttribute('aria-expanded');
					if (expanded !== 'true') {
						await trigger.click();
					}

					await expect(trigger).toHaveAttribute('aria-expanded', 'true');
					await expect(content).toHaveAttribute('data-state', 'open');
					await expectPreviewScreenshot(page, card, `accordion-expanded/${id}-item-${i + 1}.png`, { soft: true });
				}
			});
		}
	});
});
