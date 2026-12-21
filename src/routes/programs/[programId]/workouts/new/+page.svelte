<script lang="ts">
	import { page } from '$app/state';
	import { parseId } from '#lib/domain/helpers.ts';
	import WorkoutEditorForm from '#lib/components/workout-editor/WorkoutEditorForm.svelte';
	import ProgramLoader from '#lib/components/program-detail/ProgramLoader.svelte';
	import NotFound from '#lib/components/ui/NotFound.svelte';
	let blockId = $derived(parseId(page.url.searchParams.get('blockId')));
	let weekId = $derived(parseId(page.url.searchParams.get('weekId')));
</script>

<ProgramLoader>
	{#snippet children(program)}
		{const block = $derived(program.blocks.find((b) => b.id === blockId))}
		{const week = $derived(block?.weeks.find((w) => w.id === weekId))}
		{#if block && week}
			{#key week.id}<WorkoutEditorForm context={{ program, block, week }} />{/key}
		{:else}<NotFound item="Week" programId={program.id} />{/if}
	{/snippet}
</ProgramLoader>
