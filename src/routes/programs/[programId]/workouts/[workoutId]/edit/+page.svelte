<script lang="ts">
	import { page } from '$app/state';
	import { parseId, locateWorkout } from '#lib/domain/helpers.ts';
	import WorkoutEditorForm from '#lib/components/workout-editor/WorkoutEditorForm.svelte';
	import ProgramLoader from '#lib/components/program-detail/ProgramLoader.svelte';
	import NotFound from '#lib/components/ui/NotFound.svelte';
	let id = $derived(parseId(page.params.workoutId));
</script>

<ProgramLoader>
	{#snippet children(program)}
		{const found = $derived(id ? locateWorkout(program, id) : undefined)}
		{#if found}
			{#key found.workout.id}<WorkoutEditorForm
					context={{ program, block: found.block, week: found.week }}
					initial={found.workout}
				/>{/key}
		{:else}<NotFound item="Workout" programId={program.id} />{/if}
	{/snippet}
</ProgramLoader>
