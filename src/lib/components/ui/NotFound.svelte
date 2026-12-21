<script lang="ts">
	import Button from './Button.svelte';
	let { item, programId }: { item: string; programId?: number } = $props();
</script>

<svelte:head><title>{item} not found · Progit</title></svelte:head>
<section>
	<h1>{item} not found</h1>
	<p>This link is invalid or the item is unavailable in this workspace.</p>
	<Button href={programId ? '/programs/' + programId : '/'} variant="primary">
		{programId ? 'Back to program' : 'My programs'}
	</Button>
</section>

<style>
	section {
		text-align: center;
		padding: 40px 0;
	}
	h1 {
		font-size: 34px;
		letter-spacing: -0.04em;
	}
	p {
		margin: 10px 0 24px;
		color: var(--muted);
	}
</style>
