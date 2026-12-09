---
name: spartan-update
description: Upgrade SimUI to the latest SpartanUI release - bump @spartan-ng/brain and @spartan-ng/cli, regenerate every Helm library under src/libs/ui with `pnpm update-ui --libraries all`, run the matching Spartan CLI migrations, fix showcase/app code for API or syntax changes, then compare e2e and visual snapshots against a pre-upgrade baseline and report failures without fixing tests. Use when asked to update, upgrade, or bump SpartanUI / spartan-ng / Helm components, or to run the spartan-update workflow.
---

# Upgrade SpartanUI in SimUI

Follow every phase in order. Each phase lists what to run, what to look for, and the traps hit on earlier upgrades.
This skill is the one sanctioned exception to the AGENTS.md rule against editing `src/libs/ui/`: the Helm
libraries are **regenerated wholesale** from the Spartan registry and are never hand-edited.

## Ground rules

- Use `pnpm` only. Run `nvm use` first: `package.json` engines require the Node version in `.nvmrc`.
- Never hand-edit files under `src/libs/ui/`. If generated code is broken or fails lint, report it instead of patching it, unless the user asks.
- Never edit e2e specs, helpers, or snapshot baselines. Never run `pnpm e2e:update`. Failing e2e/visual tests are **reported**, not fixed, and the showcase is not restyled to make a snapshot pass. The user decides.
- Do not touch `public/registry/` or `src/tools/registry-changelog.json`, and do not run `pnpm codes`. Those belong to `/review-changelog`.
- Do not commit unless asked.
- Keep temporary output (package tarballs, e2e JSON, test-results, inspection scripts) in the session scratchpad, not in the repo.
- **Do not change any file in the repo while an e2e run is in progress**, including skill or docs Markdown. Playwright drives `ng serve`, and Tailwind v4 scans every non-ignored file, so any edit can trigger a rebuild mid-run.

## Phase 0: Preflight

1. `git status --short` must be clean (or only contain changes the user agrees to keep). Create a branch such as `chore/spartan-<version>` only if the user asks.
2. Read the current state:
   - `package.json`: `@spartan-ng/brain` (dependency) and `@spartan-ng/cli` (devDependency). They release in lockstep and are pinned to the same exact version.
   - `components.json`: `componentsPath` (`src/libs/ui`), `importAlias` (`@spartan-ng/helm`), `style`.
3. Latest stable: `npm view @spartan-ng/cli version`. Ignore `-beta` versions unless the user asks for a prerelease.
4. Compatibility: `npm view @spartan-ng/brain@<latest> peerDependencies` must accept the installed `@angular/*` major and Tailwind. Stop and report if Angular must be upgraded first.
5. If already on the latest version, say so and stop.

## Phase 1: Research what changed

1. Download the upstream changelog to the scratchpad:
   `curl -sL https://raw.githubusercontent.com/spartan-ng/spartan/main/CHANGELOG.md`
   Read every **non-beta** section between the current and target versions. Flag `feat(...)` entries that refactor a component, and anything that says "rework", "refactor", "replace", "rename", "remove", "deprecate" or "as directive".
2. Inspect the new packages without installing them: `npm pack @spartan-ng/cli@<latest> @spartan-ng/brain@<latest>` (plus the current brain version for comparison) into a scratchpad folder, then extract.
   - Compare `package/src/generators/` with `node_modules/@spartan-ng/cli/src/generators/`. Every **new** `migrate-*` generator is a migration to run. Read its `generator.js`: what it rewrites, what it only warns about, and whether it edits `package.json`.
   - Check `src/generators/migrate-helm-libraries/schema.json` for the non-interactive option (`libraries`).
   - Check `src/generators/base/versions.js` for new runtime packages the generated code imports.
3. Diff Brain's public surface so silent template breakage can be found later:
   - Directive/component selectors: `grep -ohE 'selector: "[^"]+"' package/fesm2022/*.mjs` for old and new brain, split on `,`, `sort -u`, then `comm`. A **removed attribute selector** does not fail the build; the attribute just stops doing anything.
   - Exported names from `package/types/*.d.ts` (`export { ... }`). The build catches removed TypeScript imports.
4. Write down the breaking and syntax changes before touching code. That list drives Phase 4 and the report.

## Phase 2: Baseline (before any change)

Record the e2e state of the unchanged code so regressions can be told apart from failures that already existed.

```bash
B=<scratchpad>/baseline; mkdir -p $B
lsof -iTCP:4200 -sTCP:LISTEN   # must be empty; Playwright starts `ng serve` on 4200 itself
PLAYWRIGHT_JSON_OUTPUT_NAME=$B/results.json \
  pnpm exec playwright test --reporter=json,line --output=$B/test-results > $B/line.txt 2>&1
```

- Run it in the background. The full suite is ~900 tests and takes about 7 minutes. Do not change `src/`, `package.json` or `node_modules` while it runs.
- Always send the JSON report to a file with `PLAYWRIGHT_JSON_OUTPUT_NAME`. Writing `json` and `line` together to stdout makes the JSON unparsable.
- `--output` outside the repo keeps the baseline's diff images from being overwritten by the next run.
- Summarise with `node .claude/skills/spartan-update/scripts/compare-e2e.cjs $B/results.json`.
- Expect a few "should render in the isolated preview" timeouts (dialog, dropdown, file-upload) under full parallel load. They are flaky, not real failures.

## Phase 3: Upgrade packages and regenerate Helm

1. Set `@spartan-ng/brain` and `@spartan-ng/cli` in `package.json` to the exact new version (no caret), then `pnpm install`. Confirm with `node -p "require('@spartan-ng/brain/package.json').version"`.
2. Regenerate every Helm library, overwriting the local copies:

   ```bash
   pnpm update-ui --libraries all
   ```

   Without `--libraries`, the generator opens an interactive multiselect and an overwrite confirmation. The flag skips both. It deletes and regenerates each library under `src/libs/ui/`, formats them, and may add new runtime dependencies to `package.json` (it added `cn` in 1.10+). Run `pnpm install` again afterwards.

3. Run the migrations found in Phase 1 (each is safe to re-run), then `pnpm install`:

   ```bash
   pnpm ng g @spartan-ng/cli:migrate-input-otp   # 1.9+: <brn-input-otp hlm> -> <hlm-input-otp>
   pnpm ng g @spartan-ng/cli:migrate-cn          # 1.10+: adds `cn`, removes clsx / tailwind-merge once unused
   ```

   Read each generator's log. `UPDATE package.json` means dependencies changed, so check `git diff package.json` and make sure nothing outside `src/` (scripts, configs) still needs a removed package.

4. Healthcheck, report only:

   ```bash
   pnpm ng g @spartan-ng/cli:healthcheck --dry-run < /dev/null
   ```

   `< /dev/null` stops at the first auto-fix prompt instead of hanging. For each `✖`, read `node_modules/@spartan-ng/cli/src/generators/healthcheck/healthchecks/<name>.js` to find the files it flags, then check whether it was already failing before the upgrade (does the same generator/API exist in the old CLI?). **Never accept auto-fixes blindly.** The `Helm input id rename` fix uses the regex `hlm-radio\b`, which also matches `hlm-radio-group` and would rename its `id` wrongly.

5. Review the generated diff: `git diff --stat -- src/libs/ui`, then read the condensed diff (`git diff -U1 -- src/libs/ui | grep -E '^[-+]|^diff'`). Look for removed or renamed selectors, inputs, outputs, exports, `*Imports` bundles, Brain injections such as `BrnDialogRef`, `BrnOverlayRef` or `BrnSheet` (they now require that context), and changed host layout (component → directive, removed templates, absolute positioning).

## Phase 4: Fix consuming code (showcase, app, Sim libs)

1. `pnpm build`. Every compile error outside `src/libs/ui/` is a consumer that must follow the new API.
2. A green build is not enough. For each flagged component and each removed selector, grep the old element, attribute or input across:
   - `src/app/features/component-showcase/categories/*/examples/`: copyable showcase code, highest priority because users copy it
   - `src/app/features/component-showcase/categories/*/previews/`
   - the rest of `src/app/` (shell, theme editor) and `src/libs/sim/`
3. Fix consumers to the new syntax. Verify every Helm/Brain API against the regenerated source in `src/libs/ui/{component}/src/` and `node_modules/@spartan-ng/brain` (AGENTS.md rule). Keep example component names, selectors and registry IDs unchanged.
4. Keep showcase code consistent with what users get from the Spartan registry:
   - Imports the generated code moved (e.g. `import type { ClassValue } from 'cn'` instead of `'clsx'`) must move in examples and Sim libs too, so copied code works in a fresh install. Re-run `migrate-cn` afterwards so unused legacy packages are removed.
   - Drop Brain `*Imports` that the new Helm wrapper makes unnecessary (e.g. `BrnInputOtpImports` once templates use `<hlm-input-otp>`).
   - When a wrapper moves the real control inside its template, point labels at it with the wrapper's id input (`inputId`), not `id`.
5. Do not change e2e code to make tests pass.
6. Format touched files: `pnpm exec prettier --write <files>` (exclude `src/libs/ui`, which `update-ui` already formatted).
7. Verify and record each result: `pnpm build`, `pnpm lint`, `pnpm test:structure`, `pnpm test:ssr`.
   - `pnpm lint` already has errors in app code. Tell new errors from old by linting only the touched files, and check from `git diff` that the flagged lines are not yours. Errors in regenerated `src/libs/ui` code are reported, not fixed.
   - The `css-syntax-error` warnings about `[role="checkbox"]:visible` / `[data-slot="popover-content"]:visible` come from Tailwind scanning Playwright selectors in `e2e/`. They predate the upgrade.
8. Check changed behaviour in a real browser, not only screenshots, for every migrated component (label focus, typing, opening, keyboard). Start a separate server (`pnpm ng serve --port 4300`, in the background) and drive it with a small Playwright script from the scratchpad. Use a **new page per example**: changing only the `#hash` on `/components/{category}?full=preview#{id}` does not reload the preview. Stop the server afterwards.

## Phase 5: Post-upgrade e2e and visual comparison

```bash
A=<scratchpad>/after; mkdir -p $A
PLAYWRIGHT_JSON_OUTPUT_NAME=$A/results.json \
  pnpm exec playwright test --reporter=json,line --output=$A/test-results > $A/line.txt 2>&1
node .claude/skills/spartan-update/scripts/compare-e2e.cjs <scratchpad>/baseline/results.json $A/results.json
```

The script classifies every test:

| Class           | Meaning                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------- |
| **regression**  | Passed in the baseline, fails after the upgrade.                                                   |
| **preExisting** | Failed in both runs.                                                                               |
| **fixed**       | Failed in the baseline, passes now. Usually baseline flakiness; say so rather than claiming a fix. |
| **flaky**       | Playwright reported it flaky.                                                                      |

Then for the regressions:

1. Re-run them once with `--retries 0` (e.g. `pnpm exec playwright test <spec files> -g "<title regex>" --retries 0 --output=<scratchpad>/rerun`) to separate deterministic failures from flakes.
2. Group them by symptom (same size delta, same component). Open `*-expected.png`, `*-actual.png` and `*-diff.png` from the failure folders for one or two representatives per group and describe the visual change.
3. Find the root cause by measuring in the browser (class list, `getBoundingClientRect`, computed `line-height`/`display`/`visibility`) and compare with the old Helm/Brain source (`git show HEAD:src/libs/ui/...`, the old brain tarball). Link each group to the changelog entry responsible.
4. List fix options for the user (accept and refresh baselines, or adjust examples) **without applying them**.

## Phase 6: Report

Save the report as `docs/spartan-upgrades/<from>-to-<to>.md` (see `docs/spartan-upgrades/1.8.0-to-1.11.3.md` for the format) and summarise it in the reply:

1. Versions and the Angular compatibility check.
2. Upstream breaking/syntax changes and the migrations run.
3. Changes by area: dependencies added/removed, `src/libs/ui` (counts only), showcase/app files with the reason for each.
4. Verification table: build, lint (new vs existing), structure, SSR, healthcheck.
5. E2E table (baseline vs after), then each regression group: tests, visual description, root cause, upstream entry, options. Then fixed/flaky/pre-existing.
6. Findings the upgrade did not cause, and a checklist of decisions for the user, ending with `/review-changelog` to record the upgrade.

## Version notes

Upgrade-specific findings, so the next run starts with them. Add a line per upgrade.

- **1.9.0**: `brn-input-otp` became a directive; the Helm wrapper is the `<hlm-input-otp>` component, which renders `<input brnInputOtpInput>` itself (`migrate-input-otp`). Use `inputId` for the label target. `hlm-avatar` became a directive: the image is absolutely positioned and the fallback stays in the layout with `visibility: hidden`, which shifts inline baselines by 1–2px (button-17/18, popover-08 snapshots).
- **1.10.0**: `classes()` moved to `@spartan-ng/brain/core` (`brnClasses`); `clsx` + `tailwind-merge` were replaced by `cn` (`migrate-cn`). The element's own `class` is now merged against the Helm base classes: `<label hlmLabel class="text-sm">` drops the base `leading-none`, making every Input example 6px taller. `migrate-helm-libraries` accepts `--libraries all`.
- **1.11.x**: additive (range `numberOfMonths`, `hlm-command-dialog (closed)`, popover `restoreFocus`, hover-card lazy overlay). The generated `hlm-tabs-paginated-list.ts` has an unused `_event` parameter that fails `no-unused-vars`.
- **Upgrade 1.8.0 → 1.11.3 (2026-12-09)**: 54 deterministic visual regressions (51 Input label, 3 Avatar baseline). Report: `docs/spartan-upgrades/1.8.0-to-1.11.3.md`.
