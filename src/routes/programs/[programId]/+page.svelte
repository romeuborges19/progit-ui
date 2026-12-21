<script lang="ts">
	import { summarize, count } from '#lib/domain/helpers.ts';
	import ProgramLoader from '#lib/components/program-detail/ProgramLoader.svelte';
	import BlockSection from '#lib/components/program-detail/BlockSection.svelte';
	import NameDialog from '#lib/components/program-detail/NameDialog.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';
	let adding = $state(false);
</script>

<div class="detail">
	<ProgramLoader detail>
		{#snippet children(program, store)}
			{const stats = $derived(summarize(program))}
			<Button variant="back" href="/"><Icon name="back" />My programs</Button>
			<header>
				<div>
					<h1>{program.name}</h1>
					<p>
						{count(stats.blockCount, 'block')} · {count(stats.weekCount, 'week')} · {count(
							stats.workoutCount,
							'workout',
						)}
					</p>
				</div>
				<Button variant="primary" onclick={() => (adding = true)}>
					<Icon name="plus" />Add block
				</Button>
			</header>
			{#each program.blocks as block (block.id)}
				<BlockSection {store} {program} {block} />
			{:else}<p>Add your first training block to get started.</p>
			{/each}
			{#if adding}<NameDialog
					kind="block"
					initial={'Block ' + (program.blocks.length + 1)}
					close={() => (adding = false)}
					save={(name) => store.addBlock(name)}
				/>{/if}
		{/snippet}
	</ProgramLoader>
</div>

<style>
	.detail {
		max-width: 900px;
		margin: auto;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 18px;
		margin: 12px 0 26px;
		padding-bottom: 28px;
		border-bottom: 1px solid var(--line);
	}
	h1 {
		font-size: clamp(32px, 4vw, 46px);
		line-height: 1.16;
		letter-spacing: -0.05em;
		font-weight: 800;
	}
	p {
		margin-top: 9px;
		color: var(--muted);
	}
</style>
