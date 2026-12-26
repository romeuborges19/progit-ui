<script lang="ts">
	import type { Exercise } from '#lib/domain/models.ts';
	import {
		maxName,
		limits,
		targetKeys,
		validTarget,
		type TargetKey,
	} from '#lib/domain/validation.ts';
	import type { WorkoutAutosave } from '#lib/state/workout-autosave.svelte.ts';
	import Icon from '../ui/Icon.svelte';
	import OrderControls from './OrderControls.svelte';
	import { dropTarget, type Order } from './order';
	import { cell } from './cell';
	let {
		row,
		order,
		save,
		remove,
	}: {
		row: Exercise;
		order: Order;
		save: WorkoutAutosave;
		remove: () => void;
	} = $props();
	const labels = { sets: 'Sets', reps: 'Reps', weight: 'Kg', rpe: 'RPE', rir: 'RIR' };
	function edit(key: TargetKey, input: HTMLInputElement) {
		const required = key === 'sets' || key === 'reps';
		const value =
			required || input.value || input.validity.badInput ? input.valueAsNumber : undefined;
		Object.assign(save.draft.exercises[order.index], { [key]: value });
	}
</script>

<tr {@attach dropTarget(order)}>
	<td><OrderControls {order} /></td>
	<td>
		<input
			class="exercise"
			aria-label="Exercise"
			placeholder="Exercise name"
			list="exercise-catalog"
			autocomplete="off"
			maxlength={maxName}
			required
			aria-invalid={!row.name.trim()}
			{@attach cell(save)}
			value={row.name}
			oninput={(e) => (save.draft.exercises[order.index].name = e.currentTarget.value)}
		/>
	</td>
	{#each targetKeys as key (key)}
		<td>
			<input
				type="number"
				inputmode={limits[key].step === 1 ? 'numeric' : 'decimal'}
				aria-label={labels[key]}
				{...limits[key]}
				required={key === 'sets' || key === 'reps'}
				aria-invalid={!validTarget(key, row[key])}
				{@attach cell(save)}
				value={Number.isNaN(row[key]) ? undefined : row[key]}
				placeholder="–"
				oninput={(e) => edit(key, e.currentTarget)}
			/>
		</td>
	{/each}
	<td>
		<button title="Delete exercise" aria-label="Delete exercise" onclick={remove}>
			<Icon name="close" size={15} />
		</button>
	</td>
</tr>

<style>
	td {
		padding: 0;
		border-top: 1px solid var(--line);
	}
	td + td {
		border-left: 1px solid var(--line);
	}
	tr:hover,
	tr:focus-within {
		--order-opacity: 1;
		background: #fafbfc;
	}
	tr:global(.over) {
		box-shadow: inset 0 2px var(--orange);
	}
	input,
	button {
		display: block;
		width: 100%;
		min-width: 0;
		height: var(--exercise-height);
		border: none;
		background: transparent;
		font-size: 13px;
		font-weight: 650;
		padding: 0 2px;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	input[type='number'] {
		appearance: textfield;
	}
	input::-webkit-inner-spin-button,
	input::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}
	input::placeholder {
		color: #89909c;
		font-weight: 500;
	}
	.exercise {
		text-align: left;
		padding: 0 8px;
		text-overflow: ellipsis;
	}
	input[aria-invalid='true'] {
		background: #fff1f2;
		box-shadow: inset 0 -2px var(--danger);
	}
	input:focus,
	button:focus-visible {
		outline: none;
		box-shadow: inset 0 0 0 2px var(--orange);
		background: white;
	}
	button {
		cursor: pointer;
		color: var(--muted);
	}
	button:hover {
		background: #fff1f2;
		color: var(--danger);
	}
	@media (pointer: coarse) {
		input,
		button {
			font-size: 16px;
		}
	}
</style>
