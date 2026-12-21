<script lang="ts">
	import { untrack } from 'svelte';
	import type { Block, CopyDestination } from '#lib/domain/models.ts';
	import { requiredName } from '#lib/domain/validation.ts';
	import Modal from '../ui/Modal.svelte';
	import Field from '../ui/Field.svelte';
	let {
		blocks,
		source,
		close,
		save,
	}: {
		blocks: Block[];
		source: Block;
		close: () => void;
		save: (name: string, destination: CopyDestination) => Promise<void>;
	} = $props();
	let target = $state<number | 'new'>(untrack(() => source.id));
	function suggested(id: number | 'new') {
		return 'Week ' + ((blocks.find((b) => b.id === id)?.weeks.length ?? 0) + 1);
	}
	let name = $state(untrack(() => suggested(target)));
	let newBlock = $state(untrack(() => 'Block ' + (blocks.length + 1)));
	function change(value: string) {
		const next = value === 'new' ? 'new' : Number(value);
		if (name === suggested(target)) name = suggested(next);
		target = next;
	}
	function copy() {
		return save(
			requiredName(name),
			target === 'new' ? { newBlock: requiredName(newBlock, 'Block name') } : { blockId: target },
		);
	}
</script>

<Modal title="Copy week" {close} save={copy}>
	<label>
		Destination block
		<select value={target} onchange={(e) => change(e.currentTarget.value)}>
			{#each blocks as block (block.id)}<option value={block.id}>
					{block.name}{block.id === source.id ? ' (current)' : ''}
				</option>{/each}
			<option value="new">New block</option>
		</select>
	</label>
	{#if target === 'new'}<Field label="New block name" bind:value={newBlock} />{/if}
	<Field label="Week name" bind:value={name} />
</Modal>

<style>
	label {
		display: grid;
		gap: 7px;
		font-weight: 720;
		font-size: 13px;
		min-width: 0;
	}
	select {
		min-width: 0;
		width: 100%;
		padding: 11px;
		border: 1px solid #cfd4dd;
		background: white;
		border-radius: var(--small);
		font-size: 15px;
		font-weight: 550;
	}
</style>
