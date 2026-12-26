<script lang="ts">
	import type { Program, Block, Week, CopyDestination } from '#lib/domain/models.ts';
	import { count } from '#lib/domain/helpers.ts';
	import { reveal, type Programs } from '#lib/state/programs.svelte.ts';
	import EditableText from '../ui/EditableText.svelte';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	import ConfirmDialog from '../ui/ConfirmDialog.svelte';
	import CopyWeekDialog from './CopyWeekDialog.svelte';
	import WorkoutSheet from './WorkoutSheet.svelte';
	import OrderControls from './OrderControls.svelte';
	import { dropTarget, type Order } from './order';
	let {
		program,
		store,
		block,
		week,
		index,
		select,
	}: {
		program: Program;
		store: Programs;
		block: Block;
		week: Week;
		index: number;
		select: (id: number) => Promise<void>;
	} = $props();
	let ref = $derived({ programId: program.id, blockId: block.id, weekId: week.id });
	let maxRows = $derived(Math.max(0, ...week.workouts.map((w) => w.exercises.length)));
	let sets = $derived(
		week.workouts
			.flatMap((w) => w.exercises)
			.reduce((n, row) => n + (Number.isInteger(row.sets) && row.sets > 0 ? row.sets : 0), 0),
	);
	let order = $derived<Order>({
		kind: 'week',
		parent: block.id,
		index,
		length: block.weeks.length,
		disabled: store.busy,
		move: (from, to) =>
			store.reorder(block.weeks, from, to, (ids) =>
				store.repo.reorderWeeks(program.id, block.id, ids),
			),
	});
	let dialog = $state<'copy' | 'delete'>();
	function close() {
		dialog = undefined;
	}
	function copy(name: string, target: CopyDestination) {
		return store.mutate(async () => {
			const result = await store.copyWeek(ref, name, target);
			await select(result.blockId);
			await reveal('week-' + result.weekId);
		});
	}
</script>

<section id={'week-' + week.id} aria-label={week.name} {@attach dropTarget(order)}>
	<header>
		<OrderControls {order} />
		<h2>
			<EditableText
				item={week}
				label="Week name"
				save={(name) => store.rename(week, store.repo.renameWeek(ref, name))}
			/>
		</h2>
		<p>{count(week.workouts.length, 'workout')} · {count(sets, 'set')}</p>
		<div class="actions">
			<Button
				compact
				variant="text"
				label="Copy week"
				disabled={store.busy}
				onclick={() => (dialog = 'copy')}
			>
				<Icon name="copy" size={16} /><span>Copy week</span>
			</Button>
			<Button
				compact
				variant="text"
				label="Delete week"
				disabled={store.busy}
				onclick={() => (dialog = 'delete')}
			>
				<Icon name="trash" size={16} />
			</Button>
		</div>
	</header>
	<div class="strip" role="group" aria-label={week.name + ' workouts'}>
		{#each week.workouts as workout, i (workout.id)}
			<WorkoutSheet
				{store}
				{ref}
				{workout}
				{maxRows}
				order={{
					kind: 'workout',
					parent: week.id,
					index: i,
					length: week.workouts.length,
					disabled: store.busy,
					move: (from, to) =>
						store.reorder(week.workouts, from, to, (ids) => store.repo.reorderWorkouts(ref, ids)),
				}}
			/>
		{/each}
		<button
			class="add"
			disabled={store.busy}
			onclick={() => store.run(() => store.addWorkout(ref))}
		>
			<Icon name="plus" /> Add workout
		</button>
	</div>
</section>
{#if dialog === 'copy'}<CopyWeekDialog blocks={program.blocks} source={block} {close} save={copy} />
{:else if dialog === 'delete'}<ConfirmDialog
		kind="week"
		name={week.name}
		{close}
		save={() => store.mutate(() => store.deleteWeek(ref))}
	/>{/if}

<style>
	section {
		padding: 18px 0 10px;
		border-bottom: 1px solid var(--line);
	}
	section:global(.over) {
		box-shadow: inset 0 2px var(--orange);
	}
	header,
	.actions,
	.add {
		display: flex;
		align-items: center;
	}
	header {
		gap: 8px;
		margin-bottom: 10px;
	}
	header:hover,
	header:focus-within {
		--order-opacity: 1;
	}
	h2 {
		font-size: 19px;
		font-weight: 800;
		letter-spacing: -0.035em;
		width: clamp(125px, 14vw, 230px);
		min-width: 0;
	}
	p {
		font-size: 13px;
		color: var(--muted);
		font-weight: 620;
	}
	.actions {
		margin-left: auto;
	}
	.strip {
		display: flex;
		gap: 18px;
		overflow-x: auto;
		padding: 2px 2px 12px;
		margin: 0 -2px;
		scrollbar-width: thin;
		scrollbar-color: #c9ced7 transparent;
	}
	.add {
		flex: none;
		justify-content: center;
		gap: 7px;
		font-size: 14px;
		font-weight: 750;
		color: var(--muted);
		border: 1px dashed #bec5d1;
		background: #ffffff66;
		border-radius: 14px;
		width: 186px;
		min-height: 110px;
		cursor: pointer;
		transition:
			color var(--speed),
			background var(--speed);
	}
	.add:only-child {
		width: min(100%, 540px);
	}
	.add:hover {
		background: white;
		color: var(--accent);
		border-color: var(--orange);
	}
	@media (max-width: 650px) {
		header {
			flex-wrap: wrap;
			gap: 2px;
		}
		h2 {
			flex: 1;
		}
		span {
			display: none;
		}
		p {
			order: 1;
			width: 100%;
			padding-left: 6px;
			font-size: 12px;
		}
		.strip {
			gap: 12px;
		}
	}
</style>
