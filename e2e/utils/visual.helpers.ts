import type { Locator, Page } from '@playwright/test';
import { expect, test, waitForHydration } from '../fixtures/base.fixture';

type SnapshotOptions = NonNullable<Parameters<ReturnType<typeof expect<Locator>>['toHaveScreenshot']>[0]>;

/** Card on the category grid. Only for tests of the grid itself; load it with `navigateToComponent` first. */
export function componentCard(page: Page, id: string): Locator {
	return page.locator(`sim-component-card#${id}`);
}

/** Variant IDs follow `{category}-{number}`, e.g. `color-picker-01`. */
export function componentCategory(id: string): string {
	const category = id.replace(/-\d+$/, '');
	if (category === id) throw new Error(`Cannot derive a component category from "${id}".`);
	return category;
}

export function componentPreviewUrl(id: string): string {
	return `/components/${componentCategory(id)}?full=preview#${id}`;
}

/**
 * Open the isolated preview of one example and wait until it is ready to capture.
 * Navigates directly, so no category grid is needed first. Calling it again for the
 * example that is already open keeps its state.
 */
export async function componentPreview(page: Page, id: string): Promise<Locator> {
	const preview = page.getByTestId('component-preview-animation-host').and(page.locator(`[data-component-id="${id}"]`));
	const url = componentPreviewUrl(id);
	const current = page.url().startsWith('http') ? new URL(page.url()) : null;
	const target = new URL(url, current ?? 'http://localhost');
	const samePage = current?.pathname === target.pathname && current.search === target.search;

	if (!samePage || current?.hash !== target.hash) {
		await page.goto(url);
		// Fragment-only navigation does not reliably notify Angular's router.
		if (samePage) await page.reload();
		await expect(preview, `${id} should render in the isolated preview`).toBeVisible();
		// Sheet autofocus should not add a focus ring to baseline previews.
		await preview.evaluate(() => {
			if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
		});
	}
	await expect(preview).toBeVisible();
	await waitForRenderedMedia(page, preview, id);

	return preview;
}

/**
 * Wait for hydration, fonts, and every image under `root`, including avatar images that are
 * not in the DOM yet. Call it again on portaled overlays, which render outside the preview.
 */
export async function waitForRenderedMedia(page: Page, root: Locator, label: string): Promise<void> {
	// Avatar images are only created once hydrated, so checking them earlier would pass vacuously.
	await waitForHydration(page);
	await root.evaluate(() => document.fonts.ready);
	// Spartan avatars keep the <img> out of the DOM and show the fallback until the image loads.
	await expect
		.poll(
			() =>
				page.evaluate(() => {
					const images = (window as Window & { __simCreatedImages?: HTMLImageElement[] }).__simCreatedImages ?? [];
					const avatarImages = images.filter((img) => img.dataset['slot'] === 'avatar-image');
					// Failed images keep the fallback; loaded ones must be projected before capture.
					return avatarImages.every((img) => img.complete && (img.naturalWidth === 0 || img.parentNode !== null));
				}),
			{ timeout: 10_000, message: `${label} avatar images should load and replace their fallbacks` },
		)
		.toBe(true);
	await expect
		.poll(
			() => root.locator('img').evaluateAll((images) => (images as HTMLImageElement[]).every((img) => img.complete)),
			{ timeout: 10_000, message: `${label} images should finish loading` },
		)
		.toBe(true);
	await root
		.locator('img')
		.evaluateAll((images) =>
			Promise.all((images as HTMLImageElement[]).map((img) => img.decode().catch(() => undefined))),
		);
}

/**
 * Define one default-state snapshot test per variant, so variants run in parallel,
 * retry individually, and fail by name. Call it inside a `test.describe` block.
 *
 * @param type    - Snapshot folder name, e.g. "accordion" → `accordion/accordion-01.png`
 * @param ids     - Variant IDs to capture
 * @param options - Snapshot comparison options, e.g. `maxDiffPixelRatio`
 * @param prepare - Optional setup for variants that must reach a settled state first
 */
export function snapshotVariants(
	type: string,
	ids: readonly string[],
	options: SnapshotOptions = {},
	prepare?: (preview: Locator, id: string) => Promise<void>,
): void {
	if (!ids.length) throw new Error(`${type} must have registry variants to snapshot.`);
	for (const id of ids) {
		test(`visual regression — ${id}`, async ({ page }) => {
			const preview = await componentPreview(page, id);
			await prepare?.(preview, id);
			await page.mouse.move(0, 0);
			await expectPreviewScreenshot(page, preview, `${type}/${id}.png`, options);
		});
	}
}

/** Space kept around the example so badges, rings, and shadows that overflow its box stay in the image. */
const CROP_PADDING = 16;

/**
 * Compare a screenshot of the example inside a preview, cropped to its root element plus
 * `CROP_PADDING`. The preview host is full width with a minimum height, so capturing it
 * would mostly store empty space. Falls back to the whole host when the crop does not fit
 * in the viewport.
 */
export async function expectPreviewScreenshot(
	page: Page,
	preview: Locator,
	name: string,
	options: SnapshotOptions & { soft?: boolean } = {},
): Promise<void> {
	const { soft, ...snapshotOptions } = options;
	const assert = soft ? expect.soft : expect;
	await preview.locator(':scope > *').first().scrollIntoViewIfNeeded();
	const clip = await preview.evaluate((host, padding) => {
		const hostBox = host.getBoundingClientRect();
		const rootBox = (host.firstElementChild ?? host).getBoundingClientRect();
		// Stay inside the host: content past its edges is clipped on screen anyway.
		// Whole pixels keep the image size stable when layout lands on subpixel offsets.
		const left = Math.floor(Math.max(hostBox.left, rootBox.left - padding));
		const top = Math.floor(Math.max(hostBox.top, rootBox.top - padding));
		const right = Math.ceil(Math.min(hostBox.right, rootBox.right + padding));
		const bottom = Math.ceil(Math.min(hostBox.bottom, rootBox.bottom + padding));
		const fits = top >= 0 && left >= 0 && bottom <= window.innerHeight && right <= window.innerWidth;
		return fits ? { x: left, y: top, width: right - left, height: bottom - top } : null;
	}, CROP_PADDING);

	if (clip) {
		await assert(page).toHaveScreenshot(name, { ...snapshotOptions, clip });
	} else {
		await assert(preview).toHaveScreenshot(name, snapshotOptions);
	}
}
