<script lang="ts">
	import Icon from '../ui/Icon.svelte';
	import { startDrag, type Order } from './order';
	let { order }: { order: Order } = $props();
	let label = $derived(order.kind.split(':')[0]);
	let row = $derived(label === 'exercise');
	let vertical = $derived(row || label === 'week');
	let prev = $derived(vertical ? ('up' as const) : ('left' as const));
	let next = $derived(vertical ? ('down' as const) : ('right' as const));
</script>

<div class={{ row }}>
	<span
		aria-hidden="true"
		draggable={!order.disabled}
		title={'Drag ' + label}
		ondragstart={(e) => startDrag(e, order)}
	>
		<Icon name="grip" size={18} />
	</span>
	<button
		type="button"
		title={'Move ' + label + ' ' + prev}
		aria-label={'Move ' + label + ' ' + prev}
		disabled={order.disabled || order.index === 0}
		onclick={() => order.move(order.index, order.index - 1)}
	>
		<Icon name={prev} size={15} />
	</button>
	<button
		type="button"
		title={'Move ' + label + ' ' + next}
		aria-label={'Move ' + label + ' ' + next}
		disabled={order.disabled || order.index === order.length - 1}
		onclick={() => order.move(order.index, order.index + 1)}
	>
		<Icon name={next} size={15} />
	</button>
</div>

<style>
	div {
		display: flex;
		opacity: var(--order-opacity, 0);
		transition: opacity var(--speed);
		align-items: center;
		color: var(--muted);
	}
	span,
	button {
		display: grid;
		place-items: center;
		width: 24px;
		height: 30px;
	}
	span {
		width: 18px;
		cursor: grab;
		user-select: none;
	}
	span:active {
		cursor: grabbing;
	}
	span :global(svg) {
		stroke-width: 3.2;
	}
	button {
		background: transparent;
		cursor: pointer;
		padding: 0;
		border: none;
		border-radius: 5px;
	}
	button:disabled {
		opacity: 0.28;
		cursor: default;
	}
	button:enabled:hover {
		background: #171e2d0c;
		color: var(--ink);
	}
	button:focus-visible {
		outline: 2px solid var(--orange);
	}
	.row {
		display: grid;
		grid-template-columns: 18px 24px;
	}
	.row span {
		grid-row: span 2;
	}
	.row button {
		height: 20px;
	}
	@media (pointer: coarse) {
		div {
			opacity: 1;
		}
		button {
			width: 32px;
			height: 36px;
		}
		.row button {
			height: 24px;
			width: 26px;
		}
	}
</style>
