<script lang="ts">
	import type { ProgramSummary } from '#lib/domain/models.ts';
	import ProgramCard from './ProgramCard.svelte';
	let { programs, list }: { programs: ProgramSummary[]; list: boolean } = $props();
</script>

<div class={{ list }}>
	{#each programs as program (program.id)}
		<ProgramCard {program} {list} />
	{:else}
		<p>No programs yet. Choose New program to plan your first workout.</p>
	{/each}
</div>

<style>
	div {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px;
	}
	div.list {
		grid-template-columns: 1fr;
		gap: 14px;
	}
	p {
		grid-column: 1/-1;
		text-align: center;
		border: 1px dashed var(--line);
		padding: 60px 20px;
		border-radius: var(--radius);
		background: white;
		color: var(--muted);
	}
	@media (max-width: 1090px) {
		div {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 18px;
		}
	}
	@media (max-width: 700px) {
		div {
			grid-template-columns: 1fr;
		}
	}
</style>
