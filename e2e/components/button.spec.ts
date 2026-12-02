import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants } from '../utils/visual.helpers';

test.describe('Button', () => {
	snapshotVariants('button', COMPONENT_IDS.button);

	test.describe('Behavior', () => {
		test('primary button is clickable and not disabled', async ({ page }) => {
			const button = (await componentPreview(page, 'button-01')).locator('button').first();
			await expect(button).toBeVisible();
			await expect(button).not.toBeDisabled();
			await button.click();
		});

		test('disabled button variant has disabled attribute', async ({ page }) => {
			const preview = await componentPreview(page, 'button-05');
			await expect(preview.getByRole('button', { name: 'Disabled' })).toBeDisabled();
		});
	});
});
