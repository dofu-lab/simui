import { expect, test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { componentPreview, snapshotVariants } from '../utils/visual.helpers';

test.describe('Image Cropper', () => {
	snapshotVariants('image-cropper', COMPONENT_IDS['image-cropper']);

	test.describe('Behavior', () => {
		// image-cropper-01 has no upload control; the old grid check only matched the card's own buttons.
		test('renders the cropper with its source image', async ({ page }) => {
			const preview = await componentPreview(page, 'image-cropper-01');
			await expect(preview.locator('sim-cropper')).toBeVisible();
			await expect(preview.locator('sim-cropper-image img')).toHaveJSProperty('complete', true);
		});
	});
});
