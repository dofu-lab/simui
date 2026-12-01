import { Component } from '@angular/core';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';

@Component({
	selector: 'sim-switch-07',
	imports: [HlmSwitchImports],
	template: `
		<div class="flex items-center">
			<hlm-switch
				id="switch-07"
				class="data-[state=unchecked]:bg-background data-[state=unchecked]:border-input [&>hlm-switch-thumb]:data-unchecked:bg-input mr-2 h-6! w-10! border-2 pl-0.5 [&>hlm-switch-thumb]:size-5! [&>hlm-switch-thumb[data-state=checked]]:translate-x-[calc(100%-6px)]! [&>hlm-switch-thumb[data-state=unchecked]]:size-4!" />
		</div>
	`,
})
export class Switch07Component {}
