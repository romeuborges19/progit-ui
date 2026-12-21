<script lang="ts">
	import { requiredName, maxName } from '#lib/domain/validation.ts';
	import { message } from '#lib/domain/helpers.ts';
	import type { Named } from '#lib/domain/models.ts';
	let {
		item,
		label,
		save,
	}: {
		item: Named;
		label: string;
		save: (name: string) => Promise<void>;
	} = $props();
	let value = $derived(item.name);
	let saving = $state(false);
	let error = $state('');
	async function commit() {
		if (saving) return;
		try {
			const name = requiredName(value, label);
			if (name !== item.name) {
				saving = true;
				await save(name);
			}
		} catch (e) {
			error = message(e);
		} finally {
			value = item.name;
			saving = false;
		}
	}
	function keydown(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (e.isComposing) return;
		if (e.key === 'Escape') value = item.name;
		if (e.key === 'Enter' || e.key === 'Escape') {
			e.preventDefault();
			e.currentTarget.blur();
		}
	}
</script>

<input
	aria-label={label}
	title={item.name}
	bind:value
	maxlength={maxName}
	readonly={saving}
	oninput={() => (error = '')}
	onblur={commit}
	onkeydown={keydown}
/>
{#if error}<span role="alert">{error}</span>{/if}

<style>
	input {
		display: block;
		background: transparent;
		width: 100%;
		min-width: 0;
		border: 0;
		border-radius: 6px;
		padding: 4px 6px;
		letter-spacing: inherit;
		text-overflow: ellipsis;
		transition:
			background var(--speed),
			box-shadow var(--speed);
	}
	input:hover {
		background: #19213008;
	}
	input:focus {
		outline: none;
		background: white;
		box-shadow: inset 0 0 0 2px var(--orange);
	}
	input:read-only {
		opacity: 0.65;
	}
	span {
		display: block;
		color: var(--danger);
		font-size: 12px;
		font-weight: 650;
		letter-spacing: normal;
		white-space: normal;
	}
</style>
