import type { Page } from '@playwright/test';

/** Fixed "now" used by date-dependent examples so snapshots do not change from day to day. */
export const FIXED_DATE = new Date('2025-01-15T12:00:00.000Z');

/** Make `new Date()` and `Date.now()` return a fixed time. Call before the page loads. */
export async function mockDate(page: Page, date: Date = FIXED_DATE): Promise<void> {
	await page.addInitScript((isoDate: string) => {
		const OriginalDate = Date;
		const fixed = new OriginalDate(isoDate);

		class MockDate extends OriginalDate {
			constructor(...args: unknown[]) {
				if (args.length === 0) {
					super(isoDate);
				} else {
					super(...(args as [string | number | Date]));
				}
			}

			static override now(): number {
				return fixed.getTime();
			}
		}

		// Preserve static methods/properties from the original Date.
		Object.setPrototypeOf(MockDate, OriginalDate);
		(globalThis as unknown as Record<string, unknown>)['Date'] = MockDate;
	}, date.toISOString());
}
