<script lang="ts">
	import Icon from './Icon.svelte';
	let { message }: { message: string } = $props();
</script>

{#if message}<p role="alert"><Icon name="info" />{message}</p>{/if}

<style>
	p {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		background: #ffeff0;
		border-radius: 10px;
		padding: 14px;
		color: #9d2131;
		font-size: 14px;
		font-weight: 650;
		overflow-wrap: anywhere;
	}
</style>
