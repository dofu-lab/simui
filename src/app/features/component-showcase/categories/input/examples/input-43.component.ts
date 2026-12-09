import { Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HlmInputOtpImports } from '@spartan-ng/helm/input-otp';
import { HlmLabelImports } from '@spartan-ng/helm/label';

@Component({
	selector: 'sim-input-43',
	imports: [FormsModule, HlmLabelImports, HlmInputOtpImports],
	host: { class: 'w-full max-w-[350px]' },
	template: `
		<label hlmLabel for="input-43" class="mb-2 text-sm">OTP input with space</label>
		<hlm-input-otp
			inputId="input-43"
			length="4"
			inputClass="disabled:cursor-not-allowed"
			class="mt-2"
			[ngModel]="otpValue()">
			<div hlmInputOtpGroup class="flex items-center justify-center gap-2">
				<hlm-input-otp-slot index="0" class="size-9 rounded-md border" />
				<hlm-input-otp-slot index="1" class="size-9 rounded-md border" />
				<hlm-input-otp-slot index="2" class="size-9 rounded-md border" />
				<hlm-input-otp-slot index="3" class="size-9 rounded-md border" />
			</div>
		</hlm-input-otp>
	`,
})
export class Input43Component {
	protected readonly otpValue = model<string>('');
}
