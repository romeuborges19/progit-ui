<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { message } from '#lib/domain/helpers.ts';
	import Icon from './Icon.svelte';
	import Button from './Button.svelte';
	import InlineAlert from './InlineAlert.svelte';
	let {
		title,
		action = title,
		close,
		save,
		children,
		danger = false,
		footer,
	}: {
		title: string;
		action?: string;
		close: () => void;
		save: () => Promise<void>;
		children: Snippet;
		danger?: boolean;
		footer?: Snippet<[() => void]>;
	} = $props();
	let dialog: HTMLDialogElement;
	const id = $props.id();
	let busy = $state(false),
		error = $state('');
	onMount(() => {
		dialog.showModal();
		return () => dialog.close();
	});
	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		error = '';
		try {
			await save();
			close();
		} catch (e) {
			error = message(e);
		} finally {
			busy = false;
		}
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby={id}
	oncancel={(e) => {
		e.preventDefault();
		if (!busy) close();
	}}
>
	<form onsubmit={submit}>
		<header>
			<h2 {id}>{title}</h2>
			<Button variant="text" compact disabled={busy} onclick={close} label="Close">
				<Icon name="close" size={21} />
			</Button>
		</header>
		<fieldset disabled={busy}>
			{@render children()}
			<InlineAlert message={error} />
			<div class="actions">
				<Button onclick={close}>Cancel</Button>
				<Button variant={danger ? 'danger' : 'primary'} submit>{busy ? 'Working…' : action}</Button>
			</div>
			{@render footer?.(() => (error = ''))}
		</fieldset>
	</form>
</dialog>

<style>
	dialog {
		font: 550 15px/1.5 var(--font);
		color: var(--ink);
		width: min(430px, 92%);
		padding: 0;
		border: 0;
		border-radius: 20px;
		box-shadow: 0 24px 80px #10122431;
		overflow-wrap: anywhere;
	}
	dialog[open] {
		animation: show var(--speed) ease-out;
	}
	@keyframes show {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	dialog::backdrop {
		background: #10152170;
		backdrop-filter: blur(3px);
	}
	form {
		padding: 26px;
	}
	header,
	.actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	header {
		margin-bottom: 22px;
	}
	h2 {
		font-size: 24px;
		letter-spacing: -0.04em;
	}
	fieldset {
		border: none;
		padding: 0;
		display: grid;
		min-width: 0;
		gap: 16px;
	}
	.actions {
		justify-content: flex-end;
		margin-top: 8px;
	}
</style>
