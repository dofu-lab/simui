import { test } from '../fixtures/base.fixture';
import { COMPONENT_IDS } from '../utils/component-ids';
import { snapshotVariants } from '../utils/visual.helpers';

test.describe('Alert', () => {
	snapshotVariants('alert', COMPONENT_IDS.alert);
});
