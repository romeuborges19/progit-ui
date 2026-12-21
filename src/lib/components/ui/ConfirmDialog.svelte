<script lang="ts">
	import Modal from './Modal.svelte';
	let {
		kind,
		name,
		close,
		save,
	}: { kind: 'week' | 'workout'; name: string; close: () => void; save: () => Promise<void> } =
		$props();
</script>

<Modal title={'Delete ' + kind + '?'} action={'Delete ' + kind} {close} {save} danger>
	<p>
		Remove <strong>{name}</strong>{kind === 'week' ? ' and all its planned workouts' : ''}? Logged
		sessions and sets will stay in your history.
	</p>
</Modal>
