import { Component } from '@angular/core';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';

@Component({
	selector: 'sim-switch-06',
	imports: [HlmSwitchImports],
	template: `
		<hlm-switch
			id="switch-06"
			class="[&>hlm-switch-thumb]:border-input/80! h-3! w-10! border-0 [&>hlm-switch-thumb]:size-5! [&>hlm-switch-thumb]:border [&>hlm-switch-thumb[data-state=checked]]:translate-x-[calc(100%)]!" />
	`,
})
export class Switch06Component {}
