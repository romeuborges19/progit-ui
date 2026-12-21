<script lang="ts">
	import { goto } from '$app/navigation';
	import { summarize, count } from '#lib/domain/helpers.ts';
	import type { Program } from '#lib/domain/models.ts';
	import type { Programs } from '#lib/state/programs.svelte.ts';
	import EditableText from '../ui/EditableText.svelte';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	import ConfirmDialog from '../ui/ConfirmDialog.svelte';
	let { program, store }: { program: Program; store: Programs } = $props();
	let stats = $derived(summarize(program));
	let deleting = $state(false);
	async function remove() {
		await store.mutate(() => store.deleteProgram());
		await goto('/');
	}
</script>

<header>
	<Button variant="back" href="/"><Icon name="back" />My programs</Button>
	<Button compact variant="text" disabled={store.busy} onclick={() => (deleting = true)}>
		<Icon name="trash" size={16} />Delete program
	</Button>
	<h1>
		<span class="sr-only">{program.name}</span>
		<EditableText
			item={program}
			label="Program name"
			save={(name) => store.rename(program, store.repo.renameProgram(program.id, name))}
		/>
	</h1>
	<p>
		<span><Icon name="blocks" size={16} />{count(stats.blockCount, 'block')}</span>
		<span><Icon name="calendar" size={16} />{count(stats.weekCount, 'week')}</span>
		<span><Icon name="workout" size={16} />{count(stats.workoutCount, 'workout')}</span>
	</p>
</header>
{#if deleting}<ConfirmDialog
		kind="program"
		name={program.name}
		close={() => (deleting = false)}
		save={remove}
	/>{/if}

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 24px;
	}
	h1 {
		width: 100%;
		margin-left: -6px;
		letter-spacing: -0.05em;
		font-size: clamp(27px, 3vw, 40px);
		font-weight: 800;
		line-height: 1.2;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	p,
	span {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	p {
		gap: clamp(12px, 2vw, 22px);
		color: var(--muted);
		font-size: 13px;
		font-weight: 650;
	}
</style>
