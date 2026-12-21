<script lang="ts">
	import { untrack } from 'svelte';
	import { requiredName } from '#lib/domain/validation.ts';
	import Modal from '../ui/Modal.svelte';
	import Field from '../ui/Field.svelte';
	let {
		kind,
		initial,
		close,
		save,
	}: {
		kind: 'program' | 'block' | 'week';
		initial: string;
		close: () => void;
		save: (name: string) => Promise<void>;
	} = $props();
	let name = $state(untrack(() => initial));
</script>

<Modal
	title={kind === 'program' ? 'New program' : 'Add ' + kind}
	action={kind === 'program' ? 'Create program' : 'Add ' + kind}
	{close}
	save={() => save(requiredName(name))}
>
	<Field label={kind[0].toUpperCase() + kind.slice(1) + ' name'} bind:value={name} />
</Modal>
