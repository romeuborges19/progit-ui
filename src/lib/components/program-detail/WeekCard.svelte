<script lang="ts">
	import type { Programs } from '#lib/state/programs.svelte.ts';
	import type { Program, Block, Week } from '#lib/domain/models.ts';
	import WorkoutDisclosure from './WorkoutDisclosure.svelte';
	import CopyWeekDialog from './CopyWeekDialog.svelte';
	import ConfirmDialog from '../ui/ConfirmDialog.svelte';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	let {
		store,
		program,
		block,
		week,
	}: { store: Programs; program: Program; block: Block; week: Week } = $props();
	let modal = $state<'copy' | 'delete'>();
	const close = () => (modal = undefined);
	let ref = $derived({ programId: program.id, blockId: block.id, weekId: week.id });
</script>

<article id={'week-' + week.id}>
	<header>
		<h3>{week.name}</h3>
		<div>
			<Button compact variant="text" onclick={() => (modal = 'copy')}>
				<Icon name="copy" size={16} />Copy week
			</Button>
			<Button compact variant="delete" onclick={() => (modal = 'delete')}>
				<Icon name="trash" size={16} />Delete week
			</Button>
		</div>
	</header>
	{#each week.workouts as workout (workout.id)}
		<WorkoutDisclosure
			{workout}
			programId={program.id}
			remove={() => store.deleteWorkout(ref, workout.id)}
		/>
	{/each}
	<footer>
		<Button
			compact
			variant="text"
			href={`/programs/${program.id}/workouts/new?blockId=${block.id}&weekId=${week.id}`}
		>
			<Icon name="plus" />Add workout
		</Button>
	</footer>
</article>
{#if modal === 'copy'}
	<CopyWeekDialog
		blocks={program.blocks}
		source={block}
		{close}
		save={(name, target) => store.copyWeek(ref, name, target)}
	/>
{:else if modal === 'delete'}
	<ConfirmDialog kind="week" name={week.name} {close} save={() => store.deleteWeek(ref)} />
{/if}

<style>
	article {
		background: white;
		border: 1px solid var(--line);
		box-shadow: var(--shadow);
		border-radius: var(--radius);
		margin-top: 18px;
		overflow: hidden;
	}
	header,
	div {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 4px;
	}
	header {
		justify-content: space-between;
		padding: 14px 12px 14px 22px;
		border-bottom: 1px solid var(--line);
	}
	h3 {
		font-size: 19px;
		font-weight: 800;
		letter-spacing: -0.03em;
	}
	footer {
		padding: 10px 12px;
	}
	@media (max-width: 550px) {
		header {
			padding: 12px;
		}
		header div {
			margin-left: -8px;
		}
		footer {
			padding: 8px 4px;
		}
	}
</style>
