import { test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { snapshotVariants } from '../utils/visual.helpers';

test.describe('Avatar', () => {
	// Tolerate minor rasterization differences along avatar photo edges.
	snapshotVariants('avatar', COMPONENT_IDS.avatar, { maxDiffPixels: 64 });
});
