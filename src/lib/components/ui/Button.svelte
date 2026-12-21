<script lang="ts">
	import type { Snippet } from 'svelte';
	let {
		href,
		onclick,
		children,
		variant = 'outline',
		compact = false,
		disabled = false,
		submit = false,
		label,
	}: {
		href?: string;
		onclick?: () => void;
		children: Snippet;
		variant?: 'primary' | 'outline' | 'text' | 'danger' | 'delete' | 'back';
		compact?: boolean;
		disabled?: boolean;
		submit?: boolean;
		label?: string;
	} = $props();
</script>

{#if href}
	<a {href} class={[variant, { compact }]} aria-label={label}>{@render children()}</a>
{:else}
	<button
		type={submit ? 'submit' : 'button'}
		{onclick}
		class={[variant, { compact }]}
		{disabled}
		aria-label={label}
		title={label}
	>
		{@render children()}
	</button>
{/if}

<style>
	a,
	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		max-width: 100%;
		min-height: 43px;
		border: 1px solid var(--line);
		border-radius: var(--small);
		font-size: 14px;
		line-height: 1.4;
		font-weight: 750;
		letter-spacing: -0.015em;
		padding: 10px 16px;
		background: var(--surface);
		cursor: pointer;
		transition:
			background var(--speed),
			box-shadow var(--speed);
		overflow-wrap: anywhere;
	}
	.compact {
		min-height: 34px;
		padding: 6px 10px;
		font-size: 13px;
		gap: 6px;
		border-radius: 8px;
	}
	.text,
	.delete,
	.back {
		background: none;
		border-color: transparent;
		color: var(--muted);
	}
	.back {
		padding: 0;
		min-height: 32px;
		justify-content: flex-start;
	}
	.delete {
		color: var(--danger);
	}
	:is(a, button):hover {
		background: var(--shade);
	}
	.back:hover {
		background: none;
		color: var(--accent);
	}
	.primary,
	.danger {
		background: var(--accent);
		color: white;
		border-color: transparent;
		box-shadow:
			0 2px 3px #a5330c20,
			inset 0 1px #ffffff30;
	}
	.primary:hover {
		background: #bc3506;
	}
	.danger {
		background: var(--danger);
	}
	.danger:hover {
		background: #941c28;
	}
	.delete:hover {
		background: #ffeaef;
	}
	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>
