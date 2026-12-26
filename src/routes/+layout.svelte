<script lang="ts">
	import '@fontsource-variable/manrope';
	import '#lib/styles/tokens.css';
	import '#lib/styles/base.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import type { LayoutProps } from './$types';
	import { session } from '#lib/state/session.svelte.ts';
	import AppHeader from '#lib/components/layout/AppHeader.svelte';
	import AuthDialog from '#lib/components/auth/AuthDialog.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import InlineAlert from '#lib/components/ui/InlineAlert.svelte';
	let { children }: LayoutProps = $props();
	let authOpen = $state(false);
	onMount(() => {
		void session.bootstrap();
	});
	async function leave() {
		await goto('/');
		session.signOut();
	}
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
<div class={['shell', { wide: page.route.id === '/programs/[programId]' }]}>
	<AppHeader
		username={session.user?.username}
		loading={!session.ready && !session.error}
		authenticate={session.guest ? () => (authOpen = true) : leave}
	/>
	<main>
		{#if session.ready}
			{#key session.repository}{@render children()}{/key}
		{:else if session.error}
			<InlineAlert message={session.error} />
			<div class="options">
				<Button onclick={() => (authOpen = true)}>Sign in</Button>
				{#if session.canRetry}<Button onclick={() => session.bootstrap()}>Retry</Button>{/if}
				<Button onclick={leave}>Use guest workspace</Button>
			</div>
		{:else}<p role="status">Opening workspace…</p>{/if}
	</main>
	{#if authOpen}<AuthDialog close={() => (authOpen = false)} success={() => goto('/')} />{/if}
</div>

<style>
	.shell {
		min-height: 100dvh;
		background: var(--paper);
		color: var(--ink);
		font: 550 15px/1.5 var(--font);
		-webkit-font-smoothing: antialiased;
		overflow-wrap: anywhere;
	}
	.wide {
		--width: calc(100% - 2 * clamp(14px, 3vw, 52px));
	}
	.wide main {
		padding-top: 20px;
	}
	main {
		width: var(--width);
		margin: auto;
		padding: clamp(30px, 4vw, 60px) 0 80px;
	}
	.options {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		margin-top: 16px;
	}
</style>
