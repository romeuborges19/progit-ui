<script lang="ts">
	import type { Programs } from '#lib/state/programs.svelte.ts';
	import type { Program, Block } from '#lib/domain/models.ts';
	import WeekCard from './WeekCard.svelte';
	import NameDialog from './NameDialog.svelte';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	let { store, program, block }: { store: Programs; program: Program; block: Block } = $props();
	let adding = $state(false);
</script>

<section id={'block-' + block.id}>
	<header>
		<h2><span><Icon name="blocks" size={22} /></span>{block.name}</h2>
		<Button onclick={() => (adding = true)}><Icon name="plus" />Add week</Button>
	</header>
	{#each block.weeks as week (week.id)}
		<WeekCard {store} {program} {block} {week} />
	{:else}<p>Add a week to start planning workouts in this block.</p>
	{/each}
</section>
{#if adding}
	<NameDialog
		kind="week"
		initial={'Week ' + (block.weeks.length + 1)}
		close={() => (adding = false)}
		save={(name) => store.addWeek(block.id, name)}
	/>
{/if}

<style>
	section {
		margin-top: 36px;
	}
	header,
	h2 {
		display: flex;
		gap: 10px;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
	}
	h2 {
		font-size: 24px;
		font-weight: 800;
		letter-spacing: -0.04em;
		flex-wrap: nowrap;
	}
	h2 span {
		color: var(--accent);
	}
	p {
		color: var(--muted);
		margin-top: 12px;
	}
</style>
