<script lang="ts">
	import { tick } from 'svelte';
	import type { Program, Block } from '#lib/domain/models.ts';
	import type { Programs } from '#lib/state/programs.svelte.ts';
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	import EditableText from '../ui/EditableText.svelte';
	import ConfirmDialog from '../ui/ConfirmDialog.svelte';
	import OrderControls from './OrderControls.svelte';
	import { dropTarget, type Order } from './order';
	let {
		program,
		store,
		active,
		select,
	}: {
		program: Program;
		store: Programs;
		active?: Block;
		select: (id?: number) => Promise<void>;
	} = $props();
	let deleting = $state<Block>();
	function order(index: number): Order {
		return {
			kind: 'block',
			parent: program.id,
			index,
			length: program.blocks.length,
			disabled: store.busy,
			move: (from, to) =>
				store.reorder(program.blocks, from, to, (ids) => store.repo.reorderBlocks(program.id, ids)),
		};
	}
	async function add(source?: Block) {
		const id = source
			? await store.copyBlock(source)
			: await store.addBlock('Block ' + (program.blocks.length + 1));
		await select(id);
		await tick();
		document.querySelector<HTMLInputElement>('#block-' + id + ' input')?.select();
	}
	async function remove(block: Block) {
		const i = program.blocks.indexOf(block);
		const next = program.blocks[i + 1] ?? program.blocks[i - 1];
		await store.deleteBlock(block);
		await select(next?.id);
	}
	$effect(() => {
		if (active)
			document
				.getElementById('block-' + active.id)
				?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
	});
</script>

<nav aria-label="Training blocks">
	{#each program.blocks as block, i (block.id)}
		<div
			class={['tab', { active: active === block }]}
			aria-current={active === block ? 'page' : undefined}
			id={'block-' + block.id}
			{@attach dropTarget(order(i))}
		>
			<OrderControls order={order(i)} />
			{#if active === block}
				<div
					class="name"
					style:width={Math.min(260, Math.max(90, block.name.length * 9 + 22)) + 'px'}
				>
					<EditableText
						item={block}
						label="Block name"
						save={(name) => store.rename(block, store.repo.renameBlock(program.id, block.id, name))}
					/>
				</div>
				<Button
					compact
					variant="text"
					label="Copy block"
					disabled={store.busy}
					onclick={() => store.run(() => add(block))}
				>
					<Icon name="copy" size={15} />
				</Button>
				<Button
					compact
					variant="text"
					label="Delete block"
					disabled={store.busy}
					onclick={() => (deleting = block)}
				>
					<Icon name="trash" size={15} />
				</Button>
			{:else}
				<button title={block.name} onclick={() => select(block.id)}>{block.name}</button>
			{/if}
		</div>
	{/each}
	<div class="add">
		<Button compact variant="text" disabled={store.busy} onclick={() => store.run(add)}>
			<Icon name="plus" size={16} />Add block
		</Button>
	</div>
</nav>
{#if deleting}<ConfirmDialog
		kind="block"
		name={deleting.name}
		close={() => (deleting = undefined)}
		save={() => store.mutate(() => remove(deleting!))}
	/>{/if}

<style>
	nav {
		display: flex;
		align-items: stretch;
		overflow-x: auto;
		scrollbar-width: thin;
		border-bottom: 1px solid #ccd2db;
		gap: 4px;
		padding-top: 2px;
	}
	.tab,
	.add {
		flex: none;
		display: flex;
		align-items: center;
		padding: 5px 6px;
	}
	.tab {
		font-size: 14px;
		font-weight: 750;
		border-radius: 10px 10px 0 0;
		color: var(--muted);
		border: 1px solid transparent;
		border-bottom: 0;
	}
	.tab:hover,
	.tab:focus-within {
		--order-opacity: 1;
	}
	.tab:hover {
		background: var(--shade);
	}
	.tab.active {
		background: white;
		color: var(--ink);
		border-color: var(--line);
		box-shadow: inset 0 3px var(--orange);
	}
	button {
		cursor: pointer;
		border: none;
		background: none;
		padding: 8px 10px;
		max-width: 230px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.tab:global(.over) {
		box-shadow: inset 0 0 0 2px var(--orange);
	}
</style>
