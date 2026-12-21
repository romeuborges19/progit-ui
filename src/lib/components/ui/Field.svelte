<script lang="ts">
	import { maxName } from '#lib/domain/validation.ts';
	let {
		label,
		value = $bindable(''),
		placeholder,
		type = 'text',
		required = true,
		maxlength = maxName,
		autocomplete,
		list,
		pattern,
	}: {
		label: string;
		value: string;
		placeholder?: string;
		type?: 'text' | 'password';
		required?: boolean;
		maxlength?: number;
		autocomplete?: 'given-name' | 'family-name' | 'username' | 'new-password' | 'current-password';
		list?: string;
		pattern?: string;
	} = $props();
</script>

<label>
	{label}
	<input {type} {required} {placeholder} {maxlength} {autocomplete} {list} {pattern} bind:value />
</label>

<style>
	label {
		display: grid;
		gap: 7px;
		font-weight: 720;
		font-size: 13px;
		min-width: 0;
	}
	input {
		width: 100%;
		min-width: 0;
		border: 1px solid #cfd4dd;
		background: white;
		border-radius: var(--small);
		padding: 11px 12px;
		font-size: 15px;
		font-weight: 550;
	}
	input:focus {
		outline: 2px solid var(--orange);
		outline-offset: 1px;
	}
</style>
