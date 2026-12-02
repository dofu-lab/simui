import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentCard, componentPreview, expectPreviewScreenshot, snapshotVariants } from '../utils/visual.helpers';

function oppositeState(state: string | null): 'true' | 'false' {
	return state === 'true' ? 'false' : 'true';
}

async function getSwitchState(switchEl: import('@playwright/test').Locator): Promise<'true' | 'false'> {
	const state = await switchEl.getAttribute('aria-checked');
	return state === 'true' ? 'true' : 'false';
}

async function isDisabledSwitch(switchEl: import('@playwright/test').Locator): Promise<boolean> {
	const ariaDisabled = await switchEl.getAttribute('aria-disabled');
	if (ariaDisabled === 'true') return true;
	const disabledAttr = await switchEl.getAttribute('disabled');
	if (disabledAttr !== null) return true;
	return switchEl.evaluate((el) => Boolean(el.closest('[data-disabled="true"], [aria-disabled="true"], [disabled]')));
}

test.describe('Switch', () => {
	snapshotVariants('switch', COMPONENT_IDS.switch);

	// Each test also checks that enabled variants toggle to the opposite state, so it covers that behavior too.
	for (const id of COMPONENT_IDS.switch) {
		test(`visual regression — ${id} opposite state`, async ({ page }) => {
			const card = await componentPreview(page, id);
			await card.scrollIntoViewIfNeeded();
			const switchEl = card.locator('[role="switch"]').first();
			await expect(switchEl, `${id} should render a switch`).toBeAttached();

			if (!(await isDisabledSwitch(switchEl))) {
				const initialState = await getSwitchState(switchEl);
				await switchEl.dispatchEvent('click');
				await expect(switchEl, `${id} should toggle opposite to its default state`).toHaveAttribute(
					'aria-checked',
					oppositeState(initialState),
				);
			}
			await expectPreviewScreenshot(page, card, `switch-opposite/${id}.png`);
		});
	}

	test.describe('Behavior', () => {
		// Checks every variant, so one grid load is cheaper than a preview per variant.
		test('disabled variants keep their default state', async ({ page, navigateToComponent }) => {
			await navigateToComponent('switch');
			for (const id of COMPONENT_IDS.switch) {
				const switchEl = componentCard(page, id).locator('[role="switch"]').first();
				if ((await switchEl.count()) === 0) continue;
				if (!(await isDisabledSwitch(switchEl))) continue;

				const before = await getSwitchState(switchEl);
				await switchEl.click({ force: true });
				await expect(switchEl, `${id} disabled switch should keep its default state`).toHaveAttribute(
					'aria-checked',
					before,
				);
			}
		});
	});
});
