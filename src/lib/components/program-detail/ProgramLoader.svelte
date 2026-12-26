<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { session } from '#lib/state/session.svelte.ts';
	import { Programs, reveal } from '#lib/state/programs.svelte.ts';
	import { parseId } from '#lib/domain/helpers.ts';
	import type { Program } from '#lib/domain/models.ts';
	import InlineAlert from '../ui/InlineAlert.svelte';
	import Button from '../ui/Button.svelte';
	import NotFound from '../ui/NotFound.svelte';
	let { children, detail = false }: { detail?: boolean; children: Snippet<[Program, Programs]> } =
		$props();
	const store = new Programs(session.repository);
	let programId = $derived(parseId(page.params.programId));
	let reload = $state(0);
	$effect(() => {
		reload;
		const controller = new AbortController();
		const id = programId;
		void store.load(controller.signal, id ?? 0).then(() => {
			if (!controller.signal.aborted && page.url.hash) void reveal(page.url.hash.slice(1));
		});
		return () => controller.abort();
	});
</script>

<svelte:head>
	{#if detail && store.program}<title>{store.program.name} · Progit</title>{/if}
</svelte:head>
{#if store.loading}<p role="status">Loading program…</p>
{:else if store.error}
	<InlineAlert message={store.error} />
	<Button onclick={() => reload++}>Retry</Button>
	<Button href="/">My programs</Button>
{:else if store.program}
	{@render children(store.program, store)}
{:else}<NotFound item="Program" />{/if}
