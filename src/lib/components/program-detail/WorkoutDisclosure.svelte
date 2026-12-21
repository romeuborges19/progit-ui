<script lang="ts">
	import { count } from '#lib/domain/helpers.ts';
	import type { Workout } from '#lib/domain/models.ts';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	import ConfirmDialog from '../ui/ConfirmDialog.svelte';
	import ExerciseTable from './ExerciseTable.svelte';
	let {
		workout,
		programId,
		remove,
	}: { workout: Workout; programId: number; remove: () => Promise<void> } = $props();
	let deleting = $state(false);
	let sets = $derived(workout.exercises.reduce((sum, row) => sum + row.sets, 0));
</script>

<details id={'workout-' + workout.id}>
	<summary>
		<span class="glyph"><Icon name="workout" size={22} /></span>
		<strong>{workout.name}</strong>
		<small>{count(sets, 'set')}</small>
		<span class="toggle"><Icon name="down" /></span>
	</summary>
	<div class="body">
		{#if workout.focus}<p>{workout.focus}</p>{/if}
		{#if workout.exercises.length}<ExerciseTable {workout} />{:else}<p>
				No exercises planned yet.
			</p>{/if}
		<div class="actions">
			<Button compact variant="delete" onclick={() => (deleting = true)}>
				<Icon name="trash" size={16} />Delete workout
			</Button>
			<Button compact href={'/programs/' + programId + '/workouts/' + workout.id + '/edit'}>
				<Icon name="edit" size={16} />Edit workout
			</Button>
		</div>
	</div>
</details>
{#if deleting}<ConfirmDialog
		kind="workout"
		name={workout.name}
		save={remove}
		close={() => (deleting = false)}
	/>{/if}

<style>
	details {
		border-bottom: 1px solid var(--line);
	}
	summary,
	.actions,
	.glyph {
		display: flex;
		align-items: center;
	}
	summary {
		padding: 14px 22px;
		gap: 14px;
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:hover {
		background: #fafbfc;
	}
	.glyph {
		padding: 7px;
		border-radius: 11px;
		background: var(--shade);
		color: #4d5669;
	}
	strong {
		margin-right: auto;
		font-size: 16px;
		letter-spacing: -0.02em;
	}
	small {
		font-size: 13px;
		color: var(--muted);
		white-space: nowrap;
	}
	.toggle {
		color: var(--muted);
		transition: transform var(--speed);
	}
	details[open] .toggle {
		transform: rotate(180deg);
	}
	details[open] .glyph {
		background: var(--tint);
		color: var(--accent);
	}
	.body {
		padding: 0 22px 18px;
	}
	p {
		margin-bottom: 14px;
		color: var(--muted);
	}
	.actions {
		justify-content: flex-end;
		gap: 8px;
		flex-wrap: wrap;
		margin-top: 14px;
	}
	@media (max-width: 550px) {
		summary {
			padding: 12px;
			gap: 10px;
		}
		.body {
			padding: 0 12px 12px;
		}
		.actions {
			gap: 2px;
		}
	}
</style>
