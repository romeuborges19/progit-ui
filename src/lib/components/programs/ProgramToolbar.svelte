<script lang="ts">
	import Button from '../ui/Button.svelte';
	import Icon from '../ui/Icon.svelte';
	let {
		list = $bindable(),
		sort = $bindable(),
		guest,
		total,
	}: { list: boolean; sort: string; guest: boolean; total: number } = $props();
</script>

<div class="title">
	<h1>My programs <span>{total}</span></h1>
	<Button href="/programs/new" variant="primary"><Icon name="plus" size={20} />New program</Button>
</div>
<div class="tools">
	{#if guest}<p>
			<Icon name="info" size={17} />Guest programs are saved in this browser only.
		</p>{/if}
	<div class="controls">
		<label>
			<Icon name="sort" size={16} /><select aria-label="Sort programs" bind:value={sort}>
				<option value="new">Newest first</option><option value="old">Oldest first</option><option
					value="name"
				>
					Name A–Z
				</option>
			</select><Icon name="down" size={16} />
		</label>
		<div class="switch">
			<button aria-label="Grid view" aria-pressed={!list} onclick={() => (list = false)}>
				<Icon name="grid" size={17} />
			</button>
			<button aria-label="List view" aria-pressed={list} onclick={() => (list = true)}>
				<Icon name="list" size={18} />
			</button>
		</div>
	</div>
</div>

<style>
	.title,
	.tools,
	.controls,
	label,
	.switch,
	h1,
	span,
	button,
	p {
		display: flex;
		align-items: center;
	}
	.title,
	.tools {
		justify-content: space-between;
		gap: 16px;
	}
	h1 {
		font-size: clamp(32px, 3.4vw, 46px);
		font-weight: 800;
		line-height: 1.15;
		letter-spacing: -0.058em;
		gap: 14px;
	}
	span {
		font-size: 16px;
		font-weight: 750;
		background: #e9ecf1;
		color: #545b6b;
		border-radius: 12px;
		padding: 6px 11px;
		letter-spacing: 0;
	}
	.tools {
		margin: 26px 0 22px;
		flex-wrap: wrap;
	}
	p {
		color: var(--muted);
		font-size: 14px;
		gap: 8px;
	}
	.controls {
		gap: 16px;
		margin-left: auto;
	}
	label {
		position: relative;
		color: #424957;
		gap: 6px;
		font-size: 14px;
		font-weight: 670;
	}
	select {
		cursor: pointer;
		border: 0;
		background: transparent;
		appearance: none;
		padding: 8px 22px 8px 25px;
		margin: 0 -22px 0 -22px;
		z-index: 1;
	}
	.switch {
		border: 1px solid var(--line);
		padding: 3px;
		border-radius: 11px;
		background: white;
		gap: 3px;
	}
	button {
		color: var(--muted);
		cursor: pointer;
		background: transparent;
		border-radius: 7px;
		border: 0;
		width: 36px;
		height: 32px;
		justify-content: center;
		transition: background var(--speed);
	}
	button:hover {
		background: var(--shade);
	}
	button[aria-pressed='true'] {
		background: var(--ink);
		color: white;
	}
	@media (max-width: 700px) {
		.title {
			flex-wrap: wrap;
			gap: 6px;
		}
		.tools {
			margin: 20px 0 16px;
		}
		.controls {
			width: 100%;
			justify-content: space-between;
		}
		h1 {
			gap: 8px;
			font-size: clamp(23px, 6.6vw, 27px);
		}
		span {
			font-size: 13px;
			padding: 5px 8px;
		}
		p {
			font-size: 13px;
		}
	}
</style>
