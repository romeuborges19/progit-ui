<script lang="ts">
	import { page } from '$app/state';
	import { beforeNavigate, goto } from '$app/navigation';
	import type { Program } from '#lib/domain/models.ts';
	import { parseId } from '#lib/domain/helpers.ts';
	import type { Programs } from '#lib/state/programs.svelte.ts';
	import { Catalog } from '#lib/state/catalog.svelte.ts';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	import InlineAlert from '../ui/InlineAlert.svelte';
	import ProgramSheetHeader from './ProgramSheetHeader.svelte';
	import BlockTabBar from './BlockTabBar.svelte';
	import WeekBand from './WeekBand.svelte';
	let { program, store }: { program: Program; store: Programs } = $props();
	let current = $derived(page.shallow?.url ?? page.url);
	let selected = $derived(parseId(current.searchParams.get('block')));
	let active = $derived(program.blocks.find((b) => b.id === selected) ?? program.blocks[0]);
	const catalog = new Catalog();
	$effect(() => {
		const controller = new AbortController();
		void catalog.load(store.repo, controller.signal);
		return () => controller.abort();
	});
	let names = $derived([
		...new Set([...catalog.items.map((m) => m.name), ...store.addedExercises]),
	]);
	async function select(id?: number) {
		const url = new URL(current.href);
		if (id) url.searchParams.set('block', String(id));
		else url.searchParams.delete('block');
		if (url.href !== current.href)
			await goto(url, { state: page.state, shallow: true, replace: true });
	}
	$effect(() => {
		if (!store.busy) void select(active?.id);
	});
	beforeNavigate(({ cancel, willUnload, to }) => {
		const pending = store.pending;
		if (!pending.length || (to && to.url.pathname === page.url.pathname && !willUnload)) return;
		if (willUnload) return cancel();
		if (pending.some((s) => s.error || s.validation)) {
			if (!confirm('Leave this program and discard unsaved workout edits?')) cancel();
			return;
		}
		cancel();
		void Promise.all(pending.map((s) => s.flush())).then(() => {
			if (!store.pending.length && to) void goto(to.url);
			else store.issue = 'Some workouts could not be saved. Review your edits before leaving.';
		});
	});
</script>

<ProgramSheetHeader {program} {store} />
<BlockTabBar {program} {store} {active} {select} />
<InlineAlert message={store.issue || catalog.error} />
<datalist id="exercise-catalog">
	{#each names as name (name)}<option value={name}></option>{/each}
</datalist>
{#if active}
	{#each active.weeks as week, index (week.id)}
		<WeekBand {program} {store} block={active} {week} {index} {select} />
	{/each}
	<footer>
		<Button
			disabled={store.busy}
			onclick={() => store.run(() => store.addWeek(active.id, 'Week ' + (active.weeks.length + 1)))}
		>
			<Icon name="plus" />Add week
		</Button>
	</footer>
{:else}
	<p>Add a training block to start planning your weeks.</p>
{/if}

<style>
	footer,
	p {
		margin-top: 22px;
		color: var(--muted);
	}
</style>
