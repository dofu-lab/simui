# Component snapshots

Component snapshots use `/components/{category}?full=preview#{component-id}`.
This full view renders the example without the category grid, code panel, version
labels, or navigation controls. Capture `data-testid="component-preview-animation-host"`.

Call `snapshotVariants(type, ids, options?, prepare?)` inside a `test.describe` block
to define one default-state snapshot test per variant. Each variant runs in its own
test, so variants run in parallel, retry individually, and fail by name.

For interaction states, call `await componentPreview(page, id)` before changing the
component, then capture the returned locator. The helper opens the preview directly,
waits for fonts and images (including avatar images that Spartan keeps out of the DOM
until they load), and keeps state when called again for the current example.

Do not load the category grid for tests that only need one example. Use
`navigateToComponent(category)` and `componentCard()` only for tests of the grid itself,
or for a test that checks many variants at once, where one grid load is cheaper than a
preview per variant. Portaled overlays and fullscreen sidebar routes have their own
screenshot targets; call `waitForRenderedMedia(page, overlay, id)` before capturing an
overlay, because it renders outside the preview. That helper also waits for hydration:
before it, server-rendered avatars show their fallback and clicks rely on event replay.

Variant IDs come from the latest release in `public/registry/manifest.json`.
Missing or empty registry metadata fails instead of silently disabling snapshots.
Date-dependent examples use `mockDate(page)` from `utils/fixed-date.ts`.

Run `pnpm e2e:update` to refresh baselines and `pnpm e2e` to compare them.
