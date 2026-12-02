import { Page, test as base } from '@playwright/test';

const DISABLE_ANIMATIONS_CSS = `
  *, *::before, *::after {
    animation-duration: 0ms !important;
    animation-delay: 0ms !important;
    transition-duration: 0ms !important;
    transition-delay: 0ms !important;
  }
`;

/**
 * Wait until Angular has hydrated the server-rendered page. Before that, the page shows server
 * HTML: avatars show their fallback because the client has not created their images yet, and
 * clicks depend on event replay. Angular removes the `ngh` and `jsaction` markers once hydrated.
 */
export async function waitForHydration(page: Page): Promise<void> {
	await page.waitForFunction(() => !document.querySelector('[ngh], [jsaction]'));
}

/** Load the category grid. Only tests of the grid itself, or of many variants at once, need it. */
async function goToComponent(page: Page, type: string): Promise<void> {
	await page.goto(`/components/${type}`);
	// Input masks and other lazily initialised examples are not ready until the network settles.
	await page.waitForLoadState('networkidle');
	await waitForHydration(page);
	await page.locator('sim-component-card').first().waitFor({ state: 'visible', timeout: 10_000 });
	await page.waitForFunction(() =>
		Array.from(document.querySelectorAll('img')).every((img) => (img as HTMLImageElement).complete),
	);
}

export type TestFixtures = {
	navigateToComponent: (type: string) => Promise<void>;
};

export const test = base.extend<TestFixtures>({
	page: async ({ page }, use) => {
		await page.addInitScript((css: string) => {
			const disableAnimations = () => {
				const style = document.createElement('style');
				style.textContent = css;
				document.head.appendChild(style);
			};
			if (document.head) {
				disableAnimations();
			} else {
				document.addEventListener('DOMContentLoaded', disableAnimations, { once: true });
			}
		}, DISABLE_ANIMATIONS_CSS);
		// Avatars only project their <img> after it loads, so DOM queries cannot see pending images.
		// Track every created image so helpers can wait for loaded avatar images to be projected.
		await page.addInitScript(() => {
			const images: HTMLImageElement[] = [];
			Object.defineProperty(window, '__simCreatedImages', { value: images });
			const createElement = Document.prototype.createElement;
			Document.prototype.createElement = function (this: Document, ...args: Parameters<Document['createElement']>) {
				const element = createElement.apply(this, args);
				if (element instanceof HTMLImageElement) images.push(element);
				return element;
			} as Document['createElement'];
		});
		await use(page);
	},
	navigateToComponent: async ({ page }, use) => {
		await use((type: string) => goToComponent(page, type));
	},
});

export { expect } from '@playwright/test';
