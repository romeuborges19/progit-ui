<script lang="ts">
	import ProgramLoader from '#lib/components/program-detail/ProgramLoader.svelte';
	import Workbook from '#lib/components/program-detail/Workbook.svelte';
</script>

<ProgramLoader detail>
	{#snippet children(program, store)}
		<Workbook {program} {store} />
	{/snippet}
</ProgramLoader>
