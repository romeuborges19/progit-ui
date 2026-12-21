<script lang="ts">
	import { session } from '#lib/state/session.svelte.ts';
	import { Programs } from '#lib/state/programs.svelte.ts';
	import ProgramToolbar from '#lib/components/programs/ProgramToolbar.svelte';
	import ProgramGrid from '#lib/components/programs/ProgramGrid.svelte';
	import InlineAlert from '#lib/components/ui/InlineAlert.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	const store = new Programs(session.repository);
	let list = $state(false),
		sort = $state('new'),
		reload = $state(0);
	let programs = $derived(
		[...store.summaries].sort((a, b) =>
			sort === 'name' ? a.name.localeCompare(b.name) : sort === 'old' ? a.id - b.id : b.id - a.id,
		),
	);
	$effect(() => {
		reload;
		const controller = new AbortController();
		void store.load(controller.signal);
		return () => controller.abort();
	});
</script>

<svelte:head><title>My programs · Progit</title></svelte:head>
<ProgramToolbar bind:list bind:sort guest={session.guest} total={programs.length} />
{#if store.error}
	<InlineAlert message={store.error} /><Button onclick={() => reload++}>Retry</Button>
{:else if store.loading}<p role="status">Loading programs…</p>
{:else}<ProgramGrid {programs} {list} />{/if}
