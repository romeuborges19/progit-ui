<script lang="ts">
	import { goto } from '$app/navigation';
	import NameDialog from '#lib/components/program-detail/NameDialog.svelte';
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
	let creating = $state(false);
	async function create(name: string) {
		try {
			const id = await store.repo.createProgram(name);
			await goto('/programs/' + id);
		} catch (error) {
			reload++;
			throw error;
		}
	}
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
<ProgramToolbar
	bind:list
	bind:sort
	create={() => (creating = true)}
	notice={session.storageNotice}
	total={programs.length}
/>
{#if store.error}
	<InlineAlert message={store.error} /><Button onclick={() => reload++}>Retry</Button>
{:else if store.loading}<p role="status">Loading programs…</p>
{:else}<ProgramGrid {programs} {list} />{/if}

{#if creating}<NameDialog
		kind="program"
		initial=""
		close={() => (creating = false)}
		save={create}
	/>{/if}
