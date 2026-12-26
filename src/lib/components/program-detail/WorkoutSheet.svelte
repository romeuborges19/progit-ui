<script lang="ts">
	import { tick } from 'svelte';
	import type { Workout, WeekRef } from '#lib/domain/models.ts';
	import { maxName } from '#lib/domain/validation.ts';
	import { move, type Programs } from '#lib/state/programs.svelte.ts';
	import Icon from '../ui/Icon.svelte';
	import Button from '../ui/Button.svelte';
	import ConfirmDialog from '../ui/ConfirmDialog.svelte';
	import ExerciseRow from './ExerciseRow.svelte';
	import OrderControls from './OrderControls.svelte';
	import { dropTarget, type Order } from './order';
	import { cell } from './cell';
	let {
		store,
		ref,
		workout,
		maxRows,
		order,
	}: {
		store: Programs;
		ref: WeekRef;
		workout: Workout;
		maxRows: number;
		order: Order;
	} = $props();
	let save = $derived(store.sheet(workout));
	let rows = $derived(workout.exercises);
	let deleting = $state(false);
	let body: HTMLTableSectionElement;
	async function add() {
		save.editing();
		rows.push({ name: '', sets: 3, reps: 8 });
		await tick();
		body.rows[rows.length - 1]?.querySelector('input')?.focus();
	}
	function reorder(from: number, to: number) {
		move(rows, from, to);
		void save.flush();
	}
	function remove(index: number) {
		rows.splice(index, 1);
		void save.flush();
	}
</script>

<article id={'workout-' + workout.id} aria-label={workout.name} {@attach dropTarget(order)}>
	<header>
		<OrderControls {order} />
		<input
			class="name"
			aria-label="Workout name"
			placeholder="Workout name"
			required
			maxlength={maxName}
			aria-invalid={!workout.name.trim()}
			{@attach cell(save)}
			value={workout.name}
			oninput={(e) => (save.draft.name = e.currentTarget.value)}
		/>
		<Button
			compact
			variant="text"
			label="Duplicate workout"
			disabled={store.busy}
			onclick={() => store.run(() => store.addWorkout(ref, workout))}
		>
			<Icon name="copy" size={16} />
		</Button>
		<Button
			compact
			variant="text"
			label="Delete workout"
			disabled={store.busy}
			onclick={() => (deleting = true)}
		>
			<Icon name="trash" size={16} />
		</Button>
	</header>
	<div class="meta">
		<input
			aria-label="Focus"
			placeholder="+ Add focus"
			maxlength={maxName}
			{@attach cell(save)}
			value={workout.focus}
			oninput={(e) => (save.draft.focus = e.currentTarget.value)}
		/>
		<span role="status" class={{ error: !!save.error }}>
			{#if save.error}Error
			{:else if save.saving}Saving…
			{:else if save.dirty}Draft
			{:else}<Icon name="check" size={14} /> Saved{/if}
		</span>
	</div>
	<div class="grid">
		<table aria-label={workout.name + ' exercises'}>
			<thead>
				<tr>
					<th class="order" aria-label="Order">#</th><th class="exercise">Exercise</th>
					<th>Sets</th><th>Reps</th><th class="kg">Kg</th><th>RPE</th><th>RIR</th>
					<th class="delete" aria-label="Delete"></th>
				</tr>
			</thead>
			<tbody bind:this={body}>
				{#each rows as row, index (row)}
					<ExerciseRow
						{row}
						{save}
						remove={() => remove(index)}
						order={{
							kind: `exercise:${workout.id}`,
							parent: workout.id,
							index,
							length: rows.length,
							move: reorder,
						}}
					/>
				{/each}
				{#each { length: maxRows - rows.length } as _}
					<tr class="filler" aria-hidden="true">
						<td colspan="8"></td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if save.error}
		<div role="alert">
			{save.error}
			<Button compact onclick={() => save.retry()}>Retry</Button>
			<Button compact onclick={() => save.revert()}>Revert</Button>
		</div>
	{:else if save.validation}
		<p>
			{rows.some((row) => !row.name.trim())
				? 'Enter an exercise name to save this workout.'
				: save.validation}
		</p>
	{/if}
	<button class="add" onclick={add}><Icon name="plus" size={16} />Add exercise</button>
</article>
{#if deleting}
	<ConfirmDialog
		kind="workout"
		name={workout.name}
		close={() => (deleting = false)}
		save={() => store.mutate(() => store.deleteWorkout(ref, workout.id))}
	/>
{/if}

<style>
	article {
		display: flex;
		flex-direction: column;
		flex: 0 0 clamp(500px, 38vw, 590px);
		min-width: 0;
		background: white;
		border: 1px solid #d9dee6;
		border-radius: 14px;
		overflow: hidden;
		box-shadow: var(--shadow);
	}
	article:focus-within {
		border-color: #c4cad4;
	}
	article:global(.over) {
		outline: 2px solid var(--orange);
	}
	header,
	.meta,
	.add,
	span,
	[role='alert'] {
		display: flex;
		align-items: center;
	}
	header {
		padding: 9px 8px 0;
	}
	header:hover,
	header:focus-within {
		--order-opacity: 1;
	}
	input {
		width: 100%;
		min-width: 0;
		padding: 5px 7px;
		background: transparent;
		border: 0;
		border-radius: 6px;
		font-size: 13px;
		color: var(--muted);
		text-overflow: ellipsis;
	}
	input::placeholder {
		color: #727b8d;
	}
	input:hover {
		background: var(--paper);
	}
	input:focus {
		outline: 2px solid var(--orange);
		background: white;
	}
	input[aria-invalid='true'] {
		background: #fff1f2;
	}
	.name {
		color: var(--ink);
		font-size: 17px;
		font-weight: 800;
		letter-spacing: -0.025em;
	}
	.meta {
		padding: 0 16px 9px 9px;
		gap: 10px;
	}
	span {
		font-size: 11px;
		color: #4e6f62;
		font-weight: 650;
		gap: 4px;
		white-space: nowrap;
	}
	.error {
		color: var(--danger);
	}
	p,
	[role='alert'] {
		font-size: 12px;
		padding: 7px 14px;
		color: var(--danger);
		background: #fff5f5;
		border-top: 1px solid var(--line);
		flex-wrap: wrap;
		gap: 6px;
	}
	.grid {
		overflow-x: auto;
		scrollbar-width: thin;
	}
	table {
		--exercise-height: 42px;
		width: 100%;
		table-layout: fixed;
		border-collapse: collapse;
		min-width: 450px;
	}
	.filler {
		pointer-events: none;
	}
	.filler td {
		padding: 0;
		border-top: 1px solid var(--line);
	}
	.filler td::before {
		content: '';
		display: block;
		height: var(--exercise-height);
	}
	th {
		width: 9.6%;
		height: 31px;
		background: #f2f4f7;
		border-top: 1px solid var(--line);
		font-size: 11px;
		color: #545e70;
		letter-spacing: 0.02em;
		font-weight: 780;
	}
	th + th {
		border-left: 1px solid var(--line);
	}
	.order {
		width: 44px;
	}
	.exercise {
		width: auto;
		text-align: left;
		padding-left: 9px;
	}
	.kg {
		width: 13%;
	}
	.delete {
		width: 31px;
	}
	.add {
		margin-top: auto;
		width: 100%;
		background: transparent;
		cursor: pointer;
		border: none;
		border-top: 1px solid var(--line);
		gap: 6px;
		color: var(--accent);
		font-weight: 750;
		padding: 12px 15px;
		font-size: 13px;
		transition: background var(--speed);
	}
	.add:hover {
		background: var(--tint);
	}
	.add:focus-visible {
		outline: 2px solid var(--orange);
		outline-offset: -3px;
	}
	@media (max-width: 570px) {
		article {
			flex-basis: min(88vw, 460px);
		}
	}
	@media (pointer: coarse) {
		input {
			font-size: 16px;
		}
		table {
			--exercise-height: 48px;
			min-width: 510px;
		}
	}
</style>
